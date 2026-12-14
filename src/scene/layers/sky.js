// Small punctuation and ordered dithering give the sky a fine, even texture.
import { dither } from "../noise.js";
const marks = " .`'";
export function sky(scene, x, y, i) {
  const threshold = dither(x, y);
  const v = y / scene.rows;
  const tone = Math.min(4, Math.floor(v * 5.6 + threshold));
  scene.mark(i, marks[Math.floor(threshold * 3 + v)], tone, 0.45 + v * 0.35);
}
