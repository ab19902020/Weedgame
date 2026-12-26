// PF.*: cost of real frames at fixed places. PF.go(place), PF.run(frames) -> cpu ms, draws, triangles
const g=GC;g.hud.menu?.close?.();g.loading&&(g.loading.active&&g.loading.done?.());
const MY0=__ev('Myt'),RN=g.renderer;window.MY=(dt,r)=>{RN._nodes.nodeFrame.update();RN.info.frame=RN._nodes.nodeFrame.frameId;RN.info.reset();const T=performance.now();if(window.cinema38)return;__ev('countyFrame')(g,dt);MY0(dt,r)};
window.PF={P:{town:[-2857,-2194,0],reading:[-10950,-10100,1],london:null,manchester:[-2148,-15511,0],drive:[-2857,-2194,0]},
 wait:ms=>new Promise(r=>setTimeout(r,ms)),
 async settle(max=20000){const T=performance.now();let q=0;while(performance.now()-T<max){for(let i=0;i<3;i++)MY(1/30,true);await PF.wait(5);if(!g.tiles.pending.size){if(++q>12)break}else q=0}return Math.round(performance.now()-T)},
 async go(x,z,h=0){g.renderer.setAnimationLoop(null);const m=g.brothers.me;if(m.vehicle){const v=g.brothers.vehicleOf(m);m.vehicle=null;v&&g.traffic.remove(v)}g.teleport(x,z);m.heading=h;g.brothers.cam.yaw=h+Math.PI;g.world.setHour?.(13);g.world.force?.('clear');const t=await PF.settle();return t},
 car(model='saloon',sp=18){const m=g.brothers.me,v=__ev('CR')?.car?.(model,m.x,m.z,m.heading);return v},
 async run(n=90,dt=1/60){const I=g.renderer.info,A=[];let d0=0,t0=0;const dr=[],tr=[];for(let i=0;i<n;i++){const T=performance.now();MY(dt,true);A.push(performance.now()-T);dr.push(I.render.drawCalls);tr.push(I.render.triangles);if(i%6==5)await PF.wait(0)}A.sort((a,b)=>a-b);const dd=dr,tt=tr,med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];return {med:+A[n>>1].toFixed(2),p95:+A[n*.95|0].toFixed(2),mean:+(A.reduce((a,b)=>a+b)/n).toFixed(2),draws:med(dd),drawsMax:Math.max(...dd),ktri:Math.round(med(tt)/1000),people:g.peds.list.length,cars:g.traffic.list.length}}
};return 1
