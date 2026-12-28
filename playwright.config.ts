import { defineConfig } from "@playwright/test";

/**
 * `npm run e2e` (project "fixtures", also in CI) never contacts YouTube.
 * `npm run e2e:live` (project "live") runs signed out against the real site: run it by hand
 * after changing a rule, and when someone reports that Shorts are back.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 45_000,
  fullyParallel: true,
  workers: 3,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"]],
  projects: [
    { name: "fixtures", testMatch: "fixtures.e2e.ts", retries: process.env.CI ? 1 : 0 },
    { name: "live", testMatch: "live.e2e.ts" },
  ],
});
