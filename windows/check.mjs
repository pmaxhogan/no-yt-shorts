/**
 * Checks install.reg against real Chrome on Windows (used by windows.yml).
 *   node windows/check.mjs before            - no policy yet: Guest and Incognito YouTube work
 *   node windows/check.mjs after <ext id>    - install.reg applied
 * The "before" run matters: it shows that each check can tell the two states apart.
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const [mode, extensionId] = process.argv.slice(2);
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9333;
const base = `http://127.0.0.1:${PORT}`;
let failed = 0;

function check(name, ok, detail) {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}  ${detail}`);
}

async function until(what, seconds, probe) {
  const end = Date.now() + seconds * 1000;
  let last;
  while (Date.now() < end) {
    last = await probe().catch((error) => ({ error: String(error) }));
    if (last && !last.error) return last;
    await sleep(500);
  }
  console.log(`      timed out waiting for ${what}: ${JSON.stringify(last)}`);
  return null;
}

const targets = async () => (await fetch(`${base}/json/list`)).json();

/** Sends one DevTools command to a page and returns its result. */
function send(target, method, params) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    const timer = setTimeout(() => {
      socket.close();
      reject(new Error("no answer from the page"));
    }, 5000);
    socket.onerror = () => reject(new Error("socket failed"));
    socket.onopen = () => socket.send(JSON.stringify({ id: 1, method, params }));
    socket.onmessage = (message) => {
      clearTimeout(timer);
      socket.close();
      resolve(JSON.parse(message.data).result);
    };
  });
}

/** Runs an expression in a page and returns its value. */
async function evaluate(target, expression) {
  const params = { expression, awaitPromise: true, returnByValue: true };
  const result = await send(target, "Runtime.evaluate", params);
  if (result?.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result?.result?.value;
}

/** Starts Chrome, hands the page showing `url` to `use`, and closes Chrome again. */
async function withChrome(userData, args, url, use) {
  const child = spawn(chrome, [
    `--user-data-dir=${userData}`,
    `--remote-debugging-port=${PORT}`,
    "--no-first-run",
    "--no-default-browser-check",
    ...args,
    url,
  ]);
  try {
    const page = await until("a page", 30, async () =>
      (await targets()).find(
        (t) => t.type === "page" && (args.includes("--guest") || !t.url.startsWith("chrome://new")),
      ),
    );
    return page ? await use(page) : null;
  } finally {
    spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"]);
    await sleep(1500);
  }
}

const freshProfile = () => mkdtempSync(join(tmpdir(), "chrome-check-"));
const pageText = "document.readyState === 'complete' && document.body.innerText";

// Guest: which profile does Chrome open when it is asked for a Guest window? A Guest window
// ignores the address on the command line, so go to chrome://version in it afterwards.
const guestPath = await withChrome(freshProfile(), ["--guest"], "about:blank", async (page) => {
  await send(page, "Page.navigate", { url: "chrome://version" });
  return until("chrome://version", 20, async () => {
    const now = (await targets()).find((t) => t.id === page.id);
    return evaluate(now, "document.querySelector('#profile_path')?.textContent");
  });
});
const isGuest = /Guest Profile/.test(guestPath ?? "");
check("guest window", guestPath && isGuest === (mode === "before"), `profile: ${guestPath}`);

// Incognito: YouTube is blocked, every other site is not.
for (const [url, blockedAfter] of [
  ["https://www.youtube.com/watch?v=0e3GPea1Tyg", true],
  ["https://youtu.be/0e3GPea1Tyg", true],
  ["https://example.com/", false],
]) {
  const text = await withChrome(freshProfile(), ["--incognito"], url, (page) =>
    until("the page text", 25, async () => {
      const now = (await targets()).find((t) => t.id === page.id);
      return evaluate(now, pageText);
    }),
  );
  const blocked = /organization has blocked this page|BY_ADMINISTRATOR/.test(text ?? "");
  const line = String(text).replaceAll(/\s+/g, " ").slice(0, 110);
  check(`incognito ${url}`, text && blocked === (blockedAfter && mode === "after"), line);
}

/** Whether the Web Store hands out this item. A draft or an item in review is not served. */
async function inStore(id) {
  const query = `response=updatecheck&prodversion=159.0&acceptformat=crx3&x=id%3D${id}%26uc`;
  const response = await fetch(`https://clients2.google.com/service/update2/crx?${query}`);
  return /<updatecheck[^>]*codebase=/.test(await response.text());
}

if (mode === "after" && !(await inStore(extensionId))) {
  console.log(`::warning::Extension checks SKIPPED: ${extensionId} is not published in the store`);
} else if (mode === "after") {
  const userData = freshProfile();
  for (const profile of ["Default", "Profile 2"]) {
    const args = [`--profile-directory=${profile}`];
    // Chrome does not open chrome://extensions from the command line, so go there afterwards.
    const info = await withChrome(userData, args, "about:blank", async (page) => {
      await send(page, "Page.navigate", { url: "chrome://extensions" });
      return until("the extension", 60, async () => {
        const now = (await targets()).find((t) => t.id === page.id);
        const list = await evaluate(now, "chrome.developerPrivate.getExtensionsInfo()");
        return (
          list?.find((e) => e.id === extensionId && e.state === "ENABLED") || {
            error: `installed: ${list?.map((e) => `${e.name} ${e.state}`)}`,
          }
        );
      });
    });
    check(
      `extension in ${profile}`,
      info && info.userMayModify === false && info.controlledInfo,
      info
        ? `${info.name} ${info.version} ${info.state}, user may change it: ${info.userMayModify}, ${info.controlledInfo?.text}`
        : "not installed",
    );
    if (info?.name !== "No YT Shorts") continue;
    const url = "https://www.youtube.com/shorts/Cpu37OcZkDs";
    const landed = await withChrome(userData, args, url, (page) =>
      until("leaving the Short", 25, async () => {
        const now = (await targets()).find((t) => t.id === page.id);
        return /youtube\.com\/$/.test(now.url) && now.url;
      }),
    );
    check(`Shorts link in ${profile}`, landed, String(landed));
  }
}

console.log(failed ? `${failed} check(s) failed` : "all checks passed");
process.exit(failed ? 1 : 0);
