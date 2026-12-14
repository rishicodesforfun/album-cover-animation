// Timing, spacing, and quality limits for the ASCII scene.
export const LOOP = 12;
export const grid = {
  desktop: [9, 16],
  mobile: [11, 19],
  breakpoint: 640,
  maxCells: 9000,
  minCols: 50,
  minRows: 28,
  dpr: 1.5,
};
export const quality = {
  fps: 24,
  atlasHz: 10,
  bloomInterval: 3,
  slowFrame: 22,
  sampleMs: 2000,
  targetMs: 4,
};
export const timing = { auto: 14, transition: 1.2, gust: 0.6 };
export const gustRadius = 10;
export const glyphs = " .`':-+=#oO~,%*|/\\_\u0022;^";
export const color = {
  sky: 0,
  ridge: 5,
  litRidge: 8,
  ground: 11,
  cloud: 16,
  sun: 17,
  halo: 18,
  lamp: 19,
  silhouette: 20,
  leaf: 21,
  particle: 22,
  alternate: 23,
  third: 24,
  star: 25,
  moon: 26,
  crater: 27,
  mist: 28,
  aurora: 29,
  auroraAlt: 30,
  rain: 31,
};
export const particleCounts = [70, 40, 60, 140, 200];
export const treeLeaves = [0.55, 1, 0.6, 0];
export const opacity = { sky: 0.9, ground: 0.6 };
export const tau = Math.PI * 2;
