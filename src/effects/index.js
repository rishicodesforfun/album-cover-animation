import pixelate from './pixelate.js';
import glitch from './glitch.js';
import halftone from './halftone.js';
import wave from './wave.js';
import vhs from './vhs.js';
import kenburns from './kenburns.js';
export const effects=[pixelate,glitch,halftone,wave,vhs,kenburns];
export const effectDefaults=effect=>Object.fromEntries(effect.params.map(p=>[p.key,p.default]));
