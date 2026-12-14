// Two travelling bands cross the sky. In winter twilight they become aurora.
import { color, tau } from "../config.js";
import { dither } from "../noise.js";
const marks = ".:oO";
export function cloudLines(scene, phase) {
  const { cols, cloudA, cloudB } = scene;
  for (let x = 0; x < cols; x++) {
    const u = x / cols;
    let height = 0;
    for (let wave = 1; wave <= 6; wave++)
      height +=
        Math.sin(tau * (u * (wave + 0.6) - phase * ((wave % 3) + 1)) + wave) /
        wave;
    cloudA[x] = 0.18 + height * 0.029;
    cloudB[x] = 0.33 + height * 0.021 + Math.sin(u * 7 + phase * tau) * 0.022;
  }
}
export function clouds(scene, x, y, i) {
  const v = y / scene.rows;
  const a = Math.abs(v - scene.cloudA[x]),
    b = Math.abs(v - scene.cloudB[x]);
  const strength = scene.mood.cloud;
  const thickness = 0.024 + strength * 0.034;
  const dist = Math.min(a, b) / thickness;
  if (dist > 1) return;
  const aurora = scene.weights[3] * scene.mood.night;
  const opacity = (1 - dist) * strength;
  const shade =
    aurora > 0.25 ? (a < b ? color.aurora : color.auroraAlt) : color.cloud;
  scene.mark(
    i,
    marks[Math.min(3, Math.floor((1 - dist) * 3 + dither(x, y)))],
    shade,
    opacity * (aurora > 0.25 ? 1 : 0.68),
  );
}
