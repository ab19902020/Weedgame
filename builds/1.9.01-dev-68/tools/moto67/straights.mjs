import {centreline,curvature} from './src/motoTracks.js';import {T67} from './tracks67.mjs';
for(const T of Object.values(T67)){const {rows,L}=centreline(T,1),n=rows.length;let mk=0;for(let i=0;i<n;i++)mk=Math.max(mk,Math.abs(curvature(rows,i,4)));
 const out=[];let a=-1;for(let i=0;i<=n;i++){const ok=i<n&&Math.abs(curvature(rows,i,4))<1/21;if(ok&&a<0)a=i;if(!ok&&a>=0){if(i-a>14)out.push(a+'-'+i+' ('+(i-a)+')');a=-1}}
 let md=1e9,at='';for(let i=0;i<n;i+=2)for(let j=i+20;j<n-20+Math.min(i,20);j+=2){const d=Math.hypot(rows[i].x-rows[j].x,rows[i].z-rows[j].z);if(d<md){md=d;at=i+'/'+j}}
 const xs=rows.map(r=>r.x),zs=rows.map(r=>r.z);
 console.log(T.id,'L',L.toFixed(0),'min radius',(1/mk).toFixed(1),'closest lanes',md.toFixed(1),at,'x',Math.min(...xs).toFixed(0),Math.max(...xs).toFixed(0),'z',Math.min(...zs).toFixed(0),Math.max(...zs).toFixed(0));console.log('  ',out.join('  '))}
