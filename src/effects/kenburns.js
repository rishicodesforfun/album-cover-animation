export default {
  id: "kenburns",
  name: "Zoom pulse",
  tags: ["motion"],
  needsPlate: true,
  params: [
    {
      key: "zoom",
      label: "Zoom",
      type: "range",
      min: 1,
      max: 1.5,
      step: 0.01,
      default: 1.15,
    },
    {
      key: "drift",
      label: "Drift direction",
      type: "range",
      min: 0,
      max: 360,
      step: 1,
      default: 30,
    },
  ],
  glsl: `
uniform float zoom,drift;
// Overscan keeps edges covered while a cyclic camera drift adds gentle depth.
vec4 effect(vec2 p){float z=1.+(zoom-1.)*(.65+.35*sin(u_time*2.*PI));vec2 d=vec2(cos(drift*PI/180.),sin(drift*PI/180.));float depth=dot(sampleImage(p).rgb,vec3(.2126,.7152,.0722));vec2 offset=d*(z-1.)*.2*sin(u_time*2.*PI)*(depth*.35+.65);return sampleImage((p-u_center)/z+u_center+offset);}`,
};
