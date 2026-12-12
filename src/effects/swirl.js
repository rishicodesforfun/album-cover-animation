export default {
  id: "swirl",
  name: "Swirl",
  tags: ["distort"],
  needsPlate: false,
  params: [
    {
      key: "twist",
      label: "Twist",
      type: "range",
      min: 0,
      max: 6,
      step: 0.05,
      default: 2.0,
    },
    {
      key: "radius",
      label: "Radius",
      type: "range",
      min: 0.1,
      max: 1,
      step: 0.01,
      default: 0.5,
    },
  ],
  glsl: `
uniform float twist,radius;
// Twist UVs inside a fading radius centered on the element.
vec4 effect(vec2 p){float w=2.*PI*u_time;vec2 q=p-u_center;return sampleImage(u_center+rotateUV(q,twist*sin(w)*(1.-smoothstep(0.,radius,length(q)))));}
`,
};
