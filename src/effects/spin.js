export default {
  id: "spin",
  name: "Spin",
  tags: ["motion"],
  needsPlate: true,
  params: [
    {
      key: "turns",
      label: "Turns",
      type: "range",
      min: 1,
      max: 4,
      step: 1,
      default: 1,
    },
    {
      key: "zoom",
      label: "Zoom",
      type: "range",
      min: 1,
      max: 1.5,
      step: 0.01,
      default: 1.04,
    },
  ],
  glsl: `
uniform float turns,zoom;
// Complete a whole number of turns around the centroid.
vec4 effect(vec2 p){float w=2.*PI*u_time;return sampleImage(u_center+rotateUV(p-u_center,w*turns)/zoom);}
`,
};
