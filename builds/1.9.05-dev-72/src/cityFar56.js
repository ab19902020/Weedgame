// The cities from across the water: each island's ground and its larger buildings as plain blocks, seen through a thinner
// haze than the streets have, so there is a skyline to drive towards. They sink out of sight where the real tiles stand.
function haze56(m,k=.24){m.setupFog=(b,e)=>{const d=fe(de.sub(qe)),q=Z.fogDensity.mul(d).mul(k),f=z(1).sub(Cs(q.mul(q).negate())),w=z(1).sub(Cs(d.mul(Z.uwDen).negate())),V0=Ie(de.sub(qe)),s=Le(yt($t(V0,Ie(Z.sunDir)),0),6).mul(z(1).sub(Z.cover.mul(.7))).mul(z(1).sub(Z.night)),c=Q(H(Z.fogCol),H(Z.sunCol).mul(.9).add(H(Z.fogCol).mul(.4)),s.mul(.6));sA.assign(e);return Ze(LY(Q(c,H(Z.uwCol),Z.uw),Q(f,w,Z.uw)).toVar())};return m}
let farB56=null,farG56=null;
// which 256 m tiles are standing as real streets just now (96 x 64 tiles from tile -62,-72): the far city hides exactly there
const FMX56=-62,FMZ56=-72,farM56=new Uint8Array(6144);let farT56=null;
function farMask56(xz){if(!farT56){farT56=new ae.DataTexture(farM56,96,64,ae.RedFormat);farT56.magFilter=farT56.minFilter=ae.NearestFilter;farT56.needsUpdate=true}return pe(farT56,le(xz.div(256)).sub(It(FMX56,FMZ56)).add(.5).div(It(96,64))).level(z(0)).r}
function farMats56(){if(farB56)return;const up=V(farMask56(Te('mid','vec3').xz),.5);
 const m=farB56=haze56(new ze({roughness:.9}));m.positionNode=H(ws.x,Q(z(-60),ws.y,up),ws.z);const uv=re(),fx=ka(uv.x).add(ka(uv.y)),fine=z(1).sub(K(.35,1.1,fx)),c=le(uv),h=Dt(kt($t(c.add(Te('mid','vec3').xz),It(12.9898,78.233))).mul(43758.5453)),f=Dt(uv),win=V(.24,f.x).mul(V(f.x,.76)).mul(V(.24,f.y)).mul(V(f.y,.8)).mul(V(-.5,uv.y)),w=Q(z(.3),win,fine).mul(V(-.5,uv.y));
 const cl=Te('color','vec3'),col=Q(cl,H($t(cl,H(.3,.59,.11))),.35).mul(Q(H(1),H(.34,.39,.5),Z.night));m.colorNode=Q(col,H(.09,.12,.15),w.mul(.75));m.emissiveNode=Q(col,H(.09,.12,.15),w.mul(.75)).mul(H(.2,.23,.27)).mul(z(1).sub(Z.night)).add(H(1,.74,.42).mul(Q(z(.035),win.mul(V(.7,h)),fine)).mul(V(-.5,uv.y)).mul(Z.night).mul(1.1));
 const g=farG56=haze56(new ze({roughness:1}));g.positionNode=H(ws.x,yt(ws.y.sub(1.2),Ve(ws.y,z(13.3))),ws.z);g.maskNode=farMask56(de.xz).lessThan(.5);const n=kt(ws.x.mul(.021).add(kt(ws.z.mul(.017)).mul(2))).mul(.5).add(.5),n2=kt(ws.x.mul(.083).add(ws.z.mul(.061)).add(kt(ws.z.mul(.047)).mul(2.3))).mul(.5).add(.5),q5=le(It(ws.x.mul(.0105).add(ws.z.mul(.0031)),ws.z.mul(.0098).sub(ws.x.mul(.0027)))),hq=Dt(kt($t(q5,It(12.9898,78.233))).mul(43758.5453)),fl=Yn.y,
  // fields and scrub, tree cover, bare rock where it is steep, then the sand along the water
  land=Q(Q(H(.15,.165,.12),H(.115,.185,.07),n.mul(.8)),Q(H(.2,.19,.105),H(.085,.15,.055),hq),.45).mul(z(.82).add(n2.mul(.3))),wood=V(.62,Dt(hq.mul(7.31))).mul(K(.35,.7,n2)),
  rock=z(1).sub(K(.8,.93,fl)),sand=z(1).sub(K(13.3,14.9,ws.y.add(n2.mul(.8)))).mul(K(.86,.95,fl));
 g.colorNode=Q(Q(Q(land,H(.05,.1,.035),wood.mul(.7)),H(.27,.25,.215).mul(z(.75).add(n2.mul(.4))),rock),H(.62,.52,.36),sand)}
