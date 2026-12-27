// where the same number turns up twice: how far apart are the two places?
const g=GC,P=new Map,seen=new Set,out=[];let n=0;const T0=performance.now();
for(const[x,z]of[[-11900,-6230],[-13100,-3780],[-11500,-6480],[-12500,-5180],[-893,-11228],[-1300,-15916],[-11324,-9520]])for(const[a,b]of[[-256,-256],[256,-256],[-256,256],[256,256]]){if(performance.now()-T0>4.5e5)break;await TR.go(x+a,z+b,100);for(let q=0;q<25;q++){MY(1/30,false);await PF.wait(60)}
 for(const[k,t]of g.tiles.tiles)if(!seen.has(k)&&t.lod===0&&t.data){seen.add(k);let L;try{L=g.art58.items(t)}catch(e){continue}for(const s of L){n++;const id=s.k+':'+s.s,o=P.get(id);if(o)out.push([s.k,+Math.hypot(o.x-s.x,o.z-s.z,o.y0-s.y0).toFixed(3),Math.round(s.x),Math.round(s.z),o.k0===k?'same tile':'other tile']);else P.set(id,{x:s.x,z:s.z,y0:s.y0,k0:k})}}}
return {n,tiles:seen.size,dup:out.length,far:out.filter(o=>o[1]>.05).length,ex:out.slice(0,8)}
