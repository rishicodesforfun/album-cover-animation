export default {
  id: "flip",
  name: "Flip",
  tags: ["motion"],
  needsPlate: true,
  params: [
    {
      key: "axis",
      label: "Axis (0 horizontal, 1 vertical)",
      type: "range",
      min: 0,
      max: 1,
      step: 1,
      default: 0,
    },
    {
      key: "turns",
      label: "Turns",
      type: "range",
      min: 1,
      max: 4,
      step: 1,
      default: 1,
    },
  ],
  glsl: `
uniform float axis,turns;
// Project a turning card by foreshortening one axis.
vec4 effect(vec2 p){float w=2.*PI*u_time;float x=cos(w*turns);x=(x<0.?-1.:1.)*max(abs(x),.015);vec2 q=p-u_center;if(axis<.5)q.x/=x;else q.y/=x;return sampleImage(u_center+q);}
`,
};
