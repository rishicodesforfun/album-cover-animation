export default {
  id: "slide",
  name: "Slide drift",
  tags: ["motion"],
  needsPlate: true,
  params: [
    {
      key: "distance",
      label: "Distance",
      type: "range",
      min: 0,
      max: 0.25,
      step: 0.005,
      default: 0.08,
    },
    {
      key: "angle",
      label: "Direction",
      type: "range",
      min: 0,
      max: 360,
      step: 1,
      default: 35,
    },
  ],
  glsl: `
uniform float distance,angle;
// Slide back and forth on a user-defined axis.
vec4 effect(vec2 p){float w=2.*PI*u_time;float a=angle*PI/180.;return sampleImage(p-distance*sin(w)*vec2(cos(a),sin(a)));}
`,
};
