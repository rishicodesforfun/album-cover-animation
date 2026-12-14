// A thin drifting mist catches the light where the hill meets the ridges.
import { color, tau } from "../config.js";
import { dither, noise } from "../noise.js";
export function mist(scene, phase) {
  const { cols, rows, ground } = scene;
  const shift = Math.sin(phase * tau) * 1.4;
  for (let x = 0; x < cols; x++) {
    const amount = noise(x / 14 + shift);
    for (let dy = -2; dy <= 2; dy++) {
      const y = ground[x] + dy;
      if (y >= 0 && y < rows && dither(x, y) < amount * 0.65)
        scene.mark(y * cols + x, ".", color.mist, 0.23 + amount * 0.26);
    }
  }
}
