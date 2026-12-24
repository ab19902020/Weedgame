const S=Q.sheet(3,640,400),p=LB.p,f=LB.d.f,Z=LB.Z,c=LB.S.camera;for(const q of[...LB.live]){Z.remove(q)}LB.live.length=0;LB.left=0;LB.rest=1e9;STEP(1);
// the five of them outside under the canopy lamps, seen by a camera of my own
const o=f.out(-2.6*LB.d.X,9.4);const cam=(d,h,ly,side)=>{const e=[o[0]+Math.sin(f.yaw)*0,0];const v=f.dir(side,d);c.position.set(o[0]+v[0],f.y+h,o[1]+v[1]);c.up.set(0,1,0);c.lookAt(o[0],f.y+ly,o[1]);c.fov=42;c.updateProjectionMatrix();c.updateMatrixWorld(true);c.matrixWorldInverse.copy(c.matrixWorld).invert()};
const ks=["driver","suit","lass","lad","bobby"],n0=f.dir(0,1),yaw=Math.atan2(n0[0],n0[1]);const qs=ks.map((k,i)=>{const b=f.out(-2.6*LB.d.X-1.8+i*.9,9.4);return Z.spawn(k,b[0],f.y,b[1],yaw+(Math.random()-.5)*.5)});
qs.forEach((q,i)=>{Z.set(q,["walk","drunk","sprint","limp","heavy"][i],1,.01);q.bt=i*.31;q.heat=-.2});LB.c.s[0].vm&&(LB.sh.hide=1);const g=LB.S.scene;const vm=c.children.slice();for(const m of vm)m.visible=false;
const look=async(n,...a)=>{cam(...a);LB.S.world(.016,c.position.x,c.position.y,c.position.z,0,0);Z.step(.05,c);await SNAP(S,n)};
await look("the five",5.4,1.5,1.0,.3);for(let i=0;i<5;i++){const q=qs[i];o[0]=q.x;o[1]=q.z;await look(ks[i],1.9,1.62,1.25,.35)}
for(const m of vm)m.visible=true;for(const q of qs)Z.remove(q);c.fov=66;c.updateProjectionMatrix();return S.url()
