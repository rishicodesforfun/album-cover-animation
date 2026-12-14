// Fixed particle pools use whole cycles, fade at lifetime boundaries, and reuse storage.
import { color, particleCounts, tau } from "./config.js";
import { mulberry32 } from "./rng.js";
const random = mulberry32(40183);
const pools = particleCounts.map((size) =>
  Float32Array.from({ length: size * 5 }, random),
);

export function particles(scene, phase) {
  const { cols, rows, mood, weights, low } = scene;
  for (let kind = 0; kind < pools.length; kind++) {
    const pool = pools[kind];
    const weight =
      kind === 4
        ? mood.storm
        : weights[kind] * mood.rate * (1 - mood.storm * 0.7);
    if (weight < 0.025) continue;
    const step = low ? 10 : 5;
    for (let i = 0; i < pool.length; i += step) {
      const depth = Math.floor(pool[i + 1] * 3);
      const cycles = kind === 3 ? depth + 1 : Math.floor(pool[i + 1] * 3) + 1;
      const time = (phase * cycles + pool[i + 2]) % 1;
      const fade = Math.min(1, time * 9, (1 - time) * 9) * weight;
      const arc = tau * (phase * cycles + pool[i + 3]);
      let u = pool[i],
        v = time,
        glyph = "~",
        tone = color.particle,
        brightness = fade;
      if (kind === 0) {
        u += Math.sin(arc * 2) * 0.028 + time * 0.1 * mood.wind;
        glyph = pool[i + 4] > 0.4 ? "~" : ",";
      } else if (kind === 1) {
        u += Math.sin(arc) * 0.044;
        v = 0.65 + pool[i + 2] * 0.34 + Math.cos(arc * 2) * 0.028;
        glyph = "*";
        brightness = weight * Math.max(0, Math.sin(arc)) ** 3;
      } else if (kind === 2) {
        u += Math.sin(arc * 2) * 0.07 + time * 0.12 * mood.wind;
        glyph = Math.sin(arc * 3) > 0 ? "~" : "%";
        tone += depth;
      } else if (kind === 3) {
        u += Math.sin(arc) * 0.035 + time * 0.14 * mood.wind;
        glyph = ".+*"[depth];
        tone += Number(depth === 0);
      } else {
        u += time * mood.wind * 0.19;
        glyph = mood.wind > 0.55 ? "/" : "|";
        tone = color.rain;
        brightness *= 0.78;
      }
      const x = Math.floor(((u + 1) % 1) * cols),
        y = Math.floor(v * rows);
      scene.plot(x, y, glyph, tone, brightness);
      if (kind === 4) scene.plot(x - 1, y + 1, glyph, tone, brightness * 0.64);
    }
  }
}
