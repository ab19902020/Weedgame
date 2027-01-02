// Class gN continues here. App collision geometry is unavailable in the tile cache.
gather(){}
collide(t,e){
 if(!road10(t.x,t.z,t.heading,t.def.L,t.def.W)){
  t.x=this.lastX;t.z=this.lastZ;t.heading=this.lastHeading;
  this.impact=Math.max(this.impact,Math.hypot(e.vx,e.vz))
  e.vx=e.vz=e.w=e.ax=e.ay=0
 }else{
  this.lastX=t.x;this.lastZ=t.z;this.lastHeading=t.heading
 }
 return this.impact
}
finish(t,p){
 t.sp=p.vx*Math.cos(t.heading)+p.vz*Math.sin(t.heading)
 t.v=Math.abs(t.sp)
}
};
const game={tiles:{landcover:()=>groundType},racing:{race:false}}
const engine=new gN(game)
let car,groundType
return function(model,x,z,yaw,dt,gas,steer,hb,land,grade,race,reset){
 const heading=yaw-Math.PI/2
 if(reset||!car||car.model!==specs[model]){
  const id=specs[model]
  car={sp:0,model:id,def:Os[id],player:true,x,z,heading}
 }
 engine.lastX=car.x=x;engine.lastZ=car.z=z;engine.lastHeading=car.heading=heading
 engine.impact=0;groundType=land;game.racing.race=!!race
 const ph=engine.ph(car)
 ph.groundGrade=grade
 const v=ph.vx*Math.cos(heading)+ph.vz*Math.sin(heading)
 const braking=gas*v<0&&Math.abs(v)>.8
 engine.drive(car,dt,{throttle:braking?0:gas,brake:braking?Math.abs(gas):0,steer,handbrake:!!hb,assists:1})
 return [car.x,car.z,car.heading+Math.PI/2,car.sp,ph.gear,ph.rpm,ph.red||IZ(car).redline,ph.slip,engine.impact,ph.steer,ph.surf]
}
