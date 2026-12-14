export default {
  id: "wave",
  name: "Wave ripple",
  tags: ["distort"],
  needsPlate: false,
  params: [
    {
      key: "amplitude",
      label: "Amplitude",
      type: "range",
      min: 0,
      max: 0.1,
      step: 0.001,
      default: 0.025,
    },
    {
      key: "frequency",
      label: "Frequency",
      type: "range",
      min: 2,
      max: 60,
      step: 1,
      default: 26,
    },
    {
      key: "originX",
      label: "Origin X",
      advanced: true,
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.5,
    },
    {
      key: "originY",
      label: "Origin Y",
      advanced: true,
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.5,
    },
  ],
  glsl: `
uniform float amplitude,frequency,originX,originY;
// Radial displacement from a movable origin; taper displacement at the origin.
vec4 effect(vec2 p){vec2 d=p-vec2(originX,originY);float len=length(d);return sampleImage(p+d/max(len,.001)*sin(len*frequency-time*2.*PI)*amplitude*smoothstep(0.,.1,len));}`,
};
