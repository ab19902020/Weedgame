const v8=require('v8'),fs=require('fs');const {msg:M,names}=v8.deserialize(fs.readFileSync('net57.v8'));const S=new Map;
const [x0,x1,z0,z1]=process.argv.slice(2).map(Number);
for(let e=0;e<M.ea.length;e++){if(M.dead[e])continue;for(const[n,k]of[[M.ea[e],0],[M.eb[e],M.pcount[e]-1]]){const o=(M.pstart[e]+k)*3,x=M.pts[o],y=M.pts[o+1],z=M.pts[o+2];if(x<x0||x>x1||z<z0||z>z1)continue;const v=S.get(n)||{x,y,z,l:[]};v.l.push(names[e]+'/'+M.classes[M.cls[e]]+'/w'+M.width[e].toFixed(0)+(M.flags[e]&4?'B':''));S.set(n,v)}}
for(const[n,v]of[...S].sort((a,b)=>a[1].z-b[1].z))console.log(n,Math.round(v.x),v.y.toFixed(1),Math.round(v.z),v.l.join(' + '))
