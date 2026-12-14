// A low curve carries grass, a wind shimmer, and the winter snow line.
import { color, tau } from "../config.js";
import { dither } from "../noise.js";
const marks = "'\`\u0022,;|/";
export function slopeLines(scene, phase) {
  const { cols, rows, ground, reeds } = scene;
  for (let x = 0; x < cols; x++) {
    const u = x / cols;
    ground[x] = Math.floor(
      rows * (0.69 - Math.sin(u * Math.PI * 0.83) * 0.095 + u * 0.085),
    );
  }
  for (let y = 0; y < rows; y++)
    reeds[y] = Math.sin(y * 0.62 + phase * tau * 2);
}
export function slope(scene, x, y, i, gust) {
  const summer = scene.weights[1];
  const shimmer = Math.round(scene.reeds[y] * summer);
  const xx = Math.max(0, Math.min(scene.cols - 1, x + shimmer));
  const v = (y - scene.ground[xx]) / scene.rows;
  const threshold = dither(xx, y);
  const lean = scene.mood.wind * 1.8 + gust;
  const glyph = Math.min(
    6,
    Math.floor(threshold * 4 + lean + (scene.reeds[y] + 1) * 0.45),
  );
  const tone = Math.max(0, Math.min(4, Math.floor(v * 15 + threshold)));
  scene.mark(i, marks[glyph], color.ground + tone, 0.6 + threshold * 0.29);
  if (summer > 0.25 && threshold > 0.88)
    scene.mark(i, "'", color.halo, summer * (0.4 + 0.25 * scene.reeds[y]));
}
