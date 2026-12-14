// A lamppost and nine-cell bench share a pool of light on the hill.
import { color, tau } from "../config.js";
export function lamp(scene, phase) {
  const { cols, rows, ground, mood } = scene;
  const x = Math.floor(cols * 0.72);
  const base = ground[x] + 1,
    top = base - 13;
  const lampX = x + 3;
  const glow = scene.paper
    ? 0
    : mood.glow * (1 + mood.storm * 0.08 * Math.sin(phase * tau * 29));
  if (glow > 0.025) {
    for (let dy = -7; dy <= 7; dy++) {
      for (let dx = -7; dx <= 7; dx++) {
        const falloff = 1 - Math.hypot(dx, dy) / 7;
        if (falloff > 0)
          scene.plot(
            lampX + dx,
            top + dy,
            falloff > 0.5 ? "+" : ".",
            color.lamp,
            glow * falloff ** 2,
          );
      }
    }
    for (let dx = -9; dx <= 9; dx++) {
      const xx = lampX + dx;
      if (xx < 0 || xx >= cols) continue;
      for (let dy = 0; dy < 3 && ground[xx] + dy < rows; dy++)
        scene.plot(
          xx,
          ground[xx] + dy,
          ".",
          color.lamp,
          (glow * (1 - Math.abs(dx) / 10)) / (dy + 1),
        );
    }
  }
  for (let y = top; y <= base; y++) scene.plot(x, y, "|", color.silhouette, 1);
  for (let dx = 0; dx < 4; dx++)
    scene.plot(x + dx, top, "-", color.silhouette, 1);
  scene.plot(
    lampX,
    top + 1,
    "o",
    scene.paper ? color.silhouette : color.lamp,
    1,
  );
  const benchX = x - 13;
  for (let dx = 0; dx < 9; dx++) {
    const xx = benchX + dx;
    scene.plot(xx, base - 3, "=", color.silhouette, 1);
    scene.plot(xx, base - 2, "_", color.silhouette, 1);
    const shadow = Math.round(2 + mood.warm * 35);
    const offset = scene.sunX > x ? -shadow : shadow;
    scene.plot(xx + offset, base + 1, ".", color.silhouette, 0.55);
    if (dx === 1 || dx === 7)
      scene.plot(xx, base - 1, "|", color.silhouette, 1);
  }
}
