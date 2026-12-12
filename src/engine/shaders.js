export const vertex = `#version 300 es
in vec2 position;
out vec2 uv;
void main() { uv = position * .5 + .5; gl_Position = vec4(position, 0., 1.); }`;

export const header = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColor;
uniform sampler2D image, maskTex;
uniform vec2 resolution, imageSize;
uniform float time, phase, seed, opacity, pixelSize, brightness, contrast, saturation, hue, posterize, duotone, grain, vignette, aberration, scanlines, blendMode, curve, maskEnabled, maskInvert, transparent;
uniform vec3 background, accent;
const float PI = 3.14159265359;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)) + seed*17.7)*43758.5453); }
vec2 crop(vec2 p) {
  float a = resolution.x/resolution.y, b = imageSize.x/imageSize.y;
  return (p-.5)*vec2(min(1.,a/b),min(1.,b/a))+.5;
}
vec4 sampleImage(vec2 p) { return texture(image, clamp(crop(p),vec2(0.),vec2(1.))); }
`;

export const footer = `
// Shared grading and compositing keeps masks, previews and exports identical.
void main() {
 vec2 p = uv;
 if(pixelSize > 1.) p = (floor(p*resolution/pixelSize)+.5)*pixelSize/resolution;
 vec4 base = sampleImage(p), fx = effect(p);
 vec3 c = fx.rgb;
 c.r = mix(c.r,effect(clamp(p+vec2(aberration*.015,0.),0.,1.)).r,step(.001,aberration));
 c.b = mix(c.b,effect(clamp(p-vec2(aberration*.015,0.),0.,1.)).b,step(.001,aberration));
 c = (c-.5)*contrast+.5 + brightness;
 float l = dot(c,vec3(.2126,.7152,.0722)); c = mix(vec3(l),c,saturation);
 // Rodrigues rotation around the neutral axis provides a continuous hue shift.
 vec3 axis = normalize(vec3(1.)); float h = hue*PI/180.;
 c = c*cos(h)+cross(axis,c)*sin(h)+axis*dot(axis,c)*(1.-cos(h));
 if(posterize>1.) c = floor(clamp(c,0.,1.)*(posterize-1.)+.5)/(posterize-1.);
 c = mix(c,mix(background,accent,clamp(l,0.,1.)),duotone);
 c += (hash(p*resolution+floor(time*30.))-.5)*grain*.3;
 c *= 1.-vignette*smoothstep(.15,.75,length(p-.5));
 c *= 1.-scanlines*.3*(.5+.5*sin(p.y*resolution.y*PI));
 if(blendMode==1.) c *= base.rgb;
 if(blendMode==2.) c = 1.-(1.-c)*(1.-base.rgb);
 if(blendMode==3.) c = mix(2.*base.rgb*c,1.-2.*(1.-base.rgb)*(1.-c),step(.5,base.rgb));
 if(blendMode==4.) c = abs(base.rgb-c);
 float m = maskEnabled>.5 ? texture(maskTex,crop(p)).r : 1.;
 if(maskEnabled>.5 && maskInvert>.5) m=1.-m;
 float amount = opacity*m;
 if(curve==1.) amount*=phase;
 if(curve==2.) amount*=1.-phase;
 if(curve==3.) amount*=.5-.5*cos(phase*2.*PI);
 vec4 result = mix(base,vec4(clamp(c,0.,1.),fx.a),amount);
 if(transparent<.5) result = vec4(mix(background,result.rgb,result.a),1.);
 outColor=result;
}`;
