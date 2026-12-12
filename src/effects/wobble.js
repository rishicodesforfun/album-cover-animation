export default {
  id: "wobble",
  name: "Wobble",
  tags: ["motion"],
  needsPlate: true,
  params: [
    {
      key: "stretch",
      label: "Stretch",
      type: "range",
      min: 0,
      max: 0.35,
      step: 0.01,
      default: 0.14,
    },
    {
      key: "angle",
      label: "Angle",
      type: "range",
      min: 0,
      max: 45,
      step: 1,
      default: 8,
    },
  ],
  glsl: `
uniform float stretch,angle;
// Oscillate rotation and nonuniform scale out of phase.
vec4 effect(vec2 p){float w=2.*PI*u_time;vec2 q=rotateUV(p-u_center,angle*sin(w)*PI/180.);return sampleImage(u_center+q/vec2(1.+stretch*cos(w),1.-stretch*cos(w)));}
`,
};
