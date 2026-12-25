// First-person hands and guns (dev-58). Two arms, bare hands in a bomber jacket on a proper rig: each hand is put on a point of the gun and its
// fingers are closed on the gun's real shape; every action (drawing, racking, reloading, checking the magazine or the
// chamber, turning the gun over, working a pump or a bolt, breaking a double barrel) is a set of keys for the gun, the
// two hands and the gun's own moving parts. Gun space: x left, y up, z along the bore, metres.
function rig58(T){
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Qt=()=>new T.Quaternion(),D2=Math.PI/180;
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,mj=x=>{x=cl(x);return x*x*x*(10+x*(6*x-15))};
const M1=new T.Matrix4(),E1=new T.Euler();
const basis=(F,N,o=Qt())=>{const f=F.clone().normalize(),n=N.clone().addScaledVector(f,-N.dot(f)).normalize(),b=V().crossVectors(f,n);return o.setFromRotationMatrix(M1.makeBasis(f,n,b))};
// value at t along keys [[t,v],...], v a number or a list; each stretch eased at both ends
const K=(t,k)=>{const n=k.length;if(t<=k[0][0])return k[0][1];for(let i=1;i<n;i++)if(t<k[i][0]){const a=k[i-1],b=k[i],u=(k[i][2]||mj)((t-a[0])/(b[0]-a[0]));return Array.isArray(a[1])?a[1].map((x,j)=>x+(b[1][j]-x)*u):a[1]+(b[1]-a[1])*u}return k[n-1][1]};
const fast=x=>{x=cl(x);return 1-(1-x)*(1-x)},snap=x=>{x=cl(x);return x*x};
const FN=['Index','Mid','Ring','Pinky'],SC=.86;

class Hand{
  constructor(root,s){
    const g=n=>root.getObjectByName(s+'_'+n);this.s=s;this.up=g('Upperarm');this.fo=g('Forearm');this.ro=g('ForearmRoll');this.ha=g('Hand');
    this.fi=FN.map(f=>[1,2,3].map(i=>g(f+i)));this.th=[1,2,3].map(i=>g('Thumb'+i));this.hv=[...FN,'Thumb'].map(f=>[1,2,3].map(i=>{const h=g(f+i+'h');return h?{h,q:h.quaternion.clone()}:null}));this.ok=!!(this.up&&this.fo&&this.ha&&this.th[2]);if(!this.ok)return;
    const wq=b=>b.getWorldQuaternion(Qt()),wp=b=>b.getWorldPosition(V());
    this.qP=wq(this.up.parent);this.q0=[wq(this.up),wq(this.fo),wq(this.ro),wq(this.ha)];this.p0=[wp(this.up),wp(this.fo),wp(this.ha)];
    this.upPos=this.up.position.clone();this.la=this.p0[0].distanceTo(this.p0[1]);this.lb=this.p0[1].distanceTo(this.p0[2]);
    const hi=this.q0[3].clone().invert(),hp=this.p0[2],L=b=>wp(b).sub(hp).applyQuaternion(hi),R=b=>hi.clone().multiply(wq(b));
    const P1=this.fi.map(f=>L(f[0])),kn=P1.reduce((a,b)=>a.add(b),V()).multiplyScalar(.25);this.len=kn.length();
    const F=kn.clone().normalize(),X=P1[0].clone().sub(P1[3]);X.addScaledVector(F,-X.dot(F)).normalize();const N=V().crossVectors(F,X);if(N.clone().applyQuaternion(this.q0[3]).y>0)N.negate();
    this.F=F;this.X=X;this.N=N;this.bi=basis(F,N).invert();
    const chain=(b,tip,ax)=>{const p=[...b.map(L),L(tip)],pr=R(b[0].parent),rel=b.map(R);return{b,p1:p[0],d:[0,1,2].map(i=>p[i+1].clone().sub(p[i])),pi:pr.invert(),rel,ri:rel.map(q=>q.clone().invert()),ax:ax(p[1].clone().sub(p[0]).normalize())}};
    this.c=this.fi.map((f,i)=>chain(f,g(FN[i]+4),d=>V().crossVectors(d,N).normalize()));
    this.c.push(chain(this.th,g('Thumb4'),d=>V().crossVectors(d,N.clone().multiplyScalar(.5).addScaledVector(X,-.8)).normalize()));
    this.tO=V().crossVectors(X,N);this.tA=V().crossVectors(X,F);
  }
  // joint turns for finger i from its four numbers
  turns(i,a){const c=this.c[i];if(i<4)return[Qt().setFromAxisAngle(this.N,a[0]).multiply(Qt().setFromAxisAngle(c.ax,a[1])),Qt().setFromAxisAngle(c.ax,a[2]),Qt().setFromAxisAngle(c.ax,a[3])];
    return[Qt().setFromAxisAngle(this.tO,a[0]).multiply(Qt().setFromAxisAngle(this.tA,a[1])),Qt().setFromAxisAngle(c.ax,a[2]),Qt().setFromAxisAngle(c.ax,a[3])]}
  fingers(A){for(let i=0;i<5;i++){const c=this.c[i],q=this.turns(i,A[i]);c.b[0].quaternion.copy(c.pi).multiply(q[0]).multiply(c.rel[0]);c.b[1].quaternion.copy(c.ri[0]).multiply(q[1]).multiply(c.rel[1]);c.b[2].quaternion.copy(c.ri[1]).multiply(q[2]).multiply(c.rel[2]);
    // half-turn joints keep the knuckles full when a finger bends
    for(let k=0;k<3;k++){const h=this.hv[i][k];if(h)h.h.quaternion.copy(h.q).slerp(c.b[k].quaternion,.5)}}}
  // the joints of finger i in the hand's frame
  fk(i,a){const c=this.c[i],q=this.turns(i,a),r=q[0].clone(),p=[c.p1.clone()];for(let k=0;k<3;k++){if(k)r.multiply(q[k]);p.push(p[k].clone().add(c.d[k].clone().applyQuaternion(r)))}return p}
  // where the wrist and the hand's own frame go for a palm centre p and palm frame q
  seat(p,q){const F=V(1,0,0).applyQuaternion(q),N=V(0,1,0).applyQuaternion(q);return{w:p.clone().addScaledVector(F,-this.len*.55).addScaledVector(N,-this.len*.22),h:q.clone().multiply(this.bi)}}
  // two-bone arm in the rig's frame: wrist at W, hand turned to H, the elbow towards pole
  arm(W,H,pole){
    const S=this.p0[0].clone(),d=W.clone().sub(S);let L=d.length(),mx=(this.la+this.lb)*.985,off=V();if(L>mx){off.copy(d).multiplyScalar((L-mx)/L);S.add(off);d.copy(W).sub(S);L=mx}d.divideScalar(L);
    const ca=cl((this.la*this.la+L*L-this.lb*this.lb)/(2*this.la*L),-1,1),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),E=S.clone().addScaledVector(d,this.la*ca).addScaledVector(p,this.la*Math.sqrt(1-ca*ca));
    const u0=this.p0[1].clone().sub(this.p0[0]).normalize(),f0=this.p0[2].clone().sub(this.p0[1]).normalize(),u=E.clone().sub(S).normalize(),f=W.clone().sub(E).normalize();
    const du=Qt().setFromUnitVectors(u0,u),qU=du.clone().multiply(this.q0[0]),df=Qt().setFromUnitVectors(f0.applyQuaternion(du),f).multiply(du);
    // the hand's roll about the forearm is shared along it, so the wrist doesn't wring
    const x=H.clone().multiply(df.clone().multiply(this.q0[3]).invert());if(x.w<0)x.set(-x.x,-x.y,-x.z,-x.w);let tw=2*Math.atan2(x.x*f.x+x.y*f.y+x.z*f.z,x.w);if(tw>Math.PI)tw-=2*Math.PI;
    const o=this.tw;if(o!==undefined&&Math.abs(tw-o)>Math.PI)tw+=tw<o?2*Math.PI:-2*Math.PI;tw=cl(tw,-3.6,3.6);this.tw=tw;
    const qF=Qt().setFromAxisAngle(f,tw*.3).multiply(df).multiply(this.q0[1]),qR=Qt().setFromAxisAngle(f,tw*.78).multiply(df).multiply(this.q0[2]);
    const pi=this.qP.clone().invert();this.up.position.copy(this.upPos);if(off.lengthSq()>0){const ps=this.up.parent.getWorldScale(V());this.up.position.add(off.applyQuaternion(pi).divide(ps))}
    this.up.quaternion.copy(pi).multiply(qU);this.fo.quaternion.copy(qU.invert()).multiply(qF);this.ro.quaternion.copy(qF.invert()).multiply(qR);this.ha.quaternion.copy(qR.invert()).multiply(H)}
}
// ---- closing a hand on a shape. A shape is a list of rounded boxes and rods in gun space
const boxS=(c,F,N,h,r)=>({c,q:basis(F,N).invert(),h,r}),rodS=(a,b,r)=>({a,b,r});
const sd=(S,p)=>{let m=9;for(const s of S){let d;if(s.h){const q=p.clone().sub(s.c).applyQuaternion(s.q),x=Math.abs(q.x)-s.h[0]+s.r,y=Math.abs(q.y)-s.h[1]+s.r,z=Math.abs(q.z)-s.h[2]+s.r;d=Math.hypot(Math.max(x,0),Math.max(y,0),Math.max(z,0))+Math.min(Math.max(x,y,z),0)-s.r}else{const ab=s.b.clone().sub(s.a),t=cl(p.clone().sub(s.a).dot(ab)/ab.lengthSq());d=p.distanceTo(s.a.clone().addScaledVector(ab,t))-s.r}m=Math.min(m,d)}return m};
// a finger's half thickness, bone by bone
const FR=[[.0100,.0084,.0074],[.0097,.0083,.0073],[.0092,.0080,.0067],[.0083,.0070,.0058],[.0112,.0096,.0088]];
// a hand that already holds something, as a shape for the other hand to close on
const handS=(H,g,who=[0,1,2,3])=>{const{w,h}=H.seat(g.p,g.q),S=[];for(const i of who){const P=H.fk(i,g.f[i]).map(v=>v.applyQuaternion(h).add(w));for(let k=0;k<3;k++)S.push(rodS(P[k],P[k+1],FR[i][k]-.0008))}return S};
function close(H,p,q,S,o={}){
  const{w,h}=H.seat(p,q),toG=v=>v.applyQuaternion(h).add(w),A=[];
  for(let i=0;i<4;i++){
    if(o.skip?.includes(i)){A.push(o.give?.[i]||[0,.3,.35,.2]);continue}
    const a=[o.spread?.[i]??0,o.from??-.1,0,0],fr=[0,0,0],r=FR[i].map(x=>x*(o.thick||1)-.0012);
    const hit=k=>{const P=H.fk(i,a).map(toG);for(const u of[.35,.7,1])if(sd(S,P[k].clone().lerp(P[k+1],u))<r[k])return true;return false};
    for(let n=0;n<70;n++){for(let k=0;k<3;k++){if(fr[k])continue;const old=a[k+1];a[k+1]+=[.028,.034,.022][k];let bad=false;for(let m=k;m<3;m++)if(hit(m)){bad=true;break}if(bad){a[k+1]=old;fr[k]=1}else if(a[k+1]>[1.62,1.75,1.15][k])fr[k]=1}if(fr[0]&&fr[1]&&fr[2])break}
    A.push(a)}
  A.push(o.thumb?aim(H,4,p,q,S,o.thumb,o.thumb0||[.5,.1,.3,.3],o.tw):[.6,.2,.35,.3]);
  if(o.index)A[0]=aim(H,0,p,q,S,o.index,[0,.4,.7,.4],o.iw);
  return A}
