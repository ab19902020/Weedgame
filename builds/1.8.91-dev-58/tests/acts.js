Q.acts=async()=>{const o=[],m=GC.brothers.me,W=ms=>new Promise(r=>setTimeout(r,ms));GC.save.now=()=>true;
 const cj=GC.carjack||Object.values(GC).find(v=>v&&typeof v==="object"&&typeof v.start==="function"&&/occupied:true,jacked:true/.test(v.start.toString()));
 o.push("carjack object "+!!cj);
 const cars=GC.traffic.list.filter(v=>v.kind==="traffic"&&!v.free&&!v.parked&&v.def&&v.def.wheels!==2&&!v.def.bus).sort((a,b)=>Math.hypot(a.x-m.x,a.z-m.z)-Math.hypot(b.x-m.x,b.z-m.z)),v=cars[0];
 if(v&&cj){o.push("target "+v.id+" "+v.model+" at "+Math.hypot(v.x-m.x,v.z-m.z).toFixed(0)+" m");m.x=v.x-Math.sin(v.heading)*-1.8;m.z=v.z+Math.cos(v.heading)*-1.8;m.y=v.y;const n0=GC.peds.list.length;cj.start(v);const t0=GC.time;while(GC.time-t0<14&&!m.vehicle)await W(150);o.push("in car: "+m.vehicle+" after "+(GC.time-t0).toFixed(1)+"s game, people "+n0+"->"+GC.peds.list.length+", car state "+JSON.stringify({occ:v.occupied,jk:v.jacked,pl:v.player}))}
 const w=GC.wanted;o.push("wanted level "+(w.level??w.stars??JSON.stringify(Object.keys(w).slice(0,30))));return o.join("\n")};
