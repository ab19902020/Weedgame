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