// bring the tip of finger i to a point in gun space, clear of the shape, by feel
function aim(H,i,p,q,S,pt,a0,wt=1){
  const{w,h}=H.seat(p,q),toG=v=>v.applyQuaternion(h).add(w),lo=i<4?[-.35,-.35,0,0]:[-.5,-.9,-.35,-.3],hi=i<4?[.35,1.55,1.75,1.1]:[1.5,1.1,1.1,1.3],r=FR[i];
  const cost=a=>{const P=H.fk(i,a).map(toG);let c=P[3].distanceToSquared(pt)*9e3*wt;for(let k=0;k<3;k++)for(const u of[.5,1]){const d=sd(S,P[k].clone().lerp(P[k+1],u))-r[k]+.001;if(d<0)c+=d*d*4e4}for(let k=0;k<4;k++)c+=(a[k]-a0[k])**2*.012;return c};
  let a=a0.slice(),c=cost(a),st=.3;while(st>.006){let better=false;for(let k=0;k<4;k++)for(const s of[st,-st]){const b=a.slice();b[k]=cl(b[k]+s,lo[k],hi[k]);const e=cost(b);if(e<c){a=b;c=e;better=true}}if(!better)st*=.55}return a}

// ---- the places on a gun where hands go (palm centre and frame, fingers), worked out from its measurements
function places(D,R,L){
  const s=D.scale,m=a=>a?V(a[0]*s,a[1]*s,a[2]*s):null,X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),v=(x,y,z)=>V(x,y,z),P={};
  const pal=(H,at,N,t=.0135)=>at.clone().addScaledVector(N.clone().normalize(),H.len*.22-t);     // palm flesh on a surface point
  if(D.kind==='fist')return fists(R);
  if(D.kind==='knife'){const c=m(D.grip),gw=D.gw*s,S=[boxS(c,Z,X,[.052,D.gw*s,D.gd*s],.008)],F=v(.62,-.72,-.12).normalize(),N=v(.86,.42,.0);const p=pal(R,c.clone().addScaledVector(N.clone().normalize(),-gw*1.02),N);const q=basis(F,N);P.grip={p,q,f:close(R,p,q,S,{thumb:c.clone().add(v(.012,.016,.05)),from:.1})};const f8=fists(R);for(const k of['low','ward','grab','tuck','fling'])P[k]={...f8[k],fr:'cam'};P.rest=P.low;return P}
  if(D.kind==='throw'){const r=.031,S=[rodS(v(0,-.004,0),v(0,.004,0),r)],N=v(.92,.1,.38).normalize(),F=v(-.3,.42,.86),p=pal(R,N.clone().multiplyScalar(-r),N),q=basis(F,N);P.grip={p,q,f:close(R,p,q,S,{thumb:v(.022,.03,-.004)})};
    P.pin={fr:'gun',p:v(.052,.030,-.012),q:basis(v(-.72,.55,.42),v(-.5,-.75,.42)),f:[[0,.7,.95,.5],[0,.9,1.1,.6],[0,1.1,1.2,.7],[0,1.2,1.2,.7],[.75,.2,.5,.4]]};P.rest={fr:'cam',p:v(-.17,-.34,-.30),q:basis(v(.5,.45,-.74),v(.7,-.6,.1)),f:[[0,.5,.6,.35],[0,.55,.65,.35],[0,.6,.7,.4],[0,.65,.75,.4],[.35,.1,.3,.25]]};return P}
  const ga=V(...D.gripAxis).normalize(),c=m(D.grip),gw=D.gw*s,gd=D.gd*s,tr=D.trigger?m(D.trigger):v(0,-.01,c.z+.05),bore=D.muzzle[1]*s;
  const fw=Z.clone().addScaledVector(ga,-Z.dot(ga)).normalize(),grip=boxS(c,fw,X,[gd,gw,.075],Math.min(gw,gd)*.8);
  const above=boxS(v(0,tr.y+.018,.02),Z,Y,[.16,.022,Math.max(.013,gw*.8)],.004),S=[grip,above];
  // the right hand: high on the backstrap, knuckles forward along the grip's right side, finger on the trigger
  const NR=X.clone().multiplyScalar(.93).addScaledVector(fw,.36).normalize(),FR_=fw.clone().multiplyScalar(.93).addScaledVector(X,-.1);
  const up=D.kind==='pistol'?.004:.0,pR=pal(R,c.clone().addScaledVector(X,-gw*.94).addScaledVector(fw,-gd*.52).addScaledVector(ga,-up),NR,.0125),qR=basis(FR_,NR);
  const tip=v(.004,tr.y-.0125,tr.z+.0145);
  const thR=D.kind==='pistol'?v(gw+.0085,tr.y+.0115,tr.z+.004):v(gw+.009,c.y+.024,c.z+gd+.004);
  P.grip={fr:'gun',p:pR,q:qR,f:close(R,pR,qR,S,{skip:[0],index:tip,thumb:thR,thumb0:[.35,.15,.1,.1]})};
  P.gripOff={...P.grip,f:P.grip.f.map((a,i)=>i?a:aim(R,0,pR,qR,S,v(-gw-.004,tr.y+.012,tr.z+.036),[0,0,.1,.05]))};     // finger along the frame
  // ---- the left hand
  const relax=[[0,.55,.7,.4],[0,.6,.75,.45],[0,.65,.8,.45],[0,.7,.85,.45],[.35,.15,.3,.25]];
  P.pouch={fr:'cam',p:v(-.17,-.50,-.20),q:basis(v(.35,-.6,-.7),v(.75,.3,-.3)),f:relax};
  if(D.kind==='pistol'){
    // wrapped over the right hand's fingers, thumbs forward
    const wrap=[grip,above,...handS(R,P.grip,[1,2,3])];
    const NL=X.clone().multiplyScalar(-.9).addScaledVector(fw,-.05).addScaledVector(Y,.12).normalize(),FL=fw.clone().multiplyScalar(.80).addScaledVector(Y,-.42).addScaledVector(X,.04);
    const pL=pal(L,c.clone().addScaledVector(X,gw+.011).addScaledVector(fw,-gd*.34).addScaledVector(ga,-.002),NL,.012),qL=basis(FL,NL);
    P.sup={fr:'gun',p:pL,q:qL,f:close(L,pL,qL,wrap,{thumb:v(gw+.0125,tr.y+.004,tr.z+.030),thumb0:[.1,.35,.05,.05],spread:[0,0,0,0]})};
    P.fore=P.sup;
    // over the top of the slide, heel of the hand on the left, fingers on the right
    const r=m(D.rack),sl=boxS(v(0,r.y-.002,r.z+.03),Z,Y,[.10,.0145,.0145],.004),NK=v(-.18,-.95,.12),FK=v(-.80,.06,.52),pK=pal(L,v(.004,r.y+.0118,r.z+.006),NK,.0145),qK=basis(FK,NK);
    P.rack={fr:'slide',pole:PH,p:pK,q:qK,f:close(L,pK,qK,[sl],{thumb:v(.024,r.y-.002,r.z-.012),thumb0:[.7,-.2,.3,.3]})};
    P.pinch={fr:'slide',p:v(.018,r.y+.030,r.z+.028),q:basis(v(-.62,-.42,.62),v(-.35,-.9,.1)),f:[[0,.75,.7,.35],[0,.9,.85,.45],[0,1.15,1.1,.6],[0,1.25,1.2,.7],[.75,-.1,.35,.3]]};
    P.muz={fr:'gun',p:v(.030,bore-.022,D.muzzle[2]*s-.03),q:basis(v(-.55,.25,.80),v(-.75,.62,.1)),f:relax};
  }else if(D.fore){
    const fr=D.kind==='pump'?'pump':D.kind==='break'?'barrels':'gun',r=D.foreR*s,a=m(D.foreS),ax=v(0,a.y+r,a.z),rod=[rodS(ax.clone().add(v(0,0,-.2)),ax.clone().add(v(0,0,.2)),r)];
    if(D.kind==='rpg'){const g2=m(D.foreS),S2=[boxS(g2,Z,X,[.0165,.0135,.06],.011)],N=v(-.94,0,-.3),F=v(-.1,-.1,1),p=pal(L,g2.clone().add(v(.0135,0,-.008)),N),q=basis(F,N);P.sup=P.fore={fr:'gun',p,q,f:close(L,p,q,S2,{thumb:g2.clone().add(v(-.004,.038,-.022))})}}
    else{const N=v(-.46,.88,.04),F=v(-.80,-.26,.54),p=pal(L,ax.clone().addScaledVector(N.clone().normalize(),-r),N),q=basis(F,N);P.sup=P.fore={fr,p,q,f:close(L,p,q,rod,{thumb:ax.clone().add(v(r+.007,.010,.028)),thumb0:[.1,.4,.1,.1]})}}
  }
  if(D.mag&&!D.mag.drum){
    const A=V(...D.mag.ax),t=m(D.mag.top),Lm=D.mag.L*s,sm=D.kind==='pistol'||D.kind==='uzi',w=sm?.0115:.0125,dp=sm?.0175:D.kind==='mp5'?.0205:.031,fwm=Z.clone().addScaledVector(A,-Z.dot(A)).normalize(),b=t.clone().addScaledVector(A,Lm);
    const S=[boxS(t.clone().addScaledVector(A,Lm*.5),fwm,X,[dp,w,Lm*.5+.008],.006)];
    if(sm){ // base plate in the palm, first finger up the front
      const N=A.clone().multiplyScalar(-.86).addScaledVector(X,-.50),F=X.clone().multiplyScalar(-.80).addScaledVector(fwm,.50).addScaledVector(A,-.34),p=pal(L,b.clone().addScaledVector(A,.002).addScaledVector(X,w*.75).addScaledVector(fwm,-.004),N,.012),q=basis(F,N);
      P.mag={fr:'mag',p,q,f:close(L,p,q,S,{thumb:b.clone().addScaledVector(A,-.048).addScaledVector(X,w+.008).addScaledVector(fwm,-dp*.2),thumb0:[.3,.2,.1,.1]})}}
    else{const N=v(-.80,.10,-.50),F=A.clone().multiplyScalar(-.22).addScaledVector(fwm,.62).addScaledVector(X,-.55),p=pal(L,b.clone().addScaledVector(A,-Math.min(.055,Lm*.45)).addScaledVector(X,w).addScaledVector(fwm,-dp*.15),N,.014),q=basis(F,N);
      P.mag={fr:'mag',p,q,f:close(L,p,q,S,{thumb:b.clone().addScaledVector(A,-.075).addScaledVector(X,w*.2).addScaledVector(fwm,-dp-.009),thumb0:[.3,.0,.2,.2]})}}
    P.seat={fr:'mag',p:b.clone().addScaledVector(A,.016+L.len*.0).add(v(.012,0,-.01)),q:basis(v(-.45,.05,.85),A.clone().negate()),f:[[.08,.12,.2,.1],[0,.1,.2,.1],[-.05,.12,.2,.1],[-.12,.15,.2,.1],[.1,.3,.1,.1]]};
    // the seat's palm lies under the base plate
    P.seat.p=pal(L,b.clone().addScaledVector(A,.007),A.clone().negate(),.013);
  }else if(D.mag){const t=m(D.mag.top),b=t.clone().add(v(.031,-.095,0)),N=v(-1,.1,0),F=v(-.1,.35,.9),p=pal(L,b,N),q=basis(F,N);P.mag={fr:'mag',p,q,f:[[0,.35,.45,.3],[0,.35,.45,.3],[0,.4,.5,.3],[0,.45,.5,.3],[.4,.2,.3,.2]]};P.seat={fr:'mag',p:pal(L,t.clone().add(v(0,-.153,0)),Y),q:basis(v(-.4,.05,.9),Y),f:relax}}
  if(D.rack&&D.kind!=='pistol'){
    const r=m(D.rack);
    if(D.kind==='ar'){const p=v(.030,r.y+.026,r.z-.018);P.rack={fr:'charge',p,q:basis(v(-.88,-.18,.36),v(-.12,-.75,.62)),f:[[.05,.55,1.05,.6],[0,.6,1.1,.65],[0,1.1,1.2,.7],[0,1.2,1.2,.7],[.55,.1,.4,.3]]}}
    else if(D.kind==='ak'){P.rack={fr:'bolt',p:v(r.x+.028,r.y+.040,r.z+.012),q:basis(v(-.92,-.30,-.05),v(-.18,-.80,-.52)),f:[[0,.75,.95,.5],[0,.8,1,.55],[0,.9,1,.6],[0,1,1.1,.6],[.4,.3,.3,.2]]}}
    else if(D.kind==='mp5'){P.rack={fr:'charge',p:v(r.x+.016,r.y+.031,r.z-.004),q:basis(v(-.62,-.12,.72),v(-.14,-.95,-.28)),f:[[0,.7,.9,.5],[0,.75,.95,.5],[0,.85,1,.55],[0,.95,1.05,.6],[.5,.2,.3,.3]]};P.slap={...P.rack,fr:'gun',p:v(r.x+.026,r.y+.045,r.z-.045),q:basis(v(-.30,.10,.94),v(-.55,-.82,.0)),f:[[.1,.05,.12,.08],[0,.05,.12,.08],[-.06,.06,.12,.08],[-.12,.1,.14,.1],[.05,.45,.05,.05]]}}
    else if(D.kind==='uzi'){P.rack={fr:'bolt',p:v(.010,r.y+.028,r.z+.014),q:basis(v(-.75,-.05,.62),v(-.1,-.98,-.05)),f:[[0,.75,.95,.5],[0,.8,1,.55],[0,.95,1.05,.6],[0,1.05,1.1,.6],[.6,-.1,.35,.3]]}}
    else if(D.kind==='bolt'){const N=v(.62,-.35,.55);P.rackR={fr:'bolt',p:v(r.x-.028,r.y+.004,r.z-.020),q:basis(v(.30,.30,.90),v(.86,-.32,.18)),f:[[0,.55,.9,.5],[0,.75,1,.55],[0,.95,1.1,.6],[0,1.1,1.1,.6],[.8,.1,.4,.35]]}}
  }
  if(D.load){const l=m(D.load);P.load={fr:'gun',p:l.clone().add(v(.020,-.042,.004)),q:basis(v(-.30,.72,.62),v(-.72,.55,.35)),f:[[0,.55,.75,.4],[0,.65,.8,.45],[0,.95,1,.55],[0,1.1,1.1,.6],[.75,.05,.35,.3]]}}
  if(D.kind==='break'){const e=v(.02,D.muzzle[1]*s+.050,.0);P.load={fr:'barrels',p:e.clone().add(v(.030,-.022,-.072)),q:basis(v(-.36,-.22,.90),v(-.86,-.44,-.24)),f:[[0,.6,.75,.4],[0,.65,.8,.45],[0,.95,1,.55],[0,1.1,1.1,.6],[.8,.0,.35,.3]]}}
  if(D.kind==='rpg'){P.rocket={fr:'rocket',p:v(.030,-.052,.560),q:basis(v(-.55,.12,.82),v(-.45,.88,.05)),f:[[0,.25,.45,.3],[0,.25,.45,.3],[0,.3,.45,.3],[0,.35,.5,.3],[.1,.45,.1,.1]]}}
  return P}

