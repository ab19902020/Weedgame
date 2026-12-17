function flight44(v,p,s,pose,speed,dt,bike,world){
 if(bike)return flight30(v,p,s,pose,speed,dt,bike,world);
 const j=p.jump30??={air:false},floor=pose.y;
 const dx=Math.hypot(v.x-j.x,v.z-j.z),dy=floor-j.floor;
 const clamp=(x,r)=>Math.max(-r,Math.min(r,x)),blend=k=>-Math.expm1(-k*dt);
 const reset=!Number.isFinite(dx+dy)||dx>Math.max(4,speed*dt*2.5)||!(dt>0)||v.flooded||(!j.air&&Math.abs(v.y-j.floor)>1.4);
 j.x=v.x;j.z=v.z;j.floor=floor;p.fallV=0;
 if(reset){
  Object.assign(j,{air:false,cool:.09,rise:0,up:0,travel:0,body:0,bodyV:0,settle:0});
  v.y=floor;return
 }
 j.cool=Math.max(0,j.cool-dt);
 const rate=clamp(dy/dt,Math.max(1,speed*.55));
 const heavy=s.m>3200,gravity=9.81;
 if(!j.air){
  const lip=j.rise>.135&&j.travel>.38&&j.up>1.38&&rate<j.up-Math.max(12*dt,.21*j.up);
  const edge=dy<Math.min(0,j.up)*dt-.09-.095*dx;
  const lift=lip?Math.min(heavy?8:11,speed*.49,j.up*(heavy?.96:1.04)):Math.min(0,j.up);
  if(speed>6&&dx>.005&&j.cool<=0&&(lip||edge)&&lift*dt-.5*gravity*dt*dt>dy+.001){
   j.air=true;j.time=0;j.dist=0;j.vy=lift;j.omega=0;
   j.angle=clamp(v.pitch||0,.55);j.yawRate=clamp(p.w||0,1.2);
   j.rise=j.up=j.travel=0;j.body=j.bodyV=0;
  }else{
   if(dx>.001&&dy>.025*dx&&dy<.035+.62*dx){
    j.rise+=dy;j.travel+=dx;
    j.up=Math.max(rate,j.up*Math.exp(-dt*5));
   }else{j.rise=j.travel=0;j.up=Math.min(0,rate)}
   v.y=floor;
   if(j.body||j.bodyV){
    const w=heavy?13:17,decay=9,cs=Math.cos(w*dt),sn=Math.sin(w*dt),d=Math.exp(-decay*dt);
    const a=j.body,b=(j.bodyV+decay*a)/w;
    j.body=d*(a*cs+b*sn);
    j.bodyV=d*w*(-a*sn+b*cs)-decay*j.body;
    if(Math.abs(j.body)+Math.abs(j.bodyV)<.002)j.body=j.bodyV=0
   }
   return
  }
 }
 j.time+=dt;j.dist+=dx;
 v.y+=dt*(j.vy-.5*gravity*dt);j.vy=Math.max(-50,j.vy-gravity*dt);
 const forward=(p.vx*Math.cos(v.heading)+p.vz*Math.sin(v.heading))>=0?1:-1;
 const angle=forward*Math.atan2(j.vy,Math.max(speed,6))*.84-clamp(p.lean30||0,1)*.17;
 j.omega+=(clamp((angle-j.angle)*6,1.65)-j.omega)*blend(12);
 j.angle=clamp(j.angle+j.omega*dt,.72);v.pitch=j.angle;
 v.roll=(v.roll||0)+(-clamp(p.bank30||0,1)*.14-(v.roll||0))*blend(4);
 const yaw=j.yawRate*Math.exp(-j.time*3)*dt;
 v.heading+=yaw;
 if(v.y>floor+.0001)return;
 const hit=Math.max(0,rate-j.vy),err=clamp(v.pitch-pose.pitch,.6);
 const lost=Math.min(.37,Math.max(0,hit-4.5)*.012+Math.max(0,Math.abs(err)-.18)*.21);
 p.vx*=1-lost;p.vz*=1-lost;
 j.air=false;j.cool=.21;j.body=0;j.bodyV=-Math.min(heavy?2.4:3.4,hit*.39);
 v.y=floor;v.pitch=pose.pitch+clamp(err,.11);
 if(j.time>.26&&hit>3){
  world.haptics?.rumble?.(Math.min(.55,hit*.038),.16,85);
  if(j.time>.45&&j.dist>6&&!world.racing?.race)world.hud?.toast?.((hit>10?"Heavy landing":"Jump")+" · "+Math.round(j.dist)+" m · "+j.time.toFixed(1)+" s")
 }
}
function chase44(car,cam,dt,speed,back){
 const H=car.def.H||1.55,L=car.def.L||4.6,W=car.def.W||1.9;
 const air=car.ph?.jump30?.air;
 const k=1-Math.exp(-dt*6);
 if(cam.subject44!==car){cam.subject44=car;cam.lift44=0;cam.slope44=0}
 cam.lift44+=((air?1:0)-cam.lift44)*k;
 cam.slope44+=((air?0:Math.max(-.18,Math.min(.18,car.pitch||0)))-cam.slope44)*k;
 const portrait=Math.min(2.5,1/Math.max(.4,cam.aspect44||1.7));
 const base=Math.max(7.55,L*.5+Math.max(4.8,H*2.55,W*1.36*portrait+H*.2));
 return {height:car.y+Math.max(.45,H*.49),distance:base+Math.min(1,speed*.023)+cam.lift44*.86,
 pitch:.235+(back?1:-1)*cam.slope44*.68+cam.lift44*.04}
}
