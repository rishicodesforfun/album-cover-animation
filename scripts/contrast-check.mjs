import { readFileSync } from "node:fs";

const css = readFileSync(
  new URL("../src/ui/styles/tokens.css", import.meta.url),
  "utf8",
);
const surfaces = ["bg", "bg-raised", "surface", "surface-hover"];
const text = [
  "text",
  "text-muted",
  "text-faint",
  "accent-text",
  "danger",
  "success",
];
function linear(value) {
  const channel = value / 255;
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}
function luminance(hex) {
  const [r, g, b] = hex
    .match(/[\da-f]{2}/gi)
    .map((value) => linear(parseInt(value, 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
for (const theme of ["ink", "paper"]) {
  const block = css.split(`[data-theme="${theme}"] {`)[1].split("}")[0];
  const palette = new Map(
    Array.from(block.matchAll(/--([\w-]+):\s*(#[\da-f]{6})\s*;/gi), (match) =>
      match.slice(1),
    ),
  );
  const pairs = text.flatMap((name) =>
    surfaces.map((surface) => [name, surface]),
  );
  pairs.push(
    ["accent-contrast", "accent"],
    ["accent-contrast", "accent-hover"],
  );
  let min = Infinity;
  for (const [foreground, background] of pairs) {
    const values = [foreground, background].map((name) =>
      luminance(palette.get(name)),
    );
    const ratio = (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
    min = Math.min(min, ratio);
    if (ratio < 4.5) {
      console.error(
        `${theme}: ${foreground} on ${background} is ${ratio.toFixed(2)}:1`,
      );
      process.exitCode = 1;
    }
  }
  console.log(
    `${theme}: ${pairs.length} pairs checked, minimum ${min.toFixed(2)}:1`,
  );
}
