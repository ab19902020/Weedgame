// (dev-68) The sea is one sheet to the horizon all round. Only the slice of it in front of the camera is drawn: the triangles lie sorted
// by the direction they are in, twice round, so that any slice is one unbroken run of them; the patch at one's feet is a mesh of its own.
const SL90=48,NEAR90=120;
function sea90(mesh){const g=mesh.geometry,p=g.attributes.position,I=g.index.array,n=I.length/3,B=Array.from({length:SL90},()=>[]),C=[];
 for(let t=0;t<n;t++){const a=I[t*3],b=I[t*3+1],c=I[t*3+2],x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z8=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;(Math.hypot(x,z8)<NEAR90?C:B[Math.min(SL90-1,Math.floor((Math.atan2(z8,x)/Math.PI/2+.5)*SL90))]).push(a,b,c)}
 const at90=[0];for(let k=0;k<2;k++)for(const b of B)at90.push(at90[at90.length-1]+b.length);const J=new Uint32Array(at90[at90.length-1]);let o=0;for(let k=0;k<2;k++)for(const b of B){J.set(b,o);o+=b.length}const all=o/2;g.setIndex(new ee(J,1));g.setDrawRange(0,all);
 const q=new Zt;for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(new ee(new Uint32Array(C),1));q.boundingSphere=g.boundingSphere;const core=new at(q,mesh.material);core.frustumCulled=false;core.renderOrder=mesh.renderOrder;core.name='sea near';mesh.add(core);
 const v=new G,f=new G;mesh.onBeforeRender=(r,s,cam)=>{let a=0,c=all;const P=cam.projectionMatrix.elements,E=cam.matrixWorld.elements,off=Math.hypot(E[12]-mesh.position.x,E[14]-mesh.position.z);
  if(cam.isPerspectiveCamera&&off<NEAR90*.8){const fx=-E[8],fz=-E[10],l=Math.hypot(fx,fz);if(l>.3){let w=0;const tx=1/P[0],ty=1/P[5];for(const i of[-1,1])for(const j of[-1,1]){const x=E[0]*tx*i+E[4]*ty*j-E[8],z8=E[2]*tx*i+E[6]*ty*j-E[10],u=(x*fx+z8*fz)/l,h=(-x*fz+z8*fx)/l;w=Math.max(w,u<.08?9:Math.abs(h/u))}
   if(w<9){const m=Math.atan(w)+Math.asin(Math.min(1,off/NEAR90))+.16;if(m<2.9){const y=Math.atan2(fz,fx)/Math.PI/2+.5,s0=Math.floor((y-m/Math.PI/2)*SL90),k=Math.ceil((y+m/Math.PI/2)*SL90)-s0;if(k<SL90){const i=(s0%SL90+SL90)%SL90;a=at90[i];c=at90[i+k]-a}}}}}
  if(g.drawRange.start!==a||g.drawRange.count!==c)g.setDrawRange(a,c)}}