const G58=G;
function farCity56(d){farMats56();const i16=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Int16Array(u.buffer)},G=new Gt,y=i16(d.y),q=i16(d.b);
 // low shore: the ground under every block stands clear of the sea, and reaches out to it at a cliff's edge, whatever the coarse grid says
 for(let k=0;k<d.n;k++){const o=k*8,i=Math.floor((q[o]&65535)/4/d.cell),j=Math.floor((q[o+1]&65535)/4/d.cell);for(const a of[j*d.w+i,j*d.w+i+1,(j+1)*d.w+i,(j+1)*d.w+i+1])if(i>=0&&j>=0&&i<d.w-1&&j<d.h-1&&(y[a]<290||y[a]<q[o+2]-160))y[a]=Math.max(290,q[o+2]-20)}
 {const p=new Float32Array(d.w*d.h*3),ix=[];for(let j=0;j<d.h;j++)for(let i=0;i<d.w;i++){const k=(j*d.w+i)*3;p[k]=d.x0+i*d.cell;p[k+1]=y[j*d.w+i]/20;p[k+2]=d.z0+j*d.cell;if(i<d.w-1&&j<d.h-1){const a=j*d.w+i;if(Math.max(y[a],y[a+1],y[a+d.w],y[a+d.w+1])>200)ix.push(a,a+d.w,a+1,a+1,a+d.w,a+d.w+1)}}const g=new Zt;g.setAttribute('position',new ee(p,3));g.setIndex(ix);g.computeVertexNormals();const m=new at(g,farG56);G.add(m)}
 const n=d.n,V=20,p=new Float32Array(n*V*3),nn=new Float32Array(n*V*3),uv=new Float32Array(n*V*2),c=new Float32Array(n*V*3),mid=new Float32Array(n*V*3),ix=new Uint32Array(n*30);let v=0,t=0;
 for(let k=0;k<n;k++){const o=k*8,x=d.x0+(q[o]&65535)/4,z=d.z0+(q[o+1]&65535)/4,y0=q[o+2]/20-1,h=q[o+3]/20+.4,L=q[o+4]/40-.3,W=q[o+5]/40-.3,a=q[o+6]/5000,C=Math.cos(a),S=Math.sin(a),P=[[-L,-W],[L,-W],[L,W],[-L,W]].map(([u,w])=>[x+u*C-w*S,z+u*S+w*C]),f=q[o+7],col=cbCol56(FIN56[f]||'#a9a59c'),tone=.8+((k*37)%11)/28;
  const put=(X,Y,Z,A,B,D,U,T)=>{p.set([X,Y,Z],v*3);nn.set([A,B,D],v*3);uv.set([U,T],v*2);c.set(B?[.17,.175,.18]:[col[0]*tone,col[1]*tone,col[2]*tone],v*3);mid.set([x,0,z],v*3);v++};
  for(let i=0;i<4;i++){const A=P[i],B=P[(i+1)%4],l=Math.hypot(B[0]-A[0],B[1]-A[1])||1,nx=(B[1]-A[1])/l,nz=-(B[0]-A[0])/l,b=Math.max(1,Math.round(l/3.8)),r=Math.max(1,Math.round(h/3.4)),s=v;put(A[0],y0,A[1],nx,0,nz,0,0);put(B[0],y0,B[1],nx,0,nz,b,0);put(B[0],y0+h,B[1],nx,0,nz,b,r);put(A[0],y0+h,A[1],nx,0,nz,0,r);ix.set([s,s+2,s+1,s,s+3,s+2],t);t+=6}
  const s=v;for(const A of P)put(A[0],y0+h,A[1],0,1,0,-9,-9);ix.set([s,s+3,s+2,s,s+2,s+1],t);t+=6}
 const g=new Zt;for(const[k,a,m]of[['position',p,3],['normal',nn,3],['uv',uv,2],['color',c,3],['mid',mid,3]])g.setAttribute(k,new ee(a,m)); // in pieces about 3 km across sharing one set of points, so what is behind the camera is not drawn
 const cells=new Map;for(let k=0;k<n;k++){const x=mid[k*V*3],z=mid[k*V*3+2],key=Math.floor(x/2000)+'_'+Math.floor(z/2000);cells.get(key)?.push(k)||cells.set(key,[k])}const sz90=k=>{const o=k*8;return Math.sqrt((q[o+3]/20+.4)*Math.max(q[o+4],q[o+5])/20)};
 for(const l of cells.values()){l.sort((a,b)=>sz90(b)-sz90(a));const e=new Zt,I=new Uint32Array(l.length*30);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y1=0;l.forEach((k,i)=>{I.set(ix.subarray(k*30,k*30+30),i*30);const x=mid[k*V*3],z=mid[k*V*3+2];x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);y1=Math.max(y1,p[(k*V+2)*3+1])});for(const q in g.attributes)e.setAttribute(q,g.attributes[q]);e.setIndex(new ee(I,1));e.boundingSphere=new zn(new G58((x0+x1)/2,y1/2,(z0+z1)/2),Math.hypot((x1-x0)/2,(z1-z0)/2,y1/2+70)+60);e.userData.sz90=Float32Array.from(l,sz90);G.add(new at(e,farB56))}
 for(const o of G.children){o.matrixAutoUpdate=false;o.castShadow=o.receiveShadow=false}return G}
