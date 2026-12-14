import { loadImage } from "../engine/image.js";
import { layerCanvas, makeLayer } from "../engine/layers.js";

export async function readAsset(url, signal, limit, type) {
  const response = await fetch(url, {
    signal,
    mode: "cors",
    credentials: "omit",
  });
  if (!response.ok || !response.body)
    throw new Error(`Could not load embed asset (${response.status}).`);
  if (Number(response.headers.get("content-length")) > limit) {
    await response.body.cancel();
    throw new Error("An embed asset exceeds its size limit.");
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new Error("An embed asset exceeds its size limit.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const mime = response.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  return {
    url: response.url || url,
    blob: new Blob(chunks, { type: type ?? mime }),
  };
}

async function artwork(url, signal, mask = false) {
  const { blob } = await readAsset(
    url,
    signal,
    mask ? 5 * 1024 * 1024 : 30 * 1024 * 1024,
  );
  return loadImage(blob);
}

async function maskImage(url, image, signal) {
  const source = await artwork(url, signal, true);
  if (source.width === image.width && source.height === image.height)
    return source;
  const canvas = layerCanvas(image.width, image.height);
  canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function loadScene(recipe, signal) {
  const image = await artwork(recipe.image, signal);
  const mask = recipe.mask && (await maskImage(recipe.mask, image, signal));
  const layers = await Promise.all(
    recipe.layers.map(async (settings, index) => {
      if (!settings.mask) return { ...settings, mask: null };
      const bitmap = await maskImage(settings.mask, image, signal);
      const layer = await makeLayer(
        image,
        bitmap,
        settings,
        `embed-layer-${index}`,
      );
      return layer ?? { ...settings, index, mask: null };
    }),
  );
  signal.throwIfAborted();
  return { image, mask, layers };
}
