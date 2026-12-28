import {sampleTrack} from '/home/user/Weedgame/src/kartTracks.js';import {K67} from './karts67.mjs';
for(const [id,T] of Object.entries(K67)){const L=sampleTrack(T,1),n=L.n,b=T.hall||T.area,mx=Math.max(...L.X.map(Math.abs)),mz=Math.max(...L.Z.map(Math.abs));let mr=1e9,ri=0;
 for(let i=0;i<n;i++){const a=(i-3+n)%n,c=(i+3)%n,u=Math.hypot(L.X[i]-L.X[a],L.Z[i]-L.Z[a]),v=Math.hypot(L.X[c]-L.X[i],L.Z[c]-L.Z[i]),w=Math.hypot(L.X[c]-L.X[a],L.Z[c]-L.Z[a]),A=Math.abs((L.X[i]-L.X[a])*(L.Z[c]-L.Z[a])-(L.Z[i]-L.Z[a])*(L.X[c]-L.X[a]));const r=u*v*w/(2*A+1e-9);if(r<mr){mr=r;ri=i}}
 const bad=[];for(let i=0;i<n;i+=2)for(let j=i+14;j<n-14+Math.min(14,i);j+=2){const d=Math.hypot(L.X[i]-L.X[j],L.Z[i]-L.Z[j]),dy=Math.abs(L.Y[i]-L.Y[j]);if(d<L.HW[i]+L.HW[j]+.9&&dy<3.1)bad.push([d.toFixed(1),dy.toFixed(1),L.X[i]|0,L.Z[i]|0,L.X[j]|0,L.Z[j]|0].join(' '))}
 let gr=0;for(let i=0;i<n;i++)gr=Math.max(gr,Math.abs(L.Y[(i+4)%n]-L.Y[i])/4);
 // straight behind the start
 let st=0;for(let k=0;k<30;k++){const i=(L.start-k+n)%n;if(Math.abs(Math.atan2(Math.sin(L.H[i]-L.H[L.start]),Math.cos(L.H[i]-L.H[L.start])))>.5)break;st=k}
 console.log(id,'L',L.total.toFixed(0),'max x',mx.toFixed(1),'/',b.W/2,'z',mz.toFixed(1),'/',b.D/2,'min r',mr.toFixed(1),'at',L.X[ri]|0,L.Z[ri]|0,'grade',gr.toFixed(2),'straight behind start',st,'clashes',bad.length,bad.slice(0,8).join(' | '))}
const D=sampleTrack((await import('/home/user/Weedgame/src/kartTracks.js')).KART_TRACKS.flyover,1);console.log('flyover L',D.total.toFixed(0));
