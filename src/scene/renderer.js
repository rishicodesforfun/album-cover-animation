// Shade a reusable cell grid, then blit pre-rendered glyphs to the visible canvas.
import { color, glyphs, grid, gustRadius, opacity, tau } from "./config.js";
import { atlasColor, paletteLength } from "./palettes.js";
import { sky } from "./layers/sky.js";
import { celestial } from "./layers/celestial.js";
import { cloudLines, clouds } from "./layers/clouds.js";
import { ridgeLines, ridges } from "./layers/ridges.js";
import { slopeLines, slope } from "./layers/slope.js";
import { lamp } from "./layers/lamp.js";
import { tree } from "./layers/tree.js";
import { particles } from "./particles.js";
import { mist } from "./layers/mist.js";

const lookup = new Uint8Array(128);
for (let i = 0; i < glyphs.length; i++) lookup[glyphs.charCodeAt(i)] = i;

export class SceneRenderer {
  constructor(canvas, transition) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.atlas = document.createElement("canvas");
    this.atlasCtx = this.atlas.getContext("2d");
    this.mood = transition.current;
    this.weights = transition.weights;
    this.palette = transition.palette;
    this.gustX = -100;
    this.gustY = -100;
    this.gust = 0;
    this.lastOpacity = -1;
  }
  resize(width, height, low) {
    const [cw, ch] = width < grid.breakpoint ? grid.mobile : grid.desktop;
    const scale = Math.min(
      1,
      Math.sqrt(grid.maxCells / ((width * height) / cw / ch)),
    );
    let cols = Math.max(1, Math.floor((width / cw) * scale));
    const rows = Math.max(1, Math.floor((height / ch) * scale));
    if (low)
      cols = Math.max(Math.min(cols, grid.minCols), Math.floor(cols * 0.75));
    const ratio = Math.min(devicePixelRatio || 1, grid.dpr);
    const w = Math.max(1, Math.round(width * ratio)),
      h = Math.max(1, Math.round(height * ratio));
    if (
      this.cols === cols &&
      this.rows === rows &&
      this.canvas.width === w &&
      this.canvas.height === h
    )
      return false;
    this.low = low;
    this.canvas.width = w;
    this.canvas.height = h;
    this.cols = cols;
    this.rows = rows;
    this.dx = w / cols;
    this.dy = h / rows;
    this.tw = Math.ceil(this.dx);
    this.th = Math.ceil(this.dy);
    this.atlas.width = this.tw * glyphs.length;
    this.atlas.height = this.th * paletteLength;
    this.cells = new Uint8Array(cols * rows);
    this.colors = new Uint8Array(cols * rows);
    this.alphas = new Uint8Array(cols * rows);
    this.cloudA = new Float32Array(cols);
    this.cloudB = new Float32Array(cols);
    this.ridge = new Float32Array(cols * 3);
    this.ground = new Int16Array(cols);
    this.reeds = new Float32Array(rows);
    this.sunX = cols * 0.75;
    return true;
  }
  paintAtlas(paper) {
    this.paper = paper;
    const { atlasCtx: ctx, tw, th } = this;
    ctx.clearRect(0, 0, this.atlas.width, this.atlas.height);
    ctx.font = `500 ${Math.round(th * 0.9)}px "Geist Mono Variable", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let shade = 0; shade < paletteLength; shade++) {
      ctx.fillStyle = atlasColor(this.palette, shade, paper);
      for (let tile = 1; tile < glyphs.length; tile++)
        ctx.fillText(glyphs[tile], (tile + 0.5) * tw, (shade + 0.53) * th);
    }
  }
  mark(i, char, shade, alpha) {
    if (alpha < 0.055) return;
    this.cells[i] = lookup[char.charCodeAt(0)];
    this.colors[i] = shade;
    this.alphas[i] = Math.min(15, Math.round(alpha * 15));
  }
  plot(x, y, char, shade, alpha) {
    if (x >= 0 && x < this.cols && y >= 0 && y < this.rows)
      this.mark(y * this.cols + x, char, shade, alpha);
  }
  shade(x, y, i) {
    if (y >= this.ground[x] - 1) {
      const gx = x - this.gustX,
        gy = y - this.gustY;
      const d = gx * gx + gy * gy;
      const gust =
        this.gust > 0.02 && d < gustRadius ** 2
          ? this.gust * Math.exp(-d / 38)
          : 0;
      slope(this, x, y, i, gust);
    } else {
      clouds(this, x, y, i);
      ridges(this, x, y, i);
    }
  }
  render(phase, scroll, motion) {
    const { ctx, canvas, cols, rows, dx, dy, tw, th } = this;
    cloudLines(this, phase);
    ridgeLines(this, phase, scroll);
    slopeLines(this, phase);
    this.cells.fill(0);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++)
        if (y < this.ground[x] - 1) sky(this, x, y, y * cols + x);
    celestial(this, phase);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) this.shade(x, y, y * cols + x);
    lamp(this, phase);
    const distance = Math.abs(this.gustX - cols * 0.28);
    tree(
      this,
      phase,
      distance < gustRadius
        ? this.gust * Math.exp((-distance * distance) / 38)
        : 0,
    );
    particles(this, phase);
    mist(this, phase);
    const flash =
      motion && phase > 0.817 && phase < 0.827 ? this.mood.storm * 0.35 : 0;
    const base = opacity[this.paper ? "paper" : "ink"];
    const canvasOpacity = base * (1 - scroll * 0.8);
    if (this.lastOpacity !== canvasOpacity) {
      canvas.style.opacity = canvasOpacity;
      this.lastOpacity = canvasOpacity;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const offset = scroll * canvas.height * 0.15;
    let previous = -1;
    for (let y = 0; y < rows; y++) {
      const py = y * dy + offset;
      if (py >= canvas.height) break;
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x,
          glyph = this.cells[i];
        if (!glyph) continue;
        const a = this.alphas[i];
        if (a !== previous) {
          ctx.globalAlpha = Math.min(1, (a / 15) * (1 + flash));
          previous = a;
        }
        ctx.drawImage(
          this.atlas,
          glyph * tw,
          this.colors[i] * th,
          tw,
          th,
          x * dx,
          py,
          dx,
          dy,
        );
      }
    }
  }
}
