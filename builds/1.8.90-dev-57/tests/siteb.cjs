// every enterable place: its stored floor height against the ground outside its door
const fs=require('fs');const [WWW,OUT]=process.argv.slice(2);let s=fs.readFileSync(WWW+'/worker.js','utf8');
const a='t.base62[et]=tt-x;let yt=';if(s.split(a).length!==2)throw Error('anchor');s=s.replace(a,()=>'t.base62[et]=tt-x;if(globalThis.S57&&!n&&$e&&$e.get(et)){const q=$e.get(et);S57.push({q,et,raw:ft[0]+x,base:tt,g:(X,Z)=>o(X-s,Z-a),ring:ot[et][0].map(v=>[v[0]+s,v[1]+a])})}let yt=');
fs.writeFileSync('/tmp/claude-0/wsite.js',s);process.env.WORKER='/tmp/claude-0/wsite.js';
(async()=>{const I=JSON.parse(fs.readFileSync(WWW+'/world/interiors.json'));const {tile}=require('./w.cjs')(WWW,'./net56.v8');const K=[...new Set(I.sites.filter(q=>q.bkey).map(q=>q.bkey))].sort();const out=[];
for(const k of K){globalThis.S57=[];try{await tile(k)}catch(e){console.log('fail',k,e.message);continue}
 for(const b of S57){const q=b.q,d=q.wallEntry||q.door,g=b.g;let best=null;for(const r of[.5,.9,1.4]){const c=b.ring.reduce((u,v)=>[u[0]+v[0]/b.ring.length,u[1]+v[1]/b.ring.length],[0,0]),dx=d.x-c[0],dz=d.z-c[1],l=Math.hypot(dx,dz)||1;const y=g(d.x+dx/l*r,d.z+dz/l*r);if(y>-1e3&&(best==null||r===.9))best=y}
  const H=b.ring.map(v=>g(v[0],v[1])).filter(v=>v>-1e3).sort((u,v)=>u-v);out.push({id:q.id,kind:q.kind,name:q.name,k,bi:q.bi,base:q.base,drawn:+b.base.toFixed(2),raw:+b.raw.toFixed(2),door:best==null?null:+best.toFixed(2),lo:H.length?+H[0].toFixed(2):null,hi:H.length?+H.at(-1).toFixed(2):null})}}
fs.writeFileSync(OUT,JSON.stringify(out));const B=out.filter(o=>o.door!=null&&Math.abs(o.base-o.door)>.25);console.log(out.length,'sites; off by over 0.25 m',B.length);for(const o of B.sort((a,b)=>Math.abs(b.base-b.door)-Math.abs(a.base-a.door)).slice(0,24))console.log(JSON.stringify(o))})();
