// Small punctuation and ordered dithering give the sky a fine, even texture.
import { dither } from "../noise.js";
const marks = " .`'";
export function sky(scene, x, y, i) {
  const threshold = dither(x, y);
  const v = y / scene.rows;
  const tone = Math.min(4, Math.floor(v * 5.6 + threshold));
  const level = scene.palette[tone * 3 + 1];
  scene.mark(
    i,
    marks[Math.min(3, Math.floor(threshold * 3 + level))],
    tone,
    0.68 + v * 0.28,
  );
}
