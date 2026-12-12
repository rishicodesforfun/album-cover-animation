export default {
  id: "echo",
  name: "Echo trail",
  tags: ["distort"],
  needsPlate: true,
  params: [
    {
      key: "offset",
      label: "Trail distance",
      type: "range",
      min: 0,
      max: 0.15,
      step: 0.005,
      default: 0.06,
    },
    {
      key: "strength",
      label: "Trail opacity",
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.45,
    },
  ],
  glsl: `
uniform float offset,strength;
// Composite two faint samples behind the moving element.
vec4 effect(vec2 p){float w=2.*PI*u_time;vec2 d=offset*vec2(sin(w),.4*cos(w));vec4 a=sampleImage(p-d),b=sampleImage(p+d*.5),c=sampleImage(p+d);return over(a,over(vec4(b.rgb,b.a*strength),vec4(c.rgb,c.a*strength*.5)));}
`,
};
