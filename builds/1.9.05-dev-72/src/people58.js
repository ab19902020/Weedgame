// ---- the crowd: 58 textured people on one skeleton, recorded movement, drawn in a handful of calls ----
const ROWS58=256,W58=72,FAR58=500,PAR58=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,15,0,17,18,19];
const sub58=b=>{const r=[];for(let i=0;i<21;i++){let k=i;while(k>b)k=PAR58[k];k===b&&r.push(i)}return r},
 UP58=sub58(1),CH58=sub58(2),HD58=sub58(3),LA58=sub58(6),RA58=sub58(10),LF58=sub58(7),RF58=sub58(11),LL58=sub58(13),RL58=sub58(17),LS58=sub58(14),RS58=sub58(18);
const hash58=e=>{let h=2166136261;for(const c of String(e))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h};
// turns a set of bones by a rotation about an axis (x to the person's left, y up, z the way they face)
const TQ58=new Float32Array(4);
function ax58(x,y,z,a){const s=Math.sin(a/2);TQ58[0]=x*s;TQ58[1]=y*s;TQ58[2]=z*s;TQ58[3]=Math.cos(a/2);return TQ58}
function turn58(Q,set,q){const ax=q[0],ay=q[1],az=q[2],aw=q[3];for(const b of set){const i=b*4,x=Q[i],y=Q[i+1],z=Q[i+2],w=Q[i+3];Q[i]=aw*x+ax*w+ay*z-az*y;Q[i+1]=aw*y-ax*z+ay*w+az*x;Q[i+2]=aw*z+ax*y-ay*x+az*w;Q[i+3]=aw*w-ax*x-ay*y-az*z}}
// sets a bone and all below it to its parent's turn times a local one, by weight k
// one bone turned straight to a set angle (x, y, z), k of the way
function to58(Q,b,x,y,z,k){const cx=Math.cos(x/2),sx=Math.sin(x/2),cy=Math.cos(y/2),sy=Math.sin(y/2),cz=Math.cos(z/2),sz=Math.sin(z/2),i=b*4;let a=sx*cy*cz-cx*sy*sz,c=cx*sy*cz+sx*cy*sz,d=cx*cy*sz-sx*sy*cz,w=cx*cy*cz+sx*sy*sz;if(Q[i]*a+Q[i+1]*c+Q[i+2]*d+Q[i+3]*w<0){a=-a;c=-c;d=-d;w=-w}const u=1-k,A=Q[i]*u+a*k,B=Q[i+1]*u+c*k,C=Q[i+2]*u+d*k,W=Q[i+3]*u+w*k,l=1/Math.sqrt(A*A+B*B+C*C+W*W||1);Q[i]=A*l;Q[i+1]=B*l;Q[i+2]=C*l;Q[i+3]=W*l}
function hold58(Q,b,set,x,y,z,k){const p=2*4,cx=Math.cos(x/2),sx=Math.sin(x/2),cy=Math.cos(y/2),sy=Math.sin(y/2),cz=Math.cos(z/2),sz=Math.sin(z/2);
 const lx=sx*cy*cz+cx*sy*sz,ly=cx*sy*cz-sx*cy*sz,lz=cx*cy*sz+sx*sy*cz,lw=cx*cy*cz-sx*sy*sz,ax=Q[p],ay=Q[p+1],az=Q[p+2],aw=Q[p+3];
 const X=aw*lx+ax*lw+ay*lz-az*ly,Y=aw*ly-ax*lz+ay*lw+az*lx,Z=aw*lz+ax*ly-ay*lx+az*lw,W=aw*lw-ax*lx-ay*ly-az*lz;
 for(const c of set){const i=c*4,s=Q[i]*X+Q[i+1]*Y+Q[i+2]*Z+Q[i+3]*W<0?-k:k;let a=Q[i]*(1-k)+X*s,e=Q[i+1]*(1-k)+Y*s,f=Q[i+2]*(1-k)+Z*s,g=Q[i+3]*(1-k)+W*s;const l=1/Math.sqrt(a*a+e*e+f*f+g*g||1);Q[i]=a*l;Q[i+1]=e*l;Q[i+2]=f*l;Q[i+3]=g*l}}
const lin58=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4};
const hex58=h=>[lin58(h>>16&255),lin58(h>>8&255),lin58(h&255)];
// what British people actually wear, by garment
const CLOTH58={
 suit:[0x2a2c33,0x1c2436,0x23262b,0x3a3d44,0x4a4038,0x15171b,0x30384a,0x555860],
 top:[0x24324a,0x1b1d21,0x5a5f66,0x8a2f35,0x2f4a38,0xb9b3a4,0x6b2d3c,0x3f5f86,0x8d8d8a,0xc7a13f,0x7a4a2c,0xd9d6cf,0x43555e,0xb5583a,0x5b6b3f,0x394d7a,0x9a6f8e,0x2d6f73],
 topf:[0xf0ece2,0x24324a,0x1b1d21,0xc98f94,0x7d2f45,0x4f7a78,0xd8c39a,0x8f9fc0,0x5e6f4b,0xb8482f,0xe3c9cf,0x6a5a86,0xcfa23c,0x3a6f9a,0xa9a49b,0x2f4d44],
 legs:[0x20242e,0x1a1b1e,0x3b3f46,0x6a5c48,0x8a7c62,0x2f4058,0x45484c,0x4f5a3f,0x33415c],
 legsf:[0x20242e,0x1a1b1e,0x2f4058,0x4b5f82,0x7a2f3f,0x6a5c48,0x35506b,0x24493f,0x8a5a3c,0x553a5e],
 hair:[0x17120e,0x2b1c12,0x4a3120,0x6d4a2c,0x8f6a3e,0x9c9890]};
// which people wear a suit, sportswear, which are old ... by name in the cast
const CAST58={suit:['0','3','4','7','0+track','3+26','7+ollie','0+24','3+25','7+26','4+28','4+29'],old:['26','3+26','7+26'],sport:['track','32','23'],
 tough:['36','track','ollie','25','23','32','37'],night:['35','lace','sophia','38','30','34','28+lace','10','36','track','29','28'],skirt:['1','4','6','8','12','35','1+29','4+28','6+sophia','8+35','12+lace','1+lace','4+29'],
 heavy:['31','33','9+31','5+33'],plain:['5','22','10','9','2'],plainf:['28','29','13']},
 NODYE58={35:2,37:7,38:2,lace:6,builder:7,32:2,23:0,27:0};
