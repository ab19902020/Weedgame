// driver's seat of several cars: CARS = ids
const P=GC;P.renderer.setAnimationLoop(null);AR.F=TR.F=[];TR.S=1;TR.scale(1);TR.cam=null;await TR.hour(window.HR??14);const out=[];
for(const c of CARS){P.racing.race&&P.racing.end('abandoned');P.racing.quickStart(window.RACE||'woodley',c);let i=0;for(;i<900&&!P.racing.race;i++){MY(1/60,false);await PF.wait(8)}
 if(!P.racing.race){out.push(c+' no race');continue}
 P.brothers.cam.car=3;P.brothers.cam.cine=null;for(let q=0;q<30;q++){MY(1/30,q>26);await PF.wait(12)}await TR.pic(c+' seat',2);
 if(window.LOOK){for(const [n,yaw] of LOOK){P.brothers.cam.yaw=yaw;P.brothers.cam.lookYaw=yaw;for(let q=0;q<3;q++)MY(1/30,q>1);await TR.pic(c+' '+n,2)}}out.push(c+' '+(P.racing.race?.me?.v?.model))}
P.racing.end?.('abandoned');P.brothers.cam.car=0;return out
