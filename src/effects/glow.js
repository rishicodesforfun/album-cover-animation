export default {
  id: "glow",
  name: "Glow pulse",
  tags: ["light"],
  needsPlate: false,
  params: [
    {
      key: "strength",
      label: "Glow",
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.55,
    },
    {
      key: "threshold",
      label: "Highlight threshold",
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.3,
    },
  ],
  glsl: `
uniform float strength,threshold;
// Add a pulsing highlight tint above a luminance threshold.
vec4 effect(vec2 p){float w=2.*PI*u_time;vec4 c=sampleImage(p);c.rgb+=accent*strength*(.5-.5*cos(w))*smoothstep(threshold-.12,threshold+.12,dot(c.rgb,vec3(.2126,.7152,.0722)));return c;}
`,
};
