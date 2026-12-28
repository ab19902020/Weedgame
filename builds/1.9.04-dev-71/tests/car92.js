// MODELS = car ids, KK = [[name, fwd, side, height, aimFwd, aimH, fov],...]: one car at a time on an empty road, photographed from the car's own axes
const T=GC.traffic,me=GC.brothers.me,out=[];AR.F=TR.F=[];TR.S=1;TR.scale(window.SC??.55);await TR.hour(window.HR??14);if(Math.hypot(me.x-AT[0],me.z-AT[1])>40)await TR.go(AT[0],AT[1],2000);
const HID=[],F9=GC.vehicleRenderer,KEEP=new Set();for(const v of Object.values(F9)){if(v?.isObject3D)KEEP.add(v);else if(v&&typeof v==='object')for(const w of Object.values(v))if(w?.isObject3D)KEEP.add(w)}for(const q of Object.values(F9.cars92?.P||{}))KEEP.add(q.m);F9.cars92&&KEEP.add(F9.cars92.wm);for(const q of [F9.alloy92?.T,F9.alloy92?.B,F9.alloy92?.K,F9.alloy92?.V,...Object.values(F9.alloy92?.q||{})])q&&KEEP.add(q.m);KEEP.delete(GC.scene);
const NOK=/sky|terrain|ground|dome/i;for(const o of GC.scene.children){if(o.isLight||KEEP.has(o)||!o.visible||NOK.test(o.name||'')||o.material?.side===1)continue;let k=false;o.traverse(c=>{if(KEEP.has(c)||NOK.test(c.name||'')||c.isLight)k=true});if(!k&&!(o.type==='Group'&&o.children.length>200)){o.visible=false;HID.push(o)}}
const hit=T.net.nearest(AT[0],AT[1],60,(e)=>(T.net.flags[e]&16)),V=window.KK||[["front",4.4,3.2,1.5,.2,.6,48],["rear",-4.4,3.2,1.6,-.2,.65,48]];
for(const m of MODELS){for(const v of [...T.list])T.remove?.(v);
 const c=T.spawnAt(hit.e*2,hit.s,{kind:"traffic",model:m,v:0});if(!c){out.push(m+" no");continue}c.hold88=1;if(window.HUE!=null)c.paint=c.color=window.HUE;const k=(c.def?.L||4.5)/4.5;
 for(const [n,f0,s0,h,af,ah,fov] of V){const f=[Math.cos(c.heading),Math.sin(c.heading)];TR.cam=()=>{c.v=0;c.fade=c._fade=1;return{e:[c.x+f[0]*f0*k-f[1]*s0*k,c.y+h,c.z+f[1]*f0*k+f[0]*s0*k],a:[c.x+f[0]*af,c.y+ah,c.z+f[1]*af],fov}};
  for(let q=0;q<(n===V[0][0]?7:2);q++){MY(1/30,false);await PF.wait(20)}await TR.pic(m+" "+n,2)}out.push(m+" "+c.show71)}
HID.forEach(o=>o.visible=true);AR.F=TR.F;TR.cam=null;return out
