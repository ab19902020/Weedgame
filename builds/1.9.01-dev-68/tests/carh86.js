const T=GC.traffic,me=GC.brothers.me,o=[];
for(const c of (T.cars||T.list||[])){const d=Math.hypot(c.x-me.x,c.z-me.z);if(d>120)continue;const g=GC.tiles.vehicleGround?.(c.x,c.z,c.y+1),h=GC.tiles.groundAt?.(c.x,c.z);o.push([c.def?.id||c.model||c.kind,+d.toFixed(0),+c.y?.toFixed(2),g==null?null:+g.toFixed(2),h==null?null:+(+h).toFixed(2),+(c.g58?.m||0).toFixed(2),!!c.near,+c.v.toFixed(1)])}
return JSON.stringify(o.sort((a,b)=>a[1]-b[1]).slice(0,22))
