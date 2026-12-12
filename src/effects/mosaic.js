export default {
  id: "mosaic",
  name: "Mosaic dissolve",
  tags: ["digital"],
  needsPlate: true,
  params: [
    {
      key: "tiles",
      label: "Tiles across",
      type: "range",
      min: 4,
      max: 80,
      step: 1,
      default: 28,
    },
    {
      key: "depth",
      label: "Dissolve depth",
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.7,
    },
  ],
  glsl: `
uniform float tiles,depth;
// Reveal the plate in seeded tiles as a smooth loop rises and falls.
vec4 effect(vec2 p){float w=2.*PI*u_time;vec2 q=floor(p*tiles);vec4 c=sampleImage(p);c.a*=1.-smoothstep(hash(q)-.03,hash(q)+.03,depth*(.5-.5*cos(w)));return c;}
`,
};
