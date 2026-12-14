import { test, expect } from "@playwright/test";

test("reel changes sets, moves by key, and stays on its first frame with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const stage = page.locator(".reel-stage");
  await stage.scrollIntoViewIfNeeded();
  const set = page.getByRole("button", { name: /Glitch and tape/ });
  await set.click();
  await expect(set).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".reel-caption")).toHaveText(
    "Glitch slice on the title",
  );
  await set.press("ArrowRight");
  await expect(page.locator(".reel-caption")).toHaveText(
    "RGB split on the whole cover",
  );
  const canvas = stage.locator("canvas");
  const still = await canvas.evaluate((node) => node.toDataURL());
  await page.waitForTimeout(350);
  expect(await canvas.evaluate((node) => node.toDataURL())).toBe(still);
  await page.getByRole("button", { name: "Open in editor" }).click();
  await expect(page.locator("#preview")).toBeVisible();
  await expect(page.locator(".panel-title")).toHaveText("RGB split");
});

test("reel progress pauses on hover and focus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");
  const stage = page.locator(".reel-stage");
  await stage.scrollIntoViewIfNeeded();
  await page.mouse.move(1, 1);
  const progress = () =>
    page
      .locator(".reel-steps:not([hidden]) [aria-current]")
      .evaluate((button) =>
        Number(button.style.getPropertyValue("--progress")),
      );
  await expect.poll(progress).toBeGreaterThan(0.02);
  await stage.hover();
  await page.waitForTimeout(60);
  const hover = await progress();
  await page.waitForTimeout(220);
  expect(await progress()).toBe(hover);
  await page.getByRole("button", { name: "Next clip" }).focus();
  await page.mouse.move(1, 1);
  await page.waitForTimeout(220);
  expect(await progress()).toBe(hover);
});

test("reel uses a canvas poster when WebGL2 is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (name, ...options) {
      return name === "webgl2" ? null : original.call(this, name, ...options);
    };
  });
  await page.goto("./");
  const poster = page.getByRole("img", { name: "Static generated cover" });
  await page.locator(".reel-stage").scrollIntoViewIfNeeded();
  await expect(poster).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Open in editor" }),
  ).toBeDisabled();
});
