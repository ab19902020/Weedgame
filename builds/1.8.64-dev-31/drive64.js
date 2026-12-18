function lamp64(car,lamp,world,c,s,dt,pos,dir,high){
 const m=car._bm&&car._bmF===world.vehicleRenderer?.frameNo?car._bm.elements:null;
 const slope=m?m[1]/Math.max(.65,Math.hypot(m[0],m[2])):Math.tan(car.pitch||0);
 let grade=slope;
 if(car.player&&world.tiles?.ground){
  const d=high?17:10,y=world.tiles.ground(car.x+c*d,car.z+s*d,(car.y||0)+slope*d+.45);
  if(Number.isFinite(y)){
   const road=(y-(car.y||0))/d;
   if(Math.abs(road-slope)<.22)grade=.26*slope+.74*road
  }
 }
 grade=Math.max(-.42,Math.min(.42,grade));
 car.aim64=(car.aim64??grade)+(grade-(car.aim64??grade))*Math.min(1,dt*12);
 const p=Y$t(m,car,c,s,car.y||0,lamp.fx,lamp.fy,0,car.origin64||=[0,0,0]);
 pos.set(p[0],p[1],p[2],lamp.single?0:lamp.fz);dir.set(c,car.aim64,s,high?1:0)
}
function seat64(C,b,t){
 const advance=Math.min(.26,Math.max(.14,t.def.L*.055));
 C.x+=b?.wheel?Math.max(0,Math.min(advance,b.wheel.x-C.x-.185)):advance;
 C.y+=b?.roofY?Math.max(0,Math.min(.045,b.roofY-C.y-.083)):.032;
 C.dip=Math.min(1.15,Math.max(.49,C.dip));C.lock=.23
}
// Filter the chassis only. The four tyre transforms retain their unfiltered contact offsets.
function ride64(R,v,d,dt){
 if(!v.player||!v.touch61||d.wheels===2||v._air||v.ph?.jump30?.air){v.ride64=null;return}
 const b=R._m.elements,goal=b[13],pitch=Math.asin(Math.max(-1,Math.min(1,b[1]))),roll=Math.atan2(-b[9],b[5]);
 let a=v.ride64;
 if(!a||Math.abs(goal-a.y)>.48||Math.hypot(a.x-v.x,a.z-v.z)>9){
  v.ride64={y:goal,p:pitch,r:roll,vy:0,vp:0,vr:0,x:v.x,z:v.z};return
 }
 a.x=v.x;a.z=v.z;
 let step=Math.min(.09,Math.max(.001,dt||1/60)),n=Math.ceil(step*120),h=step/n;
 for(let i=0;i<n;i++){
  a.vy+=((goal-a.y)*226-a.vy*19)*h;a.y+=a.vy*h;
  a.vp+=((pitch-a.p)*162-a.vp*16)*h;a.p+=a.vp*h;
  a.vr+=((roll-a.r)*180-a.vr*17)*h;a.r+=a.vr*h
 }
 const clamp=(x,m)=>Math.min(m,Math.max(-m,x));
 a.y=goal+clamp(a.y-goal,.078);a.p=pitch+clamp(a.p-pitch,.036);a.r=roll+clamp(a.r-roll,.049);
 const rot=R.rideRot64??=new zt;
 R._m.multiply(rot.makeRotationZ(a.p-pitch)).multiply(rot.makeRotationX(a.r-roll));b[13]=a.y
}
