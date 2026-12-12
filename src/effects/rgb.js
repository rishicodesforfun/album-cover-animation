export default {
  id: "rgb",
  name: "RGB split",
  tags: ["digital"],
  needsPlate: false,
  params: [
    {
      key: "amount",
      label: "Channel offset",
      type: "range",
      min: 0,
      max: 0.05,
      step: 0.001,
      default: 0.016,
    },
    {
      key: "angle",
      label: "Angle",
      type: "range",
      min: 0,
      max: 360,
      step: 1,
      default: 0,
    },
  ],
  glsl: `
uniform float amount,angle;
// Sample red and blue on opposite sides of the source pixel.
vec4 effect(vec2 p){float w=2.*PI*u_time;float a=angle*PI/180.;vec2 d=amount*sin(w)*vec2(cos(a),sin(a));vec4 c=sampleImage(p);c.r=sampleImage(p+d).r;c.b=sampleImage(p-d).b;return c;}
`,
};
