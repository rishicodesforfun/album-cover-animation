export default {
  id: "blink",
  name: "Blink/fade",
  tags: ["light"],
  needsPlate: false,
  params: [
    {
      key: "depth",
      label: "Fade depth",
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.75,
    },
    {
      key: "pulses",
      label: "Pulses",
      type: "range",
      min: 1,
      max: 6,
      step: 1,
      default: 2,
    },
  ],
  glsl: `
uniform float depth,pulses;
// Fade the effect smoothly through a periodic brightness envelope.
vec4 effect(vec2 p){float w=2.*PI*u_time;vec4 c=sampleImage(p);c.rgb*=1.-depth*(.5-.5*cos(w*pulses));return c;}
`,
};
