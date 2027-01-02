@group(0) @binding(0) var ground: texture_2d<f32>;
struct World {
 @builtin(position) position:vec4f,
 @location(0) pos:vec3f,
 @location(1) rgb:vec3f,
 @location(2) actors:vec4f,
 @location(3) state:vec4f,
 @location(4) @interpolate(flat) mat:f32,
 @location(5) sun:vec3f
}
fn rotate(v:vec2f,a:f32)->vec2f{
 return vec2f(v.x*cos(a)-v.y*sin(a),v.y*cos(a)+v.x*sin(a));
}
@group(1) @binding(0) var shadows: texture_2d<f32>;
// Orthographic sunlight. Snap the origin in light space to prevent shimmer.
fn solar(p:vec3f,center:vec3f)->vec3f{
 let light=normalize(vec3f(.45,.85,-.32));
 let side=normalize(cross(vec3f(0.,1.,0.),light));
 let up=cross(light,side);
 let grid=vec2f(16.,9.);
 let plane=vec2f(dot(side,p),dot(up,p))-round(vec2f(dot(side,center),dot(up,center))*grid)/grid;
 return vec3f(plane/60.,.5-dot(light,p-center)/256.);
}
fn posed(p:vec3f,k:vec4f,packed:vec2f)->vec3f{var v=p;
 if(k.w!=13.&&k.x==8.&&k.y>0.){
  let first=floor(packed/1024.);
  let second=packed-first*1024.;
  let crush=select(second,first,v.zx<vec2f(0.))/1023.;
  let end=smoothstep(.7,2.1,abs(v.z))*crush.x;
  v.z-=sign(v.z)*end*select(.36,.4,v.z<0.);
  v.y+=end*.1*smoothstep(.15,.7,v.y);
  v.x-=sign(v.x)*.16*smoothstep(.35,.92,abs(v.x))*crush.y;
  let hi=floor(k.y/2048.);
  let pitch=hi/1024.-1.;
  let roll=(k.y-hi*2048.)/1024.-1.;
  v=vec3f(rotate(v.xy,-roll),v.z);
  v=vec3f(v.x,rotate(v.yz,pitch));
 }
 if(k.w!=13.&&k.x==7.){
  if(abs(v.x)>.31){
   let arm=abs(v.x)-.31;v.x-=sign(v.x)*arm*.75;v.y-=arm*.8;
  }
  if(v.y<.88){v.z+=sign(v.x)*(.88-v.y)*k.y*.34;}
 }
 if(k.w!=13.&&k.x==11.){v=vec3f(rotate(v.xy,k.y),v.z);}
 return v;
}
@vertex fn vsShadow(@location(0) p:vec3f,@location(2) eye:vec4f,@location(3) model:vec4f,@location(4) actors:vec4f,@location(5) k:vec4f)->@builtin(position) vec4f{
 var v=posed(p,k,actors.xy);
 let xz=rotate(v.xz,model.w);
 let pos=vec3f(xz.x,v.y,xz.y)+model.xyz;
 return vec4f(solar(pos,vec3f(actors.z,eye.y,actors.w)),1.);
}
@fragment fn fsShadow(@builtin(position) p:vec4f)->@location(0) vec4f{
 let d=p.z*255.;
 return vec4f(floor(d)/255.,fract(d),0.,1.);
}
fn visibility(sun:vec3f,slope:f32)->f32{
 let edge=max(abs(sun.x),abs(sun.y));
 if(edge>=.99||sun.z<=0.||sun.z>=1.){return 1.;}
 let px=(sun.xy*vec2f(.5,-.5)+.5)*vec2f(textureDimensions(shadows))-.5;
 let origin=vec2i(floor(px));
 var total=0.;
 for(var y=0;y<=1;y++){
  for(var x=0;x<=1;x++){
   let d=textureLoad(shadows,origin+vec2i(x,y),0).rg;
   let w=1.-abs(fract(px)-vec2f(f32(x),f32(y)));
   total+=w.x*w.y*smoothstep(-.00015,.00015,sun.z-d.x-d.y/255.-(.00036+.00075*slope));
  }
 }
 return 1.-total*(1.-smoothstep(.82,.99,edge));
}
@vertex fn vs(@builtin(vertex_index) id:u32,@location(0) p:vec3f,@location(1) color:vec4f,@location(2) eye:vec4f,
 @location(3) model:vec4f,@location(4) actors:vec4f,@location(5) k:vec4f)->World{
 var o:World;let v=posed(p,k,actors.xy);
 let xz=rotate(v.xz,model.w);
 o.pos=vec3f(xz.x,v.y,xz.y)+model.xyz;
 o.sun=solar(o.pos,vec3f(actors.z,eye.y,actors.w));
 o.mat=round(color.a*255.);o.rgb=color.rgb;o.actors=actors;
 if(k.w!=13.&&k.x==14.){
  let uv=round(color*255.);
  o.rgb=vec3f((uv.xz+256.*uv.yw)/65535.,1.);
 }
 let d=o.pos-eye.xyz;
 let cam=rotate(d.xz,-eye.w);
 let yz=rotate(vec2f(d.y,-cam.y),-k.w);
 let zoom=abs(k.z);
 let z=yz.y;
 o.position=vec4f(cam.x*.99*zoom,yz.x*1.76*zoom,z*1.00075-.24,z);
 o.state=vec4f(k.xy,select(0.,1.,k.z<0.),z);
 if(k.w!=13.&&k.x==15.){
  // Viewmodel stays in camera space with an independent near plane.
  let gun=vec3f(-p.x,rotate(p.yz,-k.y*2.))+model.xyz;
  o.pos=gun;
  o.position=vec4f(gun.x*1.08,gun.y*1.92,gun.z*.08,gun.z);
  o.state.w=gun.z;
 }
 if(k.w!=13.&&k.x==16.){
  let vtx=id%3u;
  let ndc=vec2f(select(-1.,3.,vtx==1u),select(-1.,3.,vtx==2u));
  let ray=rotate(vec2f(ndc.y/(1.76*zoom),1.),k.w);
  let horizon=rotate(vec2f(ndc.x/(.99*zoom),-ray.y),eye.w);
  o.pos=vec3f(horizon.x,ray.x,horizon.y);
  o.position=vec4f(ndc,.999999,1.);
 }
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
fn hash2(p:vec2f)->f32 {
 let v=fract(vec3f(p.xyx)*vec3f(.1031,.103,.0973));
 let q=v+dot(v,v.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
fn smoothNoise(p:vec2f)->f32 {
 let a=floor(p);let t=smoothstep(vec2f(0.),vec2f(1.),fract(p));
 return mix(mix(hash2(a),hash2(a+vec2f(1.,0.)),t.x),
            mix(hash2(a+vec2f(0.,1.)),hash2(a+vec2f(1.)),t.x),t.y);
}
fn atmosphere(ray:vec3f,night:bool,time:f32)->vec3f {
 let y=max(ray.y,0.);
 let horizon=select(vec3f(.71,.81,.89),vec3f(.045,.068,.125),night);
 let top=select(vec3f(.12,.38,.71),vec3f(.006,.013,.046),night);
 var sky=mix(horizon,top,sqrt(y));
 let body=max(dot(ray,normalize(vec3f(.45,.85,-.32))),0.);
 sky+=select(vec3f(1.,.84,.56),vec3f(.64,.75,.93),night)*
      (.28*pow(body,45.)+smoothstep(.99945,.99965,body));
 if(y>.015){
  let uv=ray.xz/(y+.045)*2.+vec2f(.014*time,0.);
  let density=.56*smoothNoise(uv)+.29*smoothNoise(uv*2.2)+.15*smoothNoise(uv*5.);
  let clouds=smoothstep(.46,.74,density)*smoothstep(.015,.23,y);
  sky=mix(sky,select(vec3f(.96,.95,.94),vec3f(.106,.128,.185),night),clouds*.84);
 }
 return sky;
}
@fragment fn fs(i:World)->@location(0) vec4f{
 let n=normalize(cross(dpdx(i.pos),dpdy(i.pos)));
 let k=i.state.x;
 let night=i.state.z>.5;
 let dist=i.state.w;
 if(abs(k-16.)<.25){return vec4f(atmosphere(normalize(i.pos),night,i.state.y),1.);}
 if(abs(k-15.)<.25){
  let rim=pow(1.-abs(dot(n,normalize(i.pos))),3.);
  let shine=pow(abs(dot(n,normalize(vec3f(.3,.8,-.55)))),12.);
  let metal=i.rgb*(.72+.52*abs(n.y))+vec3f(.12,.15,.19)*(rim+shine);
  return vec4f(metal*select(1.,.65,night)+vec3f(1.,.59,.23)*i.state.y*7.,1.);
 }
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
 let facing=abs(dot(n,normalize(vec3f(.45,.85,-.32))));
 let light=visibility(i.sun,1.-facing);
 let ambient=vec3f(.46,.51,.61)+vec3f(.11)*abs(n.y);
 c*=ambient+vec3f(.62,.55,.43)*facing*light;
 if(k==8.){c+=vec3f(.22,.25,.3)*pow(facing,18.)*light;}
 if(abs(k-9.)<.25){c=vec3f(1.,.68,.08);}
 if(abs(k-10.)<.25){c=vec3f(.1,1.,.35);}
 if(night&&k!=9.&&k!=10.){
  let l=length(i.pos.xz-i.actors.zw);
  c*=vec3f(.19,.24,.37)+vec3f(.64*(1.-smoothstep(4.,22.,l)));
  if(lit){c=vec3f(1.,.78,.48);}
  if(k==0.&&abs(n.y)>.7){
   let v=i.pos.xz-i.actors.xy;
   let spot=1.-smoothstep(1.,5.5,length(v));
   c+=vec3f(.13,.13,.11)*spot;
  }
 }
 let sky=select(vec3f(.71,.81,.89),vec3f(.045,.068,.125),night);
 return vec4f(mix(c,sky,smoothstep(50.,290.,dist)),1.);
}
