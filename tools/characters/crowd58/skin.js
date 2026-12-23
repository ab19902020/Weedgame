// shared by the viewers: clips + CPU skinning in the crowd58 format
export async function clips(){const j=await(await fetch('/crowd58.json')).json(),b=new Int16Array(await(await fetch('/crowd58.bin')).arrayBuffer());j.map=Object.fromEntries(j.clips.map(c=>[c[0],c]));j.d=b;return j}
export function pose(J,name,t,JT=J.joints){const c=J.map[name];let f=t*(c[5]||30);f=c[4]?f%c[2]:Math.min(f,c[2]-1);const i=Math.floor(f),k=c[4]?(i+1)%c[2]:Math.min(i+1,c[2]-1),w=f-i,A=(c[1]+i)*J.row,B=(c[1]+k)*J.row,d=J.d,Q=[],P=[];
 for(let b=0;b<21;b++){const q=[0,0,0,0];let s=0;for(let a=0;a<4;a++)s+=d[A+b*4+a]*d[B+b*4+a];s=s<0?-1:1;let l=0;for(let a=0;a<4;a++){q[a]=d[A+b*4+a]*(1-w)+s*d[B+b*4+a]*w;l+=q[a]*q[a]}l=1/Math.sqrt(l);Q.push(q.map(x=>x*l))}
 const r=[0,1,2].map(a=>(d[A+84+a]*(1-w)+d[B+84+a]*w)/8000),dy=JT[13][1]-J.joints[13][1];
 for(let b=0;b<21;b++){if(!b){P.push([r[0],r[1]+dy+(JT[0][1]-JT[13][1])-(J.joints[0][1]-J.joints[13][1]),r[2]]);continue}const p=J.parents[b],o=[0,1,2].map(a=>JT[b][a]-JT[p][a]),v=rot(Q[p],o);P.push([0,1,2].map(a=>P[p][a]+v[a]))}
 return{Q,P}}
export function rot(q,v){const[x,y,z,w]=q,tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx]}
export function skin(m,p,JT){const n=m.P.length/3,o=new Float32Array(n*3);for(let i=0;i<n;i++){let x=0,y=0,z=0;for(let k=0;k<3;k++){const w=m.W[i*3+k];if(w<=0)continue;const b=m.B[i*3+k],v=rot(p.Q[b],[m.P[i*3]-JT[b][0],m.P[i*3+1]-JT[b][1],m.P[i*3+2]-JT[b][2]]);x+=w*(v[0]+p.P[b][0]);y+=w*(v[1]+p.P[b][1]);z+=w*(v[2]+p.P[b][2])}o[i*3]=x;o[i*3+1]=y;o[i*3+2]=z}return o}
