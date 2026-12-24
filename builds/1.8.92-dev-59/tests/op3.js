// picture of the outbreak: OPC picks what to look at ('eat','chase','cop','mob','me')
const O=GC.outbreak,L=GC.peds.list,d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),I=L.filter(p=>p.infected&&!p.dead),me=GC.brothers.me;let a=null,b=null;
const t0=performance.now();while(!a&&performance.now()-t0<OPW){const I=GC.peds.list.filter(p=>p.infected&&!p.dead);
 if(OPC==='eat')a=I.find(z=>z.eat59>O.time+1.4)||0,b=a?.meal59;if(OPC==='rise')a=I.find(z=>z.rise59>O.time+.4&&z.rise59<O.time+1.5);if(OPC==='chase'){a=I.filter(z=>z.prey59&&d(z,z.prey59)<5).sort((p,q)=>d(p,p.prey59)-d(q,q.prey59))[0];b=a?.prey59}
 if(OPC==='cop'){a=GC.peds.list.find(p=>p.officer&&!p.dead&&p.aim59&&!p.aim59.dead&&d(p,p.aim59)<14);b=a?.aim59}if(!a)await new Promise(r=>setTimeout(r,60))}
if(!a){Q.off(false);return 'nobody '+OPS()}window.OU=[GC.outbreak.update,GC.peds.update];GC.outbreak.update=()=>{};GC.peds.update=()=>{};Q.hud(false);document.querySelectorAll('.outBox,#touch').forEach(e=>e.style.visibility='hidden');Q.off(false);GC.post.setScale(1);const B=b&&(b.dead?{x:b.lieX??b.x,z:b.lieZ??b.z,y:b.y}:b);const m=b?[(a.x+b.x)/2,a.y+1,(a.z+b.z)/2]:[a.x,a.y+1,a.z],D=b?d(a,b):0,h=b?Math.atan2(b.z-a.z,b.x-a.x)+1.25:a.heading+.5,R=(window.OPR||3.4)+D*.7;
let c=null;for(const o of [0,Math.PI-2.5,.6,-.6,1.2,-1.9,Math.PI]){const x=m[0]+Math.cos(h+o)*R,z=m[2]+Math.sin(h+o)*R;if(GC.tiles.bodyClear(x,z,.4)&&GC.tiles.bodyClear((x+m[0])/2,(z+m[2])/2,.3)){c=[x,m[1]+.75,z];break}}c||=[m[0]+Math.cos(h)*R,m[1]+1.2,m[2]+Math.sin(h)*R];
GC.time_;const sc=GC.fight28;Q.cam(c,m,window.OPF||48);const f=GC.frame;const upd=GC.peds;await Q.wait(()=>GC.frame>=f+OPN,60000);
return JSON.stringify([OPC,a.z58?.kind,a.z58?.base,b&&!b.infected?(b.react?.type||b.reactPose):b?.z58?.kind,+D.toFixed(1)])+OPS()
