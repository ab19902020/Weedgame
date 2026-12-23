// everything drawn or solid standing in a carriageway, from the tiles as the shipped worker builds them. args: WWW NET part/n out
const [,,WWW,NET,PART,OUT,ONLY]=process.argv;const fs=require('fs');
(async()=>{const {N,tile}=require('./w.cjs')(WWW,NET);const m=N.msg,P=m.pts,[pi,pn]=PART.split('/').map(Number);
const G=new Map(),SC=4;const drive=new Set(m.driveCls);
for(let e=0;e<N.nEdges;e++){if(!(m.flags[e]&16)||(m.flags[e]&8)||m.dead?.[e])continue;const s=m.pstart[e],n=m.pcount[e],hw=m.width[e]/2;
 for(let k=0;k+1<n;k++){const a=(s+k)*3,b=a+3,dx=P[b]-P[a],dz=P[b+2]-P[a+2],l=Math.hypot(dx,dz),q=Math.max(1,Math.ceil(l/1.5));
  for(let i=0;i<q;i++){const A=[P[a]+dx*i/q,P[a+2]+dz*i/q,P[a+1]+(P[b+1]-P[a+1])*i/q,P[a]+dx*(i+1)/q,P[a+2]+dz*(i+1)/q,P[a+1]+(P[b+1]-P[a+1])*(i+1)/q,hw,e];
   const mx=(A[0]+A[3])/2,mz=(A[1]+A[4])/2,r=hw+1;for(let cx=Math.floor((mx-r)/SC);cx<=Math.floor((mx+r)/SC);cx++)for(let cz=Math.floor((mz-r)/SC);cz<=Math.floor((mz+r)/SC);cz++){const K=cx*200000+cz;let L=G.get(K);if(!L)G.set(K,L=[]);L.push(A)}}}}
// deepest intrusion of a point into a carriageway whose surface it stands lo..hi above
const at=(x,y0,y1,z)=>{const L=G.get(Math.floor(x/SC)*200000+Math.floor(z/SC));if(!L)return null;let best=null;for(const A of L){const vx=A[3]-A[0],vz=A[4]-A[1],t=((x-A[0])*vx+(z-A[1])*vz)/(vx*vx+vz*vz||1);if(t<-.02||t>1.02)continue;const d=Math.hypot(x-A[0]-vx*t,z-A[1]-vz*t),ry=A[2]+(A[5]-A[2])*t;if(y1<ry+.35||y0>ry+1.9)continue;const ins=A[6]-d;if(ins>.35&&(!best||ins>best.ins))best={ins,e:A[7],ry,x,z}}return best};
const H=[];const add=(kind,key,b,y0,y1)=>H.push({kind,key,e:b.e,road:N.names[b.e],ins:+b.ins.toFixed(2),x:+b.x.toFixed(1),z:+b.z.toFixed(1),h0:+(y0-b.ry).toFixed(2),h1:+(y1-b.ry).toFixed(2),bridge:m.flags[b.e]&4?1:0});
let tiles=0;const keys=ONLY?ONLY.split(','):N.tiles.filter((_,i)=>i%pn===pi);
for(const key of keys){const o=await tile(key);if(!o||o.error){H.push({kind:'error',key,e:-1,msg:String(o?.error).slice(0,100)});continue}tiles++;const ox=o.ox,oz=o.oz;
 const S=o.struct,p=S.position,ex=S.extra,off=(p.length&&Math.min(...p.subarray(0,300))<-1e9)?0:0;const seen=new Map();
 for(let v=0;v+2<p.length/3;v+=3){const id='drawn'+ex[v];let hit=null,a=v*3;const Y=[p[a+1],p[a+4],p[a+7]];const L=Math.max(Math.hypot(p[a]-p[a+3],p[a+2]-p[a+5]),Math.hypot(p[a]-p[a+6],p[a+2]-p[a+8]),Math.hypot(p[a+3]-p[a+6],p[a+5]-p[a+8]));const n=Math.min(40,Math.max(1,Math.ceil(L/.6)));
  for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const u=i/n,w=j/n,t=1-u-w,x=p[a]*t+p[a+3]*u+p[a+6]*w+ox,y=p[a+1]*t+p[a+4]*u+p[a+7]*w,z=p[a+2]*t+p[a+5]*u+p[a+8]*w+oz;const b=at(x,y,y,z);if(b&&(!hit||b.ins>hit.ins)){hit=b;hit.y=y}}
  if(hit){const k=id+'|'+hit.e+'|'+Math.round(hit.x/6)+'|'+Math.round(hit.z/6),q=seen.get(k);if(!q||hit.ins>q[0].ins)seen.set(k,[hit,id])}}
 for(const [b,id] of seen.values())add(id,key,b,b.y,b.y);
 const B=o.buildings,C=B.colPts;for(let k=0;k<B.col.length;k+=4){const st=B.col[k]*2,n=B.col[k+1],top=B.col[k+2],base=B.col[k+3];if(top-base<.2)continue;let hit=null;for(let q=0;q<(n===2?1:n);q++){const a=st+q*2,b2=st+((q+1)%n)*2,l=Math.hypot(C[b2]-C[a],C[b2+1]-C[a+1]),c=Math.max(1,Math.ceil(l/.5));for(let i=0;i<=c;i++){const b=at(C[a]+(C[b2]-C[a])*i/c,base,top,C[a+1]+(C[b2+1]-C[a+1])*i/c);if(b&&(!hit||b.ins>hit.ins))hit=b}}if(hit)add(n===2?'wall':'building',key,hit,base,top)}
 const K=o.brk||[];for(let i=0;i<K.length;i+=14){const kd=K[i];if((kd>=7&&kd<=9)||kd===4){let hit=null;const l=Math.hypot(K[i+5]-K[i+3],K[i+6]-K[i+4]),c=Math.max(1,Math.ceil(l/.5));for(let q=0;q<=c;q++){const x=K[i+3]+(K[i+5]-K[i+3])*q/c+ox,z=K[i+4]+(K[i+6]-K[i+4])*q/c+oz,y=ground(o,x,z);const b=at(x,y,y+1,z);if(b&&(!hit||b.ins>hit.ins))hit=b}if(hit)add('brk'+kd,key,hit,0,0)}else{const x=K[i+3]+ox,z=K[i+4]+oz,y=ground(o,x,z),b=at(x,y,y+1,z);if(b)add('brk'+kd,key,b,0,0)}}
 for(const [nm,st] of [['lamps',4],['trees',4]]){const T=o[nm];for(let i=0;i<T.length;i+=st){const b=at(T[i]+ox,T[i+1]-.2,T[i+1]+1.5,T[i+2]+oz);if(b)add(nm,key,b,T[i+1],T[i+1]+1)}}
}
function ground(o,x,z){const gx=Math.max(0,Math.min(63.99,(x-o.ox)/4)),gz=Math.max(0,Math.min(63.99,(z-o.oz)/4)),i=gx|0,j=gz|0,u=gx-i,v=gz-j,h=o.heights;return h[j*65+i]*(1-u)*(1-v)+h[j*65+i+1]*u*(1-v)+h[j*65+65+i]*(1-u)*v+h[j*65+66+i]*u*v}
fs.writeFileSync(OUT,JSON.stringify({tiles,H}));})();
