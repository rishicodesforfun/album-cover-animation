import { defaults } from "../engine/state.js";
import { effects, effectDefaults } from "../effects/index.js";
import { styleRanges } from "./style-controls.js";
// Only known keys and finite, bounded values reach the GPU from imported JSON.
export function validatePreset(input) {
  if (
    !input ||
    input.version !== 1 ||
    !effects.some((e) => e.id === input.effect)
  )
    throw new Error("This is not an Anim Album preset.");
  const effect = effects.find((e) => e.id === input.effect),
    params = effectDefaults(effect),
    style = { ...defaults };
  for (const p of effect.params) {
    const n = Number(input.params?.[p.key]);
    if (Number.isFinite(n)) params[p.key] = Math.max(p.min, Math.min(p.max, n));
  }
  for (const [key, , min, max] of styleRanges) {
    const n = Number(input.style?.[key]);
    if (Number.isFinite(n)) style[key] = Math.max(min, Math.min(max, n));
  }
  for (const [key, choices] of Object.entries({
    easing: ["linear", "ease-in-out", "bounce"],
    blend: ["normal", "multiply", "screen", "overlay", "difference"],
    curve: ["flat", "fade in", "fade out", "pulse"],
    aspect: ["1:1", "9:16", "16:9", "original"],
    fps: [24, 30, 60],
  }))
    if (choices.includes(input.style?.[key])) style[key] = input.style[key];
  if (/^#[a-f\d]{6}$/i.test(input.style?.background))
    style.background = input.style.background;
  style.seed = Math.min(
    99999,
    Math.max(0, Math.round(Number(input.style?.seed) || 1)),
  );
  style.duotone = Number(!!input.style?.duotone);
  return { effect: effect.id, params, style };
}
export function downloadJSON(data) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "anim-album-preset.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
