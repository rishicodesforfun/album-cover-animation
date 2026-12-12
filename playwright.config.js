import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  timeout: 90000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:5173/anim-album/",
    headless: true,
    browserName: process.env.TEST_BROWSER || "chromium",
    channel:
      !process.env.TEST_BROWSER || process.env.TEST_BROWSER === "chromium"
        ? process.env.CI
          ? "chromium"
          : "chrome"
        : undefined,
  },
  webServer: {
    command: "npm run dev",
    url: "http://127.0.0.1:5173/anim-album/",
    reuseExistingServer: !process.env.CI,
  },
  reporter: "list",
});
