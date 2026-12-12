export default {
  id: "vhs",
  name: "VHS scanlines",
  tags: ["digital"],
  needsPlate: false,
  params: [
    {
      key: "noise",
      label: "Tape noise",
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.3,
    },
    {
      key: "density",
      label: "Scanline density",
      type: "range",
      min: 50,
      max: 800,
      step: 10,
      default: 320,
    },
    {
      key: "flicker",
      label: "Flicker",
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.15,
    },
  ],
  glsl: `
uniform float noise,density,flicker;
// A drifting tape crease, analog noise, and alternating scanline brightness.
vec4 effect(vec2 p){float crease=exp(-pow((p.y-fract(time*.13))/.025,2.));p.x+=crease*.018*noise;vec4 c=sampleImage(p);c.rgb+=(hash(p*resolution+floor(time*24.))-.5)*noise*.25;c.rgb*=1.-.12*(.5+.5*sin(p.y*density*PI));c.rgb*=1.-flicker*.15*sin(time*41.);return c;}`,
};
