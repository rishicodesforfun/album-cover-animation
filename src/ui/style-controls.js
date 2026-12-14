import { layerCopy } from "./content.js";
import { Field, Slider, Select, Toggle, ColorPicker } from "./components.js";
import { Collapsible } from "./components/collapsible.js";
import { defaults } from "../engine/state.js";

export const styleRanges = [
  ["opacity", "Effect opacity", 0, 1, 0.01],
  ["speed", "Speed", 0.1, 3, 0.05],
  ["duration", "Duration (seconds)", 3, 8, 0.5],
  ["pixelSize", "Pixel size", 1, 64, 1],
  ["brightness", "Brightness", -0.5, 0.5, 0.01],
  ["contrast", "Contrast", 0, 2, 0.01],
  ["saturation", "Saturation", 0, 2, 0.01],
  ["hue", "Hue shift", -180, 180, 1],
  ["posterize", "Posterize (0 = off)", 0, 16, 1],
  ["grain", "Grain", 0, 1, 0.01],
  ["vignette", "Vignette", 0, 1, 0.01],
  ["aberration", "Chromatic aberration", 0, 1, 0.01],
  ["scanlines", "Scanlines", 0, 1, 0.01],
];

export const rangeDef = (key) => {
  const [k, label, min, max, step] = styleRanges.find((r) => r[0] === key);
  return { key: k, label, min, max, step, default: defaults[k] };
};

export function styleControls(style, group) {
  const range = (key) => Slider(rangeDef(key), style[key]);
  const ranges = (keys) => keys.map(range).join("");
  const select = (label, key, options) =>
    Select(label, key, options, style[key]);
  if (group === "look")
    return `
    ${select("Aspect ratio", "aspect", ["1:1", "9:16", "16:9", ["original", "Original"]])}
    ${ranges(["opacity", "brightness", "contrast", "saturation"])}
    ${Collapsible(
      "Color and compositing",
      ranges(["hue", "posterize", "pixelSize"]) +
        Toggle("Duotone", "duotone", style.duotone) +
        select("Blend mode", "blend", [
          ["normal", "Normal"],
          ["multiply", "Multiply"],
          ["screen", "Screen"],
          ["overlay", "Overlay"],
          ["difference", "Difference"],
        ]) +
        ColorPicker("Background color", "background", style.background),
    )}
  `;
  if (group === "motion")
    return `
    ${ranges(["speed", "duration"])}
    ${select("Frames per second", "fps", [24, 30, 60])}
    ${select("Easing", "easing", [
      ["linear", "Linear"],
      ["ease-in-out", "Ease in and out"],
      ["bounce", "Bounce"],
    ])}
    ${Collapsible(
      "Intensity and seed",
      select("Intensity over time", "curve", [
        ["flat", "Flat"],
        ["fade in", "Fade in"],
        ["fade out", "Fade out"],
        ["pulse", "Pulse"],
      ]) +
        Field(
          "Seed",
          `data-group="style" data-key="seed" type="number" min="0" max="99999" value="${style.seed}"`,
        ) +
        '<button id="random-seed">New seed</button>',
    )}
  `;
  return Collapsible(
    "Texture",
    ranges(["grain", "vignette", "aberration", "scanlines"]),
  );
}

export function presetControls() {
  return `${Field("Preset name", 'id="preset-name" type="text" maxlength="60" value="My preset"')}
    <div class="button-row"><button id="save-preset">Save locally</button><button id="load-preset">Load saved</button></div>
    <div class="button-row"><button id="export-preset">Export JSON</button><button id="import-preset">Import JSON</button></div>
    <input id="preset-file" type="file" accept=".json,application/json" hidden>
    <p class="keyboard-note">${layerCopy.presetNote}</p>
    <label class="toggle">${layerCopy.reuse}<input type="checkbox" id="reuse-preset"></label>`;
}
