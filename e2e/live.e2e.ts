import type { Page } from "@playwright/test";

import { expect, test } from "./browser.ts";

const yt = "https://www.youtube.com";
const search = `${yt}/results?search_query=cooking+tips`;
const shorts = 'ytm-shorts-lockup-view-model, a[href^="/shorts/"]';

/** Shorts must be in the page (else the check proves nothing) and none of them on screen. */
async function expectShortsHidden(page: Page): Promise<void> {
  await expect(page.locator(shorts).first()).toBeAttached({ timeout: 20_000 });
  await expect(page.locator(shorts).filter({ visible: true })).toHaveCount(0);
}

test("search: videos stay, Shorts go", async ({ browserWithExtension }) => {
  const page = await browserWithExtension.newPage();
  await page.goto(search);
  await expect(page.locator("ytd-video-renderer").filter({ visible: true }).nth(4)).toBeVisible();
  await expectShortsHidden(page);
  await page.screenshot({ path: "test-results/live-search.png" });
});

test("clicking a Short inside YouTube goes home", async ({ browserWithExtension }) => {
  const page = await browserWithExtension.newPage();
  await page.goto(search);
  const link = page.locator('a[href^="/shorts/"]').first();
  await expect(link).toBeAttached({ timeout: 20_000 });
  // The link is hidden, so click it from script: YouTube's own handler opens it in the page.
  await link.evaluate((a) => (a as HTMLElement).click());
  await expect(page).toHaveURL(`${yt}/`, { timeout: 20_000 });
  await expect(page.locator("ytd-shorts").filter({ visible: true })).toHaveCount(0);
});

test("the Shorts menu entry is hidden and leads home", async ({ browserWithExtension }) => {
  const page = await browserWithExtension.newPage();
  await page.goto(search);
  const entry = page.locator('ytd-guide-entry-renderer > a[title="Shorts"]').first();
  await expect(entry).toBeAttached({ timeout: 20_000 });
  await expect(entry).toBeHidden();
  await entry.evaluate((a) => (a as HTMLElement).click());
  await expect(page).toHaveURL(`${yt}/`, { timeout: 20_000 });
});

test("channel: other tabs stay, the Shorts tab goes", async ({ browserWithExtension }) => {
  const page = await browserWithExtension.newPage();
  await page.goto(`${yt}/@MrBeast/shorts`).catch(() => undefined);
  await expect(page).toHaveURL(`${yt}/@MrBeast`, { timeout: 20_000 });
  await expect(page.locator('yt-tab-shape[tab-title="Videos"]')).toBeVisible();
  await expect(page.locator('yt-tab-shape[tab-title="Shorts"]')).toBeAttached();
  await expect(page.locator('yt-tab-shape[tab-title="Shorts"]')).toBeHidden();
});

test("a normal video plays, without Shorts beside it", async ({ browserWithExtension }) => {
  test.setTimeout(90_000);
  const page = await browserWithExtension.newPage();
  await page.goto(`${yt}/watch?v=0e3GPea1Tyg`);
  await expect(page.locator("#movie_player")).toBeVisible();
  await page.evaluate(() => {
    const video = document.querySelector("video");
    if (video) video.muted = true;
    return video?.play();
  });
  await expect
    .poll(() => page.evaluate(() => document.querySelector("video")?.currentTime ?? 0), {
      timeout: 25_000,
    })
    .toBeGreaterThan(1);
  // YouTube puts a Shorts shelf beside a video only some of the time: reload until it does.
  for (let i = 0; i < 6 && (await page.locator(shorts).count()) === 0; i++) {
    await page.reload();
    await page
      .locator(shorts)
      .first()
      .waitFor({ state: "attached", timeout: 5000 })
      .catch(() => undefined);
  }
  await expectShortsHidden(page);
});

test("a Shorts link goes home", async ({ browserWithExtension }) => {
  const page = await browserWithExtension.newPage();
  await page.goto(`${yt}/shorts/Cpu37OcZkDs`).catch(() => undefined);
  await expect(page).toHaveURL(`${yt}/`, { timeout: 20_000 });
});

test("search: the Shorts filter goes, the others stay", async ({ browserWithExtension }) => {
  const page = await browserWithExtension.newPage();
  await page.goto(search);
  const filter = (name: RegExp) => page.locator("yt-chip-cloud-chip-renderer", { hasText: name });
  await expect(filter(/^\s*Videos\s*$/)).toBeVisible({ timeout: 20_000 });
  await expect(filter(/^\s*Shorts\s*$/)).toBeAttached();
  await expect(filter(/^\s*Shorts\s*$/)).toBeHidden();
});
