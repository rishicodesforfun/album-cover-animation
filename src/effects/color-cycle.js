export default {
  id: "color-cycle",
  name: "Color cycle",
  tags: ["light"],
  needsPlate: false,
  params: [
    {
      key: "turns",
      label: "Color cycles",
      type: "range",
      min: 1,
      max: 4,
      step: 1,
      default: 1,
    },
    {
      key: "amount",
      label: "Color strength",
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.65,
    },
    {
      key: "hueRange",
      label: "Hue range (0 = full cycle)",
      advanced: true,
      type: "range",
      min: 0,
      max: 180,
      step: 1,
      default: 0,
    },
  ],
  glsl: `
uniform float turns,amount,hueRange;
// Rotate hue about the neutral axis by complete turns per loop.
vec4 effect(vec2 p){float w=2.*PI*u_time;vec4 c=sampleImage(p);vec3 a=normalize(vec3(1.));float h=hueRange<.5?w*turns:sin(w*turns)*hueRange*PI/180.;vec3 col=c.rgb*cos(h)+cross(a,c.rgb)*sin(h)+a*dot(a,c.rgb)*(1.-cos(h));return vec4(mix(c.rgb,col,amount),c.a);}
`,
};