class CityFars56{
 constructor(P){this.G=P;this.L=(P.island?.cities||[]).map(c=>({c,g:null,busy:false}));this.t=0}
 mask(){const TS=this.G.tiles,T=TS.tiles,n=new Uint8Array(6144),fl=airUp96(this.G);// only what is really drawn counts: a street that is still loading, fading or hidden leaves no hole in the ground below
if(!(fl&&(TS.airFade??1)<.985))for(const[k,t]of T){if(fl&&!(t.group&&t.group.visible&&TS.solid(t)))continue;const[a,b]=k.split('_').map(Number),i=a-FMX56,j=b-FMZ56;if(i>=0&&i<96&&j>=0&&j<64)n[j*96+i]=255}let ch=false;for(let i=0;i<6144;i++)if(n[i]!==farM56[i]){farM56[i]=n[i];ch=true}if(ch&&farT56)farT56.needsUpdate=true}
 // the smallest blocks of a far-off quarter are under two pixels: they go (they are sorted by size; nothing nearer than the real streets is ever seen)
 cut90(g,f){const px=1.9/Math.max(.2,this.G.camera.projectionMatrix.elements[5])/Math.max(480,this.G.renderer.domElement.height)*1.45;for(const m of g.children){const z8=m.geometry.userData.sz90;if(!z8)continue;const b=m.geometry.boundingSphere,w=Math.max(760,Math.hypot(b.center.x-f.x,b.center.z-f.z)-b.radius)*px;let a=0,c=z8.length;while(a<c){const h=a+c>>1;if(z8[h]>w)a=h+1;else c=h}if(m.geometry.drawRange.count!==a*30)m.geometry.setDrawRange(0,a*30);m.visible=a>0}}
 update(dt){if(!this.L.length)return;const P=this.G,fl=airUp96(P),f=P.camera.position,ak=fl?Math.max(0,1-Math.max(0,(P.flight?.active?P.flight.agl:P.drone?.active?f.y-(P.drone.groundY??0):f.y-20)-25)/130):1;Z.airK.value+=(ak-Z.airK.value)*Math.min(1,dt*1.5);
  if(fl||this.up){let b=null,bd=1e9;for(const q of this.L)if(q.a?.it&&q.d8<bd){b=q;bd=q.d8}b?.a.step((P.quality==='high'?3.2:2.4)*(bd<900?1.7:1))}
  if((this.t-=dt)>0)return;this.t=fl?.12:.25;this.up=fl;this.mask();const h=fl?Math.max(0,f.y-30):0;
  for(const q of this.L){const b=q.c.box,d=q.d8=Math.max(b[0]-f.x,f.x-b[2],b[1]-f.z,f.z-b[3],0),on=d<(fl?Math.min(26e3,6200+h*22):6200);
   if(!q.g&&on&&!q.busy){q.busy=true;fetch(`world/city/${q.c.key}/far.json`).then(r=>r.json()).then(d=>{q.d=d;q.g=farCity56(d);P.scene.add(q.g)}).catch(e=>console.warn('far city',e))}
   if(!q.g)continue;// from the air: the whole city; made as soon as the plane is near it, given back when it is far behind
   const near=d<(P.quality==='low'?2600:5200);if(fl&&near&&!q.a&&q.c.map)q.a=new AirCity96(P,q);else if(q.a&&d>(fl?11e3:4e3)){q.a.dispose();q.a=null}
   const A=!!(q.a?.ready&&on&&(fl||d>0||q.air));q.air=A&&fl;if(q.a){q.a.group.visible=A&&fl;if(A&&fl)q.a.update(f,h)}
   q.g.visible=on&&!(A&&fl);if(q.g.visible)this.cut90(q.g,f)}}
}
