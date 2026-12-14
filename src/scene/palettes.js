// Read the scene colors from CSS and interpolate in linear light.
import { color } from "./config.js";
import { moodParams } from "./moods.js";
export const seasons = ["Spring", "Summer", "Autumn", "Winter"];
export const paletteLength = 32;

const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const srgb = (v) =>
  255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function readColors() {
  const css = getComputedStyle(document.documentElement);
  const read = (name) =>
    css
      .getPropertyValue("--scene-" + name)
      .trim()
      .match(/[\da-f]{2}/gi)
      .map((part) => linear(parseInt(part, 16) / 255));
  return {
    read,
    rows: seasons.map((name) =>
      css
        .getPropertyValue("--scene-" + name.toLowerCase())
        .match(/[\da-f]{6}/gi)
        .map((hex) =>
          hex.match(/../g).map((part) => linear(parseInt(part, 16) / 255)),
        ),
    ),
  };
}

export function buildPalettes() {
  const { read, rows } = readColors();
  const warm = read("warm"),
    cool = read("night"),
    shadow = read("shadow");
  const white = read("white");
  return rows.map(
    ([
      skyTop,
      skyLow,
      ridgeFar,
      ridgeMid,
      ridgeNear,
      grassTop,
      grassLow,
      particle,
      alternate,
      third,
      lamp,
    ]) =>
      moodParams.map((mood) => {
        const palette = [];
        for (let i = 0; i < 5; i++) palette.push(mix(skyTop, skyLow, i / 4));
        for (const ridge of [ridgeFar, ridgeMid, ridgeNear])
          palette.push(ridge);
        for (const ridge of [ridgeFar, ridgeMid, ridgeNear])
          palette.push(mix(ridge, skyLow, 0.44));
        for (let i = 0; i < 5; i++)
          palette.push(mix(grassTop, grassLow, i / 4));
        palette.push(mix(skyTop, shadow, mood.storm * 0.78 + 0.18));
        palette.push(
          white,
          warm,
          lamp,
          shadow,
          particle,
          particle,
          alternate,
          third,
          white,
          cool,
          mix(cool, shadow, 0.25),
          mix(skyLow, white, 0.3),
          read("aurora"),
          read("aurora-alt"),
          cool,
        );
        return Float32Array.from(
          palette.flatMap((rgb, i) => {
            const luminous =
              (i >= color.sun && i <= color.lamp) ||
              (i >= color.star && i <= color.crater) ||
              i >= color.aurora;
            let graded = mix(
              rgb,
              warm,
              mood.warm * (i < 5 ? 0.25 + i / 4 : 0.75),
            );
            graded = mix(graded, cool, mood.night * 0.16);
            const luma =
              graded[0] * 0.2126 + graded[1] * 0.7152 + graded[2] * 0.0722;
            return graded.map((v) =>
              Math.max(
                0,
                ((luma + (v - luma) * mood.saturation) * mood.contrast -
                  (mood.contrast - 1) * 0.13) *
                  (luminous ? 1 : mood.light),
              ),
            );
          }),
        );
      }),
  );
}

export function atlasColor(palette, i, paper) {
  const factor = paper ? 0.75 : 1;
  return `rgb(${srgb(palette[3 * i]) * factor}, ${srgb(palette[3 * i + 1]) * factor}, ${srgb(palette[3 * i + 2]) * factor})`;
}
