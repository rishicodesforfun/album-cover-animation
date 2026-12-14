export const defaults = {
  opacity: 1,
  speed: 1,
  easing: "linear",
  duration: 5,
  fps: 30,
  pixelSize: 1,
  brightness: 0,
  contrast: 1,
  saturation: 1,
  hue: 0,
  posterize: 0,
  duotone: 0,
  grain: 0,
  vignette: 0,
  aberration: 0,
  scanlines: 0,
  blend: "normal",
  curve: "flat",
  seed: 1,
  get background() {
    return getComputedStyle(document.documentElement)
      .getPropertyValue("--bg")
      .trim();
  },
  aspect: "1:1",
  invert: false,
  feather: 0,
};
export function dimensions(aspect, image, max = 1080) {
  const ratio =
    aspect === "original"
      ? image.width / image.height
      : { "1:1": 1, "9:16": 9 / 16, "16:9": 16 / 9 }[aspect] || 1;
  return ratio >= 1
    ? [max, Math.max(1, Math.round(max / ratio))]
    : [Math.max(1, Math.round(max * ratio)), max];
}
