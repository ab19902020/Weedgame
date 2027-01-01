@group(0) @binding(0) var ground: texture_2d<f32>;
struct World {
 @builtin(position) position:vec4f,
 @location(0) pos:vec3f,
 @location(1) rgb:vec3f,
 @location(2) actors:vec4f,
 @location(3) state:vec4f,
 @location(4) @interpolate(flat) mat:f32
}
fn rotate(v:vec2f,a:f32)->vec2f{
 return vec2f(v.x*cos(a)-v.y*sin(a),v.y*cos(a)+v.x*sin(a));
}
@vertex fn vs(@location(0) p:vec3f,@location(1) color:vec4f,@location(2) eye:vec4f,
 @location(3) model:vec4f,@location(4) actors:vec4f,@location(5) k:vec4f)->World{
 var o:World;var v=p;
 if(k.w!=13.&&k.x==7.){
  if(abs(v.x)>.31){
   let arm=abs(v.x)-.31;v.x-=sign(v.x)*arm*.75;v.y-=arm*.8;
  }
  if(v.y<.88){v.z+=sign(v.x)*(.88-v.y)*k.y*.34;}
 }
 if(k.w!=13.&&k.x==11.){v=vec3f(rotate(v.xy,k.y),v.z);}
 let xz=rotate(v.xz,model.w);
 o.pos=vec3f(xz.x,v.y,xz.y)+model.xyz;
 o.mat=round(color.a*255.);o.rgb=color.rgb;o.actors=actors;
 if(k.w!=13.&&k.x==14.){
  let uv=round(color*255.);
  o.rgb=vec3f((uv.xz+256.*uv.yw)/65535.,1.);
 }
 let d=o.pos-eye.xyz;
 let cam=rotate(d.xz,-eye.w);
 let y=.976*d.y-.218*cam.y;
 let z=-.976*cam.y-.218*d.y;
 o.position=vec4f(cam.x*.99,y*1.76,z*1.00075-.24,z);
 o.state=vec4f(k.xyz,z);
 if(k.w==13.){
  let right=model.xyz;let up=vec3f(model.w,actors.xy);
  o.pos=vec3f(actors.zw,k.x)+p.x*right+p.y*up+p.z*cross(right,up);
  o.position=vec4f(p.x*eye.x,p.y*eye.y,p.z*eye.z+eye.w,-p.z);
  o.state=vec4f(13.,0.,0.,-p.z);
  if(o.mat==254.){
   let b=vec3u(round(color.rgb*255.));
   o.rgb=vec3f(vec2f(f32(b.x*16u+b.y/16u),f32((b.y%16u)*256u+b.z))/4095.,1.);
   o.state.x=14.;
  }
 }
 return o;
}
fn road(x:vec2i)->i32{
 return i32(textureLoad(ground,clamp(x,vec2i(0),vec2i(511)),0).r*255.+.5);
}
fn material(key:i32)->vec3f{
 if(key==12){return vec3f(.276,.29,.31);}
 if(key==8){return vec3f(.14,.36,.44);}
 if(key>=9){return vec3f(.582,.558,.53);}
 if(key==3){return vec3f(.52,.51,.48);}
 return mix(vec3f(.28,.39,.18),vec3f(.52,.6,.38),f32(key)/8.);
}
@fragment fn fs(i:World)->@location(0) vec4f{
 let n=normalize(cross(dpdx(i.pos),dpdy(i.pos)));
 let k=i.state.x;
 let night=i.state.z>.5;
 let dist=i.state.w;
 var c=i.rgb;
 var lit=false;
 if(abs(k-14.)<.25){
  let dims=vec2i(textureDimensions(ground));
  let p=clamp(i.rgb.xy*vec2f(dims)-.5,vec2f(0.),vec2f(dims)-1.001);
  let b=vec2i(floor(p));let f=fract(p);
  let lo=mix(textureLoad(ground,b,0),textureLoad(ground,b+vec2i(1,0),0),f.x);
  let hi=mix(textureLoad(ground,b+vec2i(0,1),0),textureLoad(ground,b+vec2i(1,1),0),f.x);
  c=mix(lo,hi,f.y).rgb;
 }
 if(k>11.5&&k<12.5&&i.mat==64.){
  let uv=vec2i(round(i.rgb.xy*255.*48.));
  if(textureLoad(ground,uv,0).r<.36){discard;}
  return vec4f(1.,.97,.84,1.);
 }
 if(k>11.5&&k<12.5&&i.mat>=128.&&abs(n.y)>.65){c=vec3f(.28,.265,.25);}
 if(k==0.&&c.r<.001){
  let uv=fract(i.pos.xz/256.)*512.-.5;
  let p=vec2i(floor(uv));let a=smoothstep(vec2f(.16),vec2f(.84),fract(uv));
  let row=mix(material(road(p)),material(road(p+vec2i(1,0))),a.x);
  let row2=mix(material(road(p+vec2i(0,1))),material(road(p+vec2i(1,1))),a.x);
  c=mix(row,row2,a.y);
  let shadow=1.-smoothstep(.58,1.96,length(i.pos.xz-i.actors.xy));
  let feet=1.-smoothstep(.1,.55,length(i.pos.xz-i.actors.zw));
  c*=1.-.58*max(feet,shadow);
  c+=vec3f(.028*(fract(sin(dot(floor(i.pos.xz*20.),vec2f(51.2,8.6)))*3214.)-.5));
 }else if(((abs(k-13.)<.25&&i.mat==253.)||(k==0.&&c.r>c.g*1.01)||(k>11.5&&k<12.5&&i.mat>=128.))&&abs(n.y)<.25){
  let wall=vec2f(select(i.pos.x,i.pos.z,abs(n.x)>.7)/3.1,i.pos.y/3.35);
  let uv=fract(wall);
  let brick=fract(vec2f(wall.x*13.+floor(wall.y*44.)*.5,wall.y*44.));
  c*=1.-.15*(1.-smoothstep(7.,27.,dist))*select(0.,1.,brick.y<.09||brick.x<.045);
  if(uv.x>.19&&uv.x<.79&&uv.y>.21&&uv.y<.77){
   lit=fract(dot(floor(wall),vec2f(.412,.276)))>.58;
   c=mix(vec3f(.12,.19,.24),vec3f(.48,.6,.66),uv.y);
   if(abs(uv.x-.49)<.018||abs(uv.y-.6)<.018){c*=.52;lit=false;}
  }else if(uv.y>.17&&uv.y<.21&&uv.x>.16&&uv.x<.82){c*=1.19;}
  c*=.76+.24*smoothstep(0.,.13,uv.y);
 }
 c*=.72+.37*max(0.,dot(n,normalize(vec3f(.45,.85,-.32))));
 if(abs(k-9.)<.25){c=vec3f(1.,.68,.08);}
 if(abs(k-10.)<.25){c=vec3f(.1,1.,.35);}
 if(night&&k!=9.&&k!=10.){
  let l=length(i.pos.xz-i.actors.zw);
  c*=vec3f(.19,.24,.37)+vec3f(.64*(1.-smoothstep(4.,22.,l)));
  if(lit){c=vec3f(.98,.73,.4);}
 }
 let sky=select(vec3f(.71,.81,.89),vec3f(.045,.068,.125),night);
 return vec4f(mix(c,sky,smoothstep(50.,290.,dist)),1.);
}