// ---- bare hands (dev-59): places in the camera's frame, x right, y up, z back. F: where the knuckles point, N: where the palm looks
function fists(H){
  const v=(x,y,z)=>V(x,y,z),fi=[[-.06,1.58,1.92,1.12],[-.01,1.62,1.94,1.14],[.05,1.64,1.94,1.14],[.12,1.66,1.92,1.12],[.80,.95,.70,.85]],half=[[.03,1.05,1.25,.7],[0,1.12,1.3,.72],[-.01,1.2,1.32,.74],[-.02,1.25,1.32,.74],[.5,.45,.45,.4]],open=[[.13,.22,.34,.2],[.03,.18,.30,.18],[-.07,.22,.34,.2],[-.18,.30,.40,.22],[.12,-.25,.12,.12]];
  // the thumb is laid across the first two fingers, by feel
  {const p=V(),q=Qt(),{w,h}=H.seat(p,q),A=H.fk(0,fi[0]),C=H.fk(1,fi[1]),pt=A[1].clone().lerp(A[2],.55).lerp(C[1].clone().lerp(C[2],.6),.62).addScaledVector(H.N,.0205).applyQuaternion(h).add(w);fi[4]=aim(H,4,p,q,handS(H,{p,q,f:fi},[0,1]),pt,[.75,.55,.6,.6],1)}
  const P={},pl=(n,p,F,N,f=fi,pole)=>P[n]={fr:'gun',p:v(...p),q:basis(v(...F),v(...N)),f,pole:pole&&v(...pole)};
  // both hands of a pair: given for the right, mirrored for the left
  const two=(n,p,F,N,f,pole)=>{pl(n+'R',p,F,N,f,pole);pl(n+'L',[-p[0],p[1],p[2]],[-F[0],F[1],F[2]],[-N[0],N[1],N[2]],f,pole&&[-pole[0],pole[1],pole[2]])};
  pl('guardR',[.122,-.158,-.315],[-.30,.78,-.55],[-.80,-.18,.50]);pl('guardL',[-.118,-.128,-.400],[.24,.74,-.62],[.80,-.22,.50]);
  two('low',[.20,-.40,-.24],[-.12,-.25,-.95],[-.95,0,.1],half);
  two('cock',[.150,-.150,-.235],[-.22,.35,-.90],[-.72,-.60,.20]);
  two('mid',[.060,-.085,-.440],[-.16,.42,-.95],[-.50,-.88,-.30]);
  two('jab',[.012,-.040,-.610],[-.10,.52,-1],[-.10,-1,-.50]);
  two('hookA',[.265,-.110,-.270],[-.30,.30,-.88],[-.62,-.62,.25],fi,[.95,-.15,.2]);two('hookB',[.150,-.045,-.480],[-.72,.08,-.66],[-.40,-.50,.72],fi,[1,-.05,.1]);two('hookC',[-.012,-.040,-.500],[-.98,.02,-.12],[0,-.22,.98],fi,[1,0,0]);two('hookD',[-.150,-.075,-.400],[-.86,-.04,.42],[.35,-.2,.86],fi,[1,-.05,-.1]);
  two('upA',[.115,-.330,-.270],[-.10,.10,-.99],[-.05,.97,.18]);two('upB',[.045,-.150,-.480],[-.10,.75,-.62],[-.08,.55,.80]);two('upC',[.012,-.010,-.500],[-.08,.99,-.12],[0,.10,.99]);two('upD',[.000,.105,-.440],[-.10,.96,.18],[0,-.12,.99]);
  two('overA',[.215,.050,-.215],[-.10,.62,-.76],[-.35,-.70,-.55],fi,[.95,-.2,.3]);two('overB',[.095,.060,-.480],[-.18,.05,-.98],[-.30,-.95,-.05],fi,[.95,0,.1]);two('overC',[.000,-.030,-.590],[-.14,.10,-1],[-.14,-1,-.10],fi,[.9,.1,.1]);two('overD',[-.080,-.200,-.500],[-.22,-.25,-.95],[-.1,-.95,.25]);
  two('run',[.175,-.215,-.330],[-.16,.42,-.90],[-.95,-.12,.15],half);
  two('fling',[.235,-.165,-.430],[-.10,.45,-.88],[-.85,-.35,.2],half);
  pl('ward',[-.150,-.205,-.395],[.30,.70,-.62],[.62,-.45,-.62],open);pl('grab',[-.105,-.095,-.560],[.16,.72,-.66],[.10,-.62,-.78],[[.12,.45,.55,.3],[.02,.42,.52,.3],[-.07,.46,.55,.3],[-.16,.52,.6,.32],[.15,-.1,.2,.2]]);pl('tuck',[-.165,-.250,-.300],[.35,.80,-.45],[.80,-.15,.55],half);pl('low',[-.20,-.42,-.24],[.12,-.25,-.95],[.95,0,.1],half);
  P.grip=P.guardR;P.rest=P.low;return P}
