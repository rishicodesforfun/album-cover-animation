const layerNames = { title: "the title", shape: "the main shape" };
function clip(title, effectId, params, region) {
  return {
    title,
    caption: region ? `On ${layerNames[region]}` : "On the whole cover",
    effectId,
    params,
    duration: 4,
    layers: region
      ? [
          {
            region,
            name: layerNames[region].slice(4),
            effectId,
            params,
            opacity: 1,
            feather: 2,
            blend: "normal",
            visible: true,
          },
        ]
      : [],
  };
}
export const sets = [
  {
    title: "Motion",
    icon: "motion",
    cover: "rings",
    clips: [
      clip("Float", "float", { height: 0.05, sway: 0.027 }, "title"),
      clip("Swing", "swing", { angle: 14, lean: 0.018 }, "shape"),
      clip("Heartbeat", "heartbeat", {}, "shape"),
      clip("Wobble", "wobble", {}, "title"),
    ],
  },
  {
    title: "Glitch and tape",
    icon: "zap",
    cover: "solar",
    clips: [
      clip("Glitch slice", "glitch", { intensity: 0.7, jitter: 0.72 }, "title"),
      clip("RGB split", "rgb", { amount: 0.036, angle: 14 }),
      clip("VHS scanlines", "vhs", { noise: 0.64 }),
      clip("Mosaic dissolve", "mosaic", { tiles: 31, depth: 0.76 }, "shape"),
    ],
  },
  {
    title: "Light",
    icon: "spark",
    cover: "drift",
    clips: [
      clip("Glow pulse", "glow", { strength: 0.78, threshold: 0.31 }),
      clip("Shimmer sweep", "shimmer", { width: 0.11, strength: 0.9 }, "shape"),
      clip("Blink/fade", "blink", {}, "title"),
      clip("Color cycle", "color-cycle", { hueRange: 40, amount: 1 }),
    ],
  },
  {
    title: "Distort",
    icon: "wave",
    cover: "rings",
    clips: [
      clip("Wave ripple", "wave", { amplitude: 0.04, frequency: 29 }),
      clip("Swirl", "swirl", { twist: 2.65, radius: 0.46 }, "shape"),
      clip("Melt", "melt", { drip: 0.14, columns: 25 }),
      clip("Echo trail", "echo", { offset: 0.043, strength: 0.57 }, "title"),
    ],
  },
  {
    title: "Pixel",
    icon: "grid",
    cover: "solar",
    clips: [
      clip("Pixelate", "pixelate", {}, "title"),
      clip("Halftone", "halftone", { dotSize: 15 }),
      clip("Zoom pulse", "kenburns", { zoom: 1.2, drift: 38 }),
      clip("Slide drift", "slide", {}, "shape"),
    ],
  },
];
