import { test, expect } from "@playwright/test";

const capture = (canvas) => canvas.evaluate((el) => el.toDataURL());

for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test(`Signal Hill animates and pauses offscreen at ${width}px`, async ({
    page,
  }) => {
    await page.emulateMedia({
      colorScheme: "dark",
      reducedMotion: "no-preference",
    });
    await page.setViewportSize({ width, height });
    await page.goto("./");
    const canvas = page.locator("#signal-hill");
    await expect(canvas).toHaveCSS("opacity", "0.55");
    const first = await capture(canvas);
    await expect.poll(() => capture(canvas)).not.toBe(first);
    const faq = page.locator(".faq details").last();
    await faq.scrollIntoViewIfNeeded();
    await expect(faq).toHaveClass(/revealed/);
    await page.waitForTimeout(150);
    const hidden = await capture(canvas);
    await page.waitForTimeout(200);
    expect(await capture(canvas)).toBe(hidden);
    await page.locator(".hero h1").scrollIntoViewIfNeeded();
    await expect.poll(() => capture(canvas)).not.toBe(hidden);
  });
}

test("season and mood controls redraw a single frame in reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("./");
  const canvas = page.locator("#signal-hill");
  await expect(canvas).toHaveCSS("opacity", "0.55");
  await page.getByRole("button", { name: "Spring", exact: true }).click();
  await page.getByRole("button", { name: "Calm", exact: true }).click();
  await expect(page.locator(".scene-caption")).toHaveText("Spring / Calm");
  await expect(
    page.getByRole("button", { name: "Auto", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await expect(
    page.getByRole("button", { name: "Spring", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(100);
  const spring = await capture(canvas);
  await page.getByRole("button", { name: "Winter", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Storm", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Storm", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".scene-caption")).toHaveText("Winter / Storm");
  await expect.poll(() => capture(canvas)).not.toBe(spring);
  await page.waitForTimeout(100);
  const still = await capture(canvas);
  await page.mouse.move(240, 200);
  await page.waitForTimeout(300);
  expect(await capture(canvas)).toBe(still);
  await page.getByRole("button", { name: "Auto", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Auto", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
