import { effects, effectDefaults } from "../effects/index.js";
import { defaults } from "../engine/state.js";
const byId = new Map(effects.map((effect) => [effect.id, effect]));
export function preparedClip(clip, regions) {
  const effect = byId.get(clip.layers.length ? "wave" : clip.effectId);
  const params = {
    ...effectDefaults(effect),
    ...(clip.layers.length ? { amplitude: 0 } : clip.params),
  };
  const layers = clip.layers.flatMap(({ region, params, ...settings }) => {
    const base = regions?.[region];
    return base
      ? [
          {
            ...base,
            ...settings,
            params: {
              ...effectDefaults(byId.get(settings.effectId)),
              ...params,
            },
          },
        ]
      : [];
  });
  return {
    effect,
    params,
    layers,
    style: { ...defaults, duration: clip.duration },
  };
}
