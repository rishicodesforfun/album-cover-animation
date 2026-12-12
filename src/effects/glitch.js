export default {
  id: "glitch",
  name: "Glitch slice",
  tags: ["digital"],
  needsPlate: false,
  params: [
    {
      key: "intensity",
      label: "Intensity",
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.35,
    },
    {
      key: "slices",
      label: "Slice count",
      type: "range",
      min: 2,
      max: 60,
      step: 1,
      default: 18,
    },
    {
      key: "jitter",
      label: "Jitter",
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.4,
    },
  ],
  glsl: `
uniform float intensity,slices,jitter;
// Seeded horizontal slices jump independently; color channels sample offset UVs.
vec4 effect(vec2 p){float tick=floor(time*12.);float n=hash(vec2(floor(p.y*slices),tick));p.x+=(n-.5)*intensity*.2*step(.65,n)*jitter;float split=intensity*.035*(.5+.5*sin(time*5.));vec4 c=sampleImage(p);c.r=sampleImage(p+vec2(split,0.)).r;c.b=sampleImage(p-vec2(split,0.)).b;return c;}`,
};
