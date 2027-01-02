// Continue the original gN class. Keep traffic identity across tile-list changes.
gather(t,dt){
 this.near=[]
 this.events.length=0
 for(const o of field()||[])if(o&&o!==t&&Math.hypot(t.x-o.x,t.z-o.z)<10)this.near.push(o)
 if(!t.player)return
 const seen=new Set()
 for(const [id,x,z,angle,index,speed,y] of this.rows){
  const model=specs[index],def=Os[model]
  let other=this.pool.get(id)
  if(!other||other.model!==model){
   other={model,def,x,z,heading:angle,v:speed}
   this.pool.set(id,other)
  }
  seen.add(id)
  if(!this.loose.has(other)){
   Object.assign(other,{x,z,heading:angle,v:speed,y})
  }else{
   const ph=this.ph(other)
   const steps=Math.max(1,Math.ceil(Math.hypot(ph.vx,ph.vz)*dt/.25))
   for(let k=0;k<steps;k++){
    const nx=other.x+ph.vx*dt/steps,nz=other.z+ph.vz*dt/steps,h=other.heading+ph.w*dt/steps
    if(!road10(nx,nz,h,def.L,def.W)){ph.vx=ph.vz=ph.w=0;break}
    other.x=nx;other.z=nz;other.heading=h
   }
   ph.vx*=Math.exp(-1.1*dt);ph.vz*=Math.exp(-1.1*dt);ph.w*=Math.exp(-2*dt)
  }
  other.y=terrain(other.x,other.z,other.y??y)
  if(Math.hypot(t.x-other.x,t.z-other.z)<10)this.near.push(other)
 }
 for(const [id,v] of this.pool)if(!seen.has(id)){this.loose.delete(v);this.pool.delete(id)}
}
collide(t,e,s,dt){
 if(!e.jump30?.air){
  for(const v of this.near){
   if(Math.abs(t.y-v.y)>1.7)continue
   const contact=cqt(t.x,t.z,t.heading,s.L,s.W,v.x,v.z,v.heading,v.def.L,v.def.W)
   if(contact)this.impact=Math.max(this.impact,pair61(this,t,e,s,dt,v,contact))
  }
 }
 if(!road10(t.x,t.z,t.heading,t.def.L,t.def.W)){
  t.x=this.lastX;t.z=this.lastZ;t.heading=this.lastHeading
  this.impact=Math.max(this.impact,Math.hypot(e.vx,e.vz))
  const a=Math.cos(t.heading),b=Math.sin(t.heading)
  knock61(t,-e.vx*a-e.vz*b,e.vx*b-e.vz*a)
  e.vx=e.vz=e.w=e.ax=e.ay=0
 }else{
  this.lastX=t.x;this.lastZ=t.z;this.lastHeading=t.heading
 }
 return this.impact
}
};
const terrain=(x,z,y)=>typeof height==='function'?height(x,z,Number.isFinite(y)?y:undefined):0
const game={tiles:{landcover:(x,z)=>playerLand||typeof land12!=='function'?groundType:land12(x,z),ground:terrain},racing:{race:false},time:0,events:{emit(){}}}
const engine=new gN(game),cam={aspect44:16/9}
engine.pool=new Map
let car,groundType,playerLand
__RACE12__
return function(model,x,z,yaw,dt,gas,steer,hb,land,grade,race,reset){
 const heading=yaw-Math.PI/2
 if(reset||!car||car.model!==specs[model]){
  const id=specs[model]
  car={sp:0,model:id,def:Os[id],player:true,x,z,heading,y:terrain(x,z)}
  engine.pool.clear();engine.loose.clear()
 }
 engine.rows=typeof lane11==='function'?lane11():[]
 engine.lastX=car.x=x;engine.lastZ=car.z=z;engine.lastHeading=car.heading=heading
 engine.impact=0;groundType=land;playerLand=true;game.racing.race=!!race;game.time+=dt
 const ph=engine.ph(car)
 if(reset)ph.groundGrade=grade
 const v=ph.vx*Math.cos(heading)+ph.vz*Math.sin(heading)
 const braking=gas*v<0&&Math.abs(v)>.8
 engine.drive(car,dt,{throttle:braking?0:gas,brake:braking?Math.abs(gas):0,steer,handbrake:!!hb,assists:1})
 playerLand=false
 if(typeof move11==='function')for(const [id,o] of engine.pool){
  if(engine.loose.has(o))move11(id,o.x,o.z,o.heading,...o.dmg,o.y)
 }
 const camera=chase44(car,cam,dt,Math.abs(car.sp),false)
 return [car.x,car.z,car.heading+Math.PI/2,car.sp,ph.gear,ph.rpm,ph.red||IZ(car).redline,ph.slip,engine.impact,ph.steer,ph.surf,
  car.y+(ph.jump30?.body||0),car.pitch||0,car.roll||0,+!!ph.jump30?.air,camera.distance,camera.pitch,camera.height,Math.max(...car.dmg),...car.dmg]
}
