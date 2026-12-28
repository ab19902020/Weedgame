// helpers for the climb: steps without drawing, pictures, and a hand on the player
const f=GC.fight28;if(!f)return 'no game';if(!window.Z8){const S=f.S,dr=S.draw.bind(S),F8=f.frame.bind(f);window.Z8={F8,S,dr};f.frame=()=>{};S.draw=()=>{};
Z8.o={mx:0,mz:0,lx:0,ly:0,tap:{}};const rd=f.in.read.bind(f.in);f.in.read=dt=>{const o=rd(dt);const q=Z8.o;for(const k in q)if(k!=='tap')o[k]=q[k];Object.assign(o.tap,q.tap);q.tap={};return o};
Z8.step=n=>{for(let i=0;i<n&&!f.closed;i++)F8(1/30)};
Z8.wait=async n=>{for(let i=0;i<n;i++){F8(1/30);if(i%6===5)await new Promise(r=>setTimeout(r))}};
Z8.pic=async(name,warm=2)=>{for(let i=0;i<=warm;i++){S.draw=dr;F8(1/60);S.draw=()=>{};if(GC.backend==='WebGPU')await DEV.queue.onSubmittedWorkDone();if(i<warm)await new Promise(r=>setTimeout(r,250))}if(GC.backend==='WebGPU')TR.F.push([name,await GRAB()]);else{S.draw=dr;F8(1/60);S.draw=()=>{};const c=GC.renderer.domElement,k=document.createElement('canvas');k.width=c.width;k.height=c.height;k.getContext('2d').drawImage(c,0,0);TR.F.push([name,k.toDataURL('image/jpeg',.9)])}};
Z8.pose=(x,y,z,yaw,pitch=0)=>{const p=f.p;p.x=x;p.y=p.fy=p.ys=y;p.z=z;p.yaw=yaw;p.pitch=pitch;p.vx=p.vz=0};
Z8.land=(l,u,v,tu,tv,pitch=0)=>{const a=f.at(l,u,v),b=f.at(l,tu,tv);Z8.pose(a[0],a[1],a[2],Math.atan2(-(b[0]-a[0]),-(b[2]-a[2])),pitch)}}
return 'ok'
