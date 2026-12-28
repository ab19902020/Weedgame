const P=GC,me=P.brothers.me,B=P.brothers,V=GC.THREE.Vector3;P.renderer.setAnimationLoop(null);AR.F=TR.F=[];TR.S=1;TR.scale(1);TR.cam=null;const all=[];
for(const m of (window.MODS||['f1','f1b'])){const c=P.traffic.add({id:'fa93'+Date.now(),kind:'parked',model:m,x:me.x,y:me.y,z:me.z,heading:me.heading,parked:true,free:true});c.parked=false;c.player=true;me.vehicle=c.id;P.carDyn.ph(c);B.cam.car=0;
TR.cam=()=>({e:[c.x+5,c.y+2,c.z+2],a:[c.x,c.y+.8,c.z],fov:40});for(let i=0;i<12;i++){MY(1/30,i>8);await PF.wait(30)}
const u=[...P.people.rigs.active.values()].find(e=>e.sway93),o={},M=c._bm.clone().invert();
u?.root.traverse(b=>{if(b.isBone&&/clav|shoulder|upperarm|forearm|hand$|arm$|head$|neck/i.test(b.name)&&!/finger|thumb|twist/i.test(b.name)){const p=b.getWorldPosition(new V).applyMatrix4(M);o[b.name]=[p.x,p.y,p.z].map(e=>+e.toFixed(2))}});
all.push([m,!!u,c.def.driver,c.def.helmet,o]);TR.cam=null;c.player=false;c.parked=true;me.vehicle=null;P.traffic.remove(c);for(let i=0;i<3;i++)MY(1/30,false)}
return JSON.stringify(all)
