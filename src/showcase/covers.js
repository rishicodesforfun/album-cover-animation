import { sampleCover } from "../engine/image.js";
import { layerCanvas, makeLayer } from "../engine/layers.js";

const size = 720;
const logical = 1080;
const css = () => getComputedStyle(document.documentElement);
const palette = (style, name) =>
  style.getPropertyValue(`--cover-${name}`).trim().split(/\s+/);
const geometry = {
  rings: { title: [48, 802, 450, 221], center: [540, 500], shape: [415, 385] },
  solar: { title: [104, 780, 860, 235], center: [553, 445], shape: [325, 325] },
  drift: { title: [108, 802, 860, 195], center: [555, 448], shape: [344, 315] },
};

function gradient(ctx, from, to, bounds) {
  const field = ctx.createLinearGradient(...bounds);
  field.addColorStop(0, from);
  field.addColorStop(1, to);
  return field;
}

export function generatedCover(kind) {
  if (kind === "rings") return sampleCover(size);
  const art = layerCanvas(size, size);
  const ctx = art.getContext("2d");
  ctx.scale(size / logical, size / logical);
  const style = css();
  const colors = palette(style, kind);
  ctx.fillStyle = gradient(ctx, colors[0], colors[1], [0, 0, logical, logical]);
  ctx.fillRect(0, 0, logical, logical);
  const { center, shape } = geometry[kind];
  const [x, y] = center;
  if (kind === "solar") {
    ctx.save();
    ctx.translate(x, y);
    for (let i = 0; i < 48; i++) {
      ctx.rotate(Math.PI / 24);
      ctx.fillStyle = i % 2 ? colors[2] : colors[3];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-110, 800);
      ctx.lineTo(110, 800);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = gradient(ctx, colors[4], colors[1], [
      x,
      y - shape[0],
      x,
      y + shape[0],
    ]);
    ctx.beginPath();
    ctx.arc(x, y, shape[0], 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3,
        px = x + 142 * Math.cos(a),
        py = y + 130 * Math.sin(a);
      const orb = ctx.createRadialGradient(px - 48, py - 50, 30, px, py, 222);
      orb.addColorStop(0, colors[2 + (i % 3)]);
      orb.addColorStop(1, "transparent");
      ctx.fillStyle = orb;
      ctx.fillRect(px - 222, py - 222, 444, 444);
    }
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = colors[4];
    let seed = 5089;
    for (let i = 0; i < 13000; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      ctx.fillRect(seed % 1080, (seed >>> 11) % 1080, 1.1, 1.1);
    }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = style.getPropertyValue("--sample-text").trim();
  ctx.textAlign = "center";
  ctx.font = '700 198px "Geist Variable", sans-serif';
  ctx.fillText(kind === "solar" ? "SOLAR" : "DRIFT", 540, 964, 860);
  ctx.font = '500 28px "Geist Mono Variable", monospace';
  ctx.fillText(
    kind === "solar" ? "02 / DAYLIGHT" : "03 / SOFT SIGNAL",
    540,
    88,
  );
  return art;
}

export async function coverRegions(image, kind) {
  const { title, shape, center } = geometry[kind];
  return Object.fromEntries(
    await Promise.all(
      ["title", "shape"].map(async (region) => {
        const mask = layerCanvas(image.width, image.height);
        const ctx = mask.getContext("2d", { willReadFrequently: true });
        ctx.fillStyle = css().getPropertyValue("--neutral-black").trim();
        ctx.fillRect(0, 0, mask.width, mask.height);
        ctx.scale(mask.width / logical, mask.height / logical);
        ctx.fillStyle = css().getPropertyValue("--neutral-white").trim();
        if (region === "title") ctx.fillRect(...title);
        else {
          ctx.beginPath();
          ctx.ellipse(
            ...center,
            ...shape,
            kind === "rings" ? -0.35 : 0,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
        return [region, await makeLayer(image, mask)];
      }),
    ),
  );
}
