// the main character with a face of his own
const T9=GC.tiles;AR.F=TR.F=[];TR.S=1;TR.scale(1);await TR.hour(window.HR||14);const me=GC.brothers.me;if(Math.hypot(me.x-AT[0],me.z-AT[1])>60)await TR.go(AT[0],AT[1],1500);
if(window.WHO){const b=async f=>(await fetch("heads/"+WHO+f)).blob();const p={id:"test",name:"Test",body:window.BD||"m",bin:await(await b(".bin")).arrayBuffer(),color:await b("_color.webp"),alpha:await b("_alpha.webp"),use:{hero:true,street:!!window.ST9},t:Date.now()};await GC.faces92.put(p)}else await GC.faces92.del("test");await GC.faces92.reload();
await PF.wait(300);const y=()=>me.y,out=[];
for(const[n,ex]of(window.VS||[["front",{a:0,d:1.05,h:1.66}],["34",{a:.7,d:1.1,h:1.68}],["side",{a:1.57,d:1.1,h:1.66}],["back",{a:3.14,d:1.2,h:1.7}],["body",{a:.45,d:2.9,h:1.35,l:1.0}],["chase",{a:2.8,d:3.2,h:1.9,l:1.3}]])){
 TR.cam=()=>{const h=me.heading+ex.a;return{e:[me.x+Math.cos(h)*ex.d,y()+ex.h,me.z+Math.sin(h)*ex.d],a:[me.x,y()+(ex.l??1.62),me.z],fov:ex.f||38}};for(let i=0;i<8;i++){TR.frame(1/30);await PF.wait(40)}await TR.pic(n,2);out.push(n);window.RES=out}
TR.cam=null;const F=GC.faces92.FC;return JSON.stringify([out,F.list.length,!!F.hero?.ok,F.hero?.hex?.toString(16),F.hero&&[...F.hero.on.keys()].map(m=>m.name)])
