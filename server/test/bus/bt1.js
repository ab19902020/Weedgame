// step the bus with bots; helpers
const b=GC.fight28,n=b.net63,N=GC.net63;const st=()=>({r:b.round,ph:n.ph,left:b.left,pts:b.pts,hp:Math.round(b.p.hp),kills:b.stat.kills,live:b.live.map(q=>[q.i63,q.n63,q.st,Math.round(q.hp),Math.round(q.pd)].join(":")).join(" "),H:[...n.H].map(([k,h])=>[k,h.p,h.k,h.st,h.sp,h.lv].join("/")).join(" ")});window.BST=st;
const out=[];const t0=performance.now();out.push(JSON.stringify(st()));
// my shot at a friend's zombie: aim at the nearest puppet within sight
const mine=b.live.filter(q=>q.n63!==N.world.you),own=b.live.filter(q=>q.n63===N.world.you);
out.push("puppets "+mine.length+" own "+own.length);
return out.join("\n")
