// Value noise forms ridge profiles. A Bayer matrix breaks up flat color bands.
import { mulberry32 } from "./rng.js";
const random = mulberry32(8427);
const lattice = Float32Array.from({ length: 256 }, random);
export const bayer = new Uint8Array([
  0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5,
]);
export function noise(x) {
  const i = Math.floor(x),
    f = x - i;
  return (
    lattice[i & 255] +
    (lattice[(i + 1) & 255] - lattice[i & 255]) * f * f * (3 - 2 * f)
  );
}
export function ridgeNoise(x) {
  return (
    (noise(x) * 8 + noise(x * 2) * 4 + noise(x * 4) * 2 + noise(x * 8)) / 15
  );
}
export const dither = (x, y) => (bayer[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
