import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
const url = process.env.PHANIM_DEV_URL || "http://127.0.0.1:5173/anim-album/";
const browser = await chromium.launch({
  channel: process.env.CI ? "chromium" : "chrome",
});
try {
  const page = await browser.newPage();
  await page.goto(url);
  const files = await page.evaluate(async () => {
    await document.fonts.ready;
    const base = new URL("./", location.href);
    const get = (path) => import(new URL(path, base).href);
    const { generatedCover, coverRegions } = await get(
      "src/showcase/covers.js",
    );
    const { embedPackage } = await get("src/embed/package.js");
    const { defaults } = await get("src/engine/state.js");
    const { effects, effectDefaults } = await get("src/effects/index.js");
    const { unzipSync } = await get("node_modules/fflate/esm/browser.js");
    const image = generatedCover("solar");
    const regions = await coverRegions(image, "solar");
    const effect = effects.find((item) => item.id === "glow");
    const motion = effects.find((item) => item.id === "float");
    const params = { ...effectDefaults(effect), strength: 0.4 };
    const layers = [
      {
        ...regions.title,
        name: "Title",
        effectId: motion.id,
        params: { ...effectDefaults(motion), height: 0.035, sway: 0.014 },
      },
    ];
    const { blob } = await embedPackage({
      image,
      effect,
      params,
      layers,
      style: { ...defaults, duration: 4 },
      loop: "loop",
      hover: { layer: "whole", param: "strength", to: 0.94 },
    });
    return Object.fromEntries(
      Object.entries(unzipSync(new Uint8Array(await blob.arrayBuffer())))
        .filter(([name]) => /\.png$|\.phanim\.json$/.test(name))
        .map(([name, bytes]) => [name, Array.from(bytes)]),
    );
  });
  const folder = new URL("../public/embed-demo/", import.meta.url);
  await mkdir(folder, { recursive: true });
  for (const [name, bytes] of Object.entries(files))
    await writeFile(new URL(name, folder), Uint8Array.from(bytes));
} finally {
  await browser.close();
}
