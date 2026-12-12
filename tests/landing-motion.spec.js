import { test, expect } from "@playwright/test";

for (const [width, height, videoSource] of [
  [1440, 900, /\/hero\.mp4$/],
  [390, 844, /\/hero-phone\.mp4$/],
]) {
  test(`hero video and scroll reveals at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    const video = page.locator(".hero-video");
    const pause = page.getByRole("button", { name: "Pause background video" });
    await expect(video).toHaveAttribute("src", videoSource);
    await expect
      .poll(() => video.evaluate((el) => el.currentTime))
      .toBeGreaterThan(0);

    await pause.click();
    await expect.poll(() => video.evaluate((el) => el.paused)).toBe(true);
    await page.getByRole("button", { name: "Play background video" }).click();
    await expect.poll(() => video.evaluate((el) => el.paused)).toBe(false);

    const faq = page.locator(".faq details").first();
    await expect(faq).not.toHaveClass(/revealed/);
    await faq.scrollIntoViewIfNeeded();
    await expect(faq).toHaveClass(/revealed/);
    await expect.poll(() => video.evaluate((el) => el.paused)).toBe(true);
    await page.locator(".hero h1").scrollIntoViewIfNeeded();
    await expect.poll(() => video.evaluate((el) => el.paused)).toBe(false);
  });
}

test("reduced motion keeps the still poster and disables scroll effects", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const video = page.locator(".hero-video");
  await expect(video).toHaveAttribute("poster", /hero-poster/);
  await expect(
    page.getByRole("button", { name: "Play background video" }),
  ).toBeVisible();
  expect(await video.getAttribute("src")).toBeNull();

  const faq = page.locator(".faq details").first();
  await faq.scrollIntoViewIfNeeded();
  await expect(faq).toHaveClass(/revealed/);
  await expect(faq).toHaveCSS("animation-name", "none");
});
