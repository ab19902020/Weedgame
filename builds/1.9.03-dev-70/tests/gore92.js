// SHOTS=[[name, how, weapon key, distance, height, side, view, seconds later],...]
const T9=GC.tiles;AR.F=TR.F=[];TR.S=1;TR.scale(.8);await TR.hour(14);const me=GC.brothers.me;if(Math.hypot(me.x-AT[0],me.z-AT[1])>60)await TR.go(AT[0],AT[1],1500);
for(let i=0;i<60&&GC.peds.list.filter(q=>!q.dead&&!q.officer&&q.mode!=='inCar').length<9;i++){MY(1/10,false);await PF.wait(30)}
const DR=dt=>GC.people.draw(GC.peds.list.concat([GC.brothers.me]),GC.camera.position,90,dt,null,GC.light||null);
const OUT=[],Pp=window.PPL||GC.people?.crowd58||GC.crowd58,V3=me.pos?.constructor||GC.camera.position.constructor,W=GC.combat.weapons||{};
const used=new Set;for(const [name,shots,view,later,rest] of SHOTS){let p=null;if(/officer/.test(name)&&!GC.peds.list.some(q=>q.officer&&!q.dead&&!used.has(q))){const b=GC.peds.list.find(q=>!q.dead&&!q.officer&&!used.has(q)&&!q.partner&&q.mode!=='inCar');if(b)b.officer=true}for(const q of GC.peds.list){if(used.has(q)||q.dead||q.gone||!!q.officer!==/officer/.test(name)||q.staff||q.infected||q.carried||q.mode==="inCar"||q.mode==="seated"||q.pose==="seated"||q.partner||q.leader||q.dog||q.hiVis)continue;p=q;break}if(!p){OUT.push(name+": nobody");continue}used.add(p);
 const X=AT[0]+(used.size%4)*3.2,Z=AT[1]+Math.floor(used.size/4)*3.2;p.x=X;p.z=Z;p.y=T9.ground(X,Z);p.heading=0;p.life58={h:1};p.mode="scene";p.sceneT=1e6;p.scenePose=null;p.speedNow=0;p.idle58="idle";p.act58=null;p.pose="idle";
 const V=VW[view];TR.cam=()=>{const b=p.rag61?{x:p.rag61.P[0],y:p.rag61.P[1],z:p.rag61.P[2]}:{x:p.x,y:p.y+(p.crawling||p.fall>.5?.2:1.05),z:p.z};return{e:[b.x+V[0],b.y+V[1],b.z+V[2]],a:[b.x,b.y+(V[4]||0),b.z],fov:V[3]}};
 for(let i=0;i<10;i++){MY(1/20,false);p.x=X;p.z=Z;p.heading=0;await PF.wait(18)}
 await TR.frame(1/60);await PF.wait(120);await TR.frame(1/60);await PF.wait(60);
 for(const [zone,wk,dist,h,off,ang,lethal] of shots){const w={...(GC.weaponDefs?.[wk]||FW[wk]),key:wk};const d=new V3(-Math.cos(ang),0,-Math.sin(ang)),e=new V3(p.x+Math.cos(ang)*.2-Math.sin(ang)*off,p.y+h,p.z+Math.sin(ang)*.2+Math.cos(ang)*off);
  if(lethal!=null)GC.peds.hurt(p,Math.atan2(d.z,d.x),"shot",lethal?999:4,{s:.8,push:.6,head:zone==="head",zone,by:"player",how:"shot",big:!!w.pellets});const bit=(off<0?1:2)<<(zone==="leg"?2:0);GC.gore.bullet(p,e,d,{zone,limbBit:bit,lethal:!!p.dead,big:!!w.pellets,weapon:w,distance:dist},false)}
 await TR.frame(1/60);await PF.wait(40);
 let t=0;while(t<later){MY(1/30,false);t+=1/30;DR(1/30);if(!rest){if(!p.dead&&!p.crawling){p.x=X;p.z=Z}}await PF.wait(6)}
 await TR.pic(name,2);OUT.push([name,p.w92?.length,p.lostLimbs|0,!!p.headLost,!!p.dead,!!p.rag61,!!p.crawling,p.w92?.[0]&&p.w92[0].p.map(q=>+q.toFixed(2)).join()])}
TR.cam=null;return JSON.stringify(OUT)
