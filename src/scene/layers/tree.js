// A seeded sapling branches five times. Wind bends its slender upper limbs.
import { color, tau } from "../config.js";
import { mulberry32 } from "../rng.js";
const random = mulberry32(8101);
const branches = [];

function grow(x, y, length, angle, depth) {
  const xx = x + length * Math.sin(angle),
    yy = y - length * Math.cos(angle);
  branches.push({ x, y, xx, yy, leaf: depth <= 1 ? random() : -1 });
  if (!depth) return;
  grow(
    xx,
    yy,
    length * (0.58 + random() * 0.2),
    angle - 0.24 - random() * 0.55,
    depth - 1,
  );
  grow(
    xx,
    yy,
    length * (0.57 + random() * 0.2),
    angle + 0.24 + random() * 0.55,
    depth - 1,
  );
}
grow(0, 0, 6.8, -0.08, 5);

export function tree(scene, phase, gust) {
  const root = Math.floor(scene.cols * 0.28);
  const ground = scene.ground[root] + 1;
  const bend = Math.sin(phase * tau * 2) * scene.mood.wind * 0.2 + gust * 0.15;
  const scale = Math.min(1.15, scene.rows / 48);
  for (const branch of branches) {
    const dx = branch.xx - branch.x,
      dy = branch.yy - branch.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.5));
    const glyph =
      Math.abs(dx) < Math.abs(dy) * 0.48 ? "|" : dx > 0 === dy > 0 ? "\\" : "/";
    for (let step = 0; step <= steps; step++) {
      const y = branch.y + (dy * step) / steps;
      const x = branch.x + (dx * step) / steps - y * bend;
      scene.plot(
        Math.round(root + x * scale),
        Math.round(ground + y * scale),
        glyph,
        color.silhouette,
        1,
      );
    }
    if (branch.leaf >= 0 && branch.leaf < scene.mood.leaves) {
      const x = Math.round(root + (branch.xx - branch.yy * bend) * scale);
      const y = Math.round(ground + branch.yy * scale);
      scene.plot(
        x,
        y,
        branch.leaf > 0.25 ? "+" : "*",
        scene.weights[1] > 0.5 ? color.ground : color.leaf,
        0.88,
      );
    }
  }
}
