export default {
  id: "swing",
  name: "Swing",
  tags: ["motion"],
  needsPlate: true,
  params: [
    {
      key: "angle",
      label: "Angle",
      type: "range",
      min: 0,
      max: 90,
      step: 1,
      default: 22,
    },
    {
      key: "lean",
      label: "Side drift",
      type: "range",
      min: 0,
      max: 0.12,
      step: 0.005,
      default: 0.025,
    },
  ],
  glsl: `
uniform float angle,lean;
// Rotate around the centroid with a slight lateral drift.
vec4 effect(vec2 p){float w=2.*PI*u_time;return sampleImage(u_center+rotateUV(p-u_center-vec2(lean*sin(w),0.),angle*sin(w)*PI/180.));}
`,
};
