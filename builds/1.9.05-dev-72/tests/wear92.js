// hats on the default face and on a made one, in the game's own light and movement
AR.F=TR.F=[];TR.S=1;TR.scale(1);await TR.hour(14);const me=GC.brothers.me,G=GC;await TR.go(-4700,-10050,1500);const y=()=>me.y,out=[],o=G.outfits;
const shot=async(n,ex)=>{TR.cam=()=>{const h=me.heading+ex.a;return{e:[me.x+Math.cos(h)*ex.d,y()+ex.h,me.z+Math.sin(h)*ex.d],a:[me.x,y()+(ex.l??1.62),me.z],fov:ex.f||38}};for(let i=0;i<10;i++){TR.frame(1/30);await PF.wait(40)}await TR.pic(n,2);out.push(n);window.RES=out};
const step=async n=>{for(let i=0;i<n;i++){MY(1/60,false);await PF.wait(30)}};
const face=async n=>{if(n){const b=async f=>(await fetch("heads/"+n+f)).blob();await GC.faces92.put({id:"test",name:n,body:n==="helen"?"f":"m",bin:await(await b(".bin")).arrayBuffer(),color:await b("_color.webp"),alpha:await b("_alpha.webp"),use:{hero:true,street:false},t:1})}else for(const p of await GC.faces92.all())await GC.faces92.del(p.id);await GC.faces92.reload();await step(6)};
for(const[f,h,w,ex]of window.WL){await face(f);if(w==="bomber"){o.put("bomber");await step(60);o.setPart("hat",h)}else if(w){o.applyPreset(w);o.setPart("hat",h)}else{o.put("track");o.setPart("hat",h)}await step(20);await shot((f||"own")+" "+h+" "+(w||""),ex||{a:.6,d:1.15,h:1.7})}
TR.cam=null;return JSON.stringify(["END",out])
