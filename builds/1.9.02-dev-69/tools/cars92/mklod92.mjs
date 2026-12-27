// Light copies of every modelled car (index lists over its own corners) and the list of its panes of glass.
import {MeshoptSimplifier as S} from 'meshoptimizer/simplifier';import fs from 'fs';import {execFileSync} from 'child_process';
await S.ready;const D=process.argv[2],OUT=process.argv[3],T1=+process.argv[4]||4200,T2=+process.argv[5]||1300,sets=['carpack','realcars','sportcars','supercars','trucks','extras','fireengine','meshycars','services'];
const parts=[],J={};let off=0;const put=(ix,nv)=>{const a=nv>65535?new Uint32Array(ix):new Uint16Array(ix);while(off%4){parts.push(Buffer.alloc(1));off++}parts.push(Buffer.from(a.buffer));const r=[off,a.length,nv>65535?4:2];off+=a.byteLength;return r};
for(const s of sets){const j=JSON.parse(fs.readFileSync(`${D}/${s}.json`)),b=fs.readFileSync(`${D}/${s}.bin`),B=b.buffer.slice(b.byteOffset,b.byteOffset+b.length),h=j.layout,n=j.vertices;
 const P=new Float32Array(B,h.position.offset,n*3),N=new Int8Array(B,h.normal.offset,n*4),U=new Uint16Array(B,h.uv.offset,n*2),K=new Uint8Array(B,h.part.offset,n),I=h.index.type==='u32'?new Uint32Array(B,h.index.offset,j.indices):new Uint16Array(B,h.index.offset,j.indices);
 for(const c of j.cars){const v=c.vStart,q=c.vCount,pos=P.slice(v*3,(v+q)*3),at=new Float32Array(q*5),ix=new Uint32Array(I.slice(c.iStart,c.iStart+c.iCount));
  for(let i=0;i<q;i++){for(let a=0;a<3;a++)at[i*5+a]=N[(v+i)*4+a]/127;at[i*5+3]=U[(v+i)*2]/65535;at[i*5+4]=U[(v+i)*2+1]/65535}
  const lod=(src,t)=>{let r=S.simplifyWithAttributes(src,pos,3,at,5,[.25,.25,.25,.8,.8],null,t*3,.2,['Prune','Permissive']);let o=r[0],e=r[1];if(o.length>t*3*1.25){const z=S.simplifySloppy(o,pos,3,null,t*3,.2);o=z[0];e=-z[1]}return[o,e]};
  const L1=lod(ix,T1),L2=lod(L1[0],T2);
  // glass: part 1, or, on the cars painted by a picture, where that picture says so
  let G=[];if(c.glassMap){const w=execFileSync('python3',['-I','-c',`import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB').resize((1024,1024));sys.stdout.buffer.write(im.getchannel('R').tobytes())`,`${D}/${c.mrtex}`],{maxBuffer:4e6});const f=(u,w2)=>w[Math.min(1023,Math.max(0,Math.floor(w2*1024)))*1024+Math.min(1023,Math.max(0,Math.floor(u*1024)))];
   for(let i=0;i<ix.length;i+=3){let u=0,w2=0,m=0;for(let k=0;k<3;k++){const a=ix[i+k];u+=at[a*5+3]/3;w2+=at[a*5+4]/3;m=Math.max(m,f(at[a*5+3],at[a*5+4]))}m=Math.max(m,f(u,w2));if(m>90)G.push(ix[i],ix[i+1],ix[i+2])}}
  else if(c.name==='renegade'){// its panes are the dark parts of its picture, over the waist line
   const w=execFileSync('python3',['-I','-c',`import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB').resize((2048,2048));p=im.split();from PIL import ImageChops as C
sys.stdout.buffer.write(C.lighter(C.lighter(p[0],p[1]),p[2]).tobytes())`,D+'/supercars.jpg'],{maxBuffer:9e6}),f=(u,w2)=>w[Math.min(2047,Math.max(0,Math.floor(w2*2048)))*2048+Math.min(2047,Math.max(0,Math.floor(u*2048)))];
   for(let i=0;i<ix.length;i+=3){let d=0,ok=true,u=0,w2=0;for(let k=0;k<3;k++){const a=ix[i+k];if(pos[a*3+1]<.96||pos[a*3+1]>1.84||pos[a*3]>1.2)ok=false;u+=at[a*5+3]/3;w2+=at[a*5+4]/3}if(!ok)continue;for(let k=0;k<3;k++){const a=ix[i+k];for(const m of[.15,.6]){if(f(at[a*5+3]*(1-m)+u*m,at[a*5+4]*(1-m)+w2*m)<82)d++}}if(f(u,w2)<82)d++;if(d)G.push(ix[i],ix[i+1],ix[i+2])}}
  else for(let i=0;i<ix.length;i+=3)if(K[v+ix[i]]===1)G.push(ix[i],ix[i+1],ix[i+2]);
  let g0=G.length/3;if(G.length>2400*3)G=[...S.simplifyWithAttributes(new Uint32Array(G),pos,3,at,5,[.3,.3,.3,.3,.3],null,1800*3,.03,['Prune'])[0]];
  J[c.name]={a:put(L1[0],q),b:put(L2[0],q),g:put(G,q)};
  if(c.name==='minivan'){// the panel van made from it: no roof bars
   const top=new Map,bx=x=>Math.round(x*10);for(let i=0;i<ix.length;i++){const a=ix[i]*3,z=Math.abs(pos[a+2]);if(pos[a+1]>1.5&&z>.3&&z<.5)top.set(bx(pos[a]),Math.max(top.get(bx(pos[a]))||0,pos[a+1]))}
   const roof=x=>{let m=0,b=bx(x);for(let k=-6;k<=6;k++)m=m||0,top.has(b+k)&&(m=Math.max(m,top.get(b+k)-Math.abs(k)*.004));return m||9};
   const A=[];let cut=0;for(let i=0;i<ix.length;i+=3){const q=[ix[i],ix[i+1],ix[i+2]],z=q.map(k=>Math.abs(pos[k*3+2])),y=Math.max(...q.map(k=>pos[k*3+1]));if(Math.min(...z)>.5&&Math.max(...z)<.7&&y>roof(pos[q[0]*3])-.03&&Math.max(...z)-Math.min(...z)<.07)cut++;else A.push(...q)}
   const F=lod(new Uint32Array(A),14000),a=lod(F[0],T1),b=lod(a[0],T2);J.van={f:put(F[0],q),a:put(a[0],q),b:put(b[0],q),g:J[c.name].g};console.log('van: roof bar faces',cut,F[0].length/3,F[1],a[0].length/3,b[0].length/3)}const pc={};for(let i=0;i<ix.length;i+=3)pc[K[v+ix[i]]]=(pc[K[v+ix[i]]]||0)+1;
  console.log(c.name.padEnd(12),ix.length/3,'→',L1[0].length/3,L1[1].toFixed(3),'→',L2[0].length/3,L2[1].toFixed(3),'glass',g0,G.length/3,JSON.stringify(pc),c.glassMap?'map':'')}}
fs.writeFileSync(OUT+'.bin',Buffer.concat(parts));fs.writeFileSync(OUT+'.json',JSON.stringify(J));console.log('bytes',off);
