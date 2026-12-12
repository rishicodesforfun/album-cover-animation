import { isExporting } from "../engine/activity.js";
import { Renderer } from "../engine/renderer.js";
import { defaults } from "../engine/state.js";
import { effects, effectDefaults } from "../effects/index.js";
export function thumbnails(root, image, onError) {
  const source = document.createElement("canvas");
  source.width = source.height = 144;
  let renderer;
  try {
    renderer = new Renderer(source);
    renderer.setImage(image);
  } catch (e) {
    onError?.(e);
    return Object.assign(() => {}, { refresh() {} });
  }
  const tracked = new Map();
  const visible = new Set();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries)
      if (e.isIntersecting) visible.add(e.target);
      else visible.delete(e.target);
  });
  let targets = [];
  function refresh() {
    const canvases = new Set(root.querySelectorAll("[data-thumbnail]"));
    for (const canvas of tracked.keys()) {
      if (canvases.has(canvas)) continue;
      io.unobserve(canvas);
      visible.delete(canvas);
      tracked.delete(canvas);
    }
    for (const canvas of canvases) {
      if (tracked.has(canvas)) continue;
      const effect = effects.find((e) => e.id === canvas.dataset.thumbnail);
      tracked.set(canvas, {
        canvas,
        ctx: canvas.getContext("2d"),
        effect,
        params: effectDefaults(effect),
      });
      io.observe(canvas);
    }
    targets = [...tracked.values()];
  }
  refresh();
  let frame,
    last = 0,
    cursor = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const draw = (t) => {
    if (!document.hidden && !isExporting() && t - last > 32) {
      last = t;
      for (let i = 0; i < targets.length; i++) {
        const target = targets[cursor++ % targets.length];
        if (!visible.has(target.canvas)) continue;
        if (reduced.matches && target.drawn) continue;
        try {
          renderer.render(
            target.effect,
            target.params,
            defaults,
            reduced.matches ? 1.25 : (t / 1000) % 5,
            { useMask: false },
          );
          target.ctx.clearRect(0, 0, 144, 144);
          target.ctx.drawImage(source, 0, 0);
          target.drawn = true;
          break;
        } catch (e) {
          onError?.(e);
          cancelAnimationFrame(frame);
          return;
        }
      }
    }
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  const stop = () => {
    cancelAnimationFrame(frame);
    io.disconnect();
    renderer.dispose();
  };
  return Object.assign(stop, { refresh });
}
