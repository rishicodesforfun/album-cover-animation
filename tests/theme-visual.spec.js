import { test, expect } from "@playwright/test";
import fs from "node:fs/promises";

const viewports = [[1440, 900], [768, 1024], [390, 844]];
const themes = [["Ink", "dark"], ["Paper", "light"]];
const artifactDir = `artifacts/${process.env.TEST_BROWSER || "chrome"}/signal-hill`;

for (const [label, colorScheme] of themes) {
  for (const [width, height] of viewports) {
    test(`${label} landing and editor at ${width}×${height}`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("./");
      const theme = label.toLowerCase();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expect(page.locator("#signal-hill")).toHaveCSS("opacity", theme === "ink" ? "0.55" : "0.35");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (width === 1440) {
        await fs.mkdir(artifactDir, { recursive: true });
        const shots = theme === "ink"
          ? [["Spring", "Calm"], ["Summer", "Calm"], ["Autumn", "Calm"], ["Winter", "Calm"],
             ["Autumn", "Golden"], ["Autumn", "Night"], ["Autumn", "Storm"], ["Winter", "Storm"]]
          : [["Spring", "Calm"], ["Winter", "Calm"]];
        for (const [season, mood] of shots) {
          await page.getByRole("button", { name: season, exact: true }).click();
          await page.getByRole("button", { name: mood, exact: true }).click();
          await page.getByRole("button", { name: mood, exact: true }).blur();
          await page.evaluate(() => new Promise((done) => {
            window.scrollTo({ top: 0, behavior: "instant" });
            requestAnimationFrame(() => requestAnimationFrame(done));
          }));
          await page.screenshot({ path: `${artifactDir}/${theme}-${season.toLowerCase()}-${mood.toLowerCase()}.png` });
        }
      }
      await page.getByRole("button", { name: "Try a sample cover" }).click();
      await expect(page.locator("#preview")).toBeVisible();
      await expect(page.getByRole("button", { name: "Dismiss hint" })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (width === 1440)
        await page.screenshot({ path: `${artifactDir}/${theme}-editor.png` });
      expect(errors).toEqual([]);
    });
  }
}

test("editor hint remembers dismissal and settings start collapsed", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const enter = () => page.getByRole("button", { name: "Try a sample cover" }).click();
  await enter();
  await expect(page.getByText("Pick an effect on the left, drag a slider, export when it looks right.")).toBeVisible();
  await page.getByRole("button", { name: "Dismiss hint" }).click();
  await expect(page.locator('.control-panel > details[open]')).toHaveCount(1);
  await page.locator("#tab-look").click();
  await expect(page.getByText("Color and compositing", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Background color")).toBeHidden();
  await page.locator(".editor-header .wordmark").click();
  await enter();
  await expect(page.getByRole("button", { name: "Dismiss hint" })).toBeHidden();
});
