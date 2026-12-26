const g=GC,R=g.racing,m=g.brothers.me,V=R.find(ID),D=g.carDyn,out=[];g.renderer.setAnimationLoop(null);if(R.race)R.end('done');g.wanted.level=0;g.wanted.reports.length=0;
{const v=g.brothers.vehicleOf(m);v&&g.traffic.remove(v);m.vehicle=null}
R.quickStart(ID,'porsche911');let t0=performance.now();while(!R.race&&performance.now()-t0<20000){MY(1/30,false);await PF.wait(5)}
const names=Object.keys(R.dr62||{}).join();let cnt=0;
for(let i=0;i<V.n;i++){const x=V.X[i],z=V.Z[i],j=(i+1)%V.n,h=Math.atan2(V.Z[j]-z,V.X[j]-x),f={x,z,y:V.Y[i],def:{L:4.4,W:1.8},ph:{vx:0,vz:0},id:'probe',heading:h},C=[];R.dr62?.gather(f,4,C);cnt+=C.length;
 for(const M of C){if(M.k!=='wall'){const d=Math.hypot(M.x-x,M.z-z);if(d<2.2)out.push(`i${i} ${M.k} d${d.toFixed(1)}`);continue}const k=M.s,ax=M.P[k*2],az=M.P[k*2+1],bx=M.P[k*2+2]-ax,bz=M.P[k*2+3]-az,L=bx*bx+bz*bz||1,t=Math.max(0,Math.min(1,((x-ax)*bx+(z-az)*bz)/L)),e=Math.hypot(ax+bx*t-x,az+bz*t-z);const side=(-(ax+bx*t-x)*Math.sin(h)+(az+bz*t-z)*Math.cos(h));if(e<1.9)out.push(`i${i} wall d${e.toFixed(2)} side ${side.toFixed(1)} hw ${V.HW[i].toFixed(1)}/${(V.RX?.[i]||0).toFixed(1)}`)}}
R.end('done');return [names,cnt,out.length,...out.slice(0,70)]
