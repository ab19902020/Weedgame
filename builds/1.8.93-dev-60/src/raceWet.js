/* ---- (dev-54) Racing in the wet and at night.
   Spray: a standing plume off the rear tyres of anything quick on a wet road, hanging where the car was, lit by the sky,
   the floodlights and the red lamp in front of it. Rain lights: the red lamp on the tail of every F1 car, blinking in the wet.
   Floodlights: masts round the Grand Prix circuit, lit after dark. Two billboard draws in all, sized to the graphics setting. */
class Batch54{
 constructor(scene,max,add,name){
  this.max=max;const g=new io().copy(new ne(1,1))
  this.p=new es(new Float32Array(max*4),4);this.c=new es(new Float32Array(max*4),4);this.p.setUsage(ve);this.c.setUsage(ve)
  g.setAttribute('bp',this.p);g.setAttribute('bc',this.c);g.instanceCount=0
  const m=new Qt({transparent:true,depthWrite:false,fog:!add,side:Ot});if(add)m.blending=ts
  this.R=Bt(new G(1,0,0));this.U=Bt(new G(0,1,0))
  const P=Te('bp','vec4'),C=Te('bc','vec4')
  m.positionNode=P.xyz.add(this.R.mul(ws.x.mul(P.w))).add(this.U.mul(ws.y.mul(P.w)))
  const u=re(),r=fe(u.sub(.5)).mul(2)
  if(add){const core=K(.16,.02,r),halo=Le(z(1).sub(r).max(0),2.6);m.colorNode=ke(C.xyz.mul(halo.mul(.75).add(core.mul(1.6))),halo.add(core).min(1).mul(C.w))}
  else{const n=Js(u.mul(.8).add(It(Dt(P.w.mul(7.3)),Dt(P.w.mul(3.1)))),1).r;m.colorNode=C.xyz;m.opacityNode=K(1,.12,r).mul(n.mul(.75).add(.4)).mul(C.w)}
  m.forceSinglePass=true
  this.g=g;this.mesh=new at(g,m);this.mesh.frustumCulled=false;this.mesh.renderOrder=add?6:4;this.mesh.visible=false;this.mesh.name=name;scene.add(this.mesh);this.n=0
 }
 begin(cam){const e=cam.matrixWorld.elements;this.R.value.set(e[0],e[1],e[2]);this.U.value.set(e[4],e[5],e[6]);this.n=0}
 put(x,y,z,s,r,g,b,a){if(this.n>=this.max)return;const i=4*this.n++,p=this.p.array,c=this.c.array;p[i]=x;p[i+1]=y;p[i+2]=z;p[i+3]=s;c[i]=r;c[i+1]=g;c[i+2]=b;c[i+3]=a}
 end(){this.g.instanceCount=this.n;this.mesh.visible=this.n>0;if(this.n){this.p.needsUpdate=true;this.c.needsUpdate=true}}
}
class Wet54{
 constructor(P){
  this.G=P;const N=this.N=260;this.a=new Float32Array(N*10);this.age=new Float32Array(N).fill(9);this.i=0;this.t=0
  this.spray=null;this.glow=null;this.level=0
 }
 flood(){return this.level}
 emit(v,D,wet,red,dt,cap){
  // the plume: thicker and higher with speed, from between the rear tyres
  const sp=Math.hypot(v.ph?.vx??v.sp*Math.cos(v.heading),v.ph?.vz??v.sp*Math.sin(v.heading));if(!(sp>8))return
  const f1=/^f1b?$/.test(v.model),k=Math.min(1,(sp-8)/45),c=Math.cos(v.heading),s=Math.sin(v.heading)
  v._spray54=(v._spray54||0)+dt*(f1?20:7)*(.35+.65*k)*cap
  let n=0;while(v._spray54>=1&&n<4){
   v._spray54-=1;n++
   const j=this.i;this.i=(j+1)%this.N;const a=this.a,o=j*10,q=(Math.random()-.5),back=-(D.L*.5)-Math.random()*sp*dt,w=(Math.random()<.5?-1:1)*(D.W*.36)+q*.3
   a[o]=v.x+c*back-s*w;a[o+1]=(v.y||0)+.3;a[o+2]=v.z+s*back+c*w
   const carry=.42+Math.random()*.16,up=(f1?2.2:1.1)+sp*(f1?.075:.035)*(.7+Math.random()*.6)
   a[o+3]=c*sp*carry-s*(w*.7+q*1.6);a[o+4]=up;a[o+5]=s*sp*carry+c*(w*.7+q*1.6)
   a[o+6]=(f1?.75:.5)+k*.4;a[o+7]=(f1?.34:.17)*(.45+.55*k)*wet;a[o+8]=red?1:0;a[o+9]=(f1?1.5:1.0)*(.8+Math.random()*.5)
   this.age[j]=0
  }
 }
 update(){
  const G=this.G,cam=G.camera,dt=Math.min(.05,G.dt||.016),now=this.t+=dt,wet=Z.wet.value*Math.max(.35,Math.min(1,Z.rain.value*1.4)),night=Z.night.value
  // how far the circuit's floodlights reach the player
  const C=G.circuit;let near=0
  if(C?.flood54&&night>.05){
   if((this.ct=(this.ct||0)-dt)<=0){this.ct=.4;let d=1e9;for(const f of C.flood54.list){const q=(f[0]-cam.position.x)**2+(f[2]-cam.position.z)**2;if(q<d)d=q}this.reach=1-Math.min(1,Math.max(0,(Math.sqrt(d)-110)/160))}
   near=this.reach||0
  }else this.reach=0
  this.level+=(near*night-this.level)*Math.min(1,dt*2.5);if(this.level<.002)this.level=0
  const raining=wet>.16,live=raining||this.live;if(!raining&&!live&&!this.level){this.spray&&(this.spray.mesh.visible=this.glow.mesh.visible=false);return}
  if(!this.spray){this.spray=new Batch54(G.scene,this.N,false,'wet-spray');this.glow=new Batch54(G.scene,72,true,'race-lamps')}
  const S=this.spray,L=this.glow,blink=Math.floor(now*7.6)%2===0,cap=G.quality==='low'?.4:G.quality==='medium'?.7:1
  S.begin(cam);L.begin(cam)
  const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z
  if(raining)for(const v of G.traffic.list){
   if(v.hidden||v._air)continue;const d=(v.x-cx)**2+(v.z-cz)**2;if(d>150*150)continue
   const D=v.def;if(!D||D.wheels===2||!(D.L>1))continue
   const f1=/^f1b?$/.test(v.model)
   if(d<110*110)this.emit(v,D,wet,f1&&blink,dt,cap)
   if(f1&&blink&&!v.burnt){const c=Math.cos(v.heading),s=Math.sin(v.heading),b=-D.L/2-.04;L.put(v.x+c*b,(v.y||0)+.36,v.z+s*b,2.1,1,.05,.03,.95)}
  }
  // the plumes
  const h=Z.horizon.value,q=Z.zenith.value,f=this.level*.42,r0=(h.r??h.x)*.62+(q.r??q.x)*.38,g0=(h.g??h.y)*.62+(q.g??q.y)*.38,b0=(h.b??h.z)*.62+(q.b??q.z)*.38
  const a=this.a;this.live=false
  for(let j=0;j<this.N;j++){
   if(this.age[j]>=1)continue
   const o=j*10,e=this.age[j]+=dt/a[o+9];if(e>=1)continue;this.live=true
   const dr=Math.exp(-dt*1.9);a[o+3]*=dr;a[o+5]*=dr;a[o+4]=(a[o+4]-dt*2.6)*Math.exp(-dt*1.5)
   a[o]+=a[o+3]*dt;a[o+1]+=a[o+4]*dt;a[o+2]+=a[o+5]*dt
   const size=a[o+6]+e*3.1,d=Math.hypot(a[o]-cx,a[o+1]-cy,a[o+2]-cz),fade=Math.min(1,Math.max(0,(d-1.4)/4.5))
   const al=a[o+7]*Math.min(1,e*9)*(1-e)*(1.25-.25*e)*fade;if(al<.004)continue
   const red=a[o+8]*Math.max(0,1-e*5)*.2
   S.put(a[o],a[o+1]+size*.12,a[o+2],size,r0*1.05+f+.05+red,g0*1.05+f*1.02+.06+red*.05,b0*1.05+f*1.06+.07+red*.04,al)
  }
  // the floodlight lamps themselves
  if(this.level>.01)for(const[x,y,z] of C.flood54.list){const d=Math.hypot(x-cx,y-cy,z-cz);if(d<700)L.put(x,y,z,5+d*.03,.95,.98,1,this.level*Math.min(1,d/25)*.85)}
  S.end();L.end()
 }
 // the wet road's mirror of the nearest masts (atmosphere's reflected lamps list)
 reflect(list,at,k){
  if(!this.level)return;const near=[]
  for(const f of this.G.circuit.flood54.list){const d=(f[0]-at.x)**2+(f[2]-at.z)**2;if(d<150*150)near.push([d,f])}
  near.sort((a,b)=>a[0]-b[0]);for(const[d,f]of near.slice(0,3))list.push([f[0],f[1],f[2],9*k*this.level,.93,.97,1,-2])
 }
}
function flood54(C,grp,posts){
 // a mast every 85 m or so, outside the run-off, clear of the track's other stretches, the pits and the grandstand
 const list=[],M=[],n=C.n,step=21,mast=new Xt(.16,.34,24,8).translate(0,12,0),head=new St(.5,2.3,5.2)
 const clear=(x,z,r)=>{for(let i=0;i<n;i+=2){const p=C.P[i];if((p[0]-x)**2+(p[1]-z)**2<r*r)return false}return true}
 for(let i=0;i<n;i+=step){
  const k=((i-bc+n*1.5)%n)-n/2,[dx,dz,sx,sz]=C.dir(i),[px,pz]=C.P[i],main=Math.abs(k)<22
  for(const sd of(i/step)%2?[1,-1]:[-1,1]){
   const off=ol+(main?37:17),x=px+sx*off*sd,z=pz+sz*off*sd;if(!clear(x,z,off-1.5))continue
   const y=C.y(x,z)-.4;if(!isFinite(y))continue
   M.push([x,y,z,Math.atan2(sz*sd,-sx*sd)]);posts.push([x,z,.4]);list.push([x-sx*sd*.8,y+24.2,z-sz*sd*.8]);break
  }
 }
 if(!M.length)return
 const steel=new vt({color:0x6e7780,roughness:.55,metalness:.6}),lamp=new vt({color:0xdfe8f2,roughness:.4}),lit=Bt(0);lamp.emissiveNode=H(1,1.02,1.08).mul(Z.night).mul(4)
 const a=new we(mast,steel,M.length),b=new we(head,lamp,M.length),m=new zt,q=new Vt,u=new G(0,1,0),one=new G(1,1,1)
 M.forEach(([x,y,z,h],i)=>{q.setFromAxisAngle(u,h);a.setMatrixAt(i,m.compose(new G(x,y,z),q,one));b.setMatrixAt(i,m.compose(new G(...list[i]),q,one))})
 for(const o of[a,b]){o.castShadow=false;o.receiveShadow=true;o.computeBoundingSphere();grp.add(o)}
 a.name='floodlight-masts';b.name='floodlight-heads';C.flood54={list}
}
