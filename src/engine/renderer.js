import { effects } from "../effects/index.js";
import { vertex, header, footer } from "./shaders.js";
import { getMask } from "./mask.js";

const compositeGrade = {
  id: "$composite-grade",
  glsl: "vec4 effect(vec2 p) { return sampleImage(p); }",
};
const neutralGrade = {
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
  pixelSize: 1,
};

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
    this.layerTextures = new Map();
    this.targets = [];
    this.maskRevision = -1;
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
  setImage(image, { shared = false } = {}) {
    this.size = [image.width, image.height];
    if (shared) {
      this.sharedImageTexture = this.layerTexture(image);
      return;
    }
    this.sharedImageTexture = null;
    const g = this.gl;
    this.pruneLayers([]);
    g.deleteTexture(this.imageTexture);
    this.imageTexture = this.texture();
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
    g.bindTexture(g.TEXTURE_2D, this.imageTexture);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, image);
  }
  program(effect) {
    if (this.programs.has(effect.id)) return this.programs.get(effect.id);
    const g = this.gl,
      p = g.createProgram();
    for (const [type, source] of [
      [g.VERTEX_SHADER, vertex],
      [g.FRAGMENT_SHADER, header + effect.glsl + footer],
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
    {
      useMask = true,
      transparent = false,
      layer,
      accumulated,
      layers,
      postPass = false,
      sourceMask,
      retainTextures = false,
      accent,
    } = {},
  ) {
    if (!this.size || this.lost) return;
    if (layers && !retainTextures) this.pruneLayers(layers);
    const visible = layers?.filter(
      (item) => item.visible && item.mask && item.opacity > 0,
    );
    if (visible?.length) {
      const gl = this.gl;
      const [first, second] = this.renderTargets();
      let current = first,
        next = second;
      const layerStyle = { ...style, ...neutralGrade };
      gl.bindFramebuffer(gl.FRAMEBUFFER, current.framebuffer);
      this.render(effect, params, layerStyle, seconds, {
        useMask,
        transparent: true,
        sourceMask,
        accent,
      });
      for (const item of visible) {
        const shader = effects.find(
          (candidate) => candidate.id === item.effectId,
        );
        if (!shader) continue;
        gl.bindFramebuffer(gl.FRAMEBUFFER, next.framebuffer);
        this.render(shader, item.params, layerStyle, seconds, {
          layer: item,
          accumulated: current.texture,
          transparent: true,
          accent,
        });
        [current, next] = [next, current];
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.render(
        compositeGrade,
        {},
        { ...style, opacity: 1, blend: "normal", curve: "flat" },
        seconds,
        {
          useMask: false,
          transparent,
          accumulated: current.texture,
          postPass: true,
          accent,
        },
      );
      return;
    }
    const g = this.gl,
      { p, uniforms, position } = this.program(effect),
      mask = useMask && sourceMask === undefined ? getMask() : null,
      imageTexture = this.sharedImageTexture ?? this.imageTexture;
    g.useProgram(p);
    g.viewport(0, 0, this.canvas.width, this.canvas.height);
    g.bindBuffer(g.ARRAY_BUFFER, this.buffer);
    g.enableVertexAttribArray(position);
    g.vertexAttribPointer(position, 2, g.FLOAT, false, 0, 0);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, imageTexture);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(
      g.TEXTURE_2D,
      layer
        ? this.layerTexture(layer.mask)
        : useMask && sourceMask
          ? this.layerTexture(sourceMask)
          : this.maskTexture,
    );
    if (!layer && mask?.source && this.maskRevision !== mask.revision) {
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
    if (layer) {
      const plate = layer.plate ? this.layerTexture(layer.plate) : imageTexture;
      g.activeTexture(g.TEXTURE2);
      g.bindTexture(g.TEXTURE_2D, plate);
      g.activeTexture(g.TEXTURE3);
      g.bindTexture(g.TEXTURE_2D, accumulated);
    } else {
      g.activeTexture(g.TEXTURE2);
      g.bindTexture(g.TEXTURE_2D, imageTexture);
      g.activeTexture(g.TEXTURE3);
      g.bindTexture(g.TEXTURE_2D, accumulated ?? imageTexture);
    }
    const aspect =
      this.canvas.width / this.canvas.height / (this.size[0] / this.size[1]);
    const outputUV = ([x, y]) => [
      (x - 0.5) / Math.min(1, aspect) + 0.5,
      (y - 0.5) / Math.min(1, 1 / aspect) + 0.5,
    ];
    const intensity =
      [1, phase, 1 - phase, 0.5 - 0.5 * Math.cos(phase * Math.PI * 2)][
        ["flat", "fade in", "fade out", "pulse"].indexOf(style.curve)
      ] ?? 1;
    // Whole cycles close the loop. Fractional speeds redistribute the pace within each cycle.
    const cycles = Math.max(1, Math.round(style.speed));
    const oscillation = Math.sin(phase * Math.PI * 2) / (Math.PI * 2);
    const loopTime =
      phase === 1
        ? 0
        : (phase * cycles + oscillation * (style.speed - cycles)) % 1;
    const root = document.documentElement;
    if (!this.palette) {
      const css = getComputedStyle(root);
      const read = (key, fallback) =>
        css.getPropertyValue(key).match(/[a-f\d]{2}/gi) ?? fallback;
      this.palette = {
        accent: read("--accent", ["7c", "6c", "ff"]).map(
          (v) => parseInt(v, 16) / 255,
        ),
        background: read("--bg", ["07", "07", "0c"]),
      };
    }
    const hex =
      style.background.match(/[a-f\d]{2}/gi) || this.palette.background;
    const values = {
      accent: accent ?? this.palette.accent,
      ...style,
      ...params,
      image: 0,
      maskTex: 1,
      resolution: [this.canvas.width, this.canvas.height],
      imageSize: this.size,
      time: loopTime * style.duration,
      u_time: loopTime,
      u_seed: style.seed,
      u_intensity: intensity,
      u_center: layer ? outputUV(layer.center) : [0.5, 0.5],
      u_bbox: layer
        ? [
            ...outputUV(layer.bbox.slice(0, 2)),
            ...outputUV(layer.bbox.slice(2)),
          ]
        : [0, 0, 1, 1],
      u_plate: 2,
      accumulation: 3,
      elementPass: Number(!!layer),
      postPass: Number(postPass),
      needsPlate: Number(!!layer?.plate && effect.needsPlate),
      opacity: style.opacity * (layer?.opacity ?? 1),
      feather: layer?.feather ?? 0,
      phase,
      maskEnabled: Number(useMask && !!(sourceMask ?? mask?.source)),
      maskInvert: Number(style.invert),
      transparent: Number(transparent),
      background: hex.map((v) => parseInt(v, 16) / 255),
      blendMode: [
        "normal",
        "multiply",
        "screen",
        "overlay",
        "difference",
      ].indexOf(
        layer?.blend && layer.blend !== "normal" ? layer.blend : style.blend,
      ),
      curve: ["flat", "fade in", "fade out", "pulse"].indexOf(style.curve),
    };
    for (const [key, u] of uniforms) {
      const v = values[key] ?? 0;
      if (u.type === g.SAMPLER_2D) g.uniform1i(u.location, v);
      else if (u.type === g.FLOAT_VEC2) g.uniform2fv(u.location, v);
      else if (u.type === g.FLOAT_VEC3) g.uniform3fv(u.location, v);
      else if (u.type === g.FLOAT_VEC4) g.uniform4fv(u.location, v);
      else g.uniform1f(u.location, Number(v));
    }
    g.drawArrays(g.TRIANGLES, 0, 6);
  }
  layerTexture(source) {
    if (this.layerTextures.has(source)) return this.layerTextures.get(source);
    const g = this.gl;
    // Upload on a spare unit so existing source and accumulation bindings survive.
    const active = g.getParameter(g.ACTIVE_TEXTURE);
    g.activeTexture(g.TEXTURE4);
    const texture = this.texture();
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, source);
    g.activeTexture(active);
    this.layerTextures.set(source, texture);
    return texture;
  }
  pruneLayers(layers) {
    const live = new Set(layers.flatMap((layer) => [layer.mask, layer.plate]));
    for (const [source, texture] of this.layerTextures) {
      if (!live.has(source)) {
        this.gl.deleteTexture(texture);
        this.layerTextures.delete(source);
      }
    }
  }
  releaseSource(source) {
    const texture = this.layerTextures.get(source);
    if (!texture) return;
    this.gl.deleteTexture(texture);
    this.layerTextures.delete(source);
    if (this.sharedImageTexture === texture) this.sharedImageTexture = null;
  }
  releaseTargets() {
    for (const { framebuffer, texture } of this.targets) {
      this.gl.deleteFramebuffer(framebuffer);
      this.gl.deleteTexture(texture);
    }
    this.targets = [];
  }
  renderTargets() {
    const { width, height } = this.canvas;
    if (this.targets[0]?.width === width && this.targets[0]?.height === height)
      return this.targets;
    this.releaseTargets();
    const g = this.gl;
    g.activeTexture(g.TEXTURE4);
    this.targets = Array.from({ length: 2 }, () => {
      const texture = this.texture();
      g.texImage2D(
        g.TEXTURE_2D,
        0,
        g.RGBA8,
        width,
        height,
        0,
        g.RGBA,
        g.UNSIGNED_BYTE,
        null,
      );
      const framebuffer = g.createFramebuffer();
      g.bindFramebuffer(g.FRAMEBUFFER, framebuffer);
      g.framebufferTexture2D(
        g.FRAMEBUFFER,
        g.COLOR_ATTACHMENT0,
        g.TEXTURE_2D,
        texture,
        0,
      );
      return { width, height, texture, framebuffer };
    });
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    return this.targets;
  }
  dispose() {
    this.pruneLayers([]);
    this.releaseTargets();
    const g = this.gl;
    g.deleteTexture(this.imageTexture);
    g.deleteTexture(this.maskTexture);
    g.deleteBuffer(this.buffer);
    for (const { p } of this.programs.values()) g.deleteProgram(p);
    this.programs.clear();
  }
}
