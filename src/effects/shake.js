export default {
  id: "shake",
  name: "Shake",
  tags: ["motion"],
  needsPlate: true,
  params: [
    {
      key: "distance",
      label: "Distance",
      type: "range",
      min: 0,
      max: 0.08,
      step: 0.002,
      default: 0.022,
    },
    {
      key: "shakes",
      label: "Shakes",
      type: "range",
      min: 1,
      max: 12,
      step: 1,
      default: 5,
    },
  ],
  glsl: `
uniform float distance,shakes;
// Use harmonics to shake quickly without an abrupt loop boundary.
vec4 effect(vec2 p){float w=2.*PI*u_time;return sampleImage(p-distance*vec2(sin(w*shakes),.5*sin(w*(shakes+1.))));}
`,
};