// how a knife is carried: point up and across, so the blade is seen
const KB={'':[-.006,-.052,.030,38,26,-20],long:[.010,-.075,.035,52,20,-16],claw:[-.010,-.046,.020,30,34,-24]},B='B';
const kn=(D,k)=>k.map(x=>x[1]===B?[x[0],KB[D?.k9||''],...x.slice(2)]:x);
const hard=x=>{x=cl(x);return x<.62?1.05*x*x/.6:1-(1-x)*(1-x)*2.3},pull=x=>{x=cl(x);return 1-(1-x)**2.4};

// ---- the actions. u runs 0..1 over the action; each returns what the gun, hands and parts do then
// g: gun offset right/up/back (m) and pitch/yaw/roll (deg); L, R: hand stops [u, place, lift]; the rest are the parts
const Z6=[0,0,0,0,0,0];
const ACT={
 pistol:{
  reload:{cues:[['mag9Out',.13],['mag9In',.645]],f:u=>({g:K(u,[[0,Z6],[.15,[-0.05,0.108,0.008,20,24,-24]],[.34,[-0.056,0.116,0.008,17,27,-30]],[.60,[-0.058,0.112,0.008,19,27,-27]],[.655,[-0.058,0.128,0.008,25,27,-24]],[.73,[-0.055,0.114,0.008,19,25,-22]],[.765,[-0.055,0.126,0.008,23,25,-20]],[1,Z6]]),
    L:[[0,'sup'],[.07,'sup'],[.27,'pouch'],[.33,'pouch'],[.575,'mag'],[.665,'mag'],[.715,'seat',.02],[.735,'seat'],[.79,'seat'],[1,'sup']],mag:u<.105?[1,0]:u<.165?[1,K(u,[[.105,0],[.165,.06,snap]])]:u<.31?[0]:u<.575?[2]:[1,K(u,[[.575,.085],[.655,0,snap]])],drop:.165,off:u>.04&&u<.95})},
  empty:{k:1.3,cues:[['mag9Out',.10],['mag9In',.515],['rack',.80]],f:u=>({g:K(u,[[0,Z6],[.11,[-0.05,0.112,0.008,24,20,-20]],[.15,[-0.052,0.106,0.008,14,30,-44]],[.27,[-0.056,0.116,0.008,17,27,-30]],[.47,[-0.058,0.112,0.008,19,27,-27]],[.52,[-0.058,0.13,0.008,25,27,-24]],[.60,[-0.05,0.114,0.008,19,20,-16]],[.72,[-.054,.076,-.02,36,24,0]],[.79,[-.046,.066,.02,28,22,4]],[.825,[-.048,.080,-.03,38,20,-2]],[1,Z6]]),
    L:[[0,'sup'],[.05,'sup'],[.20,'pouch'],[.25,'pouch'],[.45,'mag'],[.53,'mag'],[.565,'seat',.02],[.61,'seat'],[.72,'rack',.05],[.79,'rack'],[.845,'rackBack'],[.97,'sup'],[1,'sup']],mag:u<.085?[1,0]:u<.13?[1,K(u,[[.085,0],[.13,.06,snap]])]:u<.24?[0]:u<.45?[2]:[1,K(u,[[.45,.085],[.52,0,snap]])],drop:.13,fling:1,slide:K(u,[[0,.93],[.74,.93],[.785,1],[.80,1],[.825,0,snap]]),off:u>.03&&u<.95})},
  first:{t:1.05,cues:[['rack',.52]],f:u=>({g:K(u,[[0,[.03,-.30,.06,-60,8,30]],[.30,[-.050,.066,-.01,34,22,2]],[.44,[-.054,.074,-.02,36,24,0]],[.60,[-.046,.064,.02,28,22,4]],[.645,[-.048,.078,-.03,38,20,-2]],[1,Z6]]),
    L:[[0,'pouch'],[.10,'pouch'],[.40,'rack',.06],[.60,'rack'],[.665,'rackBack'],[.93,'sup'],[1,'sup']],slide:K(u,[[.44,0],[.58,1],[.60,1],[.638,0,snap]]),off:u<.9})},
  draw:{t:.42,f:u=>({g:K(u,[[0,[.02,-.26,.05,-58,4,26]],[.62,[-.012,.012,.012,7,3,-3]],[1,Z6]]),L:[[0,'pouch'],[.14,'pouch'],[.78,'sup',.02],[1,'sup']],off:u<.8})},
  magcheck:{t:3.1,idle:3,f:u=>({g:K(u,[[0,Z6],[.14,[-.052,.054,.03,16,27,-24]],[.34,[-.056,.060,.03,19,30,-34]],[.44,[-.060,.074,.045,30,34,-46]],[.66,[-.060,.076,.045,31,30,-42]],[.78,[-.055,.058,.03,18,27,-24]],[.81,[-.055,.070,.03,23,27,-22]],[1,Z6]]),
    L:[[0,'sup'],[.05,'sup'],[.20,'mag',.02],[.80,'mag'],[.83,'seat',.02],[.88,'seat'],[1,'sup']],mag:[1,K(u,[[.24,0],[.36,.052],[.68,.052],[.79,0,snap]])],off:u>.03&&u<.97,cue:[['mag9Out',.26],['mag9In',.79]]})},
  press:{t:2.5,idle:3,f:u=>({g:K(u,[[0,Z6],[.18,[-.075,.044,.085,20,30,12]],[.38,[-.082,.056,.100,16,42,26]],[.66,[-.082,.056,.100,17,44,28]],[.78,[-.070,.042,.075,16,26,10]],[1,Z6]]),L:[[0,'sup'],[.04,'sup'],[.24,'pinch',.05],[.72,'pinch'],[1,'sup',.02]],slide:K(u,[[.30,0],[.42,.36],[.63,.36],[.70,0,snap]]),off:u>.03&&u<.97})},
  inspect:{t:3.4,idle:2,f:u=>({g:K(u,[[0,Z6],[.16,[-.095,.060,.05,16,52,-10]],[.40,[-.100,.064,.05,14,62,-14]],[.56,[-.050,.066,.06,22,-6,46]],[.80,[-.046,.068,.06,24,-16,54]],[1,Z6]]),L:[[0,'sup'],[.04,'sup'],[.20,'low'],[.80,'low'],[1,'sup']],off:u>.03&&u<.97})},
  spin:{t:.95,idle:1,f:u=>({g:K(u,[[0,Z6],[.18,[-.03,.030,.02,14,8,-6]],[.74,[-.03,.034,.02,8,6,-4]],[1,Z6]]),spin:K(u,[[.14,0],[.68,-720,x=>x<.5?2*x*x*.5+x*.5:1-(1-x)*(1-x)*1-(1-x)*x*0]]),L:[[0,'sup'],[.12,'low'],[.66,'low'],[1,'sup']],off:0,open:cl(Math.min((u-.08)/.1,(.76-u)/.1))})}
 },
 ar:{
  reload:{cues:[['arOut',.20],['arIn',.665]],f:u=>({g:K(u,[[0,Z6],[.14,[-.028,.030,.045,11,8,-10]],[.24,[-.030,.022,.045,8,10,-15]],[.45,[-.030,.040,.045,14,11,-20]],[.63,[-.030,.032,.045,11,10,-15]],[.68,[-.030,.050,.040,16,10,-12]],[.77,[-.026,.030,.03,10,7,-9]],[.80,[-.026,.040,.03,13,7,-8]],[1,Z6]]),
    L:[[0,'sup'],[.16,'mag',.0],[.22,'mag'],[.38,'pouch'],[.42,'pouch'],[.60,'mag'],[.69,'mag'],[.765,'seat',.03],[.785,'seat'],[.82,'seat'],[1,'sup']],mag:u<.18?[1,0]:u<.24?[1,K(u,[[.18,0],[.24,.10,snap]])]:u<.60?[2]:[1,K(u,[[.60,.10],[.675,0,snap]])],off:u>.03&&u<.97})},
  empty:{k:1.22,cues:[['arOut',.09],['arIn',.50],['rack',.80]],f:u=>({g:K(u,[[0,Z6],[.10,[-.028,.034,.045,14,6,-4]],[.15,[-.030,.022,.045,4,14,-30]],[.34,[-.030,.040,.045,14,11,-20]],[.47,[-.030,.032,.045,11,10,-15]],[.52,[-.030,.050,.040,16,10,-12]],[.62,[-.034,.030,-.06,6,6,2]],[.72,[-.046,.032,-.135,3,8,8]],[.80,[-.046,.028,-.105,0,8,10]],[.835,[-.040,.032,-.14,5,6,6]],[1,Z6]]),
    L:[[0,'sup'],[.05,'sup'],[.20,'pouch'],[.25,'pouch'],[.44,'mag'],[.53,'mag'],[.58,'mag'],[.72,'rack',.06],[.79,'rack'],[.835,'rackBack'],[1,'sup']],mag:u<.08?[1,0]:u<.13?[1,K(u,[[.08,0],[.13,.08,snap]])]:u<.24?[0]:u<.44?[2]:[1,K(u,[[.44,.10],[.51,0,snap]])],drop:.13,fling:1,bolt:u<.81?1:K(u,[[.81,1],[.835,0,snap]]),charge:K(u,[[.725,0],[.79,1],[.805,1],[.83,0,snap]]),off:u>.03&&u<.97})},
  first:{t:1.1,cues:[['rack',.60]],f:u=>({g:K(u,[[0,[.02,-.30,.05,-46,-16,30]],[.32,[-.040,.034,-.10,8,8,6]],[.46,[-.046,.034,-.135,4,8,8]],[.62,[-.046,.028,-.105,0,8,10]],[.665,[-.040,.032,-.14,5,6,5]],[1,Z6]]),L:[[0,'pouch'],[.12,'pouch'],[.44,'rack',.05],[.61,'rack'],[.665,'rackBack'],[1,'sup']],charge:K(u,[[.47,0],[.60,1],[.62,1],[.655,0,snap]]),bolt:K(u,[[.47,0],[.60,1],[.62,1],[.655,0,snap]]),off:u<.92})},
  draw:{t:.46,f:u=>({g:K(u,[[0,[.02,-.28,.05,-48,-14,24]],[.66,[-.008,.012,.01,5,3,-4]],[1,Z6]]),L:[[0,'pouch'],[.10,'pouch'],[.80,'sup'],[1,'sup']],off:u<.85})},
  magcheck:{t:3.0,idle:3,f:u=>({g:K(u,[[0,Z6],[.16,[-.028,.034,.05,12,12,-14]],[.40,[-.030,.052,.06,20,18,-34]],[.66,[-.030,.052,.06,21,16,-30]],[.80,[-.030,.036,.045,12,11,-14]],[.83,[-.030,.048,.04,16,11,-12]],[1,Z6]]),L:[[0,'sup'],[.18,'mag'],[.84,'mag'],[1,'sup']],mag:[1,K(u,[[.24,0],[.36,.075],[.68,.075],[.81,0,snap]])],off:u>.03&&u<.97,cue:[['arOut',.26],['arIn',.81]]})},
  inspect:{t:3.4,idle:3,f:u=>({g:K(u,[[0,Z6],[.18,[-.085,.050,.05,12,34,-12]],[.42,[-.090,.054,.05,10,42,-16]],[.58,[-.040,.050,.05,14,-10,38]],[.80,[-.036,.052,.05,16,-16,46]],[1,Z6]]),L:[[0,'sup'],[1,'sup']],off:u>.03&&u<.97})}
 },
 pump:{
  shells:{n:1,f:null},
  first:{t:1.0,cues:[['rack',.50]],f:u=>({g:K(u,[[0,[.02,-.30,.05,-46,-16,30]],[.36,[-.018,.014,.03,9,4,-5]],[.50,[-.016,.010,.05,3,3,-7]],[.62,[-.014,.014,.01,8,3,-3]],[1,Z6]]),L:[[0,'sup'],[1,'sup']],pump:K(u,[[.36,0],[.48,1],[.52,1],[.62,0]]),off:u<.8})},
  draw:{t:.48,f:u=>({g:K(u,[[0,[.02,-.28,.05,-48,-14,24]],[.66,[-.008,.012,.01,5,3,-4]],[1,Z6]]),L:[[0,'sup'],[1,'sup']],off:u<.85})},
  inspect:{t:3.2,idle:3,f:u=>ACT.ar.inspect.f(u)}
 },
 break:{
  first:{t:.95,f:u=>({g:K(u,[[0,[.02,-.28,.05,-50,-10,24]],[.34,[-.03,.02,.03,4,8,-12]],[.52,[-.03,.012,.03,-8,8,-14]],[.70,[-.02,.03,.02,14,6,-6]],[1,Z6]]),L:[[0,'sup'],[1,'sup']],open:K(u,[[0,.7],[.45,.8],[.60,0,snap]]),off:u<.85})},
  draw:{t:.44,f:u=>ACT.pump.draw.f(u)},
  reload:{cues:[['shell',.42],['shell',.60],['rack',.80]],f:u=>({g:K(u,[[0,Z6],[.12,[-.035,.040,.0,16,10,-12]],[.18,[-.040,.050,-.07,14,14,-18]],[.42,[-.044,.062,-.10,16,16,-20]],[.70,[-.044,.062,-.10,16,16,-20]],[.775,[-.03,.045,-.05,-2,10,-8]],[.80,[-.03,.060,-.02,18,9,-6]],[1,Z6]]),
    L:[[0,'sup'],[.10,'sup'],[.27,'pouch'],[.30,'pouch'],[.42,'load',.04],[.46,'load'],[.50,'loadUp'],[.56,'load'],[.62,'load'],[.76,'sup',-.02],[1,'sup']],open:K(u,[[.10,0],[.18,1,fast],[.745,1],[.80,0,snap]]),sh:u<.14?[1,1]:u<.18?[0,0]:u<.42?[0,0,1]:u<.56?[1,0,1]:[1,1],eject:.18,off:u>.03&&u<.97})}
 },
 bolt:{
  first:{t:1.0,cues:[['boltIn',.45]],f:u=>({g:K(u,[[0,[.02,-.30,.05,-46,-16,30]],[.32,[-.034,.030,-.09,6,6,8]],[.70,[-.034,.026,-.09,4,6,10]],[1,Z6]]),L:[[0,'sup'],[1,'sup']],R:[[0,'grip'],[.22,'grip'],[.36,'rackR'],[.78,'rackR'],[1,'grip']],bolt:K(u,[[.44,0],[.56,1],[.60,1],[.72,0]]),lift:K(u,[[.36,0],[.44,1],[.72,1],[.79,0]]),off:1})},
  draw:{t:.5,f:u=>ACT.pump.draw.f(u)},
  reload:{cues:[['boltOut',.18],['boltIn',.60],['rack',.80]],f:u=>{const o=ACT.ar.reload.f(cl(u/.80));return{...o,g:o.g.map((x,i)=>x*.9+(i===5?1:i===2?-.012:0)*K(u,[[.70,0],[.79,9],[.92,9],[1,0]])),R:[[0,'grip'],[.72,'grip'],[.78,'rackR'],[.94,'rackR'],[1,'grip']],bolt:K(u,[[.80,0],[.85,1],[.87,1],[.91,0]]),lift:K(u,[[.77,0],[.80,1],[.91,1],[.94,0]]),off:1}}},
  inspect:{t:3.4,idle:3,f:u=>ACT.ar.inspect.f(u)}
 },
 rpg:{first:{t:.7,f:u=>ACT.pump.draw.f(u)},draw:{t:.6,f:u=>ACT.pump.draw.f(u)},
  reload:{cues:[['boltIn',.70]],f:u=>({g:K(u,[[0,Z6],[.18,[-.10,.02,.10,-10,26,-8]],[.50,[-.13,.03,.14,-16,34,-10]],[.70,[-.13,.03,.15,-15,34,-10]],[.74,[-.12,.03,.10,-10,30,-8]],[1,Z6]]),L:[[0,'sup'],[.06,'sup'],[.26,'pouch'],[.32,'pouch'],[.56,'rocket',.04],[.74,'rocket'],[1,'sup']],rocket:u<.30?[0]:u<.56?[2]:[1,K(u,[[.56,.16],[.70,0]])],off:1})}},
 throw:{first:{t:.5,f:u=>({g:K(u,[[0,[.03,-.22,.04,-30,0,20]],[1,Z6]]),L:[[0,'rest'],[1,'rest']]})},draw:{t:.4,f:u=>ACT.throw.first.f(u)},
  toss:{t:.62,f:u=>({g:K(u,[[0,Z6],[.16,[-.02,.03,.05,10,6,12]],[.30,[.02,.10,.16,46,-8,6]],[.44,[-.05,.10,-.17,-34,10,-14]],[.56,[-.07,-.10,-.10,-60,12,-20]],[.62,[.03,-.24,.04,-30,0,20]],[1,Z6]]),L:[[0,'rest'],[.10,'pin'],[.17,'pin'],[.26,'rest',-.05],[1,'rest']],pin:u>.16&&u<.6,gone:u>.40&&u<.6})}},
 // every blow lands at u=.36; c: what the head does (yaw, pitch, roll in degrees, a step forward in metres)
 knife:{first:{t:.62,f:(u,D)=>({g:K(u,kn(D,[[0,[.03,-.26,.05,-46,10,46]],[.42,[-.050,-.010,.02,46,58,20]],[.62,[-.030,-.020,.02,40,44,-44]],[1,B]]))})},draw:{t:.36,f:(u,D)=>({g:K(u,kn(D,[[0,[.03,-.26,.05,-40,10,40]],[.7,[-.012,-.030,.02,44,30,-26]],[1,B]]))})},
  stab:{t:.50,f:(u,D)=>({g:K(u,kn(D,[[0,B],[.21,[.030,-.030,.150,10,2,-34],pull],[.36,[-.098,.036,-.262,13,19,-58],hard],[.47,[-.102,.030,-.276,15,21,-26],pull],[.58,[-.098,.040,-.250,20,22,8]],[.74,[-.040,.000,-.060,26,20,-8],pull],[1,B]])),L:[[0,'rest'],[.20,'ward',0,pull],[.38,'grab',0,pull],[.58,'grab'],[1,'rest']],c:K(u,[[0,[0,0,0,0]],[.20,[-2.4,.4,.8,-.03]],[.37,[2.2,-1.4,-1.6,.10],hard],[.56,[1.6,-1.0,-1.0,.08]],[1,[0,0,0,0]]])})},
  slash:{t:.46,f:(u,D)=>({g:K(u,kn(D,[[0,B],[.20,[.085,.085,.060,38,-48,-58],pull],[.36,[-.110,.030,-.175,6,16,-84],hard],[.50,[-.300,-.055,-.085,-6,70,-98],pull],[.64,[-.300,-.090,-.050,2,66,-80]],[1,B]])),L:[[0,'rest'],[.22,'tuck'],[.70,'tuck'],[1,'rest']],c:K(u,[[0,[0,0,0,0]],[.20,[-3.2,.6,-1.0,-.01]],[.38,[2.6,-.6,1.6,.06],hard],[.55,[3.4,-.8,2.0,.05]],[1,[0,0,0,0]]])})},
  back:{t:.46,f:(u,D)=>({g:K(u,kn(D,[[0,B],[.21,[-.270,.030,.010,14,66,76],pull],[.36,[-.080,.030,-.180,6,6,88],hard],[.50,[.130,.010,-.070,2,-52,96],pull],[.62,[.140,-.030,-.040,10,-46,70]],[1,B]])),L:[[0,'rest'],[.22,'tuck'],[.62,'ward'],[1,'rest']],c:K(u,[[0,[0,0,0,0]],[.21,[3.4,.3,1.2,-.01]],[.38,[-2.6,-.6,-1.6,.06],hard],[.55,[-3.2,-.6,-1.8,.04]],[1,[0,0,0,0]]])})},
  over:{t:.62,f:(u,D)=>({g:K(u,kn(D,[[0,B],[.23,[-.020,.215,.110,82,10,-8],pull],[.36,[-.118,.045,-.215,-12,10,-10],hard],[.46,[-.124,-.060,-.230,-40,11,-10],pull],[.60,[-.120,-.050,-.215,-34,12,-4]],[.76,[-.060,-.030,-.050,14,18,-12]],[1,B]])),L:[[0,'rest'],[.22,'ward',0,pull],[.38,'grab',0,pull],[.60,'grab'],[1,'rest']],c:K(u,[[0,[0,0,0,0]],[.23,[-.8,2.6,.4,-.03]],[.40,[.8,-4.2,-.6,.10],hard],[.60,[.6,-3.0,-.4,.08]],[1,[0,0,0,0]]])})},
  chop:{t:.56,f:(u,D)=>({g:K(u,kn(D,[[0,B],[.22,[.095,.200,.070,72,-26,-26],pull],[.36,[-.105,.040,-.190,8,18,-46],hard],[.48,[-.250,-.150,-.090,-34,50,-62],pull],[.62,[-.250,-.170,-.060,-26,48,-56]],[1,B]])),L:[[0,'rest'],[.22,'tuck'],[.66,'tuck'],[1,'rest']],c:K(u,[[0,[0,0,0,0]],[.22,[-2.6,2.0,-1.0,-.02]],[.39,[2.2,-3.0,2.0,.08],hard],[.58,[2.6,-2.6,2.0,.06]],[1,[0,0,0,0]]])})},
  chopL:{t:.56,f:(u,D)=>({g:K(u,kn(D,[[0,B],[.22,[-.240,.160,.050,62,48,38],pull],[.36,[-.080,.040,-.190,8,2,46],hard],[.48,[.090,-.150,-.080,-32,-34,62],pull],[.62,[.095,-.165,-.050,-24,-30,52]],[1,B]])),L:[[0,'rest'],[.24,'tuck'],[.62,'ward'],[1,'rest']],c:K(u,[[0,[0,0,0,0]],[.22,[2.6,1.8,1.0,-.02]],[.39,[-2.2,-2.8,-2.0,.08],hard],[.58,[-2.6,-2.4,-2.0,.06]],[1,[0,0,0,0]]])})},
  rip:{t:.44,f:(u,D)=>({g:K(u,kn(D,[[0,B],[.20,[-.020,-.150,.030,-26,8,14],pull],[.36,[-.120,.030,-.215,22,12,6],hard],[.50,[-.110,.150,-.110,66,14,0],pull],[.64,[-.090,.130,-.070,64,18,-6]],[1,B]])),L:[[0,'rest'],[.20,'ward',0,pull],[.38,'grab',0,pull],[.54,'grab'],[1,'rest']],c:K(u,[[0,[0,0,0,0]],[.20,[-.6,-1.8,.4,-.02]],[.40,[.8,2.8,-.6,.08],hard],[1,[0,0,0,0]]])})},
  inspect:{t:2.8,idle:3,f:(u,D)=>({g:K(u,kn(D,[[0,B],[.22,[-.090,.020,.020,34,64,24]],[.42,[-.100,.034,.020,30,78,-36]],[.60,[-.090,.030,.010,58,60,-10]],[.78,[-.080,.020,.020,34,58,-30]],[1,B]]))})}},
 // boxing: L and R are the two hands; the off hand covers the chin
 fist:(()=>{const o={},G0=[0,0,0,0,0,0],ks=(t,a)=>K(t,a),
   blow=(H,st,c,g)=>{const me='guard'+H,ot='guard'+(H==='R'?'L':'R'),O=H==='R'?'L':'R';return u=>{const f={g:ks(u,g||[[0,G0],[1,G0]]),c:ks(u,c)};f[H]=[[0,me],...st.map(([t,n,l,e])=>[t,n==='guard'?me:n+H,l||0,e]),[1,me]];f[O]=[[0,ot],[1,ot]];return f}},
   cam=(y,p,r,z,w=.2)=>[[0,[0,0,0,0]],[w,[-y*.6,-p*.35,-r*.6,-.02]],[.37,[y,p,r,z],hard],[.55,[y*.8,p*.7,r*.8,z*.7]],[1,[0,0,0,0]]];
  for(const H of['L','R']){const k=H==='R'?1:-1;
   o['jab'+H]={t:.34,f:blow(H,[[.12,'cock',0,pull],[.24,'mid',0,hard],[.36,'jab',0,pull],[.42,'jab'],[.62,'mid'],[.99,'guard']],cam(1.4*k,-.5,-.8*k,.05,.12))};
   o['cross'+H]={t:.44,f:blow(H,[[.17,'cock',0,pull],[.27,'mid',0,hard],[.37,'jab',0,pull],[.44,'jab'],[.66,'mid'],[.99,'guard']],cam(3.0*k,-.9,-1.8*k,.09))};
   o['hook'+H]={t:.48,f:blow(H,[[.18,'hookA',0,pull],[.29,'hookB',0,hard],[.36,'hookC',0,x=>x],[.48,'hookD',0,pull],[.62,'hookD'],[.99,'guard']],cam(4.2*k,-.6,-2.6*k,.05))};
   o['upper'+H]={t:.50,f:blow(H,[[.19,'upA',0,pull],[.29,'upB',0,hard],[.36,'upC',0,x=>x],[.46,'upD',0,pull],[.58,'upD'],[.99,'guard']],[[0,[0,0,0,0]],[.19,[-1.2*k,-2.2,1.2*k,-.02]],[.38,[1.4*k,3.2,-1.2*k,.05],hard],[.56,[1.1*k,2.4,-1*k,.04]],[1,[0,0,0,0]]])};
   o['over'+H]={t:.56,f:blow(H,[[.19,'overA',0,pull],[.29,'overB',0,hard],[.36,'overC',0,x=>x],[.46,'overD',0,pull],[.60,'overD'],[.99,'guard']],cam(3.4*k,-3.4,-2.4*k,.10))}}
  // a kick: the arms fly out for balance while the body leans back
  o.kick={t:.7,f:u=>({g:G0,R:[[0,'guardR'],[.20,'cockR'],[.40,'flingR',0,pull],[.62,'flingR'],[1,'guardR']],L:[[0,'guardL'],[.20,'cockL'],[.40,'flingL',0,pull],[.62,'flingL'],[1,'guardL']],c:ks(u,[[0,[0,0,0,0]],[.20,[0,-2.0,0,-.05]],[.37,[0,-7.5,1.6,.02],hard],[.58,[0,-6.0,1.2,.02]],[1,[0,0,0,0]]])})};
  o.dodge={t:.5,f:u=>({g:G0,R:[[0,'guardR'],[1,'guardR']],L:[[0,'guardL'],[1,'guardL']],c:ks(u,[[0,[0,0,0,0]],[.30,[0,-1.0,7,-.10],pull],[.62,[0,-.6,4,-.06]],[1,[0,0,0,0]]])})};
  o.first=o.draw={t:.30,f:()=>({g:G0})};
  return o})()
};
// the AK rocks its magazine and is racked over the top; the MP5 is slapped shut; the Uzi feeds through its grip
ACT.ak={...ACT.ar,
 reload:{cues:[['akOut',.18],['akIn',.655]],f:u=>{const o=ACT.ar.reload.f(u);o.rock=K(u,[[.17,0],[.24,1],[.25,0],[.55,0],[.60,1],[.675,0]]);return o}},
 empty:{k:1.22,cues:[['akOut',.15],['akIn',.515],['rack',.80]],f:u=>{const o=ACT.ar.empty.f(u);o.charge=0;o.L=[[0,'sup'],[.12,'mag'],[.17,'mag'],[.27,'pouch'],[.30,'pouch'],[.44,'mag'],[.55,'mag'],[.72,'rack',.09],[.79,'rack'],[.835,'rackBack'],[1,'sup']];o.mag=u<.14?[1,0]:u<.19?[1,K(u,[[.14,0],[.19,.09,snap]])]:u<.44?[2]:[1,K(u,[[.44,.10],[.525,0,snap]])];delete o.drop;o.rock=K(u,[[.13,0],[.19,1],[.20,0],[.40,0],[.44,1],[.525,0]]);o.bolt=K(u,[[.725,0],[.79,1],[.805,1],[.83,0,snap]]);o.g=o.g.map((x,i)=>x+(i===5?K(u,[[.56,0],[.70,14],[.84,12],[1,0]]):0));return o}},
 first:{t:1.1,cues:[['rack',.60]],f:u=>{const o=ACT.ar.first.f(u);o.g=o.g.map((x,i)=>x+(i===5?K(u,[[.2,0],[.42,12],[.66,10],[1,0]]):0));return o}}};
