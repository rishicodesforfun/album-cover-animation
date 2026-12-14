// Four octaves form each ridge. The near ridges travel farther with parallax.
import { color, tau } from "../config.js";
import { ridgeNoise, dither } from "../noise.js";
const marks = ":-=+#";
export function ridgeLines(scene, phase, scroll) {
  const { cols, rows, ridge } = scene;
  for (let band = 0; band < 3; band++) {
    const shift = (Math.sin(phase * tau) * 0.041 + scroll * 0.12) * (band + 1);
    for (let x = 0; x < cols; x++) {
      const n = ridgeNoise((x / cols + shift) * (5.7 + band) + band * 31);
      ridge[band * cols + x] = (0.38 + band * 0.1 + (n - 0.5) * 0.3) * rows;
    }
  }
}
export function ridges(scene, x, y, i) {
  const { cols, rows, ridge } = scene;
  for (let band = 2; band >= 0; band--) {
    const edge = ridge[band * cols + x];
    if (y < edge) continue;
    const side =
      x > scene.sunX ? Math.max(x - 1, 0) : Math.min(x + 1, cols - 1);
    const lit = y - edge < 1.4 && ridge[band * cols + side] > edge;
    const density = Math.min(
      4,
      Math.floor(dither(x, y) * 3 + ((y - edge) / rows) * 5),
    );
    scene.mark(
      i,
      marks[density],
      (lit ? color.litRidge : color.ridge) + band,
      0.73 + band * 0.1,
    );
    break;
  }
}
