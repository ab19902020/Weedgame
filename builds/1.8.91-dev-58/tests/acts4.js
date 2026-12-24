Q.acts4=async()=>{const o=[],m=GC.brothers.me,W=ms=>new Promise(r=>setTimeout(r,ms)),P=GC.peds,C=GC.combat;GC.save.now=()=>true;GC.wanted.clear?.();
 for(const p of P.list){p.reactT=0}
 await W(1500);const L=()=>P.list.filter(p=>!p.dead&&!p.officer&&Math.hypot(p.x-m.x,p.z-m.z)<50);
 const c=P.list.filter(p=>!p.dead&&!p.officer).map(p=>[p,P.list.filter(q=>Math.hypot(p.x-q.x,p.z-q.z)<30).length]).sort((a,b)=>b[1]-a[1])[0][0];m.x=c.x+6;m.z=c.z;m.y=GC.tiles.ground(m.x,m.z)??m.y;await W(800);
 const a=L(),pos=new Map(a.map(p=>[p,[p.x,p.z,p.mode]]));C.select("pistol");const key=m.weapon;o.push("weapon "+key);const w=C.weapon(0)||C.weapon(m);const s=C.s[0];const v=c;const d=Math.hypot(v.x-m.x,v.z-m.z);
 s.aimDir.set((v.x-m.x)/d,-.03,(v.z-m.z)/d);try{C.shoot(0,w)}catch(e){o.push("shoot err "+e.message)}P.disturb(m.x,m.z,75,"gun");
 let t0=GC.time;const lv=[];let l0=-1;let pol=new Set;while(GC.time-t0<6){await W(120);if(GC.wanted.level!==l0){l0=GC.wanted.level;lv.push((GC.time-t0).toFixed(1)+":"+l0)}}
 const still=a.filter(p=>P.list.includes(p)&&Math.hypot(p.x-pos.get(p)[0],p.z-pos.get(p)[1])<6);
 o.push("people within 50 m "+a.length+", ran >6 m "+a.filter(p=>P.list.includes(p)&&Math.hypot(p.x-pos.get(p)[0],p.z-pos.get(p)[1])>=6).length+", stayed "+JSON.stringify(still.map(p=>[p.id,p.mode,pos.get(p)[2],p.reactPose,+(p.reactT||0).toFixed(1),p.fallT>0,p.dead,p.stage58?.kind||p.life58?.k||p.act58?.n||null])));
 o.push("target: "+JSON.stringify({dead:v.dead,hp:v.hp,fall:v.fallT,mode:v.mode}));
 while(GC.time-t0<25){await W(200);if(GC.wanted.level!==l0){l0=GC.wanted.level;lv.push((GC.time-t0).toFixed(1)+":"+l0)}}
 o.push("wanted over time "+lv.join(" ")+" officers "+P.list.filter(p=>p.officer).length+" hp "+m.hp);GC.wanted.clear?.();C.select(null);return o.join("\n")};
