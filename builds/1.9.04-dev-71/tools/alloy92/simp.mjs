// raw wheel pieces → light pieces: two sizes of each, whole wheel put together from its repeats when the game loads
import {MeshoptSimplifier as S} from '../npm92/node_modules/meshoptimizer/meshopt_simplifier.js';import fs from 'fs';await S.ready;
const J=JSON.parse(fs.readFileSync('raw.json')),b=fs.readFileSync('raw.bin'),B=b.buffer.slice(b.byteOffset,b.byteOffset+b.length),A=+process.argv[2]||3900,C=+process.argv[3]||900,parts=[],O={};let off=0;
const put=x=>{while(off%4){parts.push(Buffer.alloc(1));off++}const o=off;parts.push(Buffer.from(x.buffer,x.byteOffset,x.byteLength));off+=x.byteLength;return o};
for(const[k,d]of Object.entries(J)){const n=d.v[1],F=new Float32Array(B,d.v[0],n*9),I=new Uint32Array(B,d.i[0],d.i[1]),pos=new Float32Array(n*3),at=new Float32Array(n*4),lock=new Uint8Array(n);
 for(let i=0;i<n;i++){for(let a=0;a<3;a++){pos[i*3+a]=F[i*9+a];at[i*4+a]=F[i*9+3+a]}at[i*4+3]=F[i*9+6];lock[i]=0}
 // corners on the seam stay where they are in height so that the repeats meet; only few are needed
 const out={};for(const[q,t]of[['a',A],['b',C]]){const T=Math.round(t/d.n)*3;let r=S.simplifyWithAttributes(I,pos,3,at,4,q==='a'?[.16,.16,.16,.16]:[.05,.05,.05,.02],lock,T,.1,['Prune','Permissive']);let ix=r[0];if(ix.length>T*1.3){const z=S.simplifySloppy(ix,pos,3,null,T,.1);ix=z[0]}
  const use=new Map,L=[];const jx=new Uint16Array(ix.length);for(let i=0;i<ix.length;i++){let m=use.get(ix[i]);if(m===undefined){use.set(ix[i],m=L.length);L.push(ix[i])}jx[i]=m}
  const P=new Int16Array(L.length*4),N=new Int8Array(L.length*4);for(let i=0;i<L.length;i++){const v=L[i]*9;for(let a=0;a<3;a++){P[i*4+a]=Math.round(F[v+a]*32000);N[i*4+a]=Math.round(F[v+3+a]*127)}P[i*4+3]=Math.round(F[v+6]*255)*128;N[i*4+3]=Math.round(F[v+7]*127)}
  out[q]=[put(P),put(N),L.length,put(jx),jx.length];console.log(k,q,ix.length/3*d.n,'faces, error',r[1].toFixed(4),'corners',L.length*d.n)}
 O[k]={...out,n:d.n,lugs:d.lugs,lug:d.lug,lip:+d.lip.toFixed(3),dish:d.dish,face:d.face}}
fs.writeFileSync('alloy92.bin',Buffer.concat(parts));fs.writeFileSync('alloy92.json',JSON.stringify(O));console.log('bytes',off);
