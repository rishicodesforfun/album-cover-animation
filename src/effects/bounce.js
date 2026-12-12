export default {
  id: "bounce",
  name: "Bounce",
  tags: ["motion"],
  needsPlate: true,
  params: [
    {
      key: "lift",
      label: "Lift",
      type: "range",
      min: 0,
      max: 0.23,
      step: 0.005,
      default: 0.1,
    },
    {
      key: "squash",
      label: "Squash",
      type: "range",
      min: 0,
      max: 0.35,
      step: 0.01,
      default: 0.1,
    },
  ],
  glsl: `
uniform float lift,squash;
// Lift and squash around the element centroid on each landing.
vec4 effect(vec2 p){float w=2.*PI*u_time;float y=abs(sin(w*.5));return sampleImage(u_center+(p-u_center-vec2(0.,lift*y))/vec2(1.+squash*(1.-y),1.-squash*(1.-y)));}
`,
};
