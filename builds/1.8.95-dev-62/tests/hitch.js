// hitch: ride through fresh streets, frames alternate __fa/__fb so the profile can be cut into frames
window.__fa=()=>MY(1/60,true);window.__fb=()=>MY(1/60,true);const m=GC.brothers.me,A=[];
for(let i=0;i<FR;i++){m.x+=DX;m.z+=DZ;m.y=GC.tiles.ground(m.x,m.z)??m.y;const T=performance.now();i&1?__fa():__fb();A.push(performance.now()-T);if(i%6===0)await new Promise(r=>setTimeout(r,2))}
const s=[...A].sort((a,b)=>a-b),q=f=>+s[Math.floor(s.length*f)].toFixed(1);return JSON.stringify({med:q(.5),p95:q(.95),p99:q(.99),max:q(.9999),over16:A.filter(x=>x>16.7).length,over33:A.filter(x=>x>33).length})
