import { readFileSync } from "node:fs";

const css = readFileSync(
  new URL("../src/ui/styles/tokens.css", import.meta.url),
  "utf8",
);
const tokens = new Map(
  Array.from(css.matchAll(/--([\w-]+):\s*([^;]+);/g), (match) =>
    match.slice(1),
  ),
);
function rgb(name) {
  const value = tokens.get(name).trim();
  if (value.startsWith("#"))
    return [...value.slice(1).matchAll(/../g)]
      .map(([channel]) => parseInt(channel, 16))
      .concat(1);
  return value.match(/[\d.]+/g).map(Number);
}
function over(foreground, background) {
  return foreground
    .slice(0, 3)
    .map((v, i) => v * foreground[3] + (1 - foreground[3]) * background[i])
    .concat(1);
}
function luma(color) {
  const [r, g, b] = color
    .slice(0, 3)
    .map((v) => v / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const solid = ["bg", "bg-raised", "surface", "surface-hover"].map((name) => [
  name,
  rgb(name),
]);
const glass = ["glass-1", "glass-2", "glass-3"].map((name) => [
  name,
  over(
    rgb("glass-fill-start"),
    over(
      rgb(name),
      name === "glass-3" ? [255, 255, 255, 1] : rgb("glass-base"),
    ),
  ),
]);
let count = 0,
  minimum = Infinity;
function check(label, text, background) {
  const a = luma(over(text, background)),
    b = luma(background);
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  minimum = Math.min(minimum, ratio);
  count++;
  if (ratio < 4.5) {
    console.error(`${label}: ${ratio.toFixed(2)}:1`);
    process.exitCode = 1;
  }
}
for (const [surface, background] of [...solid, ...glass])
  for (const text of [
    "text",
    "text-muted",
    "text-faint",
    "accent-text",
    "danger",
    "success",
  ])
    check(`${text} on ${surface}`, rgb(text), background);
const start = rgb("fill-start"),
  end = rgb("fill-end");
for (let i = 0; i <= 100; i++) {
  const point = start.map((v, n) => v + ((end[n] - v) * i) / 100);
  check(`White on action gradient at ${i}%`, rgb("accent-contrast"), point);
}
console.log(`Checked ${count} text pairs. Minimum ${minimum.toFixed(2)}:1.`);
