const T9=GC.tiles;AR.F=TR.F=[];TR.S=1;TR.scale(1);await TR.hour(14);const me=GC.brothers.me;if(Math.hypot(me.x-AT[0],me.z-AT[1])>60)await TR.go(AT[0],AT[1],1500);
let k=0;const L=[];for(const q of GC.peds.list){if(q.dead||q.gone||q.officer||q.staff||q.infected||q.carried||q.mode==="inCar"||q.partner||q.w92||q.lostLimbs)continue;L.push(q);if(L.length>=6)break}
const put=()=>L.forEach((p,i)=>{p.x=AT[0]+(i-2.5)*.8;p.z=AT[1]+4;p.y=T9.ground(p.x,p.z);p.heading=-Math.PI/2;p.life58={h:1};p.mode="scene";p.sceneT=1e6;p.speedNow=0;p.idle58="idle";p.pose="idle"});
TR.cam=()=>({e:[AT[0],T9.ground(AT[0],AT[1])+1.45,AT[1]],a:[AT[0],T9.ground(AT[0],AT[1])+1.0,AT[1]+4],fov:48});for(let i=0;i<12;i++){put();MY(1/20,false);await PF.wait(20)}await TR.pic("people",2);
const C=GC.peds.models?.c58||GC.people.c58;TR.cam=null;return [L.map(p=>{const s=C?.st?.get(p);return s?[s.p.n,s.near,s.row]:null}),GC.camera.position.distanceTo(L[0])]
