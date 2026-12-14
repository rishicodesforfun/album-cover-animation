import { glyphRamp, glyphTile } from "../engine/glyph-atlas.js";

export default {
  id: "ascii",
  name: "ASCII",
  tags: ["digital", "distort"],
  params: [
    {
      key: "cellSize",
      label: "Cell size",
      type: "range",
      min: 8,
      max: 64,
      step: 1,
      default: 20,
    },
    {
      key: "density",
      label: "Charset density",
      type: "range",
      min: 2,
      max: 10,
      step: 1,
      default: 10,
    },
    {
      key: "colorMode",
      label: "Color mode",
      type: "select",
      options: ["Mono", "Lime", "Source"],
      min: 0,
      max: 2,
      step: 1,
      default: 1,
    },
    {
      key: "asciiContrast",
      label: "Contrast",
      type: "range",
      min: 0.5,
      max: 3,
      step: 0.05,
      default: 1.25,
    },
  ],
  glsl: `
uniform float cellSize, density, colorMode, asciiContrast;
vec4 effect(vec2 p) {
  // Define cell dimensions on a 1080px reference so framing survives resizing.
  vec2 grid = 1080. * resolution / max(resolution.x, resolution.y)
    / (cellSize * vec2(.58, 1.));
  vec2 cell = p * grid;
  vec2 center = min((floor(cell) + .5) / grid, vec2(1.));
  vec3 source = sampleImage(center).rgb;
  float luma = dot(source, vec3(.2126, .7152, .0722));
  float pulse = .07 * sin(2. * PI * (u_time + center.y * .65));
  float level = clamp((luma - .5) * asciiContrast + .5 + pulse, 0., 1.);
  float steps = floor(density + .5) - 1.;
  float glyph = floor(floor(level * steps + .5) / steps * ${glyphRamp.length - 1}. + .5);
  vec2 local = vec2(fract(cell.x), 1. - fract(cell.y));
  vec2 tile = vec2(${glyphTile[0]}., ${glyphTile[1]}.);
  vec2 pixel = vec2(glyph * tile.x, 0.) + mix(vec2(.5), tile - .5, local);
  float ink = texture(glyphAtlas, pixel / (tile * vec2(${glyphRamp.length}., 1.))).r;
  vec3 color = colorMode < .5 ? vec3(.97, .945, .898) : colorMode < 1.5
    ? accent : mix(source, vec3(1.), .22);
  return vec4(mix(background, color, ink), sampleImage(p).a);
}`,
};
