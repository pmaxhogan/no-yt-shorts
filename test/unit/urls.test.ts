import { describe, expect, it } from "vitest";

import { redirectFor } from "../../src/urls.ts";

const yt = "https://www.youtube.com";

describe("redirectFor", () => {
  it.each([
    ["/shorts/abc123", "/"],
    ["/shorts/abc123?feature=share", "/"],
    ["/shorts", "/"],
    ["/shorts/", "/"],
    ["/source/abc123/shorts", "/"],
    ["/@someone/shorts", "/@someone"],
    ["/channel/UC123/shorts/", "/channel/UC123"],
    ["/hashtag/cats/shorts", "/hashtag/cats"],
  ])("sends %s to %s", (from, to) => {
    expect(redirectFor(yt + from)).toBe(yt + to);
  });

  it.each([
    "/",
    "/watch?v=abc123",
    "/watch?v=abc123&list=shorts",
    "/results?search_query=/shorts/",
    "/@shorts",
    "/@shorts/videos",
    "/shortsfilms",
    "/@someone/videos",
    "/playlist?list=abc",
    "/feed/subscriptions",
  ])("leaves %s alone", (path) => {
    expect(redirectFor(yt + path)).toBeNull();
  });

  it("keeps the mobile site on the mobile site", () => {
    expect(redirectFor("https://m.youtube.com/shorts/abc")).toBe("https://m.youtube.com/");
  });

  it("ignores other sites", () => {
    expect(redirectFor("https://notyoutube.com/shorts/abc")).toBeNull();
  });
});
