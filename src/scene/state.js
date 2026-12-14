// The visitor's clock chooses the opening scene. Manual picks pause cycling.
import { timing, treeLeaves } from "./config.js";
import { moodParams } from "./moods.js";
import { buildPalettes } from "./palettes.js";

export function sceneState(now = new Date()) {
  const month = now.getMonth(),
    hour = now.getHours();
  const season =
    month < 2 || month === 11 ? 3 : month < 5 ? 0 : month < 8 ? 1 : 2;
  const mood = hour < 6 || hour >= 19 ? 2 : hour < 9 || hour >= 17 ? 1 : 0;
  return { season, mood, auto: true };
}

export function sceneTransition(selection) {
  const palettes = buildPalettes();
  const current = {
    ...moodParams[selection.mood],
    leaves: treeLeaves[selection.season],
  };
  const keys = Object.keys(current);
  const target = { ...current };
  const palette = palettes[selection.season][selection.mood].slice();
  let targetPalette = palette,
    active = false;
  const weights = new Float32Array(4);
  weights[selection.season] = 1;
  return {
    current,
    target,
    palette,
    weights,
    get active() {
      return active;
    },
    choose() {
      Object.assign(target, moodParams[selection.mood]);
      target.leaves = treeLeaves[selection.season];
      targetPalette = palettes[selection.season][selection.mood];
      active = true;
    },
    advance(delta, still) {
      if (!active) return false;
      const ratio = still ? 1 : 1 - Math.exp(-delta / timing.transition);
      let remaining = 0;
      for (const key of keys)
        current[key] += (target[key] - current[key]) * ratio;
      for (let i = 0; i < weights.length; i++)
        weights[i] += (Number(i === selection.season) - weights[i]) * ratio;
      for (let i = 0; i < palette.length; i++) {
        const diff = targetPalette[i] - palette[i];
        palette[i] += diff * ratio;
        remaining = Math.max(remaining, Math.abs(diff));
      }
      if (still || remaining < 0.001) {
        palette.set(targetPalette);
        Object.assign(current, target);
        weights.fill(0);
        weights[selection.season] = 1;
        active = false;
      }
      return true;
    },
  };
}
