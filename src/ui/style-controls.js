import { layerCopy } from "./content.js";
import { Slider, Select, Toggle, ColorPicker } from "./components.js";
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
export function styleControls(s) {
  const range = (k) => Slider(rangeDef(k), s[k]);
  return `<p class="eyebrow">THE FINISHING TOUCHES</p><h2 class="panel-title">Make it yours.</h2><p class="panel-help">Double-click a slider to reset it.</p>${range("opacity")}${range("speed")}${Select("Easing", "easing", ["linear", "ease-in-out", "bounce"], s.easing)}${range("duration")}${Select("Frames per second", "fps", [24, 30, 60], s.fps)}${range("pixelSize")}<div class="control-group"><p class="eyebrow">COLOR GRADING</p>${["brightness", "contrast", "saturation", "hue", "posterize"].map(range).join("")}${Toggle("Duotone", "duotone", s.duotone)}</div><div class="control-group"><p class="eyebrow">TEXTURE & COMPOSITING</p>${["grain", "vignette", "aberration", "scanlines"].map(range).join("")}${Select("Blend mode", "blend", ["normal", "multiply", "screen", "overlay", "difference"], s.blend)}${Select("Intensity over time", "curve", ["flat", "fade in", "fade out", "pulse"], s.curve)}</div><div class="control-group"><p class="eyebrow">CANVAS</p><label class="control"><span class="control-label">Seed</span><input aria-label="Seed" data-group="style" data-key="seed" type="number" min="0" max="99999" value="${s.seed}"></label><button id="random-seed">New seed</button>${ColorPicker("Background color", "background", s.background)}${Select("Aspect ratio", "aspect", ["1:1", "9:16", "16:9", "original"], s.aspect)}</div><div class="control-group"><p class="eyebrow">PRESETS</p><label class="control"><span class="control-label">Preset name</span><input id="preset-name" aria-label="Preset name" type="text" maxlength="60" value="My preset"></label><div class="button-row"><button id="save-preset">Save locally</button><button id="load-preset">Load saved</button></div><div class="button-row"><button id="export-preset">Export JSON</button><button id="import-preset">Import JSON</button></div><input id="preset-file" type="file" accept=".json,application/json" hidden><p class="keyboard-note">${layerCopy.presetNote}</p><label class="toggle">${layerCopy.reuse}<input type="checkbox" id="reuse-preset"></label></div>`;
}
