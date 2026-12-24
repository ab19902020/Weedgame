const S=Q.sheet(3,640,360),sn=n=>SNAP(S,n),p=LB.p,b=LB.b.f,R=[];LB.clearLive?.();for(const q of[...LB.live]){q.x+=400}
const o=b.out(6,-3.6);p.x=o[0];p.z=o[1];p.y=LB.S.gy(o[0],o[1],b.y+.3);const l=b.out(3,-1.2);p.yaw=Math.atan2(-(l[0]-p.x),-(l[1]-p.z));p.pitch=-.5;STEP(3);await sn("gap by the bus");
const hits=[];for(const[u,v]of[[2,-1.6],[4,-2],[6,-2.4],[9,-1.6]]){const a=b.out(u,v),r=new (Object.getPrototypeOf(GC.camera.position).constructor)(a[0],b.y+3,a[1]);R.push([u,v,"ground "+GC.tiles.ground(a[0],a[1],b.y+1)?.toFixed(2),"gy "+LB.S.gy(a[0],a[1],b.y+.5)?.toFixed(2),"bus floor y "+b.y.toFixed(2)].join(" "))}
window.RR=R;return S.url()
