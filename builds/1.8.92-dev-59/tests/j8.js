// the look of the five places: street with the depot, hall, bus from outside, a fight in the street, each at a good size
const S=Q.sheet(3,640,360),sn=n=>SNAP(S,n),p=LB.p,R=[];const d=LB.d.f,b=LB.b.f;const at=(f,u,v,yw,h)=>{const o=f.out(u,v);p.x=o[0];p.z=o[1];p.y=LB.S.gy(o[0],o[1],f.y+.3)+(h||0);p.yaw=yw;p.pitch=0;p.vx=p.vz=0;p.hp=100};const look=(x,z,pt=0)=>{p.yaw=Math.atan2(-(x-p.x),-(z-p.z));p.pitch=pt};
const c=d.out(0,0),bc=b.out(0,0);LB.god8=true;
at(d,0,17,0);look(...c,.04);STEP(4);await sn("front");at(b,-9,7,0);look(...bc,.05);STEP(4);await sn("bus");
at(b,9,-7,0);look(...bc,.05);STEP(4);await sn("bus, other side");
for(const k of["driver","suit","lad","lass","bobby","flayed"])LB.spawn(k);RUN(3.2,()=>{p.hp=100});{const q=LB.live.filter(q=>q.st!=="dig").sort((a,b)=>a.pd-b.pd)[0];if(q){FACE(q);STEP(1)}}await sn("coming");
RUN(1.6,()=>{p.hp=100;const q=LB.live.filter(q=>q.st!=="dig").sort((a,b)=>a.pd-b.pd)[0];if(q)FACE(q)});await sn("closer");
at(d,4,3.5,0);p.y=d.y+.02;look(...d.out(-6,-3),0);STEP(3);await sn("hall");
window.RR=[JSON.stringify(LBS())];return S.url()
