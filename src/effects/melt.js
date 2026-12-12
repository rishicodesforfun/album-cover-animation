export default {
  id: "melt",
  name: "Melt",
  tags: ["distort"],
  needsPlate: true,
  params: [
    {
      key: "drip",
      label: "Drip length",
      type: "range",
      min: 0,
      max: 0.25,
      step: 0.005,
      default: 0.12,
    },
    {
      key: "columns",
      label: "Columns",
      type: "range",
      min: 3,
      max: 64,
      step: 1,
      default: 18,
    },
  ],
  glsl: `
uniform float drip,columns;
// Offset columns downward by seeded amounts and return them to place each loop.
vec4 effect(vec2 p){float w=2.*PI*u_time;float a=hash(vec2(floor(p.x*columns),3.));return sampleImage(p+vec2(0.,a*drip*(.5-.5*cos(w))));}
`,
};
