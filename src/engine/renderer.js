import { vertex, header, footer } from "./shaders.js";
import { getMask } from "./mask.js";

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = (this.gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
      antialias: false,
    }));
    if (!gl)
      throw new Error(
        "WebGL2 is unavailable. Enable hardware acceleration or try another browser.",
      );
    this.programs = new Map();
    this.maskRevision = -1;
    this.accent = getComputedStyle(document.documentElement)
      .getPropertyValue("--lime")
      .trim()
      .match(/[a-f\d]{2}/gi)
      .map((v) => parseInt(v, 16) / 255);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    this.imageTexture = this.texture();
    this.maskTexture = this.texture();
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.lost = true;
      canvas.dispatchEvent(
        new CustomEvent("renderererror", {
          detail: "The graphics context was lost. Reload to continue.",
        }),
      );
    });
  }
  texture() {
    const g = this.gl,
      t = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t);
    for (const param of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T])
      g.texParameteri(g.TEXTURE_2D, param, g.CLAMP_TO_EDGE);
    for (const param of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER])
      g.texParameteri(g.TEXTURE_2D, param, g.LINEAR);
    g.texImage2D(
      g.TEXTURE_2D,
      0,
      g.RGBA,
      1,
      1,
      0,
      g.RGBA,
      g.UNSIGNED_BYTE,
      new Uint8Array([255, 255, 255, 255]),
    );
    return t;
  }
  setImage(image) {
    const g = this.gl;
    g.deleteTexture(this.imageTexture);
    this.imageTexture = this.texture();
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
    g.bindTexture(g.TEXTURE_2D, this.imageTexture);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, image);
    this.size = [image.width, image.height];
  }
  program(effect) {
    if (this.programs.has(effect.id)) return this.programs.get(effect.id);
    const g = this.gl,
      p = g.createProgram();
    for (const [type, source] of [
      [g.VERTEX_SHADER, vertex],
      [g.FRAGMENT_SHADER, header + effect.fragmentShader + footer],
    ]) {
      const s = g.createShader(type);
      g.shaderSource(s, source);
      g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS)) {
        const error = g.getShaderInfoLog(s);
        g.deleteShader(s);
        g.deleteProgram(p);
        throw new Error(error);
      }
      g.attachShader(p, s);
      g.deleteShader(s);
    }
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS))
      throw new Error(g.getProgramInfoLog(p));
    const uniforms = new Map();
    for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) {
      const u = g.getActiveUniform(p, i);
      uniforms.set(u.name, {
        location: g.getUniformLocation(p, u.name),
        type: u.type,
      });
    }
    const entry = { p, uniforms, position: g.getAttribLocation(p, "position") };
    this.programs.set(effect.id, entry);
    return entry;
  }
  render(
    effect,
    params,
    style,
    seconds,
    { useMask = true, transparent = false } = {},
  ) {
    if (!this.size || this.lost) return;
    const g = this.gl,
      { p, uniforms, position } = this.program(effect),
      mask = getMask();
    g.useProgram(p);
    g.viewport(0, 0, this.canvas.width, this.canvas.height);
    g.bindBuffer(g.ARRAY_BUFFER, this.buffer);
    g.enableVertexAttribArray(position);
    g.vertexAttribPointer(position, 2, g.FLOAT, false, 0, 0);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, this.imageTexture);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(g.TEXTURE_2D, this.maskTexture);
    if (mask.source && this.maskRevision !== mask.revision) {
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
      g.texImage2D(
        g.TEXTURE_2D,
        0,
        g.RGBA,
        g.RGBA,
        g.UNSIGNED_BYTE,
        mask.source,
      );
      this.maskRevision = mask.revision;
    }
    let phase = Math.min(1, Math.max(0, seconds / style.duration));
    if (style.easing === "ease-in-out") phase = phase * phase * (3 - 2 * phase);
    if (style.easing === "bounce")
      phase = 1 - Math.abs(Math.cos(phase * Math.PI * 2.5)) * (1 - phase);
    const hex = style.background.match(/[a-f\d]{2}/gi) || ["0b", "0c", "10"];
    const values = {
      accent: this.accent,
      ...style,
      ...params,
      image: 0,
      maskTex: 1,
      resolution: [this.canvas.width, this.canvas.height],
      imageSize: this.size,
      time: phase * style.duration * style.speed,
      phase,
      maskEnabled: Number(useMask && !!mask.source),
      maskInvert: Number(style.invert),
      transparent: Number(transparent),
      background: hex.map((v) => parseInt(v, 16) / 255),
      blendMode: [
        "normal",
        "multiply",
        "screen",
        "overlay",
        "difference",
      ].indexOf(style.blend),
      curve: ["flat", "fade in", "fade out", "pulse"].indexOf(style.curve),
    };
    for (const [key, u] of uniforms) {
      const v = values[key] ?? 0;
      if (u.type === g.SAMPLER_2D) g.uniform1i(u.location, v);
      else if (u.type === g.FLOAT_VEC2) g.uniform2fv(u.location, v);
      else if (u.type === g.FLOAT_VEC3) g.uniform3fv(u.location, v);
      else g.uniform1f(u.location, Number(v));
    }
    g.drawArrays(g.TRIANGLES, 0, 6);
  }
  dispose() {
    const g = this.gl;
    g.deleteTexture(this.imageTexture);
    g.deleteTexture(this.maskTexture);
    g.deleteBuffer(this.buffer);
    for (const { p } of this.programs.values()) g.deleteProgram(p);
    this.programs.clear();
  }
}
