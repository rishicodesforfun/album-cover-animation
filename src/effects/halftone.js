export default {
  id: "halftone",
  name: "Halftone",
  tags: ["distort"],
  needsPlate: false,
  params: [
    {
      key: "dotSize",
      label: "Dot size",
      type: "range",
      min: 3,
      max: 32,
      step: 1,
      default: 12,
    },
    {
      key: "angle",
      label: "Angle",
      type: "range",
      min: 0,
      max: 180,
      step: 1,
      default: 35,
    },
    {
      key: "colorMode",
      label: "Color mode",
      type: "select",
      options: ["Original", "Mono", "Lime"],
      min: 0,
      max: 2,
      step: 1,
      default: 0,
    },
  ],
  glsl: `
uniform float dotSize,angle,colorMode;
// Rotate the sampling lattice, size ink dots by luminance, and breathe slowly.
vec4 effect(vec2 p){float a=angle*PI/180.;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 q=r*(p-.5)*resolution/dotSize;vec2 center=transpose(r)*(floor(q)+.5)*dotSize/resolution+.5;vec4 c=sampleImage(center);float lum=dot(c.rgb,vec3(.2126,.7152,.0722));float radius=sqrt(lum)*.62*(.9+.1*sin(time*2.));float ink=1.-smoothstep(radius-.06,radius,length(fract(q)-.5));vec3 col=colorMode<.5?c.rgb:colorMode<1.5?vec3(1.):accent;return vec4(mix(background,col,ink),sampleImage(p).a);}`,
};
