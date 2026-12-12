export default {
  id: "pixelate",
  name: "Pixelate/Depixelate",
  tags: ["distort"],
  needsPlate: false,
  params: [
    {
      key: "blockSize",
      label: "Pixel size",
      type: "range",
      min: 2,
      max: 100,
      step: 1,
      default: 42,
    },
    {
      key: "direction",
      label: "Direction",
      type: "select",
      options: ["Depixelate", "Pixelate"],
      min: 0,
      max: 1,
      step: 1,
      default: 0,
    },
    {
      key: "rate",
      label: "Speed",
      type: "range",
      min: 0.25,
      max: 3,
      step: 0.05,
      default: 1,
    },
  ],
  glsl: `
uniform float blockSize, direction, rate;
// A cosine cycle lands on the same grid at both ends of a loop.
vec4 effect(vec2 p){float wave=.5+.5*cos(u_time*2.*PI*rate);if(direction>.5)wave=1.-wave;float size=1.+blockSize*wave;vec2 grid=resolution/size;return sampleImage((floor(p*grid)+.5)/grid);}`,
};
