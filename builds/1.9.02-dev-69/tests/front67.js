// fronts seen from two sides once everything is drawn: IDS
const g=GC,I=g.interiors;g.renderer.setAnimationLoop(null);AR.clear();const out=[];{const m=g.brothers.me,v=g.brothers.vehicleOf(m);v&&g.traffic.remove(v);m.vehicle=null;m.inside=null}
for(const id of IDS){const s=I.byId.get(id),d=s.door,h=Math.atan2(-s.ay[1],-s.ay[0]),c=Math.cos(h),n=Math.sin(h),X=d.x+c*7,Z=d.z+n*7;g.teleport(X,Z);let q=0;const t0=performance.now();while(performance.now()-t0<15000){MY(1/30,false);await PF.wait(10);if(!g.tiles.pending.size&&++q>25)break}
 const y=s.base,W=typeof DD==='undefined'?[[8,2.2,5],[8,2.2,-5]]:DD;for(let k=0;k<W.length;k++){const f=W[k],E=[d.x+c*f[0]-n*f[2],y+f[1],d.z+n*f[0]+c*f[2]],A=[d.x,y+1.9,d.z];g.brothers.me.x=X+c*30;await AR.pic('warm',E,A,62);AR.F.pop();await PF.wait(250);await AR.pic(id+' '+(s.name||s.kind),E,A,62)}out.push(id)}
return out.concat(AR.err.slice(0,3))
