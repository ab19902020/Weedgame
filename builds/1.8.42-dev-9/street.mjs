// Vehicle aim is a held action. Keep the pedals available throughout.
export function canUseWindow(v,w) {
  return !!v?.def && v.def.wheels!==2 && !v.burnt && !v._air && !v._mx?.air &&
    !!w && !w.melee && !w.launcher && !w.throwable &&
    (w.hold==='pistol'||['uzi','smg','sawnoff'].includes(w.key));
}
export function aimingFromCar(G,v) {
  return !!v && !G.hud?.wheelOpen && !G.wanted?.holding?.() &&
    (G.controller?.padAim || G.input.held.has('aim') || G.input.aimLatch) &&
    canUseWindow(v,G.combat?.weapon(G.brothers.active));
}
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export function assist(G,v,ctl,dt) {
  const u=v.sp||0;
  if (u<1.5 || ctl.handbrake || ctl.brake>.04 || Math.abs(ctl.steer)>.13 ||
      ctl.throttle<0 || v._air || G.racing?.race || !G.net?.nearest) {
    v.aimCruise=null; return;
  }
  const net=G.net, fx=Math.cos(v.heading),fz=Math.sin(v.heading);
  const n=net.nearest(v.x,v.z,10);
  if (!n || Math.abs(n.y-v.y)>3.3 || n.d>net.width[n.e]/2+.4 ||
      Math.abs(n.dx*fx+n.dz*fz)<.68) {v.aimCruise=null;return}
  const rev=n.dx*fx+n.dz*fz<0, h=n.e*2+Number(rev);
  const s=rev?net.len[n.e]-n.s:n.s;
  const t=v.aimCruise||={p:[],speed:clamp(u,2,16),wheel:0};
  const ahead=Math.min(17,4+u*.63),p=net.at(h,s+ahead,t.p);
  // Left lane, with enough verge clearance for wider cars.
  const offset=clamp(net.width[n.e]*.23,0,Math.max(0,net.width[n.e]/2-v.def.W/2-.5));
  const x=p[0]+p[4]*offset-v.x,z=p[2]-p[3]*offset-v.z;
  const turn=Math.atan2(z*fx-x*fz,Math.max(2,x*fx+z*fz));
  t.wheel+=(clamp(turn*2.2,-.7,.7)-t.wheel)*(1-Math.exp(-dt*7));
  ctl.steer=t.wheel;
  let cap=Math.min(t.speed,16/(1+Math.abs(fx*p[4]-fz*p[3])*2.7));
  if(net.len[n.e]-s<ahead*.65)cap=Math.min(cap,5);
  for(const o of G.traffic.list){
    if(o===v||o.hidden||Math.abs(o.y-v.y)>2.8)continue;
    const dx=o.x-v.x,dz=o.z-v.z,d=dx*fx+dz*fz;
    if(d<0||d>36||Math.abs(dx*fz-dz*fx)>1.25+(o.def?.W||2)*.5)continue;
    cap=Math.min(cap,Math.max(0,(d-5)/1.6));
  }
  if(ctl.throttle<.06) {
    ctl.throttle=clamp((cap-u)*.21+.1,0,.38);
    ctl.brake=clamp((u-cap-.2)*.18,0,.86);
    if(ctl.brake>0)ctl.throttle=0;
  }
}

