export default {
  id: "heartbeat",
  name: "Heartbeat",
  tags: ["motion"],
  needsPlate: true,
  params: [
    {
      key: "size",
      label: "Pulse size",
      type: "range",
      min: 0,
      max: 0.4,
      step: 0.01,
      default: 0.15,
    },
    {
      key: "secondBeat",
      label: "Second beat",
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.48,
    },
  ],
  glsl: `
uniform float size,secondBeat;
// Combine two short scale pulses around the centroid.
vec4 effect(vec2 p){float w=2.*PI*u_time;float t=u_time;float beat=exp(-pow((t-.22)*18.,2.))+secondBeat*exp(-pow((t-.4)*21.,2.));return sampleImage(u_center+(p-u_center)/(1.+size*beat));}
`,
};
