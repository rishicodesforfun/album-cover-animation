import { test, expect } from "@playwright/test";

const snapshot = (canvas) => canvas.evaluate((el) => el.toDataURL());

for (const [width, height] of [
  [1440, 900],
  [768, 1024],
  [390, 844],
]) {
  test(`ASCII hero animates and pauses offscreen at ${width}px`, async ({
    page,
  }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.setViewportSize({ width, height });
    await page.goto("./");
    const canvas = page.locator(".ascii-bg");
    await expect(canvas).toHaveAttribute("width", String(width));
    const first = await snapshot(canvas);
    await expect.poll(() => snapshot(canvas)).not.toBe(first);

    const faq = page.locator(".faq details").first();
    await faq.scrollIntoViewIfNeeded();
    await expect(faq).toHaveClass(/revealed/);
    const hidden = await snapshot(canvas);
    await page.waitForTimeout(250);
    expect(await snapshot(canvas)).toBe(hidden);
    await page.locator(".hero h1").scrollIntoViewIfNeeded();
    await expect.poll(() => snapshot(canvas)).not.toBe(hidden);
    expect(errors).toEqual([]);
  });
}

test("reduced motion draws one still ASCII frame", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const canvas = page.locator(".ascii-bg");
  await expect
    .poll(() =>
      canvas.evaluate((el) => {
        const { width, height } = el;
        return el
          .getContext("2d")
          .getImageData(0, 0, width, height)
          .data.some(Boolean);
      }),
    )
    .toBe(true);
  const first = await snapshot(canvas);
  await page.mouse.move(140, 180);
  await page.waitForTimeout(250);
  expect(await snapshot(canvas)).toBe(first);
  const faq = page.locator(".faq details").first();
  await faq.scrollIntoViewIfNeeded();
  await expect(faq).toHaveCSS("animation-name", "none");
});

test("ASCII atlas renders on the cover and on a layer in every available export", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.getByRole("button", { name: "Try a sample cover" }).click();
  await page.getByRole("button", { name: "Use ASCII", exact: true }).click();
  await expect(page.locator(".panel-title")).toHaveText("ASCII");

  const result = await page.evaluate(async () => {
    const { Renderer } = await import("/anim-album/src/engine/renderer.js");
    const { effects, effectDefaults } =
      await import("/anim-album/src/effects/index.js");
    const { defaults } = await import("/anim-album/src/engine/state.js");
    const { layerCanvas, makeLayer } =
      await import("/anim-album/src/engine/layers.js");
    const { exportClip, supportedWebM } =
      await import("/anim-album/src/export/exporter.js");
    const target = layerCanvas(128, 128);
    const image = layerCanvas(128, 128);
    const artwork = image.getContext("2d");
    artwork.fillStyle = "#ddd";
    artwork.fillRect(0, 0, 128, 128);
    const mask = layerCanvas(128, 128);
    const shape = mask.getContext("2d");
    shape.fillStyle = "black";
    shape.fillRect(0, 0, 128, 128);
    shape.fillStyle = "white";
    shape.fillRect(0, 0, 64, 128);
    const ascii = effects.find((e) => e.id === "ascii");
    const wave = effects.find((e) => e.id === "wave");
    const params = { ...effectDefaults(ascii), cellSize: 60 };
    const layer = await makeLayer(image, mask, {
      effectId: "ascii",
      params,
      feather: 0,
    });
    const style = { ...defaults, duration: 0.5, fps: 24 };
    const renderer = new Renderer(target);
    renderer.setImage(image);
    const pixel = (x, y) => {
      const rgba = new Uint8Array(4);
      renderer.gl.readPixels(
        x,
        y,
        1,
        1,
        renderer.gl.RGBA,
        renderer.gl.UNSIGNED_BYTE,
        rgba,
      );
      return rgba[0];
    };
    renderer.render(ascii, params, style, 0);
    const whole = pixel(0, 0);
    const base = { ...effectDefaults(wave), amplitude: 0 };
    renderer.render(wave, base, style, 0, { layers: [layer] });
    const layerPixels = [pixel(0, 0), pixel(100, 0)];
    const error = renderer.gl.getError();
    renderer.dispose();
    const formats = ["png", "gif"];
    if (supportedWebM().length) formats.push("webm");
    const sizes = [];
    for (const format of formats) {
      const blob = await exportClip({
        image,
        effect: wave,
        params: base,
        layers: [layer],
        style,
        format,
        maxSize: 128,
      });
      sizes.push(blob.size);
    }
    return { whole, layerPixels, error, sizes };
  });
  expect(result.whole).toBeLessThan(100);
  expect(result.layerPixels).toEqual([result.whole, 221]);
  expect(result.error).toBe(0);
  for (const size of result.sizes) expect(size).toBeGreaterThan(150);
});