class Crowd58{
 constructor(scene,shadows){this.scene=scene;this.shadows=!!shadows;this.ready=false;this.st=new WeakMap;this.rowOf=[];this.free=Array.from({length:ROWS58},(_,i)=>ROWS58-1-i);this.live=new Set;this.f=0;this.near=[];this.nn=0;this.Q=new Float32Array(84);this.Q2=new Float32Array(84);this.P=[0,0,0];this.P2=[0,0,0];this.X=new Float32Array(63);this.stats={near:0,far:0,posed:0};
  this.load().catch(e=>console.warn("people58",e))}
 async load(){const g=f=>fetch("characters/"+f),[J,B,M,V8]=await Promise.all([g("crowd58.json").then(r=>r.json()),g("crowd58.bin").then(r=>r.arrayBuffer()),g("crowd58m.json").then(r=>r.json()),g("crowd58m.bin").then(r=>r.arrayBuffer())]),at8=await new Va().loadAsync("characters/crowd58.jpg");
  at8.flipY=false;at8.colorSpace=ie;at8.anisotropy=4;this.atlas=at8;this.R=new Int16Array(B);this.V=V8;this.clip={};
  for(const[n,f,k,v,loop,fps,pair]of J.clips)this.clip[n]={n,f,k,v,loop,fps,pair,d:(loop?k:k-1)/fps};
  // how far through each fall the body is down, so a fall can follow the game's own
  for(const n of["knock_down","knock_down1","death","shot_back_fall","falling_down","blown_back","stand_up1","stand_up2","stand_up3"]){const c=this.clip[n],up=n[0]==="s"&&n[1]==="t",y=k=>this.R[(c.f+k)*87+85],a=y(0),b=y(c.k-1),t=c.tab=[];for(let s=0;s<=16;s++){let k=0;while(k<c.k-1&&(y(k)-a)/(b-a||1)<s/16*.985)k++;t.push(k/c.fps)}}
  this.people=M.map((m,i)=>({...m,i,J:new Float32Array(m.J.flat()),lum:m.m.map(c=>c&&c.map(lin58))}));this.by=Object.fromEntries(this.people.map(p=>[p.n,p]));
  const T=this.tex=new zs(this.D=new Float32Array(W58*ROWS58*4),W58,ROWS58,Ci,Wn);T.minFilter=T.magFilter=Vs;T.generateMipmaps=false;T.needsUpdate=true;
  // the light copies, every corner written out, in one table
  const N=this.people.length,F=new Float32Array(FAR58*3*2*N*4),dv=new DataView(V8);
  for(const p of this.people){const o=p.far.o;for(let k=0;k<FAR58*3;k++){const v=o+Math.min(k,p.far.i-1)*24,q=(p.i*FAR58*3+k)*8,a=x=>dv.getInt16(v+x,true)/16000;F[q]=a(0);F[q+1]=a(2);F[q+2]=a(4);const w0=dv.getUint8(v+20),w1=dv.getUint8(v+21),t=w0+w1||1;F[q+3]=dv.getUint8(v+16)+32*dv.getUint8(v+17)+1024*Math.round(w0/t*63)+65536*dv.getUint8(v+6);
   const n=x=>dv.getInt8(v+8+x)+128;F[q+4]=n(0)+256*n(1)+65536*n(2);F[q+5]=lin58(dv.getUint8(v+12));F[q+6]=lin58(dv.getUint8(v+13));F[q+7]=lin58(dv.getUint8(v+14))}}
  const S=new zs(F,FAR58*3*2,N,Ci,Wn);S.minFilter=S.magFilter=Vs;S.generateMipmaps=false;S.needsUpdate=true;this.farTex=S;this.N=N;
  this.group=new Gt;this.group.name="crowd58";this.scene.add(this.group);this.matN=this.material(false);
  {const G8=new io,ix=new Float32Array(FAR58*9);for(let i=0;i<FAR58*3;i++)ix[i*3]=i;G8.setAttribute("position",new Pt(ix,3));this.farI=new es(new Float32Array(ROWS58*2),2);this.farI.setUsage(ve);G8.setAttribute("iRow",this.farI);G8.instanceCount=0;const m=this.farMesh=new at(G8,this.material(true));m.frustumCulled=false;m.castShadow=this.shadows;m.receiveShadow=true;this.group.add(m)}
  this.props=new Props58(this.group,this.shadows);M0(this.group);this.ready=true;PPL58=this}
 body(p){let g=this.near[p.i];if(g)return g;const o=p.near.o,n=p.near.v,dv=new DataView(this.V),P=new Int16Array(n*4),N=new Int8Array(n*4),U=new Uint16Array(n*2),B=new Uint8Array(n*4),W=new Uint8Array(n*4);
  for(let v=0;v<n;v++){const q=o+v*24;for(let a=0;a<3;a++){P[v*4+a]=dv.getInt16(q+a*2,true);N[v*4+a]=dv.getInt8(q+8+a);B[v*4+a]=dv.getUint8(q+16+a);W[v*4+a]=dv.getUint8(q+20+a)}P[v*4+3]=dv.getUint8(q+6)*4000;U[v*2]=dv.getUint16(q+12,true);U[v*2+1]=dv.getUint16(q+14,true)}
  const G8=new io;G8.setAttribute("position",new ee(P,4,true));G8.setAttribute("normal",new ee(N,4,true));G8.setAttribute("uv",new ee(U,2,true));G8.setAttribute("bone",new ee(B,4,true));G8.setAttribute("wt",new ee(W,4,true));G8.setIndex(new ee(new Uint16Array(this.V,o+n*24,p.near.i),1));
  const I=new es(new Float32Array(24),1);I.setUsage(ve);G8.setAttribute("iRow",I);G8.instanceCount=0;const m=new at(G8,this.matN);m.frustumCulled=false;m.castShadow=this.shadows;m.receiveShadow=true;m.visible=false;this.group.add(M0(m));return this.near[p.i]={m,I,n:0}}
 material(far){const t=new vt({roughness:.8,metalness:0});t.side=Ot;const T=this.tex,F=this.farTex,n=this.N,iR=Te("iRow",far?"vec2":"float"),row=far?iR.x:iR,ry=row.add(.5).div(ROWS58),px=i=>pe(T,It(i.add(.5).div(W58),ry)).level(0);
  const vN=Jn("vec3","vN58"),vU=Jn("vec2","vU58"),vC=Jn("vec3","vC58"),vM=Jn("vec4","vM58"),vD=Jn("vec4","vD58"),vR=Jn("vec4","vR58"),vW=Jn("vec4","vW58");
  const qr=(q,v)=>v.add(Ta(q.xyz,Ta(q.xyz,v).add(v.mul(q.w))).mul(2));
  t.positionNode=Ue(()=>{let p,nn,reg,b0,b1,b2,w0,w1,w2;
   if(far){const k=Te("position","vec3").x.mul(2),y=iR.y.add(.5).div(n),A=pe(F,It(k.add(.5).div(FAR58*6),y)).level(0).toVar(),B=pe(F,It(k.add(1.5).div(FAR58*6),y)).level(0).toVar();p=A.xyz;const c=A.w,r=le(c.div(65536)),c1=c.sub(r.mul(65536)),w=le(c1.div(1024)),c2=c1.sub(w.mul(1024)),h=le(c2.div(32));reg=r;b1=h;b0=c2.sub(h.mul(32));w0=w.div(63);w1=z(1).sub(w0);const m=B.x,z2=le(m.div(65536)),m1=m.sub(z2.mul(65536)),y2=le(m1.div(256));nn=H(m1.sub(y2.mul(256)),y2,z2).sub(128).div(127);vC.assign(B.yzw)}
   else{const a=Te("position","vec4"),b=Te("bone","vec4").mul(255),w=Te("wt","vec4");p=a.xyz.mul(32767/16000);reg=le(a.w.mul(32767/4000).add(.5));b0=le(b.x.add(.5));b1=le(b.y.add(.5));b2=le(b.z.add(.5));w0=w.x;w1=w.y;w2=w.z;nn=Te("normal","vec4").xyz;vU.assign(re())}
   const O=px(z(42)).toVar(),S=px(z(43)).toVar(),rest=p.toVar();
   // the jaw moves when they speak
   if(!far){const jaw=z(1).sub(K(1.622,1.64,rest.y)).mul(K(1.545,1.57,rest.y)).mul(K(.035,.075,rest.z)).mul(S.y);rest.y.subAssign(jaw.mul(.014))}
   rest.x.mulAssign(Q(z(1),S.z,V(rest.y,1.5)));rest.z.mulAssign(Q(z(1),S.z,V(rest.y,1.5)));
   // fingers: a little bent at rest, closed round whatever the hand holds (they have no bones of their own)
   if(!far){const hb=V(7.5,b0).mul(V(b0,8.5)).add(V(11.5,b0).mul(V(b0,12.5))).mul(V(.5,w0)),R9=V(rest.x,0),md=R9.mul(2).sub(1),hx=px(z(51)).w,gr=Q(S.w.sub(1).clamp(0,1),S.w.clamp(0,1),R9),d=z(.818).sub(rest.y).max(0).mul(hb).toVar(),kp=Q(z(6),z(27),gr).mul(z(1).sub(V(.017,rest.z).mul(R9).mul(gr).mul(.5))).toVar(),th=d.mul(kp).toVar(),R8=z(1).div(kp).toVar(),e=rest.x.mul(md).add(hx).min(R8.mul(.8)).toVar(),cs=Je(th).toVar(),sn=kt(th).toVar(),on=V(1e-5,d);
    rest.x.assign(Q(rest.x,md.mul(R8.mul(z(1).sub(cs)).add(e.mul(cs)).sub(hx)),on));rest.y.assign(Q(rest.y,z(.818).sub(R8.mul(sn)).add(e.mul(sn)),on));const nx=nn.x.mul(md),nm=H(nx.mul(cs).sub(nn.y.mul(sn)).mul(md),nx.mul(sn).add(nn.y.mul(cs)),nn.z).toVar();nn=Q(nn,nm,on)}
   const one=(b,w,acc,nac)=>{const q=px(b.mul(2)).toVar(),tr=px(b.mul(2).add(1)).toVar();rw.addAssign(tr.w.mul(w));acc.addAssign(qr(q,rest).mul(z(1).sub(tr.w)).add(tr.xyz).mul(w));nac.addAssign(qr(q,nn).mul(w))};
   const v=H(0,0,0).toVar(),m=H(0,0,0).toVar(),rw=z(0).toVar(),gm=px(z(58)).toVar();one(b0,w0,v,m);one(b1,w1,v,m);far||one(b2,w2,v,m);
   const c=Je(O.w),s=kt(O.w),yr=u=>H(u.x.mul(c).add(u.z.mul(s)),u.y,u.z.mul(c).sub(u.x.mul(s)));
   vN.assign(yr(m));const mean=px(reg.add(51)),dy=px(reg.add(44));vM.assign(ke(mean.xyz,S.w));vD.assign(dy);vR.assign(ke(rest,reg));vW.assign(ke(rw.mul(gm.y),V(4.5,b0).mul(V(b0,12.5)),gm.z,gm.w));
   return yr(v.mul(S.x)).add(O.xyz)})();
  const c0=far?vC:pe(this.atlas,vU).rgb,L=c0.dot(H(.2126,.7152,.0722)).add(.004),Lm=vM.xyz.dot(H(.2126,.7152,.0722)).add(.004),r=L.div(Lm),like=z(1).sub(K(.2,.5,fe(c0.div(L).sub(vM.xyz.div(Lm))))).mul(z(1).sub(K(2.6,4.6,r))).mul(vD.w);
  let c=Q(c0,c0.mul(vD.xyz),like);
  // silver bands on a hi-vis vest, by height on the chest
  const bands=V(.5,vW.w).mul(V(vR.w,1.5)).mul(V(.5,vR.w)).mul(yt(V(1.055,vR.y).mul(V(vR.y,1.105)),V(1.215,vR.y).mul(V(vR.y,1.262))));c=Q(c,H(.62,.64,.66),bands);
  const sk0=yt(z(1).sub(V(.5,vR.w)),V(5.5,vR.w));let gore=z(0);if(!far){const g=skin92(px,vR,vW,vN,c,sk0);c=g.c;gore=g.wet}else c=Q(c,H(.17,.012,.010),K(.30,.42,vW.x));
  // rain darkens cloth
  const wet=Z.wet.mul(V(.5,vR.w)).mul(V(vR.w,3.5)).mul(.26);c=c.mul(z(1).sub(wet));
  t.colorNode=c.mul(Sa(de));t.normalNode=oc(Ie(vN));const skin=yt(z(1).sub(V(.5,vR.w)),V(5.5,vR.w));t.roughnessNode=Q(Q(Q(z(.84),z(.55),wet.mul(3)),z(.56),skin),z(.27),gore);const rx=de.x.sub(IN58.o.x),rz=de.z.sub(IN58.o.y),lx=rx.mul(IN58.a.x).add(rz.mul(IN58.a.y)),ly=rx.mul(IN58.a.z).add(rz.mul(IN58.a.w)),room=V(-.2,lx).mul(V(lx,IN58.s.x.add(.2))).mul(V(-.2,ly)).mul(V(ly,IN58.s.y.add(.2))).mul(IN58.s.z);t.emissiveNode=c.mul(room).mul(Ie(vN).y.mul(.34).add(.86)).add(Ji(de).mul(c)).add(c.mul(skin).mul(H(.05,.018,.012))).add(H(.45).mul(bands).mul(Z.night));return t}
 // --- who a person is: body, clothes, walk ---
 dress(e){const l=e.look||{},h=hash58(l.s58??e.id??Math.random()),R=k=>((Math.imul(h^k*0x9e3779b1,0x85ebca6b)>>>0)%1e4)/1e4,U8=P.U||Z,night=U8.night?.value??0,s={h,R,t:R(1)*9,dyes:new Float32Array(28),clip:null,k:1,yaw:null,seen:0,q:0};
  const f=!!l.female,uni=l.citizen===null&&l.top!=null&&(e.staff||l.work||e.teller||e.customer===undefined&&e.staff!==undefined);let pool;const C=CAST58,all=this.people.filter(p=>!!p.f===f&&p.n!=="builder").map(p=>p.n);
  const city=this.zone(e);s.city=city;
  if(e.role58)pool=[].concat(e.role58);else if(e.hiVis||e.officer)pool=["24"];else if(e.jog58)pool=f?["29","sophia"]:["track","32","23"];
  else if(!uni&&!f&&city.busy&&night<.3&&R(31)<.035&&!l.stoop){pool=["builder"];s.sweeper=true}else if(uni)pool=f?C.plainf:C.plain;else if(e.old58)pool=C.old;
  else{const work=city.suits*(1-night);pool=all.filter(n=>{const su=C.suit.includes(n),ni=C.night.includes(n);return su?R(2)<work+.12:ni?R(3)<.35+night*.65:true});
   if(night>.5&&R(4)<.45&&city.busy)pool=pool.filter(n=>C.night.includes(n))||pool;if(work>.45&&R(5)<work*.72)pool=pool.filter(n=>C.suit.includes(n));if(!pool.length)pool=all}
  const n=pool[Math.floor(R(6)*pool.length)%pool.length],p=s.p=this.by[n]||this.people[0];s.f=!!p.f;
  s.old=C.old.includes(n)||!!l.stoop&&!C.sport.includes(n);s.tough=C.tough.includes(n);s.heavy=C.heavy.includes(n);s.h1=(s.f?.945:1)*(.965+R(7)*.075)*(s.old?.985:1);s.wide=.96+R(8)*.09;
  // dyes
  const no=NODYE58[n]??-1,D=s.dyes,set=(r,hex,k=1)=>{const m=p.lum[r];if(!m||hex==null)return;const c=Array.isArray(hex)?hex:hex58(hex),L=m[0]*.2126+m[1]*.7152+m[2]*.0722,L2=c[0]*.2126+c[1]*.7152+c[2]*.0722,lim=Math.min(1,(L*3.4+.012)/(L2+1e-4));for(let i=0;i<3;i++)D[r*4+i]=Math.max(.12,Math.min(5,(c[i]*lim+.002)/(m[i]+.002)));D[r*4+3]=k},pick=(a,k)=>a[Math.floor(R(k)*a.length)%a.length];
  if(e.hiVis||e.officer){const med=e.uniform===1,fire=e.uniform===2;set(1,e.officer||!med&&!fire?0xc6dc1e:med?0x2f7d46:0xc9a227);set(2,med?0x24513a:0x171a22);s.vest=med?0:1;s.hat=e.officer||!e.uniform?"police":fire?"helmet":null}
  else{const su=C.suit.includes(n);if(uni||l.top!=null&&l.citizen===null){set(1,l.top);set(2,l.legs)}else if(no<7){if(no!==1&&no!==2&&R(9)<.82)set(1,pick(su?CLOTH58.suit:s.f?CLOTH58.topf:CLOTH58.top,10));if(no!==2&&R(11)<.85)set(2,su&&R(12)<.65&&!s.f?null:pick(s.f?CLOTH58.legsf:CLOTH58.legs,13));if(su&&D[7]&&!D[11]&&!s.f&&n!=="7"&&!n.startsWith("7+"))for(let i=0;i<4;i++)D[8+i]=D[4+i]}
   if(R(14)<.55&&!s.old)set(4,pick(CLOTH58.hair,15),.9);if(R(16)<.6)set(3,pick([0x1a1a1c,0x2b211a,0x5a3d28,0xd8d6d0,0x3a3f4a],17))}
  const tone=(R(18)-.5)*.34;for(const r of[0,6]){D[r*4]=1+tone*.8;D[r*4+1]=1+tone;D[r*4+2]=1+tone*1.1;D[r*4+3]=.8}
  // how they move and what they carry
  s.walk=s.old?pick(["walk_stick","walk_heavy","walk_sad"],19):s.heavy?pick(["walk_heavy","walk"],19):s.f?pick(["walk_f2","walk_f2","walk","walk_happy","walk_f","walk_strut","walk_pockets"],19):s.tough?pick(["walk_swagger","walk_pockets","walk","walk_quick"],19):pick(["walk","walk","walk_casual","walk_pockets","walk_quick","walk_look","walk_swagger"],19);
  if(C.suit.includes(n)&&R(20)<.5)s.walk=s.f?"walk_quick":pick(["walk_quick","walk","walk_rushed"],21);
  s.idle=s.old?pick(["idle_stick","idle_back","idle"],22):pick(s.f?["idle_f","idle_fold","idle","idle_phone","idle_text"]:["idle","idle_pockets","idle_fold","idle_hips","idle_back","idle_look","idle_text"],22);
  s.drunk=!!e.drunk58||night>.55&&city.busy&&!e.staff&&!e.hiVis&&!e.officer&&!s.old&&R(23)<.24;if(s.drunk){s.walk=pick(["walk_drunk","walk_drunk3","walk_drunk2"],24);s.idle=pick(["idle_drunk","drunk_drink","idle_drunk"],25)}
  s.stick=s.walk==="walk_stick";if(!uni&&!e.staff&&!e.hiVis&&!e.officer&&!s.stick&&!e.seated){const r=R(26);s.carry=s.drunk?(r<.55?"pint":null):r<.09?"coffee":r<.24?"bag":r<.33?"phone":r<.42&&!s.f?"pack":r<.5&&s.f?"handbag":r<.53?"bags":null}
  if(!s.hat&&!l.bald&&!s.f&&!e.staff&&R(27)<.09&&!/24|22|37|36|builder/.test(n))s.hat="beanie";
  return s}
 zone(e){let c=this._z;if(!c||Math.hypot(c.x-e.x,c.z-e.z)>120){const k=iG(e.x,e.z),off=Math.max(1-Math.hypot(e.x+1700,e.z+10230)/900,1-Math.hypot(e.x-3010,e.z+9230)/900);c=this._z={x:e.x,z:e.z,busy:k>.3,suits:off>0?.72:k>.5?.34:.12}}return c}
 // --- what a person is doing now: [clip, rate] or a place in a clip ---
 choose(e,s,v,dt){const c=this.clip,r=e.react;if(e.drive58)return["idle",1];
  if(e.act58){const a=e.act58;if(c[a.clip]){if(a.t0==null)a.t0=0;return[a.clip,a.rate||1,a]}}
  if(e.pose==="seated"||e.mode==="seated")return[s.sit||=(e.staff||s.f?["sit2","sit2","sit_think"]:["sit2","sit_think"])[Math.floor(s.R(30)*2)]=== "sit_think"&&!e.bench58?"sit2":"sit2",1];
  if(e.hit58){s.once={clip:e.hit58.clip,t0:.06,rate:1.25};s.onceT=null;e.hit58=null}
  if(e.fight||e.fighting69||e.fight58){if(e.atk&&e.atkId!==s.atkId&&c[e.atk]){s.atkId=e.atkId;s.once={clip:e.atk,t0:e.atkStart||0};}else if(e.dodgeClip&&e.dodgeId!==s.dodgeId){s.dodgeId=e.dodgeId;s.once={clip:c[e.dodgeClip]?e.dodgeClip:"dodge_"+"abc"[e.dodgeId%3|0],t0:0}}else if(e.punchT>0&&!(s.punchP>0)&&!e.atk)s.once={clip:["bx_cross","bx_jab","bx_lhook","bx_rupper"][s.q++%4],t0:.15};s.punchP=e.punchT||0}
  if(r&&r!==s.reactRef&&(r.type==="jab"||r.type==="body"||r.type==="stagger")){s.reactRef=r;s.once={clip:r.type==="body"?"react_gut":r.type==="stagger"?"hit_react":s.R(s.q++%9+40)<.5?"react_face":"react_hit",t0:.06,rate:1.25}}
  if(s.once){const o=s.once;if(s.onceT==null){s.onceT=0;return[o.clip,o.rate||1.1,o]}if(s.clip===o.clip&&s.t<c[o.clip].d-.12&&v<2.6)return[o.clip,o.rate||1.1,o];s.once=null;s.onceT=null}
  if((e.fight||e.fighting69||e.fight58)&&v<1.2)return["guard",1];
  const k=s.h1;
  // with a gun in the hands: plain steps, both hands stay on it
  if(e.arm66&&!(e.wound&&v<2)){if(v<=.14)return["idle",1];const n=v<1.95?"walk":v<2.75?"run_jog":v<4.7?"run":"sprint";return[n,Math.max(.35,Math.min(1.7,v/(c[n].v*k)))]}
  if(v>.14){if(e.wound&&v<2)return[e.wound.zone==="leg"?"limp":"hurt",v/(c[e.wound.zone==="leg"?"limp":"hurt"].v*k)];
   let n=e.walk58||(e.pose==="phone"?"walk_phone":s.walk);if(e.pose==="umbrella"&&/drunk|phone|fold|look/.test(n))n="walk";const w=c[n].v*k;if(v>w*1.62)n=v<2.0?"walk_quick":v<2.75?(s.heavy?"run_heavy":"run_jog"):v<4.7?"run":"sprint";else if(v<w*.5&&n!=="walk_drunk2"&&v<.55)n="walk_drunk2"===s.walk?n:"walk_look";
   return[n,Math.max(.35,Math.min(1.7,v/(c[n].v*k)))]}
  if(e.idle58==="ground")return[s.R(41)<.62?"idle_look":"talk_a",1];if(e.idle58&&c[e.idle58])return[e.idle58,1];
  switch(e.pose){case"phone":return["idle_phone",1];case"hands":return["hands_up",1];case"shelter":case"brace":return["afraid",1];case"flee":return["afraid",1];case"wave":return["wave",1];case"point":return["traffic",1];case"talk":{const o=e.partner;return[(e.angry58?["row_a","row_b"]:["talk_a","talk_b"])[o&&hash58(o.id)>s.h?0:1],1]}}
  if(e.mode==="talk"&&e.partner)return[hash58(e.partner.id)>s.h?"talk_a":"talk_b",1];
  if(e.kneel)return["kneel",1];
  return[e.staff&&!e.guard?"idle":s.idle,1]}
 frame(c,t,Q,P8,add){const R=this.R;let x=t*c.fps,i=Math.floor(x),u=x-i,a,b;if(c.loop){a=(i%c.k+c.k)%c.k;b=(a+1)%c.k}else{a=Math.min(c.k-1,Math.max(0,i));b=Math.min(c.k-1,a+1);if(i<0)u=0}a=(c.f+a)*87;b=(c.f+b)*87;const v=1-u;
  for(let k=0;k<84;k+=4){const x0=R[a+k],y0=R[a+k+1],z0=R[a+k+2],w0=R[a+k+3],x1=R[b+k],y1=R[b+k+1],z1=R[b+k+2],w1=R[b+k+3],g=x0*x1+y0*y1+z0*z1+w0*w1<0?-u:u,X=x0*v+x1*g,Y=y0*v+y1*g,Z8=z0*v+z1*g,W=w0*v+w1*g,l=1/Math.sqrt(X*X+Y*Y+Z8*Z8+W*W||1);Q[k]=X*l;Q[k+1]=Y*l;Q[k+2]=Z8*l;Q[k+3]=W*l}
  for(let k=0;k<3;k++)P8[k]=(R[a+84+k]*v+R[b+84+k]*u)/8000}
 pose(e,s,dt,near){if(e.rag61||e.rise61){const y=body61(e,s.h1,s.p.J,this.Q,this.P);if(y!=null){s.y61=y;s.prop=null;const L=s.l61||={Q:new Float32Array(84),y:0};L.Q.set(this.Q);L.y=this.P[1];s.t61=.4;s.v=0;s.fmax=0;s.up=false;s.fallClip=s.upClip=null;s.once=null;s.reactRef=e.react;this.place(e,s);return}}const c=this.clip,cr92=(e.lostLimbs&12)&&(e.crawling&&!e.dead||e.dead&&s.cr>.5),O=e.react&&!cr92?sF(e.react,R58):null,fall=cr92?0:Math.min(1,Math.max(O?.fall||0,e.fall||0,e.dead&&!e.react?1:0,e.down||0)),dirn=e.react?.dir??e.dir;let v=e.gaitSpeed??e.speedNow??e.speed??0;if(e.act58?.still||e.pose==="seated")v=0;
  s.v+=((v||0)-(s.v||0))*Math.min(1,dt*9);if(!(s.v>=0))s.v=v||0;let[n,rate,o]=v<.05?this.choose(e,s,0,dt):this.choose(e,s,Math.max(.15,s.v),dt),at8=null;if(c[n].v>0&&c[n].loop&&!o){const r0=rate;rate=r0<1?r0**.6:r0**.74;s.amp61=Math.max(.5,Math.min(1.24,r0/rate))}
  // falling and getting up follow the game's own state, frame by frame
  if(fall>.012){const up=s.up||s.fmax>.9&&fall<s.fmax-.04;s.fmax=Math.max(s.fmax||0,fall);if(!s.fallClip){const b=(e.react?.back??1)>=0;s.fallClip=(e.dead||e.react?.dead)?(b?["shot_back_fall","knock_down1","blown_back"]:["death","death","death"])[s.h%3]:["knock_down","knock_down1","falling_down"][s.h%3]}
   if(up&&!e.dead){s.up=true;n=s.upClip||="stand_up"+(1+s.h%3);at8=this.tab(c[n],1-fall)}else{n=s.fallClip;at8=this.tab(c[n],fall)}rate=0}else if(s.fmax){s.fmax=0;s.up=false;s.fallClip=s.upClip=null}
  if(s.clip!==n||o&&s.onceO!==o){if(s.clip){s.b=s.clip;s.tb=s.t;s.rb=s.rate;s.k=0}s.clip=n;s.onceO=o;s.kr=fall>.012?.12:o?.09:.26;const C=c[n];s.t=at8??(o?.t0||(C.loop?C.pair?(this.now%C.d):/walk|run|jog|sprint/.test(n)&&s.b&&/walk|run|jog|sprint/.test(s.b)?s.tb/c[s.b].d*C.d:s.R(33)*C.d:0))}
  s.rate=rate;if(at8!=null)s.t=at8;else if(c[n].pair&&c[n].loop&&!o)s.t=this.now%c[n].d;else s.t+=dt*rate;
  const Q8=this.Q,P8=this.P;this.frame(c[n],s.t,Q8,P8);
  if(s.k<1&&s.b){s.k=Math.min(1,s.k+dt/s.kr);const k=s.k*s.k*(3-2*s.k);if(k<1){s.tb+=dt*(s.rb||0);const B=this.Q2,q=this.P2;this.frame(c[s.b],s.tb,B,q);for(let i=0;i<84;i+=4){const d=Q8[i]*B[i]+Q8[i+1]*B[i+1]+Q8[i+2]*B[i+2]+Q8[i+3]*B[i+3],g=d<0?k-1:1-k;let l=0;for(let j=0;j<4;j++){Q8[i+j]=Q8[i+j]*k+B[i+j]*g;l+=Q8[i+j]*Q8[i+j]}l=1/Math.sqrt(l||1);for(let j=0;j<4;j++)Q8[i+j]*=l}for(let j=0;j<3;j++)P8[j]=P8[j]*k+q[j]*(1-k)}}
  // paired moves carry each person's place in the pair; the game already stands them there
  if(c[n].pair){P8[0]*=.25;P8[2]*=.25}else if(!c[n].loop&&fall<=.012){P8[0]*=.5;P8[2]*=.5}
  if(O&&fall<=.012){const f=s.yaw??e.heading,Y=(dirn??f)-f;turn58(Q8,UP58,ax58(1,0,0,(O.spine+O.spineLo)*Math.cos(Y)*.6));turn58(Q8,UP58,ax58(0,1,0,O.twist*.6));turn58(Q8,HD58,ax58(1,0,0,O.head*.5))}
  // hands that hold something
  const seated=e.pose==="seated",busy=o||fall>.012||e.fight||e.fight58||e.idle58==="ground"||s.gs>.02||seated&&!e.wheel58||!!e.drive58||!!e.arm66;s.prop=null;
  if(!busy){const um=e.pose==="umbrella";if(e.film88){const w=Math.sin(this.now*1.7+s.h%7)*.05;hold58(Q8,10,RA58,-1.32+w,.12,-.1,.97);hold58(Q8,11,RF58,-1.72+w,.3,0,.97);s.prop="phone"}
   else if(um){hold58(Q8,10,RA58,-.42,0,-.16,.95);hold58(Q8,11,RF58,-2.1,.25,-.1,.95);s.prop="umbrella"}
   else if(s.carry==="coffee"&&s.v<2&&e.pose!=="phone"){hold58(Q8,10,RA58,-.12,0,-.1,.9);hold58(Q8,11,RF58,-1.5+.1*Math.sin(this.now*1.1+s.h%7),.18,0,.9);s.prop="coffee"}
   else if(s.carry==="pint"&&s.v<2&&s.clip!=="drunk_drink"){const sip=Math.max(0,Math.sin(this.now*.5+s.h%9)-.86)*7;hold58(Q8,10,RA58,-.2-.35*sip,0,-.12,.85);hold58(Q8,11,RF58,-1.45-.75*sip,.25,0,.85);s.prop="pint"}
   else if(s.carry==="phone"&&s.v<1.8&&!e.pose&&!e.idle58&&e.mode!=="talk"){hold58(Q8,10,RA58,-.35,0,-.05,.92);hold58(Q8,11,RF58,-1.75,.32,0,.92);turn58(Q8,HD58,ax58(1,0,0,.34));s.prop="phone"}
   else if(s.carry==="bag"||s.carry==="bags")s.prop="bag";
   if(/phone|text|call/.test(s.clip))s.prop="phone";if(e.idle58==="sweep")s.prop="broom"}
  const gs=e.idle58==="ground"&&s.v<.1&&fall<=.012?1:0;if(gs||s.gs>.01){s.gs=(s.gs||0)+(gs-(s.gs||0))*Math.min(1,dt*2.6);const g=s.gs,m=s.f||s.R(43)<.3?1:0,X8=(b,x,y=0,z=0)=>{to58(Q8,b,x,y,z,g)};X8(13,m?-1.5:-2.12,m?.03:.14);X8(14,m?-1.46:-.5,m?.03:.14);X8(15,m?-1.2:0);X8(16,m?-1.2:0);X8(17,m?-1.48:-2.16,m?-.03:-.16);X8(18,m?-1.44:-.54,m?-.03:-.16);X8(19,m?-1.15:0);X8(20,m?-1.15:0);if(s.R(41)<.5){X8(6,.42,0,.14);X8(7,.3,0,.1);X8(10,.42,0,-.14);X8(11,.3,0,-.1)}P8[1]+=(.125-P8[1])*g;turn58(Q8,UP58,ax58(1,0,0,-.13*g))}
  // they glance about, and at whatever is happening; most look at you as you come close
  if(near&&fall<=.012&&!s.stickHead&&!(e.arm66?.up>.2)){let L=e.look58||0;const me=P.brothers?.me;if(!L&&me&&me!==e&&s.h%4){const dx=me.x-e.x,dz=me.z-e.z,d=dx*dx+dz*dz;if(d<30&&d>.3){const a=Math.atan2(dz,dx)-(s.yaw??e.heading),b=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(b)<1.5)L=-Math.max(-.95,Math.min(.95,b))}}const w=(L||.3*Math.sin(this.now*.31+s.h%13)*Math.max(0,Math.sin(this.now*.17+s.h%5)));s.head=(s.head||0)+(w-(s.head||0))*Math.min(1,dt*4);turn58(Q8,HD58,ax58(0,1,0,s.head))}
  if(e.chatMouth||e.mouth)turn58(Q8,HD58,ax58(1,0,0,.05*Math.sin(this.now*5+s.h%7)));
  if(e.drive58)drive58(Q8,s,e.drive58,this.now);
  if(near&&fall<=.012&&!o&&!seated&&!e.drive58&&!(s.gs>.02)&&c[n].loop&&table61(this,n).py>.8)gait61(this,e,s,dt,n,c[n]);
  if(cr92||s.cr>.01){s.cr=(s.cr||0)+((cr92?1:0)-(s.cr||0))*Math.min(1,dt*(cr92?6:9));crawl92(Q8,P8,e.phase||0,e.dead,Math.min(1,s.cr*1.04));s.prop=null}
  if(s.t61>0){s.t61-=dt;const k=1-smooth61(1-s.t61/.4);if(k>0){mixq61(Q8,s.l61.Q,k);P8[1]+=(s.l61.y-P8[1])*k}}
  if(e.arm66)hold66(Q8,P8,s.p.J,e,s.yaw??e.heading,s.h1,dt,null);
  this.place(e,s)}
 // where every joint is, then each bone's turn and shift
 place(e,s){const Q8=this.Q,P8=this.P;
  const J=s.p.J,X=this.X,D=this.D,o0=s.row*W58*4;X[0]=J[0]+P8[0];X[1]=P8[1];X[2]=J[2]+P8[2];
  for(let b=1;b<21;b++){const a=PAR58[b],i=a*4,qx=Q8[i],qy=Q8[i+1],qz=Q8[i+2],qw=Q8[i+3],x=J[b*3]-J[a*3],y=J[b*3+1]-J[a*3+1],w=J[b*3+2]-J[a*3+2],tx=2*(qy*w-qz*y),ty=2*(qz*x-qx*w),tz=2*(qx*y-qy*x);X[b*3]=X[a*3]+x+qw*tx+qy*tz-qz*ty;X[b*3+1]=X[a*3+1]+y+qw*ty+qz*tx-qx*tz;X[b*3+2]=X[a*3+2]+w+qw*tz+qx*ty-qy*tx}
  if(e.drive58){const w=qv58(Q8,4,0,.07,.09),x=X[12]+w[0],y=X[13]+w[1],z=X[14]+w[2];for(let i=0;i<63;i+=3){X[i]-=x;X[i+1]-=y;X[i+2]-=z}}
  for(let b=0;b<21;b++){const i=b*4,qx=Q8[i],qy=Q8[i+1],qz=Q8[i+2],qw=Q8[i+3],x=J[b*3],y=J[b*3+1],w=J[b*3+2],tx=2*(qy*w-qz*y),ty=2*(qz*x-qx*w),tz=2*(qx*y-qy*x),k=o0+b*8;D[k]=qx;D[k+1]=qy;D[k+2]=qz;D[k+3]=qw;D[k+4]=X[b*3]-(x+qw*tx+qy*tz-qz*ty);D[k+5]=X[b*3+1]-(y+qw*ty+qz*tx-qx*tz);D[k+6]=X[b*3+2]-(w+qw*tz+qx*ty-qy*tx)}
  this.gone92(e,s,X,D,o0);this.stats.posed++}
 tab(c,f){const x=Math.max(0,Math.min(1,f))*16,i=Math.min(15,Math.floor(x));return c.tab[i]+(c.tab[i+1]-c.tab[i])*(x-i)}
 can(e){return this.ready&&!e.infected&&!e.rgDance&&(!e.crawling||(e.lostLimbs&12)>0)&&!e.swimming&&e.pose!=="swim"&&!e.carried&&!e.mxBike&&!e.mxCrash&&!e.ridingId&&!e.vehicle&&!e.previewRole&&e.mode!=="inCar"&&e.pose!=="ride"&&e.pose!=="ride_cycle"&&e.pose!=="hang"&&e.pose!=="ridestand"&&(e.pose!=="aim"||!!e.arm66)&&e.pose!=="hold"&&!e.inCar&&!e.keeper70&&!e.carrying&&!(e.look?.citizen>=14&&e.look.citizen<42)}
 begin(eye,dt,now){this.f++;room58();this.now=now;this.dt=dt;this.ox=Math.round(eye.x/8)*8;this.oy=Math.round(eye.y/8)*8;this.oz=Math.round(eye.z/8)*8;this.group.position.set(this.ox,this.oy,this.oz);for(const g of this.near)g&&(g.n=0);this.nf=0;this.stats.near=this.stats.far=this.stats.posed=0;this.props.begin();const L=this.seats;if(L&&L.length){for(const e of L)this.take(e,0,false);L.length=0}}
 take(e,d2,shadow){const cm=this.eye||P.camera.position,cx=e.x-cm.x,cy=(e.y||0)+1-cm.y,cz=e.z-cm.z;d2=cx*cx+cy*cy+cz*cz;let s=this.st.get(e);if(!s||s.look!==e.look||s.hv!==!!(e.hiVis||e.officer)||s.jog!==!!e.jog58){const row=s?.row;s=this.dress(e);s.look=e.look;s.hv=!!(e.hiVis||e.officer);s.jog=!!e.jog58;s.row=row??-1;s.fresh=true;this.st.set(e,s)}
  if(s.row==null||s.row<0||this.rowOf[s.row]!==s){const r=this.free.pop();if(r==null)return false;s.row=r;this.rowOf[r]=s;this.live.add(s);s.fresh=true}
  const D=this.D,o=s.row*W58*4;if(s.fresh){s.fresh=false;s.acc=9;for(let r=0;r<7;r++){for(let j=0;j<4;j++)D[o+(44+r)*4+j]=s.dyes[r*4+j]||(j<3?1:0);const m=s.p.lum[r]||[.2,.2,.2];D[o+(51+r)*4]=m[0];D[o+(51+r)*4+1]=m[1];D[o+(51+r)*4+2]=m[2]}}
  const gap=this.f-s.last;s.last=this.f;s.acc=(gap>2?.05:s.acc||0)+this.dt;const near=d2<(e.drive58?(s.near?256:196):s.near?784:625),step=d2<900||e.rag61||e.rise61||e.arm66?1:d2<3600?2:4;if(gap>2){s.k=1;s.yaw=null;s.yr=0}
  let h=e.heading||0;if(e.pose==="flee")h+=Math.PI;if(!(s.cr>.3)&&(e.react&&(e.react.fall||e.fall)>.02||e.fall>.02&&e.react)){const w=e.react;h=(w.dir??h)+Math.PI+(w.fallTurn||0)}if(s.yaw==null)s.yaw=h;let dy=h-s.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));if(e.drive58)s.yaw=h;else if(e.fight||e.fall>.02){s.yaw+=dy*(1-Math.exp(-this.dt*(e.fight?20:14)));s.yr=0}else{const v=s.v||0,lim=v>2.2?6.5:v>.3?4.2:3.1,w=Math.max(-lim,Math.min(lim,dy*7.5));s.yr=(s.yr||0)+(w-(s.yr||0))*(1-Math.exp(-this.dt*13));const q=s.yr*this.dt;s.yaw+=Math.abs(q)>Math.abs(dy)&&q*dy>0?dy:q}s.turn61=Math.atan2(Math.sin(h-s.yaw),Math.cos(h-s.yaw));s.dist61=d2;
  if(step===1||gap>2||(this.f+s.row)%step===0){this.pose(e,s,Math.min(.2,s.acc),near);s.acc=0}
  if((e.rag61||e.rise61)&&s.y61!=null)s.yaw=Math.PI/2-s.y61;const a=o+168;D[a]=e.x-this.ox;D[a+1]=(e.y||0)-this.oy+(e.lift58||0);D[a+2]=e.z-this.oz;D[a+3]=Math.PI/2-s.yaw;D[a+4]=e.drive58?.97:s.h1;D[a+5]=Math.max(e.mouth||0,e.chatMouth||0);D[a+6]=s.wide;D[a+7]=e.arm66?2*e.arm66.w:s.prop&&s.prop!=="bag"?1:0;D[o+207]=s.p.hx66??=hand66(this,s.p);D[o+235]=s.vest||0;this.marks92(e,o);
  s.near=near;let g=null;if(near){g=this.body(s.p);if(g.n<24){g.I.array[g.n++]=s.row;this.stats.near++}else g=null}if(!g){const i=this.nf++*2;this.farI.array[i]=s.row;this.farI.array[i+1]=s.p.i;this.stats.far++}
  if(d2<1600&&!e.lostLimbs&&(s.prop||s.hat||s.carry==="pack"||s.carry==="handbag"||s.stick))this.props.put(this,e,s,D,o);return true}
 end(){for(const s of this.live)if(this.f-s.last>90){this.live.delete(s);this.rowOf[s.row]=null;this.free.push(s.row);s.row=-1}
  this.fly92(Math.min(.05,this.dt||.016));for(const g of this.near)if(g){g.m.visible=g.n>0;g.m.geometry.instanceCount=g.n;if(g.n)g.I.needsUpdate=true}
  this.farMesh.visible=this.nf>0;this.farMesh.geometry.instanceCount=this.nf;if(this.nf){this.farI.clearUpdateRanges?.();this.farI.addUpdateRange?.(0,this.nf*2);this.farI.needsUpdate=true}this.props.end();if(this.live.size)this.tex.needsUpdate=true}
}
// what people hold and wear on top: one small mesh each, one draw per kind in view
class Props58{
 constructor(group,shadows){this.k={};const col=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3),q=hex58(c);for(let i=0;i<n;i++)a.set(q,i*3);g.setAttribute("color",new Pt(a,3));return g.index?g.toNonIndexed():g},join=L=>{const G8=new Zt;for(const k of["position","normal","color"]){const A=L.map(g=>g.attributes[k].array),a=new Float32Array(A.reduce((s,x)=>s+x.length,0));let o=0;for(const x of A){a.set(x,o);o+=x.length}G8.setAttribute(k,new Pt(a,3))}return G8},
  box=(w,h,d,c,x=0,y=0,z8=0)=>col(new St(w,h,d).translate(x,y,z8),c),cyl=(a,b,h,c,x=0,y=0,z8=0,n=10)=>col(new Xt(a,b,h,n).translate(x,y,z8),c),sph=(r,c,x,y,z8,sy=1,t=Math.PI/2)=>col(new Be(r,12,7,0,Math.PI*2,0,t).scale(1,sy,1).translate(x,y,z8),c);
  const add=(n,g,max=40,ds)=>{const m=new vt({vertexColors:true,roughness:.7});if(ds)m.side=Ot;m.emissiveNode=Ji(de).mul(Te("color","vec3"));const q=new we(g,m,max);q.count=0;q.frustumCulled=false;q.castShadow=shadows;q.instanceMatrix.setUsage(ve);group.add(q);this.k[n]={m:q,n:0,max}};
  add("phone",join([box(.074,.15,.009,0x14161a),box(.066,.138,.002,0x5d7ea6,0,0,.006)]));add("coffee",join([cyl(.04,.03,.1,0xe9e4da),cyl(.042,.042,.014,0x2a211c,0,.055),cyl(.0405,.036,.045,0x7b4a2b,0,0)]));
  add("pint",join([cyl(.043,.033,.115,0xc27a1c),cyl(.044,.044,.024,0xf2e9d3,0,.066)]));add("bag",join([box(.27,.3,.11,0xffffff,0,-.27),box(.15,.09,.112,0x777777,0,-.25),...[-1,1].flatMap(k=>[col(new St(.008,.13,.008).rotateZ(k*.5).translate(k*.035,-.065,.03),0xdddddd),col(new St(.008,.13,.008).rotateZ(k*.5).translate(k*.035,-.065,-.03),0xdddddd)])]));
  add("handbag",join([box(.26,.18,.1,0xffffff,0,-.3),col(new St(.01,.25,.01).rotateZ(.42).translate(.05,-.11,0),0xbbbbbb),col(new St(.01,.25,.01).rotateZ(-.42).translate(-.05,-.11,0),0xbbbbbb)]));add("pack",join([box(.29,.42,.15,0xffffff,0,.02,-.2),box(.22,.2,.06,0xcccccc,0,-.07,-.3)]));
  {const n=8,p=[],r=.52;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2;for(const[q0,q1]of[[0,.55],[.55,1]]){const P=(t,k)=>[Math.sin(t)*r*k,.2-.2*k*k,Math.cos(t)*r*k],A=P(a,q0),B=P(b,q0),C=P(a,q1),E8=P(b,q1);p.push(...A,...C,...E8);q0&&p.push(...A,...E8,...B)}}const g=new Zt;g.setAttribute("position",new Pt(new Float32Array(p),3));g.computeVertexNormals();add("umbrella",join([col(g.translate(0,.72,0),0xffffff),cyl(.008,.008,.95,0x8b8f94,0,.42,0,6)]),30,true)}
  add("stick",join([cyl(.011,.009,.86,0x5b3a22,0,-.43,0,7),box(.03,.028,.13,0x4a2e1a,0,0,.02)]));add("broom",join([cyl(.013,.013,1.35,0xb08d57,0,-.2,0,7),box(.42,.09,.07,0x7a2f22,0,-.9)]));
  add("beanie",join([sph(.112,0xffffff,0,.02,.012,1.05),cyl(.115,.115,.045,0xcccccc,0,.02,.012,14)]));add("police",join([cyl(.118,.112,.06,0x14161d,0,.045,.012,14),cyl(.112,.112,.03,0xdfe3e8,0,.015,.012,14),box(.17,.012,.07,0x0d0e12,0,.0,.13)]));add("helmet",join([sph(.135,0xe0b020,0,.0,.01,1.1),box(.3,.014,.33,0xe0b020,0,.0,.02)]));
  this.a=new zt;this.c=new Lt;this.q=new Vt;this.q2=new Vt;this.v=new G;this.w=new G;this.one=new G(1,1,1);this.up=new G(0,1,0)}
 begin(){for(const k in this.k)this.k[k].n=0}
 at(n,x,y,z8,q,s=1,c=null){const k=this.k[n];if(!k||k.n>=k.max)return;this.one.setScalar(s);this.a.compose(this.v.set(x,y,z8),q,this.one);if(c!=null){k.m.setColorAt(k.n,this.c.set(c));k.tint=true}k.m.setMatrixAt(k.n++,this.a)}
 // a bone's place: the point of it given in the resting body
 bone(D,o,b,J,dx,dy,dz,yaw,h){const k=o+b*8,x=J[b*3]+dx,y=J[b*3+1]+dy,w=J[b*3+2]+dz,q=this.q.set(D[k],D[k+1],D[k+2],D[k+3]),v=this.w.set(x,y,w).applyQuaternion(q);v.x+=D[k+4];v.y+=D[k+5];v.z+=D[k+6];v.multiplyScalar(h);this.q2.setFromAxisAngle(this.up,yaw);v.applyQuaternion(this.q2);v.x+=D[o+168];v.y+=D[o+169];v.z+=D[o+170];q.premultiply(this.q2);return v}
 put(C,e,s,D,o){const J=s.p.J,yaw=D[o+171],h=s.h1,Y=this._y||=new Vt,flat=(t=0)=>Y.setFromAxisAngle(this.up,yaw+t);let v;
  switch(s.prop){case"phone":{const l=/idle_phone|walk_phone|call/.test(s.clip);v=this.bone(D,o,l?s.phoneHand??=C.phoneHand(s,D,o):12,J,0,-.09,.02,yaw,h);this.at("phone",v.x,v.y,v.z,this.q);break}
   case"coffee":case"pint":v=this.bone(D,o,12,J,.02,-.09,.035,yaw,h);this.at(s.prop,v.x,v.y+.03,v.z,flat());break;
   case"umbrella":v=this.bone(D,o,12,J,0,-.08,.02,yaw,h);this.at("umbrella",v.x,v.y,v.z,flat(),1,UMB58[s.h%UMB58.length]);break;
   case"bag":v=this.bone(D,o,8,J,0,-.09,0,yaw,h);this.at("bag",v.x,v.y,v.z,flat(Math.PI/2),1,BAG58[s.h%BAG58.length]);if(s.carry==="bags"){v=this.bone(D,o,12,J,0,-.09,0,yaw,h);this.at("bag",v.x,v.y,v.z,flat(Math.PI/2),.9,BAG58[(s.h>>4)%BAG58.length])}break;
   case"broom":v=this.bone(D,o,12,J,0,-.08,.02,yaw,h);this.at("broom",v.x,v.y,v.z,flat());break}
  if(s.stick&&/stick/.test(s.clip)){v=this.bone(D,o,12,J,0,-.08,.02,yaw,h);const g=v.y-(D[o+169]);this.at("stick",v.x,v.y,v.z,flat(),Math.max(.7,Math.min(1.25,g/.86)))}
  if(s.carry==="pack"){v=this.bone(D,o,2,J,0,.06,0,yaw,h);this.at("pack",v.x,v.y,v.z,this.q,1,UMB58[(s.h>>3)%UMB58.length])}if(s.carry==="handbag"&&!s.prop){v=this.bone(D,o,8,J,.02,-.06,0,yaw,h);this.at("handbag",v.x,v.y,v.z,flat(Math.PI/2),1,HB58[s.h%HB58.length])}
  if(s.hat&&!e.headLost){v=this.bone(D,o,4,J,0,.115,.012,yaw,h);this.at(s.hat,v.x,v.y,v.z,this.q,h,s.hat==="beanie"?UMB58[(s.h>>5)%UMB58.length]:null)}}
 end(){for(const n in this.k){const k=this.k[n];k.m.count=k.n;k.m.visible=k.n>0;if(k.n){k.m.instanceMatrix.needsUpdate=true;if(k.tint)k.m.instanceColor.needsUpdate=true}}}
}
Crowd58.prototype.phoneHand=function(s,D,o){const y=b=>D[o+b*8+5];return y(8)>y(12)?8:12};
const BAG58=[0xb98d5c,0xe9e4da,0x24262b,0x8a2f3a,0x2f5d8a,0xd9b24a,0x3f7a55,0xb98d5c],UMB58=[0x15171c,0x1c2740,0x7a1f2b,0x2c4b3c,0x15171c,0x4a4f58,0xb0483a,0x26364f],HB58=[0x4a2a1c,0x15161a,0x8a5a3a,0x6d2433,0xb7a58c];
var PPL58=null,R58={};

// the room you're standing in: people in it get the room's light, people outside its window don't
const IN58={o:Bt(new ae.Vector2),a:Bt(new ae.Vector4(1,0,0,1)),s:Bt(new ae.Vector3)};
function room58(){const me=P.brothers?.me,id=me?.inside,S=id!=null&&P.interiors?.byId?.get(id),s=IN58.s.value;if(!id){s.z=0;return}if(S){IN58.o.value.set(S.o[0],S.o[1]);IN58.a.value.set(S.ax[0],S.ax[1],S.ay[0],S.ay[1]);s.set(S.W,S.D,.52)}else{IN58.o.value.set(me.x-16,me.z-16);IN58.a.value.set(1,0,0,1);s.set(32,32,.3)}}
