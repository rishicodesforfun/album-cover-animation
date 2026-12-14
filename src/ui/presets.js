import { effects } from "../effects/index.js";
import { readEffectParams, readStyle } from "../engine/animation-options.js";

export function validatePreset(input) {
  const effect =
    input?.version === 1 && effects.find((item) => item.id === input.effect);
  if (!effect) throw new Error("Choose a valid phanim preset.");
  return {
    effect: effect.id,
    params: readEffectParams(effect, input.params, Number),
    style: readStyle(input.style, Number),
  };
}

export function downloadJSON(data) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "phanim-preset.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
