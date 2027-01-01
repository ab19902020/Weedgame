@group(0) @binding(0) var atlas: texture_2d<f32>;
struct Screen {
 @builtin(position) position:vec4f,
 @location(0) uv:vec2f,
 @location(1) tint:vec4f
}
@vertex fn vs(@location(0) xyuv:vec4f,@location(1) color:vec4f)->Screen{
 var o:Screen;
 o.position=vec4f(xyuv.x/960.-1.,1.-xyuv.y/540.,0.,1.);
 o.tint=color;o.uv=xyuv.zw;return o;
}
@fragment fn fs(i:Screen)->@location(0) vec4f{
 if(i.uv.x>1.5){
  let p=vec2i((i.uv-vec2f(2.,0.))*vec2f(textureDimensions(atlas)));
  return textureLoad(atlas,p,0);
 }
 var a=i.tint.a;
 if(i.uv.x>=0.){
  let p=i.uv*vec2f(textureDimensions(atlas))-.5;
  let b=vec2i(floor(p));let t=fract(p);
  let upper=mix(textureLoad(atlas,b,0).r,textureLoad(atlas,b+vec2i(1,0),0).r,t.x);
  let lower=mix(textureLoad(atlas,b+vec2i(0,1),0).r,textureLoad(atlas,b+vec2i(1,1),0).r,t.x);
  a*=mix(upper,lower,t.y);
 }
 return vec4f(i.tint.rgb,a);
}
