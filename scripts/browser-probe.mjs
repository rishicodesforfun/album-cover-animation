import { chromium, firefox, webkit } from "@playwright/test";
import fs from "node:fs/promises";
const results = [];
for (const [name, type] of Object.entries({
  chrome: chromium,
  chromium,
  firefox,
  webkit,
})) {
  let browser;
  try {
    browser = await type.launch({
      headless: true,
      ...(name === "chrome"
        ? { channel: "chrome" }
        : name === "chromium"
          ? { channel: "chromium" }
          : {}),
    });
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:5173/anim-album/");
    await page.waitForTimeout(2000);
    const result = await page.evaluate(async () => {
      const { exportClip, supportedWebM } =
        await import("/anim-album/src/export/exporter.js");
      const { effects, effectDefaults } =
        await import("/anim-album/src/effects/index.js");
      const { defaults } = await import("/anim-album/src/engine/state.js");
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 128;
      const c = canvas.getContext("2d");
      c.fillStyle = "lime";
      c.fillRect(0, 0, 128, 128);
      let codec;
      const supported = supportedWebM();
      let recording;
      try {
        const blob = await exportClip({
          image: canvas,
          effect: effects[0],
          params: effectDefaults(effects[0]),
          style: { ...defaults, duration: 3, fps: 24 },
          format: "webm",
          maxSize: 128,
          onCodec: (c) => (codec = c),
        });
        const video = document.createElement("video");
        video.src = URL.createObjectURL(blob);
        await new Promise((resolve, reject) => {
          video.onloadeddata = resolve;
          video.onerror = () =>
            reject(
              new Error(
                "Recorded video could not be decoded: " +
                  video.error?.message +
                  "; bytes=" +
                  blob.size +
                  "; codec=" +
                  codec,
              ),
            );
          video.load();
          setTimeout(() => reject(new Error("Video decode timed out")), 10000);
        });
        recording = {
          bytes: blob.size,
          codec,
          width: video.videoWidth,
          height: video.videoHeight,
        };
        URL.revokeObjectURL(video.src);
      } catch (e) {
        recording = { error: e.message };
      }
      return {
        userAgent: navigator.userAgent,
        supported,
        recording,
        webgl: !!document.createElement("canvas").getContext("webgl2"),
      };
    });
    results.push({ name, ...result });
    console.log(name, JSON.stringify(result));
  } catch (e) {
    results.push({ name, error: e.message });
    console.log(name, e.message);
  } finally {
    await browser?.close();
  }
}
await fs.mkdir("artifacts", { recursive: true });
await fs.writeFile(
  "artifacts/browser-probe.json",
  JSON.stringify(results, null, 2),
);
