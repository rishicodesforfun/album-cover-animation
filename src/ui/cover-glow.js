import { layerCanvas } from "../engine/layers.js";

export function coverGlow(target) {
  const canvas = layerCanvas(8, 8);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  return (source) => {
    context.clearRect(0, 0, 8, 8);
    context.drawImage(source, 0, 0, 8, 8);
    const { data } = context.getImageData(0, 0, 8, 8);
    let r = 0,
      g = 0,
      b = 0,
      count = 0;
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3] / 255;
      r += data[i] * alpha;
      g += data[i + 1] * alpha;
      b += data[i + 2] * alpha;
      count += alpha;
    }
    if (count)
      target.style.setProperty(
        "--art-glow",
        `rgb(${Math.round(r / count)}, ${Math.round(g / count)}, ${Math.round(b / count)})`,
      );
  };
}