ACT.mp5={...ACT.ar,
 empty:{k:1.22,cues:[['boltOut',.12],['mag9Out',.30],['mag9In',.655],['rack',.835]],f:u=>({g:K(u,[[0,Z6],[.10,[-.012,.014,.03,5,-4,14]],[.17,[-.012,.010,.05,2,-5,16]],[.28,[-.030,.030,.045,12,10,-16]],[.46,[-.030,.040,.045,14,11,-20]],[.62,[-.030,.034,.045,11,10,-15]],[.665,[-.030,.050,.040,16,10,-12]],[.78,[-.012,.016,.02,6,-3,10]],[.825,[-.012,-.006,.02,-3,-3,13]],[1,Z6]]),
   L:[[0,'sup'],[.08,'rack',.03],[.15,'rack'],[.20,'rack'],[.28,'mag'],[.33,'mag'],[.43,'pouch'],[.45,'pouch'],[.58,'mag'],[.68,'mag'],[.785,'slapUp',.02],[.83,'slap'],[1,'sup']],charge:K(u,[[.09,0],[.155,1],[.82,1],[.845,0,snap]]),bolt:u<.82?1:0,mag:u<.29?[1,0]:u<.35?[1,K(u,[[.29,0],[.35,.10,snap]])]:u<.58?[2]:[1,K(u,[[.58,.10],[.665,0,snap]])],off:u>.03&&u<.97})},
 reload:{...ACT.ar.reload,cues:[['mag9Out',.20],['mag9In',.665]]},
 first:{t:1.05,cues:[['rack',.56]],f:u=>({g:K(u,[[0,[.02,-.30,.05,-46,-16,30]],[.34,[-.010,.012,.03,5,-3,12]],[.50,[-.010,.008,.055,1,-4,15]],[.60,[-.010,.012,.02,5,-3,9]],[1,Z6]]),L:[[0,'pouch'],[.10,'pouch'],[.36,'rack',.03],[.56,'rack'],[1,'sup']],charge:K(u,[[.38,0],[.50,1],[.54,1],[.58,0,snap]]),bolt:K(u,[[.38,0],[.50,1],[.54,1],[.58,0,snap]]),off:u<.92})}};
