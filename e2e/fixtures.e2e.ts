import type { BrowserContext, Page } from "@playwright/test";

import { expect, test } from "./browser.ts";

const PAGE = `<!doctype html><title>made up</title>
<ytd-guide-entry-renderer id="menu-home"><a title="Home">Home</a></ytd-guide-entry-renderer>
<ytd-guide-entry-renderer id="menu-shorts"><a title="Shorts">Shorts</a></ytd-guide-entry-renderer>
<yt-tab-shape id="tab-videos" tab-title="Videos">Videos</yt-tab-shape>
<yt-tab-shape id="tab-shorts" tab-title="Shorts">Shorts</yt-tab-shape>
<ytd-video-renderer id="video"><a id="thumbnail" href="/watch?v=a">v</a>
  <p>Mentions <a href="/shorts/x">a Short</a></p></ytd-video-renderer>
<ytd-video-renderer id="short"><a id="thumbnail" href="/shorts/b">s</a></ytd-video-renderer>
<ytd-rich-item-renderer id="item-video"><a href="/watch?v=c">v</a></ytd-rich-item-renderer>
<ytd-rich-item-renderer id="item-short"><ytm-shorts-lockup-view-model><a href="/shorts/d">s</a>
  </ytm-shorts-lockup-view-model></ytd-rich-item-renderer>
<yt-chip-cloud-chip-renderer id="chip-videos">Videos</yt-chip-cloud-chip-renderer>
<yt-chip-cloud-chip-renderer id="chip-shorts"> Shorts </yt-chip-cloud-chip-renderer>
<grid-shelf-view-model id="shelf-video"><a href="/watch?v=e">v</a></grid-shelf-view-model>
<grid-shelf-view-model id="shelf-short"><ytm-shorts-lockup-view-model>s
  </ytm-shorts-lockup-view-model></grid-shelf-view-model>`;

async function open(context: BrowserContext, path: string): Promise<Page> {
  await context.route("**/*", (route) =>
    route.fulfill({ contentType: "text/html; charset=utf-8", body: PAGE }),
  );
  const page = await context.newPage();
  // A redirect at the very start can interrupt the first load: the assertions wait for the result.
  await page.goto(`https://www.youtube.com${path}`).catch(() => undefined);
  return page;
}

test("hides Shorts and only Shorts", async ({ browserWithExtension }) => {
  const page = await open(browserWithExtension, "/");
  for (const id of [
    "menu-shorts",
    "tab-shorts",
    "short",
    "item-short",
    "shelf-short",
    "chip-shorts",
  ]) {
    await expect(page.locator(`#${id}`), id).toBeHidden();
  }
  for (const id of [
    "menu-home",
    "tab-videos",
    "video",
    "item-video",
    "shelf-video",
    "chip-videos",
  ]) {
    await expect(page.locator(`#${id}`), id).toBeVisible();
  }
});

test("a Shorts link goes to the home page", async ({ browserWithExtension }) => {
  const page = await open(browserWithExtension, "/shorts/abc");
  await expect(page).toHaveURL("https://www.youtube.com/");
});

test("moving to a Short inside the page goes to the home page", async ({
  browserWithExtension,
}) => {
  const page = await open(browserWithExtension, "/watch?v=a");
  await page.evaluate(() => history.pushState({}, "", "/shorts/abc"));
  await expect(page).toHaveURL("https://www.youtube.com/");
});

test("moving to a normal video inside the page is left alone", async ({ browserWithExtension }) => {
  const page = await open(browserWithExtension, "/");
  await page.evaluate(() => {
    document.title = "same page";
    history.pushState({}, "", "/watch?v=a");
  });
  await expect(page).toHaveURL("https://www.youtube.com/watch?v=a");
  await expect(page).toHaveTitle("same page");
});
