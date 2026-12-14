import { glyphRamp } from "../engine/glyph-atlas.js";
import { icon } from "./icons.js";

export const asciiBackground = `
  <canvas class="ascii-bg" aria-hidden="true"></canvas>
  <button class="ascii-toggle icon-only" type="button" aria-label="Pause ASCII background">${icon("pause")}</button>`;

const colors = 12;

function makeAtlas(style, width, height) {
  const atlas = document.createElement("canvas");
  atlas.width = width * glyphRamp.length;
  atlas.height = height * colors;
  const ctx = atlas.getContext("2d");
  ctx.font = `${Math.round(height * 0.86)}px ${style.getPropertyValue("--mono")}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const hairline = style.getPropertyValue("--hairline");
  const lime = style.getPropertyValue("--lime");
  for (let row = 0; row < colors; row++) {
    ctx.fillStyle = `color-mix(in srgb, ${hairline}, ${lime} ${(100 * row) / (colors - 1)}%)`;
    for (let i = 1; i < glyphRamp.length; i++)
      ctx.fillText(glyphRamp[i], (i + 0.5) * width, (row + 0.53) * height);
  }
  return atlas;
}

export function mountAsciiBackground(hero, cover) {
  const canvas = hero.querySelector(".ascii-bg");
  const toggle = hero.querySelector(".ascii-toggle");
  const ctx = canvas.getContext("2d");
  const source = document.createElement("canvas");
  const pixels = source.getContext("2d", { willReadFrequently: true });
  const style = getComputedStyle(hero);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let width, height, dx, dy, tileWidth, tileHeight, atlas, noise;
  let visible = false,
    ready = false,
    disposed = false,
    dirty = true;
  let frame = 0,
    last = null,
    elapsed = 0,
    pointer;
  let paused = false;

  function resize() {
    const { width: w, height: h } = hero.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const narrow = w < 640;
    const nextWidth = Math.max(1, Math.round(w * ratio));
    const nextHeight = Math.max(1, Math.round(h * ratio));
    const cols = Math.max(1, Math.ceil(w / (narrow ? 11 : 9)));
    const rows = Math.max(1, Math.ceil(h / (narrow ? 19 : 16)));
    if (
      width === nextWidth &&
      height === nextHeight &&
      cols === source.width &&
      rows === source.height
    )
      return;
    canvas.width = width = nextWidth;
    canvas.height = height = nextHeight;
    ctx.globalAlpha = 0.39;
    source.width = cols;
    source.height = rows;
    noise = pixels.createImageData(cols, rows);
    dx = width / cols;
    dy = height / rows;
    tileWidth = Math.ceil(dx);
    tileHeight = Math.ceil(dy);
    atlas = makeAtlas(style, tileWidth, tileHeight);
    dirty = true;
  }

  function draw(t) {
    const { width: cols, height: rows } = source;
    for (let y = 0; y < rows; y++) {
      const v = y / rows;
      for (let x = 0; x < cols; x++) {
        const u = x / cols;
        const warp =
          Math.sin(v * 6 - t * 0.6) + 0.45 * Math.cos(u * 11 + t * 0.3);
        const flow = Math.sin(u * 13 + v * 6 + warp * 1.8 - t * 0.8);
        const ripples = Math.sin(v * 23 - u * 11 + warp + t * 0.55);
        const grain = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
        const value =
          98 + flow * 55 + ripples * 35 + (grain - Math.floor(grain)) * 33;
        const i = (y * cols + x) * 4;
        noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = value;
        noise.data[i + 3] = 255;
      }
    }
    pixels.putImageData(noise, 0, 0);
    pixels.save();
    pixels.scale(cols / width, rows / height);
    const size = Math.min(height * 0.87, width * 0.75);
    pixels.translate(
      width * 0.76 + Math.sin(t * 0.28) * width * 0.06,
      height * 0.49 + Math.cos(t * 0.32) * height * 0.08,
    );
    pixels.rotate(-0.19 + Math.sin(t * 0.31) * 0.13);
    pixels.globalAlpha = 0.62;
    pixels.drawImage(cover, -size / 2, -size / 2, size, size);
    pixels.restore();

    const { data } = pixels.getImageData(0, 0, cols, rows);
    ctx.clearRect(0, 0, width, height);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const px = x * dx,
          py = y * dy;
        const vx = pointer ? pointer.x - px - dx / 2 : 0;
        const vy = pointer ? pointer.y - py - dy / 2 : 0;
        const influence = pointer
          ? Math.max(0, 1 - Math.hypot(vx, vy) / (dx * 12))
          : 0;
        const level = Math.min(
          1,
          (data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722) /
            255 +
            influence * 0.43,
        );
        const glyph = Math.round(level * (glyphRamp.length - 1));
        if (!glyph) continue;
        const color = Math.round(level * (colors - 1));
        ctx.drawImage(
          atlas,
          glyph * tileWidth,
          color * tileHeight,
          tileWidth,
          tileHeight,
          px + vx * influence * 0.15,
          py + vy * influence * 0.15,
          dx,
          dy,
        );
      }
    }
  }

  function update() {
    if (disposed || !ready || !visible || document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = null;
      return;
    }
    if (!frame && (dirty || (!reduced.matches && !paused)))
      frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    if (dirty || last === null || now - last >= 1000 / 30) {
      if (last !== null && !reduced.matches) elapsed += (now - last) / 1000;
      draw(reduced.matches ? 0 : elapsed);
      dirty = false;
      last = now;
    }
    update();
  }
  function measure() {
    if (ready) resize();
    update();
  }
  function motionChange() {
    toggle.hidden = reduced.matches;
    cancelAnimationFrame(frame);
    frame = 0;
    last = null;
    pointer = null;
    dirty = true;
    update();
  }
  function move(event) {
    if (reduced.matches || event.pointerType === "touch") return;
    const rect = hero.getBoundingClientRect();
    pointer = {
      x: ((event.clientX - rect.left) * width) / rect.width,
      y: ((event.clientY - rect.top) * height) / rect.height,
    };
  }
  function leave() {
    pointer = null;
  }
  toggle.onclick = () => {
    paused = !paused;
    toggle.setAttribute(
      "aria-label",
      paused ? "Play ASCII background" : "Pause ASCII background",
    );
    toggle.innerHTML = icon(paused ? "play" : "pause");
    cancelAnimationFrame(frame);
    frame = 0;
    last = null;
    update();
  };
  toggle.hidden = reduced.matches;
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) leave();
    update();
  });
  const observer = new ResizeObserver(measure);
  intersection.observe(hero);
  observer.observe(hero);
  window.addEventListener("resize", measure);
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", motionChange);
  hero.addEventListener("pointermove", move);
  hero.addEventListener("pointerleave", leave);
  document.fonts
    .load('400 16px "IBM Plex Mono"', glyphRamp)
    .catch(() => {})
    .then(() => {
      if (disposed) return;
      ready = true;
      measure();
    });

  return () => {
    disposed = true;
    update();
    observer.disconnect();
    intersection.disconnect();
    window.removeEventListener("resize", measure);
    document.removeEventListener("visibilitychange", update);
    reduced.removeEventListener("change", motionChange);
    hero.removeEventListener("pointermove", move);
    hero.removeEventListener("pointerleave", leave);
  };
}