ACT.uzi={reload:ACT.pistol.reload,empty:{...ACT.pistol.empty,f:u=>{const o=ACT.pistol.empty.f(u);o.bolt=K(u,[[.74,0],[.785,1],[.80,1],[.825,0,snap]]);delete o.slide;return o}},
 first:{...ACT.pistol.first,f:u=>{const o=ACT.pistol.first.f(u);o.bolt=o.slide;delete o.slide;return o}},draw:ACT.ar.draw,magcheck:ACT.pistol.magcheck,inspect:ACT.ar.inspect};
// shells one at a time: n of them, a pump to finish if the gun ran dry
const shells=(n,dry)=>({cues:Array.from({length:n},(_,i)=>['shell',.13+(i+.62)*.70/n]).concat(dry?[['rack',.90]]:[]),f:u=>{const L=[[0,'sup'],[.06,'sup']],w=.70/n,i=cl(Math.floor((u-.13)/w),0,n-1),x=(u-.13)/w-i;
  for(let k=0;k<n;k++){const a=.13+k*w;L.push([a+w*.10,'pouch'],[a+w*.16,'pouch'],[a+w*.56,'load'],[a+w*.68,'loadIn'],[a+w*.80,'load'])}L.push([.94,'sup'],[1,'sup']);
  const b=u>.13&&u<.83?Math.exp(-(((x-.66)/.07)**2)):0;return{g:K(u,[[0,Z6],[.12,[-.036,.050,.045,15,12,-26]],[.82,[-.036,.050,.045,15,12,-26]],[.88,[-.014,.018,.03,7,4,-6]],[.92,[-.014,.012,.05,2,3,-6]],[1,Z6]]).map((v,j)=>v+b*[0,.010,0,2.4,0,0][j]),L,shell:u>.13&&u<.83&&x>.13&&x<.68?[1,cl((x-.56)/.12)]:0,pump:dry?K(u,[[.86,0],[.905,1],[.92,1],[.955,0]]):0,off:u>.03&&u<.97}}});

