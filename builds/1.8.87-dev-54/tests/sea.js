// find sea of a given depth near the shore, put the player there swimming
Q.sea=async(depth=7,lake=false)=>{const I=GC.island,sy=I.seaY,T=GC.tiles;let best=null;const P=I.perimeter||[];const me=GC.brothers.me;
 if(!Q.coast){const o=[];for(const e of (I.edges||[]).slice(0,40000)){const a=Array.isArray(e)?e:Object.values(e);o.push(a);if(o.length>3)break}Q.coastRaw=JSON.stringify(o).slice(0,300)}
 return Q.coastRaw+' '+(P.length)+' '+JSON.stringify(P.slice?.(0,4)).slice(0,200)};
Q.swimAt=async(x,z)=>{const m=GC.brothers.me;m.x=x;m.z=z;m.y=GC.tiles.waterLevel(x,z)??12;m.inside=null;GC.brothers.vel.x=GC.brothers.vel.z=0;await Q.frames(3);return[m.swimming,m.y,GC.tiles.terrain(x,z),GC.tiles.waterLevel(x,z)]};
if(!Q._u&&GC.underwater){Q._u=1;const u=GC.underwater.update.bind(GC.underwater);GC.underwater.update=t=>{Q.ap(GC.camera);return u(t)}}
// look at the biggest coral cluster near a point, at an animal, or at a fish shoal
Q.reef=(h=1.6,d=4)=>{const R=GC.underwater.reef54,P=[];for(const k of R.kinds)for(let i=0;i<k.M.count;i++){const a=k.M.instanceMatrix.array;P.push([a[i*16+12],a[i*16+13],a[i*16+14]])}let b=null,n=-1;for(const p of P){const c=P.filter(q=>Math.hypot(q[0]-p[0],q[2]-p[2])<3.5).length;if(c>n)n=c,b=p}if(!b)return'none';Q.cam([b[0]+d,b[1]+h,b[2]+d*.6],[b[0],b[1]+.4,b[2]],60);return JSON.stringify([n,P.length,b.map(v=>+v.toFixed(1))])};
Q.beast=(kind,d=4)=>{const m=GC.underwater.reef54.big.find(b=>b.kind===kind&&b.m.visible)?.m;if(!m)return'none';const p=m.position;Q.cam([p.x+d,p.y+.4*d*.3,p.z+d*.5],[p.x,p.y,p.z],55);return JSON.stringify(p)};
