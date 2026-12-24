const S=Q.sheet(3,640,360),sn=n=>SNAP(S,n),p=LB.p,hp=()=>{p.hp=100},f=LB.d.f;STEP(2);
const at=(x,y,w,lx,ly,lw)=>{const a=f.out(x,w),b=f.out(lx,lw);p.x=a[0];p.z=a[1];p.y=f.y;p.yaw=Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]));p.pitch=Math.atan2(ly-y,Math.hypot(b[0]-a[0],b[1]-a[1]))};
at(0,1.6,4,0,1.3,-4);STEP(3);await sn("hall north");at(0,1.6,-4,0,1.3,4);STEP(3);await sn("hall south");
const Z=LB.Z,ks=["driver","suit","lass","lad","bobby"];at(0,1.6,3.5,0,1.1,0);const q=ks.map((k,i)=>{const o=f.out(-1.7+i*.85,.6);return LB.foe(k,o[0],o[1],Math.atan2(p.x-o[0],p.z-o[1]),{y:f.y,st:"wait"})});for(const a of q)a&&(a.hold8=1);LB.S.draw=()=>{};Z.step(.03,LB.S.camera);LB.S.draw=DR;await sn("five kinds "+q.filter(Boolean).length);
for(const a of q)if(a){a.x=a.x*.55+p.x*.45;a.z=a.z*.55+p.z*.45;a.dirty=true}Z.step(.03,LB.S.camera);await sn("close");
for(const a of q)if(a){const i=LB.live.indexOf(a);if(i>=0)LB.live.splice(i,1);Z.remove(a)}
RUN(11,()=>hp());FACE(NEAR());STEP(1);await sn("round one "+LB.live.map(q=>q.kind));RUN(12,()=>{FACE(NEAR());hp()});await sn("closer "+LB.live.map(q=>q.kind+":"+q.st));return S.url()
