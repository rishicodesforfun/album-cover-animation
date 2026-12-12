export const effects = [];
import pixelate from "./pixelate.js";
effects.push(pixelate);
import glitch from "./glitch.js";
effects.push(glitch);
import halftone from "./halftone.js";
effects.push(halftone);
import wave from "./wave.js";
effects.push(wave);
import vhs from "./vhs.js";
effects.push(vhs);
import kenburns from "./kenburns.js";
effects.push(kenburns);
export const effectDefaults = (effect) =>
  Object.fromEntries(effect.params.map((p) => [p.key, p.default]));
