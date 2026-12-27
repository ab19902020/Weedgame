const fs=require('fs'),zlib=require('zlib'),path=require('path');const S='/tmp/claude-0/s/402911906921/scratchpad/',root=S+'www_t/world';
const read=f=>{const b=zlib.inflateSync(fs.readFileSync(path.join(root,f)));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
let code=fs.readFileSync(S+'www_t/worker.js','utf8');code=code.replace('self.onmessage=',()=>`self.dump=(files,osm)=>{const N={},isl={};for(const f of files){const {header:t}=Wn(read('tiles/'+f));const [a,b]=f.slice(0,-4).split('_').map(Number),I=isle57(a,b);for(const n of t.bn||[]){const c=clean57(ro(n));if(c){N[c]=(N[c]||0)+1;isl[I]=(isl[I]||0)+1}}}
const O={};for(const k in osm){const c=clean57(ro(k));(O[c]??=[]).push(...osm[k])}
const out={};for(const c in N){const b=Co(c,true);out[c]={n:N[c],pub:!!b?.pub,none:!b,id:b?.id,k:b?kind77(b,1):0,k2:b?kind77(b,2):0,font:!!b?.font,osm:O[c]}}return {out,isl}};self.onmessage=`);
const w={};new Function('self','read',code)(w,read);const r=w.dump(fs.readdirSync(root+'/tiles').filter(f=>f.endsWith('.bin')),JSON.parse(fs.readFileSync(S+'room77/osm.json')));
fs.writeFileSync(S+'room77/names.json',JSON.stringify(r.out));const v=Object.values(r.out);console.log(v.length,r.isl,'with osm',v.filter(q=>q.osm).length,'no board',v.filter(q=>q.none).length,'untraded',v.filter(q=>!q.none&&q.k!==q.k2).length,'untraded with osm',v.filter(q=>!q.none&&q.k!==q.k2&&q.osm).length);