// ---- the rig: one per game. root: the arms; use(gun, D, key) when a gun is picked up; pose() every frame
class Rig{
  constructor(root,scene){this.root=root;this.scene=scene;root.scale.setScalar(SC);root.position.set(0,0,0);root.quaternion.identity();root.updateMatrixWorld(true);this.R=new Hand(root,'R');this.L=new Hand(root,'L');this.ok=this.R.ok&&this.L.ok;this.cache=new Map;this.act=null;this.seen=new Set;this.free=[];this.last=null;this.bl=0;this.idle=0;this.next=9;this.flip=Qt().setFromAxisAngle(V(0,1,0),Math.PI)}
  use(gun,D,key){
    if(this.gun===gun&&this.key===key)return;this.gun=gun;this.D=D;this.key=key;if(!this.cache.has(key))this.cache.set(key,places(D,this.R,this.L));this.P=this.cache.get(key);this.n={};
    gun.traverse(o=>{if(o.name.startsWith('g_'))this.n[o.name.slice(2)]={o,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}});this.last=null;this.locked=false;this.act=null;this.pumpT=9;this.shotT=9;this.toss=9}
  has(n){return !!ACT[this.D?.kind]?.[n]}
  play(n,dur,o){let a=n==='shells'?shells(o?.n||4,o?.dry):ACT[this.D.kind]?.[n];if(!a)return false;this.from=this.last;this.bl=this.from?.12:0;this.act={n,a,t:0,d:dur||a.t||1,fired:new Set};this.idle=0;return true}
  stop(q=.14){if(!this.act)return;this.from=this.last;this.bl=q;this.act=null;this.idle=0}
  draw(first){this.play(first&&this.has('first')?'first':'draw')}
  shot(empty){this.shotT=0;this.locked=!!empty&&this.D.kind==='pistol';if(this.act&&this.act.a.idle)this.stop(.05);this.idle=0}
  cycle(){this.pumpT=0;this.idle=0}
  // where a hand stop is now, in the camera's frame. G: the gun's place in the camera's frame; m: the parts' offsets
  stop_(H,name,G,m,o){let P=this.P,w,dx=null;
    if(name==='rackBack'){w=P.rack;dx=V(.012,.022,.022)}else if(name==='loadUp'){w=P.load;dx=V(.02,.02,-.05)}else if(name==='loadIn'){w=P.load;dx=V(0,.012,.030)}else if(name==='slapUp'){w=P.slap;dx=V(.01,.05,0)}else if(name==='low'){w=P.pouch;dx=V(.02,.13,-.06)}else w=P[name]||P.sup||P.rest;if((name==='rest'||name==='guardL'||name==='guardR')){const k=D9(this.gd??0),A=name==='rest'?P.low:P['low'+name[5]],Bq=name==='rest'?P.ward:P[name];if(A&&Bq)w=k<=0?A:k>=1?Bq:{...Bq,...mixH(A,Bq,k,0)};const rn=this.rn;if(rn?.w>.01&&P['run'+name[5]]){const h=P['run'+name[5]],z8=Math.sin(rn.ph)*(name[5]==='R'?1:-1);w={fr:'gun',...mixH(w,{...h,p:h.p.clone().add(V(0,.085*z8,-.075*z8))},D9(rn.w),0)}}}
    const p=w.p.clone(),q=w.q.clone(),pole=w.pole||(H===this.R?PR:PL);if(w.fr==='cam'){if(dx)p.add(dx);return{p,q,f:w.f,pole}}
    const f=m[w.fr];if(f){if(f.piv){p.sub(f.piv).applyQuaternion(f.q).add(f.piv);q.premultiply(f.q)}if(f.d)p.add(f.d)}if(dx)p.add(dx);
    return{p:p.applyQuaternion(G.q).add(G.p),q:q.premultiply(G.q),f:w.f,pole}}
  chain(H,k,u,G,m){let i=0;while(i<k.length-1&&u>=k[i+1][0])i++;const A=this.stop_(H,k[i][1],G,m);if(i===k.length-1||k[i][1]===k[i+1][1])return A;const B=this.stop_(H,k[i+1][1],G,m),x=(k[i+1][3]||mj)((u-k[i][0])/(k[i+1][0]-k[i][0]));return mixH(A,B,x,k[i+1][2]||0)}
  // the gun's own movement this frame, before it is placed: {g, spin}; then pose() with where it ended up
  step(dt,o){this.dt=dt;const a=this.act;let u=0;if(a){let da=dt;if(this.hs>0){this.hs-=dt;da*=.1}if(a.at===undefined)a.t+=da;u=a.t/a.d;if(u>=1){this.from=null;this.act=null;this.idle=0;u=1}}this.u=u;this.f=a?a.a.f(cl(u),this.D):{};this.shotT+=dt;this.pumpT+=dt;
    if(a&&o?.cue){for(const c of a.a.cues||this.f.cue||[])if(u>=c[1]&&!a.fired.has(c)&&!a.fired.has(c[0]+c[1])){a.fired.add(c[0]+c[1]);if(a.a.idle||a.n==='first')o.cue(c[0])}}
    // now and then, standing about, a look at the gun
    if(!this.act&&o?.still&&this.D){this.idle+=dt;if(this.idle>this.next){const t=ACT[this.D.kind],c=Object.keys(t).filter(k=>t[k].idle&&!(k==='magcheck'&&!this.P.mag)),tot=c.reduce((s,k)=>s+t[k].idle,0);let r=Math.random()*tot,pick=c[0];for(const k of c){r-=t[k].idle;if(r<=0){pick=k;break}}if(pick)this.play(pick);this.idle=0;this.next=11+Math.random()*12}}else if(!o?.still)this.idle=0;
    const g=(this.f.g||(this.D?.kind==='knife'?KB[this.D.k9||'']:Z6)).slice();
    // the pump and the bolt after a shot move the gun a little too
    const k=this.D?.kind;if(k==='pump'&&this.pumpT<.55){const x=this.pumpT/.55,b=Math.exp(-(((x-.42)/.16)**2)),c=Math.exp(-(((x-.72)/.12)**2));g[2]+=b*.022;g[3]+=b*-2.2+c*2.6;g[5]+=-b*3}
    if(k==='bolt'&&this.pumpT<.95){const x=this.pumpT/.95,b=cl(Math.min((x-.12)/.16,(.92-x)/.16));g[3]+=mj(b)*2;g[5]+=mj(b)*7;g[2]-=mj(b)*.09;g[0]-=mj(b)*.02;g[2]+=Math.exp(-(((x-.45)/.1)**2))*.014}
    this.o={g,spin:this.f.spin||0};
    if(this.bl>0&&this.from){this.x=(this.x_=(this.x_??0)+dt/this.bl);if(this.x>=1){this.bl=0;this.from=null;this.x_=0}else{const y=mj(this.x),F=this.from.g;this.o.g=g.map((v,i)=>F[i]+(v-F[i])*y);this.o.spin*=y}}else this.x_=0;
    return this.o}
  parts(gunW){const f=this.f,D=this.D,n=this.n,s=D.scale,m={},set=(k,fn)=>{const x=n[k];if(!x)return;x.o.position.copy(x.p);x.o.quaternion.copy(x.q);x.o.visible=true;fn?.(x.o,x)};
    const t=this.shotT,cyc=t<.034?t/.034:t<.105?1-(t-.034)/.071:0;
    let sl=f.slide??(this.locked?.93:cyc),bo=f.bolt??(D.kind==='bolt'?0:cyc),ch=f.charge||0,pu=f.pump||0,op=f.open||0,li=f.lift||0;
    if(D.kind==='ar'&&this.lockB&&f.bolt===undefined)bo=1;
    if(D.kind==='pump'&&this.pumpT<.55&&!f.pump){const x=this.pumpT/.55;pu=K(x,[[.14,0],[.42,1],[.50,1],[.78,0]])}
    if(D.kind==='bolt'&&this.pumpT<.95&&f.bolt===undefined){const x=this.pumpT/.95;bo=K(x,[[.32,0],[.46,1],[.52,1],[.68,0]]);li=K(x,[[.22,0],[.32,1],[.68,1],[.78,0]])}
    if(D.kind==='pump')bo=pu;
    const z=(k,v,tr)=>{const d=v*(tr||0);set(k,o=>{o.position.z-=d});m[k]={d:V(0,0,-d*s)};return d};
    if(n.slide){z('slide',sl,D.slide);if(n.barrel)set('barrel',o=>{const d=Math.min(sl*D.slide,.004/s);o.position.z-=d;o.position.y-=d*.35})}
    if(n.bolt){z('bolt',bo,D.bolt);if(D.kind==='bolt'){const q=Qt().setFromAxisAngle(V(0,0,1),-li*62*D2);n.bolt.o.quaternion.premultiply(q);m.bolt.piv=V();m.bolt.q=q}}
    if(n.charge)z('charge',ch,D.charge);if(n.pump)z('pump',pu,D.pump);
    if(n.hammer)set('hammer',o=>{const back=sl>.12?1:t<.02?0:(this.D.kind==='pistol'?1:0);o.quaternion.premultiply(Qt().setFromAxisAngle(V(1,0,0),(back?1:0)*(D.hammer||0)*D2*(this.cocked===false?0:1)*.62))});
    if(n.trigger)set('trigger',o=>{const p=t<.07?1-t/.07:this.pull||0;o.quaternion.premultiply(Qt().setFromAxisAngle(V(1,0,0),p*.26))});
    if(n.barrels){const q=Qt().setFromAxisAngle(V(1,0,0),op*(D.open||30)*D2),x=n.barrels,pv=x.p.clone().multiplyScalar(s);set('barrels',o=>o.quaternion.premultiply(q));m.barrels={piv:pv,q};const sh=f.sh||[1,1];for(const[i,k]of['shellA','shellB'].entries())set(k,o=>{const r=x.p,v=n[k].p.clone().sub(r).applyQuaternion(q).add(r);o.position.copy(v);o.quaternion.premultiply(q);o.visible=!!sh[i]})}
    if(n.pin)set('pin',o=>o.visible=!f.pin);if(n.lever)set('lever',o=>o.visible=!f.gone);if(D.kind==='throw')n.gun.o.visible=!f.gone,n.pin&&f.gone&&(n.pin.o.visible=false);
    // the magazine: in the gun (some way out), in the hand, or gone
    for(const k of['mag','rocket'])if(n[k]){const a=f[k]||[k==='rocket'&&this.spent?0:1,0],A=k==='mag'?V(...D.mag.ax):V(0,0,1);set(k,o=>{o.visible=a[0]>0;const d=A.clone().multiplyScalar((a[1]||0)/s);o.position.add(d);m[k]={d:d.multiplyScalar(s)};if(k==='mag'&&f.rock){const q=Qt().setFromAxisAngle(V(1,0,0),-f.rock*.34);o.quaternion.premultiply(q);m.mag.piv=V(...D.mag.top).multiplyScalar(s);m.mag.q=q}});if(a[0]===2)m['hold_'+k]=1}
    if(n.shell){const a=f.shell;set('shell',o=>o.visible=!!a);if(a)m.shell=a}
    return m}
  // G: {p,q} of the gun in the camera's frame (after every spring); cam: the camera's world place
  pose(cam,G){
    const f=this.f,m=this.parts(),D=this.D,rt=this.root,fl=this.flip;rt.visible=true;
    const spin=this.o.spin,H0={p:G.p.clone(),q:G.q.clone()};
    let Rk=f.R,uu=cl(this.u);if(D.kind==='bolt'&&!f.R&&this.pumpT<.95){Rk=[[0,'grip'],[.06,'grip'],[.20,'rackR'],[.80,'rackR'],[.98,'grip'],[1,'grip']];uu=this.pumpT/.95}
    const fist=D.kind==='fist';let r=Rk?this.chain(this.R,Rk,uu,H0,m):this.stop_(this.R,fist?'guardR':(this.offT||0)>.5||f.off?'gripOff':'grip',H0,m);if(!r.f)r=this.stop_(this.R,'grip',H0,m);
    if(f.open&&D.kind==='pistol')r={...r,f:r.f.map((a,i)=>i?a.map((x,j)=>x*(1-.75*f.open)):a)};
    let l=null;if(this.P.sup||this.P.rest)l=f.L?this.chain(this.L,f.L,cl(this.u),H0,m):this.stop_(this.L,fist?'guardL':this.P.sup?'sup':'rest',H0,m);
    // fade from where the hands were when the last action was cut short
    if(this.bl>0&&this.from){const y=mj(this.x);const F=this.from;if(F.r)r=mixH(F.r,r,y,0);if(l&&F.l)l=mixH(F.l,l,y,0)}
    // the trigger finger moves smoothly on and off
    if(this.lf)r.f=[this.lf.map((x,i)=>x+(r.f[0][i]-x)*Math.min(1,this.dt*22)),...r.f.slice(1)];this.lf=r.f[0];
    this.last={g:this.o.g,r,l};
    const SH=S9[D.kind]||S0;rt.quaternion.copy(cam.q).multiply(fl);rt.position.copy(SH).applyQuaternion(cam.q).add(cam.p);
    const put=(H,h,pole)=>{const s=H.seat(h.p,h.q),toR=v=>v.sub(SH).applyQuaternion(fl);H.arm(toR(s.w),fl.clone().multiply(s.h),pole.clone().applyQuaternion(fl));H.fingers(h.f)};
    put(this.R,r,r.pole||PR);if(l)put(this.L,l,l.pole||PL);else put(this.L,{p:V(-.2,-.6,-.1),q:basis(V(0,0,-1),V(1,0,0)),f:P0},PL);
    // a magazine, rocket or shell carried by the left hand
    const hold=(k,w)=>{const x=this.n[k];if(!x||!l)return;const inv=w.q.clone().invert(),q=l.q.clone().multiply(inv),p=x.p.clone().multiplyScalar(D.scale).sub(w.p).applyQuaternion(q).add(l.p);x.o.position.copy(p.sub(G.p).applyQuaternion(G.q.clone().invert())).divideScalar(D.scale);x.o.quaternion.copy(G.q).invert().multiply(q).multiply(x.q)};
    if(m.hold_mag)hold('mag',this.P.mag);if(m.hold_rocket)hold('rocket',this.P.rocket);
    if(m.shell&&l){const x=this.n.shell,q=l.q.clone().multiply(this.P.load.q.clone().invert()),a=V(...D.load).multiplyScalar(D.scale).add(V(0,.0,-.004)).sub(this.P.load.p).applyQuaternion(q).add(l.p);x.o.position.copy(a.sub(G.p).applyQuaternion(G.q.clone().invert())).divideScalar(D.scale);x.o.quaternion.copy(x.q).premultiply(Qt().setFromAxisAngle(V(1,0,0),-.35*(1-m.shell[1])));x.o.visible=m.shell[1]<.98}
    // the spin round the trigger finger
    if(spin&&D.trigger){const pv=V(...D.trigger).multiplyScalar(D.scale).add(V(0,-.012,.010)),q=Qt().setFromAxisAngle(V(1,0,0),spin*D2);G.p.add(pv.clone().applyQuaternion(G.q));G.q.multiply(q);G.p.sub(pv.applyQuaternion(G.q))}
    rt.updateMatrixWorld(true)}
  // a dropped magazine or an empty case leaves on its own; call after the gun's world place is set
  events(ground,spawn){const a=this.act;if(!a)return;const f=this.f;if(f.drop&&this.u>=f.drop&&!a.fired.has('drop')){a.fired.add('drop');const x=this.n.mag;if(x)spawn('mag',x.o,f.fling?1:0)}if(f.eject&&this.u>=f.eject&&!a.fired.has('eject')){a.fired.add('eject');spawn('shells',this.n.shellA?.o,1);spawn('shells',this.n.shellB?.o,1)}}
  hide(){this.root.visible=false}
}
const PH=V(-1,-.12,.05),S0=V(0,-.215,.02),S9={fist:V(0,-.345,.075),knife:V(0,-.275,.04)},PR=V(.62,-.78,.25),PL=V(-.55,-.82,.12),P0=[0,1,2,3,4].map(()=>[0,.5,.5,.3]);
const D9=x=>mj(x);
function mixH(A,B,x,lift){const p=A.p.clone().lerp(B.p,x);if(lift)p.y+=Math.sin(Math.PI*x)*lift;return{p,pole:(A.pole||PL).clone().lerp(B.pole||PL,x),q:A.q.clone().slerp(B.q,x),f:A.f.map((a,i)=>a.map((v,j)=>v+(B.f[i][j]-v)*x))}}
return{Rig,ACT,places,shells,basis,Hand,K}}
