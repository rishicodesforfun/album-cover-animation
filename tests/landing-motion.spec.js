import { test, expect } from "@playwright/test";
const snapshot = (canvas) => canvas.evaluate((element) => element.toDataURL());

test("Signal Hill animates then pauses with its single control", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./?test=1");
  await page.evaluate(() => {
    window.__phanimScene.setSeason(1);
    window.__phanimScene.setMood(0);
  });
  const canvas = page.locator("#signal-hill");
  await expect
    .poll(() => canvas.evaluate((el) => el.width))
    .toBeGreaterThan(300);
  const first = await snapshot(canvas);
  await expect.poll(() => snapshot(canvas)).not.toBe(first);
  await page.getByRole("button", { name: "Pause background" }).click();
  await page.waitForTimeout(100);
  const still = await snapshot(canvas);
  await page.waitForTimeout(180);
  expect(await snapshot(canvas)).toBe(still);
  await page.getByRole("button", { name: "Play background" }).click();
  await expect.poll(() => snapshot(canvas)).not.toBe(still);
  await page.evaluate(() => {
    const spacer = document.createElement("div");
    spacer.style.height = "100vh";
    document.querySelector(".hero").after(spacer);
  });
  await page.locator(".footer").scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  const hidden = await snapshot(canvas);
  await page.waitForTimeout(180);
  expect(await snapshot(canvas)).toBe(hidden);
});

test("Signal Hill stays colorful and static in reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await page.goto("./?test=1");
  const canvas = page.locator("#signal-hill");
  await expect
    .poll(() => canvas.evaluate((el) => el.width))
    .toBeGreaterThan(300);
  const bucketStats = () =>
    canvas.evaluate((el) => {
      const { data } = el
        .getContext("2d")
        .getImageData(0, 0, el.width, el.height);
      const buckets = new Set();
      let total = 0,
        count = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 48) continue;
        const [r, g, b] = [data[i], data[i + 1], data[i + 2]].map(
          (value) => value / 255,
        );
        const max = Math.max(r, g, b),
          delta = max - Math.min(r, g, b);
        const sat = max ? delta / max : 0;
        total += sat;
        count++;
        if (sat < 0.24 || !delta) continue;
        const hue =
          max === r
            ? (g - b) / delta
            : max === g
              ? 2 + (b - r) / delta
              : 4 + (r - g) / delta;
        buckets.add(Math.floor(((hue + 6) % 6) * 2));
      }
      return [buckets.size, count ? total / count : 0];
    });
  for (let season = 0; season < 4; season++) {
    await page.evaluate((value) => {
      window.__phanimScene.setSeason(value);
      window.__phanimScene.setMood(0);
    }, season);
    await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        ),
    );
    const [buckets, average] = await bucketStats();
    expect(buckets, `season ${season + 1} hue buckets`).toBeGreaterThanOrEqual(
      3,
    );
    expect(average, `season ${season + 1} saturation`).toBeGreaterThanOrEqual(
      0.35,
    );
  }
  const still = await snapshot(canvas);
  await page.waitForTimeout(300);
  expect(await snapshot(canvas)).toBe(still);
  await expect(
    page.getByRole("button", { name: "Pause background" }),
  ).toHaveCount(0);
  await expect(page.locator(".theme-toggle")).toHaveCount(0);
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
});
