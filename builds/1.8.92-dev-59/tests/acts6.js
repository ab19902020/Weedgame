Q.acts6=async()=>{const o=[],m=GC.brothers.me,W=ms=>new Promise(r=>setTimeout(r,ms)),P=GC.peds,w=GC.wanted;GC.save.now=()=>true;w.clear?.();
 w.crime(m.x,m.z,3,"shots fired",120,4,"gun");o.push("reports "+w.reports.length+" level "+w.level);let t0=GC.time,l0=-1,lv=[],near=1e9,out=0,minhp=100;
 while(GC.time-t0<55&&performance.now()<Q._end){await W(200);if(w.level!==l0){l0=w.level;lv.push((GC.time-t0).toFixed(1)+":"+l0)}for(const p of P.list)if(p.officer){const d=Math.hypot(p.x-m.x,p.z-m.z);near=Math.min(near,d);out++}for(const u of w.cars||w.unitsList||[]){}minhp=Math.min(minhp,m.hp)}
 o.push("wanted "+lv.join(" ")+" nearest officer "+near.toFixed(1)+" m, min hp "+minhp+", held "+!!w.holding?.());w.clear?.();return o.join("\n")};
