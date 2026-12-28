// 1.9.05: the silo under the wood at Woodley (made by silo/code/join.sh from its parts)
const{Site72,Silo72,SILO72}=(()=>{
const THREE=ae,TAU=Math.PI*2,T7=ae.TSL;
const SILO=Object.freeze({levels:50,levelHeight:10,wellRadius:18,deckOuter:25.6,shellRadius:56,stairColumn:3.1,stairRadius:7.3,stairTurns:2/3,stairSteps:72,stairLandingSteps:11,landingHalf:1.8,roomDepth:24,roomHalf:10,roomHeight:5.8});
// level 1 lies at height 0, level 50 at -490
const levelY=l=>-(l-1)*SILO.levelHeight,levelAt=y=>Math.max(1,Math.min(SILO.levels,Math.round(-y/SILO.levelHeight)+1));
const stairStepY=i=>Math.max(0,Math.min(1,(i+1-SILO.stairLandingSteps)/(SILO.stairSteps-2*SILO.stairLandingSteps)))*SILO.levelHeight;
const STAIR_SWEEP=TAU*2/3,landingAngle=l=>((l-1)%3)*TAU/3,landingPoint=(l,x,z=0)=>{const a=landingAngle(l);return{cx:x*Math.cos(a)-z*Math.sin(a),cz:x*Math.sin(a)+z*Math.cos(a)}};
const PYLON_ANGLES=Array.from({length:24},(_,i)=>(Math.floor(i/4)+(i%4+1)/5)*TAU/6);
// ---- what things are made of: colour, sheet (0 concrete, 1 painted metal, 2 tiles, 3 rock, 4 wood, 5 cloth), roughness, metal, kind ----
// kinds: 0 matter, 1 a lamp, 2 lit by itself (dials, screens), 3 a dark window
const hex7=h=>{const f=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4};return[f(h>>16&255),f(h>>8&255),f(h&255)]};
const MT={};{let n=0;const d=(k,c,l=0,r=.8,m=0,q=0,g=1)=>{const v=Array.isArray(c)?c:hex7(c).map(x=>x*g);MT[k]={c:v,l,r,m,q,n:n++}};
 d('concrete',0xe0dccb,0,.86,0,0,1.15);d('pale',0xe6e4d6,0,.8,0,0,1.25);d('plaster',0xd8ab98,0,.84,0,0,1.25);d('darkConcrete',0xb4b3aa,0,.9,0,0,1);
 d('floor',0xd9d5c5,0,.55,0,0,1.15);d('tile',0xe2e4da,2,.42,0,0,1.5);d('quarry',0xc9cbc4,2,.5,0,0,1.1);d('wicker',0xb08a4c,5,.85,0,0,1.9);d('tabletop',0x1a1c1b,4,.3,.1,0,.9);d('airlockTile',0xdfc6a2,2,.4,0,0,1.2);
 d('green',0x4d6a52,1,.55,.1);d('metal',0xa9b1b0,1,.42,.75);d('darkMetal',0x3c4441,1,.5,.6);d('rust',0x8a5a38,1,.8,.35);d('yellow',0xd9a941,1,.6);d('blue',0x5d7f8b,1,.55);d('red',0x8e3021,1,.55);d('brass',0xb48f4b,1,.34,.9);d('enamel',0x8d9b88,1,.36);d('ochre',0xb08642,1,.5);d('white',0xdadacb,1,.4);d('black',0x0f1413,1,.45);d('panel',0xb9beb6,1,.42);d('panelDark',0x2b3136,1,.42,.2);d('gold',0xe2b13c,1,.26,1);d('khaki',0x6d6a48,1,.62);d('navy',0x27364f,1,.5);d('olive',0x4b5238,1,.62);d('bakelite',0x35190f,1,.22);
 d('rock',0xd0cec0,3,.95,0,0,1.1);d('soil',0x625143,3,.98,0,0,.8);
 d('wood',0x8f7148,4,.6,0,0,2.1);d('darkWood',0x4c3220,4,.45,0,0,2.1);d('leaf',0x3f7440,5,.7,0,0,2);d('leafLight',0x7a9a4a,5,.7,0,0,2);d('dead',0x7a6a3f,5,.9,0,0,2);
 d('fabric',0x6c7263,5,.95,0,0,2);d('rug',0x7c3f30,5,.97,0,0,2);d('linen',0xc9cbbb,5,.95,0,0,2);d('paper',0xd9d2b6,5,.9,0,0,2);d('bread',0xb07a3c,5,.8,0,0,2);d('blanket',0x5a5f63,5,.97,0,0,2);
 d('water',0x1d3434,1,.06,.1);d('glass',[.24,.33,.36],1,.08,0,4);d('window',[.02,.034,.03],1,.1,0,3);
 d('lamp',[3,2.72,2.2],0,1,0,1);d('coldLamp',[2.5,2.85,2.95],0,1,0,1);d('redLamp',[3.4,.52,.22],0,1,0,1);d('cove',[1.1,1.15,1.1],0,1,0,1);d('indicator',[.3,1.25,.42],0,1,0,2);d('screen',[.10,.30,.16],1,.2,0,2);d('screenOff',[.012,.018,.016],1,.12)}
const TEX=[1.805,1.15,1.7,1.8,1.15,.5];
// ---- shapes: plain numbers, made once ----
const RAW=new Map,raw=(id,fn)=>{let g=RAW.get(id);if(!g){g=fn();if(g.isBufferGeometry)g=fromG(g);RAW.set(id,g)}return g};
const cached=raw,GEO=new WeakMap;
function fromG(g){let r=GEO.get(g);if(r)return r;if(!g.attributes.normal)g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,c=p.count,P=new Float32Array(c*3),N=new Float32Array(c*3);for(let i=0;i<c;i++){P[i*3]=p.getX(i);P[i*3+1]=p.getY(i);P[i*3+2]=p.getZ(i);N[i*3]=n.getX(i);N[i*3+1]=n.getY(i);N[i*3+2]=n.getZ(i)}
 const I=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:c},(_,i)=>i);r={p:P,n:N,u:g.userData?.own?Float32Array.from(g.attributes.uv.array):null,i:I};GEO.set(g,r);return r}
const bnds=g=>{if(g.b)return g.b;const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<g.p.length;i+=3)for(let c=0;c<3;c++){const v=g.p[i+c];if(v<b[c])b[c]=v;if(v>b[c+3])b[c+3]=v}return g.b=b};
const QW=(P,N,U,I)=>({p:new Float32Array(P),n:new Float32Array(N),u:U?new Float32Array(U):null,i:new Uint32Array(I)});
// a tube standing up, radius 1, height 1; uv: turn in radians and height
const cylRaw=(s,h=1)=>raw('cy'+s+'_'+h,()=>{const P=[],N=[],U=[],I=[];for(let j=0;j<=h;j++)for(let i=0;i<=s;i++){const a=i/s*TAU,c=Math.cos(a),q=Math.sin(a);P.push(c,j/h-.5,q);N.push(c,0,q);U.push(a,j/h)}for(let j=0;j<h;j++)for(let i=0;i<s;i++){const a=j*(s+1)+i,b=a+s+1;I.push(a,b,a+1,a+1,b,b+1)}
 for(const y of[-.5,.5]){const o=P.length/3;for(let i=0;i<s;i++){const a=i/s*TAU;P.push(Math.cos(a),y,Math.sin(a));N.push(0,y*2,0);U.push(Math.cos(a),Math.sin(a))}for(let i=1;i<s-1;i++)y>0?I.push(o,o+i+1,o+i):I.push(o,o+i,o+i+1)}return QW(P,N,U,I)});
const sphRaw=(a,b)=>raw('sp'+a+'_'+b,()=>{const P=[],N=[],U=[],I=[];for(let j=0;j<=b;j++)for(let i=0;i<=a;i++){const t=j/b*Math.PI,f=i/a*TAU,x=Math.sin(t)*Math.cos(f),y=Math.cos(t),z=Math.sin(t)*Math.sin(f);P.push(x,y,z);N.push(x,y,z);U.push(f,1-j/b)}for(let j=0;j<b;j++)for(let i=0;i<a;i++){const k=j*(a+1)+i,q=k+a+1;if(j)I.push(k,k+1,q+1);if(j<b-1)I.push(k,q+1,q)}return QW(P,N,U,I)});
const latheRaw=(pts,s)=>{const P=[],N=[],U=[],I=[],m=pts.length;let run=0;for(let j=0;j<m;j++){const a=pts[Math.max(0,j-1)],b=pts[Math.min(m-1,j+1)];let nx=b[1]-a[1],ny=-(b[0]-a[0]);const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;if(j)run+=Math.hypot(pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1]);for(let i=0;i<=s;i++){const f=i/s*TAU,c=Math.cos(f),q=Math.sin(f);P.push(pts[j][0]*c,pts[j][1],pts[j][0]*q);N.push(nx*c,ny,nx*q);U.push(f*.3,run)}}
 for(let j=0;j<m-1;j++)for(let i=0;i<s;i++){const k=j*(s+1)+i,q=k+s+1;I.push(k,q,k+1,k+1,q,q+1)}return QW(P,N,U,I)};
const torRaw=(r,t,a,b)=>{const P=[],N=[],U=[],I=[];for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){const f=i/a*TAU,g=j/b*TAU,c=Math.cos(f),s=Math.sin(f);P.push((r+t*Math.cos(g))*c,(r+t*Math.cos(g))*s,t*Math.sin(g));N.push(Math.cos(g)*c,Math.cos(g)*s,Math.sin(g));U.push(f*r,g*t)}for(let i=0;i<a;i++)for(let j=0;j<b;j++){const k=i*(b+1)+j,q=k+b+1;I.push(k,q,k+1,k+1,q,q+1)}return QW(P,N,U,I)};
// a solid piece of a ring, with uv in metres and rows of points for the light
function arcRaw(r0,r1,h,start,ang,seg,rows=1,rad=1){const P=[],N=[],U=[],I=[],full=Math.abs(ang-TAU)<1e-6;const grid=(nu,nv,f)=>{const o=P.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const[p,n,u]=f(i/nu,j/nv);P.push(...p);N.push(...n);U.push(...u)}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*(nu+1)+i,b=a+nu+1;const q=[a,b,a+1,a+1,b,b+1];
   const A=a*3,B=b*3,C=(a+1)*3,ux=P[B]-P[A],uy=P[B+1]-P[A+1],uz=P[B+2]-P[A+2],vx=P[C]-P[A],vy=P[C+1]-P[A+1],vz=P[C+2]-P[A+2],d=(uy*vz-uz*vy)*N[A]+(uz*vx-ux*vz)*N[A+1]+(ux*vy-uy*vx)*N[A+2];if(d<0){I.push(a,a+1,b,a+1,b+1,b)}else I.push(...q)}};
 const pt=(r,t)=>{const a=start+t*ang;return[Math.cos(a)*r,Math.sin(a)*r,a]};
 grid(seg,rad,(s,t)=>{const r=r0+(r1-r0)*t,q=pt(r,s);return[[q[0],h,q[1]],[0,1,0],[q[0],q[1]]]});grid(seg,rad,(s,t)=>{const r=r0+(r1-r0)*t,q=pt(r,s);return[[q[0],0,q[1]],[0,-1,0],[q[0],q[1]]]});
 grid(seg,rows,(s,t)=>{const q=pt(r1,s);return[[q[0],h*t,q[1]],[Math.cos(q[2]),0,Math.sin(q[2])],[q[2]*r1,h*t]]});if(r0>0)grid(seg,rows,(s,t)=>{const q=pt(r0,s);return[[q[0],h*t,q[1]],[-Math.cos(q[2]),0,-Math.sin(q[2])],[-q[2]*r0,h*t]]});
 if(!full)for(const e of[0,1]){const a=start+e*ang,n=e?[-Math.sin(a),0,Math.cos(a)]:[Math.sin(a),0,-Math.cos(a)];grid(1,rows,(s,t)=>{const r=r0+(r1-r0)*s;return[[Math.cos(a)*r,h*t,Math.sin(a)*r],n,[r,h*t]]})}
 return QW(P,N,U,I)}
// ---- the kit: the same calls as in the first silo, gathered into one piece for each room ----
const segR=r=>r<.025?5:r<.06?7:r<.16?10:r<.5?14:r<1.2?20:32,tM=new THREE.Object3D,V3=(x,y,z)=>new THREE.Vector3(x,y,z);
class Kit{
 constructor(m){this.m=m;this.parts=[]}
 mesh(g,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,uv=null){tM.position.set(x,y,z);tM.rotation.set(rx,ry,rz);tM.scale.set(sx,sy,sz);tM.updateMatrix();this.parts.push({g:g.isBufferGeometry?fromG(g):g,material:mat,matrix:tM.matrix.clone(),uv});return this}
 box(mat,x,y,z,w,h,d,ry=0,rx=0,rz=0){tM.position.set(x,y,z);tM.rotation.set(rx,ry,rz);tM.scale.set(1,1,1);tM.updateMatrix();this.parts.push({box:[Math.abs(w),Math.abs(h),Math.abs(d)],material:mat,matrix:tM.matrix.clone()});return this}
 bevel(mat,x,y,z,w,h,d,ry=0){this.box(mat,x,y,z,w,h,d,ry);const m=Math.min(w,h,d);if(Math.max(w,h,d)>.3&&m>.035)this.parts[this.parts.length-1].ch=Math.min(.028,m*.22);return this}
 portal(mat,x,y,z,w,h,depth=.25,ry=0,r=.3,trim=.16){return this.mesh(portalRaw(w,h,depth,r,trim),mat,x,y,z,1,1,1,0,ry,0,[1,1])}
 slab(mat,x,y,z,w,d,h=.3){return this.bevel(mat,x,y,z,w,h,d)}
 cylinder(mat,x,y,z,r,h,rx=0,ry=0,rz=0){return this.mesh(cylRaw(segR(r),r>.3&&h>2.2?Math.min(12,Math.ceil(h/1.2)):1),mat,x,y,z,r,h,r,rx,ry,rz,[r,h])}
 lathe(mat,x,y,z,points,scale=1){return this.mesh(raw('la'+JSON.stringify(points),()=>latheRaw(points,14)),mat,x,y,z,scale,scale,scale,0,0,0,[1,1])}
 sphere(mat,x,y,z,rx,ry=rx,rz=rx){const m=Math.max(rx,ry,rz);return this.mesh(m<.05?sphRaw(6,4):m<.25?sphRaw(10,6):sphRaw(16,9),mat,x,y,z,rx,ry,rz,0,0,0,[m,m*3])}
 leaf(mat,x,y,z,sx,sy,sz,rot=0){return this.mesh(leafRaw(),mat,x,y,z,sx,sy,sz,0,rot,.4,[sx,sz])}
 arc(mat,inner,outer,height,y,start=0,angle=TAU,segments=96){const rows=height>1.6?Math.ceil(height/1.3):1,rad=Math.max(1,Math.min(9,Math.round((outer-inner)/1.1)));return this.mesh(raw(['ar',inner,outer,height,start,angle,segments].join(),()=>arcRaw(inner,outer,height,start,angle,segments,rows,rad)),mat,0,y,0,1,1,1,0,0,0,[1,1])}
 beam(mat,a,b,r=.05){const A=V3(...a),v=V3(...b).sub(A),l=v.length();tM.position.copy(A).addScaledVector(v,.5);tM.quaternion.setFromUnitVectors(V3(0,1,0),v.clone().normalize());tM.scale.set(r,l,r);tM.updateMatrix();this.parts.push({g:cylRaw(r<.025?4:segR(r)),material:mat,matrix:tM.matrix.clone(),uv:[r,l]});tM.quaternion.identity();return this}
 torus(mat,x,y,z,r,tube=.06,rx=0,ry=0){const a=r<.08?8:r<.3?16:r<1?24:r<4?48:72,b=tube<.02?3:tube<.07?5:8;return this.mesh(raw(['to',r,tube].join(),()=>torRaw(r,tube,a,b)),mat,x,y,z,1,1,1,rx,ry,0,[1,1])}
 group(){const g=new THREE.Group;g.userData.parts=this.parts;return g}
}
const leafRaw=()=>raw('leaf',()=>{const P=[],N=[],U=[],I=[],R=5;for(let j=0;j<=R;j++)for(const s of[-1,0,1]){const t=j/R,e=Math.max(0,Math.sin(t*Math.PI))**.7;P.push(s*e,.18*Math.sin(t*Math.PI)-.08*Math.abs(s)*e,t*2-1);N.push(s*.25,1,0);U.push(s,t*2)}for(let j=0;j<R;j++)for(const s of[0,1]){const a=j*3+s;I.push(a,a+3,a+1,a+1,a+3,a+4,a,a+1,a+3,a+1,a+4,a+3)}return QW(P,N,U,I)});
// a rounded opening with a frame round it
const roundRing=(x,y,w,h,r,s)=>{const o=[];for(const[cx,cy,a0]of[[x+w-r,y+r,-Math.PI/2],[x+w-r,y+h-r,0],[x+r,y+h-r,Math.PI/2],[x+r,y+r,Math.PI]])for(let i=0;i<=s;i++){const a=a0+i/s*Math.PI/2;o.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r,Math.cos(a),Math.sin(a)])}return o};
const portalRaw=(w,h,depth,r,trim)=>raw(['po',w,h,depth,r,trim].join(),()=>{const s=w>2?6:4,A=roundRing(-w/2,0,w,h,Math.min(r,w/2-.01),s),B=roundRing(-w/2-trim,-trim,w+trim*2,h+trim*2,r+trim,s),n=A.length,P=[],N=[],U=[],I=[],b=Math.min(.03,trim*.3,depth*.3),D=depth/2;
 const ring=(R,off,z,f)=>{const o=P.length/3;let run=0;for(let i=0;i<=n;i++){const q=R[i%n],p=R[(i+n-1)%n];if(i)run+=Math.hypot(q[0]-p[0],q[1]-p[1]);P.push(q[0]+q[2]*off,q[1]+q[3]*off,z);const v=f(q);N.push(...v);U.push(Math.abs(v[2])>.5?q[0]:run,Math.abs(v[2])>.5?q[1]:z)}return o};
 const band=(a,c,flip)=>{for(let i=0;i<n;i++){const q=[a+i,c+i,a+i+1,a+i+1,c+i,c+i+1];flip?I.push(q[0],q[2],q[1],q[3],q[5],q[4]):I.push(...q)}};
 for(const f of[-1,1]){const z=f*D,i0=ring(A,b,z,()=>[0,0,f]),o0=ring(B,-b,z,()=>[0,0,f]);band(i0,o0,f<0);const i1=ring(A,0,z-f*b,q=>[-q[2],-q[3],0]);band(i1,i0,f<0);const o1=ring(B,0,z-f*b,q=>[q[2],q[3],0]);band(o0,o1,f<0)}
 const ia=ring(A,0,-D+b,q=>[-q[2],-q[3],0]),ib=ring(A,0,D-b,q=>[-q[2],-q[3],0]);band(ia,ib,false);const oa=ring(B,0,-D+b,q=>[q[2],q[3],0]),ob=ring(B,0,D-b,q=>[q[2],q[3],0]);band(oa,ob,true);return QW(P,N,U,I)});
// ---- signs: every sign is a plate with a printed face; the faces of one place share a sheet ----
const SIGN_DEPTH=.05;
function addSign(root,text,position,w=3,h=.65,ry=0,o={}){const g=new THREE.Group,k=new Kit;if(!o.flat)k.box(o.plate||'darkMetal',0,0,0,w+.055,h+.055,SIGN_DEPTH);if(w>1.2&&!o.flat)for(const s of[-1,1])k.box('metal',s*(w/2-.055),0,SIGN_DEPTH/2+.008,.035,.035,.02);g.userData.parts=k.parts;g.userData.sign={text:String(text),w,h,o};g.position.set(...position);g.rotation.y=ry;root.add(g);return g}
// ---- light: worked out once for each point while a place is built ----
const LMAX=16,CUT7=.018;let OL=[0,0,0,0];
class Grid7{// what stands in a room, seen from above: enough for shadows
 constructor(x0,z0,x1,z1,c=.25){this.x0=x0;this.z0=z0;this.c=c;this.W=Math.ceil((x1-x0)/c)+1;this.H=Math.ceil((z1-z0)/c)+1;this.t=new Float32Array(this.W*this.H).fill(-9);this.l=new Float32Array(this.W*this.H).fill(99)}
 add(b){const{c,W,H}=this,i0=Math.max(0,Math.floor((b[0]-this.x0)/c+.35)),i1=Math.min(W-1,Math.floor((b[3]-this.x0)/c-.35)),k0=Math.max(0,Math.floor((b[2]-this.z0)/c+.35)),k1=Math.min(H-1,Math.floor((b[5]-this.z0)/c-.35)),big=(b[3]-b[0])*(b[5]-b[2]);
  if(b[1]>2.5){if(big>5&&b[1]<5.3)for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++){const j=k*W+i;if(b[1]<this.l[j])this.l[j]=b[1]}return}if(b[4]<.12)return;const a0=Math.min(i0,Math.max(0,Math.round(((b[0]+b[3])/2-this.x0)/c))),a1=Math.max(i1,a0),b0=Math.min(k0,Math.max(0,Math.round(((b[2]+b[5])/2-this.z0)/c))),b1=Math.max(k1,b0);if(big<.004)return;for(let k=b0;k<=Math.min(H-1,b1);k++)for(let i=a0;i<=Math.min(W-1,a1);i++){const j=k*W+i;if(b[4]>this.t[j])this.t[j]=b[4]}}
 top(x,z){const i=Math.round((x-this.x0)/this.c),k=Math.round((z-this.z0)/this.c);return i<0||k<0||i>=this.W||k>=this.H?-9:this.t[k*this.W+i]}
 blocked(ax,ay,az,bx,by,bz){const dx=bx-ax,dy=by-ay,dz=bz-az,l=Math.hypot(dx,dz),n=Math.ceil(l/.34);if(n<2)return 0;let hit=0;for(let s=1;s<n;s++){const f=s/n,x=ax+dx*f,y=ay+dy*f,z=az+dz*f,i=Math.round((x-this.x0)/this.c),k=Math.round((z-this.z0)/this.c);if(i<0||k<0||i>=this.W||k>=this.H)continue;const j=k*this.W+i;if(f*l>.32&&this.t[j]>y+.04){if(++hit>1)return 1}else if(this.l[j]<98&&(ay-this.l[j])*(by-this.l[j])<0&&Math.abs(y-this.l[j])<Math.abs(dy)/n+.05)return 1}return hit?.55:0}
 near(x,y,z,nx,ny,nz){let a=1;if(ny>.5){for(const[e,f]of[[.3,0],[-.3,0],[0,.3],[0,-.3]])if(this.top(x+e,z+f)>y+.2)a*=.86}else for(const s of[.16,.42])if(this.top(x+nx*s,z+nz*s)>y+.05)a*=.8;return a}}
class Shaft7{// the round shaft: floors, parapets, the core and the pylons throw the shadows
 constructor(py){this.py=py}
 blocked(ax,ay,az,bx,by,bz){const dx=bx-ax,dy=by-ay,dz=bz-az;for(const Y of[-10.2,-.2,9.8])if((ay-Y)*(by-Y)<0){const f=(Y-ay)/dy,x=ax+dx*f,z=az+dz*f,r=Math.hypot(x,z);if(r>18&&r<56)return 1}
  const A=dx*dx+dz*dz;if(A>1e-6){const t=Math.max(0,Math.min(1,-(ax*dx+az*dz)/A)),r=Math.hypot(ax+dx*t,az+dz*t);if(r<2.9)return 1;
   for(const a of this.py){const px=Math.cos(a)*24.6-ax,pz=Math.sin(a)*24.6-az,u=(px*dx+pz*dz)/A;if(u<=0||u>=1)continue;const ex=px-dx*u,ez=pz-dz*u;if(ex*ex+ez*ez<.36&&Math.hypot(px,pz)>.95&&Math.hypot(px-dx,pz-dz)>.95)return .8}
   // the parapet
   const B=ax*dx+az*dz,C=ax*ax+az*az-18.04*18.04,D=B*B-A*C;if(D>0){const q=Math.sqrt(D);for(const f of[(-B-q)/A,(-B+q)/A])if(f>.02&&f<.98){const y=ay+dy*f;for(const Y of[-10,0,10])if(y>Y&&y<Y+1.12)return 1}}}return 0}
 near(x,y,z,nx,ny,nz){return 1}}
class Lit7{
 constructor(lamps,o={}){this.m=0;this.n=lamps.length;this.d=new Float32Array(this.n*7);lamps.forEach((l,i)=>this.d.set([l.p[0],l.p[1],l.p[2],l.c[0],l.c[1],l.c[2],Math.max(l.c[0],l.c[1],l.c[2])],i*7));this.amb=o.amb||[.02,.02,.02];this.occ=o.occ;this.scr=o.scr||null;this.vis=new Float32Array(this.n);this.fl=o.floor??0;this.sp=o.wrap??.12}
 pick(b){const d=this.d,S=this.sel||=new Uint16Array(this.n);let m=0;for(let i=0;i<this.n;i++){const k=i*7,x=Math.max(b[0]-d[k],0,d[k]-b[3]),y=Math.max(b[1]-d[k+1],0,d[k+1]-b[4]),z=Math.max(b[2]-d[k+2],0,d[k+2]-b[5]);if(d[k+6]>(x*x+y*y+z*z)*CUT7)S[m++]=i}this.m=m}
 see(x,y,z){const d=this.d,S=this.sel;for(let s=0;s<this.m;s++){const i=S[s],k=i*7,ex=d[k]-x,ey=d[k+1]-y,ez=d[k+2]-z,q=ex*ex+ey*ey+ez*ez;this.vis[i]=d[k+6]<q*CUT7?0:1-this.occ.blocked(x,y,z,d[k],d[k+1],d[k+2])}}
 at(x,y,z,nx,ny,nz,own){const d=this.d,w=this.sp;const S=this.sel;let r=0,g=0,b=0;for(let s=0;s<this.m;s++){const i=S[s],k=i*7,ex=d[k]-x,ey=d[k+1]-y,ez=d[k+2]-z,q=ex*ex+ey*ey+ez*ez,m=d[k+6];if(m<q*CUT7)continue;let c=(ex*nx+ey*ny+ez*nz)/Math.sqrt(q+1e-4);c=(c+w)/(1+w);if(c<=0)continue;const v=own?1-this.occ.blocked(x+nx*.06,y+ny*.06,z+nz*.06,d[k],d[k+1],d[k+2]):this.vis[i];if(v<=0)continue;const e=c*v*Math.max(0,1-q*CUT7/m)/(q+.7);r+=d[k+3]*e;g+=d[k+4]*e;b+=d[k+5]*e}
  let ao=this.occ.near(x,y,z,nx,ny,nz);const f=y-this.fl;if(ny<.5&&f<.5&&f>-.1)ao*=.72+.56*Math.max(0,f);const u=.72+.28*ny,a=this.amb;OL[0]=(r+a[0]*u)*ao;OL[1]=(g+a[1]*u)*ao;OL[2]=(b+a[2]*u)*ao;OL[3]=this.scr?this.scr(x,y,z,nx,ny,nz,this.occ)*ao:0}}
// ---- putting a place together ----
// every lamp that can be seen gives light: its size says how much
function lampsOf(jobs,gain=1){const L=[];for(const[p,m,b]of jobs){const a=MT[p.material];if(a?.q!==1)continue;const w=b[3]-b[0],h=b[4]-b[1],d=b[5]-b[2],s=2*(w*h+h*d+d*w),lg=Math.max(w,h,d),f=p.material==='redLamp'?.5:p.material==='cove'?.45:1,I=(2.2+Math.min(15,s*6.4))*f*gain,n=lg>2.6?3:lg>1.5?2:1,ax=lg===w?0:lg===h?1:2;for(let i=0;i<n;i++){const q=[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2];if(n>1)q[ax]+=((i+.5)/n-.5)*lg;if(h<.12&&b[1]>2)q[1]-=.13;const o=L.find(o=>Math.abs(o.p[0]-q[0])+Math.abs(o.p[1]-q[1])+Math.abs(o.p[2]-q[2])<.75);const c=a.c.map(v=>v/2.72*I/n);if(o){for(let j=0;j<3;j++)o.c[j]=Math.max(o.c[j],c[j])}else L.push({p:q,c})}}return L}
class Buf7{constructor(n=4096){this.v=0;this.k=0;this.cap=n;this.p=new Float32Array(n*3);this.n=new Int8Array(n*4);this.u=new Float32Array(n*2);this.c=new Uint8Array(n*4);this.l=new Uint16Array(n*4);this.m=new Uint8Array(n*4);this.i=new Uint32Array(n*2)}
 room(v,i){if(this.v+v>this.cap){this.cap=Math.max(this.cap*2,this.v+v);for(const[k,s]of[['p',3],['n',4],['u',2],['c',4],['l',4],['m',4]]){const o=this[k],q=new o.constructor(this.cap*s);q.set(o.subarray(0,this.v*s));this[k]=q}}if(this.k+i>this.i.length){const q=new Uint32Array(Math.max(this.i.length*2,this.k+i));q.set(this.i.subarray(0,this.k));this.i=q}}
 geo(sign){const g=new Zt,v=this.v,A=(n,a,s,z)=>g.setAttribute(n,new ee(a.slice(0,v*s),s,z));A('position',this.p,3,false);A('normal',this.n,4,true);A('uv',this.u,2,false);A('gc',this.c,4,true);A('gl',this.l,4,true);A('gk',this.m,4,true);g.setIndex(new ee(this.i.slice(0,this.k),1));g.computeBoundingSphere();return g}}
const FN=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],FA=[[2,1],[2,1],[0,2],[0,2],[0,1],[0,1]];
function*bakery(root,mk,o={}){// root: groups with parts and signs; mk(lamps,bounds) gives the light; gives {solid, glass, faces, screens, live, lit}
 root.updateMatrixWorld(true);const out={solid:new Buf7(o.size||32768),glass:new Buf7(256),faces:[],screens:[],live:[]},list=[];
 const go=(e,x)=>{const m=x.clone().multiply(e.matrix);if(e.userData.live&&e!==root){out.live.push({g:e,m});return}if(e.userData.parts)for(const p of e.userData.parts)list.push([p,m]);if(e.isMesh){if(e.material==='SCREEN')out.screens.push({g:e.geometry,m});else list.push([{g:fromG(e.geometry),material:e.material,matrix:new THREE.Matrix4,uv:e.geometry.userData?.own?[1,1]:null},m])}if(e.userData.sign)out.faces.push({s:e.userData.sign,m});for(const c of e.children)go(c,m)};{const k=root.matrix.clone();root.matrix.identity();go(root,new THREE.Matrix4);root.matrix.copy(k)}
 const C=[0,0,0],box6=(p,m)=>{const b=p.box?[-p.box[0]/2,-p.box[1]/2,-p.box[2]/2,p.box[0]/2,p.box[1]/2,p.box[2]/2]:bnds(p.g),r=[1e9,1e9,1e9,-1e9,-1e9,-1e9],e=m.elements;for(let q=0;q<8;q++){const x=b[q&1?3:0],y=b[q&2?4:1],z=b[q&4?5:2];for(let c=0;c<3;c++){const v=e[c]*x+e[c+4]*y+e[c+8]*z+e[c+12];if(v<r[c])r[c]=v;if(v>r[c+3])r[c+3]=v}}return r};
 let T=performance.now();const tick=()=>performance.now()-T>(o.slice||4),B=out.bounds=[1e9,1e9,1e9,-1e9,-1e9,-1e9],jobs=[];
 for(const[p,x]of list){const m=x.clone().multiply(p.matrix),b=box6(p,m);jobs.push([p,m,b]);for(let c=0;c<3;c++){B[c]=Math.min(B[c],b[c]);B[c+3]=Math.max(B[c+3],b[c+3])}if(tick()){yield;T=performance.now()}}
 out.lamps=(o.lamps||[]).concat(o.noLamps?[]:lampsOf(jobs,o.lampGain));const lit=out.lit=mk(out.lamps,B);if(lit.occ.add)for(const[p,m,b]of jobs)if(p.material!=='glass'&&MT[p.material]?.q!==1)lit.occ.add(b);yield;T=performance.now();
 for(const[p,m,b]of jobs){emit(p.material==='glass'?out.glass:out.solid,p,m,b,MT[p.material]||MT.concrete,lit,o);if(tick()){yield;T=performance.now()}}
 return out}
const NM=new THREE.Matrix3,sPos=new Float32Array(60000),sNor=new Float32Array(60000),sUv=new Float32Array(40000),sIdx=new Uint32Array(120000);
function emit(B,p,m,b,a,lit,o){const e=m.elements,big=Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2]),lamp=a.q===1||a.q===2,scale=TEX[a.l]||1;let P=sPos,N=sNor,U=sUv,I=sIdx,nv=0,ni=0,own=false;
 if(p.box){const[w,h,d]=p.box,H=[w/2,h/2,d/2],ch=p.ch||0,st=a.l===2?.75:o.step||1.25,S=[w,h,d].map(v=>big>1.6&&!lamp?Math.max(1,Math.min(40,Math.ceil(v/st))):1),flat=Math.abs(e[5])>.999&&!ch,skipDown=flat&&b[4]<.03&&b[3]-b[0]>2&&b[5]-b[2]>2,skipUp=flat&&b[1]>3&&(b[3]-b[0])*(b[5]-b[2])>7;const cap=[];
  for(let f=0;f<6;f++){if(f===3&&skipDown||f===2&&skipUp)continue;const n=FN[f],[ua,va]=FA[f],na=f>>1,s=f&1?-1:1,nu=S[ua],nw=S[va],o0=nv;if((ch?0:Math.min(p.box[ua],p.box[va]))<.004&&big>.5&&Math.min(p.box[ua],p.box[va])<.004)continue;
   for(let j=0;j<=nw;j++)for(let i=0;i<=nu;i++){const q=nv*3;P[q+ua]=(i/nu*2-1)*(H[ua]-ch);P[q+va]=(j/nw*2-1)*(H[va]-ch);P[q+na]=s*H[na];N[q]=n[0];N[q+1]=n[1];N[q+2]=n[2];nv++}
   const flip=(na===1?-1:1)*(na===0?-1:1)*s;for(let j=0;j<nw;j++)for(let i=0;i<nu;i++){const A=o0+j*(nu+1)+i,D=A+nu+1;if(flip>0){I[ni++]=A;I[ni++]=A+1;I[ni++]=D;I[ni++]=A+1;I[ni++]=D+1;I[ni++]=D}else{I[ni++]=A;I[ni++]=D;I[ni++]=A+1;I[ni++]=A+1;I[ni++]=D;I[ni++]=D+1}}cap[f]=[o0,nu,nw]}
  if(ch){// the edges: strips between two faces
   const V=(f,su,sv)=>{const[o0,nu,nw]=cap[f];return o0+(sv>0?nw*(nu+1):0)+(su>0?nu:0)},cor=(f,x,y,z)=>{const c=[x,y,z],[ua,va]=FA[f];return V(f,c[ua],c[va])},tri=(i,j,k,x,y,z)=>{const q=(v,c)=>P[v*3+c],ax=q(j,0)-q(i,0),ay=q(j,1)-q(i,1),az=q(j,2)-q(i,2),bx=q(k,0)-q(i,0),by=q(k,1)-q(i,1),bz=q(k,2)-q(i,2),d=(ay*bz-az*by)*x+(az*bx-ax*bz)*y+(ax*by-ay*bx)*z;I[ni++]=i;if(d>0){I[ni++]=j;I[ni++]=k}else{I[ni++]=k;I[ni++]=j}};
   for(const x of[-1,1])for(const y of[-1,1]){const f=x>0?0:1,g=y>0?2:3,A=cor(f,x,y,-1),D=cor(f,x,y,1),E=cor(g,x,y,-1),F=cor(g,x,y,1);tri(A,D,E,x,y,0);tri(D,F,E,x,y,0)}
   for(const x of[-1,1])for(const z of[-1,1]){const f=x>0?0:1,g=z>0?4:5,A=cor(f,x,-1,z),D=cor(f,x,1,z),E=cor(g,x,-1,z),F=cor(g,x,1,z);tri(A,D,E,x,0,z);tri(D,F,E,x,0,z)}
   for(const y of[-1,1])for(const z of[-1,1]){const f=y>0?2:3,g=z>0?4:5,A=cor(f,-1,y,z),D=cor(f,1,y,z),E=cor(g,-1,y,z),F=cor(g,1,y,z);tri(A,D,E,0,y,z);tri(D,F,E,0,y,z)}
   for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])tri(cor(x>0?0:1,x,y,z),cor(y>0?2:3,x,y,z),cor(z>0?4:5,x,y,z),x,y,z)}
 }else{P=p.g.p;N=p.g.n;I=p.g.i;nv=P.length/3;ni=I.length;if(p.uv&&p.g.u){U=p.g.u;own=true}}
 B.room(nv,ni);NM.getNormalMatrix(m);const n9=NM.elements,k=a.n,v0=B.v,small=big<.75,tc=a.c,seed=(Math.abs(Math.round((b[0]*7.3+b[2]*3.1+b[1]*5.7)*10))%50),kind=a.q*50+seed;
 const c0=Math.sqrt(Math.min(4,tc[0])/4)*255,c1=Math.sqrt(Math.min(4,tc[1])/4)*255,c2=Math.sqrt(Math.min(4,tc[2])/4)*255;
 if(lit&&!lamp)lit.pick(b);if(lit&&small&&!lamp)lit.see((b[0]+b[3])/2,(b[1]+b[4])/2+.04,(b[2]+b[5])/2);
 // sheets on round and slanting things: turn by triangle, only for loose triangles; else by point
 const loose=!p.box&&!own&&nv===ni;
 for(let i=0;i<nv;i++){const q=i*3,x=P[q],y=P[q+1],z=P[q+2],X=e[0]*x+e[4]*y+e[8]*z+e[12],Y=e[1]*x+e[5]*y+e[9]*z+e[13],Z=e[2]*x+e[6]*y+e[10]*z+e[14];let nx=n9[0]*N[q]+n9[3]*N[q+1]+n9[6]*N[q+2],ny=n9[1]*N[q]+n9[4]*N[q+1]+n9[7]*N[q+2],nz=n9[2]*N[q]+n9[5]*N[q+1]+n9[8]*N[q+2];const l=1/(Math.hypot(nx,ny,nz)||1);nx*=l;ny*=l;nz*=l;const v=B.v+i,v3=v*3,v4=v*4,v2=v*2;
  B.p[v3]=X;B.p[v3+1]=Y;B.p[v3+2]=Z;B.n[v4]=nx*127;B.n[v4+1]=ny*127;B.n[v4+2]=nz*127;
  if(own){B.u[v2]=U[i*2]*p.uv[0]/scale;B.u[v2+1]=U[i*2+1]*p.uv[1]/scale}else{let ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz);if(loose){const t=i-i%3;const g=(c)=>Math.abs(n9[c]*(N[t*3]+N[t*3+3]+N[t*3+6])+n9[c+3]*(N[t*3+1]+N[t*3+4]+N[t*3+7])+n9[c+6]*(N[t*3+2]+N[t*3+5]+N[t*3+8]));ax=g(0);ay=g(1);az=g(2)}
   if(p.box&&!small&&Math.abs(e[5])<.98){const f=Math.abs(N[q])>.5?0:Math.abs(N[q+1])>.5?1:2;B.u[v2]=(f===0?z:x)/scale;B.u[v2+1]=(f===1?z:y)/scale}else if(ay>=ax&&ay>=az){B.u[v2]=X/scale;B.u[v2+1]=Z/scale}else{// upright: along the wall
    if(p.box){const f=Math.abs(N[q])>.5;B.u[v2]=((f?z:x)+(Math.abs(e[0])>.98?(f?e[14]:e[12]):seed*.37))/scale}else B.u[v2]=(ax>az?Z:X)/scale;B.u[v2+1]=Y/scale}}
  B.c[v4]=c0;B.c[v4+1]=c1;B.c[v4+2]=c2;B.c[v4+3]=255;B.m[v4]=a.l;B.m[v4+1]=a.r*255;B.m[v4+2]=a.m*255;B.m[v4+3]=kind;
  if(lit&&!lamp){lit.at(X,Y,Z,nx,ny,nz,!small);B.l[v4]=Math.sqrt(Math.min(1,OL[0]/LMAX))*65535;B.l[v4+1]=Math.sqrt(Math.min(1,OL[1]/LMAX))*65535;B.l[v4+2]=Math.sqrt(Math.min(1,OL[2]/LMAX))*65535;B.l[v4+3]=Math.sqrt(Math.min(1,OL[3]))*65535}else{B.l[v4]=B.l[v4+1]=B.l[v4+2]=12000;B.l[v4+3]=0}}
 for(let i=0;i<ni;i++)B.i[B.k+i]=I[i]+v0;B.v+=nv;B.k+=ni}
const random=(seed=18)=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},temp=new THREE.Object3D;
function fixture(k,x,y,z,length=1.2,vertical=false,cold=false){
  k.box('darkMetal',x,y,z,length+.18,.16,.25);
  if(vertical){k.box(cold?'coldLamp':'lamp',x,y,z,.16,length,.12);}else{k.box(cold?'coldLamp':'lamp',x,y-.085,z,length,.04,.14);}
}

function railing(k,a,b,y=0){
  for(const h of [.55,1.05])k.beam('metal',[a[0],y+h,a[1]],[b[0],y+h,b[1]],.035);
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(length/1.8));
  for(let i=0;i<=n;i++){const t=i/n;k.cylinder('metal',THREE.MathUtils.lerp(a[0],b[0],t),y+.52,THREE.MathUtils.lerp(a[1],b[1],t),.04,1.04);}
}

function desk(k,x,z,angle=0){(k.spots||=[]).push([x,z,'desk']);// a ministry desk of 1953: typewriter, telephone, trays, a lamp
  const h=Math.abs(Math.sin(x*12.9+z*78.2)*43758.5)%1,g=new Kit;g.bevel('wood',0,.82,0,2,.12,.95);for(const s of[-1,1])g.box('wood',s*.72,.38,0,.46,.76,.82);for(const s of[-1,1])for(let i=0;i<3;i++)g.cylinder('brass',s*.72,.18+i*.23,-.425,.018,.03,Math.PI/2);
  const f=h<.5?1:-1,T=f*-.12;g.box('black',T,.935,-.02,.36,.11,.32);g.box('darkMetal',T,1.0,.07,.34,.05,.16);g.cylinder('bakelite',T,1.045,.13,.028,.42,0,0,Math.PI/2);for(const s of[-1,1])g.cylinder('metal',T+s*.225,1.045,.13,.03,.02,0,0,Math.PI/2);g.box('paper',T,1.13,.145,.21,.17,.004,0,.18);for(let r=0;r<3;r++)g.box('white',T,.965+r*.014,-.155+r*.045,.27,.012,.024);
  const P=f*.62;g.box('bakelite',P,.915,.12,.19,.07,.17);g.cylinder('white',P,.955,.075,.043,.008,-.25);g.beam('bakelite',[P-.1,.985,.16],[P+.1,.985,.16],.016);for(const s of[-1,1])g.cylinder('bakelite',P+s*.1,.965,.16,.028,.04);
  const Q=-f*.66;g.box('darkWood',Q,.90,.08,.3,.03,.38);g.box('paper',Q,.935,.08,.24,.04+h*.05,.32);if(h>.35){g.cylinder('brass',Q+f*.24,.89,.3,.07,.02);g.beam('brass',[Q+f*.24,.89,.3],[Q+f*.24,1.24,.27],.012);g.cylinder('green',Q+f*.24,1.25,.2,.07,.24,0,0,Math.PI/2)}if(h>.62)g.box('red',f*.3,.888,-.25,.16,.018,.22,.3);
  place(k,g,x,0,z,angle+Math.PI)}

function chair(k,x,z,rot=0){
  const base=new Kit(k.m);base.bevel('wicker',0,.425,0,.46,.06,.46);base.bevel('wicker',0,.72,-.21,.46,.46,.05);for(const dx of [-.185,.185]){base.beam('black',[dx,.05,.215],[dx,.40,.175],.022);base.beam('black',[dx,.05,-.225],[dx,.95,-.195],.022);base.beam('black',[dx,.20,-.21],[dx,.20,.20],.015);for(const y of [.60,.94])base.cylinder('brass',dx,y,-.248,.018,.02,Math.PI/2);}
  temp.position.set(x,0,z);temp.rotation.set(0,rot,0);temp.scale.set(1,1,1);temp.updateMatrix();for(const p of base.parts)k.parts.push({...p,matrix:temp.matrix.clone().multiply(p.matrix)});temp.rotation.set(0,0,0);
}

function table(k,x,z,w=2,d=1,surface='wood'){k.bevel(surface,x,.79,z,w,.09,d);for(const dz of [-d*.2,d*.2])k.box('darkMetal',x,.837,z+dz,w-.08,.007,.008);for(const dx of [-w*.4,w*.4]){for(const dz of [-d*.35,d*.35])k.beam('black',[x+dx*.94,.04,z+dz*1.2],[x+dx,.75,z+dz],.028);k.beam('black',[x+dx,.69,z-d*.35],[x+dx,.69,z+d*.35],.025);}k.beam('black',[x-w*.4,.59,z],[x+w*.4,.59,z],.024);}

function shelf(k,x,z,w=2,h=2.2){(k.spots||=[]).push([x,z,'shelf']);for(const dx of [-w/2,w/2])for(const dz of [-.34,.34])k.box('metal',x+dx,h/2,z+dz,.055,h,.055);for(const y of [.15,.8,1.45,2.1])k.box('metal',x,y,z,w,.06,.8);}

function bed(k,x,z){(k.spots||=[]).push([x,z,'bed']);k.box('metal',x,.29,z,1.05,.12,2.15);k.bevel('linen',x,.45,z,1,.24,2);k.box('fabric',x,.61,z+.27,1.03,.08,1.32);k.bevel('white',x,.63,z-.68,.78,.14,.42);for(const dx of [-.45,.45])for(const dz of [-.9,.9])k.box('metal',x+dx,.15,z+dz,.06,.3,.06);}

function pipe(k,x,z,y=3,length=8,r=.14,mat='rust'){k.cylinder(mat,x,y,z,r,length,Math.PI/2);for(let dz=-length/2;dz<=length/2;dz+=2)k.torus('metal',x,y,z+dz,r+.025,.025);}

const stairOpening=Math.asin((SILO.landingHalf+.22)/SILO.stairRadius);
function hasStairGuard(angle){return angle>stairOpening&&angle<STAIR_SWEEP-stairOpening;}
const PARAPET=Object.freeze({half:.13,base:-.06,crown:1});
const PARAPET_TOP=PARAPET.crown+PARAPET.half;
const railRadius=SILO.stairRadius+PARAPET.half-.1;
const BRIDGE_GUARD_START=railRadius+.95;
const guardZ=SILO.landingHalf+PARAPET.half-.1;
const terminalStart=Math.sqrt(SILO.stairColumn**2-SILO.landingHalf**2)-.025;
const NEWEL=Object.freeze({radius:.24,x:SILO.wellRadius-.34,z:SILO.landingHalf+.06});
function section(quality){
  const points=[[PARAPET.half,PARAPET.base]];
  for(let i=0;i<=quality;i++){const a=i*Math.PI/quality;points.push([Math.cos(a)*PARAPET.half,PARAPET.crown+Math.sin(a)*PARAPET.half]);}
  points.push([-PARAPET.half,PARAPET.base]);return points;
}
function parapetGeometry(path,quality=7){
  const shape=section(quality),m=shape.length,position=[],uv=[],index=[];
  let run=0;
  for(let i=0;i<path.length;i++){
    const previous=path[Math.max(0,i-1)],next=path[Math.min(path.length-1,i+1)];
    let dx=next[0]-previous[0],dz=next[2]-previous[2];const length=Math.hypot(dx,dz)||1;dx/=length;dz/=length;
    if(i)run+=Math.hypot(path[i][0]-path[i-1][0],path[i][2]-path[i-1][2]);
    for(const [lateral,height] of shape){position.push(path[i][0]-dz*lateral,path[i][1]+height,path[i][2]+dx*lateral);uv.push(run,height);}
    if(i)for(let j=0;j<m;j++){const a=(i-1)*m+j,b=(i-1)*m+(j+1)%m,c=i*m+j,d=i*m+(j+1)%m;index.push(a,c,b,b,c,d);}
  }
  const last=(path.length-1)*m;
  for(let j=1;j<m-1;j++){index.push(0,j,j+1,last,last+j+1,last+j);}
  let volume=0;
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
    volume+=position[a]*(position[b+1]*position[c+2]-position[b+2]*position[c+1])
      -position[a+1]*(position[b]*position[c+2]-position[b+2]*position[c])
      +position[a+2]*(position[b]*position[c+1]-position[b+1]*position[c]);
  }
  if(volume<0)for(let i=0;i<index.length;i+=3){const swap=index[i+1];index[i+1]=index[i+2];index[i+2]=swap;}
  const geometry=new THREE.BufferGeometry();geometry.userData.own=1;
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(index);geometry.computeVertexNormals();return geometry;
}
const sweepParapet=(k,path,quality=7,material='concrete')=>k.mesh(parapetGeometry(path,quality),material,0,0,0,1,1,1,0,0,0,[1,1]);
function helixPath(from,to,radius,lift=0,density=44){
  const segments=Math.max(2,Math.ceil(Math.abs(to-from)*density)),path=[];
  for(let i=0;i<=segments;i++){
    const a=THREE.MathUtils.lerp(from,to,i/segments);
    path.push([Math.cos(a)*radius,lift+stairStepY(a/STAIR_SWEEP*SILO.stairSteps-.5),Math.sin(a)*radius]);
  }
  return path;
}
const straightPath=(fromX,toX,z,y=0)=>[[fromX,y,z],[toX,y,z]];
function landingPath(side,lift,segments=14){
  const a=stairOpening,z=side*guardZ,end=BRIDGE_GUARD_START;
  const p0=[Math.cos(a)*railRadius,side*Math.sin(a)*railRadius];
  const c1=[p0[0]+Math.sin(a)*.22,p0[1]-side*Math.cos(a)*.22],c2=[end-.62,z],path=[];
  for(let i=0;i<=segments;i++){
    const t=i/segments,u=1-t,at=(p,q,r,s)=>u*u*u*p+3*u*u*t*q+3*u*t*t*r+t*t*t*s;
    const across=at(p0[1],c1[1],c2[1],z);
    path.push([at(p0[0],c1[0],c2[0],end),lift,side>0?Math.max(z,across):Math.min(z,across)]);
  }
  return path;
}
function treadDepth(steps=SILO.stairSteps){
  const climbing=steps*(SILO.stairSteps-2*SILO.stairLandingSteps)/SILO.stairSteps;
  return SILO.levelHeight/climbing+.02;   // 20 mm of overlap: no slot, no coplanar faces
}
function flatTread(k,start,span,y,depth=treadDepth()){
  const end=y===SILO.levelHeight,rotation=end?STAIR_SWEEP:0,side=end?-1:1,edge=SILO.landingHalf+.16;
  let polygon=[];for(const [r,reverse] of [[SILO.stairRadius,false],[SILO.stairColumn,true]])for(let i=0;i<=2;i++){
    const a=start+span*(reverse?1-i/2:i/2)-rotation;polygon.push([Math.cos(a)*r,Math.sin(a)*r]);
  }
  const clipped=[];
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length],da=side*a[1]-edge,db=side*b[1]-edge;
    if(da>=0)clipped.push(a);if((da>=0)!==(db>=0)){const t=da/(da-db);clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  }
  if(clipped.length<3)return;const shape=new THREE.Shape();shape.moveTo(...clipped[0]);for(const p of clipped.slice(1))shape.lineTo(...p);shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1});geometry.rotateX(Math.PI/2);geometry.rotateY(-rotation);k.mesh(geometry,'concrete',0,y,0);
}
function buildStairFlight(k,{steps=SILO.stairSteps,quality=7,density=44}={}){
  const C=SILO.stairColumn,S=SILO.stairRadius,stepAngle=STAIR_SWEEP/steps,depth=treadDepth(steps);
  for(let j=0;j<steps;j++){
    const y=stairStepY((j+1)*SILO.stairSteps/steps-1);
    if(y===0||y===SILO.levelHeight)flatTread(k,j*stepAngle,stepAngle,y,depth);
    else k.arc('concrete',C,S,depth,y-depth,j*stepAngle,stepAngle,2);
  }
  sweepParapet(k,helixPath(stairOpening,STAIR_SWEEP-stairOpening,railRadius,0,density),quality);
  sweepParapet(k,landingPath(1,0),quality);
  sweepParapet(k,landingPath(-1,SILO.levelHeight).map(([x,y,z])=>[x*Math.cos(STAIR_SWEEP)-z*Math.sin(STAIR_SWEEP),y,x*Math.sin(STAIR_SWEEP)+z*Math.cos(STAIR_SWEEP)]),quality);
}
function buildTerminalLanding(k,side){
  const C=SILO.stairColumn,S=SILO.stairRadius;
  sweepParapet(k,straightPath(terminalStart,BRIDGE_GUARD_START,side*guardZ));
}
function buildNewel(k,x,z,height,{collar=PARAPET.crown,slats=26,rings=true}={}){
  const r=NEWEL.radius;
  k.cylinder('concrete',x,height/2,z,r,height);
  k.cylinder('darkMetal',x,collar,z,r+.008,.34);
  if(rings)for(const dy of [-.185,.185])k.cylinder('darkMetal',x,collar+dy,z,r+.035,.045);
  for(let i=0;i<slats;i++){const a=i*TAU/slats;k.box('lamp',x+Math.cos(a)*(r+.022),collar,z+Math.sin(a)*(r+.022),.05,.3,.042,-a);}
}

function hangingSign(root,m,text,position,w,h,ry,ceiling,options={}){
  const sign=addSign(root,text,position,w,h,ry,options),k=new Kit(m);
  const top=(h+.055)/2;
  for(const x of [-w*.36,w*.36]){
    k.beam('darkMetal',[x,top,0],[x,ceiling-position[1],0],.012);
    k.box('metal',x,ceiling-position[1],0,.12,.035,.12);
  }
  sign.add(k.group());sign.userData.mount='ceiling';sign.userData.mountTop=ceiling;return sign;
}
function wallSign(root,m,text,position,w,h,ry,gap=.002,options={}){
  const sign=addSign(root,text,position,w,h,ry,options),k=new Kit(m);
  for(const x of [-w*.37,w*.37])k.box('darkMetal',x,0,-SIGN_DEPTH/2-gap/2,.045,Math.min(h*.65,.18),Math.max(.004,gap));
  sign.add(k.group());sign.userData.mount='wall';return sign;
}
function curvedWallSign(root,m,text,angle,y,radius,w,h,options={}){
  const half=(w+.055)/2,r=Math.sqrt(radius*radius-half*half)-SIGN_DEPTH/2-.006;
  const group=addSign(root,text,[Math.cos(angle)*r,y,Math.sin(angle)*r],w,h,Math.PI*1.5-angle,options),k=new Kit(m);
  for(const x of [-w*.37,w*.37]){
    const gap=Math.sqrt(radius*radius-x*x)-r-SIGN_DEPTH/2;
    k.box('darkMetal',x,0,-SIGN_DEPTH/2-gap/2,.05,Math.min(h*.7,.24),gap+.008);
  }
  group.add(k.group());group.userData.mount='curved-wall';group.userData.wallRadius=radius;return group;
}

function pendant(k,x,y,z,shade='green',cold=false){
  const top=SILO.roomHeight-.05;
  k.cylinder('darkMetal',x,(y+.2+top)/2,z,.012,top-y-.2);k.cylinder('darkMetal',x,top,z,.11,.035);
  k.lathe(shade,x,y,z,[[.33,-.045],[.31,0],[.18,.13],[.09,.2],[0,.18]]);k.cylinder('darkMetal',x,y-.05,z,.34,.035);
  k.cylinder(cold?'coldLamp':'lamp',x,y-.075,z,.27,.018);k.sphere('lamp',x,y-.1,z,.075,.035,.075);
}
function wallGauge(k,x,y,z,r=.16,ry=0){
  const f=new Kit(k.m);f.cylinder('metal',0,0,0,r,.065,Math.PI/2);f.cylinder('paper',0,0,.038,r*.86,.012,Math.PI/2);
  for(let j=0;j<10;j++){const a=-.75*Math.PI+j*Math.PI*1.5/9;f.beam('black',[Math.sin(a)*r*.63,Math.cos(a)*r*.63,.049],[Math.sin(a)*r*.79,Math.cos(a)*r*.79,.049],.005);}
  f.beam('red',[0,0,.053],[r*.43,r*.35,.053],.007);f.cylinder('darkMetal',0,0,.055,.019,.016,Math.PI/2);
  place(k,f,x,y,z,ry);
}
function place(k,source,x,y,z,ry=0){const matrix=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(1,1,1));for(const p of source.parts)k.parts.push({...p,matrix:matrix.clone().multiply(p.matrix)});}
function bookStack(k,x,y,z,seed=1){const rng=random(seed);for(let j=0;j<4;j++){const w=.26+rng()*.12;k.bevel(j%2?'paper':'fabric',x+(rng()-.5)*.055,y+.020+j*.045,z,w,.04,.23,(rng()-.5)*.15);k.box('paper',x,y+.034+j*.045,z+.122,w-.025,.015,.008);}}
function mug(k,x,y,z,color='white'){k.cylinder(color,x,y+.06,z,.067,.12);k.cylinder('black',x,y+.125,z,.052,.006);k.torus(color,x+.071,y+.065,z,.044,.013);}
function deskDressing(k,x,z,seed=0){
  k.bevel('paper',x-.55,.886,z+.03,.36,.012,.27,.08);for(let j=0;j<5;j++)k.box('darkMetal',x-.55,.893,z-.045+j*.035,.24,.001,.003,.08);
  k.cylinder('green',x+.70,.955,z-.19,.058,.15);for(let j=0;j<4;j++)k.cylinder(j%2?'wood':'brass',x+.67+j*.017,1.09,z-.19,.006,.20);
  mug(k,x+.65,.88,z+.18);bookStack(k,x-.68,.90,z-.24,seed);
}
function homeDetails(k,root,x,base,seed){
  for(let row=0;row<3;row++)for(let col=0;col<14;col++){
    const z=base+.65+col*.32;k.bevel('tile',x(8.40),1.22+row*.20,z,.025,.19,.30);
    k.sphere('enamel',x(8.38),1.22+row*.20,z,.025,.072,.105);
  }
  for(const v of [0.15,6.22,11.16]){k.box('wood',x(4.15),2.83,base+v,7.8,.035,.035);}
  k.bevel('wood',x(.55),.76,base+5.7,.5,.32,.26);k.bevel('fabric',x(.55),.80,base+5.545,.34,.15,.016);
  for(let j=0;j<7;j++)k.box('darkMetal',x(.55)-.14+j*.046,.8,base+5.528,.016,.12,.014);
  for(const dx of [-.15,.15])k.cylinder('brass',x(.55)+dx,.664,base+5.52,.022,.019,Math.PI/2);
  k.bevel('enamel',x(7.7),1.27,base+4.55,.59,.35,.43);k.box('metal',x(7.7),1.24,base+4.32,.23,.035,.02);
  bookStack(k,x(2.4),.848,base+4.18,seed);mug(k,x(4.3),.84,base+2.35);
  k.box('rug',x(3.4),.024,base+8.48,1.6,.023,2.75);
  for(const edge of [-1,1])for(let j=0;j<24;j++)k.box('linen',x(3.4)-.76+j*.066,.027,base+8.48+edge*1.4,.019,.01,.095);
  for(const v of [7.2,9.6]){k.box('wood',x(5.38),1.65,base+v,.32,.065,1.28);bookStack(k,x(5.37),1.71,base+v,seed+v);}
  const artwork=addSign(root,'HOME\nDEFENCE',[x(4.2),2.18,base+.095],.63,.84,0,{background:'#8b8168',color:'#302f29',font:'bold 66px Georgia',glow:0});
  artwork.userData.environmentDetail='framed household copy';
  for(const v of [6.65,10.76]){k.box('metal',x(7.1),2.32,base+v,1.5,.03,.05);for(let j=0;j<6;j++)k.cylinder('metal',x(7.1)-.64+j*.25,2.08,base+v,.009,.45);}
  k.bevel('linen',x(7.35),1.82,base+6.72,.5,.68,.07);
}

function dressRoom(k,root,type,level,wing){
  const lightPoints=[],warm=level<18?'enamel':level>36?'rust':'green';
  for(const side of (type==='vault'?[]:[-1,1])){
    const x=side*9.6;
    for(const z of [2.2,8.5,15,21.8]){
      k.bevel(warm,x,2.14,z,.23,.65,.56);k.box('black',x-side*.13,2.14,z,.01,.42,.35);
      for(const y of [1.91,2.36])for(const dz of [-.2,.2])k.sphere('metal',x-side*.14,y,z+dz,.016);
      for(const yy of [3.5,3.8])k.cylinder('metal',x-side*.09,yy,z,.052,.7,Math.PI/2);
    }
    k.box('darkMetal',side*8.75,5.15,12,.38,.065,23.5);
    for(const z of [2,7,12,17,22]){k.box('metal',side*9.25,5.10,z,1.3,.065,.10);k.box('metal',side*9.83,4.95,z,.075,.36,.16);}
    for(let z=.8;z<24;z+=.7)k.box('metal',side*8.75,5.24,z,.42,.018,.025);
    for(const dx of [-.1,0,.1])k.cylinder('black',side*8.75+dx,5.22,12,.028,23.5,Math.PI/2);
  }
  for(const z of [3.4,10.4,17.4,22.6]){
    if(type==='vault'){lightPoints.push({position:[0,4.3,z],color:0xbcd6d8,intensity:78});continue;}
    if(type!=='residential'){pendant(k,0,4.35,z,level>36?'rust':'green',type==='medical'||type==='it');lightPoints.push({position:[0,4.15,z],color:type==='medical'?0xd7e5d9:type==='it'?0xc8dcd3:0xf5d8ad,intensity:110});}
  }
  if(type==='residential'){
    for(const s of [-1,1])for(const row of [0,1]){
      const base=1+row*11.4;homeDetails(k,root,u=>s*(1.5+u),base,level*100+row+wing*11);
      lightPoints.push({position:[s*5.1,2.88,base+3.5],color:level<18?0xffdeb3:0xe7cd9b,intensity:65},{position:[s*4.5,2.88,base+8.7],color:0xe8d5b3,intensity:48});
    }
    lightPoints.push({position:[0,3.1,7],color:0xc5d3bd,intensity:40},{position:[0,3.1,19],color:0xc5d3bd,intensity:40});
  }
  if(['office','judicial'].includes(type)){
    for(const s of [-1,1])for(let z=2;z<24;z+=.23)k.box('wood',s*9.84,1.7,z,.04,3.25,.12);
    for(const s of [-1,1]){k.portal('concrete',s*6.5,0,23.69,4.2,4.65,.28,0,.75,.18);for(let j=0;j<8;j++)k.box('brass',s*6.5-1.65+j*.47,1.1,23.51,.035,1.8,.035);}
    const deskZ=18,deskTop=.97;
    bookStack(k,.65,deskTop+.02,deskZ,level);k.box('fabric',-.05,deskTop+.0125,deskZ,1.04,.025,.64);mug(k,1.5,deskTop,deskZ+.35);
    wallGauge(k,-7.6,3.5,23.68,.38,Math.PI);
  }
  if(['it','surveillance','janitorial','sheriff'].includes(type)){
    const desks=type==='sheriff'?[6,10]:[];
    for(const z of desks)for(const x of (type==='sheriff'?[-6,-2]:[-5,0,5]))deskDressing(k,x,z,level+z+x);
    for(const s of [-1,1])for(const z of [5,11,17,22]){
      for(let j=0;j<10;j++)k.box('darkMetal',s*9.79,3.2+j*.075,z,.035,.037,1.36);
      k.bevel('green',s*9.77,.49,z,.10,.75,.68);
      wallGauge(k,s*9.65,1.16,z,.13,s>0?-Math.PI/2:Math.PI/2);
    }
  }
  if(type==='medical'){
    for(const x of [-7.4,7.4])for(const z of [5,10,15,20]){
      k.bevel('white',x,.83,z-.82,1.07,.40,.075);
      for(const dx of [-.53,.53]){k.beam('metal',[x+dx,.71,z-.45],[x+dx,.71,z+.65],.018);k.cylinder('black',x+dx,.09,z+.78,.055,.045,Math.PI/2);}
      k.bevel('enamel',x+(x<0?-.9:.9),.72,z-.6,.47,.60,.5);mug(k,x+(x<0?-.9:.9),1.025,z-.55);
      k.cylinder('metal',x,2.87,z+1.5,.023,3.7,0,0,Math.PI/2);for(let j=0;j<11;j++)k.torus('metal',x-1.5+j*.3,2.8,z+1.5,.043,.008,0,Math.PI/2);
      addSign(root,`BED ${x<0?'A':'B'}${Math.round(z/5)}`,[x,1.08,z-.875],.35,.10,Math.PI,{glow:.12,font:'bold 52px Arial'});
    }
    for(const x of [-2,2])for(let j=0;j<8;j++){k.cylinder('white',x-.44+j*.13,1.71,22.8,.039,.15);k.cylinder('blue',x-.44+j*.13,1.796,22.8,.041,.027);}
  }
  if(['mechanical','workshop','water','utility','recycling'].includes(type)){
    for(const s of [-1,1])for(const z of [3.5,10.5,17.5]){
      const x=s*9.27;k.cylinder('rust',x,2.7,z,.19,4.8);for(const y of [.42,1.7,3.65,4.6]){k.torus('metal',x,y,z,.228,.03,Math.PI/2);for(let j=0;j<6;j++){const a=j*Math.PI/3;k.cylinder('brass',x+Math.cos(a)*.224,y,z+Math.sin(a)*.224,.019,.09);}}
      k.beam('metal',[x,1.5,z],[x-s*.31,1.5,z],.043);k.torus('red',x-s*.36,1.5,z,.23,.025,0,Math.PI/2);for(let j=0;j<5;j++){const a=j*Math.PI*2/5;k.beam('red',[x-s*.36,1.5,z],[x-s*.36,1.5+Math.cos(a)*.21,z+Math.sin(a)*.21],.015);}
      wallGauge(k,x-s*.28,2.25,z,.19,s>0?-Math.PI/2:Math.PI/2);
    }
    addSign(root,'ISOLATE BEFORE MAINTENANCE',[9.79,2.9,8],2.2,.31,-Math.PI/2,{background:'#b39a5d',color:'#292b27',glow:.08});
  }
  if(['supply','porter','school'].includes(type)){
    for(const side of [-1,1])for(const z of [5,11,17,22]){
      k.bevel('wood',side*9.25,1.35,z,.45,2.5,1.6);
      for(let y=.4;y<2.5;y+=.42)for(let j=0;j<6;j++)k.bevel(j%3===0?'paper':j%3===1?'fabric':'red',side*9.0,y,z-.62+j*.24,.33,.3,.19);
    }
    if(type==='porter')for(let i=0;i<12;i++){k.box('paper',-7.3+i*.58,1.46,6,.38,.045,.23);}
  }
  if(type==='bar'){
    for(const z of [6,12,18]){pendant(k,4,2.7,z,'ochre');mug(k,3.5,.84,z);mug(k,4.5,.84,z);lightPoints.push({position:[4,2.55,z],color:0xffba70,intensity:42});}
    for(let z=5;z<21;z+=.6){k.cylinder('glass',-5,1.51,z,.07,.20);k.torus('metal',-5,1.62,z,.071,.008,Math.PI/2);}
  }
  if(['park','farm'].includes(type)){
    for(const s of [-1,1])for(const z of [2,10,18]){
      k.cylinder('wood',s*9.1,.73,z,.21,.6);k.torus('metal',s*9.1,.51,z,.215,.025,Math.PI/2);k.torus('metal',s*9.1,.96,z,.215,.025,Math.PI/2);
      k.beam('wood',[s*9.1,.4,z],[s*9.1,1.5,z+.16],.021);k.bevel('metal',s*9.1,.37,z,.16,.27,.035);
    }
  }
  if(type==='laundry')for(const s of [-1,1])for(const z of [6,10,14,18,22]){
    for(let j=0;j<7;j++)k.box('darkMetal',s*7-.75+j*.25,1.2,z-.795,.04,.17,.017);
    k.cylinder('brass',s*7-.8,1.31,z-.806,.046,.035,Math.PI/2);k.bevel('paper',s*7+.25,1.32,z-.81,.33,.10,.008);
  }
  for(const z of [4,12,20])for(const x of [-9.72,9.72]){
    k.box('darkMetal',x,.006,z,.24,.01,1.25);for(let j=0;j<9;j++)k.box('metal',x,.014,z-.55+j*.14,.20,.007,.042);
  }
  root.userData.lightPoints=lightPoints;root.userData.detailRevision=2;
}
function dressCafeteria(k,root,tables={}){
  const rows=tables.rows||[12.8,17,22,27,32],columns=tables.columns||[-11,-5,2,9],clear=tables.clear||null;
  for(const s of [-1,1])for(const z of [12,20,28,36]){
    for(let j=0;j<7;j++)k.box('darkConcrete',s*(17.2+j*.07),4.2,z,.035,7.7,.78);
    k.bevel('wood',s*17.54,1.0,z,.22,.075,3.0);for(const dz of [-1.12,1.12])k.box('metal',s*17.65,.68,z+dz,.1,.64,.08);
  }
  for(let x=-16;x<=16;x+=4)k.box('brass',x,.006,24,.016,.009,28);
  for(const z of [11,19,27,35])k.box('brass',0,.007,z,35,.009,.016);
  for(const x of [-15.8,-12.5,-9.2]){
    for(let j=0;j<3;j++){k.bevel('metal',x-.95+j*.9,1.53,7,.72,.075,.95);k.bevel('black',x-.95+j*.9,1.566,7,.6,.015,.78);}
    for(const dx of [-1.3,1.3])k.cylinder('metal',x+dx,1.9,7,.018,.8);
    k.box('glass',x,2.14,7,2.65,.018,1.32);pendant(k,x,3.0,7,'ochre');
  }
  k.bevel('enamel',-6.1,1.74,7,.65,1.12,.65);wallGauge(k,-6.1,1.99,7.36,.10);
  for(const dx of [-.18,.18]){k.beam('metal',[-6.1+dx,1.55,7.3],[-6.1+dx,1.55,7.49],.025);k.cylinder('black',-6.1+dx,1.6,7.51,.026,.09);}
  for(const z of rows)for(const x of columns){
    if(clear&&x===clear[0]&&z===clear[1])continue;
    k.bevel('metal',x,.85,z,.3,.038,.2);for(let j=0;j<6;j++)k.box('paper',x,.8755+j*.013,z,.19,.013,.11);mug(k,x+1.15,.837,z-.27);
  }
  hangingSign(root,k.m,'RETURN TRAYS',[0,3.0,9.83],2.3,.3,0,8.3,{glow:.1});
  root.userData.detailRevision=2;
}
const REPAIR_COUNTER=Object.freeze({x:6.52,z:6.35,surface:.835,top:.855,clear:.30});

function dressBazaar(k,root){
  for(const side of [-1,1])for(let row=0;row<3;row++){
    const z=4.5+row*6.55,x=side*6.6,front=side*3.3,ry=side===1?-Math.PI/2:Math.PI/2;
    for(let j=0;j<14;j++){const zz=z-2.56+j*.395;k.bevel(row%2?'rug':'fabric',front-side*.7,3.15,zz,.66,.2,.37);}
    for(const dz of [-1.3,1.3])k.box('darkMetal',front,1.48,z+dz,.075,2.9,.075);
    k.bevel('enamel',side*8.83,1.0,z-1.7,.80,.3,.50);wallGauge(k,side*8.83,1.24,z-1.96,.14,Math.PI);
    for(let j=0;j<3;j++){
      const xx=x-1.3+j*1.25;
      if(Math.abs(xx-REPAIR_COUNTER.x)<.535+REPAIR_COUNTER.clear
        &&Math.abs(z+1.85-REPAIR_COUNTER.z)<.38+REPAIR_COUNTER.clear)continue;
      k.bevel('wood',xx,.92,z+1.85,1.07,.19,.76);for(let n=0;n<5;n++)k.box('wood',xx-.42+n*.21,1.01,z+2.22,.06,.2,.035);
    }
    for(let j=0;j<8;j++){const zz=z-2.0+j*.48;k.cylinder('enamel',side*9.21,1.07,zz,.09,.24);k.cylinder('brass',side*9.21,1.20,zz,.095,.025);}
    wallSign(root,k.m,row===0?'RATION BOOKS':row===1?'REPAIR & REUSE':'TELEGRAMS',[front-side*.207,1.64,z-2.05],.87,.27,ry,.002,{background:'#c2b994',color:'#363c31',glow:.05});
  }
  for(const z of [1.2,7.8,14.4,21])k.portal('concrete',0,0,z,5.65,7.85,.20,0,1.0,.14);
  root.userData.detailRevision=2;
}

function dressWorkshop(k,root){
  for(const side of [-1,1])for(const z of [6,13,20]){
    const x=side*6.5;
    k.bevel('darkMetal',x,1.34,z,.89,.83,.73);
    k.bevel('green',x,1.37,z-.39,.81,.69,.09);
    k.portal('black',x,1.13,z-.455,.53,.41,.04,0,.075,.04);
    k.bevel('screen',x,1.34,z-.443,.48,.35,.025);
    for(const y of [1.16,1.29,1.42])k.cylinder('brass',x+.32,y,z-.46,.038,.07,Math.PI/2);
    for(let j=0;j<8;j++)k.box('black',x-.26+j*.074,1.81,z,.026,.02,.38);
    k.bevel('pale',x+1.07,1.08,z-.02,.77,.43,.52);
    k.bevel('black',x+.95,1.1,z-.3,.35,.25,.028);
    for(let j=0;j<6;j++)k.box('indicator',x+.81+j*.05,1.09+Math.sin(j*1.6)*.06,z-.321,.036,.022,.004);
    for(const dx of [1.28,1.39])for(const y of [1.01,1.17])k.cylinder('metal',x+dx,y,z-.32,.026,.04,Math.PI/2);
    k.cylinder('darkMetal',x-1.22,.86,z+.36,.17,.06);
    k.beam('metal',[x-1.22,.9,z+.36],[x-1.08,1.63,z+.35],.022);
    k.beam('metal',[x-1.08,1.63,z+.35],[x-.52,1.99,z+.2],.022);
    for(const p of [[x-1.08,1.63,z+.35],[x-.52,1.99,z+.2]])k.sphere('brass',...p,.05);
    k.sphere('green',x-.5,1.94,z+.14,.2,.12,.22);k.sphere('lamp',x-.5,1.87,z+.14,.15,.035,.17);
    for(let j=0;j<8;j++)k.torus('brass',x-.5,.91,z+.4+j*.013,.13,.012,Math.PI/2);
    k.beam('darkMetal',[x+.42,.91,z-.15],[x+.67,.93,z+.28],.045);
    k.beam('metal',[x+.67,.93,z+.28],[x+.82,.93,z+.53],.014);
    const points=[new THREE.Vector3(x+.3,1.09,z-.29),new THREE.Vector3(x+.5,.88,z-.6),new THREE.Vector3(x-.4,.79,z-.72),new THREE.Vector3(x-.8,.87,z-.1)];
    const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),18,.013,5,false),wire=new THREE.Mesh(g,k.m.black);wire.userData.ownedGeometry=true;root.add(wire);
    k.bevel('metal',x-1.2,.88,z-.2,.54,.035,.52);
    for(let j=0;j<7;j++)k.cylinder('brass',x-1.4+j*.059,.92,z-.15,.021,.08);
    addSign(root,'REPAIR / RETURN',[x,2.45,z+.65],1.9,.24,Math.PI,{background:'#473d2e',color:'#c9c1a2'});
    k.box('wood',side*9.3,1.95,z,.08,1.6,2.7);
    for(let j=0;j<8;j++){
      const zz=z-1.05+j*.3;k.cylinder('darkMetal',side*9.2,1.83,zz,.028,.55);
      if(j%2)k.beam('metal',[side*9.12,2.13,zz-.075],[side*9.12,2.13,zz+.075],.052);
      else k.torus('metal',side*9.15,2.13,zz,.065,.016,0,Math.PI/2);
    }
  }
  for(const x of [-7.8,7.8]){
    k.box('metal',x,4.38,12,.45,.18,22);
    for(let z=1.5;z<23;z+=.45)k.box('darkMetal',x,4.51,z,.58,.035,.035);
    for(const dx of [-.13,0,.13])k.cylinder('black',x+dx,4.53,12,.034,22,Math.PI/2);
  }
}

function buildCafeteriaCeiling(m){
  const k=new Kit(m),root=new THREE.Group();root.name='cafeteria-petal-ceiling';
  const rounded=(p,w,d,r)=>{const x=-w/2,z=-d/2;p.moveTo(x+r,z);p.lineTo(x+w-r,z);p.quadraticCurveTo(x+w,z,x+w,z+r);p.lineTo(x+w,z+d-r);p.quadraticCurveTo(x+w,z+d,x+w-r,z+d);p.lineTo(x+r,z+d);p.quadraticCurveTo(x,z+d,x,z+d-r);p.lineTo(x,z+r);p.quadraticCurveTo(x,z,x+r,z);};
  for(const [w,d,r,y,depth] of [[35,29,5.7,8.03,.30],[33.5,27.5,5.4,7.80,.26],[31.9,25.9,5.1,7.57,.22]]){
    const shape=new THREE.Shape(),hole=new THREE.Path();rounded(shape,w,d,r);rounded(hole,w-.58,d-.58,r-.29);shape.holes.push(hole);
    const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.07,bevelThickness:.06,bevelSegments:3,curveSegments:16,steps:1});g.rotateX(Math.PI/2);k.mesh(g,'concrete',0,y,24);
  }
  k.cylinder('darkConcrete',0,7.45,24,12.5,.32);k.cylinder('concrete',0,7.20,24,2.13,.18);
  k.cylinder('coldLamp',0,7.094,24,1.82,.035);
  const petal=new THREE.Shape();petal.moveTo(2.55,-.19);
  petal.bezierCurveTo(4.4,-.44,8.6,-1.90,10.5,-1.47);petal.bezierCurveTo(12.1,-1.15,12.1,1.15,10.5,1.47);petal.bezierCurveTo(8.6,1.90,4.4,.44,2.55,.19);petal.quadraticCurveTo(2.25,0,2.55,-.19);
  const geometry=new THREE.ExtrudeGeometry(petal,{depth:.045,bevelEnabled:true,bevelThickness:.025,bevelSize:.04,bevelSegments:3,curveSegments:18,steps:1});geometry.rotateX(Math.PI/2);
  for(let i=0;i<16;i++)k.mesh(geometry,'lamp',0,7.10,24,1,1,1,0,i*Math.PI/8);
  for(const [r,y,t] of [[2.14,7.1,.075],[12.13,7.12,.12],[12.58,7.34,.12]])k.torus('concrete',0,y,24,r,t,Math.PI/2);
  for(const x of [-15,15])for(const z of [14,24,34]){k.bevel('darkMetal',x,7.99,z,.80,.17,2.6);k.bevel('lamp',x,7.88,z,.46,.025,2.13);}
  root.add(k.group());root.userData.petals=16;return root;
}

function repairDrop(k){
  const {x,z,surface,top}=REPAIR_COUNTER;
  k.bevel('linen',x,(surface+top)/2,z,.52,top-surface,.34);
  k.box('ochre',x+.185,top+.006,z-.085,.075,.012,.05);              // the repair ticket
  k.cylinder('brass',x-.205,top+.017,z+.055,.019,.034);             // a loupe, stood on end
  k.torus('brass',x-.205,top+.035,z+.055,.018,.004,0);
  for(let i=0;i<4;i++)k.cylinder('darkMetal',x-.115+i*.032,top+.005,z+.105,.005,.01);   // spare pins
  k.cylinder('fabric',x+.02,top+.04,z+.30,.038,.34,Math.PI/2);
}
function buildBazaar(m){
  const root=new THREE.Group(),k=new Kit(m),solids=[],floors=[],lightPoints=[];
  const box=(mat,x,y,z,w,h,d,solid=true)=>{k.box(mat,x,y,z,w,h,d);if(solid)solids.push({x,z,w,d,y0:y-h/2,y1:y+h/2});};
  const floor=(x,z,w,d,y=0)=>{box('floor',x,y-.15,z,w,.3,d,false);floors.push({x,z,w,d,y});};
  const label=(t,x,y,z,w=2.6,ry=Math.PI)=>addSign(root,t,[x,y,z],w,.34,ry);
  floor(0,12,20,24);box('darkConcrete',0,9.1,12,20,.28,24,false);
  for(const side of [-1,1]){
    box('darkConcrete',side*10.1,4.5,12,.2,9,24);
    box('darkConcrete',side*5.78,4.5,24.12,8.45,9,.24);
    box('darkConcrete',side*6,4.5,0,8,9,.24);
  }
  box('darkConcrete',0,6.5,24.12,3.1,5,.24);
  const stores=['BAKERY','GREENGROCER','WIRELESS REPAIRS','DRAPER','IRONMONGER','PAWNBROKER'];
  const rng=random(10018);
  for(const side of [-1,1])for(let row=0;row<3;row++){
    const z=4.5+row*6.55,cx=side*6.6,front=side*3.3,ry=side===1?-Math.PI/2:Math.PI/2;
    const n=(side===1?3:0)+row,name=stores[n];
    box('pale',cx,1.8,z-2.85,6.6,3.6,.2);box('pale',cx,1.8,z+2.85,6.6,3.6,.2);
    box('pale',front,1.8,z-2.02,.36,3.6,1.55);box('pale',front,1.8,z+2.02,.36,3.6,1.55);
    box('pale',front,3.26,z,.36,.68,2.5);k.portal('concrete',front,0,z,2.5,2.93,.5,ry,.4,.2);
    k.slab('concrete',side*3.45,3.65,z,2.25,6.12,.44,.48);
    for(let j=0;j<5;j++)k.bevel('darkConcrete',side*2.29,3.48+j*.09,z,.07,.034,5.45);
    box('concrete',front,5.9,z,.45,4,5.65);
    for(const dz of [-1.4,1.4]){
      k.portal('darkConcrete',front-side*.27,4.45,z+dz,1.72,2.45,.22,ry,.36,.12);
      k.box('window',front-side*.23,5.67,z+dz,.02,2.4,1.68);
      k.box('darkMetal',front-side*.31,5.66,z+dz,.055,2.15,.05);
    }
    for(const dz of [-2.55,2.55]){
      k.cylinder('metal',front-side*.4,3.7,z+dz,.045,7.4);
      for(const y of [1.5,3.1,5.2])k.torus('rust',front-side*.4,y,z+dz,.068,.018,Math.PI/2);
    }
    wallSign(root,m,name,[front-side*.277,3.32,z],2.3,.34,ry,.07);fixture(k,front-side*.6,3.38,z,1.7,false,true);
    lightPoints.push({position:[side*2.2,2.8,z],color:n===0||n===4?0xffab68:0xb7d2c9,intensity:70});
    const counterZ=z+1.85;
    table(k,cx,counterZ,4.3,1.1);solids.push({x:cx,z:counterZ,w:4.3,d:1.1,y0:0,y1:.9});
    shelf(k,side*8.9,z-1.7,1.25,2.2);
    if(n===0||n===1){
      for(let tray=0;tray<3;tray++){
        const x=cx-1.4+tray*1.3;k.bevel('metal',x,.87,counterZ,1.17,.09,.82);
        for(let j=0;j<9;j++){const xx=x+(j%3-1)*.3,zz=counterZ+(Math.floor(j/3)-1)*.25;k.sphere(n===0?'bread':'leafLight',xx,1.02,zz,n===0?.17:.11,.11,.1);}
      }
      for(const dz of [-.9,.9]){k.cylinder('darkMetal',side*2.5,3.1,z+dz,.018,1.1);k.sphere('red',side*2.5,2.57,z+dz,.27,.2,.27);k.cylinder('redLamp',side*2.5,2.49,z+dz,.23,.018);}
    }else if(n===2||n===5){
      for(let i=0;i<7;i++){const x=cx-1.7+i*.53;k.bevel(i%2?'green':'metal',x,1.01,counterZ,.43,.25,.42);for(let j=0;j<3;j++)k.cylinder('brass',x-.13+j*.13,1.16,counterZ,.022,.07);}
      for(let i=0;i<5;i++)k.torus('rust',cx-1.1+i*.52,1.1,counterZ-.3,.14,.024,Math.PI/2);
    }else if(n===3){
      for(let i=0;i<7;i++){if(i===3&&side===1&&row===0)continue;const x=cx-1.55+i*.49;k.bevel(i%3===0?'blue':i%3===1?'fabric':'linen',x,.96,counterZ,.44,.27,.85);}
      if(side===1&&row===0)repairDrop(k);
      k.beam('metal',[side*8.3,2.45,z-2.3],[side*8.3,2.45,z+1.1],.025);
      for(let i=0;i<7;i++)k.bevel(i%2?'linen':'fabric',side*8.3,1.85,z-2+i*.42,.6,1.1,.11);
    }else{
      for(let i=0;i<8;i++){const x=cx-1.65+i*.47;k.cylinder('metal',x,1.08,counterZ,.15,.38);k.torus('metal',x,1.29,counterZ,.17,.025,Math.PI/2);k.beam('brass',[x,1.32,counterZ],[x,1.6,counterZ],.019);}
    }
    const banner=wallSign(root,m,'CORONATION\nDAY',[front-side*.277,5.5,z+2.2],.6,2.2,ry,.027,{color:'#c3ab7c',background:n%2?'#254b4b':'#6b3427',font:'bold 70px Georgia',border:true});
    void banner;
  }
  hangingSign(root,m,'THE HIGH STREET',[0,4.1,.3],4.7,.5,0,8.95);
  hangingSign(root,m,'SERVICE GALLERY  ↔',[0,3.7,23.88],2.85,.34,Math.PI,4.0);
  for(const z of [3,9.5,16,22]){
    k.beam('darkMetal',[-3,6.7,z],[3,6.7,z+.7],.018);
    for(let j=0;j<9;j++){
      const x=-2.7+j*.65,top=6.7-.35*Math.sin(j/8*Math.PI),geom=new THREE.BufferGeometry();
      geom.setAttribute('position',new THREE.Float32BufferAttribute([x,top,z,x+.45,top,z+.07,x+.25,top-.7,z+.05],3));geom.computeVertexNormals();
      k.mesh(geom,j%3===0?'navy':j%3===1?'white':'red');k.mesh(geom,j%3===0?'navy':j%3===1?'white':'red',0,0,.012);
    }
  }
  for(const x of [-2.12,2.12])for(let z=1;z<24;z+=.26)k.box('darkMetal',x,.018,z,.2,.02,.09);
  for(const x of [-9.6,9.6])pipe(k,x,12,8.5,23,.18,'rust');
  dressBazaar(k,root);root.add(k.group());root.userData={...root.userData,solids,floors,interactions:[],animated:[],type:'bazaar',lightPoints};return root;
}

const RANGE = Object.freeze({
  x: 26, z: 13, width: 16, depth: 22,      // x 18..34, z 2..24
  door: 24,                                 // the wall it shares with the station
  line: 20.5,                               // where the shooter stands
  targets: 7.5,                             // where the targets hang
  backstop: 3.2,
  height: 4.7,
});
const LONG = ['rifle', 'shotgun', 'sniper', 'smg'];

function buildGunRange(m) {
  const root = new THREE.Group();
  root.name = 'sheriff-gun-range';
  const k = new Kit(m), solids = [], floors = [], interactions = [], targets = [];
  const box = (mat, x, y, z, w, h, d, solid = true) => {
    k.box(mat, x, y, z, w, h, d);
    if (solid) solids.push({ x, z, w, d, y0: y - h / 2, y1: y + h / 2 });
  };
  const { x: cx, z: cz, width, depth, height } = RANGE;
  k.box('floor', cx, -.2, cz, width, .4, depth);
  floors.push({ x: cx, z: cz, w: width, d: depth, y: 0 });
  box('darkConcrete', cx, height + .2, cz, width, .4, depth, false);          // ceiling
  box('pale', cx - width / 2, height / 2, cz, .3, height, depth);             // west
  box('pale', cx + width / 2, height / 2, cz, .3, height, depth);             // east
  box('pale', cx, height / 2, cz - depth / 2, width, height, .3);             // far end, behind the backstop
  for (const side of [-1, 1]) box('pale', cx + side * 3.15, height / 2, RANGE.door, 9.7, height, .3);
  box('pale', cx, height - .55, RANGE.door, 2.6, 1.1, .3);
  addSign(root, 'RANGE', [cx, 3.42, RANGE.door - .17], 2.2, .42, Math.PI);
  const bs = RANGE.backstop;
  k.bevel('darkMetal', cx, 1.55, bs, width - .8, 3.1, .35, 0);
  for (let i = 0; i < 9; i++) k.beam('rust', [cx - width / 2 + .9 + i * 1.7, .1, bs + .3], [cx - width / 2 + .9 + i * 1.7, 3.05, bs + .12], .045);
  box('soil', cx, .55, bs + .75, width - .8, 1.1, 1.2);
  k.bevel('darkMetal', cx, 1.18, bs + 1.35, width - .8, .12, .5);
  addSign(root, 'NO ENTRY BEYOND THIS LINE', [cx, 3.35, bs + .2], 5.2, .4, 0);
  const lanes = [-6, -2, 2, 6].map(dx => cx + dx);
  for (const x of [cx - 4, cx, cx + 4]) box('pale', x, .8, RANGE.line - 1.9, .1, 1.6, 4.6);
  for (let i = 0; i < lanes.length; i++) {
    const x = lanes[i];
    box('green', x, .45, RANGE.line, 2.4, .9, .72);
    k.bevel('metal', x, .93, RANGE.line, 2.5, .08, .8);
    k.box('darkMetal', x, .9, RANGE.line - .42, 2.5, .05, .04);
    for (const dx of [-.5, .5]) k.cylinder('rust', x + dx, 1.03, RANGE.line - .12, .055, .5, 0, 0, Math.PI / 2);
    k.bevel('darkMetal', x + .85, .99, RANGE.line + .1, .5, .05, .34);
    addSign(root, `LANE ${i + 1}`, [x, 2.55, RANGE.line - .1], 1.15, .3, 0);
  }
  for (let i = 0; i < lanes.length; i++) {
    const x = lanes[i], z = RANGE.targets;
    k.beam('darkMetal', [x - 1.05, 0, z], [x - 1.05, 2.9, z], .045);
    k.beam('darkMetal', [x + 1.05, 0, z], [x + 1.05, 2.9, z], .045);
    k.beam('darkMetal', [x - 1.05, 2.85, z], [x + 1.05, 2.85, z], .04);

    const paper = new THREE.Mesh(new THREE.PlaneGeometry(.62, 1.28), 'paper');
    paper.position.set(x, 1.72, z + .02);
    paper.userData.ownedGeometry = paper.userData.ownedMaterial = true;
    root.add(paper);
    const figure = new THREE.Mesh(new THREE.PlaneGeometry(.42, .96), 'black');
    figure.position.set(x, 1.78, z + .035);
    figure.userData.ownedGeometry = figure.userData.ownedMaterial = true;
    root.add(figure);

    const plate = new THREE.Group();
    plate.position.set(x, 1.05, z - .35);
    const pk = new Kit(m);
    pk.cylinder('metal', 0, 0, 0, .21, .035, Math.PI / 2);
    pk.torus('darkMetal', 0, 0, .02, .215, .02, Math.PI / 2);
    plate.add(pk.group());
    root.add(plate);
    k.beam('darkMetal', [x, 0, z - .35], [x, .84, z - .35], .035);

    targets.push({ lane: i + 1, plate, paper, figure, x, z, swing: 0, rate: 0, hits: 0 });
  }
  racks72(k,root,solids);
  addSign(root, 'LONG ARMS', [RANGE.x - RANGE.width / 2 + .2, 3.15, RANGE.targets + 6], 3, .38, Math.PI / 2);
  addSign(root, 'SIDEARMS', [RANGE.x + RANGE.width / 2 - .2, 3.15, RANGE.targets + 6], 3, .38, -Math.PI / 2);
  const ammoZ = RANGE.line + 1.6;
  box('green', cx - 6.2, .55, ammoZ, 2.6, 1.1, .9);
  k.bevel('metal', cx - 6.2, 1.14, ammoZ, 2.7, .09, 1);
  for (const dx of [-.7, 0, .7]) for (const dz of [-.2, .2]) k.cylinder('brass', cx - 6.2 + dx, 1.26, ammoZ + dz, .085, .16);
  addSign(root, 'AMMUNITION', [cx - 6.2, 2.05, ammoZ - .5], 2.2, .34, 0);
  
  solids.push({ x: cx - 6.2, z: ammoZ, w: 2.6, d: .9, y0: 0, y1: 1.2 });
  
  box('green', cx + 6.2, .55, ammoZ, 2.6, 1.1, .9);
  k.bevel('metal', cx + 6.2, 1.14, ammoZ, 2.7, .09, 1);
  for (let i = 0; i < 3; i++) {
    const z = RANGE.line + 2.9 + i * .1, x = cx + 4.4 + (i % 2) * .9;
    box('wood', x, .22 + i * .44, z, .84, .42, .58);
    k.box('brass', x, .22 + i * .44, z - .3, .3, .1, .02);
  }
  for (let i = 0; i < 4; i++) {
    const z = RANGE.door - 1.1, x = cx - 1.8 + i * 1.2;
    k.beam('darkMetal', [x, 2.1, z], [x, 1.95, z], .02);
    k.torus('red', x, 1.87, z, .11, .045, Math.PI / 2);
    k.box('darkMetal', x, 1.87, z, .24, .1, .05);
  }
  addSign(root, 'HEARING PROTECTION BEYOND THIS POINT', [cx, 2.55, RANGE.door - .95], 4.6, .34, Math.PI);
  for (const z of [RANGE.targets - 1.5, RANGE.targets + 1, RANGE.targets + 7, RANGE.line + 1.5])
    for (const x of [cx - 5, cx + 5]) fixture(k, x, height - .18, z, 3.2);

  root.add(k.group());
  root.userData = { solids, floors, interactions, targets };
  return { root, solids, floors, interactions, targets };
}
const TABLE_ROWS=Object.freeze([12.8,17,22,27,32]);
const TABLE_COLUMNS=Object.freeze([-11,-5,2,9]);
const TABLE_TOP=.835;
const BOOK_TABLE=Object.freeze([2,32]);

function makeDisplayGeometry(w,h,radius=34){
  const positions=[],uv=[],indices=[],cols=96,rows=16,r=1.15;
  for(let i=0;i<=cols;i++){const x=(i/cols-.5)*w,dx=Math.max(0,Math.abs(x)-(w/2-r)),clip=r-Math.sqrt(Math.max(0,r*r-dx*dx));for(let j=0;j<=rows;j++){const y=clip+(h-2*clip)*j/rows;positions.push(x,y,radius-Math.sqrt(radius*radius-x*x));uv.push(i/cols,y/h);}}
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const a=i*(rows+1)+j,b=(i+1)*(rows+1)+j;indices.push(a,b,b+1,a,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
function buildTopFloor(m) {
  const root=new THREE.Group(),k=new Kit(m),solids=[],floors=[],interactions=[],animated=[],doors=[];
  const box=(mat,x,y,z,w,h,d,solid=true)=>{k.box(mat,x,y,z,w,h,d);if(solid)solids.push({x,z,w,d,y0:y-h/2,y1:y+h/2});};
  const floor=(x,z,w,d,y=0)=>{box('floor',x,y-.2,z,w,.4,d,false);floors.push({x,z,w,d,y});};
  const label=(t,x,y,z,w=4,h=.5,ry=Math.PI)=>addSign(root,t,[x,y,z],w,h,ry);
  const wall=(x,z,w,d,h=8.3)=>box('pale',x,h/2,z,w,h,d);
  wall(-6,0,8,.25);wall(6,0,8,.25);
  floor(0,5,20,10);floor(0,24.5,36,29);floor(0,39.5,36,1);
  wall(-10,5,.3,10);wall(10,5,.3,10);wall(-14,10,8,.3);wall(14,10,8,.3);
  wall(-18,25,.35,30);wall(18,17,.35,14);wall(18,36,.35,8);wall(0,40,36,.35);
  box('darkConcrete',0,8.5,25,36,.4,30,false);box('darkConcrete',0,8.5,5,20,.4,10,false);
  for(const z of [10,18,26,34,39]){k.box('concrete',0,7.9,z,36,.7,.75);for(const x of [-17.65,17.65]){k.bevel('concrete',x,4,z,.8,8,.9);k.box('darkConcrete',x,.55,z,.94,1.1,1.05);}}
  root.add(buildCafeteriaCeiling(m));
  for(const x of [-17.45,17.45])for(const z of [14,22,36]){k.bevel('brass',x,3.3,z,.22,.75,.35);k.sphere('lamp',x,3.4,z,.18,.27,.18);}
  for(const z of TABLE_ROWS)for(const x of TABLE_COLUMNS){
    table(k,x,z,3.3,1.4,'tabletop');solids.push({x,z,w:3.3,d:1.4,y0:0,y1:.9});
    for(const dx of [-1.05,0,1.05]){chair(k,x+dx,z-1.15);chair(k,x+dx,z+1.15);for(const side of [-1,1])solids.push({x:x+dx,z:z+side*1.15,w:.48,d:.5,y0:0,y1:.96});}
    if(x===BOOK_TABLE[0]&&z===BOOK_TABLE[1])continue;
    k.bevel('metal',x,TABLE_TOP+.009,z,1.65,.018,.64);
    k.cylinder('white',x+.6,TABLE_TOP+.018+.065,z,.085,.13);k.cylinder('white',x-.6,TABLE_TOP+.028,z,.22,.02);
  }
  for(const x of [-15.8,-12.5,-9.2]){box('green',x,.7,7,3.1,1.4,1.5);k.bevel('metal',x,1.45,7,3.2,.1,1.6);}
  for(let j=0;j<10;j++){k.cylinder('white',-16+j*.7,1.57,7,.2,.15);}
  k.box('darkMetal',0,4.1,1.10,5.2,.82,.10);for(const x of [-2,2])k.beam('metal',[x,4.48,1.10],[x,8.3,1.10],.016);
  label('CANTEEN',0,4.1,1,5,.7);hangingSign(root,m,'GUARD ROOM  →',[15,3.7,30],3.1,.4,Math.PI/2,8.3);
  const frame=new THREE.Mesh(makeDisplayGeometry(31.1,7.3),m.darkMetal);frame.position.set(0,.35,39.56);frame.rotation.y=Math.PI;frame.userData.ownedGeometry=true;root.add(frame);
  const screen=new THREE.Mesh(makeDisplayGeometry(30,6.8),'SCREEN');screen.rotation.y=Math.PI;screen.position.set(0,.6,39.34);screen.userData.ownedGeometry=true;screen.userData.ownedMaterial=true;root.add(screen);
  for(const x of [-16.15,16.15]){k.bevel('concrete',x,4.0,38.1,.55,7.8,.65);for(const y of [.22,7.62])k.bevel('darkConcrete',x,y,38.1,.72,.18,.80);}
  for(const side of [-1,1])for(const y of [.2,.38,7.6])k.bevel('darkConcrete',side*17.77,y,25,.09,.12,29.6);
  floor(26,34,16,20);wall(21.3,24,6.8,.3,4.7);wall(30.7,24,6.8,.3,4.7);wall(34,34,.3,20,4.7);wall(18,42,.3,4,4.7);
  box('darkConcrete',26,4.9,34,16,.4,20,false);
  for(const x of [22,28])for(const z of [29,35]){desk(k,x,z);chair(k,x,z+1);solids.push({x,z,w:2,d:1,y0:0,y1:1.5});}
  for(const x of [20,22,24]){box('green',x,1.25,42,1.6,2.5,.7);for(const y of [.4,.9,1.4,1.9]){k.box('brass',x,y,41.61,.28,.04,.03);}}
  {
    const rx=-6.1,rz=4.3,ry=0;
    const at=(x,y,z)=>[rx+Math.cos(ry)*x+Math.sin(ry)*z,y,rz-Math.sin(ry)*x+Math.cos(ry)*z];
    const put=(mat,x,y,z,w,h,d)=>{const p=at(x,y,z);k.box(mat,p[0],p[1],p[2],ry?d:w,h,ry?w:d);};
    for(const x of [-.78,.78])put('darkMetal',x,.47,0,.09,.94,.34);
    put('darkMetal',0,.055,0,1.68,.11,.34);
    put('wood',0,.905,0,1.68,.07,.38);                       // the writing shelf
    solids.push({x:at(0,0,0)[0],z:at(0,0,0)[2],w:1.74,d:.42,y0:0,y1:.94});
    put('wood',0,1.40,-.10,1.68,.035,.26);                   // pigeonholes
    for(const y of [1.08,1.24])put('wood',0,y,-.10,1.62,.018,.24);
    for(let i=0;i<6;i++)put('wood',-.66+i*.264,1.24,-.10,.018,.35,.24);
    for(let r=0;r<3;r++)for(let c=0;c<5;c++)if((r+c)%3)put('paper',-.53+c*.264,1.32-r*.16,-.06,.13,.005,.16);
    put('black',0,1.55,-.10,1.62,.13,.025);                  // the chalked shift list
    for(let r=0;r<4;r++)for(let c=0;c<4;c++)put('pale',-.58+c*.39,1.59-r*.028,-.086,.24,.005,.003);
    addSign(root,'MESSENGERS',at(0,1.75,-.10).map((v,i)=>i===1?v:v),1.5,.26,ry+Math.PI,{background:'#34453b'});
  }
  hangingSign(root,m,'GUARD ROOM',[26,3.8,24.2],6,.7,0,4.7);for(const z of [28,37])fixture(k,26,4.55,z,5);
  const dutyFrame=new THREE.Mesh(new THREE.BoxGeometry(.10,1.18,1.86),m.darkMetal);dutyFrame.position.set(33.79,2.28,32);dutyFrame.userData.ownedGeometry=true;root.add(dutyFrame);
  const dutyScreen=new THREE.Mesh(new THREE.PlaneGeometry(1.66,.96),'SCREEN');
  dutyScreen.rotation.y=-Math.PI/2;dutyScreen.position.set(33.72,2.28,32);dutyScreen.userData.ownedGeometry=true;dutyScreen.userData.ownedMaterial=true;root.add(dutyScreen);
  wall(21,44,6,.3,4.7);wall(31,44,6,.3,4.7);box('pale',26,4.25,44,4,.9,.3);
  floor(26,49,8,10);wall(30,49,.3,10,4.7);wall(22,45,.3,2,4.7);wall(22,53,.3,2,4.7);box('darkConcrete',26,4.85,49,8,.3,10,false);
  floor(18,49,8,6);wall(14,49,.3,6,3.7);wall(18,46,8,.3,3.7);wall(18,52,8,.3,3.7);box('pale',18,3.85,49,8,.3,6,false);
  bed(k,15.3,49);k.box('wood',19.5,.5,51.5,2,.15,.5);hangingSign(root,m,'CELL 3',[21.8,2.8,47],2,.35,Math.PI/2,3.7);
  const cellFrame=new THREE.Mesh(new THREE.BoxGeometry(.12,1.5,2.4),m.darkMetal);cellFrame.position.set(14.28,1.85,49);cellFrame.userData.ownedGeometry=true;root.add(cellFrame);
  const cellScreen=new THREE.Mesh(new THREE.PlaneGeometry(2.16,1.28),'SCREEN');
  cellScreen.rotation.y=Math.PI/2;cellScreen.position.set(14.35,1.85,49);cellScreen.userData.ownedGeometry=true;cellScreen.userData.ownedMaterial=true;root.add(cellScreen);
  fixture(k,17,3.6,49,2.2);
  for(const z of [46.2,46.45,46.7,47,47.25,50.75,51,51.3,51.6,51.8])k.cylinder('darkMetal',22,1.6,z,.026,3.2);
  box('green',29,.55,49,1,1.1,5);for(const z of [47.5,49,50.5]){k.bevel('linen',29,1.18,z,.72,.13,.65);k.torus('brass',29,1.27,z,.17,.035,Math.PI/2);}
  wallSign(root,m,'DECONTAMINATION',[26,4.3,44.177],3.5,.42,0);fixture(k,26,4.5,49,3.2,true,true);
  floor(26,59,6,10);wall(23,59,.45,10,4.8);wall(29,59,.45,10,4.8);box('darkConcrete',26,5,59,6,.4,10,false);
  for(const x of [23.27,28.73])box('airlockTile',x,2.4,59,.075,4.8,9.7,false);
  for(const z of [54,64]){
    wall(23.5,z,1,.6,5);wall(28.5,z,1,.6,5);box('concrete',26,4.5,z,4.2,1,.65);
    const outline=(path,x,y,w,h,r)=>{path.moveTo(x+r,y);path.lineTo(x+w-r,y);path.quadraticCurveTo(x+w,y,x+w,y+r);path.lineTo(x+w,y+h-r);path.quadraticCurveTo(x+w,y+h,x+w-r,y+h);path.lineTo(x+r,y+h);path.quadraticCurveTo(x,y+h,x,y+h-r);path.lineTo(x,y+r);path.quadraticCurveTo(x,y,x+r,y);};
    const shape=new THREE.Shape(),hole=new THREE.Path();outline(shape,-2.9,-.25,5.8,5.5,1.2);outline(hole,-2.03,0,4.06,4.15,.55);shape.holes.push(hole);const frameGeo=new THREE.ExtrudeGeometry(shape,{depth:.55,bevelEnabled:true,bevelSize:.055,bevelThickness:.05,bevelSegments:2,steps:1,curveSegments:12});const frame=new THREE.Mesh(frameGeo,m.concrete);frame.position.set(26,0,z-.27);frame.castShadow=frame.receiveShadow=true;frame.userData.ownedGeometry=true;root.add(frame);
    const pivot=new THREE.Group(),dk=new Kit(m);pivot.position.set(26,0,z);
    dk.bevel('metal',0,2,0,3.95,4,.4);dk.box('green',0,2,-.23,3.4,3.45,.08);dk.beam('darkMetal',[-1.55,.25,-.29],[1.55,3.7,-.29],.035);dk.beam('darkMetal',[-1.55,3.7,-.29],[1.55,.25,-.29],.035);
    for(const x of [-1.65,1.65])dk.bevel('brass',x,2,-.32,.06,.5,.1);
    for(const x of [-1.78,1.78])for(const y of [.25,1.15,2.85,3.75])dk.cylinder('brass',x,y,-.27,.065,.1,Math.PI/2);
    pivot.add(dk.group());pivot.userData.live='air'+z;root.add(pivot);
    const id=z===54?'inner':'outer';doors.push({id,pivot,x:26,z,w:3.95,h:4,open:false,amount:0,requested:false,collider:null});
    for(const side of [-1,1]){label(id==='inner'?'INNER DOOR':'SURFACE',26,4.5,z+side*.36,2.7,.35,side<0?Math.PI:0);interactions.push({position:[26,1.5,z+side*1.25],label:`Cycle ${id} airlock door`,action:`airlock-${id}`});}
  }
  for(const z of [56,60,63]){fixture(k,23.32,2.7,z,1.4,true,true);fixture(k,28.68,2.7,z,1.4,true,true);}
  for(const x of [24,28])pipe(k,x,59,4.4,9,.08,'metal');
  for(let z=55;z<64;z+=.35)k.box('darkMetal',26,.008,z,4.8,.012,.06);
  hangingSign(root,m,'RANGE  ↓',[26,3.8,25.4],3.1,.4,0,4.7);
  const range=buildGunRange(m);root.add(range.root);
  solids.push(...range.solids);floors.push(...range.floors);interactions.push(...range.interactions);
  box('green',-6.1,.59,7,.86,1.18,.82);
  dressCafeteria(k,root,{rows:TABLE_ROWS,columns:TABLE_COLUMNS,clear:BOOK_TABLE});root.add(k.group());
  root.userData={...root.userData,spots:k.spots||[],solids,floors,interactions,animated,doors,type:'cafeteria',outsideScreen:screen,extraScreens:[cellScreen,dutyScreen],rangeTargets:range.targets,bespoke:true};return root;
}


function buildRoom(materials,type,level,wing,assets) {
  const root=new THREE.Group(),k=new Kit(materials), solids=[],interactions=[],animated=[];
  let livestock=null;
  const rng=random(level*107+wing*7919), H=SILO.roomHeight, W=SILO.roomHalf, D=SILO.roomDepth;
  const box=(mat,x,y,z,w,h,d,solid=true,ry=0)=>{(Math.min(w,h,d)>.22&&Math.max(w,h,d)<6?k.bevel.bind(k):k.box.bind(k))(mat,x,y,z,w,h,d,ry);if(solid)solids.push({x,z,w,d,y0:y-h/2,y1:y+h/2,ry});};
  const label=(text,x,y,z,w=3,h=.5,ry=Math.PI)=>{
    if(z<1.2&&y>3.4&&ry===Math.PI)ry=0;
    if(z>.8&&z<1.2&&y>3.4){k.box('darkMetal',x,y,z+.06,w+.12,h+.12,.08);for(const dx of [-w*.38,w*.38])k.beam('metal',[x+dx,y+h/2,z+.06],[x+dx,H-.1,z+.06],.012);}
    return addSign(root,text,[x,y,z],w,h,ry);
  };
  const prop=(name,x,z,scale=1,ry=0)=>{const source=assets[name];if(!source)return false;const model=source.clone(true);model.position.set(x,0,z);model.scale.setScalar(scale);model.rotation.y=ry;root.add(model);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());if(size.x<8&&size.z<8)solids.push({x:center.x,z:center.z,w:size.x,d:size.z,y0:0,y1:size.y});return true;};
  box('darkConcrete',-6,H/2,0,8,H,.24);box('darkConcrete',6,H/2,0,8,H,.24);
  box('floor',0,-.18,D/2,W*2,.36,D,false);
  box('darkConcrete',-W-.12,H/2,D/2,.24,H,D);box('darkConcrete',W+.12,H/2,D/2,.24,H,D);
  if(hasRearPassage(level,type)){
    for(const side of [-1,1])box('darkConcrete',side*5.775,H/2,D+.12,8.45,H,.24);
    box('darkConcrete',0,4.65,D+.12,3.1,2.3,.24);
    label('SERVICE GALLERY  ↔',0,3.8,D-.03,2.8,.32);
  }else box('darkConcrete',0,H/2,D+.12,W*2,H,.24);
  box('darkConcrete',0,H+.15,D/2,W*2,.3,D,false);
  for(const z of [3,10,17,23]){box('concrete',-W+.35,H/2,z,.7,H,.65);box('concrete',W-.35,H/2,z,.7,H,.65);k.box('concrete',0,H-.25,z,W*2,.5,.7);fixture(k,0,H-.6,z,3.2,false,type==='medical'||type==='water');}
  for(const x of [-8.8,8.8])pipe(k,x,D/2,H-.6,D,.12);
  k.box('darkMetal',0,3.7,.12,5.2,.82,.15);
  label(TYPE_NAMES[type]||type.toUpperCase(),0,3.7,.24,5,.68);

  const furnishings={
    residential(){
      for(const side of [-1,1])for(const row of [0,1]){
        const start=1+row*11.4,doorZ=start+3.7,homeX=u=>side*(1.5+u),base=start;
        const unitBox=(mat,u,y,v,w,h,d,solid=true)=>box(mat==='pale'&&level<18?'plaster':mat,homeX(u),y,base+v,w,h,d,solid);
        unitBox('pale',0,1.65,1.475,.14,3.3,2.95);unitBox('pale',0,1.65,7.975,.14,3.3,6.55);unitBox('pale',0,3.02,3.7,.14,.56,1.5);
        unitBox('pale',4.25,1.65,0,8.5,3.3,.14);unitBox('pale',4.25,1.65,11.3,8.5,3.3,.14);
        unitBox('pale',4.25,3.45,5.65,8.5,.2,11.3,false);
        for(const v of [2.95,4.45])unitBox('wood',0,1.35,v,.19,2.7,.09,false);
        k.portal('concrete',side*1.5,.02,doorZ,1.5,2.7,.22,side===1?-Math.PI/2:Math.PI/2,.23,.085);
        unitBox('pale',1.25,1.45,6.4,2.5,2.9,.12);unitBox('pale',6.4,1.45,6.4,4.2,2.9,.12);unitBox('pale',3.4,2.62,6.4,1.8,.55,.12);
        unitBox('pale',6,1.45,6.95,.12,2.9,1.1);unitBox('pale',6,1.45,10.05,.12,2.9,2.5);unitBox('pale',6,2.62,8.15,.12,.55,1.3);
        k.portal('concrete',homeX(5.8),.02,base+2.85,4.5,2.8,.2,side===1?-Math.PI/2:Math.PI/2,.42,.13);
        for(const v of [.46,5.24])unitBox('plaster',5.8,1.5,v,.16,3,.4);
        unitBox('plaster',5.8,3.03,2.85,.16,.35,4.5);
        for(const v of [1.5,2.9,4.3]){unitBox('blue',8,2.27,v,.9,.95,1.28,false);unitBox('metal',7.52,2.28,v,.03,.26,.06,false);}
        fixture(k,homeX(7.45),1.77,base+2.85,2.7,false,true);
        unitBox(row?'fabric':'linen',2.1,.43,2.2,2.5,.52,1);unitBox('fabric',2.1,.92,2.7,2.5,.75,.19);
        for(const u of [.84,3.36]){unitBox('wood',u,.65,2.2,.16,.75,1.08);k.beam('metal',[homeX(u),.44,base+1.8],[homeX(u),.74,base+2.4],.025);}
        for(const u of [1.36,2.1,2.84]){unitBox('fabric',u,.73,2.2,.7,.13,.84,false);unitBox('blue',u,.99,2.53,.52,.43,.19,false);}
        for(const u of [1.01,1.72,2.46,3.19])unitBox('linen',u,.806,2.19,.012,.015,.82,false);
        unitBox('red',2.2,.018,4.1,3.9,.024,2.15,false);table(k,homeX(2.2),base+4.1,1.6,.85);solids.push({x:homeX(2.2),z:base+4.1,w:1.6,d:.85,y0:0,y1:.85});
        unitBox('wood',2.2,.89,4.1,.4,.025,.28,false);k.cylinder('white',homeX(2.8),.93,base+4.1,.09,.13);
        unitBox('green',7.75,.5,2.8,1.1,1,4.1);unitBox('white',7.75,1.045,2.8,1.14,.09,4.15,false);
        unitBox('metal',7.75,1.11,1.8,.8,.035,.7,false);k.cylinder('metal',homeX(8.1),1.3,base+1.8,.026,.38);
        for(const u of [7.48,7.98])for(const v of [3.3,3.75])k.torus('black',homeX(u),1.12,base+v,.14,.028,Math.PI/2);
        for(const v of [1.2,2.2,3.2,4.2]){unitBox('brass',7.15,.72,v,.025,.035,.24,false);unitBox('wood',8.36,2.05,v,.04,.055,.8,false);k.cylinder('white',homeX(8.08),2.15,base+v,.12,.16);}
        unitBox('green',7.7,1.05,5.6,1.1,2.1,.75);
        table(k,homeX(4.2),base+2.4,1.3,.8);chair(k,homeX(4.2),base+1.55,Math.PI);chair(k,homeX(4.2),base+3.3);
        for(const [u,v] of [[.65,.7],[4.85,10.4]]){k.cylinder('brass',homeX(u),.91,base+v,.06,.24);k.sphere('linen',homeX(u),1.14,base+v,.21,.25,.21);}
        for(const u of [4.5,5.1]){k.sphere('wood',homeX(u),.36,base+.65,.22,.3,.22);k.cylinder('brass',homeX(u),.65,base+.65,.11,.16);}
        unitBox('wood',.55,.54,5.7,.7,.08,.55,false);k.cylinder('metal',homeX(.55),.77,base+5.7,.035,.4);k.torus('metal',homeX(.55),1.04,base+5.7,.27,.02);
        for(let j=0;j<12;j++){const a=j*Math.PI/6;k.beam('metal',[homeX(.55),1.04,base+5.7],[homeX(.55)+Math.cos(a)*.27,1.04+Math.sin(a)*.27,base+5.7],.008);}
        for(const v of [.11,6.28,11.18])unitBox('wood',4.1,.075,v,7.9,.15,.035,false);
        bed(k,homeX(2.3),base+8.7);solids.push({x:homeX(2.3),z:base+8.7,w:1.1,d:2.15,y0:0,y1:.7});
        if(row===1){bed(k,homeX(.9),base+8.7);solids.push({x:homeX(.9),z:base+8.7,w:1.1,d:2.15,y0:0,y1:.7});}
        unitBox('wood',4.75,1.05,10.7,1.6,2.1,.65);for(const u of [4.65,4.85])unitBox('brass',u,1.05,10.33,.025,.23,.035,false);
        unitBox('tile',7.3,.016,8.8,2.45,.024,4.6,false);unitBox('white',7.65,.55,6.95,.85,1.1,.55);k.sphere('white',homeX(6.8),.5,base+10.05,.3,.23,.44);unitBox('white',6.8,.76,10.45,.55,.75,.18);
        unitBox('glass',7.6,1.1,9.32,1.2,2.2,.035,false);unitBox('metal',8.27,1.8,10.2,.025,.5,.06,false);
        fixture(k,homeX(3.8),3.28,base+3.3,1.8);fixture(k,homeX(3.2),3.28,base+8.6,1.2);
        const name=row===0&&side===1?(`QUARTERS ${level}-${wing+1}A`):`QUARTERS ${level}-${wing+1}${side===1?'B':row===0?'C':'D'}`;
        label(name,side*1.39,2.3,doorZ,1.1,.22,side===1?-Math.PI/2:Math.PI/2);
      }
      label('MARRIED QUARTERS',0,3.8,23.9,3.2,.5);
    },
    cafeteria(){
      for(const z of [6,10.3,14.6,18.4])for(const x of [-6,-1,4]){table(k,x,z,2.7,1.25);solids.push({x,z,w:2.7,d:1.25,y0:0,y1:.9});for(const dx of [-.85,.85]){chair(k,x+dx,z-1,Math.PI);chair(k,x+dx,z+1);}}
      box('wood',-8.8,.7,6.5,1.2,1.4,8);for(let i=0;i<8;i++){k.cylinder('white',-8.7,1.49,3+i*.9,.17,.2);}
      const screen=new THREE.Mesh(makeDisplayGeometry(17,4.7,26),'SCREEN');screen.position.set(0,.6,23.8);screen.rotation.y=Math.PI;screen.userData.ownedGeometry=true;screen.userData.ownedMaterial=true;root.add(screen);root.userData.outsideScreen=screen;
      for(let i=0;i<12;i++){const a=i*TAU/12;k.box('lamp',Math.sin(a)*2.6,H-.32,11+Math.cos(a)*2.6,.27,.06,4.4,-a);}
      if(level>1)label('CANTEEN No. 2',0,4.7,1,6,.45);
    },
    office(){
      
      box('wood',0,.88,18,4.6,.18,1.4);for(const x of [-1.8,1.8])box('wood',x,.42,18,.7,.84,1.1);
      chair(k,0,19.3);chair(k,-1,16.3,Math.PI);chair(k,1,16.3,Math.PI);k.box('wood',0,1.05,18,1.2,.18,.7);
      for(let i=0;i<6;i++){shelf(k,-8.5+i*3.3,22.3,2.7);for(let j=0;j<12;j++)k.box(j%3?'fabric':'red',-9.6+i*3.3+j*.18,.99,22.3,.12,.3,.4);}
      table(k,-4,8,6,2);for(let i=0;i<4;i++){chair(k,-6.3+i*1.5,6.4,Math.PI);chair(k,-6.3+i*1.5,9.6);}
      label('CIVIL DEFENCE · REGION 6',0,3.9,23.96,5,.7);
    },
    sheriff(){
      for(const [x,z] of [[-6,6],[-2,6],[-6,10],[-2,10]]){desk(k,x,z);chair(k,x,z+1);solids.push({x,z,w:2,d:1,y0:0,y1:1.5});}
      for(const z of [16,21]){box('concrete',5,1.8,z,8,3.6,.18);for(let x=1.1;x<9;x+=.22){if(x>2.1&&x<3.6)continue;k.cylinder('darkMetal',x,1.6,z-2.4,.027,3.2);}solids.push({x:1.6,z:z-2.4,w:1,d:.09,y0:0,y1:3.2},{x:6.3,z:z-2.4,w:5.4,d:.09,y0:0,y1:3.2});bed(k,7,z-1);}
      label('CELLS',5,3.6,13.65,3,.5);label('MILITARY POLICE',-4,2.8,23.94,5,.7);
      prop('wall_camera',-9.4,12,.7);
    },
    judicial(){furnishings.office();box('wood',0,.15,18,8,.3,5);label('CABINET ROOM',0,4.8,23.9,5,.75);for(const x of [-6.7,6.7])box('green',x,1.8,18,2,3.6,.6);},
    it(){exchange72(k,root,{box,solids,label,rng});},
    vault(){
      treasury72(k,root,{box,solids,label,rng});
    },
    surveillance(){
      for(let x=-8;x<=8;x+=2.1)for(const y of [1.6,2.9,4.2]){k.box('darkMetal',x,y,22.7,1.94,1.18,.45);k.box('screen',x,y,22.45,1.7,.93,.015);for(let j=0;j<5;j++)k.box('darkMetal',x-.65+j*.3,y,22.43,.05,.8,.01);}
      for(const x of [-5,0,5]){desk(k,x,15);chair(k,x,13.9,Math.PI);}
      label('WAR ROOM · REGION 6',0,4.1,1,4,.55);
    },
    medical(){
      box('tile',0,.015,12,19.5,.03,23.8,false);
      for(const x of [-7.4,7.4])for(const z of [5,10,15,20]){bed(k,x,z);solids.push({x,z,w:1.1,d:2.2,y0:0,y1:.7});k.cylinder('metal',x+1,1.1,z,.025,2.2);k.box('glass',x+1,1.85,z,.18,.45,.12);k.box('linen',x<0?-5.5:5.5,1.4,z+1.5,3.4,2.7,.025);}
      box('white',0,.75,19,2.3,1.5,1.1);k.cylinder('metal',0,3.3,19,.035,2.6);k.cylinder('coldLamp',0,2.3,19,.6,.15);
      for(let i=0;i<6;i++){k.box('white',-3+i*1.2,1.2,23.25,1,2.4,.65);k.box('glass',-3+i*1.2,1.55,22.9,.8,1,.02);}
      label('MEDICAL · WARD & THEATRE',0,4.5,1,6,.7);
    },
    school(){
      for(const z of [5,8,11,14])for(const x of [-6,-2,2,6]){table(k,x,z,1.35,.85);chair(k,x,z-1,Math.PI);}
      box('green',0,2.4,23.82,9,2.8,.06,false);label('MONDAY 22nd OCTOBER 1962',0,2.9,23.72,8,.6);label('WHAT TO DO WHEN THE SIREN SOUNDS',0,1.9,23.72,8,.6);
      for(const x of [-8,8]){shelf(k,x,20,2);for(let i=0;i<10;i++)k.box(i%3?'wood':'red',x-.8+i*.16,1.15,20,.12,.6,.4);}
    },
    water(){
      for(const x of [-5.8,5.8])for(const z of [7,14,21]){k.cylinder('green',x,2,z,1.7,4);k.sphere('metal',x,4,z,1.7,.45,1.7);k.torus('metal',x,1,z,1.73,.075,Math.PI/2);solids.push({x,z,w:3.4,d:3.4,y0:0,y1:4.5});pipe(k,x,z,1.2,5,.18,'blue');}
      for(const x of [-2,2])pipe(k,x,12,4.8,22,.25,'blue');desk(k,0,21);chair(k,0,22);
      label('WATER WORKS',0,4.6,1,6,.6);
    },
    farm(){
      for(const x of [-7.4,-2.6,2.6,7.4]){
        box('darkConcrete',x,.26,8.6,3.5,.52,10.2);k.box('soil',x,.54,8.6,3.2,.06,9.9);
        for(let z=4.2;z<13.2;z+=.75)for(let dx=-1.1;dx<1.3;dx+=.72){const p=x+dx+(rng()-.5)*.18;k.cylinder('leaf',p,.88,z,.035,.65);for(let j=0;j<3;j++)k.leaf(j%2?'leafLight':'leaf',p+(rng()-.5)*.25,.8+j*.17,z,.24,.07,.48,rng()*TAU);}
        fixture(k,x,4.7,8.6,9,false,true);
        pipe(k,x,8.6,.8,11,.04,'blue');
      }
      prop('hydroponics',-8,1.7,.72);
      pens72(k,root,solids,rng);
      label('FARM · GROWING HALL',0,4.6,1,7,.6);
      
    },
    supply(){
      for(const x of [-7.6,-3.7,3.7,7.6])for(const z of [6,11,16,21]){
        shelf(k,x,z,2.6,2.3);solids.push({x,z,w:2.7,d:.85,y0:0,y1:2.3});
        for(const y of [.5,1.15,1.8])for(const dx of [-.75,0,.75])k.box(rng()>.5?'wood':'fabric',x+dx,y,z,.62,.55,.67);
      }
      table(k,0,4.4,3,1.2);solids.push({x:0,z:4.4,w:3,d:1.2,y0:0,y1:.85});
      label('STORES · SIGN FOR EVERYTHING',0,4.4,1,6,.6);
    },
    workshop(){
      for(const x of [-6.5,6.5])for(const z of [6,13,20]){table(k,x,z,3.4,1.4);solids.push({x,z,w:3.4,d:1.4,y0:0,y1:.9});k.box('green',x,.96,z,.7,.3,.5);for(let i=0;i<5;i++){k.torus('rust',x-1+i*.42,.93,z+.3,.13,.025,Math.PI/2);}}
      prop('workbench',0,20,.75);dressWorkshop(k,root);
      for(const z of [4,9,14,19]){shelf(k,-8.8,z,1.4);k.cylinder('rust',8.5,1,z,.5,2);}
      label('WORKSHOP',0,4.2,1,6,.55);
      
    },
    mechanical(){furnishings.workshop();for(const x of [-3.5,3.5]){k.cylinder('metal',x,1.1,11,1,2.5,Math.PI/2);solids.push({x,z:11,w:2,d:2.6,y0:0,y1:2.2});pipe(k,x,13,3.8,17,.32,'rust');}},
    recycling(){
      box('metal',0,.7,13,3,1.4,15);k.box('black',0,1.43,13,2.7,.05,14.8);for(let z=6;z<20;z+=.4)k.box('metal',0,1.49,z,2.65,.035,.04);
      for(let i=0;i<18;i++)k.box(i%3?'rust':'wood',(rng()-.5)*2,1.7,6+rng()*13,.3+rng()*.5,.3,.4,false);
      for(const x of [-6.5,6.5])for(const z of [7,14,21]){box('rust',x,.6,z,2.8,1.2,2.2);k.box('black',x,1.22,z,2.5,.02,1.9);}
      box('darkMetal',0,2.7,23,4.5,5.4,1.4);label('REFUSE CHUTE',0,3,22.25,3,.6);
    },
    porter(){
      box('wood',-4,.7,6,8,1.4,1.1);for(const x of [-7,-4,0,4,7])for(const z of [12,18,22]){shelf(k,x,z,2.3);for(const y of [.5,1.15,1.8])k.bevel('fabric',x,y,z,1.8,.5,.62);}
      label('POST ROOM',0,4.3,1,5,.65);label('DELIVERIES · COLLECTIONS',0,3.4,23.9,5,.45);desk(k,6,5);chair(k,6,6);
    },
    bar(){
      box('wood',-5,.65,13,1.3,1.3,17);k.bevel('metal',-5,1.33,13,1.6,.1,17);
      for(const z of [5,8,11,14,17,20]){k.cylinder('metal',-3.1,.4,z,.04,.8);k.cylinder('wood',-3.1,.83,z,.33,.13);}
      for(const z of [6,12,18]){table(k,4,z,3,1.5);for(const x of [2.9,5.1]){chair(k,x,z-1.1,Math.PI);chair(k,x,z+1.1);}}
      for(const y of [1.3,2.3,3.3]){k.box('wood',-8.5,y,13,1,.08,17);for(let z=5;z<21;z+=.5){k.cylinder('green',-8.5,y+.2,z,.1,.36);k.cylinder('brass',-8.5,y+.42,z,.044,.13);}}
      label('THE LAST ORDERS',0,4.2,1,4,.75);
    },
    park(){
      for(const x of [-6.5,6.5])for(const z of [7,15,21]){box('darkConcrete',x,.2,z,4.4,.4,4.4);k.box('soil',x,.42,z,4.1,.05,4.1);k.cylinder('wood',x,1.7,z,.18,2.7);for(let j=0;j<8;j++){const a=j*TAU/8;k.leaf(j%2?'leaf':'leafLight',x+Math.cos(a),3+Math.sin(j)*.3,z+Math.sin(a),1.2,.45,1.5,a);}}
      for(const z of [5,12,19])for(const x of [-2.6,2.6]){k.bevel('wood',x,.55,z,1.7,.13,.65);k.box('wood',x,.94,z+.34,1.7,.7,.09);}
      label('THE PARK',0,4.6,1,5,.55);
    },
    laundry(){
      for(const x of [-7,7])for(const z of [6,10,14,18,22]){box('pale',x,.75,z,2.2,1.5,1.5);k.torus('metal',x,.83,z-.79,.49,.055);k.cylinder('black',x,.83,z-.78,.41,.04,Math.PI/2);k.box('brass',x+.6,1.31,z-.79,.14,.06,.03);}
      for(const z of [7,14,21]){table(k,0,z,4,1.5);for(const x of [-1,0,1])k.bevel('linen',x,.95,z,.65,.24,1.1);}
      label('LAUNDRY',0,4.5,1,5,.65);
    },
    janitorial(){
      box('pale',-5.9,2.2,8,8.2,4.4,.2);box('pale',5.9,2.2,8,8.2,4.4,.2);k.box('pale',0,3.9,8,3.6,1,.2);
      for(const x of [-7,7]){shelf(k,x,4,2.6);for(let j=0;j<6;j++){k.cylinder('blue',x-1+j*.4,1,4,.14,.32);k.cylinder('wood',x-1+j*.4,1.55,5,.018,2.7);}}
      furnishings.surveillance();label('CLEANERS',0,3.8,1,4,.6);label('AUTHORISED PERSONS ONLY',0,3,7.85,2.8,.4);
    },
    utility(){
      for(const x of [-7,-3.5,3.5,7]){box('green',x,1.4,21,2.2,2.8,.7);for(const y of [.6,1.2,1.8,2.4]){k.box('black',x,y,20.61,1.8,.34,.03);k.box('indicator',x+.65,y,20.57,.07,.07,.02);}}
      prop('pipes',-7,10);prop('lockers',6,10,.7);for(const x of [-5,5])pipe(k,x,12,3.8,18,.32);
      label('VENTILATION · ELECTRICAL · SERVICES',0,4.6,1,7,.6);
    },
    generator(){
      const center=14, cy=2.1, rotor=new THREE.Group();rotor.position.set(0,cy,center);root.add(rotor);
      k.cylinder('darkMetal',0,.25,center,4.4,.5);k.cylinder('darkMetal',0,4,center,3.6,.4);
      const rk=new Kit(materials);rk.cylinder('brass',0,0,0,.42,3.3);for(let j=0;j<24;j++){const a=j*TAU/24;rk.box('metal',Math.cos(a)*1.7,0,Math.sin(a)*1.7,.12,2.8,2.6,-a+.5);}rotor.add(rk.group());animated.push({object:rotor,axis:'y',speed:.5});
      for(let j=0;j<6;j++){
        const a=j*TAU/6,x=Math.sin(a)*3.45,z=center+Math.cos(a)*3.45;
        const panel=new THREE.Group();panel.position.set(x,2.1,z);panel.rotation.y=a;
        const pk=new Kit(materials);pk.box('green',0,0,0,3.25,3.5,.36);for(const dx of [-1.4,1.4])pk.box('metal',dx,0,-.24,.1,3.5,.16);for(const yy of [-1.5,1.5])for(const xx of [-1.35,1.35])pk.cylinder('brass',xx,yy,-.22,.085,.07,Math.PI/2);panel.add(pk.group());root.add(panel);
        if(j===3){panel.position.x-=2.9;panel.position.z-=1.4;panel.rotation.y+=.35;}
      }
      const gantry=new Kit(materials);gantry.arc('darkMetal',4.15,5.9,.17,2.8,0,TAU,64);for(let i=0;i<32;i++){const a=i*TAU/32,b=(i+1)*TAU/32;railing(gantry,[Math.cos(a)*5.7,Math.sin(a)*5.7],[Math.cos(b)*5.7,Math.sin(b)*5.7],2.97);}const gg=gantry.group();gg.position.z=center;root.add(gg);
      for(const x of [-8.5,8.5])for(const yy of [1,2,3,4.5])pipe(k,x,13,yy,20,.22);
      k.box('yellow',0,H-.6,14,18,.65,.55);for(const x of [-7,7])k.box('darkMetal',x,2.7,14,.35,5.4,.35);k.cylinder('metal',0,4.65,14,.035,1.7);k.torus('rust',0,3.8,14,.28,.07);
      desk(k,-5,4);desk(k,5,4);label('GENERATOR HALL',0,4.7,1,6,.65);
      solids.push({x:0,z:center,w:7.8,d:7.8,y0:0,y1:4.5});
      
      
      },
    airlock(){
      for(const z of [9,18]){box('pale',-6,2.5,z,8,5,.4);box('pale',6,2.5,z,8,5,.4);k.box('pale',0,4.6,z,4,.8,.4);const door=box('darkMetal',0,2.1,z,3.95,4.2,.32);void door;k.torus('metal',0,2.1,z-.2,.7,.09);}
      for(const x of [-7,7]){box('metal',x,.6,4,3.4,1.2,.7);for(const dx of [-1,0,1]){k.bevel('linen',x+dx,1.25,4,.65,.16,.6);}}
      label('DECONTAMINATION · SUITS',0,4.1,1,6,.6);label('OUTER DOOR · SEALED',0,3.5,8.8,3,.5);
      
    },
  };
  function serverRack(x,z){box('darkMetal',x,1.5,z,1.65,3,1.1);for(let y=.3;y<2.9;y+=.24){k.box('metal',x,y,z-.58,1.45,.17,.08);for(let j=0;j<4;j++)k.box(j===0?'indicator':'brass',x-.56+j*.14,y,z-.63,.045,.03,.01);}}
  (furnishings[type]||(ROOMS72[type]&&(()=>ROOMS72[type](k,root,{box,solids,label,rng})))||furnishings.residential)();
  
  for(const x of (type==='vault'?[]:[-W+.18,W-.18])){k.box('green',x,.75,D/2,.09,1.5,D-.3);k.box('darkMetal',x,.08,D/2,.12,.16,D-.3);k.box('metal',x,1.51,D/2,.1,.05,D-.3);}
  for(const z of [4.5,11.5,18.5])for(const x of [-W+.22,W-.22]){k.cylinder('metal',x,2.3,z,.035,4.6);k.bevel('green',x<0?x+.08:x-.08,1.6,z,.19,.36,.25);}
  for(const x of [-7,-3.5,3.5,7]){k.box('metal',x,H-.13,D/2,.055,.05,D-.4);}
  for(const x of [-1.96,1.96]){k.bevel('metal',x,1.62,.05,.15,3.26,.27);for(const y of [.3,1.4,2.8])k.cylinder('brass',x,y,-.12,.035,.06,Math.PI/2);}
  dressRoom(k,root,type,level,wing);root.userData.spots=k.spots||[];root.add(k.group());
  if(livestock)for(const a of livestock)root.add(a.group);
  root.userData={...root.userData,solids,interactions,animated,type,livestock};
  return root;
}

const PASSAGE = Object.freeze({inner:52,outer:55.2,height:3.7});
const hasRearPassage = (level,type) => level !== 1 && type !== 'cafeteria';
function buildPassages(m,level,types){
  const root=new THREE.Group(),k=new Kit(m),{inner:R,outer:O,height:H}=PASSAGE;
  const openings=types.flatMap((type,w)=>hasRearPassage(level,type)?[[w*TAU/6,1.55/R]]:[]);
  k.arc('floor',R,O,.3,-.3);k.arc('darkConcrete',R,O,.2,H);
  k.arc('darkConcrete',O,O+.18,H,0);
  for(let w=0;w<6;w++){
    const a=w*TAU/6,next=a+TAU/6,gap=hasRearPassage(level,types[w])?1.55/R:0;
    const nextGap=hasRearPassage(level,types[(w+1)%6])?1.55/R:0;
    k.arc('pale',R-.16,R,H,0,a+gap,next-nextGap-a-gap,24);
    if(gap){
      const connector=new Kit(m),ry=Math.PI/2-a;
      connector.box('floor',0,-.15,26,3.1,.3,4.4);
      for(const side of [-1,1])connector.box('pale',side*1.55,H/2,25.25,.16,H,2.5);
      connector.box('darkConcrete',0,H,25.25,3.2,.18,2.5);
      fixture(connector,0,3.3,25.3,1.6);
      const g=connector.group();g.position.set(Math.cos(a)*SILO.deckOuter,0,Math.sin(a)*SILO.deckOuter);g.rotation.y=ry;root.add(g);
      const mount=new Kit(m);mount.box('darkMetal',0,2.7,26.76,2.65,.46,.08);
      for(const x of [-1,1])mount.box('metal',x,3.2,26.76,.025,1,.025);g.add(mount.group());
      const signPoint=new THREE.Vector3(0,2.7,26.7).applyAxisAngle(new THREE.Vector3(0,1,0),ry).add(g.position);
      addSign(root,`GALLERY ${String.fromCharCode(65+w)} · ${String(level).padStart(2,'0')}`,signPoint.toArray(),2.45,.32,ry);
    }
  }
  for(let j=0;j<48;j++){
    const a=(j+.5)*TAU/48,r=(R+O)/2,ry=Math.PI/2-a;
    for(const rr of [R+.06,O-.06])k.box('concrete',Math.cos(a)*rr,H/2,Math.sin(a)*rr,.16,H,.15,ry);
    k.box('concrete',Math.cos(a)*r,H-.08,Math.sin(a)*r,.17,.25,O-R,ry);
    if(j%2===0)fixture(k,Math.cos(a)*r,H-.3,Math.sin(a)*r,1.2,false,j%8===0);
    if(j%4===0){
      const signPoint=[Math.cos(a)*(O-.14),1.9,Math.sin(a)*(O-.14)];
      addSign(root,`←  ${String(level).padStart(2,'0')}  →`,signPoint,1.7,.34,ry+Math.PI);
    }
  }
  for(const y of [2.8,3.12]){k.arc('rust',O-.42,O-.31,.095,y,0,TAU,144);}
  root.userData.interactions=[];
  root.add(k.group());root.userData.openings=openings;return root;
}
// ---- what is on each level: a county seat of government dug in case the bomb fell, shut up and forgotten since 1962 ----
const TYPE_NAMES={bazaar:'THE HIGH STREET',cafeteria:'CANTEEN',sheriff:'GUARD ROOM',office:'MINISTRY OFFICES',judicial:'CABINET ROOM',it:'TELEPHONE EXCHANGE',recycling:'SALVAGE',school:'SCHOOL',medical:'SICK BAY',water:'WATER WORKS',residential:'QUARTERS',farm:'FARM',supply:'STORES',workshop:'WORKSHOP',mechanical:'PLANT ROOM',generator:'GENERATOR',airlock:'DECONTAMINATION',surveillance:'WAR ROOM',vault:'TREASURY',utility:'ELECTRICAL',janitorial:'CLEANERS',porter:'POST ROOM',bar:'THE LAST ORDERS',park:'THE PARK',laundry:'LAUNDRY',armoury:'ARMOURY'};
const MAIN7='cafeteria surveillance judicial it residential residential residential office porter armoury supply medical residential school bar residential laundry bazaar residential park water farm farm recycling cafeteria residential workshop water residential laundry supply residential recycling farm farm residential school medical mechanical armoury utility workshop residential supply bazaar sheriff mechanical vault utility generator'.split(' ');
const SIDE7={'1:1':'office','1:2':'porter','1:3':'supply','1:4':'janitorial','2:1':'it','2:2':'office','2:3':'judicial','3:1':'office','3:2':'office','4:1':'it','10:1':'supply','10:2':'workshop','10:3':'armoury','20:1':'bar','25:1':'supply','40:1':'supply','40:3':'armoury','46:1':'armoury','48:1':'office','50:1':'workshop','50:2':'cafeteria','50:3':'supply','50:4':'mechanical','50:5':'utility'};
const roomType=(l,w)=>w===0?MAIN7[l-1]:SIDE7[l+':'+w]||(w===5?(l%3===0?'recycling':l%2?'utility':'laundry'):w===4&&l%3===0?'workshop':w===3&&l%5===0?'supply':w===2&&l%6===0?'janitorial':w===1&&l%9===4?'bar':'residential');
const OPEN7=new Set(['cafeteria','bazaar','park']);
// guns that are part of the room: old service rifles and carbines in their racks
function oldGun(k,x,y,z,ry,kind=0,up=false){const g=new Kit,W=kind===1?'darkMetal':'darkWood';if(kind===1){g.cylinder('darkMetal',0,0,.02,.021,.62,Math.PI/2);g.box('darkMetal',0,-.005,-.18,.042,.05,.3);g.cylinder('darkMetal',-.13,0,-.05,.014,.22,0,0,Math.PI/2);g.beam('darkMetal',[0,-.02,-.33],[0,-.08,-.62],.013);g.box('darkMetal',0,-.05,-.64,.02,.16,.02);g.box('darkMetal',0,-.09,-.2,.03,.12,.05)}else if(kind===2){g.cylinder('darkMetal',0,.012,.36,.016,.62,Math.PI/2);g.box('darkMetal',0,0,-.02,.05,.09,.42);g.box('darkMetal',0,.13,.02,.028,.19,.06,0,-.25);g.box(W,0,-.035,-.38,.045,.11,.34);g.beam('darkMetal',[0,-.02,.5],[-.12,-.26,.56],.009);g.beam('darkMetal',[0,-.02,.5],[.12,-.26,.56],.009)}else{g.cylinder('darkMetal',0,.018,.42,.011,.38,Math.PI/2);g.box(W,0,0,.14,.042,.05,.72);g.box(W,0,-.028,-.42,.04,.105,.32);g.box('darkMetal',0,.02,-.12,.036,.04,.24);g.cylinder('darkMetal',.045,.02,-.16,.008,.06,0,0,Math.PI/2);g.box('darkMetal',0,-.05,-.07,.028,.07,.09)}
 const m=new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(up?-Math.PI/2+.08:0,ry,0,'YXZ')),V3(1,1,1));for(const p of g.parts)k.parts.push({...p,matrix:m.clone().multiply(p.matrix)})}
function crate72(k,x,z,y=0,w=1.1,h=.5,d=.55,ry=0,mat='olive',lid=true){const g=new Kit;g.box(mat,0,h/2,0,w,h,d);for(const s of[-1,1]){g.box('darkMetal',s*w*.36,h/2,0,.05,h+.012,d+.02);g.torus('darkMetal',s*(w/2+.02),h*.6,0,.06,.012,0,Math.PI/2)}if(lid)g.box('darkMetal',0,h-.075,0,w+.012,.012,d+.012);place(k,g,x,y,z,ry)}
function racks72(k,root,solids){for(const s of[-1,1]){const x=RANGE.x+s*(RANGE.width/2-.42);for(let i=0;i<14;i++){const z=RANGE.targets+3.1+i*.72;if(z>RANGE.line-1)break;oldGun(k,x,.72,z,s<0?Math.PI/2:-Math.PI/2,s<0?(i%5===4?2:0):1,true)}const a=RANGE.targets+2.6,b=RANGE.line-1.1;k.box('wood',x,.10,(a+b)/2,.42,.2,b-a);k.box('wood',x+s*.12,1.05,(a+b)/2,.08,.10,b-a);solids.push({x,z:(a+b)/2,w:.5,d:b-a,y0:0,y1:1.4})}}
function pens72(k,root,solids,rng){for(const x of[-6,0,6])for(const s of[0,1]){k.beam('wood',[x-2.6,.5+s*.5,16.2],[x+2.6,.5+s*.5,16.2],.05);k.beam('wood',[x-2.6,.5+s*.5,21.8],[x+2.6,.5+s*.5,21.8],.05)}for(const x of[-8.6,-3.4,-3,3,3.4,8.6]){for(const z of[16.2,19,21.8])k.box('wood',x,.62,z,.12,1.24,.12);for(const y of[.5,1])k.beam('wood',[x,y,16.2],[x,y,21.8],.045)}for(const x of[-6,0,6]){k.box('dead',x,.02,19,5,.04,5.4);for(let i=0;i<14;i++)k.box('dead',x+(rng()-.5)*4.4,.05,19+(rng()-.5)*4.6,.5,.03,.06,rng()*3);k.box('metal',x+1.4,.3,21.1,1.6,.36,.5);solids.push({x,z:19,w:5.3,d:5.7,y0:0,y1:1.2})}for(let i=0;i<4;i++)k.lathe('metal',9.2,.0,3+i*.62,[[0,0],[.19,.0],[.2,.46],[.11,.58],[.12,.7],[0,.7]])}
function treasury72(k,root,{box,solids,label,rng}){// the county's gold and wages
 for(const s of[-1,1])for(const z of[7,11,15,19]){box('darkMetal',s*7.9,1.2,z,2.4,2.4,1);for(const y of[.32,.95,1.58,2.2]){k.box('metal',s*7.9,y,z-.02,2.34,.04,1.06);if(y>2.1)continue;for(let i=0;i<6;i++){const g=(z+i+y*3)%3<1.2;k.box(g?'gold':'paper',s*7.9-.92+i*.37,y+.1,z-.3,.26,g?.1:.15,.22);if(g&&i%2)k.box('gold',s*7.9-.92+i*.37,y+.2,z-.3,.24,.09,.2)}}}
 for(let l=0;l<4;l++)for(let i=0;i<6-l;i++)for(let j=0;j<3;j++)k.box('gold',-1.05+l*.21+i*.42,.62+l*.135,14.4+j*.3+l*.05,.36,.12,.24);box('wood',0,.28,14.7,3.2,.56,1.5);solids.push({x:0,z:14.7,w:3.2,d:1.5,y0:0,y1:1.2});
 k.cylinder('metal',0,2.1,23.7,1.75,.45,Math.PI/2);k.cylinder('darkMetal',0,2.1,23.42,1.45,.14,Math.PI/2);k.torus('brass',0,2.1,23.3,.52,.045);for(let i=0;i<6;i++){const a=i*Math.PI/3;k.beam('brass',[0,2.1,23.3],[Math.cos(a)*.52,2.1+Math.sin(a)*.52,23.3],.028);k.cylinder('metal',Math.cos(a)*1.2,2.1+Math.sin(a)*1.2,23.34,.11,.16,Math.PI/2)}
 for(const x of[-3.2,3.2]){desk(k,x,8);chair(k,x,9.1);solids.push({x,z:8,w:2,d:1,y0:0,y1:1.4})}for(let x=-5.9;x<6;x+=.3)if(Math.abs(x)>1.1)k.cylinder('darkMetal',x,1.7,4.6,.022,3.4);k.box('darkMetal',0,3.4,4.6,12,.1,.1);solids.push({x:-3.5,z:4.6,w:4.9,d:.1,y0:0,y1:3.4},{x:3.5,z:4.6,w:4.9,d:.1,y0:0,y1:3.4});label('H.M. TREASURY · COUNTY RESERVE',0,4.55,1,6.4,.6);label('TWO KEYS · TWO OFFICERS',0,4.5,23.9,3.6,.36)}
function exchange72(k,root,{box,solids,label,rng}){// the switchboards that joined every bunker in the county
 for(const s of[-1,1]){box('darkWood',s*8.7,1.35,12,1.1,2.7,17);const x=s*8.12;for(let i=0;i<8;i++){const z=4.5+i*2.12;k.box('black',x,1.72,z,.05,1.05,1.8);for(let r=0;r<5;r++)k.box('brass',x-s*.03,1.35+r*.18,z,.012,.03,1.62);for(let c=0;c<5;c++){const a=z-.7+rng()*1.4,b=z-.7+rng()*1.4;k.beam(c%2?'red':'fabric',[x-s*.05,1.35+rng()*.75,a],[x-s*.22,1.02,b],.009)}k.box('wood',s*7.86,.94,z,.62,.06,1.9);k.box('indicator',x-s*.035,2.18,z-.6+rng()*1.2,.01,.03,.04);chair(k,s*7.1,z,s>0?-Math.PI/2:Math.PI/2)}solids.push({x:s*8.2,z:12,w:2,d:17,y0:0,y1:2.7})}
 for(const x of[-2.1,2.1])for(const z of[7,12,17]){box('green',x,1.15,z,1.5,2.3,1);for(let r=0;r<7;r++)k.box('metal',x,.3+r*.28,z-.52,1.3,.14,.03);k.box('indicator',x+.5,2.05,z-.53,.12,.03,.02)}
 for(let i=0;i<5;i++){const x=-3+i*1.5;k.cylinder('white',x,3.6,23.86,.3,.05,Math.PI/2);k.torus('brass',x,3.6,23.82,.3,.022);k.box('black',x,3.68,23.81,.018,.17,.01);k.box('black',x+.05,3.6,23.81,.11,.014,.01)}label('LONDON    BERLIN    MOSCOW    WASHINGTON    READING',0,3.08,23.9,7.6,.26);label('GOVERNMENT EXCHANGE · TALK SHORT',0,4.6,1,6.4,.55)}
const ROOMS72={armoury(k,root,{box,solids,label,rng}){
 for(const s of[-1,1]){k.box('wood',s*9.35,.14,12,.7,.28,18);k.box('wood',s*9.62,1.16,12,.1,.12,18);k.box('green',s*9.72,1.6,12,.06,3.2,18.2);for(let i=0;i<34;i++)if(rng()>.16)oldGun(k,s*9.34,.86,3.4+i*.52,s>0?-Math.PI/2:Math.PI/2,s>0?(i%7===6?2:0):i%4===3?0:1,true);solids.push({x:s*9.4,z:12,w:.9,d:18.4,y0:0,y1:1.7})}
 for(const x of[-3.4,3.4])for(const z of[6.5,11,15.5]){crate72(k,x,z,0,1.5,.55,.8,.05*(z-11));crate72(k,x+.15,z+.05,.55,1.3,.5,.7,-.1);if(z!==11)crate72(k,x-.1,z,1.05,1.1,.42,.6,.22,'khaki');solids.push({x,z,w:1.6,d:.95,y0:0,y1:1.4})}
 table(k,0,19.4,5.2,1.3,'wood');solids.push({x:0,z:19.4,w:5.2,d:1.3,y0:0,y1:.9});oldGun(k,-1.3,.87,19.3,1.35,2);oldGun(k,.7,.87,19.5,1.8,0);oldGun(k,1.7,.87,19.2,1.5,1);for(let i=0;i<9;i++)k.cylinder('brass',-.35+i*.07,.88,19.8,.013,.075);k.cylinder('khaki',2.2,.9,19.7,.05,.12);
 for(let i=0;i<5;i++){k.lathe('olive',-2.6+i*1.3,1.8,23.55,[[0,.16],[.11,.13],[.155,.02],[.19,-.02],[.18,-.03],[0,-.02]]);k.box('darkMetal',-2.6+i*1.3,1.77,23.8,.04,.04,.4)}k.box('wood',0,1.68,23.7,6.8,.05,.5);
 label('ARMOURY · DRAW WEAPONS HERE',0,4.6,1,6,.55);label('CHECK CHAMBER CLEAR',0,3.3,23.9,3.2,.36)}};
// ---- printed faces ----
const FONT7='"Gill Sans","Gill Sans MT","GC Sans","Outfit","Trebuchet MS",sans-serif';
function printFaces(sheet,faces,o={}){// puts every sign of a place on one sheet; gives back the oblong each one got
 const W=sheet.c.width,H=sheet.c.height,x=sheet.x,A=faces.map((f,i)=>({f,i,w:f.s.w,h:f.s.h,n:f.s.text.split('\n').length})).sort((a,b)=>b.h-a.h);let k=230;const lay=k=>{let px=2,py=2,row=0;for(const a of A){a.pw=Math.min(W-6,Math.round(Math.max(24,a.w*k)));a.ph=Math.min(H-6,Math.round(Math.max(14,a.h*k)));if(px+a.pw+3>W){px=2;py+=row+3;row=0}a.x=px;a.y=py;px+=a.pw+3;row=Math.max(row,a.ph);if(py+row+2>H)return false}return true};while(!lay(k)&&k>14)k*=.93;
 x.fillStyle='#20261f';x.fillRect(0,0,W,H);const R=[];for(const a of A){const o8=a.f.s.o||{},bg=o8.background||'#2d3e35',fg=o8.color||'#ddd7b5';x.save();x.beginPath();x.rect(a.x,a.y,a.pw,a.ph);x.clip();x.fillStyle=bg;x.fillRect(a.x,a.y,a.pw,a.ph);if(o8.draw)o8.draw(x,a.x,a.y,a.pw,a.ph);else{
   const L=a.f.s.text.split('\n'),fh=a.ph/(L.length*1.22+.28);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';let s=fh;for(const t of L){x.font=`700 ${fh}px ${FONT7}`;const w=x.measureText(t).width;if(w>a.pw*.9)s=Math.min(s,fh*a.pw*.9/w)}x.font=`700 ${s}px ${FONT7}`;L.forEach((t,j)=>x.fillText(t,a.x+a.pw/2,a.y+a.ph/2+(j-(L.length-1)/2)*s*1.2));
   if(o8.border!==false&&a.ph>18){x.strokeStyle=fg;x.globalAlpha=.75;x.lineWidth=Math.max(1,a.ph*.025);const q=a.ph*.07;x.strokeRect(a.x+q,a.y+q,a.pw-2*q,a.ph-2*q);x.globalAlpha=1}}
  // sixty years of damp and hands
  x.globalAlpha=.16;x.fillStyle='#3b2a14';for(let j=0;j<7;j++){const r=a.ph*(.1+Math.random()*.4);x.beginPath();x.ellipse(a.x+Math.random()*a.pw,a.y+a.ph*(Math.random()<.5?0:1),r*1.6,r,0,0,7);x.fill()}x.restore();R[a.i]=[(a.x+.5)/W,1-(a.y+a.ph-.5)/H,(a.x+a.pw-.5)/W,1-(a.y+.5)/H]}sheet.t.needsUpdate=true;return R}
function facesGeo(faces,rects,lit){const B=new Buf7(faces.length*4+4),e=V3(0,0,0),n=V3(0,0,1),nm=new THREE.Matrix3;faces.forEach(({s,m},i)=>{const R=rects[i];if(!R)return;B.room(4,6);nm.getNormalMatrix(m);n.set(0,0,1).applyMatrix3(nm).normalize();const z=s.o?.flat?(s.o.lift??.004):SIGN_DEPTH/2+.004;e.set(0,0,0).applyMatrix4(m);lit.pick([e.x-s.w/2,e.y-s.h/2,e.z-s.w/2,e.x+s.w/2,e.y+s.h/2,e.z+s.w/2]);for(let j=0;j<4;j++){const a=j&1,b=j>>1;e.set((a-.5)*s.w,(b-.5)*s.h,z).applyMatrix4(m);const v=B.v+j;B.p.set([e.x,e.y,e.z],v*3);B.n.set([n.x*127,n.y*127,n.z*127],v*4);B.u.set([a?R[2]:R[0],b?R[3]:R[1]],v*2);const g=s.o?.glow||1,t=Math.sqrt(Math.min(4,g)/4)*255;B.c.set([t,t,t,255],v*4);B.m.set([0,120,0,0],v*4);lit.at(e.x+n.x*.03,e.y+n.y*.03,e.z+n.z*.03,n.x,n.y,n.z,true);for(let c=0;c<3;c++)B.l[v*4+c]=Math.sqrt(Math.min(1,OL[c]/LMAX))*65535;B.l[v*4+3]=Math.sqrt(Math.min(1,OL[3]))*65535}B.i.set([B.v,B.v+1,B.v+3,B.v,B.v+3,B.v+2],B.k);B.v+=4;B.k+=6});return B}
// ---- the look: one kind of surface for everything, light from the building, a torch, the nearest lamps for the shine ----
const{Fn:F7,vec2:v2,vec3:v3,vec4:v4,float:f1,uniform:un,texture:tx7,attribute:at7,varyingProperty:vp,positionLocal:pL,normalLocal:nL,positionWorld:pW,cameraPosition:cP,modelWorldMatrix:mW,mix:mx7,smoothstep:ss7,dot:dt7,normalize:nz7,length:ln7,cross:cr7,select:sl7,max:mx,abs:ab7,floor:fl7,fract:fr7,sin:sn7,uv:uv7}=T7;
class Look7{
 constructor(q="medium"){this.low=q==="low";this.high=q==="high";const v=(x=0,y=0,z=0)=>un(new THREE.Vector3(x,y,z));
  // pw lamps on, al alarm light, sc light of the outside picture, t time, hz haze, gain for the place it is drawn in, fp fd fc torch, mp mc muzzle
  this.U={pw:un(1),al:v(),sc:v(.6,.7,.8),t:un(0),hc:v(.03,.027,.022),hz:un(.006),gain:un(1),fp:v(),fd:v(0,0,-1),fc:v(),mp:v(),mc:v(),lp:[v(),v(),v()],lc:[v(),v(),v()],amb:un(0),con:un(0)};this.junk=[];this.sheets=[]}
 async load(){if(this.T)return this;const get=async f=>{const r=await fetch("interiors/silo72_"+f+".webp"),b=await createImageBitmap(await r.blob()),n=this.low?256:512,c=document.createElement("canvas");c.width=n;c.height=n*6;const x=c.getContext("2d",{willReadFrequently:true});x.imageSmoothingQuality="high";x.drawImage(b,0,0,n,n*6);b.close?.();const t=new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0,0,n,n*6).data.buffer),n,n,6);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.colorSpace=f==="a"?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=this.low?2:this.high?8:4;t.needsUpdate=true;c.width=c.height=1;this.junk.push(t);return t};
  const[a,n]=await Promise.all([get("a"),get("n")]);this.T={a,n};return this}
 // light that moves: torch, muzzle, and the shine of the three nearest lamps; bk = the light worked out beforehand
 moving(p,N,n,r,bk){const U=this.U,V=nz7(cP.sub(p)).toVar(),a2=r.mul(r).toVar(),a4=a2.mul(a2).toVar(),df=v3(0,0,0).toVar(),sp=v3(0,0,0).toVar(),re=f1(0).toVar();const shine=L=>{const h=nz7(L.add(V)),nh=dt7(n,h).max(0),lh=dt7(L,h).max(.12),d=nh.mul(nh).mul(a4.sub(1)).add(1.0004);return a4.div(d.mul(d).mul(lh.mul(lh)).mul(r.mul(4).add(2))).min(22)};
  {const T=U.fp.sub(p),d=ln7(T),L=T.div(d.max(.01)),c=dt7(L.negate(),U.fd),k=ss7(.80,.965,c).mul(.8).add(ss7(.965,.995,c).mul(.55)).mul(ss7(.70,.80,c).mul(.25).add(.75)).div(d.mul(d).mul(.15).add(2.1)),nl=dt7(n,L).max(0);df.addAssign(U.fc.mul(k.mul(nl)));sp.addAssign(U.fc.mul(k.mul(nl).mul(shine(L))))}
  {const T=U.mp.sub(p),d=ln7(T),L=T.div(d.max(.01)),k=f1(1).div(d.mul(d).mul(.5).add(.35)),nl=dt7(n,L).mul(.8).add(.2).max(0);df.addAssign(U.mc.mul(k.mul(nl)))}
  const lum=dt7(bk,v3(.3,.5,.2)),open=ss7(.01,.22,lum);
  for(let i=0;i<(this.low?1:3);i++){const T=U.lp[i].sub(p),d2=dt7(T,T).add(.05),L=T.mul(d2.inverseSqrt()),nl=dt7(n,L).max(0),g=f1(1).div(d2.mul(.7).add(.8));sp.addAssign(U.lc[i].mul(U.pw).mul(open).mul(nl.mul(shine(L)).mul(g)));re.addAssign(nl.sub(dt7(N,L).max(0)).mul(g))}
  return{df,sp,re,V}}
 haze(c,p){const d=ln7(cP.sub(p)).sub(2).max(0);return mx7(this.U.hc,c,d.mul(this.U.hz).negate().exp())}
 stuff(o={}){const t=new Qt,U=this.U,T=this.T,vN=vp("vec3",o.id+"N"),vU=vp("vec2",o.id+"U"),vC=vp("vec3",o.id+"C"),vL=vp("vec4",o.id+"L"),vK=vp("vec4",o.id+"K");t.fog=false;if(o.glass){t.transparent=true;t.depthWrite=false}t.side=o.side??Bo;
  t.positionNode=F7(()=>{vN.assign(mW.mul(v4(nL,0)).xyz);vU.assign(uv7());const c=at7("gc","vec4").rgb;vC.assign(c.mul(c).mul(4));const l=at7("gl","vec4");vL.assign(l.mul(l).mul(v4(LMAX,LMAX,LMAX,1)));vK.assign(at7("gk","vec4").mul(255));return pL})();
  t.fragmentNode=F7(()=>{const N=nz7(vN).toVar(),kind=fl7(vK.w.add(.5).div(50)),seed=fr7(vK.w.add(.5).div(50)),layer=fl7(vK.x.add(.5)),R0=vK.y.div(255),me=vK.z.div(255),p=pW;
   let A,n,r,wear=f1(1);
   if(o.map){const s=tx7(o.map,vU);A=s.rgb.mul(vC);n=N;r=f1(.45)}else{const s=tx7(T.a,vU).depth(layer).rgb.toVar(),m=tx7(T.n,vU).depth(layer).toVar();
    // big slow stains, so that no wall looks like the next
    const big=tx7(T.a,p.xz.add(p.yy.mul(v2(.83,.57))).mul(.071)).depth(f1(0)).g,st=big.sub(.33).mul(1.5).clamp(-.42,.32);
    const paint=layer.equal(1),chip=ss7(.95,1.5,s.r.div(s.g.max(.02))),pn=s.g.div(.062).clamp(.45,1.6);
    A=sl7(paint,mx7(vC.mul(pn.mul(.45).add(.55)),v3(.20,.105,.045),chip.mul(f1(1).sub(me.mul(.35))).mul(.8)),s.mul(vC)).mul(st.add(1)).toVar();
    const up=cr7(sl7(ab7(N.y).lessThan(.9),v3(0,1,0),v3(0,0,1)),N).normalize(),bt=cr7(N,up),k=m.xy.mul(2).sub(1).mul(this.low?.6:1);n=nz7(N.add(up.mul(k.x)).add(bt.mul(k.y))).toVar();r=R0.mul(m.z.mul(.5).add(.62)).clamp(.1,1).toVar()}
   const b0=vL.rgb.max(0),bk=b0.mul(U.pw).add(dt7(b0,v3(.3,.5,.2)).mul(U.al)).add(U.sc.mul(vL.w.max(0))).add(U.amb).toVar(),lb=dt7(bk,v3(.3,.5,.2)).toVar();bk.mulAssign(mx7(f1(1),lb.div(lb.add(.11)).mul(1.36),U.con));const q=this.moving(p,N,n,r,bk);
   const rel=o.map?f1(1):q.re.mul(1.25).add(1).clamp(.45,1.7),F0=mx7(v3(.045,.045,.045),A,me),fr=f1(1).sub(dt7(n,q.V).clamp(0,1)).max(1e-4).pow(5),env=bk.mul(F0.add(fr.mul(f1(1).sub(r)).mul(.5))).mul(f1(1.15).sub(r.mul(.7)));
   let c=A.mul(f1(1).sub(me.mul(.78))).mul(bk.mul(rel).add(q.df)).add(q.sp.mul(F0)).add(env);
   if(o.map)c=c.add(A.mul(U.pw.mul(.05).add(.012)));
   // lamps and dials
   const fk=sl7(seed.greaterThan(.93),ss7(-.2,.25,sn7(U.t.mul(23)).add(sn7(U.t.mul(7.3))).add(sn7(U.t.mul(3.1)))),f1(1)),rim=dt7(N,q.V).max(0).mul(.35).add(.72);
   c=sl7(kind.equal(1),vC.mul(rim).mul(U.pw.mul(fk)).mul(1.25).add(.01),sl7(kind.equal(2),vC,sl7(kind.equal(3),v3(.012,.018,.016).add(bk.mul(fr.mul(.55).add(.05))),c)));
   c=c.max(0).min(40).mul(U.gain);if(o.glass){const a=fr.mul(.6).add(.13);return v4(this.haze(bk.mul(fr.mul(.9).add(.05)).add(q.sp.mul(.05)).mul(U.gain),p),a)}return v4(this.haze(c,p),1)})();this.junk.push(t);return t}
 get solid(){return this._s||=this.stuff({id:"s7"})}get pane(){return this._g||=this.stuff({id:"g7",glass:true})}
 // the great screen: what the camera above the ground sees, with years of dust on its glass
 screen(map,big){const U=this.U,t=new Qt,vU=vp("vec2","scU7");t.fog=false;t.positionNode=F7(()=>{vU.assign(uv7());return pL})();
  t.fragmentNode=F7(()=>{const u=vU,s=tx7(map,v2(u.x,u.y.oneMinus())).rgb,d=u.sub(.5).mul(v2(.65,1)),e=ss7(.10,.62,ln7(d)),g=tx7(this.T.a,u.mul(v2(2.1,.6)).add(.31)).depth(f1(0)).g,g2=tx7(this.T.a,u.mul(v2(6.3,1.7))).depth(f1(3)).g,dirt=g.sub(.2).max(0).mul(.30).add(g2.sub(.25).max(0).mul(.16)).add(e.mul(.22)).clamp(0,.6);let c=mx7(s,v3(.20,.21,.17).mul(dt7(s,v3(.3,.5,.2)).mul(1.1).add(.03)),dirt).mul(f1(1).sub(e.mul(.35)));
   c=c.mul(sn7(u.y.mul(big?900:420)).mul(.035).add(.965)).mul(ss7(.0,.012,fr7(u.x.mul(big?10:3)).sub(.5).abs().sub(.0)).mul(0).add(1));return v4(this.haze(c.mul(U.pw.mul(.85).add(.15)).mul(1.15).mul(U.gain),pW),1)})();this.junk.push(t);return t}
 sheet(){// a drawn page for the signs of one place; pages are used again
  let s=this.sheets.find(s=>!s.busy);if(!s){const c=document.createElement("canvas");c.width=1024;c.height=512;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=this.low?2:4;s={c,x:c.getContext("2d"),t,m:this.stuff({id:"p"+this.sheets.length+"7",map:t})};this.sheets.push(s);this.junk.push(t)}s.busy=true;return s}
 dispose(){for(const j of this.junk)j.dispose?.();this.junk.length=0}}
// ---- the round shaft: one sixth of a level is worked out and set down six times on every level ----
const R7=SILO.wellRadius,O7=SILO.deckOuter,H7=SILO.levelHeight,C7=SILO.stairColumn,S7=SILO.stairRadius,GAP7=Math.asin((SILO.landingHalf+.02)/R7);
function sectorParts(k,d){// d: 2 near, 1 middle, 0 far
 const seg=d>1?24:d?12:6,P=TAU/12,gapR=2.05/O7;
 k.arc('concrete',R7,O7,.42,-.42,-P,P*2,seg);if(d)k.arc('darkConcrete',R7-.08,R7+.5,.72,-.67,-P,P*2,seg);
 if(d){for(const[a,b]of[[-P,-gapR],[gapR,P]])k.arc('darkConcrete',O7-.2,O7+.2,3.35,0,a,b-a,d>1?8:4)}else k.arc('darkConcrete',O7-.2,O7,3.35,0,-P,P*2,6);
 k.arc('concrete',O7-.3,O7+.3,H7-3.35,3.35,-P,P*2,seg);
 for(const a of[-.28,0,.28]){const r=O7-.36,c=Math.cos(a),s=Math.sin(a),ry=Math.PI/2-a;k.box('window',c*(r-.1),6.7,s*(r-.1),2.3,1.65,.04,ry);if(d){k.box('darkMetal',c*r,6.7,s*r,2.6,1.9,.13,ry);k.box('metal',c*(r-.15),6.7,s*(r-.15),.05,1.75,.08,ry)}if(d>1){k.portal('concrete',c*(r-.16),5.75,s*(r-.16),2.46,1.9,.14,ry,.31,.10);k.box('metal',c*(r-.15),7.1,s*(r-.15),2.3,.04,.06,ry)}}
 if(d)for(const y of d>1?[3.42,3.60,8.77,8.95]:[3.5,8.86])k.arc('darkConcrete',O7-.37,O7-.30,d>1?.055:.2,y,-P,P*2,seg);
 for(let i=0;i<4;i++){const a=((i+1)/5-.5)*TAU/6,r=O7-1,x=Math.cos(a)*r,z=Math.sin(a)*r;if(d>1){k.cylinder('concrete',x,H7/2,z,.68,H7);k.cylinder('darkConcrete',x,1.18,z,.71,.24);k.cylinder('lamp',x,1.6,z,.72,.59);for(const y of[1.27,1.94])k.torus('darkMetal',x,y,z,.75,.044,Math.PI/2);for(let c=0;c<10;c++){const q=c*TAU/10;k.beam('darkMetal',[x+Math.cos(q)*.725,1.3,z+Math.sin(q)*.725],[x+Math.cos(q)*.725,1.9,z+Math.sin(q)*.725],.018)}for(const y of[3.4,8.8])k.torus('darkConcrete',x,y,z,.72,.045,Math.PI/2);for(let f=0;f<12;f++){const q=f*TAU/12;for(const[y,h]of[[.61,1.05],[5.33,6.64]])k.beam('darkConcrete',[x+Math.cos(q)*.666,y-h/2,z+Math.sin(q)*.666],[x+Math.cos(q)*.666,y+h/2,z+Math.sin(q)*.666],.018)}for(const y of[.12,9.84])k.cylinder('concrete',x,y,z,.73,.2)}
  else{const g=cylRaw(d?10:6,d?3:1);k.mesh(g,'concrete',x,H7/2,z,.68,H7,.68,0,0,0,[.68,H7]);k.mesh(cylRaw(d?10:6),'lamp',x,1.6,z,.72,.59,.72,0,0,0,[.72,.59])}
  const la=a+.045;if(d)fixture(k,Math.cos(la)*(O7-.9),3.15,Math.sin(la)*(O7-.9),1.1,false,i===0);else k.box('lamp',Math.cos(la)*(O7-.9),3.1,Math.sin(la)*(O7-.9),1.1,.05,.14)}}
const NEWELS7=(k,d)=>{for(let b=1;b<=3;b++)for(const s of[-1,1]){const p=landingPoint(b,NEWEL.x,s*NEWEL.z);if(d>1)buildNewel(k,p.cx,p.cz,H7);else if(d)buildNewel(k,p.cx,p.cz,H7,{slats:8,rings:false});else k.mesh(cylRaw(6),'concrete',p.cx,H7/2,p.cz,.24,H7,.24,0,0,0,[.24,H7])}};
function landingParts(k,d){const n=d>1?112:d?48:28,path=Array.from({length:n+1},(_,i)=>{const a=GAP7+(TAU-GAP7*2)*i/n;return[Math.cos(a)*(R7+.04),0,Math.sin(a)*(R7+.04)]});
 if(d)sweepParapet(k,path,d>1?6:3);else k.arc('concrete',R7-.09,R7+.17,1.12,0,GAP7,TAU-GAP7*2,28);
 k.box('concrete',(terminalStart+R7+.3)/2,-.2,0,R7+.3-terminalStart,.4,(SILO.landingHalf+.16)*2);for(const s of[-1,1])sweepParapet(k,straightPath(BRIDGE_GUARD_START,NEWEL.x,s*guardZ),d>1?6:3);
 if(d){k.box('darkConcrete',(S7+R7)/2,-.85,0,R7-S7,.85,1.1);if(d>1)for(let x=S7+.5;x<R7;x+=1.4)k.box('yellow',x,.012,-1.56,.65,.025,.08)}}
function coreParts(k,d){k.mesh(cylRaw(d>1?32:d?18:10,d?5:1),'concrete',0,H7/2,0,C7,H7,C7,0,0,0,[C7,H7]);for(let j=0;j<8;j++){const a=j*TAU/8;for(const e of d>1?[-.06,0,.06]:[0])k.box('darkMetal',Math.cos(a+e)*(C7+.018),H7/2,Math.sin(a+e)*(C7+.018),d>1?.12:.4,H7-.5,.04,Math.PI/2-a-e);if(j%2===0)for(const y of[2.7,7.1]){const x=Math.cos(a)*(C7+.19),z=Math.sin(a)*(C7+.19);if(d>1){k.cylinder('metal',Math.cos(a)*(C7+.17),y,Math.sin(a)*(C7+.17),.19,1.95);k.cylinder('lamp',x,y,z,.17,1.72);k.sphere('lamp',x,y+.87,z,.17);k.sphere('lamp',x,y-.87,z,.17);for(const q of[-.47,.47])k.torus('darkMetal',x,y+q,z,.185,.025,Math.PI/2)}else k.mesh(cylRaw(6),'lamp',x,y,z,.18,1.9,.18,0,0,0,[.18,1.9])}}}
function flightParts(k,d){if(d>1)buildStairFlight(k,{quality:6,density:40});else buildStairFlight(k,{steps:d?36:24,quality:3,density:d?12:6})}
// the lamps every part of the shaft sees: collars, wall lamps and the lights on the spine, three levels of them
function shaftLamps(cx=0){const L=[],w=[1,.906,.735],cw=[.83,.95,.98];for(const l of[-1,0,1]){const y=l*H7;PYLON_ANGLES.forEach((a,j)=>{L.push({p:[Math.cos(a)*(O7-1),y+1.6,Math.sin(a)*(O7-1)],c:w.map(v=>v*10)});const b=a+.045,c=j%4===0?cw:w;L.push({p:[Math.cos(b)*(O7-.9),y+2.95,Math.sin(b)*(O7-.9)],c:c.map(v=>v*6.5)})});for(let j=0;j<4;j++)for(const h of[2.7,7.1]){const a=j*TAU/4+cx;L.push({p:[Math.cos(a)*(C7+.55),y+h,Math.sin(a)*(C7+.55)],c:w.map(v=>v*11)})}}return L}
const AMB7=[.15,.137,.113];
// ---- where you can walk in the shaft: known by numbers, not by boxes ----
const ang7=a=>{a%=TAU;return a<0?a+TAU:a},rel7=a=>{a=ang7(a);return a>Math.PI?a-TAU:a};
const flightY=(l,a)=>{// height of the flight that starts at the landing of level l, at angle a
 const q=ang7(a-landingAngle(l));return q>STAIR_SWEEP?null:levelY(l)+stairStepY(Math.min(SILO.stairSteps-1,Math.floor(q/STAIR_SWEEP*SILO.stairSteps)))};
class Walk7{
 constructor(place){this.w=place;this.lo=1;this.hi=SILO.levels}
 // the nearest point you may stand on; x,z from the middle of the shaft, y height, r half your width
 shaft(x,z,y,r,o){let best=1e9,bx=x,bz=z,by=y;const R=Math.hypot(x,z)||1e-6,A=Math.atan2(z,x),put=(px,pz,py)=>{const d=(px-x)**2+(pz-z)**2+(py-y)**2*.35;if(d<best){best=d;bx=px;bz=pz;by=py}};
  for(let l=Math.max(1,levelAt(y)-1),e=Math.min(SILO.levels,levelAt(y)+1);l<=e;l++){const Y=levelY(l),up=Math.abs(y-Y);
   if(up<1.5){// the gallery
    const q=Math.max(R7+.17+r,Math.min(O7-.2-r,R));put(x/R*q,z/R*q,Y);
    // the bridge
    const a=landingAngle(l),c=Math.cos(a),s=Math.sin(a),u=x*c+z*s,v=-x*s+z*c,w=SILO.landingHalf-r,uu=Math.max(C7+r*.6,Math.min(R7+1.3,u)),vv=Math.max(-w,Math.min(w,v)),h=Math.hypot(uu,vv),f=h<C7+r?(C7+r)/h:1;put((uu*c-vv*s)*f,(uu*s+vv*c)*f,Y);
    // doorways that stand open
    if(R>O7-2.4)for(let j=0;j<6;j++){const D=this.w.door(l,j);if(!D||D.amount<.55)continue;const da=j*TAU/6,dc=Math.cos(da),ds=Math.sin(da),t=x*dc+z*ds-O7,n=-x*ds+z*dc,m=1.95-r,tt=Math.max(-1.4,Math.min(1.2,t)),nn=Math.max(-m,Math.min(m,n));put((tt+O7)*dc-nn*ds,(tt+O7)*ds+nn*dc,Y)}}
   if(l>1){// the flight up from this level
    const a=landingAngle(l),q=rel7(A-a-STAIR_SWEEP/2),h=STAIR_SWEEP/2-.02,gt=this.w.o?.gate?.(l),gq=gt==null?null:gt-STAIR_SWEEP/2,qq=gq==null?Math.max(-h,Math.min(h,q)):q<gq?Math.max(-h,Math.min(gq-.075,q)):Math.max(gq+.075,Math.min(h,q)),fy=flightY(l,qq+a+STAIR_SWEEP/2);if(fy!=null&&Math.abs(fy-y)<1.5){const m=Math.max(C7+r,Math.min(railRadius-.16-r,R)),b=qq+a+STAIR_SWEEP/2;put(Math.cos(b)*m,Math.sin(b)*m,fy)}}}
  o.x=bx;o.z=bz;o.y=by;
  // the columns
  const l=levelAt(by-.01+.5);if(Math.hypot(bx,bz)>R7-1.5){const a=Math.atan2(bz,bx);for(const p of PYLON_ANGLES)if(Math.abs(rel7(a-p))<.12)this.col(o,Math.cos(p)*(O7-1),Math.sin(p)*(O7-1),.70+r);for(let b=1;b<=3;b++)for(const s of[-1,1]){const p=landingPoint(b,NEWEL.x,s*NEWEL.z);this.col(o,p.cx,p.cz,.25+r)}}return o}
 col(o,x,z,r){const dx=o.x-x,dz=o.z-z,d=Math.hypot(dx,dz);if(d<r&&d>1e-5){o.x=x+dx/d*r;o.z=z+dz/d*r}}
}
// ---- one place under the ground: the shaft, the rooms, the way up ----
class Deep72{
 constructor(look,o={}){this.look=look;this.o=o;this.root=new THREE.Group;this.root.matrixAutoUpdate=false;this.sets=[];this.levels=new Map;this.rooms=[];this.jobs=[];this.level=1;this.ready=false;this.low=look.low;this.keep=o.keep||(look.low?4:look.high?9:6);this.walk=new Walk7(this);this.feed=o.feed||null;this.p={x:0,y:0,z:0};this.lampList=[];this.t=0;this.progress=0;this.where={k:'shaft'}}
 mesh(buf,mat){const m=new at(buf.geo(),mat);m.matrixAutoUpdate=false;m.frustumCulled=true;return m}
 *bake(fn,mk,o){const k=new Kit;fn(k);const g=k.group();return yield*bakery(g,mk,{slice:this.slice||4,...o})}
 slice=5;
 *start(){// the shaft
  yield*(function*(l){const p=l.load();let d=false,er=null;p.then(()=>d=true,e=>{er=e;d=true});while(!d)yield;if(er)throw er})(this.look);
  const occ=new Shaft7(PYLON_ANGLES),mk=()=>new Lit7(shaftLamps(),{amb:AMB7,occ,floor:0}),opt={noLamps:true,step:1.6},add=(name,buf,n,turn)=>{const m=new we(buf.geo(),this.look.solid,n);m.frustumCulled=false;m.matrixAutoUpdate=false;m.instanceMatrix.setUsage(ve);m.count=0;m.name=name;this.root.add(m);this.sets.push(m);this[name]=m};
  const N=SILO.levels,steps=[['near',2,k=>sectorParts(k,2),18],['nearL',2,k=>landingParts(k,2),3],['nearN',2,k=>{NEWELS7(k,2);coreParts(k,2)},3],['nearF',2,k=>flightParts(k,2),4],['mid',1,k=>sectorParts(k,1),6*10],['midL',1,k=>landingParts(k,1),10],['midN',1,k=>{NEWELS7(k,1);coreParts(k,1)},10],['midF',1,k=>flightParts(k,1),10],['far',0,k=>sectorParts(k,0),6*N],['farL',0,k=>landingParts(k,0),N],['farN',0,k=>{NEWELS7(k,0);coreParts(k,0)},N],['farF',0,k=>flightParts(k,0),N]];
  let i=0;for(const[n,,f,c]of steps){const b=yield*this.bake(f,mk,opt);add(n,b.solid,c);this.progress=++i/(steps.length+3);yield}
  // the lid on top and the bottom of the well
  const cap=yield*this.bake(k=>{k.cylinder('darkConcrete',0,H7+.33,0,O7+1,.65);for(let i=0;i<12;i++){const a=i*TAU/12;k.beam('concrete',[Math.cos(a)*C7,H7-.6,Math.sin(a)*C7],[Math.cos(a)*O7,H7-.6,Math.sin(a)*O7],.35)}},mk,opt);this.cap=this.mesh(cap.solid,this.look.solid);this.root.add(this.cap);
  const pit=yield*this.bake(k=>{k.arc('rock',0,R7+.3,.4,-6.4,0,TAU,48);k.arc('darkConcrete',R7-.1,R7+.4,6,-6.2,0,TAU,48);k.cylinder('concrete',0,-3.2,0,C7,6.4)},()=>new Lit7([{p:[8,-3,5],c:[1,.35,.2]},{p:[-9,-3,-4],c:[1,.35,.2]}],{amb:[.03,.026,.02],occ:{blocked:()=>0,near:()=>1}}),opt);this.pit=this.mesh(pit.solid,this.look.solid);this.pit.matrix.makeTranslation(0,levelY(N),0);this.root.add(this.pit);
  // both ends of the stairs are closed by a last piece of parapet
  for(const s of[1,-1]){const b=yield*this.bake(k=>buildTerminalLanding(k,s),mk,opt),m=this.mesh(b.solid,this.look.solid),l=s>0?1:N;m.matrix.makeRotationY(-landingAngle(l)).setPosition(0,levelY(l),0);this.root.add(m)}
  // doors: one leaf for the left, one for the right, set down where they are needed
  for(const s of[-1,1]){const b=yield*this.bake(k=>{k.box('green',-s*.975,1.6,0,1.95,3.2,.12);k.box('darkMetal',-s*.975,2.15,-.075,1.25,.85,.04);k.box('window',-s*.975,2.15,-.105,1.1,.7,.02);k.box('brass',-s*1.7,1.35,-.12,.065,.34,.07);k.box('darkMetal',-s*.975,2.15,.075,1.25,.85,.04);k.box('window',-s*.975,2.15,.105,1.1,.7,.02);k.box('brass',-s*1.7,1.35,.12,.065,.34,.07);for(let z=0;z<5;z++)k.box('metal',-s*.975,.38+z*.11,-.08,1.45,.03,.025);for(const x of[.12,1.83])for(const y of[.2,1.05,3])k.cylinder('metal',-s*x,y,-.07,.03,.03,Math.PI/2)},()=>new Lit7([{p:[-2.2,3,-2.4],c:[3,2.7,2.2]},{p:[2.2,3,-2.4],c:[3,2.7,2.2]},{p:[0,4.6,3],c:[4,3.6,3]}],{amb:[.12,.11,.09],occ:{blocked:()=>0,near:()=>1}}),opt);add(s<0?'leafL':'leafR',b.solid,6*3)}
  const sr=yield*this.bake(k=>{k.portal('concrete',0,.01,0,3.9,3.2,.48,0,.34,.18);k.portal('metal',0,.02,-.27,3.85,3.16,.045,0,.32,.045)},()=>new Lit7([{p:[-2.4,3,-2.4],c:[3.4,3,2.5]},{p:[2.4,3,-2.4],c:[3.4,3,2.5]},{p:[0,4.4,3],c:[4,3.6,3]}],{amb:[.1,.09,.08],occ:{blocked:()=>0,near:()=>1}}),opt);add('frame7',sr.solid,6*3);
  this.lampsShaft=shaftLamps().filter(l=>l.p[1]>=0&&l.p[1]<H7);this.setLevel(this.level,true);this.progress=1;this.ready=true}
 // which levels are drawn how
 setLevel(l,force){if(l===this.level&&!force)return;this.level=l;const N=SILO.levels,M=new THREE.Matrix4,Y=new THREE.Vector3(0,1,0),near=[],mid=[],far=[],g=this.low?0:1;for(let i=1;i<=N;i++){const d=Math.abs(i-l);(d<=g?near:d<=(this.low?3:5)?mid:far).push(i)}
  const put=(m,L,six,turn,skip)=>{let n=0;for(const i of L){if(skip&&skip(i))continue;for(let j=0;j<(six?6:1);j++){M.makeRotationY(six?-j*TAU/6:turn?-landingAngle(i):0).setPosition(0,levelY(i),0);m.setMatrixAt(n++,M)}}m.count=n;m.instanceMatrix.needsUpdate=true};
  for(const[k,L]of[['near',near],['mid',mid],['far',far]]){put(this[k],L,true);put(this[k+'L'],L,false,true);put(this[k+'N'],L,false,false)}
  // flights belong to the level they start from
  const nf=[],mf=[],ff=[];for(let i=2;i<=N;i++){const d=Math.min(Math.abs(i-l),Math.abs(i-1-l));(i===l||i===l+1||i===l-1||i===l+2?nf:d<=(this.low?3:5)?mf:ff).push(i)}put(this.nearF,nf,false,true);put(this.midF,mf.slice(0,10),false,true);put(this.farF,ff.concat(mf.slice(10)),false,true);
  this.cap.visible=l<9;this.pit.visible=l>N-9;this.want()}
 lv(l){let e=this.levels.get(l);if(!e){e={l,doors:Array.from({length:6},(_,w)=>({w,l,amount:0,want:OPEN7.has(roomType(l,w))?1:0,room:null,type:roomType(l,w)})),used:0};this.levels.set(l,e)}return e}
 door(l,w){if(l<1||l>SILO.levels)return null;return this.lv(l).doors[w]}
 want(){const l=this.level;for(const i of[l,l-1,l+1])if(i>=1&&i<=SILO.levels&&!this.lv(i).plates&&!this.lv(i).busy){this.lv(i).busy=true;this.jobs.push({k:'plates',l:i,run:this.plates(i)})}}
 *plates(l){// numbers beside the doors, names above them
  const root=new THREE.Group,occ=new Shaft7(PYLON_ANGLES);for(let w=0;w<6;w++){const a=w*TAU/6,b=a+3.3/O7,n=TYPE_NAMES[roomType(l,w)];curvedWallSign(root,null,String(l).padStart(2,'0'),b,2.15,O7-.2,1.8,1.25,{background:'#34453b'});curvedWallSign(root,null,n,a,3.72,O7-.3,4.6,.55)}
  const p=landingPoint(l,13,-(SILO.landingHalf+.09+SIGN_DEPTH/2));addSign(root,'LEVEL '+String(l).padStart(2,'0'),[p.cx,.44,p.cz],2.4,.42,Math.PI-landingAngle(l));const q=landingPoint(l,13,SILO.landingHalf+.09+SIGN_DEPTH/2);addSign(root,'LEVEL '+String(l).padStart(2,'0'),[q.cx,.44,q.cz],2.4,.42,-landingAngle(l));
  {const k=new Kit;liftGate(k,l,root);root.add(k.group())}
  const b=yield*bakery(root,()=>new Lit7(shaftLamps(),{amb:AMB7,occ}),{noLamps:true}),s=this.look.sheet(),r=printFaces(s,b.faces);yield;const e=this.lv(l),g=new THREE.Group;g.matrixAutoUpdate=false;g.matrix.makeTranslation(0,levelY(l),0);g.add(this.mesh(b.solid,this.look.solid),this.mesh(facesGeo(b.faces,r,b.lit),s.m));e.plates=g;e.sheet=s;e.busy=false;this.root.add(g);
  for(const[i,o]of this.levels)if(Math.abs(i-this.level)>2&&o.plates){this.root.remove(o.plates);o.plates.traverse(m=>m.geometry?.dispose());o.plates=null;o.sheet.busy=false}}
 *room(l,w){const type=roomType(l,w),a=w*TAU/6,top=l===1&&w===0,g=top?buildTopFloor(MATS7):type==='bazaar'?buildBazaar(MATS7):buildRoom(MATS7,type,l,w,{}),u=g.userData;yield;if(top)rampParts(g,u);this.o.dress?.(g,u,l,w,type);yield;
  const scr=u.outsideScreen?screenLight(u.outsideScreen):null,b=yield*bakery(g,(L,B)=>new Lit7(L,{amb:type==='generator'||type==='mechanical'?[.10,.09,.07]:[.17,.16,.135],occ:new Grid7(B[0],B[2],B[3],B[5],top?.3:.2),floor:0,scr:top?topLight(u):scr}),{slice:this.slice});
  const r={l,w,type,top,u,g:new THREE.Group,lamps:b.lamps,at:this.t,cos:Math.cos(a),sin:Math.sin(a),live:[]};r.g.matrixAutoUpdate=false;r.g.matrix.makeRotationY(Math.PI/2-a).setPosition(r.cos*O7,levelY(l),r.sin*O7);
  r.g.add(this.mesh(b.solid,this.look.solid));if(b.glass.k)r.g.add(this.mesh(b.glass,this.look.pane));yield;if(b.faces.length){const s=r.sheet=this.look.sheet(),R=printFaces(s,b.faces);yield;r.g.add(this.mesh(facesGeo(b.faces,R,b.lit),s.m))}
  for(const s of b.screens){if(!this.feed)break;const m=new at(s.g,this.look.screen(this.feed,s.g.boundingSphere?.radius>6||s.g.attributes.position.count>400));m.matrixAutoUpdate=false;m.matrix.copy(s.m);m.renderOrder=1;r.g.add(m);(r.screens||=[]).push(m)}
  for(const v of b.live){const q=yield*bakery(v.g,()=>shift7(b.lit,v.m),{noLamps:true}),m=this.mesh(q.solid,this.look.solid);m.matrix.copy(v.m);m.userData={o:v.g,home:v.m.clone(),key:v.g.userData.live};v.g.userData.mesh=m;r.g.add(m);r.live.push(m)}
  yield;r.g.updateMatrixWorld?.(true);this.o.built?.(r);this.rooms.push(r);this.lv(l).doors[w].room=r;this.root.add(r.g);r.g.updateMatrixWorld(true);this.trim();return r}
 *passage(l){const types=Array.from({length:6},(_,w)=>roomType(l,w)),g=buildPassages(MATS7,l,types),b=yield*bakery(g,(L,B)=>new Lit7(L,{amb:[.05,.046,.04],occ:{blocked:()=>0,near:()=>1},floor:0}),{slice:this.slice}),e=this.lv(l),m=new THREE.Group;m.matrixAutoUpdate=false;m.matrix.makeTranslation(0,levelY(l),0);m.add(this.mesh(b.solid,this.look.solid));if(b.faces.length){const s=e.psheet=this.look.sheet();m.add(this.mesh(facesGeo(b.faces,printFaces(s,b.faces),b.lit),s.m))}e.pass=m;e.plamps=b.lamps;this.root.add(m);m.updateMatrixWorld(true);
  for(const[i,o]of this.levels)if(i!==l&&o.pass){this.root.remove(o.pass);o.pass.traverse(m=>m.geometry?.dispose());if(o.psheet)o.psheet.busy=false;o.pass=o.psheet=null}}
 drop(r){this.root.remove(r.g);r.g.traverse(m=>m.geometry?.dispose());if(r.sheet)r.sheet.busy=false;const d=this.lv(r.l).doors[r.w];d.room=null;d.amount=0;this.rooms.splice(this.rooms.indexOf(r),1);this.o.dropped?.(r)}
 trim(){const cur=this.where;while(this.rooms.length>this.keep){let o=null;for(const r of this.rooms)if(!(cur.r===r)&&!r.top&&!(r.l===this.level&&this.rooms.length<=this.keep+3)&&(!o||r.at<o.at))o=r;if(!o)break;this.drop(o)}}
 ask(l,w){if(this.lv(l).doors[w].room||this.jobs.some(j=>j.k==='room'&&j.l===l&&j.w===w))return;this.jobs.push({k:'room',l,w,run:this.room(l,w)})}
 // work for a few milliseconds
 work(ms){const T=performance.now();while(this.jobs.length){const j=this.jobs.find(j=>j.k==='room'&&j.l===this.level&&j.w===this.next)||this.jobs[0];if(j.k==='room'&&j.l!==this.level&&!j.on){this.jobs.splice(this.jobs.indexOf(j),1);continue}j.on=true;this.slice=Math.max(1,ms);let d;try{d=j.run.next()}catch(e){console.error('silo',e);window.S72ERR=String(e.stack||e);d={done:true}}if(d.done)this.jobs.splice(this.jobs.indexOf(j),1);if(performance.now()-T>ms)break}}
 // p: where you are, measured from the middle of the top level
 update(dt,p,ms=3){this.t+=dt;this.p=p;this.look.U.t.value+=dt;if(!this.ready){return}const l=levelAt(p.y+.6);this.setLevel(l);const R=Math.hypot(p.x,p.z),A=Math.atan2(p.z,p.x),w=this.next=((Math.round(A/(TAU/6))%6)+6)%6;
  this.locate(p);if(R>R7-5&&Math.abs(p.y-levelY(l))<2){this.ask(l,w);if(R>R7&&!this.low){const o=rel7(A-w*TAU/6)>0?(w+1)%6:(w+5)%6;if(!this.jobs.length)this.ask(l,o)}}
  const e=this.lv(l);if(this.where.k!=='shaft'&&(this.where.k==='pass'||this.where.lz>(this.low?10:2))&&!e.pass&&!e.pj&&l>1){e.pj=true;const s=this;this.jobs.unshift({k:'pass',l,on:true,run:(function*(){yield*s.passage(l);e.pj=false})()})}
  this.work(ms);this.doors(dt,p);this.shine(p)}
 locate(p){const R=Math.hypot(p.x,p.z),l=this.level,W=this.where;if(R<O7+.3){W.k='shaft';W.r=null;return}const t=this.lv(l);
  if(l===1){const r=t.doors[0].room,a=p.x-O7,b=-p.z;if(r&&a>.3&&(a<10?Math.abs(b)<10.2:Math.abs(b)<18.3||a>24&&b>0)){W.k='room';W.r=r;W.lx=b;W.lz=a;r.at=this.t;return}}
  const w=((Math.round(Math.atan2(p.z,p.x)/(TAU/6))%6)+6)%6,a=w*TAU/6,c=Math.cos(a),s=Math.sin(a),lz=p.x*c+p.z*s-O7,lx=p.x*s-p.z*c;if(R>51.4&&!(Math.abs(lx)<1.6&&lz<26)){W.k='pass';W.r=null;W.lz=lz;W.lx=lx;return}const r=t.doors[w].room;W.k='room';W.r=r;W.lx=lx;W.lz=lz;if(r)r.at=this.t}
 // from a room to the shaft and back: x across the room, z away from the shaft
 out(w,x,z){const a=w*TAU/6,c=Math.cos(a),s=Math.sin(a);return{x:(z+O7)*c+x*s,z:(z+O7)*s-x*c}}
 doors(dt,p){const M=new THREE.Matrix4,T=new THREE.Matrix4;let n=0;const L=[];for(let l=this.level-1;l<=this.level+1;l++){if(l<1||l>SILO.levels)continue;for(const d of this.lv(l).doors){const a=d.w*TAU/6,x=Math.cos(a)*O7,z=Math.sin(a)*O7,near=l===this.level&&Math.abs(p.y-levelY(l))<2&&(p.x-x)**2+(p.z-z)**2<(d.amount>.3?16:9.5),lock=this.o.locked?.(l,d.w),go=d.room&&!lock&&(near||d.hold||OPEN7.has(d.type)&&l===this.level)?1:0;if(go!==d.go){d.go=go;if(near||d.amount>.02)this.o.sound?.(go?'door':'shut',{x,y:levelY(l)+1.5,z})}d.amount+=Math.sign(go-d.amount)*Math.min(Math.abs(go-d.amount),dt*1.35);const q=d.amount*d.amount*(3-2*d.amount);
    M.makeRotationY(Math.PI/2-a).setPosition(x,levelY(l),z);this.frame7.setMatrixAt(n,M);for(const s of[-1,1]){T.makeRotationY(s*q*Math.PI*.52).setPosition(s*1.95,0,0);(s<0?this.leafL:this.leafR).setMatrixAt(n,T.premultiply(M))}n++}}
  for(const m of[this.leafL,this.leafR,this.frame7]){m.count=n;m.instanceMatrix.needsUpdate=true}
  // what is drawn: rooms you can see into
  const W=this.where;for(const r of this.rooms){const d=this.lv(r.l).doors[r.w];r.g.visible=r.l===this.level&&(W.r===r||W.k==='pass'||d.amount>.01)}for(const e of this.levels.values())if(e.pass)e.pass.visible=e.l===this.level&&(W.k==='pass'||W.k==='room'&&(W.lz>3||!this.low)||!this.low&&e.doors.some(d=>d.amount>.05));
  const deep=W.k==='pass'||W.k==='room'&&W.r&&this.lv(W.r.l).doors[W.r.w].amount<.01;for(const s of this.sets)s.visible=!deep;if(this.cap)this.cap.visible=!deep&&this.level<9}
 shine(p){// the three lamps that shine on wet and polished things
  const U=this.look.U,W=this.where,L=[];if(W.k==='room'&&W.r){for(const l of W.r.lamps){const q=this.out(W.r.w,l.p[0],l.p[2]);L.push([q.x,l.p[1]+levelY(this.level),q.z,l.c])}}else if(W.k==='pass'){for(const l of this.lv(this.level).plamps||[])L.push([l.p[0],l.p[1]+levelY(this.level),l.p[2],l.c])}else if(this.lampsShaft){const y=levelY(this.level);for(const l of this.lampsShaft)L.push([l.p[0],l.p[1]+y,l.p[2],l.c])}
  for(const l of L)l[4]=(l[0]-p.x)**2+(l[1]-p.y-1.6)**2+(l[2]-p.z)**2;L.sort((a,b)=>a[4]-b[4]);this.nearLamps=L.slice(0,4);for(let i=0;i<3;i++){const l=L[i];if(l){U.lp[i].value.set(l[0],l[1],l[2]).applyMatrix4(this.root.matrixWorld);U.lc[i].value.set(...l[3]).multiplyScalar(1.1)}else U.lc[i].value.set(0,0,0)}}
 // ---- feet and walls ----
 floor(x,z,y){const R=Math.hypot(x,z);const l=levelAt(y+.6),Y=levelY(l);if(R<O7+.25){let f=Y,b=1e9;if(R<R7+.2){for(const i of[l-1,l,l+1]){if(i<1||i>SILO.levels)continue;const a=landingAngle(i),u=x*Math.cos(a)+z*Math.sin(a),v=-x*Math.sin(a)+z*Math.cos(a),yy=levelY(i);if(u>C7-.5&&Math.abs(v)<2&&Math.abs(yy-y)<b){b=Math.abs(yy-y);f=yy}if(i>1&&R<S7+.2){const q=flightY(i,Math.atan2(z,x));if(q!=null&&Math.abs(q-y)<b){b=Math.abs(q-y);f=q}}}}return f}
  const w=this.where;if(l===1&&w.r?.top){let f=null;for(const q of w.r.u.floors)if(Math.abs(w0(x)-q.z)<=q.d/2+.02&&Math.abs(-z-q.x)<=q.w/2+.02&&q.y<=y+.7)f=Math.max(f??-99,q.y);const lz=x-O7;if(lz>63.9&&-z>22.6&&-z<29.4)return Math.max(0,Math.min(1,(lz-64)/44))*14;return f==null?Y:Y+f}return Y}
 collide(x,z,r,y,o={x:0,z:0}){o.x=x;o.z=z;for(let n=0;n<3;n++){const R=Math.hypot(o.x,o.z),px=o.x,pz=o.z;if(R<O7+.32){this.walk.shaft(o.x,o.z,y,r,o)}else this.hall(o,r,y);if(Math.abs(px-o.x)+Math.abs(pz-o.z)<1e-4)break}return o}
 hall(o,r,y){const keep=this.where,q={k:'room'};const sv={...keep};this.locate({x:o.x,y,z:o.z});const W={...this.where};Object.assign(this.where,sv);const Y=levelY(this.level);
  if(W.k==='pass'||W.k==='room'&&W.lz>24.6&&!W.r?.top){// the ring behind the rooms
   const R=Math.hypot(o.x,o.z),a=Math.atan2(o.z,o.x);let bx=0,bz=0,b=1e9;const put=(x,z)=>{const d=(x-o.x)**2+(z-o.z)**2;if(d<b){b=d;bx=x;bz=z}};const m=Math.max(PASSAGE.inner+.1+r,Math.min(PASSAGE.outer-.2-r,R));put(Math.cos(a)*m,Math.sin(a)*m);for(let w=0;w<6;w++){if(!hasRearPassage(this.level,roomType(this.level,w)))continue;const e=w*TAU/6,c=Math.cos(e),s=Math.sin(e),lz=o.x*c+o.z*s-O7,lx=o.x*s-o.z*c,n=1.5-r;const p=this.out(w,Math.max(-n,Math.min(n,lx)),Math.max(this.lv(this.level).doors[w].room?23:24.9,Math.min(27.6,lz)));put(p.x,p.z)}o.x=bx;o.z=bz;return}
  const w=W.r?.w??(((Math.round(Math.atan2(o.z,o.x)/(TAU/6))%6)+6)%6),a=w*TAU/6,c=Math.cos(a),s=Math.sin(a);let lz=o.x*c+o.z*s-O7,lx=o.x*s-o.z*c;if(!W.r){const p=this.out(w,Math.max(-1.6,Math.min(1.6,lx)),.2);o.x=p.x;o.z=p.z;return}
  const u=W.r.u,h=y-Y;for(let n=0;n<2;n++)for(const S of[u.solids,u.more])if(S)for(const b of S){if(b.off||b.y0>h+1.65||b.y1<h+.42)continue;let dx=lx-b.x,dz=lz-b.z;const q=b.ry||0,C=q?Math.cos(q):1,N=q?Math.sin(q):0,ux=q?dx*C-dz*N:dx,uz=q?dx*N+dz*C:dz,ex=b.w/2,ez=b.d/2;if(Math.abs(ux)>ex+r||Math.abs(uz)>ez+r)continue;const kx=Math.max(-ex,Math.min(ex,ux)),kz=Math.max(-ez,Math.min(ez,uz));let ox=ux-kx,oz=uz-kz;const D=ox*ox+oz*oz;if(D>=r*r)continue;let nx=ux,nz=uz;if(D>1e-8){const f=r/Math.sqrt(D);nx=kx+ox*f;nz=kz+oz*f}else{const l=ex+r-Math.abs(ux),m=ez+r-Math.abs(uz);if(l<m)nx=(ux<0?-1:1)*(ex+r);else nz=(uz<0?-1:1)*(ez+r)}lx=b.x+(q?nx*C+nz*N:nx);lz=b.z+(q?-nx*N+nz*C:nz)}
  if(W.r.top){for(const d of u.doors||[]){if(d.amount>.7)continue;if(Math.abs(lx-d.x)<2.1&&Math.abs(lz-d.z)<.25+r)lz=d.z+(lz<d.z?-1:1)*(.25+r)}if(lz>63.5)lx=Math.max(23+r,Math.min(29-r,lx));if(this.o.end&&lz>this.o.end)lz=this.o.end}
  else{lx=Math.max(-SILO.roomHalf+r,Math.min(SILO.roomHalf-r,lx))}
  const p=this.out(w,lx,lz);o.x=p.x;o.z=p.z}
 // how far a look or a shot goes: walks along the line
 ray(ox,oy,oz,dx,dy,dz,max){const s=.18;let y;for(let t=.1;t<max;t+=s){const x=ox+dx*t,z=oz+dz*t;y=oy+dy*t;if(this.solid(x,y,z))return t-s*.5}return max}
 solid(x,y,z){const R=Math.hypot(x,z),l=Math.max(1,Math.min(SILO.levels,Math.ceil(-y/H7+1e-6)+ (y>0?0:0)))||1,L=Math.max(1,Math.min(SILO.levels,Math.floor(-y/H7)+1+(y<0&&-y%H7!==0?0:0))),lv=y>=0?1:Math.min(SILO.levels,Math.floor(-y/H7-1e-9)+2),Y=levelY(lv),h=y-Y;if(R<C7)return true;
  if(R<O7+.25){if(R>R7&&h<0)return true;if(R>R7&&h>H7-.42)return true;if(R>R7-.05&&R<R7+.2&&h<1.12){const a=Math.atan2(z,x);if(Math.abs(rel7(a-landingAngle(lv)))>GAP7)return true}if(R>O7-.2){if(h>3.3)return true;const a=Math.atan2(z,x),w=((Math.round(a/(TAU/6))%6)+6)%6,d=this.lv(lv).doors[w];return!(Math.abs(rel7(a-w*TAU/6))<1.95/O7&&d.amount>.6)}
   if(R>O7-1.7&&R<O7-.3){const a=Math.atan2(z,x);for(const p of PYLON_ANGLES)if(Math.abs(rel7(a-p))<.03)return true}if(R<R7){const a=landingAngle(lv),u=x*Math.cos(a)+z*Math.sin(a),v=Math.abs(-x*Math.sin(a)+z*Math.cos(a));if(u>0&&v<1.96&&(h<0||h>H7-.4&&lv>1&&false))return true;if(u>S7&&v>1.72&&v<1.98&&h<1.12)return true;if(R<S7&&lv>1){const q=flightY(lv,Math.atan2(z,x));if(q!=null&&y<q&&y>q-.3)return true}}return false}
  if(lv!==this.level)return true;const sv={...this.where};this.locate({x,y,z});const W={...this.where};Object.assign(this.where,sv);if(W.k==='pass')return h<0||h>PASSAGE.height||R<PASSAGE.inner||R>PASSAGE.outer;if(!W.r)return true;if(h<0&&!(W.r.top&&W.lz>63))return true;if(h>(W.r.top?(W.lz<40&&W.lx<18.2?8.3:W.lz>64?rampY7(W.lz)+4.7:4.7):W.r.type==='bazaar'?9:5.75))return true;if(W.r.top&&W.lz>64)return W.lx<23||W.lx>29||h<rampY7(W.lz);
  for(const b of W.r.u.solids){if(b.off||h<b.y0||h>b.y1)continue;const dx=W.lx-b.x,dz=W.lz-b.z,q=b.ry||0;if(q){const C=Math.cos(q),N=Math.sin(q);if(Math.abs(dx*C-dz*N)<b.w/2&&Math.abs(dx*N+dz*C)<b.d/2)return true}else if(Math.abs(dx)<b.w/2&&Math.abs(dz)<b.d/2)return true}return false}
 dispose(){this.root.traverse(m=>m.geometry?.dispose());this.root.removeFromParent();this.jobs.length=0;this.rooms.length=0;this.levels.clear()}
}
const LIFT7=18*Math.PI/180;
function liftGate(k,l,root){// the goods lift: a scissor gate between two columns, the same on every level
 const g=new Kit,c=Math.cos(LIFT7),s=Math.sin(LIFT7),r=O7-.2,ry=Math.PI/2-LIFT7;g.portal('concrete',0,.01,0,2.5,2.62,.42,0,.18,.2);g.box('black',0,1.32,-.012,2.5,2.6,.02);g.portal('green',0,.02,-.22,2.42,2.56,.06,0,.14,.07);
 for(let i=0;i<=10;i++)g.box('metal',-1.15+i*.23,1.31,-.13,.028,2.46,.028);for(let r=0;r<4;r++)for(let i=0;i<5;i++){const x=-1.15+i*.46,y=.18+r*.6;g.beam('darkMetal',[x,y,-.155],[x+.46,y+.5,-.155],.011);g.beam('darkMetal',[x+.46,y,-.165],[x,y+.5,-.165],.011)}
 for(const y of[.09,2.52])g.box('darkMetal',0,y,-.14,2.44,.07,.09);g.box('brass',.98,1.18,-.19,.05,.34,.07);g.box('yellow',0,.025,-.55,2.4,.012,.12);
 g.box('darkMetal',1.72,1.35,-.03,.26,.44,.07);g.box('brass',1.72,1.35,-.07,.22,.4,.012);for(const[y,m]of[[1.44,'red'],[1.31,'white']])g.cylinder(m,1.72,y,-.085,.034,.03,Math.PI/2);g.box('indicator',1.72,1.2,-.08,.09,.04,.012);
 g.cylinder('brass',1.72,1.95,-.03,.21,.05,Math.PI/2);g.cylinder('white',1.72,1.95,-.058,.185,.012,Math.PI/2);{const a=Math.PI*(.12+.76*(l-1)/49);g.beam('black',[1.72,1.91,-.07],[1.72+Math.cos(a)*.15,1.91+Math.sin(a)*.15,-.07],.008)}
 place(k,g,c*r,0,s*r,ry);addSign(root,'GOODS LIFT',[c*(r-.14),3.08,s*(r-.14)],1.9,.36,ry+Math.PI,{background:'#5b2a1e'})}
const w0=x=>x-O7,rampY7=z=>Math.max(0,Math.min(1,(z-64)/44))*14,MATS7=Object.fromEntries(Object.keys(MT).map(k=>[k,k]));
const shift7=(lit,m)=>{const q=new THREE.Vector3,n=new THREE.Vector3,e=new THREE.Matrix3().getNormalMatrix(m);return{occ:{},pick(b){const c=new THREE.Vector3((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2).applyMatrix4(m),r=Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2]);lit.pick([c.x-r,c.y-r,c.z-r,c.x+r,c.y+r,c.z+r])},see(x,y,z){q.set(x,y,z).applyMatrix4(m);lit.see(q.x,q.y,q.z)},at(x,y,z,a,b,c,own){q.set(x,y,z).applyMatrix4(m);n.set(a,b,c).applyMatrix3(e).normalize();lit.at(q.x,q.y,q.z,n.x,n.y,n.z,own)}}};
// light from the great screen into the hall
function screenLight(s){const P=[];s.updateMatrix();for(let i=0;i<7;i++)for(const h of[.25,.7])P.push(V3((i/6-.5)*26,h*6.8,34-Math.sqrt(34*34-((i/6-.5)*26)**2)).applyMatrix4(s.matrix));return(x,y,z,a,b,c,occ)=>{let e=0;for(const p of P){const dx=p.x-x,dy=p.y-y,dz=p.z-z,q=dx*dx+dy*dy+dz*dz,l=Math.sqrt(q),n=(dx*a+dy*b+dz*c)/l;if(n<-.1)continue;e+=(n+.1)*Math.max(.1,dz/l)/(q+3)}return Math.min(1,e*2.9)}}
function topLight(u){const s=screenLight(u.outsideScreen);return(x,y,z,a,b,c,o)=>{if(z<40.2&&x<18.5)return s(x,y,z,a,b,c,o);if(z>66){const f=(z-66)/42;return Math.min(1,f*f*(b>.3?1.1:.7)*(.5+.5*Math.max(0,c+.35)))}return 0}}
function rampParts(g,u){// the way up: a tunnel with steel ribs, light strips and a slatted floor
 const k=new Kit;for(let z=64;z<108;z+=2){const y=rampY7(z+1);for(const x of[22.75,29.25]){const b=y-.35,t=Math.min(y+5.15,z>=90?14:14.5);k.box('concrete',x,(b+t)/2,z+1,.5,t-b,2.03);k.box('darkMetal',x<26?23.05:28.95,y+.16,z+1,.075,.08,2.03);u.solids.push({x,z:z+1,w:.5,d:2.03,y0:b,y1:t})}if(z<98){k.box('darkConcrete',26,z>=90?13.775:y+4.95,z+1,6.8,.45,2.04);if(z%6===4)for(const x of[23.05,28.95]){k.box('darkMetal',x,y+2.5,z+.8,.12,.95,.45);k.box('coldLamp',x<26?23.13:28.87,y+2.5,z+.8,.04,.8,.19)}}for(const x of[23.45,28.55])k.box('yellow',x,rampY7(z)+.022,z,.11,.025,.75)}
 const s=new Kit;k.mesh(raw('ramp7',()=>{const P=[],N=[],U=[],I=[],n=[0,.953,-.303];for(let j=0;j<=36;j++)for(const x of[23,24.5,26,27.5,29]){const z=64+44*j/36;P.push(x,rampY7(z),z);N.push(...n);U.push(x,z)}for(let j=0;j<36;j++)for(let i=0;i<4;i++){const a=j*5+i;I.push(a,a+5,a+1,a+1,a+5,a+6)}return QW(P,N,U,I)}),'concrete',0,0,0,1,1,1,0,0,0,[1,1]);
 for(let z=64.2;z<95;z+=.24)k.box('metal',26,rampY7(z)+.014,z,5.55,.018,.045);
 for(let z=65;z<95;z+=2){const y=rampY7(z);for(const s of[-1,1]){const x=26+s*2.93;k.beam('darkMetal',[x,y+.1,z],[x,y+3.15,z],.065);k.beam('darkMetal',[x,y+3.15,z],[26+s*1.9,y+4.72,z],.065);k.box('metal',26+s*2.43,y+3.94,z,1.9,.08,1.91,0,0,-s*.99);for(let j=0;j<8;j++)k.box('darkMetal',x,y+.5+j*.28,z,.025,.035,1.75)}k.beam('darkMetal',[24.1,y+4.72,z],[27.9,y+4.72,z],.065);if(z%6===5)k.box('redLamp',26,y+4.69,z,.12,.035,.12)}
 for(let z=95;z<108;z+=.65){const y=rampY7(z);k.box('concrete',26,y-.04,z,5.92,.10,.60);k.box('darkConcrete',26,y-.11,z-.29,5.92,.10,.045)}
 u.floors.push({x:26,z:86,w:6,d:44.2,y:-99});g.add(k.group())}
// ---- what lies about down there: old British things, guns, money, and what the people wrote ----
const FIND72='1:0 g:heavy r:0 r:6 n:0|2:0 r:3 n:1|3:0 r:4|4:0 r:9 n:2|5:0 r:1|6:0 n:3|8:0 r:7|9:0 n:4|10:0 g:warden g:carbine g:kukri|10:3 g:fen g:sawnoff|12:0 r:2|14:0 r:8 n:5|15:0 r:5 n:6|18:0 r:10 n:7|20:0 r:14|23:0 n:8|25:0 r:13|30:0 n:9|31:0 g:shotgun|34:0 r:15|37:0 r:11|39:0 n:10|40:0 g:ak g:blaze g:onyx|40:3 g:atlas g:sticky|45:0 r:12|46:0 g:forge r:16|46:1 g:metro g:machete g:silk|48:0 s:0 s:1|50:0 g:rpg r:17 n:11'.split('|').reduce((o,l)=>{const[a,...b]=l.split(' ');o[a]=b;return o},{});
const RELIC72=[['Coronation mug','Second of June 1953. Chipped, still full of tea leaves',40],['Ration book','Sweets came off the ration in 1953. Someone kept saving the coupons',60],['Gas mask','Child size, in its cardboard box',90],['Geiger counter','It still ticks. Slowly, thank God',220],['The red telephone','No dial on it. It only ever rang one way',400],['Valve wireless','Takes a minute to warm up. Then only hiss',180],['Warden\u2019s tin hat','A white W on the front',75],['Hand siren','Turn the handle and the whole level wakes up',160],['Civil Defence medal','For fifteen years of being ready',120],['Field glasses','Stamped with the broad arrow',95],['Tin of toffees','Never opened. Best not to',50],['Model bomber','White delta wing, balsa and dope. A school project',110],['Portable gramophone','The record on it is worn right through',240],['Brown teapot','Holds enough for a whole shift',45],['Football rattle','Painted red and white by hand',55],['Leather football','Everybody signed it: 1953',130],['One-time pad','Groups of five letters. Burn after use',300],['The sealed letter','To the Officer Commanding. The wax was never broken',900]];
const PAGE72=[
['Notice at the front door','CANTEEN No. 2 is open to all shifts. The large picture at the end of the hall is what the camera sees above the hatch. It is not a film. If you see a flash on it, look at the floor and count.\n\nPlease do not wave at the walkers. They cannot see you.','Catering Officer, October 1962'],
['War room log','28 October 1962, 09.10. Exchange reports all lines to London open. 09.14. Nobody has said anything for four minutes. 09.18. The Controller asked for tea and then did not drink it.\n\n09.25. Moscow radio. They are taking them away. Everybody sat down at once, as if we had all been holding the same rope.','Duty Officer, Region 6'],
['Under the switchboard','I put forty calls through on Saturday night and not one of them was about the bomb. They were all husbands asking had the children gone to bed.\n\nIf anyone from Supervision finds this: yes, I listened. You would have too.','E.H., telephonist, position 7'],
['Behind a bed on level 6','They told us to pack for two weeks. Mum packed the good plates. Fifty levels of concrete and she packed the good plates.\n\nDad says it is a hundred and one steps between each floor and he has counted every one. It is not. I have counted too.','Michael, aged 11'],
['Returned to sender','One hundred and twelve letters handed in for posting. None sent. We are under the ground and no van is coming, but nobody has the heart to say so at the counter.\n\nI have stamped every one of them. They look right with a stamp on.','Post Room, level 9'],
['Composition: My New Home','My new home is a hole. It has a park but the trees are in boxes. It has a street but there is no weather. Miss says the sun is still up there and we can see it on the wall in the canteen on Fridays.\n\nI liked the bit when a dog came.','Class 3, level 14'],
['Beer mat, both sides','Rules of the house. One: nobody says the word. Two: last orders is ten, because it has to be some time. Three: darts on the war map is a fine of a shilling.\n\nOther side, in pencil: Good pint. Good company. If this is the end of the world it could be worse.','The Last Orders, level 15'],
['Shop window card','GENTLEMAN\u2019S BICYCLE for sale, nearly new. Will exchange for torch batteries, a window, or anything that needs a window.\n\nEnquire at the chemist. We are only pretending to be open but do come in.','The High Street, level 18'],
['Farm day book','Beans up. Tomatoes sulking. The pigs know. I do not know what they know but they will not go near the east wall since Tuesday and neither will I.\n\nMoved the lamps an hour later so the cock crows with the shift bell. He has not forgiven me.','Level 23'],
['Laundry list','49 blankets. 49 sheets. 1 sheet with a hole cut in it for a ghost, party on level 20, not to be charged.\n\nWe came down as four hundred strangers. I know every one of them by their socks.','Level 30'],
['Plant log','Pump two takes in water from below level 50. It has no business being warm. Sent a flask up to Sick Bay. They sent a man down to close the valve, and then two men to look for the man.\n\nI have put a chair against the sump door. It is a good chair.','Night shift, level 39'],
['The last page','Ninth of November 1962. They have opened the hatch. It rained on us. Nobody ran, everybody just stood there and got wet.\n\nI am told to lock up and forget the way. So: north end of the golf course, in the trees, turn the wheel to the left. If you are reading this it was never needed. Be glad. Put the kettle on.','The Controller, Site 72']];
const CLUTTER72={desk:['Search the desk','the desk'],shelf:['Search the shelves','the shelves'],bed:['Look under the bed','the bed']};
const DUST72=['Only dust','A bus ticket to Reading, 1961','Pipe tobacco, long gone','A comb and a hairpin','Papers. All stamped, none signed','A crossword, one clue short','A tin of brown boot polish','Half a candle','Somebody\u2019s glasses','A dried-up fountain pen'];
const TREAT72=[['A silver cigarette case',180],['A gentleman\u2019s wristwatch',260],['A string of pearls',340],['A box of white fivers',220],['Six gold sovereigns',620],['A jar of old pennies',35]];
const hash72=(a,b,c=0)=>{let h=(a*374761393+b*668265263+c*2147483647)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const rnd72=s=>{let a=s*2654435761>>>0||1;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
// ---- small things to find, built from the same kit ----
function relic72(i){const k=new Kit;switch(i){
 case 0:k.lathe('white',0,0,0,[[0,.004],[.038,.004],[.041,.09],[.037,.09],[.034,.012],[0,.012]]);k.torus('white',.05,.047,0,.024,.006);k.cylinder('navy',0,.05,0,.0418,.034);k.cylinder('gold',0,.075,0,.0419,.005);break;
 case 1:k.box('khaki',0,.01,0,.12,.02,.17,.2);k.box('paper',.004,.011,0,.115,.017,.165,.2);k.box('red',0,.022,-.02,.07,.003,.03,.2);break;
 case 2:k.sphere('black',0,.12,0,.095,.12,.08);for(const s of[-1,1]){k.cylinder('metal',s*.042,.15,.07,.034,.012,Math.PI/2);k.cylinder('window',s*.042,.15,.074,.029,.012,Math.PI/2)}k.cylinder('red',0,.055,.1,.04,.07,Math.PI/2.4);k.cylinder('darkMetal',0,.043,.135,.036,.012,Math.PI/2.4);k.torus('khaki',0,.16,-.02,.09,.007,.3,Math.PI/2);break;
 case 3:k.box('olive',0,.075,0,.24,.13,.13);k.box('darkMetal',0,.142,0,.235,.008,.125);k.beam('darkMetal',[-.08,.145,0],[-.08,.2,0],.007);k.beam('darkMetal',[.08,.145,0],[.08,.2,0],.007);k.beam('darkMetal',[-.085,.2,0],[.085,.2,0],.009);k.cylinder('white',-.045,.147,.0,.042,.008);k.cylinder('metal',.07,.152,.03,.014,.02);k.cylinder('metal',.18,.03,.06,.022,.16,0,0,Math.PI/2);break;
 case 4:k.box('red',0,.045,0,.2,.08,.18);k.box('red',0,.095,-.02,.13,.035,.1);k.beam('red',[-.11,.13,-.02],[.11,.13,-.02],.017);for(const s of[-1,1])k.cylinder('red',s*.1,.115,-.02,.03,.03);k.cylinder('darkMetal',0,.09,.055,.04,.01,.35);break;
 case 5:k.box('darkWood',0,.17,0,.46,.33,.22);k.box('wicker',-.08,.19,.112,.24,.22,.006);for(const x of[-.16,-.08,0])k.box('darkWood',x,.19,.117,.012,.24,.006);k.cylinder('lamp',.14,.23,.112,.05,.005,Math.PI/2);for(const x of[.1,.18])k.cylinder('bakelite',x,.09,.12,.02,.03,Math.PI/2);break;
 case 6:k.lathe('black',0,.02,0,[[0,.12],[.07,.105],[.105,.06],[.115,.0],[.165,-.018],[.165,-.022],[.11,-.008]]);k.box('white',0,.075,.103,.07,.05,.008,0,-.35);break;
 case 7:k.cylinder('red',0,.14,0,.08,.16,Math.PI/2);for(let j=0;j<8;j++){const a=j*Math.PI/4;k.box('darkMetal',Math.cos(a)*.062,.14+Math.sin(a)*.062,.085,.02,.02,.012)}for(const x of[-.09,.09])k.beam('darkMetal',[x,0,-.05],[0,.13,0],.009);k.beam('darkMetal',[0,.14,-.08],[0,.14,-.13],.008);k.beam('darkMetal',[0,.14,-.13],[.07,.14,-.13],.008);k.cylinder('wood',.07,.14,-.16,.013,.07,Math.PI/2);break;
 case 8:k.box('navy',0,.012,0,.13,.024,.16);k.box('blue',0,.03,-.03,.035,.014,.07);k.box('yellow',0,.031,-.03,.008,.014,.07);k.cylinder('metal',0,.032,.035,.026,.008);break;
 case 9:for(const s of[-1,1]){k.cylinder('black',s*.038,.045,.03,.026,.12,Math.PI/2);k.cylinder('window',s*.038,.045,.092,.023,.006,Math.PI/2);k.cylinder('darkMetal',s*.034,.045,-.05,.018,.06,Math.PI/2)}k.box('black',0,.045,.0,.05,.02,.06);k.torus('darkWood',0,.012,-.02,.11,.006,Math.PI/2);break;
 case 10:k.cylinder('red',0,.05,0,.09,.1);k.cylinder('gold',0,.1,0,.094,.022);k.cylinder('gold',0,.03,0,.0915,.01);break;
 case 11:{const p=(a,b,c,d,y)=>{k.beam('white',[a,y,b],[c,y,d],.011)};k.cylinder('white',0,.12,0,.021,.42,Math.PI/2);k.sphere('white',0,.12,.21,.021,.021,.05);for(const s of[-1,1])for(let j=0;j<7;j++)p(0,.12-j*.04,s*(.03+j*.042),-.13,.118);k.box('white',0,.17,-.18,.008,.1,.08);for(const s of[-1,1]){k.cylinder('blue',s*.12,.121,-.08,.02,.005);k.cylinder('red',s*.12,.123,-.08,.009,.005)}k.beam('darkMetal',[0,0,0],[0,.11,0],.006);k.cylinder('darkWood',0,.006,0,.06,.012);break}
 case 12:k.box('navy',0,.06,0,.36,.12,.32);k.box('navy',0,.2,-.17,.36,.32,.05,0,-.25);k.cylinder('black',-.03,.128,.0,.13,.008);k.cylinder('red',-.03,.133,0,.04,.004);k.beam('metal',[.14,.15,-.09],[.03,.14,.06],.007);k.cylinder('metal',.14,.14,-.09,.02,.04);break;
 case 13:k.sphere('bakelite',0,.075,0,.085,.075,.085);k.cylinder('bakelite',0,.15,0,.04,.012);k.sphere('bakelite',0,.165,0,.012);k.beam('bakelite',[.07,.06,0],[.145,.12,0],.013);k.torus('bakelite',-.1,.08,0,.042,.009);break;
 case 14:k.beam('wood',[0,.02,-.12],[0,.02,.06],.014);k.box('red',.06,.045,.05,.2,.05,.05);k.box('white',.1,.045,.05,.05,.052,.052);k.box('wood',.02,.075,.05,.12,.01,.05);break;
 case 15:k.sphere('darkWood',0,.11,0,.11);for(let j=0;j<3;j++)k.torus('bakelite',0,.11,0,.111,.003,j===1?Math.PI/2:0,j===2?Math.PI/2:0);k.box('linen',0,.215,0,.05,.008,.012);break;
 case 16:k.box('red',0,.02,0,.15,.04,.21,.15);k.box('paper',.004,.02,0,.146,.034,.205,.15);k.box('white',0,.042,-.02,.09,.003,.05,.15);break;
 default:k.box('linen',0,.01,0,.24,.012,.16,-.2);k.cylinder('red',0,.018,0,.022,.006);k.box('black',.0,.0165,-.045,.1,.001,.012,-.2)}
 return k}
// ---- posters of the time ----
const ART72={siren(x,w,h){x.fillRect(w*.3,h*.55,w*.4,h*.1);x.beginPath();x.moveTo(w*.36,h*.55);x.lineTo(w*.4,h*.32);x.lineTo(w*.6,h*.32);x.lineTo(w*.64,h*.55);x.fill();x.lineWidth=w*.025;for(const r of[.2,.3,.4]){x.beginPath();x.arc(w*.5,h*.36,w*r,-2.5,-.64);x.stroke()}},
 cloud(x,w,h){x.beginPath();x.ellipse(w*.5,h*.3,w*.3,h*.1,0,0,7);x.ellipse(w*.5,h*.24,w*.2,h*.09,0,0,7);x.fill();x.fillRect(w*.44,h*.3,w*.12,h*.28);x.beginPath();x.ellipse(w*.5,h*.6,w*.34,h*.035,0,0,7);x.fill()},
 mask(x,w,h){x.beginPath();x.ellipse(w*.5,h*.36,w*.27,h*.21,0,0,7);x.fill();x.globalCompositeOperation='destination-out';for(const s of[-1,1]){x.beginPath();x.ellipse(w*(.5+s*.11),h*.31,w*.075,h*.045,0,0,7);x.fill()}x.globalCompositeOperation='source-over';x.beginPath();x.ellipse(w*.5,h*.53,w*.12,h*.07,0,0,7);x.fill()},
 eye(x,w,h){x.beginPath();x.moveTo(w*.12,h*.38);x.quadraticCurveTo(w*.5,h*.14,w*.88,h*.38);x.quadraticCurveTo(w*.5,h*.62,w*.12,h*.38);x.fill();x.globalCompositeOperation='destination-out';x.beginPath();x.arc(w*.5,h*.38,w*.14,0,7);x.fill();x.globalCompositeOperation='source-over';x.beginPath();x.arc(w*.5,h*.38,w*.065,0,7);x.fill()},
 tap(x,w,h){x.fillRect(w*.2,h*.26,w*.42,h*.07);x.fillRect(w*.55,h*.26,w*.09,h*.16);x.fillRect(w*.33,h*.17,w*.05,h*.1);x.fillRect(w*.25,h*.15,w*.21,h*.03);x.beginPath();x.moveTo(w*.595,h*.45);x.quadraticCurveTo(w*.7,h*.6,w*.595,h*.62);x.quadraticCurveTo(w*.49,h*.6,w*.595,h*.45);x.fill()},
 spade(x,w,h){x.fillRect(w*.47,h*.14,w*.06,h*.3);x.fillRect(w*.38,h*.12,w*.24,h*.035);x.beginPath();x.moveTo(w*.33,h*.42);x.lineTo(w*.67,h*.42);x.lineTo(w*.64,h*.58);x.quadraticCurveTo(w*.5,h*.67,w*.36,h*.58);x.fill()},
 clock(x,w,h){x.lineWidth=w*.035;x.beginPath();x.arc(w*.5,h*.38,w*.3,0,7);x.stroke();for(let i=0;i<12;i++){const a=i*Math.PI/6;x.beginPath();x.moveTo(w*.5+Math.cos(a)*w*.25,h*.38+Math.sin(a)*w*.25);x.lineTo(w*.5+Math.cos(a)*w*.28,h*.38+Math.sin(a)*w*.28);x.stroke()}x.beginPath();x.moveTo(w*.5,h*.38);x.lineTo(w*.5,h*.38-w*.23);x.moveTo(w*.5,h*.38);x.lineTo(w*.5-w*.07,h*.38-w*.2);x.stroke()},
 crown(x,w,h){x.beginPath();x.moveTo(w*.24,h*.5);x.lineTo(w*.18,h*.27);x.lineTo(w*.34,h*.38);x.lineTo(w*.5,h*.2);x.lineTo(w*.66,h*.38);x.lineTo(w*.82,h*.27);x.lineTo(w*.76,h*.5);x.fill();x.fillRect(w*.24,h*.52,w*.52,h*.04);for(const p of[[.18,.25],[.5,.18],[.82,.25]]){x.beginPath();x.arc(w*p[0],h*p[1],w*.035,0,7);x.fill()}},
 map(x,w,h){const P=[[.42,.08],[.56,.07],[.52,.16],[.64,.17],[.58,.27],[.66,.36],[.7,.47],[.82,.5],[.8,.58],[.7,.62],[.76,.66],[.55,.69],[.4,.72],[.3,.76],[.38,.67],[.5,.64],[.37,.6],[.33,.55],[.43,.52],[.45,.44],[.52,.42],[.46,.34],[.4,.3],[.38,.2]];x.beginPath();P.forEach((p,i)=>i?x.lineTo(w*p[0],h*p[1]):x.moveTo(w*p[0],h*p[1]));x.fill();x.strokeStyle='#a3291c';x.lineWidth=w*.012;for(const r of[.05,.1,.16]){x.beginPath();x.arc(w*.6,h*.615,w*r,0,7);x.stroke()}},
 ear(x,w,h){x.lineWidth=w*.06;x.beginPath();x.arc(w*.5,h*.3,w*.2,-3.3,.9);x.quadraticCurveTo(w*.62,h*.5,w*.52,h*.56);x.arc(w*.45,h*.53,w*.08,.5,2.6);x.stroke();x.lineWidth=w*.035;x.beginPath();x.arc(w*.5,h*.31,w*.1,-3.4,1);x.stroke()}};
const BILL72=[['siren','WHEN THE SIREN\nSOUNDS','GO BELOW','#9c3524','#e9dfbf'],['cloud','DO NOT LOOK\nAT THE FLASH','FACE DOWN. COVER UP.','#1d2830','#dba53d'],['mask','WHERE IS\nYOUR MASK?','CARRY IT ALWAYS','#d6cba6','#27322b'],['ear','LOOSE TALK\nTRAVELS','THE WIRES ARE NOT SAFE','#27374f','#e2d8b4'],['tap','FOUR PINTS\nA DAY','WATER IS RATIONED','#2c6469','#e8e0c4'],['spade','DIG FOR\nTOMORROW','LEVELS 22 AND 34 NEED HANDS','#5f6f35','#eee3bd'],['clock','FOUR MINUTES','KNOW YOUR PLACE','#cdc199','#77231a'],['crown','CIVIL DEFENCE','JOIN TODAY','#1c2c4b','#d4ad49'],['map','REGION SIX','CONTROL OF THE COUNTY','#d8d0ae','#3b5b4a'],['eye','THE CAMERA\nSEES FOR US','WATCH THE SCREEN','#3a3f38','#d9cf9f']];
function bill72(i){const[a,t,s,bg,fg]=BILL72[i%BILL72.length];return(x,px,py,w,h)=>{x.fillStyle=bg;x.fillRect(px,py,w,h);const c=document.createElement('canvas');c.width=Math.max(8,w|0);c.height=Math.max(8,h|0);const q=c.getContext('2d');q.fillStyle=q.strokeStyle=fg;ART72[a](q,c.width,c.height);x.drawImage(c,px,py);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';const L=t.split('\n');L.forEach((l,j)=>{let k=h*.105;x.font=`800 ${k}px ${FONT7}`;const m=x.measureText(l).width;if(m>w*.88){k*=w*.88/m;x.font=`800 ${k}px ${FONT7}`}x.fillText(l,px+w/2,py+h*(L.length>1?.735:.77)+j*h*.095)});let k=h*.05;x.font=`700 ${k}px ${FONT7}`;const m=x.measureText(s).width;if(m>w*.86)x.font=`700 ${k*w*.86/m}px ${FONT7}`;x.fillText(s,px+w/2,py+h*.93);x.strokeStyle='#efe6c8';x.lineWidth=Math.max(1,w*.02);x.strokeRect(px+w*.02,py+w*.02,w*.96,h-w*.04)}}
const month72=(x,px,py,w,h)=>{x.fillStyle='#e4dcc0';x.fillRect(px,py,w,h);x.fillStyle='#8d2b1f';x.fillRect(px,py,w,h*.2);x.fillStyle='#f0e8cd';x.textAlign='center';x.textBaseline='middle';x.font=`800 ${h*.11}px ${FONT7}`;x.fillText('OCTOBER 1962',px+w/2,py+h*.105,w*.9);x.fillStyle='#2b2a25';x.font=`700 ${h*.075}px ${FONT7}`;for(let d=1;d<=31;d++){const c=(d-1)%7,r=Math.floor((d-1)/7),X=px+w*(.1+c*.133),Y=py+h*(.3+r*.145);x.fillText(d,X,Y);x.strokeStyle='#8d2b1f';x.lineWidth=Math.max(1,w*.008);if(d<28){x.beginPath();x.moveTo(X-w*.035,Y-h*.035);x.lineTo(X+w*.035,Y+h*.035);x.stroke()}else if(d===28){x.beginPath();x.arc(X,Y,w*.055,0,7);x.stroke()}}};
const paper72=i=>(x,px,py,w,h)=>{const H=['WORLD HOLDS\nITS BREATH','SHIPS TURN\nBACK','FOUR MINUTE\nWARNING TESTED','SHELTERS: WHAT\nTHEY WON\u2019T SAY'][i%4];x.fillStyle='#d8cfae';x.fillRect(px,py,w,h);x.fillStyle='#24221c';x.textAlign='center';x.textBaseline='middle';x.font=`800 ${h*.075}px Georgia,serif`;x.fillText('THE COUNTY HERALD',px+w/2,py+h*.07,w*.92);x.fillRect(px+w*.05,py+h*.115,w*.9,h*.008);H.split('\n').forEach((l,j)=>{x.font=`800 ${h*.115}px Georgia,serif`;x.fillText(l,px+w/2,py+h*(.2+j*.12),w*.9)});x.globalAlpha=.55;x.fillRect(px+w*.06,py+h*.41,w*.42,h*.26);x.globalAlpha=.5;for(let c=0;c<4;c++)for(let r=0;r<16;r++){if(c<2&&r<8)continue;x.fillRect(px+w*(.06+c*.225),py+h*(.41+r*.034),w*(.2-(r*7+c)%3*.02),h*.012)}x.globalAlpha=1};
// ---- a place on the floor where nothing stands ----
function free72(u,rng,half=9.1,z0=2.4,z1=22.4,R=.62){for(let t=0;t<90;t++){const s=rng()<.5?-1:1,x=s*(half-rng()*.5-(t>50?rng()*5:0)),z=z0+rng()*(z1-z0);if(t<=80&&Math.abs(x)<2.2)continue;let ok=true;for(const b of u.solids){if(b.y0>1.9)continue;const q=b.ry||0,dx=x-b.x,dz=z-b.z,c=Math.cos(q),n=Math.sin(q),a=Math.abs(dx*c-dz*n)-b.w/2,e=Math.abs(dx*n+dz*c)-b.d/2;if(a<R&&e<R){ok=false;break}}if(ok)return[x,z,s]}return null}
const wallFree72=(u,s,z,hw)=>{for(const b of u.solids)if(b.y1>1.25&&s*b.x+b.w/2>8.6&&Math.abs(b.z-z)<b.d/2+hw&&b.d<20)return false;return true};
function store72(k,u,x,z,rng,ry){// things left standing by the wall
 const n=Math.floor(rng()*7),S=(w,d,h)=>u.solids.push({x,z,w,d,y0:0,y1:h,ry});
 if(n===0){for(let i=0;i<3;i++)crate72(k,x+(rng()-.5)*.06,z+(rng()-.5)*.06,i*.31,.62,.3,.44,ry+(rng()-.5)*.2,i===2?'khaki':'olive');S(.7,.55,.93)}
 else if(n===1){for(const[a,b]of[[-.2,0],[.24,.08]]){k.cylinder('red',x+a,.16,z+b,.14,.3);k.torus('darkMetal',x+a,.31,z+b,.14,.01,Math.PI/2);k.cylinder('soil',x+a,.29,z+b,.128,.02)}S(.8,.45,.4)}
 else if(n===2){k.cylinder('blue',x,.45,z,.29,.88);for(const y of[.03,.3,.6,.88])k.torus('blue',x,y,z,.293,.014,Math.PI/2);k.cylinder('darkMetal',x+.12,.9,z,.03,.03);S(.6,.6,.9)}
 else if(n===3){for(let r=0;r<4;r++)for(let i=0;i<3-(r>2?1:0);i++)k.sphere('khaki',x+(i-1+(r%2)*.4)*.46*Math.cos(ry),.1+r*.17,z-(i-1+(r%2)*.4)*.46*Math.sin(ry),.27,.1,.17);u.solids.push({x,z,w:1.5,d:.42,y0:0,y1:.72,ry})}
 else if(n===4){crate72(k,x,z,0,.8,.52,.5,ry,'darkWood',false);const r=relic72(5),m=new THREE.Matrix4().makeRotationY(ry).setPosition(x,.52,z);for(const p of r.parts)k.parts.push({...p,material:p.material==='lamp'?'paper':p.material,matrix:m.clone().multiply(p.matrix)});S(.8,.5,.9)}
 else if(n===5){for(let i=0;i<4;i++)for(let r=0;r<3;r++)if(rng()>.12)k.cylinder(r%2?'metal':'gold',x+(i-1.5)*.2*Math.cos(ry),.12+r*.225,z-(i-1.5)*.2*Math.sin(ry),.09,.21);S(.85,.3,.7)}
 else{k.cylinder('darkMetal',x-.12,.66,z,.11,1.3);k.sphere('darkMetal',x-.12,1.31,z,.11,.08,.11);k.cylinder('brass',x-.12,1.42,z,.022,.09);k.cylinder('green',x+.14,.6,z,.1,1.18);k.sphere('green',x+.14,1.19,z,.1,.08,.1);k.cylinder('brass',x+.14,1.29,z,.022,.09);k.beam('darkMetal',[x-.3,.9,z+.1],[x+.3,.9,z+.1],.012);S(.6,.35,1.4)}}
// ---- the silo in the county: north end of Woodley, in the trees beside the golf course ----
// silo: x,z from the middle of the shaft, y from the top floor. The silo lies turned round, so its way out looks west.
const PL72={cx:-2061.4,cz:-3747,y0:33.97};
const to72=(x,y,z)=>[PL72.cx-x,PL72.y0+y,PL72.cz-z],top72=(rx,ry,rz)=>[PL72.cx-O7-rz,PL72.y0+ry,PL72.cz+rx];
const SHORT72={bazaar:'HIGH ST',cafeteria:'CANTEEN',sheriff:'GUARDS',office:'OFFICES',judicial:'CABINET',it:'EXCHANGE',recycling:'SALVAGE',school:'SCHOOL',medical:'SICK BAY',water:'WATER',residential:'QUARTERS',farm:'FARM',supply:'STORES',workshop:'WORKSHOP',mechanical:'PLANT',generator:'GENERATOR',surveillance:'WAR ROOM',vault:'TREASURY',utility:'ELECTRIC',porter:'POST',bar:'THE PUB',park:'PARK',laundry:'LAUNDRY',armoury:'ARMOURY',janitorial:'CLEANERS'};
// ---- its sounds, made on the spot: motors, doors, air, water ----
class Snd72{
 constructor(G){this.G=G;this.n=null}
 get c(){const c=this.G.audio?.ctx;return c&&c.state==='running'?c:null}
 get vol(){const m=this.G.audio?.mix||{};return (m.sfx??1)}
 noise(){if(this.n)return this.n;const c=this.c,b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=l*.6+w*.4;d[i]=l}return this.n=b}
 at(p,ref=5){const c=this.c,g=c.createGain(),cam=this.G.camera;let v=1,pan=0;if(p){const dx=p[0]-cam.position.x,dy=p[1]-cam.position.y,dz=p[2]-cam.position.z,d=Math.hypot(dx,dy,dz);v=ref/(ref+Math.max(0,d-1));const e=cam.matrixWorld.elements;pan=Math.max(-.8,Math.min(.8,(dx*e[0]+dz*e[2])/(d+1)))}g.gain.value=v*this.vol;const s=c.createStereoPanner?c.createStereoPanner():null;if(s){s.pan.value=pan;g.connect(s);s.connect(this.G.audio.master)}else g.connect(this.G.audio.master);return g}
 hiss(o,t,len,f,q,v,type='bandpass',f2=f){const c=this.c,s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise();s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2,t+len);b.Q.value=q;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.08,len*.2));g.gain.setValueAtTime(v,t+len*.65);g.gain.linearRampToValueAtTime(0,t+len);s.connect(b);b.connect(g);g.connect(o);s.start(t,Math.random());s.stop(t+len+.05)}
 thud(o,t,f,v,len=.35){const c=this.c,s=c.createOscillator(),g=c.createGain();s.type='sine';s.frequency.setValueAtTime(f*2.1,t);s.frequency.exponentialRampToValueAtTime(f,t+.06);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(g);g.connect(o);s.start(t);s.stop(t+len+.02);this.hiss(o,t,.07,900,.7,v*.7)}
 ring(o,t,f,v,len=.9){const c=this.c;for(const[m,a]of[[1,1],[2.76,.45],[5.4,.22]]){const s=c.createOscillator(),g=c.createGain();s.frequency.value=f*m;g.gain.setValueAtTime(v*a,t);g.gain.exponentialRampToValueAtTime(.0008,t+len/m**.5);s.connect(g);g.connect(o);s.start(t);s.stop(t+len+.02)}}
 motor(o,t,len,f,v){const c=this.c,s=c.createOscillator(),s2=c.createOscillator(),b=c.createBiquadFilter(),g=c.createGain();s.type='sawtooth';s2.type='square';for(const[q,k]of[[s,1],[s2,.503]]){q.frequency.setValueAtTime(f*k*.5,t);q.frequency.linearRampToValueAtTime(f*k,t+.5);q.frequency.setValueAtTime(f*k,t+len-.6);q.frequency.linearRampToValueAtTime(f*k*.4,t+len);q.connect(b);q.start(t);q.stop(t+len+.05)}b.type='lowpass';b.frequency.value=f*5;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.3);g.gain.setValueAtTime(v,t+len-.4);g.gain.linearRampToValueAtTime(0,t+len);b.connect(g);g.connect(o)}
 play(k,p){const c=this.c;if(!c)return;const t=c.currentTime+.01;try{
  if(k==='door'){const o=this.at(p);this.thud(o,t,92,.32);this.hiss(o,t+.02,.09,2400,2,.2);this.motor(o,t+.05,.9,210+Math.random()*30,.012);this.hiss(o,t+.1,.7,520,3,.05,'bandpass',760)}
  else if(k==='shut'){const o=this.at(p);this.hiss(o,t,.4,640,3,.04,'bandpass',420);this.thud(o,t+.42,70,.45,.5);this.ring(o,t+.43,210,.03,.6)}
  else if(k==='air'){const o=this.at(p,9);this.hiss(o,t,1.9,3800,.6,.3,'highpass',1500);this.motor(o,t+.2,2.1,74,.10);this.thud(o,t+2.25,48,.6,.7)}
  else if(k==='horn'){const o=this.at(p,26);for(let i=0;i<4;i++){const s=c.createOscillator(),q=c.createOscillator(),g=c.createGain(),b=c.createBiquadFilter(),T=t+i*.86;s.type='sawtooth';q.type='square';s.frequency.value=311;q.frequency.value=235;b.type='bandpass';b.frequency.value=900;b.Q.value=.8;g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(.16,T+.03);g.gain.setValueAtTime(.16,T+.52);g.gain.linearRampToValueAtTime(0,T+.6);s.connect(b);q.connect(b);b.connect(g);g.connect(o);s.start(T);q.start(T);s.stop(T+.62);q.stop(T+.62)}}
  else if(k==='hatch'){const o=this.at(p,20);this.thud(o,t,38,.9,.9);this.hiss(o,t,1.1,2600,.6,.22,'highpass',900);this.motor(o,t+.5,5.2,58,.2);this.hiss(o,t+.6,5,190,1.2,.32);this.thud(o,t+5.7,42,.9,.9);this.ring(o,t+5.72,96,.08,1.6)}
  else if(k==='wheel'){const o=this.at(p);for(let i=0;i<6;i++){this.hiss(o,t+i*.17,.12,1300+i*90,9,.16);this.thud(o,t+i*.17+.1,150,.07,.08)}}
  else if(k==='lift'){const o=this.at(null);this.hiss(o,t,.5,3000,1.5,.12);for(let i=0;i<9;i++)this.thud(o,t+i*.05,240,.05,.06);this.motor(o,t+.6,2.3,96,.09);this.hiss(o,t+.6,2.3,240,1,.12)}
  else if(k==='bell'){const o=this.at(p);this.ring(o,t,1240,.09,1.5)}
  else if(k==='find'){const o=this.at(null);this.ring(o,t,880,.05,.5);this.ring(o,t+.09,1318,.05,.8)}
  else if(k==='rustle'){const o=this.at(null);for(let i=0;i<4;i++)this.hiss(o,t+i*.09+Math.random()*.03,.09,1800+Math.random()*2600,.8,.1)}
  else if(k==='drip'){const o=this.at(p,7),s=c.createOscillator(),g=c.createGain();s.frequency.setValueAtTime(900+Math.random()*500,t);s.frequency.exponentialRampToValueAtTime(2300,t+.05);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0005,t+.16);s.connect(g);g.connect(o);s.start(t);s.stop(t+.2)}
  else if(k==='groan'){const o=this.at(p,20),f=54+Math.random()*30,s=c.createOscillator(),b=c.createBiquadFilter(),g=c.createGain();s.type='sawtooth';s.frequency.setValueAtTime(f,t);s.frequency.linearRampToValueAtTime(f*.82,t+1.7);b.type='bandpass';b.frequency.value=f*6;b.Q.value=7;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.5);g.gain.linearRampToValueAtTime(0,t+1.8);s.connect(b);b.connect(g);g.connect(o);s.start(t);s.stop(t+1.9);this.thud(o,t+1.6,60,.2,.6)}
 }catch(e){}}
 // the air that never stops: a low hum of the mains, fans behind the walls
 bed(v,deep){const c=this.c;if(!c)return;if(!this.b){const g=c.createGain();g.gain.value=0;g.connect(this.G.audio.master);const f=c.createBufferSource(),b=c.createBiquadFilter(),bg=c.createGain();f.buffer=this.noise();f.loop=true;b.type='lowpass';b.frequency.value=210;bg.gain.value=.5;f.connect(b);b.connect(bg);bg.connect(g);f.start();const m=c.createGain();m.gain.value=.022;m.connect(g);for(const[q,a]of[[50,1],[100,.6],[150,.22]]){const o=c.createOscillator(),k=c.createGain();o.frequency.value=q;k.gain.value=a;o.connect(k);k.connect(m);o.start()}this.b={g,m,b}}const t=c.currentTime;this.b.g.gain.setTargetAtTime(v*this.vol,t,.5);this.b.m.gain.setTargetAtTime(.018+deep*.09,t,.8);this.b.b.frequency.setTargetAtTime(210+deep*260,t,.8)}
}
// ---- the same surfaces out in the daylight ----
Look7.prototype.day=function(){if(this._d)return this._d;const t=new THREE.MeshStandardNodeMaterial,T=this.T,vN=vp('vec3','dN7'),vU=vp('vec2','dU7'),vC=vp('vec3','dC7'),vK=vp('vec4','dK7');
 t.positionNode=F7(()=>{vN.assign(mW.mul(v4(nL,0)).xyz);vU.assign(uv7());const c=at7('gc','vec4').rgb;vC.assign(c.mul(c).mul(4));vK.assign(at7('gk','vec4').mul(255));return pL})();
 const N=nz7(vN),kind=fl7(vK.w.add(.5).div(50)),layer=fl7(vK.x.add(.5)),s=tx7(T.a,vU).depth(layer).rgb,m=tx7(T.n,vU).depth(layer),big=tx7(T.a,pW.xz.add(pW.yy.mul(v2(.83,.57))).mul(.13)).depth(f1(0)).g,wet=tx7(T.a,pW.xz.mul(.47)).depth(f1(3)).g;
 const paint=layer.equal(1),pn=s.g.div(.062).clamp(.45,1.6),gy=mx7(s,v3(1,.985,.945).mul(dt7(s,v3(.3,.55,.15))),.8),chip=mx(ss7(.95,1.5,s.r.div(s.g.max(.02))),ss7(.4,.52,big).mul(ss7(.3,.5,wet)).mul(.8)),A=sl7(paint,mx7(vC.mul(pn.mul(.45).add(.55)),v3(.15,.066,.03).mul(wet.add(.5)),chip.mul(.85)),sl7(layer.equal(0),gy,s).mul(vC)).mul(big.sub(.33).mul(1.6).clamp(-.5,.3).add(1)),moss=ss7(.18,.52,big.add(wet.mul(.55)).add(N.y.mul(.16)).sub(.16)).mul(N.y.mul(.5).add(.5)).mul(sl7(paint,f1(.45),f1(.85)));
 t.colorNode=mx7(sl7(kind.equal(3),v3(.012,.016,.016),A),v3(.062,.088,.026).mul(wet.mul(.9).add(.45)),sl7(kind.equal(3),f1(0),moss));t.roughnessNode=mx7(vK.y.div(255).mul(m.z.mul(.5).add(.62)).clamp(.12,1),f1(.96),moss);t.metalnessNode=vK.z.div(255).mul(f1(1).sub(moss));
 const up=cr7(sl7(ab7(N.y).lessThan(.9),v3(0,1,0),v3(0,0,1)),N).normalize(),bt=cr7(N,up),k=m.xy.mul(2).sub(1);t.normalNode=nz7(N.add(up.mul(k.x)).add(bt.mul(k.y))).transformDirection(T7.cameraViewMatrix);this.junk.push(t);return this._d=t};
const cash72=(m,n)=>{const h=typeof He==='function'?He(m):+m.cash||0;m.cash=Math.round((h+n)*100)/100};
class Site72{
 constructor(G,o={}){this.G=G;this.o=o;this.snd=new Snd72(G);this.floor0=PL72.y0;this.D=null;this.hatch=0;this.want=0;this.hid=[];this.w=new THREE.Vector3;const a=top72(23.05,0,108.2),b=top72(28.95,0,98);
  // to the rest of the game it is a house that looks after itself, like the casino
  this.site={id:'silo',kind:'casino',title:'Site 72',o:[a[0],a[2]],ax:[1,0],ay:[0,1],W:b[0]-a[0],D:b[2]-a[2],dx:a[0],dz:a[2]+3,seed:72};this.door=top72(26,14,104);this.wheel=top72(33.3,14.1,104.4);this.eye=top72(26,16.3,93.95);
  this.plan={W:this.site.W,D:this.site.D,exit:{x:-99,y:-99},items:[],games:[],seats:[],levels:[{h:0,ceil:9,rooms:[],walls:[],cols:[]}],levelAt:()=>0,ray:()=>1,collide:(x,y)=>[x,y],floorAt:()=>0};
  G.tiles.addDecks?.((x,z,L)=>{const y=this.lid(x,z);if(y!=null)L.push(y);return L});
  const B=G.brothers,cc=B.collideCircle,s=this;B.collideCircle=function(x,z,r,y){const q=cc.call(this,x,z,r,y);return s.block(q,r,y)}}
 get bag(){const m=this.G.brothers.me;return m.silo72||={f:0,t:[],r:[],n:[]}}
 get found(){return!!this.G.brothers.me.silo72?.f}
 has(k){return this.G.brothers.me.silo72?.t?.includes(k)}
 // out of doors: the lid, its kerbs and the camera stand in the way
 lid(x,z){if(!this.out)return null;const rz=PL72.cx-O7-x,rx=z-PL72.cz;if(rz<94.6||rz>108.1||rx<17||rx>35)return null;const o=this.shift(),u=Math.abs(rx-26);return u>=o-.05&&u<=o+3.3||rz<98&&u<3.9||u>3&&u<3.95?this.floor0+(u>=o-.05&&u<=o+3.3&&rz>95.6?14.71:14.48):null}
 shift(){const q=Math.max(0,Math.min(1,(this.hatch-.08)/.92));return q*q*(3-2*q)*3.28}
 block(p,r,y){if(!this.out||y!=null&&y<this.floor0+11)return p;const rz=PL72.cx-O7-p[0],rx=p[1]-PL72.cz;if(rz<89||rz>111||rx<15||rx>37||y!=null&&y>this.floor0+14.62)return p;const o=this.shift(),L=[[24.75,27.25,91.85,94.1],[22,30,94.5,98],[32.98,33.62,104.08,104.72],[26+o,29.35+o,95.6,108.05],[22.65-o,26-o,95.6,108.05],[22,23,94.5,109],[29,30,94.5,109]];let a=rx,b=rz;for(const[x0,x1,z0,z1]of L){const cx=Math.max(x0,Math.min(x1,a)),cz=Math.max(z0,Math.min(z1,b)),dx=a-cx,dz=b-cz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d>1e-4){a=cx+dx/d*r;b=cz+dz/d*r}else{const m=[a-x0,x1-a,b-z0,z1-b],i=m.indexOf(Math.min(...m));if(i===0)a=x0-r;else if(i===1)a=x1+r;else if(i===2)b=z0-r;else b=z1+r}}return[PL72.cx-O7-b,PL72.cz+a]}
 // ---- built when you come near, taken down when you are gone ----
 make(){const G=this.G,q=G.quality||'medium',low=q==='low';this.low=low;const L=this.look=new Look7(q);this.rt=new THREE.RenderTarget(low?512:1024,low?116:232,{type:THREE.HalfFloatType,samples:0});this.rt.texture.colorSpace=THREE.LinearSRGBColorSpace||'srgb-linear';this.cam=new THREE.PerspectiveCamera(22,30/6.8,.12,2600);this.cam.position.set(...this.eye);this.cam.lookAt(this.eye[0]-180,this.eye[1]+Math.tan(1.25*Math.PI/180)*180,this.eye[2]);this.cam.updateMatrixWorld();
  const D=this.D=new Deep72(L,{feed:this.rt.texture,dress:(g,u,l,w,t)=>this.dress(g,u,l,w,t),built:r=>this.built(r),dropped:r=>this.dropped(r),sound:(k,p)=>this.snd.play(k,to72(p.x,p.y,p.z))});D.root.matrix.makeRotationY(Math.PI).setPosition(PL72.cx,PL72.y0,PL72.cz);D.root.matrixWorldNeedsUpdate=true;D.root.visible=false;G.scene.add(D.root);
  D.jobs.push({k:'start',on:true,run:D.start()});const s=this;D.jobs.push({k:'out',on:true,run:(function*(){yield*s.outside()})()});D.jobs.push({k:'room',l:1,w:0,on:true,run:D.room(1,0)});this.shotT=0}
 unmake(){const G=this.G;this.D.dispose();G.scene.remove(this.out);this.out?.traverse(m=>m.geometry?.dispose());this.look.dispose();this.rt.dispose();for(const g of this.guns||[])G.scene.remove(g);this.guns=[];this.out=this.D=this.look=null;this.hatch=this.want=0;const U=G.U;if(this.cut){U.inOn.value=0;this.cut=false}}
 // the part you can see from the wood
 *outside(){const D=this.D,G=this.G,flat=()=>new Lit7([],{amb:[.5,.5,.5],occ:{blocked:()=>0,near:()=>1}}),bake=function*(fn){const k=new Kit;fn(k);const b=yield*bakery(k.group(),flat,{noLamps:true,slice:3});return b.solid};
  while(!this.look.T)yield;const mat=this.look.day(),M=(b,p)=>{const m=new at(b.geo(),mat);m.castShadow=m.receiveShadow=true;p.add(m);return m},o=new THREE.Group;o.name='site72';o.rotation.y=-Math.PI/2;o.position.set(PL72.cx-O7,PL72.y0,PL72.cz);
  M(yield*bake(k=>{// kerbs, the beam over the tunnel, rails for the lids, the camera on its block
   for(const x of[22.5,29.5])k.bevel('concrete',x,13.95,101.75,1,1.06,14.5);k.bevel('concrete',26,13.95,96.2,8,1.06,3.4);for(const x of[22.6,29.4])k.bevel('concrete',x,13.9,109.1,1.3,.44,.9);k.box('concrete',26,13.93,109.3,5.6,.12,2.2);k.box('darkConcrete',26,13.95,108.3,5.9,.16,.35);
   for(const z of[97.2,102,106.8])for(const s of[-1,1]){k.box('darkMetal',26+s*5.4,14.36,z,4.4,.12,.16);k.box('concrete',26+s*7.3,14.05,z,.5,.6,.5)}
   for(const z of[98.4,101.8,105.2])for(const s of[-1,1])k.box('yellow',26+s*3.02,14.495,z,.1,.02,1.5);
   k.bevel('concrete',26,14.35,93,2.45,.5,2.05);k.bevel('concrete',26,15.75,92.75,1.8,2.4,.65);k.bevel('concrete',26,17.05,93,2.4,.25,1.8);for(const s of[-1,1])k.beam('concrete',[26+s*.98,14.6,93.66],[26+s*.78,16.9,92.65],.26);k.bevel('olive',26,16.3,93.3,1.16,.64,.75);k.cylinder('darkMetal',26,16.3,93.73,.26,.15,Math.PI/2);k.cylinder('window',26,16.3,93.83,.2,.035,Math.PI/2);k.torus('brass',26,16.3,93.855,.235,.025);k.beam('darkMetal',[26.9,15,92.4],[26.9,17,92.4],.03);k.box('darkMetal',26.75,16.35,92.4,.3,.05,.05);
   // the wheel, on a post the water board might have forgotten
   k.bevel('concrete',33.3,14.45,104.4,.52,1.1,.52);k.cylinder('rust',33.3,15.06,104.4,.05,.2);for(const s of[-1,1])k.bevel('concrete',26+s*6.7,14.2,109.6,.34,.9,.34);for(const x of[34.9,17.1])for(const z of[94.4,103,111])k.bevel('concrete',x,14.35,z,.16,1.5,.16);for(const x of[34.9,17.1])for(const y of[14.55,14.95])for(const[a,b]of[[94.4,103],[103,111]])k.beam('rust',[x,y,a],[x,y-.05,b],.012)}),o);yield;
  this.lids=[];for(const s of[-1,1]){const g=new THREE.Group;M(yield*bake(k=>{k.bevel('olive',s*1.675,0,0,3.35,.17,12.4);for(let j=0;j<9;j++)k.beam('darkMetal',[s*.15,.12,-5.5+j*1.4],[s*3.2,.12,-5.5+j*1.4],.046);k.box('darkMetal',s*1.675,.1,-6.1,3.3,.07,.1);k.box('darkMetal',s*1.675,.1,6.1,3.3,.07,.1);k.box('olive',s*1.6,-.28,6.12,3.1,.42,.05);k.box('darkMetal',s*.06,-.04,0,.12,.22,12.3);for(const z of[-3,3])k.torus('rust',s*2.6,.16,z,.14,.022,Math.PI/2);k.box('yellow',s*.32,.091,0,.18,.012,12.1)}),g);g.position.set(26,14.55,101.8);g.userData.s=s;o.add(g);this.lids.push(g)}yield;
  const w=this.wh=new THREE.Group;M(yield*bake(k=>{k.torus('red',0,0,0,.27,.024,Math.PI/2);for(let i=0;i<5;i++){const a=i*TAU/5;k.beam('red',[0,0,0],[Math.cos(a)*.26,0,Math.sin(a)*.26],.014)}k.cylinder('rust',0,.01,0,.045,.07)}),w);w.position.set(33.3,15.18,104.4);o.add(w);
  // the board beside it
  {const c=document.createElement('canvas');c.width=512;c.height=320;const x=c.getContext('2d');x.fillStyle='#c9c4ae';x.fillRect(0,0,512,320);x.fillStyle='#28412f';x.fillRect(0,0,512,74);x.fillStyle='#e6e0c8';x.textAlign='center';x.textBaseline='middle';x.font=`800 40px ${FONT7}`;x.fillText('COUNTY WATER BOARD',256,40,480);x.fillStyle='#8c2318';x.font=`800 58px ${FONT7}`;x.fillText('DANGER',256,122);x.fillStyle='#2a2a24';x.font=`700 34px ${FONT7}`;x.fillText('PUMPING STATION 72',256,180,480);x.fillText('NOTHING TO SEE. KEEP OUT.',256,228,480);x.font=`600 24px ${FONT7}`;x.fillText('By order, 1953',256,276);for(let i=0;i<60;i++){x.globalAlpha=.05+Math.random()*.14;x.fillStyle=Math.random()<.5?'#5c3a1c':'#3f4c26';x.beginPath();const e=Math.random()<.6;x.ellipse(e?(Math.random()<.5?0:512):Math.random()*512,e?Math.random()*320:320,10+Math.random()*50,6+Math.random()*30,0,0,7);x.fill()}x.globalAlpha=1;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const m=new at(new THREE.PlaneGeometry(1.12,.7),new THREE.MeshStandardNodeMaterial({map:t,roughness:.8}));m.castShadow=true;m.position.set(31.6,15.3,109.72);m.rotation.set(0,.12,-.05);o.add(m);this.look.junk.push(t,m.material);M(yield*bake(k=>{k.box('rust',31.15,14.7,109.68,.05,1.9,.05);k.box('rust',32.05,14.7,109.68,.05,1.9,.05);k.box('darkMetal',31.6,15.3,109.69,1.15,.73,.02,.12,0,-.05)}),o)}
  // for its own camera: nothing but the dark under the open lids
  const th=this.throat=new at(new THREE.PlaneGeometry(6,11),new THREE.MeshBasicMaterial({color:0x07090a}));th.rotation.x=-Math.PI/2+.31;th.position.set(26,12.2,103);th.visible=false;o.add(th);
  this.lamp=new at(new THREE.SphereGeometry(.085,10,6),new THREE.MeshBasicMaterial({color:0x3a0f08}));this.lamp.position.set(26.9,17.05,92.4);o.add(this.lamp);
  // a soft dark patch under your feet down there
  const n=64,px=new Uint8Array(n*n*4);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const d=Math.hypot(i-31.5,j-31.5)/31.5;px[(j*n+i)*4+3]=Math.max(0,1-d)**1.5*165}const bt=new THREE.DataTexture(px,n,n);bt.needsUpdate=true;const bg=new THREE.PlaneGeometry(1.15,1.15);bg.rotateX(-Math.PI/2);this.blob=new at(bg,new THREE.MeshBasicMaterial({map:bt,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));this.blob.visible=false;this.blob.renderOrder=2;D.root.add(this.blob);this.look.junk.push(bt,this.blob.material);
  // a glint on what is worth picking up
  {const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,30);g.addColorStop(0,'rgba(255,250,225,1)');g.addColorStop(.16,'rgba(255,232,170,.75)');g.addColorStop(1,'rgba(255,210,120,0)');x.fillStyle=g;x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?7:31;x.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r)}x.fill();const t=new THREE.CanvasTexture(c);this.gl=new THREE.SpriteNodeMaterial({map:t,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});this.look.junk.push(t,this.gl)}
  G.scene.add(o);this.out=o;this.pose()}
 pose(){if(!this.lids)return;const o=this.shift(),d=Math.min(1,this.hatch/.08);for(const g of this.lids)g.position.set(26+g.userData.s*o,14.55-.02*d,101.8);this.wh.rotation.y=-this.hatch*9}
 // ---- what is in each room ----
 dress(g,u,l,w,type){const rng=rnd72(l*31+w*7+5),k=new Kit,key=l+':'+w,L=FIND72[key]||[],top=l===1&&w===0;u.items=[];u.level=l;u.wing=w;const sp=u.spots||[];
  sp.forEach((s,i)=>u.items.push({k:'spot',x:s[0],z:s[1],kind:s[2],id:`${l}.${w}.${i}`,i}));
  if(!top){// posters and papers on the walls
   const hung=[];const hang=(draw,W,H,n)=>{for(let t=0;t<14;t++){const s=rng()<.5?-1:1,z=3.2+rng()*17.6;if(hung.some(h=>h[0]===s&&Math.abs(h[1]-z)<1.9)||!wallFree72(u,s,z,W/2+.1))continue;hung.push([s,z]);addSign(g,'',[s*9.80,1.72+n,z],W,H,-s*Math.PI/2,{draw,plate:'darkWood'});return}};
   if(type!=='farm'&&type!=='park'&&type!=='bazaar'){const n=type==='residential'?1:2;for(let i=0;i<n;i++)hang(bill72(Math.floor(rng()*10)),.86,1.24,.12);if(rng()<.6)hang(month72,.52,.52,.1);if(rng()<.35)hang(paper72(Math.floor(rng()*4)),.44,.6,0)}
   const c=type==='residential'?1:type==='park'?0:type==='armoury'||type==='bazaar'?1:3;for(let i=0;i<c;i++){const p=free72(u,rng);if(p)store72(k,u,p[0],p[1],rng,-p[2]*Math.PI/2)}}
  else{for(const[x,y,z,ry,i]of[[17.7,2.1,28.4,-Math.PI/2,1],[-17.75,2.1,18,Math.PI/2,0],[-17.75,2.1,30,Math.PI/2,2],[17.75,2.1,18,-Math.PI/2,8],[33.8,2.1,38,-Math.PI/2,7],[29.7,1.9,46.2,-Math.PI/2,6]])addSign(g,'',[x,y,z],.86,1.24,ry,{draw:bill72(i),plate:'darkWood'});addSign(g,'',[33.8,2.0,28.4],.6,.6,-Math.PI/2,{draw:month72,plate:'darkWood'});addSign(g,'',[28.6,2.05,92.4],.9,.55,-Math.PI/2,{draw:(x,a,b,W,H)=>{x.fillStyle='#d9a941';x.fillRect(a,b,W,H);x.fillStyle='#1a1c18';x.textAlign='center';x.textBaseline='middle';x.font=`800 ${H*.24}px ${FONT7}`;x.fillText('MIND THE LIDS',a+W/2,b+H*.34,W*.9);x.fillText('THEY MOVE ALONE',a+W/2,b+H*.68,W*.9)}})}
  // the finds
  const spots=top?[[31.6,31.2,1],[20,37.6,-1],[32.2,41.4,1],[-16.4,20,-1],[-15.9,36.2,-1],[16.4,12.6,1]]:null;let q=0;for(const f of L){const[a,b]=f.split(':');let p;if(spots)p=spots[q++%spots.length];else if(type==='armoury'&&a==='g'&&q<3){p=[[-1.9,19.4,0],[0,19.4,0],[1.9,19.4,0]][q++];const id='g'+b+key;u.items.push({k:'gun',gun:b,x:p[0],z:p[1]-.9,vx:p[0],vz:p[1],y:.92,ry:Math.PI/2,id});continue}else p=free72(u,rng,8.9,2.6,22,.75)||[0,12,1];
   const[x,z,s]=p,ry=-(s||1)*Math.PI/2+(rng()-.5)*.3;if(a==='s'){const id='s'+b+key;k.bevel('green',x,.62,z,1,1.24,.86,ry);const m=new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z),d=new Kit;d.box('darkMetal',0,.64,.44,.8,1.02,.03);d.cylinder('brass',-.18,.76,.48,.075,.05,Math.PI/2);d.torus('metal',.16,.72,.49,.09,.013);for(const y of[.32,.95])d.cylinder('metal',-.42,y,.45,.03,.12);for(const e of d.parts)k.parts.push({...e,matrix:m.clone().multiply(e.matrix)});u.solids.push({x,z,w:1,d:.9,y0:0,y1:1.24,ry});u.items.push({k:'safe',x,z,y:.7,id});continue}
   if(a==='g'){const id='g'+b+key;crate72(k,x,z,0,1.25,.62,.62,ry,'olive',false);k.box('khaki',x,.635,z,1.12,.03,.5,ry);u.solids.push({x,z,w:1.3,d:.7,y0:0,y1:.7,ry});u.items.push({k:'gun',gun:b,x,z,vx:x,vz:z,y:.70,ry,id});continue}
   // a tea chest with the thing on it
   crate72(k,x,z,0,.56,.74,.5,ry,'wicker',false);u.solids.push({x,z,w:.6,d:.55,y0:0,y1:.8,ry});const id=a+b;if(a==='r'&&!this.bag0('r',+b)){const h=relic72(+b).group();h.position.set(x,.745,z);h.rotation.y=ry+Math.PI;h.userData.live='find:'+id;g.add(h);u.items.push({k:'relic',i:+b,x,z,y:.95,id})}else if(a==='n'){const h=new Kit;h.box('darkWood',0,.006,0,.24,.012,.33);h.box('paper',0,.014,.01,.2,.006,.28);h.box('metal',0,.022,-.14,.08,.014,.03);const e=h.group();e.position.set(x,.745,z);e.rotation.y=ry+.2;g.add(e);u.items.push({k:'page',i:+b,x,z,y:.86,id})}}
  g.add(k.group())}
 bag0(a,i){return!!this.G.brothers.me.silo72?.[a]?.includes(i)}
 built(r){for(const m of r.live){const k=m.userData.key;if(k?.startsWith?.('air'))(r.air||=[]).push(m)}
  // real guns lie where they were put down
  for(const it of r.u.items){if(it.k==='spot'||it.k==='gun'&&this.has(it.id)||it.k==='safe'&&this.has(it.id))continue;if(it.k==='page'&&this.bag0('n',it.i))continue;const s=new THREE.Sprite(this.gl);s.scale.setScalar(.34);const p=this.D.out(r.w,it.vx??it.x,it.vz??it.z);s.position.set(p.x,levelY(r.l)+it.y+.16,p.z);s.visible=false;it.s=s;this.D.root.add(s);if(it.k==='gun')this.lay(r,it,p)}}
 lay(r,it,p){const C=this.G.combat;try{Promise.resolve(C?.model?.(it.gun)).then(()=>{const t=C.templates?.get?.(it.gun);if(!t||!this.D||it.got||!this.D.rooms.includes(r))return;const g=t.clone(true),b=new THREE.Box3().setFromObject(g),c=b.getCenter(new THREE.Vector3),h=new THREE.Group,q=new THREE.Group;g.position.sub(c);q.add(g);const e=b.getSize(new THREE.Vector3);if(e.y>e.x*.4||e.x<e.z)q.rotation.x=0;q.rotation.x+=Math.PI/2;h.add(q);const w=to72(p.x,levelY(r.l)+it.y+.02,p.z);h.position.set(...w);h.rotation.y=(Math.PI/2-r.w*TAU/6)+Math.PI+(it.ry||0)+.12;g.traverse(m=>{m.visible=true;if(m.isMesh)m.castShadow=false});h.userData.k72=true;h.visible=false;this.G.scene.add(h);(this.guns||=[]).push(h);it.m=h})}catch(e){}}
 dropped(r){for(const it of r.u.items){if(it.s)this.D.root.remove(it.s);if(it.m){this.G.scene.remove(it.m);this.guns.splice(this.guns.indexOf(it.m),1)}it.s=it.m=null}}
 // ---- each frame ----
 update(dt){const G=this.G,m=G.brothers.me,d=Math.hypot(m.x-this.door[0],m.z-this.door[2]),inside=m.inside==='silo';this.dt=dt;
  if(!this.D){if(d<(this.o.near||165)&&!G.racing?.race&&!G.outbreak?.active&&!G.flight?.active)this.make();else return}
  if(!inside&&(d>330||G.outbreak?.active)){this.unmake();return}
  const D=this.D,lx=PL72.cx-m.x,lz=PL72.cz-m.z,ly=m.y-PL72.y0;D.update(dt,{x:lx,y:inside?ly:Math.max(0,Math.min(14,ly)),z:lz},inside?(this.low?3.5:5):d<30?5:2.4);if(!D.ready)D.work(inside?6:d<30?5:2.4);
  const T=this.topRoom(),rz=PL72.cx-O7-m.x,rx=m.z-PL72.cz,on=!m.vehicle&&!G.brothers.vehicleOf?.(m);this.rz=rz;this.rx=rx;
  // found: from then on it is on the map
  if(!this.found&&this.out&&on&&d<11&&!m.swimming){this.bag.f=1;this.save();G.hud?.banner?.('SITE 72 FOUND','clear',5);G.hud?.toast?.('It is on your map from now on. Turn the wheel to open the lids',6);this.snd.play('find')}
  // lids
  const up=inside&&rz>78&&T;if(up)this.want=1;else if(inside&&rz<70)this.want=0;else if(!inside&&(d>26||!on))this.want=0;const go=this.want&&T?1:0;if(go!==this.go){if(this.go!=null||go){this.snd.play('hatch',this.door);if(go)this.snd.play('horn',this.eye)}this.go=go}
  if(this.hatch!==go){this.hatch+=Math.sign(go-this.hatch)*Math.min(Math.abs(go-this.hatch),dt/5.6);this.pose()}D.o.end=inside?(this.hatch>.75?0:102.2):0;
  // over the edge and down
  if(!inside&&on&&T&&this.hatch>.7&&rz>98.1&&rz<107.95&&rx>23.2&&rx<28.8&&m.hp>0&&!m.swimming){m.inside='silo';G.brothers.swimS&&(G.brothers.swimS.under=false)}
  else if(inside&&rz>108.12){m.inside=null;m.y=G.tiles.ground(m.x,m.z,m.y+1.5)??m.y}
  // the hole in the ground
  const U=G.U;if(U?.inOn&&m.inside==null){const w=this.hatch>.02;if(w){const s=this.site;U.inO.value.set(s.o[0],s.o[1]);U.inX.value.set(1,0);U.inY.value.set(0,1);U.inWD.value.set(s.W,s.D,this.floor0);U.inOn.value=1;this.cut=true}else if(this.cut){U.inOn.value=0;this.cut=false}}
  this.air(dt,T);this.look.U.sc.value.copy(this.sky());
  // the lamp on the camera turns red while the lids move
  if(this.lamp){const b=this.hatch!==go&&Math.sin(D.t*9)>0;this.lamp.material.color.setHex(b?0xff3b1a:0x3a0f08)}
  if(inside&&T){const deep=Math.max(0,1-Math.abs(D.level-50)/6);this.snd.bed(rz>66&&Math.abs(rx-26)<4&&D.level===1?.35:.75,deep);if((this.dr=(this.dr??4)-dt)<0){this.dr=2+Math.random()*7;const a=Math.random()*6.28,q=[m.x+Math.cos(a)*9,m.y+2,m.z+Math.sin(a)*9];this.snd.play(Math.random()<.24?'groan':'drip',q)}this.items(dt)}else this.snd.b&&this.snd.bed(0,0);
  if(this.lift)this.ride(dt)}
 topRoom(){return this.D?.ready&&this.out?this.D.levels.get(1)?.doors[0].room:null}
 sky(){const U=this.G.U,n=U?.night?.value??0,c=U?.cover?.value??0,k=(1-n)*(1-.38*c);return this.w.set(.026+.60*k,.032+.67*k,.042+.74*k)}
 // the two doors of the air lock go down into the floor, one after the other
 air(dt,T){if(!T)return;const L=T.u.doors,m=this.G.brothers.me,inside=m.inside==='silo';L.forEach((d,i)=>{const o=L[1-i],near=inside&&Math.abs(this.rx-26)<2.7&&Math.abs(this.rz-d.z)<(d.amount>.1?3.9:3.3)&&this.D.level===1,go=near&&o.amount<.02||this.hold72&&i===0?1:0;if(go!==d.go){d.go=go;if(go||d.amount>.05)this.snd.play('air',top72(d.x,1.5,d.z))}d.amount+=Math.sign(go-d.amount)*Math.min(Math.abs(go-d.amount),dt/2.1);const q=d.amount*d.amount*(3-2*d.amount),e=(T.air||[]).find(m=>m.userData.key==='air'+d.z);if(e&&e.userData.q!==q){e.userData.q=q;e.matrix.copy(e.userData.home).setPosition(e.userData.home.elements[12],e.userData.home.elements[13]-4.04*q,e.userData.home.elements[14]);e.matrixWorldNeedsUpdate=true}})}
 near(){const D=this.D,W=D.where;return W.k==='room'?W.r:null}
 items(dt){const D=this.D,r=this.near();for(const R of D.rooms)for(const it of R.u.items){const v=R===r;if(it.s){it.s.visible=v&&!it.got;if(v)it.s.material.rotation=D.t*.25}if(it.m)it.m.visible=v||R.g.visible&&!it.got}
  if(this.gl)this.gl.opacity=.55+.35*Math.sin(D.t*3.1);const key=r?r.l+':'+r.w:D.where.k==='pass'?'p'+D.level:'s'+D.level;if(key!==this.key){const was=this.key;this.key=key;if(r&&(r.l!==this.said||r.w!==this.saidw)){this.said=r.l;this.saidw=r.w;this.G.hud?.toast?.(`Level ${r.l} \u00b7 ${this.nice(TYPE_NAMES[r.type]||'')}`,2.2)}}}
 nice(s){return s.toLowerCase().replace(/(^|\s)(\w)/g,(a,b,c)=>b+c.toUpperCase()).replace('Last Orders','Last Orders')}
 // ---- what your hand can reach ----
 promptFor(m){// outside
  if(!this.out||m.inside||m.vehicle||this.want)return null;const d=Math.hypot(m.x-this.wheel[0],m.z-this.wheel[2]);return d<1.75?{text:this.topRoom()?'Turn the wheel':'The wheel is stiff\u2026',act:this.topRoom()?'silo':'none',site:this.site,k:'wheel'}:null}
 prompt(m){if(!this.D||this.lift||document.querySelector('.s72'))return null;const D=this.D,x=PL72.cx-m.x,z=PL72.cz-m.z,W=D.where,S=this.site;if(W.k==='shaft'){const a=Math.hypot(x-Math.cos(LIFT7)*(O7-1.1),z-Math.sin(LIFT7)*(O7-1.1));return a<1.7?{text:'Call the lift',act:'silo',site:S,k:'lift'}:null}
  const r=W.r;if(!r)return null;let b=null,n=1.55;for(const it of r.u.items){if(it.got)continue;if(it.done==null)it.done=it.k==='relic'?this.bag0('r',it.i):it.k==='page'?false:this.has(it.id);if(it.done)continue;const d=Math.hypot(it.x-W.lx,it.z-W.lz)-(it.k==='spot'?.25:.45);if(d<n){n=d;b=it}}
  if(!b)return null;const t=b.k==='spot'?CLUTTER72[b.kind][0]:b.k==='gun'?'Take the '+this.name(b.gun)+' (free)':b.k==='relic'?'Take the '+RELIC72[b.i][0].replace(/^The /,'').toLowerCase():b.k==='page'?(this.bag0('n',b.i)?'Read again':'Read the paper'):'Open the safe';return{text:t,act:'silo',site:S,k:b.k,it:b,r}}
 name(k){const w=(typeof fc==='object'?fc:this.o.guns||{})[k];return(w?.name||k).toLowerCase()}
 save(){const s=this.G.save;if(s){s.dirty=true;s.now?.()}}
 mark(id){const b=this.bag;b.t||=[];if(!b.t.includes(id))b.t.push(id);this.save()}
 act(p){const G=this.G,h=G.hud,m=G.brothers.me,it=p.it,b=this.bag;if(p.k==='wheel'){this.want=1;this.snd.play('wheel',this.wheel);return}
  if(p.k==='lift')return this.panel();
  if(p.k==='page'){b.n||=[];const first=!b.n.includes(it.i);if(first){b.n.push(it.i);this.save();if(it.s){this.D.root.remove(it.s);it.s=null}}this.read(it.i,first);if(first&&b.n.length===PAGE72.length){cash72(m,5000);this.save();setTimeout(()=>h?.banner?.('EVERY PAGE READ  \u00b7  \u00a35,000','clear',5),900)}return}
  it.got=it.done=true;if(it.s)it.s.visible=false;
  if(p.k==='gun'){if(it.m)it.m.visible=false;this.mark(it.id);G.arms63?.found?.(it.gun);G.combat?.select?.(it.gun);this.snd.play('find');h?.toast?.(`${this.name(it.gun).replace(/^\w/,c=>c.toUpperCase())}: yours, no charge`,3);return}
  if(p.k==='relic'){b.r||=[];b.r.push(it.i);const[n,t,v]=RELIC72[it.i];cash72(m,v);const e=p.r.live.find(q=>q.userData.key==='find:'+it.id);if(e)e.visible=false;this.save();this.snd.play('find');h?.banner?.(`${n.toUpperCase()}  \u00b7  ${b.r.length} OF ${RELIC72.length}`,'clear',3.6);h?.toast?.(`${t}. Worth \u00a3${v}`,5);if(b.r.length===RELIC72.length)setTimeout(()=>{cash72(m,20000);this.save();h?.banner?.('EVERYTHING FOUND  \u00b7  \u00a320,000','clear',6)},4000);return}
  if(p.k==='safe'){this.mark(it.id);const v=26000+Math.round(hash72(it.x*10|0,it.z*10|0)*14)*1000;cash72(m,v);this.snd.play('shut');this.snd.play('find');h?.banner?.(`COUNTY RESERVE  \u00b7  \u00a3${v.toLocaleString('en-GB')}`,'clear',4);return}
  // desks, shelves, beds
  this.mark(it.id);this.snd.play('rustle');const l=p.r.l,w=p.r.w,a=hash72(l*50+w,it.i,3),c=hash72(l*50+w,it.i,9),where=CLUTTER72[it.kind][1];
  if(a<.30)h?.toast?.(DUST72[Math.floor(c*DUST72.length)],2.4);
  else if(a<.62){const v=20+Math.round(c*c*28)*10;cash72(m,v);this.snd.play('find');h?.toast?.(`\u00a3${v} in old notes, ${it.kind==='bed'?'sewn into the mattress':it.kind==='desk'?'in the bottom drawer':'in a biscuit tin'}`,3)}
  else if(a<.79){const A=G.arms63,k=['pistol','smg','shotgun','carbine','warden'][Math.floor(c*5)];if(A?.fresh){const B=A.bag,q=typeof CAL63==='object'?CAL63[k]:null;if(q)B.ammo[q]=(B.ammo[q]|0)+18+Math.round(c*24)}h?.toast?.('A box of rounds, still in wax paper',3);this.snd.play('find')}
  else if(a<.90){m.hp=Math.min(100,(m.hp??100)+45);h?.toast?.('A first aid tin. That\u2019s better',3);this.snd.play('find')}
  else{const[n,v]=TREAT72[Math.floor(c*TREAT72.length)];cash72(m,v);this.snd.play('find');h?.toast?.(`${n}. Worth \u00a3${v}`,3.6)}}
 // ---- paper and brass ----
 sheet(cls,html){const e=document.createElement('div');e.className='s72 '+cls;e.setAttribute('data-pad','menu');e.innerHTML=html;e.addEventListener('click',v=>{const b=v.target.closest('button');if(b){v.stopPropagation();this.tap(b.dataset.k,b.dataset.a,e)}});document.body.appendChild(e);this.ui=e;return e}
 shut(){this.ui?.remove();this.ui=null}
 tap(k,a){if(k==='x')this.shut();else if(k==='go'){this.shut();this.go72(+a)}}
 read(i,first){const[t,b,s]=PAGE72[i];this.snd.play('rustle');this.sheet('s72p',`<article><small>SITE 72 \u00b7 PAPER ${i+1} OF ${PAGE72.length}</small><h3>${t}</h3>${b.split('\n\n').map(p=>`<p>${p}</p>`).join('')}<footer>${s}</footer><button data-k="x">Put it down</button></article>`)}
 panel(){const c=this.D.level;this.snd.play('bell');let h='';for(let l=1;l<=50;l++)h+=`<button data-k="go" data-a="${l}"${l===c?' class="on" disabled':''}><b>${l}</b><i>${SHORT72[MAIN7[l-1]]||''}</i></button>`;this.sheet('s72l',`<section><header><b>GOODS LIFT</b><span>You are on level ${c}</span><button data-k="x" aria-label="Close">\u00d7</button></header><div>${h}</div></section>`)}
 go72(l){const I=this.G.interiors;this.lift={l,t:0};this.snd.play('lift');const B=this.G.brothers,m=B.me;const put=()=>{const x=Math.cos(LIFT7)*(O7-2.1),z=Math.sin(LIFT7)*(O7-2.1),w=to72(x,levelY(l),z);m.x=w[0];m.y=w[1];m.z=w[2];m.heading=LIFT7;B.vel.x=B.vel.z=0;B.cam.yaw=m.heading+Math.PI;B.cam.pitch=.12;const a=B.actor?.[B.active];if(a){a.x=m.x;a.y=m.y;a.z=m.z;a.heading=m.heading}this.D.update(0,{x,y:levelY(l),z},2);this.lift.put=true};I?.fadeOut?I.fadeOut(()=>{put();setTimeout(()=>this.snd.play('bell'),500)}):put()}
 ride(dt){this.lift.t+=dt;if(this.lift.put&&this.lift.t>.8||this.lift.t>6)this.lift=null}
 // ---- a place like any other to the rest of the game ----
 at(m){return m?.inside==='silo'&&this.topRoom()?this:null}
 eject(m){m.inside=null;const p=top72(26,14,111.5);m.x=p[0];m.z=p[2];m.y=this.G.tiles.ground(p[0],p[2])??p[1]}
 get group(){return this.D?.root}get occupants(){return[]}people(){return[]}
 collide(x,z,r,y){const o=this.D.collide(PL72.cx-x,PL72.cz-z,r,y-PL72.y0,this._c||={x:0,z:0});return[PL72.cx-o.x,PL72.cz-o.z]}
 floorAt(x,z,y){return PL72.y0+this.D.floor(PL72.cx-x,PL72.cz-z,(y??PL72.y0)-PL72.y0)}
 ray(x,y,z,dx,dy,dz,max){return this.D.ray(PL72.cx-x,y-PL72.y0,PL72.cz-z,-dx,dy,-dz,max)}
 blocked(x,z,y){return this.D.solid(PL72.cx-x,y-PL72.y0,PL72.cz-z)}
 camera(t,e,s,i,n,a,r){const G=this.G,c=Math.min(a??3.4,3.9);t.dist+=(c-t.dist)*Math.min(1,e*(r>.05?8:3));t.pitch=Math.max(-.62,Math.min(1.15,t.pitch));if(r){const k=this.ray(s,i,n,Math.sin(t.yaw),0,-Math.cos(t.yaw),r+.2)-.2;r=Math.max(0,Math.min(r,k));s+=Math.sin(t.yaw)*r;n+=-Math.cos(t.yaw)*r}const u=Math.cos(t.pitch),f=Math.sin(t.pitch),p=Math.cos(t.yaw)*u,m=Math.sin(t.yaw)*u,q=this.ray(s,i,n,p,f,m,t.dist+.3),A=Math.max(.32,Math.min(t.dist,q-.28));this.back=(this.back??A)+(A-(this.back??A))*(A<this.back?1:Math.min(1,e*5));const D=Math.min(A,this.back);t.x=s+p*D;t.y=i+f*D;t.z=n+m*D;G.camera.position.set(t.x,t.y,t.z);G.camera.lookAt(s,i,n)}
 // a shot down here
 shot(o,d,max){const D=this.D,x=PL72.cx-o.x,y=o.y-PL72.y0,z=PL72.cz-o.z,X=-d.x,Y=d.y,Z=-d.z;let t=D.ray(x,y,z,X,Y,Z,max);if(t>=max)return null;let a=Math.max(0,t-.12),b=t+.12;for(let i=0;i<7;i++){const c=(a+b)/2;D.solid(x+X*c,y+Y*c,z+Z*c)?b=c:a=c}t=a;const px=x+X*b,py=y+Y*b,pz=z+Z*b,e=.07,n=new THREE.Vector3((D.solid(px+e,py,pz)?-1:0)+(D.solid(px-e,py,pz)?1:0),(D.solid(px,py+e,pz)?-1:0)+(D.solid(px,py-e,pz)?1:0),(D.solid(px,py,pz+e)?-1:0)+(D.solid(px,py,pz-e)?1:0));if(n.lengthSq()<.1)n.set(-X,-Y,-Z);if(Math.hypot(px,pz)>O7-.4&&Math.hypot(px,pz)<O7+.1&&Math.abs(n.y)<.6){const R=Math.hypot(px,pz);n.set(-px/R,0,-pz/R)}n.normalize();n.x*=-1;n.z*=-1;return{kind:n.y>.6?'floor':n.y<-.6?'ceiling':'wall',t,n,inside:true}}
 // ---- drawing ----
 seesOut(){const T=this.topRoom(),W=this.D.where;return W.k==='room'&&W.r===T&&W.lz>53&&(W.lz>64.2||T.u.doors[1].amount>.004)}
 before(){const D=this.D;if(!D)return;const G=this.G,m=G.brothers.me,inside=m.inside==='silo',T=this.topRoom(),R=G.renderer;this.lit=null;
  if(!inside){{const q=Math.hypot(G.camera.position.x-this.door[0],G.camera.position.z-this.door[2]);D.root.visible=!!T&&(q<17||this.hatch>.01&&q<70)};if(this.blob)this.blob.visible=false;if(D.root.visible){this.look.U.gain.value=.717/Math.max(.05,R.toneMappingExposure);for(const s of D.sets)s.visible=false;D.cap&&(D.cap.visible=false)}return}
  const out=this.seesOut(),r=D.where.r;D.root.visible=true;
  // what the camera above sees
  if(r?.screens?.length&&(this.shotT-=this.dt||.016)<=0){this.shotT=this.low?.28:.14;this.shoot()}
  if(this.blob){const y=PL72.y0+D.floor(PL72.cx-m.x,PL72.cz-m.z,m.y-PL72.y0);this.blob.visible=!G.brothers.firstPerson;this.blob.position.set(PL72.cx-m.x,m.y-PL72.y0+.022,PL72.cz-m.z);this.blob.rotation.x=this.rz>64.5&&D.level===1?0:0}
  const fl=G.combat?.s?.[0]?.fireT,U=this.look.U,since=fl!=null?(G.time-fl):9;U.mc.value.setScalar(0);if(since>=0&&since<.07){const q=G.combat.s[0].muzzle;U.mp.value.copy(q);U.mc.value.set(7,5,2.8).multiplyScalar(1-since/.07)}
  if(out){U.gain.value=.717/Math.max(.05,R.toneMappingExposure);this.light(.75);return}
  U.gain.value=1;this.light(1);this.lit.ex=R.toneMappingExposure;R.toneMappingExposure=.717;this.hide()}
 light(k){const G=this.G,N=G.sun,F=G.hemi,S=G.scene,L=this.D.nearLamps||[],s=this.lit={n:N?.intensity,f:F?.intensity,e:S.environmentIntensity,np:N?.position.clone(),nc:N?.color.clone(),fc:F?.color.clone(),fg:F?.groundColor?.clone(),sh:N?.shadow?.intensity,au:N?.shadow?.autoUpdate,nu:N?.shadow?.needsUpdate};if(!N||!F)return;const m=G.brothers.me;let x=0,y=.6,z=0,w=0;for(const l of L){const a=to72(l[0],l[1],l[2]),dx=a[0]-m.x,dy=a[1]-m.y-1.3,dz=a[2]-m.z,q=dx*dx+dy*dy+dz*dz,g=(l[3][0]+l[3][1]+l[3][2])/3/(q+3);x+=dx/Math.sqrt(q+.01)*g;y+=dy/Math.sqrt(q+.01)*g;z+=dz/Math.sqrt(q+.01)*g;w+=g}const T=this.kl||=new THREE.Vector3(0,1,0);T.lerp(this.w.set(x,Math.max(y,.35*Math.hypot(x,z)),z).normalize(),.2).normalize();const t=N.target?.position||m;N.position.set(t.x+T.x*60,t.y+T.y*60,t.z+T.z*60);N.color.setRGB(1,.92,.78);N.intensity=k*Math.min(2.6,.55+w*2.4);F.color.setRGB(1,.94,.84);F.groundColor?.setRGB(.42,.38,.32);F.intensity=k*.85;S.environmentIntensity=k*.28;if(N.shadow){N.shadow.intensity=0;N.shadow.autoUpdate=false;N.shadow.needsUpdate=false}}
 // the county above is not drawn while a mile of clay lies in between
 keep(){if(this.kp&&(this.kt=(this.kt||0)-1)>0)return this.kp;this.kt=90;const G=this.G,K=new Set,seen=new Set,go=(o,d)=>{if(!o||typeof o!=='object'||seen.has(o)||d>3)return;seen.add(o);if(o.isObject3D){K.add(o);return}if(ArrayBuffer.isView(o)||o===G||o.nodeType||o.isTexture||o.isMaterial)return;if(o instanceof Map){for(const v of o.values())go(v,d+1);return}if(Array.isArray(o)){for(let i=0;i<Math.min(80,o.length);i++)go(o[i],d+1);return}for(const k of Object.keys(o))if(k!=='G'&&k!=='g'&&k!=='game')go(o[k],d+1)};for(const o of[G.people?.sets,G.people?.c58,G.people?.rigs,G.breakables?.debris,G.fightFx,G.combat?.fx,G.combat?.projectiles,G.gore,G.kick58,G.arms,G.fpArms,G.firstPersonArms,G.net63])go(o,0);K.delete(G.scene);return this.kp=K}
 hide(){const K=this.keep(),S=this.G.scene;this.bn=S.backgroundNode;S.backgroundNode=null;const c=this.G.camera.position,H=this.hid;for(const o of S.children){if(!o.visible||o===this.D.root||o.isLight||o.type==='Object3D'||K.has(o)||o.userData.k72)continue;const e=o.matrixWorld.elements,dx=e[12]-c.x,dy=e[13]-c.y,dz=e[14]-c.z;if(o!==this.out&&dx*dx+dy*dy+dz*dz<140&&Math.abs(e[12])+Math.abs(e[14])>1)continue;o.visible=false;H.push(o)}}
 after(){const H=this.hid;for(const o of H)o.visible=true;H.length=0;if(this.bn){this.G.scene.backgroundNode=this.bn;this.bn=null}const s=this.lit;if(s){const G=this.G,N=G.sun,F=G.hemi;if(N){N.intensity=s.n;N.position.copy(s.np);N.color.copy(s.nc);F.intensity=s.f;F.color.copy(s.fc);s.fg&&F.groundColor.copy(s.fg);if(N.shadow){N.shadow.intensity=s.sh;N.shadow.autoUpdate=s.au;N.shadow.needsUpdate=s.nu}}G.scene.environmentIntensity=s.e;if(s.ex!=null)G.renderer.toneMappingExposure=s.ex;this.lit=null}}
 shoot(){const G=this.G,R=G.renderer,sh=G.sun?.shadow,a=sh?.autoUpdate,n=sh?.needsUpdate,l=R.getRenderTarget(),v=this.D.root.visible;if(sh){sh.autoUpdate=false;sh.needsUpdate=false}this.D.root.visible=false;if(this.throat)this.throat.visible=this.hatch>.02;for(const g of this.guns||[]){g.userData.v=g.visible;g.visible=false}try{R.setRenderTarget(this.rt);R.render(G.scene,this.cam)}catch(e){this.bad||(this.bad=1,console.warn('silo picture',e))}finally{R.setRenderTarget(l);this.D.root.visible=v;if(this.throat)this.throat.visible=false;for(const g of this.guns||[])g.visible=g.userData.v;if(sh){sh.autoUpdate=a;sh.needsUpdate=n}}this.shots=(this.shots||0)+1}
 // the mark on the map, once you have stood there
 mapMark(){const p=top72(26,0,106);return this.found?{id:'silo72',cat:'safe',icon:'silo',x:p[0],z:p[2],name:'Site 72',big:true,sub:`The silo under the wood \u00b7 fifty levels \u00b7 ${this.bag.r?.length||0} of ${RELIC72.length} finds`}:null}
}
// ---- Silo zombies: start on level 50, fight your way up and out ----
// The classes are made the first time they are needed: the zombie engine comes later in the program than this file.
const silo72best=()=>{try{return JSON.parse(localStorage.getItem('rtc_silo72'))||{}}catch{return{}}};
// where the stairs are shut, and what opens them
const RUN72=[{l:50,k:'start'},
 {l:46,k:'fetch',it:'key',a:'Find the gate key',b:'It hangs in the Guard Room',take:'Take the gate key',box:'Unlock the gate'},
 {l:40,k:'hold',t:36,a:'Start the gate motor',b:'It is slow, and it is loud'},
 {l:34,k:'fetch',it:'fuse',a:'Find a fuse for the gate',b:'The farm lamps have the same fuse',take:'Pull the fuse',box:'Put the fuse in',dark:1},
 {l:28,k:'turn',it:'wheel',n:3,a:'Shut the steam valves',b:'Three valves in the Water Works',take:'Shut the valve'},
 {l:25,k:'boss',name:'The Quartermaster',hp:2300,a:'Kill the Quartermaster',b:'He has the key to the gate'},
 {l:20,k:'fetch',it:'key',a:'Find the park keeper\u2019s key',b:'Somewhere in the park',take:'Take the key',box:'Unlock the gate'},
 {l:15,k:'hold',t:44,a:'Start the gate motor',b:'Last orders'},
 {l:10,k:'fetch',it:'fuse',a:'Find a fuse for the gate',b:'Try the Armoury',take:'Pull the fuse',box:'Put the fuse in',dark:1},
 {l:4,k:'turn',it:'switch',n:3,a:'Connect the surface doors',b:'Three switches in the Telephone Exchange',take:'Throw the switch'},
 {l:1,k:'out'}];
const GUN72={49:'sawnoff',46:'smg',42:'shotgun',38:'uzi',34:'ak',28:'heavy',25:'carbine',19:'flux',14:'sniper',10:'carbine',5:'shotgun'};
const GATE7=.66,PW72=.56;// how far round from the landing the gate stands
const css72=`#works58 .lv72{position:absolute;right:calc(82px + env(safe-area-inset-right));top:14px;text-align:right;color:var(--bone,#e0d5bd);text-shadow:0 1px 6px #000}#works58 .lv72 b{font:400 44px/1 Dead65,sans-serif;letter-spacing:.02em}#works58 .lv72 b::before{content:"Level ";font-size:.5em;letter-spacing:.06em;color:#b3a68f}#works58 .lv72 small{display:block;font-size:12.5px;color:#b3a68f;margin-top:1px}#works58 .lv72.new b{animation:lv72 .7s}@keyframes lv72{0%{transform:translateY(16px);opacity:.2}60%{transform:none;opacity:1}}
#works58 .gt72{position:absolute;left:50%;top:64px;transform:translateX(-50%);width:min(320px,40vw);text-align:center;font:400 19px/1.1 Dead65,sans-serif;letter-spacing:.05em;color:#e2a82a;opacity:0;transition:opacity .3s;text-shadow:0 1px 6px #000}#works58 .gt72.on{opacity:1}#works58 .gt72 i{display:block;height:9px;margin-top:5px;background:#0a0807b8;-webkit-mask:var(--paint);mask:var(--paint)}#works58 .gt72 i::before{content:"";display:block;height:100%;background:#e2a82a;transform-origin:0 0;transform:scaleX(var(--v,0))}
@media(max-height:420px){#works58 .lv72 b{font-size:34px}}`;
const make72=()=>{
const PI2=TAU,hyp=Math.hypot,rnd=Math.random,pick7=a=>a[Math.floor(rnd()*a.length)];
const stairAt=y=>{// the place on the stairs at this height: angle and level the flight starts from
 const i=Math.max(2,Math.min(SILO.levels,Math.ceil(-y/H7-1e-6)+1)),f=Math.max(0,Math.min(1,(y-levelY(i))/H7)),s=f*(SILO.stairSteps-2*SILO.stairLandingSteps)+SILO.stairLandingSteps-1;return{l:i,a:landingAngle(i)+(s+.5)/SILO.stairSteps*STAIR_SWEEP}};
// ------------------------------------------------------------------------------------------------------------ the place
class Hole72 extends Stage58{
 async load(){const q=this.q,T=this.T={},s=this;this.J={decal:[],light:[],rooms:{},steam:[]};this.solid=this.baseSolid=[];this.camera.far=170;this.camera.near=.04;this.camera.updateProjectionMatrix();this.pw=.06;this.fl=1;this.red=this.rk=0;
  const bl=T.blood=await new Va().loadAsync('interiors/works/blood.webp');bl.colorSpace=ie;bl.generateMipmaps=true;bl.minFilter=ae.LinearMipmapLinearFilter;this.junk.push(bl);
  const nz=new Uint8Array(128*128*4),lat={},r8=(x,y,o)=>lat[o+':'+x+':'+y]??=rnd();for(let y=0;y<128;y++)for(let x=0;x<128;x++){const o8=[0,0];for(let c=0;c<2;c++){let a=.5,e8=0,f=4;for(let o=0;o<4;o++){const u=x/128*f,w=y/128*f,i=Math.floor(u),j=Math.floor(w),p=u-i,k=w-j,e=p*p*(3-2*p),g=k*k*(3-2*k),r=(m,n)=>r8(m%f,n%f,c*10+o);e8+=a*((r(i,j)*(1-e)+r(i+1,j)*e)*(1-g)+(r(i,j+1)*(1-e)+r(i+1,j+1)*e)*g);a*=.55;f*=2}o8[c]=e8/1.13}const b=(y*128+x)*4;nz[b]=o8[0]*255;nz[b+1]=o8[1]*255;nz[b+3]=255}
  const nt=T.noise=new zs(nz,128,128,Ci,ae.UnsignedByteType);nt.wrapS=nt.wrapT=Ss;nt.minFilter=nt.magFilter=fs;nt.needsUpdate=true;this.junk.push(nt);
  const v=(x=0,y=0,z=0)=>Bt(new G(x,y,z));this.U.am=v(.1,.09,.075);this.U.gr=v(.05,.045,.04);
  // the camera above the ground went dead long ago
  const c=document.createElement('canvas');c.width=512;c.height=116;const x=c.getContext('2d');x.fillStyle='#10171a';x.fillRect(0,0,512,116);for(let i=0;i<5200;i++){const g=rnd()*90;x.fillStyle=`rgba(${g+30},${g+42},${g+46},.55)`;x.fillRect(rnd()*512,rnd()*116,1+rnd()*4,1)}x.fillStyle='#b9c9c4';x.font='600 24px sans-serif';x.textAlign='center';x.fillText('CAMERA 1 \u00b7 NO PICTURE',256,66);const ft=this.feed=new Ae(c);ft.colorSpace=ie;ft.flipY=false;this.junk.push(ft);
  this.look=new Look7(q);this.look.U.con.value=1;const D=this.D=new Deep72(this.look,{feed:ft,dress:(g,u)=>{u.items=[]},built:r=>this.onRoom?.(r),dropped:()=>{},sound:(k,p)=>this.onSound?.(k,p),locked:(l,w)=>!this.may?.(l,w),gate:l=>this.shutAt?.(l)?GATE7:null});this.scene.add(D.root);D.jobs.push({k:'start',on:true,run:D.start()});
  this.lamps7=shaftLamps();this.fx=new Fx58(this);this.hemi=new ae.HemisphereLight(0xffffff,0x444444,1);this.key=new ae.DirectionalLight(0xffffff,1);this.scene.add(this.hemi,this.key,this.key.target);this.pop=new ae.PointLight(0xffc890,0,6,1.6);this.scene.add(this.pop)}
 air(p,n){return Q(this.U.gr,this.U.am,n.y.mul(.5).add(.5))}
 zedEnv(){return Object.assign(super.zedEnv(),{floor:(x,z,y)=>this.gy(x,z,y),push:(p,r)=>this.push(p,r),lamp:(x,z,q)=>this.lampFor(x,z,q)})}
 // the light at a place: how much, what colour, mostly from where
 lit8(x,y,z,o){const l=Math.max(1,Math.min(SILO.levels,Math.ceil(-y/H7-1e-4)+1)),D=this.D,R=hyp(x,z);let L=this.lamps7,ax=x,ay=y-levelY(l),az=z,c=1,s=0,rm=null;o.fill(0);
  if(R>O7+.3){const t=D.lv(l).doors,w=l===1&&t[0].room?0:((Math.round(Math.atan2(z,x)/(TAU/6))%6)+6)%6;rm=t[w].room;if(!rm){o[1]=1;o[3]=o[4]=o[5]=o[6]=o[7]=o[8]=.05;return o}const a=w*TAU/6;c=Math.cos(a);s=Math.sin(a);L=rm.lamps;ax=x*s-z*c;az=x*c+z*s-O7}
  let dx=0,dy=0,dz=0;for(const q of L){const ex=q.p[0]-ax,ey=q.p[1]-ay,ez=q.p[2]-az,d=ex*ex+ey*ey+ez*ez,C=q.c,m=Math.max(C[0],C[1],C[2]);if(d*.012>m)continue;const e=(1-d*.012/m)/(d+.9);o[6]+=C[0]*e;o[7]+=C[1]*e;o[8]+=C[2]*e;const k=m*e/Math.sqrt(d+.01);dx+=ex*k;dy+=ey*k;dz+=ez*k}
  if(rm){const a=dz*c+dx*s,b=dz*s-dx*c;dx=a;dz=b}const m=hyp(dx,dy,dz)||1;o[0]=dx/m;o[1]=dy/m;o[2]=dz/m;const f=m/((o[6]+o[7]+o[8])*.36+1e-4),lb=((o[6]+.15)*.3+(o[7]+.137)*.5+(o[8]+.113)*.2)*this.pw*this.fl,k=this.pw*this.fl*(.2+.8*lb/(lb+.11)*1.36),g=.05*this.rk;for(let i=0;i<3;i++){o[6+i]=(o[6+i]+[.15,.137,.113][i])*k+(i?0:g*3);o[3+i]=o[6+i]*Math.min(1,.35+.65*f)}return o}
 lampFor(x,z,q){const o=q.l72||=new Float32Array(9);if(!(q.lt72>this.t)){q.lt72=this.t+.18+rnd()*.12;const s=this.s72||=new Float32Array(9);this.lit8(x,q.y+1.2,z,s);const first=!q.l73;q.l73=1;const dy=Math.max(.25,s[1]),e=first?1:.55;const T=[Math.max(-1.2,Math.min(1.2,s[0]/dy*.6)),0,Math.max(-1.2,Math.min(1.2,s[2]/dy*.6)),s[0],dy,s[2],s[3]*.62,s[4]*.62,s[5]*.62];for(let i=0;i<9;i++)o[i]+=(T[i]-o[i])*e}return o}
 // ---- floors, walls, sight ----
 gy(x,z,y=0){const R=hyp(x,z);if(R<R7+.16){let f=-1e9,b=1.75;const l=levelAt(y+.6);for(const i of[l-1,l,l+1]){if(i<1||i>SILO.levels)continue;const a=landingAngle(i),u=x*Math.cos(a)+z*Math.sin(a),v=-x*Math.sin(a)+z*Math.cos(a),Y=levelY(i);if(u>C7-.5&&Math.abs(v)<2&&Math.abs(Y-y)<b){b=Math.abs(Y-y);f=Y}if(i>1&&R<S7+.25){const q=flightY(i,Math.atan2(z,x));if(q!=null&&Math.abs(q-y)<b){b=Math.abs(q-y);f=q}}}return f>-1e8?f:-496.2}return this.D.floor(x,z,y)}
 push(p,r){const y=r>=.25?p[1]-.8:p[1],D=this.D;if(!(Math.abs(p[0]+p[1]+p[2])<1e5))return false;if(r<.25&&hyp(p[0],p[2])<R7+.4&&y>this.gy(p[0],p[2],y)+1.12)return false;if(hyp(p[0],p[2])>O7+.32&&levelAt(y+.6)!==D.level)return false;const o=this.po||={x:0,z:0};D.collide(p[0],p[2],r,y,o);const m=Math.abs(o.x-p[0])+Math.abs(o.z-p[2]);if(m<1e-4)return false;if(r<.25&&m>1)return false;p[0]=o.x;p[2]=o.z;return true}
 hit(o,d,max){const D=this.D;let t=D.ray(o.x,o.y,o.z,d.x,d.y,d.z,max);if(t>=max-1e-5)return{t:max,n:[0,1,0],any:false};let a=Math.max(0,t-.11),b=t+.1;for(let i=0;i<5;i++){const m=(a+b)/2;if(D.solid(o.x+d.x*m,o.y+d.y*m,o.z+d.z*m))b=m;else a=m}t=a;const x=o.x+d.x*b,y=o.y+d.y*b,z=o.z+d.z*b,e=.13,n=[0,0,0];for(let i=0;i<3;i++)for(const s of[-1,1]){const k=[0,0,0];k[i]=s*e;if(!D.solid(x+k[0],y+k[1],z+k[2]))n[i]+=s}const l=hyp(...n);return{t,n:l>.1?n.map(v=>v/l):[-d.x,-d.y,-d.z],any:true}}
 clear(ax,ay,az,bx,by,bz){const dx=bx-ax,dy=by-ay,dz=bz-az,l=hyp(dx,dy,dz)||1e-6;return this.D.ray(ax,ay,az,dx/l,dy/l,dz/l,l)>=l-.02}
 flow(){}way(x,z,o){return this.onWay?.(o)||null}gate(){}
 roomAt(x,z){return hyp(x,z)<S7+.6?null:'silo'}
 // ---- the light of this moment ----
 tune(dt){this.t+=dt;const U=this.U,K=this.look.U,c=this.camera.position,s=this.c72||=new Float32Array(9),e=Math.min(1,dt*4);U.t.value=this.t;U.seed.value=rnd()*50;this.lit8(c.x,c.y,c.z,s);const k=this.k72||=s.slice();for(let i=0;i<9;i++)k[i]+=(s[i]-k[i])*e;
  U.am.value.set(k[6],k[7],k[8]).multiplyScalar(.30);U.gr.value.set(k[6],k[7],k[8]).multiplyScalar(.13);const p=this.pw*this.fl;U.hc.value.set(.024*p+.004+.012*this.rk,.022*p+.004,.018*p+.005);U.hz.value=.013;
  K.pw.value=p;K.al.value.set(this.rk*.55,this.rk*.05,this.rk*.03);K.hc.value.copy(U.hc.value);K.hz.value=.013;K.gain.value=1.05;K.mp.value.copy(U.mp.value);U.mc.value.multiplyScalar(Math.exp(-dt*26));K.mc.value.copy(U.mc.value);K.fp.value.copy(U.fp.value);K.fd.value.copy(U.fd.value);K.fc.value.copy(U.fc.value);
  const N=this.D.nearLamps||[];for(let i=0;i<3;i++){const l=N[i];if(l){U.lp[i].value.set(l[0],l[1],l[2]);U.lc[i].value.set(...l[3]).multiplyScalar(.5*p)}else U.lc[i].value.set(0,0,0)}
  this.pop.intensity=U.mc.value.x*2.4;this.pop.position.copy(U.mp.value);const f=U.fc.value;this.key.position.set(c.x+k[0]*4,c.y+Math.max(.3,k[1])*4,c.z+k[2]*4);this.key.target.position.copy(c);this.key.color.setRGB(k[3],k[4],k[5]);this.key.intensity=2.7;this.hemi.color.setRGB(k[6]*.5+.02,k[7]*.5+.02,k[8]*.5+.02);this.hemi.groundColor.setRGB(k[6]*.2+f.x*.035,k[7]*.2+f.y*.035,k[8]*.2+f.z*.035);this.hemi.intensity=2.6}
 dispose(){this.D?.dispose();this.look?.dispose?.();super.dispose()}
}
// ------------------------------------------------------------------------------------------------------------- the climb
class Climb72 extends Works58{
 title8(){return['The Silo','Fifty levels down. The lift is dead. The stairs are not.']}
 stage8(m){this.fail8='The silo could not be opened \u00b7 back in town';this.from50=m!=='silo:go';this.tall8=true;this.sht={hive:{k:0,to:0,d:{p:[0,-900,0]}}};const mk=(n,h='')=>{const e=document.createElement('div');e.className=n;e.innerHTML=h;this.ui.append(e);return e};this.e72={lv:mk('lv72','<b></b><small></small>'),gt:mk('gt72','<span></span><i></i>')};const st=document.createElement('style');st.textContent=css72;this.ui.append(st);
  const S=new Hole72(this.g.renderer,this.g.quality);S.onRoom=r=>this.fillRoom(r);S.may=(l,w)=>this.may(l,w);S.shutAt=l=>this.shutAt(l);S.onSound=(k,p)=>this.s72.play(k,[p.x,p.y,p.z]);S.onWay=o=>this.q8?(this.steer8(this.q8,o),o):null;this.s72=new Snd72(this.g);return S}
 may(l,w){return w===0||l===46&&w===1||l===40&&w===3||l===10&&w===3}
 shutAt(l){const i=RUN72.findIndex(r=>r.l===l);return i>0&&i<RUN72.length-1&&!this.open72?.has(l)}
 async boot(){const S=this.S,g=this.g,go=v=>this.bar(v),wait=()=>new Promise(r=>setTimeout(r,0));this.kinds=['stray','suit','patient','guard','bloater','flayed','boss'];let n=0;this.open72=new Set;this.full=new Set;this.wantR=new Map;this.nav=new Map;this.sp72=[];
  await Promise.all([S.loading,zload58(this.kinds),this.snd.loading].map(q=>Promise.resolve(q).then(()=>go(++n/3*.25))));if(this.closed)return;const D=S.D;g.camera=S.camera;S.camera.fov=this.fov0=innerWidth/innerHeight>1.9?60:64;S.size();
  const Z=this.Z=new Zed58(S.scene,Object.assign(S.zedEnv(),{kinds:this.kinds}));await Z.loading;Z.env.thud=p=>this.snd.play('flesh',p.x,p.y,p.z,.18);
  D.level=50;while(!D.ready&&!this.closed){D.work(40);go(.25+.3*D.progress);await wait()}D.setLevel(50,true);await this.gateMesh();while(D.jobs.length&&!this.closed){D.work(40);await wait()}if(this.closed)return;go(.6);
  this.guns0();this.pickGun('pistol');await Promise.all(['pistol','grenade','sawnoff'].map(k=>this.c.model(k)));go(.7);await this.props();await arms60(this.c);if(this.closed)return;await this.warm();await built60(k=>go(.78+.2*k));if(this.closed)return;
  D.p={x:O7+3,y:-490,z:0};D.locate(D.p);D.ask(50,0);D.next=0;while(D.jobs.length&&!this.closed){D.work(40);await wait()}if(this.closed)return;go(1);
  this.begin();this.ready=true;setTimeout(()=>{this.el.ld.style.opacity=0;setTimeout(()=>this.el.ld.remove(),950)},150)}
 async warm(){const S=this.S,Z=this.Z,c=S.camera,Y=levelY(50),a=landingAngle(50);S.pw=1;c.position.set(Math.cos(a)*(R7+3),Y+1.7,Math.sin(a)*(R7+3));c.up.set(0,1,0);c.lookAt(0,Y+1.4,0);c.updateMatrixWorld(true);S.D.update(.016,{x:c.position.x,y:Y,z:c.position.z},5);S.tune(.016);const w=()=>new Promise(r=>setTimeout(r,0)),L=Z.kinds.map((k,i)=>Z.spawn(k,Math.cos(a)*(R7-3-i*.4)-Math.sin(a)*(i%3-1),Y,Math.sin(a)*(R7-3-i*.4)+Math.cos(a)*(i%3-1),0));
  for(let i=0;i<3;i++){Z.step(.016,c);S.fx.puff(0,c.position.x-2,Y+1,c.position.z,0,0,0,.1,.2,1,1,1,.1,.2);S.fx.update(.016);S.draw();await w()}this.leg(true);Z.clear();this.legZ=null;for(const k of['sawnoff','pistol']){this.c.select(k);this.sh.time+=.02;try{this.c.poseFirstPerson(0,.016)}catch{}S.draw();await w()}await this.knLoad('knife');for(const k of[0,1]){const s=this.c.s[0];this.c.select('knife');this.sh.time+=.02;try{this.c.poseFirstPerson(0,.016);if(k){this.c.fpArms.cut59(s,1);s.red59=0;s.redT59=-99}}catch{}S.draw();await w()}this.c.select('pistol');S.pw=.06}
 async props(){await super.props();const S=this.S,cv=document.createElement('canvas');cv.width=256;cv.height=128;const x=cv.getContext('2d');x.fillStyle='#5d7a52';x.fillRect(0,0,256,128);x.fillStyle='#dfe4cf';x.fillRect(12,12,232,104);x.fillStyle='#46613d';x.font='700 58px serif';x.textAlign='center';x.fillText('\u00a320',128,84);const t=new Ae(cv);t.colorSpace=ie;S.junk.push(t);this.kit.cash=[new St(.17,.07,.085),S.prop(t,null,{rough:.8})];const P=(c,o={})=>S.prop(null,null,{color:c,...o});this.m72={olive:P([.085,.10,.055],{rough:.6}),brass:P([.55,.38,.12],{rough:.3,metal:true}),red:P([.42,.03,.02],{rough:.4}),lamp:P([.1,.01,.01],{glow:H(3.4,.35,.10)}),green:P([.02,.1,.02],{glow:H(.25,2.6,.5)}),steel:P([.30,.30,.29],{rough:.35,metal:true})}}
 // ---- the gates across the stairs ----
 async gateMesh(){const S=this.S,D=S.D,wait=()=>new Promise(r=>setTimeout(r,0)),run=async f=>{const it=f();let r;while(!(r=it.next()).done)await wait();return r.value},c=Math.cos(GATE7),s=Math.sin(GATE7),y0=flightY(2,landingAngle(2)+GATE7)-levelY(2),mk=()=>new Lit7(shaftLamps(),{amb:AMB7,occ:new Shaft7(PYLON_ANGLES),floor:0}),opt={noLamps:true,step:1.6},r0=C7+.06,r1=railRadius+.1,ry=Math.PI/2-GATE7;
  const at7=(k,m,r,y,w,h,d)=>k.box(m,c*r,y,s*r,w,h,d,Math.PI/2+ry);
  const g=await run(()=>D.bake(k=>{for(let r=r0+.12;r<r1;r+=.19)k.cylinder('darkMetal',c*r,y0+1.42,s*r,.021,2.9);for(const y of[.12,1.02,1.92,2.78])k.beam('metal',[c*r0,y0+y,s*r0],[c*r1,y0+y,s*r1],.036);k.beam('metal',[c*r0,y0+.12,s*r0],[c*r1,y0+2.78,s*r1],.022);for(let r=r0+.3;r<r1;r+=.62)k.cylinder('yellow',c*r,y0+1.02,s*r,.05,.16)},mk,opt));
  const p=await run(()=>D.bake(k=>{for(const r of[r0+.02,r1]){k.cylinder('darkMetal',c*r,y0+1.75,s*r,.085,3.5)}k.beam('darkMetal',[c*r0,y0+3.45,s*r0],[c*r1,y0+3.45,s*r1],.10);k.cylinder('metal',c*(r0+2),y0+3.6,s*(r0+2),.2,.5,Math.PI/2);
   k.box('olive',9.4,.62,1.38,.58,1.24,.36);k.box('darkMetal',9.4,1.28,1.38,.64,.07,.42);k.box('black',9.4,.98,1.19,.44,.34,.02);k.cylinder('brass',9.28,.98,1.17,.05,.03,Math.PI/2);k.cylinder('red',9.52,.98,1.17,.045,.04,Math.PI/2);k.box('metal',9.4,.35,1.19,.46,.5,.015);for(const y of[.62,.12])k.beam('darkMetal',[9.1,y,1.5],[c*r1,y0+.1,s*r1],.022)},mk,opt));
  this.gm=[];for(const r of RUN72.slice(1,-1)){const a=new at(g.solid.geo(),S.look.solid),b=new at(p.solid.geo(),S.look.solid);for(const m of[a,b]){m.matrixAutoUpdate=false;m.matrix.makeRotationY(-landingAngle(r.l)).setPosition(0,levelY(r.l),0);m.visible=false;S.scene.add(m)}this.gm.push({l:r.l,a,b,k:0,y0})}}
 gateStep(dt){const L=this.S.D.level;for(const g of this.gm){const on=this.open72.has(g.l),to=on?1:(this.hold72&&this.hold72.l===g.l?this.hold72.k*.9:0);if(g.k!==to){const was=g.k;g.k=on?Math.min(1,g.k+dt/1.5):to;g.a.matrix.makeRotationY(-landingAngle(g.l)).setPosition(0,levelY(g.l)+g.k*3.05,0);g.a.matrixWorldNeedsUpdate=true;if(on&&g.k===1&&was<1)this.snd.play('clunk',...this.at(g.l,5,2),1.2)}g.a.visible=g.b.visible=Math.abs(L-g.l)<4}}
 // from the numbers of a landing (along it, across it) to the silo
 at(l,u,v=0,h=0){const a=landingAngle(l),c=Math.cos(a),s=Math.sin(a);return[u*c-v*s,levelY(l)+h,u*s+v*c]}
 // ---- where everything is, and the way to it ----
 zone(e,o){const y=e.y,l=levelAt(y+.6),R=hyp(e.x,e.z),A=Math.atan2(e.z,e.x),D=this.S.D;o.l=l;o.R=R;o.A=A;o.r=null;if(R>O7-.05){const t=D.lv(l).doors,w=l===1?0:((Math.round(A/(TAU/6))%6)+6)%6,a=w*TAU/6,c=Math.cos(a),s=Math.sin(a);o.k='room';o.w=w;o.r=t[w].room;o.lx=e.x*s-e.z*c;o.lz=e.x*c+e.z*s-O7;return o}if(R>R7+.02){o.k='deck';return o}const a=landingAngle(l);o.u=e.x*Math.cos(a)+e.z*Math.sin(a);o.v=-e.x*Math.sin(a)+e.z*Math.cos(a);o.k=Math.abs(y-levelY(l))<.4&&o.u>0&&Math.abs(o.v)<1.95?'bridge':'stair';return o}
 grid(r){let n=this.nav.get(r);if(n)return n;const C=.5,top=r.top,x0=top?-18:-10,z0=0,NX=top?96:40,NZ=top?140:48,b=new Uint8Array(NX*NZ);for(let k=0;k<NZ;k++)for(let i=0;i<NX;i++){const x=x0+(i+.5)*C,z=z0+(k+.5)*C;let hit=top?!(r.u.floors.some(f=>Math.abs(x-f.x)<f.w/2-.2&&Math.abs(z-f.z)<f.d/2-.05&&Math.abs(f.y)<.2)||x>23.5&&x<28.5&&z>53.5):Math.abs(x)>9.6;if(!hit)for(const S of[r.u.solids,r.u.more])if(S)for(const s of S){if(s.off||s.y0>1.4||s.y1<.42)continue;const dx=x-s.x,dz=z-s.z,q=s.ry||0,c=Math.cos(q),e=Math.sin(q),u=q?dx*c-dz*e:dx,v=q?dx*e+dz*c:dz;if(Math.abs(u)<s.w/2+.3&&Math.abs(v)<s.d/2+.3){hit=true;break}}b[k*NX+i]=hit?1:0}
  n={C,x0,z0,NX,NZ,b,que:new Int32Array(NX*NZ),out:new Uint16Array(NX*NZ),to:new Uint16Array(NX*NZ),t:-9};this.nav.set(r,n);this.flood(n,n.out,0,.8);if(this.nav.size>14)this.nav.delete(this.nav.keys().next().value);return n}
 cell(n,x,z){const i=Math.floor((x-n.x0)/n.C),k=Math.floor((z-n.z0)/n.C);return i<0||k<0||i>=n.NX||k>=n.NZ?-1:k*n.NX+i}
 flood(n,d,x,z){d.fill(65535);let c=this.cell(n,x,z);if(c<0||n.b[c]){let b=1e9,bi=-1;const i0=Math.floor((x-n.x0)/n.C),k0=Math.floor((z-n.z0)/n.C);for(let k=-4;k<=4;k++)for(let i=-4;i<=4;i++){const a=i0+i,e=k0+k;if(a<0||e<0||a>=n.NX||e>=n.NZ||n.b[e*n.NX+a])continue;const q=i*i+k*k;if(q<b){b=q;bi=e*n.NX+a}}if(bi<0)return;c=bi}const q=n.que;let h=0,t=0;q[t++]=c;d[c]=0;while(h<t){const e=q[h++],v=d[e]+1,i=e%n.NX;for(const[o,g]of[[-1,i>0],[1,i<n.NX-1],[-n.NX,e>=n.NX],[n.NX,e<n.b.length-n.NX]]){const f=e+o;if(g&&!n.b[f]&&d[f]>v){d[f]=v;q[t++]=f}}}}
 down(n,d,x,z,o){const c=this.cell(n,x,z);if(c<0)return false;const i=c%n.NX;let b=d[c],bi=-1;if(b===65535)b=60000;for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++){const e=c+k*n.NX+j;if(!k&&!j||i+j<0||i+j>=n.NX||e<0||e>=n.b.length||n.b[e]||k&&j&&(n.b[c+j]||n.b[c+k*n.NX])&&!n.b[c])continue;const v=d[e]+(k&&j?.4:0);if(v<b){b=v;bi=e}}if(bi<0)return false;o[0]=n.x0+(bi%n.NX+.5)*n.C-x;o[1]=n.z0+(Math.floor(bi/n.NX)+.5)*n.C-z;return true}
 steer8(q,o){const p=this.p,Z=this.zone(q,q.z72||={}),P=this.zp,D=this.S.D,set=(x,z)=>{o[0]=x-q.x;o[1]=z-q.z;return true},ring=(a,R)=>{const d=rel7(a-Z.A),s=Math.sign(d)||1,k=(R-Z.R)*.5;o[0]=-Math.sin(Z.A)*s+Math.cos(Z.A)*k;o[1]=Math.cos(Z.A)*s+Math.sin(Z.A)*k;return true},lane=20.4+(q.seed%1)*2.6,L=Z.l;
  if(q.free&&(Z.k===P.k&&(Z.k!=='room'||Z.r===P.r)&&Math.abs(q.y-p.y)<1.2))return set(p.x,p.z);
  if(Z.k==='room'){if(!Z.r)return set(p.x,p.z);const n=this.grid(Z.r),e=this.e8||=[0,0];let ok;if(P.k==='room'&&P.r===Z.r){if(n.t+.3<this.clock){n.t=this.clock;this.flood(n,n.to,P.lx,P.lz)}ok=this.down(n,n.to,Z.lx,Z.lz,e);if(!ok)return set(p.x,p.z)}else{if(Z.lz<1.4){const g=D.out(Z.w,Math.max(-1,Math.min(1,Z.lx)),-1.8);return set(g.x,g.z)}ok=this.down(n,n.out,Z.lx,Z.lz,e);if(!ok){const g=D.out(Z.w,0,.8);return set(g.x,g.z)}}const a=Z.w*TAU/6,c=Math.cos(a),s=Math.sin(a);o[0]=e[1]*c+e[0]*s;o[1]=e[1]*s-e[0]*c;return true}
  const same=L===P.l&&Math.abs(p.y-levelY(L))<1.3;
  if(Z.k==='deck'){if(same&&P.k==='room'){const a=P.w*TAU/6;if(Math.abs(rel7(Z.A-a))*Z.R>1.2)return ring(a,Math.min(23,lane+1));const g=D.out(P.w,0,1.6);return set(g.x,g.z)}if(same&&P.k==='deck'){const d=rel7(P.A-Z.A);return Math.abs(d)*Z.R<3?set(p.x,p.z):ring(P.A,Math.abs(d)<.5?P.R:lane)}const a=landingAngle(L);if(Math.abs(rel7(a-Z.A))*Z.R>1)return ring(a,lane);const g=this.at(L,R7-2.5,0);return set(g[0],g[2])}
  if(Z.k==='bridge'){if(same&&(P.k==='deck'||P.k==='room')){const g=this.at(L,R7+1.8,Math.max(-1.2,Math.min(1.2,Z.v)));return set(g[0],g[2])}if(same&&P.k==='bridge')return set(p.x,p.z);if(Z.u>S7-.9){const g=this.at(L,5,Z.v*.6);return set(g[0],g[2])}}
  // round the spine: every place on the stairs has one number, rising all the way to the top
  const wind=(y,A)=>{const e=y/H7*STAIR_SWEEP;return e+rel7(A-e)},on=P.k==='stair'||P.k==='bridge'&&P.u<S7,dS=(on?wind(p.y,P.A):-(P.l-1)*STAIR_SWEEP)-wind(q.y,Z.A);if(on?Math.abs(dS)<.55:Math.abs(dS)<.3){if(on)return set(p.x,p.z);const g=this.at(P.l,9,Math.max(-1,Math.min(1,Z.R*Math.sin(-dS))));return set(g[0],g[2])}
  const tR=5.1+((q.seed*7)%1-.5)*1.7,a=Z.A+Math.max(-.42,Math.min(.42,dS));return set(Math.cos(a)*tR,Math.sin(a)*tR)}
 // ---- where they come from ----
 kind72(){const l=this.S.D.level,r=rnd(),pr=(50-l)/49;if(l<41&&r<.06+pr*.10)return'guard';if(l<37&&r<.13+pr*.17)return'bloater';if(l<44&&r<.24+pr*.26)return'flayed';if(l<48&&r<.42+pr*.28)return'patient';return rnd()<.45?'suit':'stray'}
 hud(dt,o){super.hud(dt,o);const g=this.goal,n=g?Math.round((g[1]-1.4-this.p.y)/H7):0,w=this.el.way;if(Math.abs(n)>0&&w.style.opacity>0){const t=(n>0?n+(n>1?' levels':' level')+' up':-n+(n<-1?' levels':' level')+' down');if(w._t72!==t||w.textContent!==t){w.textContent=t;w._t72=t;w._d=null}}else if(w._t72){w._t72=null;w._d=null}}
 get deep(){return(50-this.S.D.level)/49}
 // a sleeper nobody can see gives up his place
 spare(){let b=null;for(const q of this.live)if((q.st==='wait')&&!q.sees&&(q.pd??99)>9&&!q.seen&&(!b||q.pd>b.pd))b=q;if(!b)for(const q of this.live)if(q.st==='wait'&&!q.sees&&(q.pd??99)>20&&(!b||q.pd>b.pd))b=q;if(!b)return false;this.live.splice(this.live.indexOf(b),1);this.Z.remove(b);return true}
 // one of them, on the stairs above or below, over the rail, or down the well
 send(kind=this.kind72(),o={}){const p=this.p,P=this.zp,L=P.l,shut=this.next&&this.shutAt(this.next.l)?levelY(this.next.l):1e9,c=[];if(this.live.length>=S58max(this.S)&&!this.spare()&&this.live.length>=S58max(this.S)+2)return null;const st=y=>{const s=stairAt(y),R=5.1;return[Math.cos(s.a)*R,y,Math.sin(s.a)*R,s.a]};
  if(P.k==='room'&&P.r?.top||P.k==='room'&&rnd()<.4){const q=this.inRoom(kind);if(q)return q}
  const hi=p.y+8+rnd()*3,lo=p.y-8-rnd()*3,can=p.y>shut+2||hi<shut+.5;if(hi<levelY(1)-.5&&can)c.push([3,()=>{const a=st(hi);return this.foe(kind,a[0],a[2],Math.atan2(Math.sin(a[3]),-Math.cos(a[3])),{y:a[1]})}]);if(lo>levelY(50)+.5)c.push([this.next&&!can?4:1.6,()=>{const a=st(lo);return this.foe(kind,a[0],a[2],Math.atan2(-Math.sin(a[3]),Math.cos(a[3])),{y:a[1]})}]);
  if(P.k!=='stair'&&kind!=='boss'&&kind!=='guard'){const A=landingAngle(L),b=P.A;c.push([3,()=>{let a=0;for(let i=0;i<9;i++){a=b+(rnd()<.5?-1:1)*(.35+rnd()*1.4);if(Math.abs(rel7(a-A))>.2)break}return this.climb(kind,L,a)}]);if(L<50)c.push([1.6,()=>{const u=P.k==='bridge'?(P.u>12?8.6+rnd()*2:13+rnd()*3):9+rnd()*7;return this.drop(kind,L,u,(rnd()-.5)*2)}])}
  if(P.k==='deck'&&kind!=='boss')c.push([1.4,()=>{const a=P.A+(rnd()<.5?-1:1)*(.5+rnd()*.9),R=20.5+rnd()*2.4;return this.rise8(kind,Math.cos(a)*R,levelY(L),Math.sin(a)*R)}]);
  let s=0;for(const q of c)s+=q[0];let r=rnd()*s;for(const q of c)if((r-=q[0])<=0)return q[1]();return null}
 from(kind){return this.send(kind)}open(){}
 inRoom(kind){const P=this.zp,r=P.r;if(!r)return null;const n=this.grid(r),f=[Math.sin(this.p.yaw),Math.cos(this.p.yaw)];for(let i=0;i<40;i++){const c=Math.floor(rnd()*n.b.length);if(n.b[c]||n.out[c]===65535)continue;const lx=n.x0+(c%n.NX+.5)*n.C,lz=n.z0+(Math.floor(c/n.NX)+.5)*n.C,d=hyp(lx-P.lx,lz-P.lz);if(d<6||d>17||r.top&&lz>43)continue;const g=this.S.D.out(P.w,lx,lz),dx=g.x-this.p.x,dz=g.z-this.p.z,see=-(dx*f[0]+dz*f[1])/d;if(see>.3&&i<26)continue;return this.rise8(kind,g.x,levelY(P.l),g.z)}return null}
 rise8(kind,x,y,z){if(WE58[kind].low||kind==='boss'){return this.foe(kind,x,z,rnd()*6,{y})}const q=this.foe(kind,x,z,rnd()*6.28,{st:'rise',base:'up3',y});if(q){this.Z.set(q,'up3',1.1,.01);q.bt=0;q.tl=2.7;this.snd.play('groan',x,y+.4,z,.8)}return q}
 lie8(kind,x,y,z){const q=this.foe(kind,x,z,rnd()*6.28,{st:'wait',base:'up3',y});if(q){this.Z.set(q,'up3',0,.01);q.bt=0;q.rate=0;q.lie=1;q.reach=[0,0]}return q}
 climb(kind,l,a){const Y=levelY(l),R=R7-.42,q=this.foe(kind,Math.cos(a)*(R7+1),Math.sin(a)*(R7+1),Math.atan2(Math.cos(a),Math.sin(a)),{st:'climb',base:'idle',y:Y});if(!q)return null;q.ct=0;q.ca=a;q.cY=Y;q.x=Math.cos(a)*R;q.z=Math.sin(a)*R;q.y=Y-2.2;q.r0=q.reach;q.reach=[1,1];this.Z.set(q,'idle',1.6,.01);this.snd.play('creak',q.x,Y,q.z,.5);return q}
 drop(kind,l,u,v){const g=this.at(l,u,v),q=this.foe(kind,g[0],g[2],rnd()*6.28,{st:'fall',y:g[1]});if(!q)return null;q.y=g[1]+17+rnd()*6;q.vy=-2;q.fY=g[1];this.Z.set(q,'blown',.6,.01);this.voice(q,'alert',1.1);return q}
 own8(q,dt,d,dx,dz){this.q8=q;const Z=this.Z;
  if(q.st==='fall'){q.vy-=9.8*dt;q.y+=q.vy*dt;q.yaw+=dt*1.2;if(q.y<=q.fY){q.y=q.fY;const p=this.p;this.snd.play('flesh',q.x,q.y,q.z,1.1);this.snd.play('stomp',q.x,q.y,q.z,.8,1.3);this.S.fx.stain(1,[q.x,q.y,q.z],[0,1,0],.7+rnd()*.4,rnd()*6,.95);for(let i=0;i<7;i++){const a=rnd()*6.28;this.S.fx.puff(0,q.x,q.y+.1,q.z,Math.cos(a)*2,.5,Math.sin(a)*2,.15,.7,.4,.37,.33,.4,.8,{dr:3})}this.shake=Math.max(this.shake,.5*Math.max(0,1-d/9));q.st='seek';this.floor(q,0,0,0);q.tl=.9+rnd()*.6;if(rnd()<.25&&!q.foe.low)this.sever(q,pick7(['shinL','shinR','foreL']),[0,1,0],{x:q.x,y:q.y+.3,z:q.z})}return true}
  if(q.st==='climb'){q.ct+=dt;const u=q.ct/1.7,c=Math.cos(q.ca),s=Math.sin(q.ca);if(u<1){const e=u*u*(3-2*u);q.y=q.cY-2.2+e*2.35+Math.sin(u*9)*.04}else{const w=Math.min(1,(q.ct-1.7)/.55),R=R7-.42+w*1.5;q.x=c*R;q.z=s*R;q.y=q.cY+.15*(1-w)+Math.sin(w*Math.PI)*1.15;if(w>=1){q.y=q.cY;q.st='seek';q.reach=q.r0;Z.set(q,q.gait[0],q.gait[1],.2)}else if(!q.cv){q.cv=1;Z.play(q,'pounce',{mask:1,rate:1.5,in:.08,out:.2});this.voice(q,'alert',.9)}}return true}
  if(q.st==='wait'&&!q.lie&&q.sees&&d<13.5&&this.p.crouch<.5){super.wake(q);return false}
  if(q.st==='wait'&&q.lie){if(d<6.4&&q.sees||d<2.2||q.hp<q.max){q.lie=0;q.wait=false;q.st='rise';q.rate=1.15;q.tl=2.6;q.reach=[rnd(),rnd()];this.voice(q,'groan',1)}return true}return false}
 wake(q){if(q.lie){q.hp=Math.min(q.hp,q.max-.01);return}super.wake(q)}
 brain(dt){this.zp=this.zone(this.p,this.zp||{});this.t3||=[0,0,0];super.brain(dt);
  if((this.awT=(this.awT||0)-dt)<0){this.awT=1;const y=this.p.y;for(let i=this.live.length;i--;){const q=this.live[i];if(q.kind!=='boss'&&Math.abs(q.y-y)>26){this.live.splice(i,1);this.Z.remove(q)}}for(let i=this.dead.length;i--;){const q=this.dead[i];if(Math.abs(q.y-y)>34||q.y<-494){this.dead.splice(i,1);this.Z.remove(q)}}for(let i=this.pick.length;i--;){const e=this.pick[i];if(e.y<y-45){e.o.removeFromParent();this.pick.splice(i,1)}}}}
 push8(dt){const W=this.wave;if(!W)return;W.t-=dt;if(W.t<0&&W.left.length&&this.awake<Math.min(W.max,S58max(this.S))){const k=W.left.shift();if(this.send(k))W.t=W.gap*(.7+rnd()*.6);else{W.left.unshift(k);W.t=.4}if(W.loop&&!W.left.length)W.left.push(...W.src)}if(!W.loop&&!W.left.length&&!this.awake){this.wave=null;W.done?.()}}
 rush(n,max,gap,o={}){const L=[];for(let i=0;i<n;i++)L.push(this.kind72());this.wave=null;this.waves({n:L,max,gap,at:o.at??1,...o})}
 // ---- what stands and lies about: worked out once for each level, a little ahead of you ----
 fill(l){if(l<1||this.full.has(l))return;this.full.add(l);const pr=(50-l)/49,Y=levelY(l),gate=RUN72.some(r=>r.l===l),g=(u,v)=>this.at(l,u,v),dk=(a,R)=>[Math.cos(a)*R,Y,Math.sin(a)*R],A=landingAngle(l);
  if(GUN72[l]){const a=g(12.5,-1.15);this.put(GUN72[l],a[0],Y,a[2],{a:rnd()*6})}
  if(l<49&&l%2===0){const a=g(11,1.2),k=l%4?'shells':'rounds';this.put(k,a[0],Y,a[2],{n:k==='shells'?8:30,a:rnd()*6})}if(l%5===3||gate){const a=g(14.2,1.25);this.put('med',a[0],Y,a[2])}if(l%7===2){const a=g(14.8,-1.2);this.put('nade',a[0],Y,a[2],{n:2})}
  for(let i=0;i<2+pr*3;i++){const a=rnd()<.5?g(8+rnd()*9,(rnd()-.5)*2.6):dk(A+(rnd()-.5)*1.4,19+rnd()*5);this.S.fx.stain(rnd()<.7?1:3,[a[0],Y,a[2]],[0,1,0],.35+rnd()*.6,rnd()*6,.9)}
  if(l>=50)return;const n=Math.min(S58max(this.S)-this.live.length,Math.round(1+pr*3.4+rnd()*1.4-(gate?1:0)));for(let i=0;i<n;i++){const k=this.kind72(),r=rnd();if(r<.34&&!WE58[k].low){const a=rnd()<.6?g(9+rnd()*7,(rnd()-.5)*2):dk(A+(rnd()<.5?-1:1)*(.15+rnd()*.5),20+rnd()*3);this.lie8(k,a[0],Y,a[2])}else if(r<.62){const a=dk(A+(rnd()<.5?-1:1)*(.12+rnd()*.9),20+rnd()*3);this.foe(k,a[0],a[2],rnd()*6,{y:Y,st:'wait',base:WE58[k].low?'crawl':'sway'})}else if(l>1){const y=Y+2+rnd()*6,s=stairAt(y);this.foe(k,Math.cos(s.a)*5.2,Math.sin(s.a)*5.2,Math.atan2(Math.sin(s.a),-Math.cos(s.a)),{y,st:'wait',base:WE58[k].low?'crawl':'sway'})}}}
 spots(r,n,lo=.2,hi=1){const g=this.grid(r),L=[];let m=0;for(const v of g.out)if(v<65535&&v>m)m=v;for(let i=0;i<900&&L.length<n;i++){const c=Math.floor(rnd()*g.b.length);if(g.b[c]||g.out[c]===65535||g.out[c]<m*lo||g.out[c]>m*hi)continue;const x=g.x0+(c%g.NX+.5)*g.C,z=g.z0+(Math.floor(c/g.NX)+.5)*g.C;if(L.some(q=>hyp(q[0]-x,q[1]-z)<1.6))continue;L.push([x,z])}return L}
 fillRoom(r){this.nav.delete(r);const key=r.l+':'+r.w,w=this.wantR.get(key);if(!this.full.has('r'+key)&&!r.top){this.full.add('r'+key);const T=r.type,Y=levelY(r.l),L={armoury:['rounds','rounds','shells','shells','nade','med'],medical:['med','med','med'],supply:['rounds','shells','med','nade'],workshop:['shells','rounds','nade'],sheriff:['shells','rounds','med'],vault:['cash','cash','cash','cash','cash','cash'],bar:['med','cash','shells'],bazaar:['cash','cash','med','rounds'],cafeteria:['med','rounds'],residential:['cash',rnd()<.5?'med':'shells']}[T]||[rnd()<.4?'med':'cash',rnd()<.5?'rounds':'shells'],S=this.spots(r,L.length+3,.25);L.forEach((k,i)=>{const s=S[i];if(!s)return;const g=this.S.D.out(r.w,s[0],s[1]);this.put(k,g.x,Y,g.z,{n:k==='shells'?8:k==='rounds'?35:k==='nade'?2:0,a:rnd()*6})});
   const n=Math.min(Math.max(0,S58max(this.S)-this.live.length),r.l>=49?1:Math.round(1+this.deep*2.4+rnd()));for(let i=0;i<n;i++){const s=S[L.length+i]||this.spots(r,1,.4)[0];if(!s)break;const g=this.S.D.out(r.w,s[0],s[1]),k=this.kind72();rnd()<.4&&!WE58[k].low?this.lie8(k,g.x,Y,g.z):this.foe(k,g.x,g.z,rnd()*6,{y:Y,st:'wait',base:WE58[k].low?'crawl':'sway'})}}
  if(w){this.wantR.delete(key);w(r)}}
 room(l,w,fn){const r=this.S.D.lv(l).doors[w].room;if(r)fn(r);else{this.wantR.set(l+':'+w,fn);this.S.D.ask(l,w)}}
 // ---- a thing to use: a stand with a lamp on it ----
 stand(x,y,z,ry,kind){const S=this.S,g=new Gt,M=this.m72,add=(q,m,a,b,c)=>{const o=new at(q,m);o.position.set(a,b,c);g.add(o);return o};add(new St(.46,.92,.34),M.olive,0,.46,0);add(new St(.52,.05,.40),M.steel,0,.945,0);const lamp=add(new Be(.035,10,8),M.lamp,.17,1.01,.1);let t;if(kind==='wheel'){t=add(new Ds(.17,.024,8,22),M.red,0,1.12,0);t.rotation.x=Math.PI/2-.5;const b=add(new Xt(.02,.02,.2,8),M.steel,0,1.03,0);b.rotation.x=-.5}else if(kind==='switch'){t=add(new St(.05,.26,.04),M.red,0,1.08,0);t.rotation.x=.7}else if(kind==='fuse'){t=add(new Xt(.035,.035,.2,12),M.steel,0,1.01,0);t.rotation.z=Math.PI/2;for(const s of[-1,1]){const c=new at(new Xt(.04,.04,.045,12),M.brass);c.position.y=s*.09;t.add(c)}}else{t=add(new Ds(.045,.011,6,16),M.brass,0,.985,0);t.rotation.x=Math.PI/2;const c=new at(new St(.016,.14,.014),M.brass);c.position.y=-.11;t.add(c)}g.position.set(x,y,z);g.rotation.y=ry;S.scene.add(g);const e={g,t,lamp,kind};(this.st72||=[]).push(e);return e}
 used(x,y,z,label,fn,hold=.9,r=1.8){const u={x,y,z,r,hold,label,fn};this.sp72.push(u);return u}
 lose(u){const i=this.sp72.indexOf(u);if(i>=0)this.sp72.splice(i,1)}
 // ---- the way up, step by step ----
 begin(){const b=silo72best();let i=0;if(!this.from50&&b.ck>0&&b.ck<RUN72.length-1){i=b.ck;this.ck={have:(b.have||['pistol']).filter(k=>fc[k]),res:{...b.res},meds:b.meds||0,nades:b.nades||0}}else this.ck={have:['pistol'],res:{},meds:1,nades:0};this.go(i,true)}
 mostOf(k){return Math.min(260,(fc[k].mag||8)*7)}
 go(i,fresh){this.at8=i;const p=this.p,D=this.S.D,S=this.S,l=RUN72[i].l;this.next=RUN72[i+1];this.task=null;this.hold72=null;this.e72.gt.classList.remove('on');
  if(fresh){this.clearAll();this.sp72.length=0;for(const e of this.st72||[])e.g.removeFromParent();this.st72=[];this.full.clear();this.wantR.clear();this.boss=null;this.bdone=false;this.bossEnd=false;this.last=0;this.open72=new Set(RUN72.slice(1,i+1).map(r=>r.l));for(const g of this.gm){g.k=this.open72.has(g.l)?.999:.001}for(const r of[...D.rooms])if(!(r.l===l&&r.w===0)&&!r.top)D.drop(r);
   const C=this.ck;this.have=[...C.have];this.res={shotgun:0,ak:0,...C.res};for(const k of this.have)if(k!=='pistol')this.res[k]=Math.max(this.res[k]||0,(fc[k].mag||8)*2);Object.assign(p,{hp:100,vx:0,vz:0,bx:0,bz:0,low:false,pitch:0,meds:Math.max(1,C.meds),nades:C.nades,crouch:0,st:1});this.gone=0;this.win=0;S.U.fade.value=1;S.U.white.value=0;S.U.low.value=0;S.scene.background=new Lt(0);this.fadeTo=0;this.pickGun(this.have[this.have.length-1]);
   if(i===0){const g=D.out(0,-2.6,20.6);Object.assign(p,{x:g.x,z:g.z,y:levelY(50),yaw:Math.atan2(Math.cos(0),Math.sin(0))})}else{const g=this.at(l,8.2,-.3),a=landingAngle(l);Object.assign(p,{x:g[0],z:g[2],y:g[1],yaw:Math.atan2(-(-Math.cos(a)*.6-Math.sin(a)),-(-Math.sin(a)*.6+Math.cos(a)))})}p.fy=p.y;this.y0=p.yaw;this.zp=this.zone(p,{});D.p={x:p.x,y:p.y,z:p.z};D.setLevel(l,true);D.locate(D.p);S.k72=null;
   S.pw=i?PW72:.06;S.pwTo=null;S.red=0;this.lift=0;this.room50=i>0;if(i===0)this.room(50,0,r=>this.start50(r));else{for(let k=l;k>l-3;k--)this.fill(k);this.climbOn()}}else this.climbOn();
  if(this.next?.k==='out'&&!D.lv(1).doors[0].room&&!D.jobs.some(j=>j.top))D.jobs.push({k:'room',l:1,w:0,on:true,top:1,run:D.room(1,0)})}
 save(){const b=silo72best(),k=this.ck={have:[...this.have],res:{...this.res},meds:this.p.meds,nades:this.p.nades};Object.assign(b,{ck:this.at8,...k});b.up=Math.min(b.up||50,RUN72[this.at8].l);try{localStorage.setItem('rtc_silo72',JSON.stringify(b))}catch{}}
 // level 50: in the dark, beside a dead generator
 start50(r){const D=this.S.D,p=this.p;this.say('Level 50','The lamps went out in 1962',3.4);const S=this.spots(r,60,.02,.6);let b=null,bs=1e9;for(const s of S){const d=hyp(s[0]-5.2,s[1]-5.2);if(d<bs){bs=d;b=s}}b||=[4,5];const g=D.out(0,b[0],b[1]),e=this.stand(g.x,levelY(50),g.z,Math.PI/2,'switch');r.u.solids.push({x:b[0],z:b[1],w:.4,d:.5,y0:0,y1:.95});this.nav.delete(r);
  this.aimAt('Start the generator','The board is by the door',g.x,levelY(50)+1.1,g.z);const u=this.used(g.x,levelY(50)+1.1,g.z,'Start the generator',()=>{this.lose(u);e.t.rotation.x=-.7;e.lamp.material=this.m72.green;this.snd.play('ratchet',g.x,levelY(50)+1,g.z,1);this.s72.play('lift',null);this.snd.play('hum',g.x,levelY(50)+1,g.z,1);this.S.fx.sparks([g.x,levelY(50)+1.1,g.z],[0,.6,0],18);this.S.pwTo=PW72;this.flT8=1.6;this.g.haptics?.rumble?.(.5,.6,300);this.tq.push([this.clock+1.4,()=>{this.say('Power','They heard that',2.6);this.cry('zed_round',{chance:.8});this.room50=true;for(let k=50;k>47;k--)this.fill(k);this.rush(4,3,1.8,{at:1.5});this.climbOn()}])},1.4);
  const q=this.spots(r,1,.5)[0];if(q){const a=D.out(0,q[0],q[1]);this.lie8('stray',a.x,levelY(50),a.z)}}
 climbOn(){const n=this.next;if(!n)return;const up=n.k==='out'?'The way out is on level 1':'The stairs are shut at level '+n.l,g=this.at(n.l,7,0,1.4);this.aimAt('Climb',up,...g);this.lift=1}
 // you are on the level where the way is shut
 arrive(n){this.task=n;const D=this.S.D,L=n.l,Y=levelY(L),gb=this.at(L,9.4,1.05,1),box=(label,fn,hold=1)=>{const u=this.used(gb[0],gb[1],gb[2],label,()=>{this.lose(u);fn()},hold,1.9);this.aimAt(label,'On the landing',gb[0],gb[1]+.2,gb[2]);return u};
  if(n.dark){this.S.pwTo=.14;this.flT8=1.2;this.snd.play('hum',...gb,.8);this.tq.push([this.clock+.8,()=>this.cry('zed_quiet',{chance:.6})])}this.cry('zed_see',{chance:.3});
  if(n.k==='fetch'){this.aimAt(n.a,n.b,...this.door72(L));this.room(L,0,r=>{const s=this.spots(r,1,.72)[0]||[0,12],g=D.out(0,s[0],s[1]),e=this.stand(g.x,Y,g.z,rnd()*6,n.it);r.u.solids.push({x:s[0],z:s[1],w:.45,d:.45,y0:0,y1:.95});this.nav.delete(r);this.goal=[g.x,Y+1.1,g.z];const u=this.used(g.x,Y+1,g.z,n.take,()=>{this.lose(u);e.t.visible=false;e.lamp.material=this.m72.green;this.snd.play('pick',g.x,Y+1,g.z,.9);this.g.haptics?.tick?.();this.rush(4+Math.round(this.deep*6),4+Math.round(this.deep*4),1.5,{at:.6});this.S.red=1;this.cry('zed_round',{chance:.7});box(n.box,()=>{this.snd.play('ratchet',...gb,1);if(n.dark){this.S.pwTo=PW72;this.flT8=.9}this.unlock(n)})},.6)})}
  else if(n.k==='hold')box(n.a,()=>{this.S.red=1;this.s72.play('horn',this.at(L,14,0,4));this.hold72={l:L,k:0,t:n.t};this.aimAt('Hold the landing','Until the gate is up');this.e72.gt.classList.add('on');this.rush(9,4+Math.round(this.deep*5),2.6-this.deep*.9,{at:2,loop:true})},1.2);
  else if(n.k==='turn'){let left=n.n;this.aimAt(n.a,n.b,...this.door72(L));this.steam72=n.it==='wheel'?L:0;this.room(L,0,r=>{const S=this.spots(r,n.n,.35);while(S.length<n.n)S.push([S.length*2-2,8+S.length*3]);const U=S.map(s=>{const g=D.out(0,s[0],s[1]),e=this.stand(g.x,Y,g.z,rnd()*6,n.it);r.u.solids.push({x:s[0],z:s[1],w:.45,d:.45,y0:0,y1:.95});const u=this.used(g.x,Y+1,g.z,n.take,()=>{this.lose(u);u.done=1;left--;e.t.rotation.x*=-1;e.lamp.material=this.m72.green;this.snd.play('ratchet',g.x,Y+1,g.z,1);this.s72.play('wheel',[g.x,Y+1,g.z]);if(left){this.aimAt(n.a,left+' to go');near();this.rush(3+Math.round(this.deep*3),4+Math.round(this.deep*3),1.6,{at:.4})}else{this.steam72=0;this.goal=null;this.rush(4+Math.round(this.deep*3),6,1.4,{at:.2});this.unlock(n)}},1.3);return u});this.nav.delete(r);const near=()=>{const p=this.p,o=U.filter(u=>!u.done).sort((a,b)=>hyp(a.x-p.x,a.z-p.z)-hyp(b.x-p.x,b.z-p.z))[0];if(o)this.goal=[o.x,o.y+.1,o.z]};near()})}
  else if(n.k==='boss'){this.bdone=false;this.aimAt(n.a,n.b);const come=()=>{const g=D.out(0,0,3.2),q=this.foe('boss',g.x,g.z,Math.atan2(-1,0),{y:Y});if(!q){this.tq.push([this.clock+1,come]);return}q.hp=q.max=n.hp;this.boss=q;this.bossEnd=true;this.S.red=1;this.bossV(1);this.bossName(n.name);this.voice(q,'alert',1.7);this.shake=1;this.Z.play(q,'roar',{mask:1,rate:1});this.cry('zed_boss',{delay:1,chance:.9});this.rush(6,3,6.5,{at:9,loop:true})};this.room(L,0,()=>this.tq.push([this.clock+1.2,come]))}
  else if(n.k==='out')this.top()}
 door72(l){const g=this.S.D.out(0,0,.5);return[g.x,levelY(l)+1.6,g.z]}
 unlock(n){this.open72.add(n.l);this.hold72=null;this.e72.gt.classList.remove('on');this.s72.play('lift',null);this.snd.play('shutter',...this.at(n.l,5,2,1.5),1.2,.8,{ref:7});if(this.wave)this.wave.loop=false;if(this.wave)this.wave.left.length=Math.min(this.wave.left.length,3);this.tq.push([this.clock+1.6,()=>{this.S.red=0}]);const i=RUN72.indexOf(n);this.say('The gate is open','Saved: level '+n.l,2.8);this.go(i,false);this.save();for(let k=n.l-1;k>n.l-3;k--)this.fill(k)}
 // ---- the top: through the canteen, the airlock and up the ramp ----
 top(){const D=this.S.D,out=(x,z,h=1.3)=>{const g=D.out(0,x,z);return[g.x,levelY(1)+h,g.z]};this.aimAt('Get to the airlock','Through the canteen, on the right',...out(26,50));this.room(1,0,r=>{this.nav.delete(r);const S=this.spots(r,7,.2,.8);for(const s of S){const k=this.kind72(),g=D.out(0,s[0],s[1]);if(this.live.length<S58max(this.S))rnd()<.4&&!WE58[k].low?this.lie8(k,g.x,0,g.z):this.foe(k,g.x,g.z,rnd()*6,{y:0,st:'wait',base:WE58[k].low?'crawl':'sway'})}const M=this.spots(r,4,.2,.8);['med','rounds','shells','nade'].forEach((k,i)=>{const s=M[i];if(s){const g=D.out(0,s[0],s[1]);this.put(k,g.x,0,g.z,{n:k==='shells'?12:k==='rounds'?60:3})}});
   const a=out(26,52.7),u=this.used(a[0],a[1],a[2],'Cycle the airlock',()=>{this.lose(u);this.S.red=1;this.s72.play('horn',a);this.hold72={l:1,k:0,t:52,air:1};this.e72.gt.classList.add('on');this.aimAt('Hold them off','The airlock needs a minute');this.rush(10,8,1.9,{at:1.2,loop:true});this.tq.push([this.clock+13,()=>{const s=this.spots(r,1,.45,.75)[0]||[0,20],g=D.out(0,s[0],s[1]),q=this.foe('boss',g.x,g.z,0,{y:0});if(!q)return;q.hp=q.max=3000;this.boss=q;this.bossEnd=true;this.bossV(1);this.bossName('The Warden');this.voice(q,'alert',1.7);this.shake=1;this.cry('zed_boss',{chance:1})}])},1.4,2.4)})}
 airOpen(){const D=this.S.D,r=D.lv(1).doors[0].room;if(!r)return;this.hold72=null;this.e72.gt.classList.remove('on');this.air72={r,a:0,b:0,s:1};this.s72.play('air',null);const g=D.out(0,26,62.6),e=D.out(0,26,60);this.aimAt('Into the airlock','',e.x,1.4,e.z);const u=this.used(g.x,1.4,g.z,'Open the surface door',()=>{this.lose(u);this.air72.s=2;this.s72.play('air',null);this.s72.play('hatch',null);this.S.scene.background=new Lt(2.6,2.9,3.1);const t=D.out(0,26,90);this.aimAt('Run','',t.x,12,t.z);this.exit72=true;this.fadeTo=0},1,2.4)}
 airStep(dt){const A=this.air72;if(!A)return;A.a=Math.min(1,A.a+dt/2.1);if(A.s===2)A.b=Math.min(1,A.b+dt/1.6);A.r.u.doors.forEach((d,i)=>{const v=i?A.b:A.a;if(d.q72===v)return;d.q72=v;d.amount=v;const q=v*v*(3-2*v),e=A.r.live.find(m=>m.userData.key==='air'+d.z);if(e){const h=e.userData.home;e.matrix.copy(h).setPosition(h.elements[12],h.elements[13]-4.04*q,h.elements[14]);e.matrixWorldNeedsUpdate=true}});
  if(this.exit72){const W=this.S.D.where,lz=W.k==='room'?W.lz:0;if(!this.gone){const w=Math.max(0,Math.min(1,(lz-74)/21));this.S.U.white.value=w*w*.9;if(lz>95)this.won()}}}
 story(dt,o){const p=this.p,D=this.S.D,l=D.level;
  // only what is on your own floor is within reach
  const near=this.pick,on=near.filter(e=>Math.abs(e.y-p.y)<2.2);this.pick=on;const was=[...on];this.uses=this.sp72.filter(u=>Math.abs(u.y-1-p.y)<2.2);const had=this.boss,bd=this.boss?.dead;super.story(dt,o);const cur=this.pick;this.pick=near.filter(e=>!was.includes(e)||cur.includes(e));for(const e of cur)if(!this.pick.includes(e))this.pick.push(e);
  if(bd&&!this.bdone){this.bdone=true;this.bossName('');this.slow=.22;this.shake=1.2;this.boss=null;if(this.wave)this.wave.loop=false;this.S.red=0;if(this.task?.k==='boss'){const n=this.task;this.aimAt(n.name+' is dead','');this.tq.push([this.clock+2.2,()=>this.unlock(n)])}else this.say('The Warden is dead','',2.4)}else if(!this.boss||!this.boss.dead)this.bdone=false;
  if(l!==this.last){this.last=l;if(this.room50)for(let k=l;k>l-3;k--)this.fill(k);const e=this.e72.lv;e.children[0].textContent=l;e.children[1].textContent=TYPE_NAMES[roomType(l,0)].toLowerCase().replace(/^./,c=>c.toUpperCase());e.classList.remove('new');void e.offsetWidth;e.classList.add('new');this.stay=0}
  const n=this.next;if(n&&!this.task&&this.lift&&l===n.l&&Math.abs(p.y-levelY(l))<1.5&&!this.gone){this.lift=0;this.arrive(n)}
  if(n&&!this.task&&n.l<l&&l-n.l<3&&n.l>1&&(n.k!=='hold')&&!D.lv(n.l).doors[0].room&&!D.jobs.length)D.jobs.push({k:'room',l:n.l,w:0,on:true,run:D.room(n.l,0)});
  // they never leave you in peace for long
  this.stay=(this.stay||0)+dt;if(this.room50&&!this.wave&&!this.gone&&(this.prT=(this.prT??6)-dt)<0){const pr=this.deep;this.prT=(8.5-pr*4)*(.7+rnd()*.6);if(this.awake<2+pr*5+(this.stay>40?2:0))this.send()}
  const h=this.hold72;if(h&&!this.gone){h.k=Math.min(1,h.k+dt/h.t);const e=this.e72.gt;e.children[1].style.setProperty('--v',h.k.toFixed(3));const s=(h.air?'Airlock ':'Gate ')+Math.floor(h.k*100)+'%';if(e.children[0].textContent!==s)e.children[0].textContent=s;if((h.s=(h.s||0)-dt)<0){h.s=6.5;this.s72.play('lift',null)}if(h.k>=1){if(h.air){this.airOpen()}else this.unlock(this.task)}}
  // health comes back a little further than in the works
  if(p.calm>5&&p.hp<60)p.hp=Math.min(60,p.hp+dt*6)}
 steam(dt){const S=this.S,p=this.p;for(const d of S.D.lv(S.D.level).doors)if(d.room){const c=Math.cos(d.w*TAU/6)*O7,e=Math.sin(d.w*TAU/6)*O7;d.hold=this.live.some(q=>q.st==='seek'&&Math.abs(q.y-p.y)<2&&(q.x-c)**2+(q.z-e)**2<7.5)}S.D.update(dt,{x:p.x,y:p.y,z:p.z},S.low?3:4);this.gateStep(dt);this.airStep(dt);for(const e of this.st72||[])if(e.lamp.material===this.m72.lamp)e.lamp.visible=Math.sin(this.clock*7)>-.3;
  if(this.steam72&&(this.stT=(this.stT||0)-dt)<0){this.stT=.06;const L=this.steam72;if(Math.abs(S.D.level-L)<2){const a=landingAngle(L)+GATE7+.15+rnd()*.5,R=3.4+rnd()*3.4,y=levelY(L)+1.6;S.fx.puff(0,Math.cos(a)*R,y,Math.sin(a)*R,(rnd()-.5)*.6,1.1+rnd(),(rnd()-.5)*.6,.2,1+rnd()*.8,.55,.56,.58,.26,1.8+rnd(),{dr:.6})}}
  // dust and water down the well
  if((this.duT=(this.duT||0)-dt)<0){this.duT=.5+rnd();const a=rnd()*6.28,R=9+rnd()*8;S.fx.puff(3,Math.cos(a)*R,p.y+9,Math.sin(a)*R,0,-7,0,.007,.004,.30,.32,.34,.5,1.6,{g:4,st:9})}}
 light(dt){const S=this.S,t=this.clock;if(S.pwTo!=null){S.pw+=(S.pwTo-S.pw)*Math.min(1,dt*1.7);if(Math.abs(S.pw-S.pwTo)<.004){S.pw=S.pwTo;S.pwTo=null}}if((this.fl9=(this.fl9||4)-dt)<0){this.fl9=4+rnd()*13;this.flT8=Math.max(this.flT8||0,rnd()<.5?.12+rnd()*.4:0)}this.flT8=Math.max(0,(this.flT8||0)-dt);S.fl=this.flT8>0?(Math.sin(t*61)*Math.sin(t*37)>0?.22:1):1;this.alT+=(S.red-this.alT)*Math.min(1,dt*2.4);S.rk=this.alT*(.55+.45*Math.sin(t*4.2));S.fl*=1-.42*this.alT;S.U.ex.value=1.25}
 walk(dt,o){const p=this.p;if(p.fy==null)p.fy=p.y;p.y=p.fy;super.walk(dt,o);const g=this.S.gy(p.x,p.z,p.fy);if(g>-495&&Math.abs(g-p.fy)<1.9)p.fy=g;p.ys=(p.ys??p.fy)+(p.fy-(p.ys??p.fy))*Math.min(1,dt*13);if(Math.abs(p.ys-p.fy)>1.5)p.ys=p.fy;p.y=p.fy;const e=p.ys-p.fy;p.eye+=e}
 gy(x,z,y){return this.S.gy(x,z,y??this.p.y)}
 // ---- things you pick up ----
 take(e){const p=this.p,k=e.k,shell=q=>!!fc[q]?.pellets;if(k==='med'||k==='nade')return super.take(e);if(k==='cash'){const n=40+Math.round(rnd()*110);this.cash8=(this.cash8||0)+n;this.tell='\u00a3'+n}else if(k==='shells'||k==='rounds'){const L=this.have.filter(q=>q!=='pistol'&&shell(q)===(k==='shells'));if(!L.length||L.every(q=>this.res[q]>=this.mostOf(q)))return false;for(const q of L)this.res[q]=Math.min(this.mostOf(q),(this.res[q]||0)+Math.max(k==='shells'?e.n||8:0,k==='rounds'?Math.round((fc[q].mag||8)*(e.n>=50?2:1.3)):0));this.tell=k==='shells'?'Shells':'Rounds'}
  else{if(!this.have.includes(k)){if(this.have.length>=5){const w=this.have.find(q=>q!=='pistol'&&q!==this.B.weapon);this.have.splice(this.have.indexOf(w),1)}this.have.push(k);this.res[k]=(this.res[k]||0)+(fc[k].mag||8)*3;this.pickGun(k);this.say(fc[k].name,this.hint('Change weapons with ','swap'),2.2)}else{if(this.res[k]>=this.mostOf(k))return false;this.res[k]=Math.min(this.mostOf(k),this.res[k]+(fc[k].mag||8)*2)}this.tell=fc[k].name}
  this.tellT=1.6;this.snd.play('pick',e.x,e.y,e.z,.6);this.g.haptics?.tick?.();const i=this.pick.indexOf(e);e.o.removeFromParent();if(i>=0)this.pick.splice(i,1);return true}
 kill(q,p,d,f,how,part,W,n=0){const y=q.y,had=this.pick.length;super.kill(q,p,d,f,how,part,W,n);if(q.kind!=='boss'&&this.pick.length===had&&this.clock-(this.lt72||-9)>5&&rnd()<.24){const L=this.have.filter(k=>k!=='pistol'&&(this.res[k]||0)<this.mostOf(k)*.5);if(L.length&&Math.abs(q.y-y)<1){this.lt72=this.clock;const k=pick7(L);this.put(fc[k].pellets?'shells':'rounds',q.x,this.gy(q.x,q.z,y),q.z,{n:fc[k].pellets?6:30})}}}
 noise8(dt){const s=this.snd,c=this.S.camera,f=this.ef||=new G;f.set(0,0,-1).applyQuaternion(c.quaternion);s.ear(c.position,f);const n=this.awake,h=this.boss&&!this.boss.dead?1:0,near=this.live.reduce((a,q)=>Math.min(a,q.st==='wait'?99:q.pd??99),99);this.ten=(this.ten||0)+((this.gone?0:Math.min(1,n*.12+(near<5?.3:0)+h*.6+(this.hold72?.35:0)))-(this.ten||0))*Math.min(1,dt*.8);s.loop('drone',.5-.2*this.ten);s.loop('tension',this.ten*.52);s.loop('alarm',this.alT*.10,c.position.x,c.position.y+7,c.position.z);if(this.p.hp<32&&!this.gone){if((this.hbT=(this.hbT||0)-dt)<0){this.hbT=.82;s.play('heart',null,0,0,.75)}}
  if((this.drT=(this.drT||0)-dt)<0){this.drT=3+rnd()*8;const a=rnd()*6.28,r=5+rnd()*9,q=[c.position.x+Math.cos(a)*r,c.position.y-4+rnd()*8,c.position.z+Math.sin(a)*r];rnd()<.35?this.s72.play('groan',q):s.play(rnd()<.6?'drip':'creak',...q,.55)}if(!this.gone&&(this.p.tired||this.p.hp<30)&&(this.brT=(this.brT||0)-dt)<0){this.brT=1.5;s.play('breath',null,0,0,.32)}}
 // ---- the end of it ----
 pause(on){super.pause(on);if(on&&this.paused){const B=[...this.el.pn.querySelectorAll('button')].pop();if(B)B.textContent='Leave the silo'}}
 lost(){this.over=true;const l=RUN72[this.at8].l,d=this.S.D.level;this.pay(false);this.panel('They got you','On level '+d+(d>1?', with '+(d-1)+' still to climb':', at the door'),this.rows().slice(0,3),[['again','Again from level '+l],['leave','Leave the silo']])}
 out8(){this.over=true;this.win=0;const r=this.pay(true),t=this.stat.time;this.panel('You got out','Fifty levels, and daylight.'+(r.best?' Your fastest climb yet.':''),[...this.rows(),['Paid','\u00a3'+r.cash]],[['leave','Back to town']])}
 pay(win){const g=this.g,b=silo72best(),s=this.stat,first=win&&!b.wins,up=50-this.S.D.level;let best=false;const cash=Math.round((this.score||0)+(this.cash8||0)+(win?first?6000:2500:0));b.up=Math.min(b.up||50,this.S.D.level);if(win){b.wins=(b.wins||0)+1;b.ck=0;b.up=1;if(this.from50&&(!b.best||s.time<b.best)){best=!first;b.best=Math.round(s.time)}}const m=g.brothers.me;m.cash=(m.cash||0)+cash;this.score=this.cash8=0;try{localStorage.setItem('rtc_silo72',JSON.stringify(b))}catch{}g.save?.now?.();return{cash,first,best}}
}
return Climb72};
let climb72=null;
// how: 'silo' from the bottom, 'silo:go' from the last gate
function Silo72(g,how='silo'){climb72||=make72();return new climb72(g,how)}
function silo72menu(){const b=silo72best(),t=b.best?Math.floor(b.best/60)+':'+String(b.best%60).padStart(2,'0'):'',l=b.ck>0?RUN72[b.ck]?.l:0;return'<div class="lastLight silo72card"><small>50 LEVELS DOWN &nbsp; / &nbsp; SOLO</small><strong>THE SILO</strong><span>'+(t?'Fastest climb '+t:b.up&&b.up<50?'Highest level reached: '+b.up:'Fight your way up the stairs, from level 50 to daylight')+'</span></div>'+(l?'<button class="phGo" data-act="escape" data-arg="silo:go">Go on from level '+l+'</button>':'')+'<button class="phGo" data-act="escape" data-arg="silo:new">Start on level 50</button>'}
return{Site72,Silo72,SILO72:{Kit,bakery,Lit7,MT,SILO,levelY,Deep72,Look7,roomType,TYPE_NAMES,relic72,to72,top72,PL72,FIND72,RELIC72,PAGE72,THREE,silo72menu,silo72best}}})();
