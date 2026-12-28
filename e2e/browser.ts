import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { test as base, chromium, expect, type BrowserContext } from "@playwright/test";

const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");

/** A new Chromium profile with the built extension loaded. */
export const test = base.extend<{ browserWithExtension: BrowserContext }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright reads the fixture names from this pattern
  browserWithExtension: async ({}, use) => {
    const profile = mkdtempSync(join(tmpdir(), "no-yt-shorts-e2e-"));
    const context = await chromium.launchPersistentContext(profile, {
      // The full browser in the new headless mode: extensions load.
      channel: process.env.CHROME_PATH ? undefined : "chromium",
      executablePath: process.env.CHROME_PATH,
      locale: "en-US",
      viewport: { width: 1500, height: 1100 },
      args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
    });
    await use(context);
    await context.close();
    rmSync(profile, { recursive: true, force: true });
  },
});

export { expect };
