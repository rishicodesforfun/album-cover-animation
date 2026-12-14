export function dotField(canvas) {
  const ctx = canvas.getContext("2d"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)"),
    dots = Array.from({ length: 140 }, (_, i) => ({
      x: Math.sin(i * 83.3) * 0.5 + 0.5,
      y: Math.cos(i * 27.1) * 0.5 + 0.5,
      r: i % 3 === 0 ? 2 : 1,
    }));
  let frame,
    w,
    h,
    pointer = { x: -1000, y: -1000 };
  const style = getComputedStyle(document.documentElement),
    ash = style.getPropertyValue("--text-muted").trim(),
    lime = style.getPropertyValue("--accent").trim();
  const draw = (t) => {
    ctx.clearRect(0, 0, w, h);
    for (const d of dots) {
      let x = d.x * w + Math.sin(t * 0.0001 + d.y * 9) * 5,
        y = d.y * h + Math.cos(t * 0.0001 + d.x * 9) * 5;
      const dx = x - pointer.x,
        dy = y - pointer.y,
        dist = Math.hypot(dx, dy),
        near = dist < 100;
      if (near && dist > 0) {
        x += (dx / dist) * (100 - dist) * 0.2;
        y += (dy / dist) * (100 - dist) * 0.2;
      }
      ctx.fillStyle = near ? lime : ash;
      ctx.globalAlpha = near ? 0.9 : 0.35;
      ctx.beginPath();
      ctx.arc(x, y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!reduced.matches && !document.hidden)
      frame = requestAnimationFrame(draw);
  };
  const restart = () => {
    cancelAnimationFrame(frame);
    if (!document.hidden) draw(0);
  };
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    canvas.width = w * devicePixelRatio;
    canvas.height = h * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    restart();
  };
  const move = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const leave = () => (pointer = { x: -1000, y: -1000 });
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  document.addEventListener("visibilitychange", restart);
  canvas.parentElement.addEventListener("pointermove", move);
  canvas.parentElement.addEventListener("pointerleave", leave);
  reduced.addEventListener("change", restart);
  resize();
  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    document.removeEventListener("visibilitychange", restart);
    reduced.removeEventListener("change", restart);
    canvas.parentElement?.removeEventListener("pointermove", move);
    canvas.parentElement?.removeEventListener("pointerleave", leave);
  };
}
