export default {
  id: "shimmer",
  name: "Shimmer sweep",
  tags: ["light"],
  needsPlate: false,
  params: [
    {
      key: "width",
      label: "Band width",
      type: "range",
      min: 0.02,
      max: 0.3,
      step: 0.005,
      default: 0.12,
    },
    {
      key: "strength",
      label: "Brightness",
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.55,
    },
  ],
  glsl: `
uniform float width,strength;
// Sweep a soft diagonal highlight across the image and off both edges.
vec4 effect(vec2 p){float w=2.*PI*u_time;vec4 c=sampleImage(p);float d=(p.x+.35*p.y)-mix(-.45,1.8,u_time);c.rgb+=accent*strength*exp(-pow(d/width,2.));return c;}
`,
};
