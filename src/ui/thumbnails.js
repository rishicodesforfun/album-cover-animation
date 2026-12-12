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
    return () => {};
  }
  const targets = [...root.querySelectorAll("[data-thumbnail]")].map(
    (canvas) => ({
      canvas,
      ctx: canvas.getContext("2d"),
      effect: effects.find((e) => e.id === canvas.dataset.thumbnail),
    }),
  );
  const visible = new Set();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
    },
    { rootMargin: "100px" },
  );
  targets.forEach((t) => io.observe(t.canvas));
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
            effectDefaults(target.effect),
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
  return () => {
    cancelAnimationFrame(frame);
    io.disconnect();
    renderer.dispose();
  };
}
