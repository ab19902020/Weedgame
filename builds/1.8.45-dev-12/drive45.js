// Relative gain of the driver's loops. Unity above 8 m/s.
function low45(v){
 if(!v||v.def?.wheels===2||v.model==="kart")return 1;
 const speed=Math.abs(v.sp||0),x=Math.min(1,speed/8);
 const load=Math.max(0,Math.min(1,Math.max(v.ph?.thr||0,v.ph?.rev||0)));
 const idle=.23+.41*load+.11*(v.ph?.spin45||0);
 return idle+(1-idle)*x*x*(3-2*x)
}
// Runs in the normal physics substep before the collision solver.
function spin45(v,p,s,dt,input){
 const speed=Math.hypot(p.vx,p.vz);
 if(!v.player||!input||!input.handbrake||input.throttle<.52||input.brake>.05||
    v.def?.wheels===2||v.model==="kart"||v.engineDead||v.flooded||p.water>.15||
    v.fuel===0||v.crashed||v.onRoof||v.onSide||p.jump30?.air||speed>(p.spin45?9:5.5)){
  p.spin45=0;return false
 }
 const gas=Math.min(1,input.throttle),steer=Math.min(1,Math.max(-1,input.steer||0));
 const lock=Math.max(0,(Math.abs(steer)-.14)/.86),heavy=Math.max(.64,Math.min(1,Math.sqrt(1650/(s.m||1450))));
 const ease=-Math.expm1(-dt*7);
 p.spin45=Math.min(1,(p.spin45||0)+dt*4.8);
 const traction=gas*p.spin45,turn=lock*traction*heavy;
 p.w+=(Math.sign(steer)*turn*1.93-p.w)*ease;
 const fwd=turn*4.65,side=-p.w*Math.min(2.35,(s.wb||2.7)*.66);
 const a=Math.cos(v.heading),b=Math.sin(v.heading);
 const old=p.vx*a+p.vz*b;
 p.vx+=((a*fwd-b*side)-p.vx)*ease;
 p.vz+=((b*fwd+a*side)-p.vz)*ease;
 p.ax=Math.max(-7,Math.min(7,(fwd-old)*5));p.ay=fwd*p.w;
 p.steer+=(steer*.5-p.steer)*ease;
 p.hb=true;p.hbAge=0;p.gear=1;p.shiftT=0;p.brk=0;p.thr=p.rev=gas;
 p.red=s.redline||6500;p.rpm+=(p.red*(.4+.48*gas)-p.rpm)*ease;
 p.slip=Math.min(1,traction*1.4);
 v.heading+=p.w*dt;v.x+=p.vx*dt;v.z+=p.vz*dt;
 return true
}
