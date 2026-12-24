Q.acts2=async()=>{const o=[],m=GC.brothers.me,W=ms=>new Promise(r=>setTimeout(r,ms)),P=GC.peds;GC.save.now=()=>true;
 const near=()=>P.list.filter(p=>Math.hypot(p.x-m.x,p.z-m.z)<45);
 if(m.vehicle){const v=GC.traffic.byId.get(m.vehicle);m.vehicle=null;v&&(v.player=false,v.parked=true);await W(300)}
 const c=P.list.filter(p=>!p.dead).map(p=>[p,P.list.filter(q=>Math.hypot(p.x-q.x,p.z-q.z)<25).length]).sort((a,b)=>b[1]-a[1])[0][0];m.x=c.x+3;m.z=c.z+3;m.y=GC.tiles.ground(m.x,m.z)??m.y;await W(1200);
 const a=near();o.push("crowd "+a.length);const pos=new Map(a.map(p=>[p,[p.x,p.z]]));
 GC.wanted.crime("shots");GC.events.emit("gunshot",{x:m.x,y:m.y+1.4,z:m.z,by:m});P.scare?.(m.x,m.z,40);P.panic?.(m.x,m.z,40);
 let t0=GC.time;while(GC.time-t0<5)await W(150);
 o.push("moved >6 m in 5 s: "+a.filter(p=>P.list.includes(p)&&Math.hypot(p.x-pos.get(p)[0],p.z-pos.get(p)[1])>6).length+" of "+a.length);
 GC.wanted.setLevel(2);t0=GC.time;let max=0,seen=new Set;while(GC.time-t0<25){await W(200);for(const v of GC.traffic.list)if(/pol/i.test(v.model+(v.kind||"")))seen.add(v.id);max=Math.max(max,(GC.wanted.units||[]).length||0)}
 o.push("wanted "+(GC.wanted.level)+" police cars seen "+seen.size+" units "+max+" hp "+m.hp);GC.wanted.clear?.();o.push("cleared "+GC.wanted.level);return o.join("\n")};
