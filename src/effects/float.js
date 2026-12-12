export default {
  id: "float",
  name: "Float",
  tags: ["motion"],
  needsPlate: true,
  params: [
    {
      key: "height",
      label: "Height",
      type: "range",
      min: 0,
      max: 0.15,
      step: 0.005,
      default: 0.04,
    },
    {
      key: "sway",
      label: "Sway",
      type: "range",
      min: 0,
      max: 0.12,
      step: 0.005,
      default: 0.02,
    },
  ],
  glsl: `
uniform float height,sway;
// Translate the element along a smooth closed path.
vec4 effect(vec2 p){float w=2.*PI*u_time;return sampleImage(p-vec2(sway*cos(w),height*sin(w)));}
`,
};
