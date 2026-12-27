/* anim87: sculpted animals. One small file holds every shape (near and far); a skinning shader gives them real joints: feet stay where they
   are put down, necks reach the grass, wings bend at the wrist. Fur is drawn as strands, close by also as layers of hair. */
var AN87=null,AN87P=null;
function load87(){return AN87P||(AN87P=fetch("animals/animals.bin").then(r=>{if(!r.ok)throw Error("animals "+r.status);return r.arrayBuffer()}).then(b=>{const n=new DataView(b).getUint32(4,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,n)));AN87={h,b:new Uint8Array(b),o:8+n};for(const k in h)meta87(k,h[k]);return AN87}).catch(e=>(console.warn("animals",e),null)))}
const SMALL87=new Set(["robin","blackbird","bluetit","sparrow","starling","swift","swallow"]),LONG87=new Set(["swan","canada","greylag","egyptian","grebe","mallard","tufted","coot","moorhen"]),HOOF87=new Set(["cow","horse","sheep","roe","muntjac"]),CURL87=new Set(["cat","fox","badger","rat","mouse"]);
function meta87(k,m){const J=m.J,q=m.q,o=e6[k]&&e6[k].o;m.name=k;m.hipY=J[3][0];m.hipZ=J[3][1];m.shY=J[1][0];m.shZ=J[1][1];m.hoof=HOOF87.has(k);m.dog=k.startsWith("dog_");m.sit=m.dog||k==="cat"||k==="fox"||k==="squirrel";m.small=SMALL87.has(k);
 if(o&&m.k!=="m"||k==="hedgehog"||k==="seal"){if(o){o.leg=Math.max(.004,(m.by-m.r)*q);o.R=m.r*q;o.W=Math.max(m.w*q*.95,o.R*.6);o.col=[(J[5][1]*.35+J[5][3]*.65)*q,(J[5][0]*.35+J[5][2]*.65)*q]}}
 // neck angles that bring the mouth to the ground; what the bend cannot reach, the neck gives by stretching
 const n=J[5],nose=m.nose,rest=Math.atan2(nose[1]-n[4],nose[0]-n[5]),Y=(z,y,a)=>z*Math.sin(a)+y*Math.cos(a);
 m.reach=(phi,ty,dir,goal,max,ms)=>{let best=null;for(let a=-.15;a>=-max;a-=.05){const v=Y(n[3]-n[1],n[2]-n[0],phi+a)+Y(n[5]-n[3],n[4]-n[2],phi+2*a),y=Y(n[1],n[0],phi)+ty+Y(nose[0]-n[5],nose[1]-n[4],dir-rest);if(v>-.02)continue;const s=(goal-y)/v-1;if(s<-.02)break;const c=s*1.1-a*.45;if(!best||c<best[3])best=[a,dir-rest-phi-2*a,Math.min(ms,Math.max(0,s)),c];if(s<.06)break}return best||[-.6,0,0,0]};
 m.gz=m.k==="b"?m.reach(-.42,-.02,-.95,.004,1.3,.4):m.reach(-.12,-.035,m.hoof?-1.2:-.8,.016,1.05,.6);m.nk=Math.atan2(n[4]-n[0],n[5]-n[1]);m.bp=m.pitch||0;m.S0=0}
function shape87(k,l){const A=AN87,h=A.h[k],[o,nv,ni]=h.m[l],b=A.b;let p=A.o+o;const I=new Int16Array(nv*12),N=new Int8Array(nv*8),U=new Uint8Array(nv*12);
 for(let a=0;a<3;a++){let c=0;for(let i=0;i<nv;i++){const z=b[p+i]|b[p+nv+i]<<8;c+=(z>>1)^-(z&1);I[i*12+a]=Math.round(c*8.0017)}p+=nv*2}
 const col=()=>{const r=new Uint8Array(nv);let c=0;for(let i=0;i<nv;i++)r[i]=c=(c+b[p+i])&255;p+=nv;return r},s=[];for(let i=0;i<16;i++)s.push(col());
 const oct=(x,y,at)=>{for(let i=0;i<nv;i++){let a=(x[i]<<24>>24)/63,c=(y[i]<<24>>24)/63,z=1-Math.abs(a)-Math.abs(c);if(z<0){const t=(1-Math.abs(c))*(a<0?-1:1);c=(1-Math.abs(a))*(c<0?-1:1);a=t}const m=127/(Math.hypot(a,c,z)||1);N[i*8+at]=Math.round(a*m);N[i*8+at+1]=Math.round(c*m);N[i*8+at+2]=Math.round(z*m)}};oct(s[0],s[1],0);oct(s[2],s[3],4);
 const J=h.J,Q=v=>Math.max(-32767,Math.min(32767,Math.round(v*32767))),zy=a=>[a[1],a[0],a[3],a[2],a[5],a[4],a[7],a[6]].map(Q),leg=zy(J[1]),hind=zy(J[3]),nk=zy(J[5]),tl=zy(J[6]),wg=J[7]?[...J[7],...J[8],0,0].map(Q):leg,jt=[leg,leg,leg,hind,hind,nk,tl,wg,wg,leg,leg,tl],kind=h.k==="b"?1:k==="seal"?2:k==="sheep"?3:k==="nest"?4:k==="bat"?5:0;
 for(let i=0;i<nv;i++){const pt=s[4][i],j=jt[pt]||leg;for(let a=0;a<8;a++)I[i*12+4+a]=j[a];N[i*8+7]=pt*8;const u=i*12;for(let a=0;a<4;a++){U[u+a]=Math.round(s[5+a][i]*255/31);U[u+4+a]=Math.round(s[9+a][i]*255/63)}U[u+8]=Math.round(s[13][i]*255/63);U[u+9]=Math.round(s[14][i]*255/63);U[u+10]=Math.round(s[15][i]*255/31);U[u+11]=kind*51}
 const X=new Uint16Array(ni),t=ni/3;let hw=0;for(let i=0;i<t;i++)for(let a=0;a<3;a++){const z=b[p+a*t*2+i]|b[p+a*t*2+t+i]<<8,f=hw-z;X[i*3+a]=f;f>=hw&&(hw=f+1)}
 const g=new io,i1b=new Nh(I,12),i2=new Nh(N,8),i3=new Nh(U,12),at=(n,b,o)=>g.setAttribute(n,new Gr(b,4,o,true));at("position",i1b,0);at("aJ",i1b,4);at("aK",i1b,8);at("normal",i2,0);at("aF",i2,4);at("aW",i3,0);at("aC",i3,4);at("aS",i3,8);g.setIndex(new es(X,1));return g}
function mat87(shell){
 const M=new vt({roughness:.8,metalness:0,side:Ot}),J1=Te("aJ","vec4"),J2=Te("aK","vec4"),W=Te("aW","vec4"),CW=Te("aC","vec4"),S=Te("aS","vec4"),F=Te("aF","vec4"),ip=Te("iPos","vec4"),ia=Te("iAnim","vec4"),iq=Te("iPose","vec4"),ir=Te("iPos2","vec4"),il=Te("iLeg","vec4"),im=Te("iMisc","vec4"),ic=Te("iCol","vec4"),iv=Te("iVar","vec4"),
  vN=Jn("vec3","v87n"),vA=Jn("vec4","v87a"),vP=Jn("vec4","v87p"),vF=Jn("vec4","v87f"),vT=Jn("vec4","v87t"),vK=Jn("vec4","v87k"),
  cis=a=>It(Je(a),kt(a)),rot=(v,c)=>It(c.x.mul(v.x).sub(c.y.mul(v.y)),c.y.mul(v.x).add(c.x.mul(v.y))),div=(n,r)=>It(n.x.mul(r.x).add(n.y.mul(r.y)),n.y.mul(r.x).sub(n.x.mul(r.y))).div($t(r,r).max(1e-8)),rz=(p,a)=>KP(p,a),PI=Math.PI;
 M.positionNode=Ue(()=>{
  const seed=Dt(iv.z),str=le(iv.z.add(.001)).div(100),v=Qs.toVar(),n=i1.toVar(),pt=le(F.w.mul(15.875).add(.5)).toVar(),sc=ia.w,rb=cis(iq.x).toVar(),Tb=It(iq.z,iq.y),B=x=>rot(x,rb).add(Tb),x=v.x.toVar(),yw=z(0).toVar(),fly=im.z,w0=z(1).sub(W.x.add(W.y).add(W.z).add(W.w)).max(0),j0=J1.xy,j1=J1.zw,j2=J2.xy,j3=J2.zw;
  vP.assign(ke(v.mul(sc),S.z));
  const c0=$7(ic.x),c1=$7(ic.y),c2=$7(ic.z),c3=$7(ic.w),c4=$7(iv.x),pn=iv.y.mod(8).toVar(),sh=le(iv.y.div(8)),col=c0.toVar();col.assign(Q(col,c1,CW.x));col.assign(Q(col,c2,CW.y));col.assign(Q(col,c3,CW.z));col.assign(Q(col,c4,CW.w));
  vA.assign(ke(col,S.x));vF.assign(ke(F.xyz.mul(Gs(z(.9).div(sc),.6,4)),S.y));vK.assign(ke(S.w.mul(5).add(.25).add(sh.mul(8)),z(1).sub(CW.x.add(CW.y).add(CW.z).add(CW.w)).max(0),seed,shell?Dt(iv.w):iv.w));
  vT.assign(ke(ge(pn.lessThan(1.5),c1,ge(pn.lessThan(2.5),c0.mul(.46),ge(pn.lessThan(3.5),c4,ge(pn.lessThan(4.5),c0.mul(.42),ge(pn.lessThan(5.5),c3.mul(.55).add(c1.mul(.45)),c2))))),pn.add(.25)));
  const q=It(v.z,v.y).toVar(),o=B(q).toVar(),R=rb.toVar();
  // legs: the foot follows the step, hip-knee-hock is solved to fit
  _s(pt.greaterThan(.5).and(pt.lessThan(4.5)),()=>{
   const hind=V(2.5,pt),right=z(1).sub(pt.mod(2)),ty=ia.z,bip=V(2.5,ty),hl=yt(hind,bip).toVar(),g=ia.y,
    off=ge(ty.lessThan(.5),Q(z(.25),z(0),hind).add(right.mul(.5)),ge(ty.lessThan(1.5),Q(right,z(1).sub(right),hind).mul(.5),ge(ty.lessThan(2.5),Q(z(.45),z(0),hind).add(right.mul(.09)),right.mul(.5).mul(V(ty,3.2))))),
    du=ge(ty.lessThan(.5),z(.62),ge(ty.lessThan(1.5),z(.47),ge(ty.lessThan(2.5),z(.34),z(.6)))).toVar(),u=Dt(ia.x.div(2*PI).add(off)).toVar(),sta=V(u,du),s2=Gs(u.sub(du).div(z(1).sub(du)),0,1).toVar(),Lh=j0.y,A=Ve(il.w.mul(du).mul(.5),Lh.mul(.6)),
    zf=Q(Q(A.negate(),A,K(0,1,s2)),Q(A,A.negate(),u.div(du)),sta).mul(g).toVar(),arc=kt(s2.mul(PI)).mul(z(1).sub(sta)).mul(g).toVar(),lift=arc.mul(Lh).mul(ge(ty.lessThan(.5),z(.10),ge(ty.lessThan(1.5),z(.15),z(.20)))),
    ps=zf.div(Lh).mul(Q(z(.95),z(.7),hl)).sub(arc.mul(Q(z(1.25),z(.75),hl)).mul(z(1.2).sub(s2.mul(.6)))),pp=j3.add(It(zf,lift)),h=B(j0).toVar(),k0=pp.add(rot(j2.sub(j3),cis(ps))),
    fo=ge(hind.greaterThan(.5),il.y,il.x).toVar(),fa=Rt(fo).min(1).toVar(),tk=yt(fly,Gs(Rt(fo).sub(1),0,1)).toVar(),fs=ge(fo.lessThan(0),z(-1),z(1)),a1=j1.sub(j0).toVar(),a2=j2.sub(j1).toVar(),l1=fe(a1).toVar(),l2=fe(a2).toVar(),zc=l2.mul(ge(hl.greaterThan(.5),z(-.10),ge(fo.greaterThan(0),z(.92),z(.30)))),
    kf=Q(It(h.x.add(zc),j3.y.mul(1.15)),h.add(Q(It(l1.mul(.55),l1.add(l2).mul(-.42)),It(l1.add(l2).mul(-.52),l1.add(l2).mul(-.13)),yt(fly,hl))),tk),pf=fs.mul(PI/2),ps2=Q(ps,pf,fa),k1=Q(k0,kf,fa),d=k1.sub(h).toVar(),D0=fe(d).max(1e-4),D=Gs(D0,Rt(l1.sub(l2)).add(l1.mul(.06)),l1.add(l2).mul(.9995)).toVar(),dr=d.div(D0).toVar(),k2=h.add(dr.mul(D)).toVar(),
    ca=l1.mul(l1).add(D.mul(D)).sub(l2.mul(l2)).div(l1.mul(D).mul(2).max(1e-6)).toVar(),hh=l1.mul(pa(yt(z(1).sub(ca.mul(ca)),0))),b_=j2.sub(j0),bend=ge(b_.x.mul(a1.y).sub(b_.y.mul(a1.x)).lessThan(0),z(-1),z(1)),e=h.add(dr.mul(l1.mul(ca))).add(It(dr.y.negate(),dr.x).mul(hh.mul(bend))).toVar(),
    r1=div(e.sub(h),a1).toVar(),r2=div(k2.sub(e),a2).toVar(),r3=cis(ps2).toVar(),p2=k2.add(rot(j3.sub(j2),r3)),r4=cis(Q(arc.mul(-1.05),ge(fo.greaterThan(0),z(0),pf.mul(.9)),fa)).toVar();
   o.assign(o.mul(w0).add(h.add(rot(q.sub(j0),r1)).mul(W.x)).add(e.add(rot(q.sub(j1),r2)).mul(W.y)).add(k2.add(rot(q.sub(j2),r3)).mul(W.z)).add(p2.add(rot(q.sub(j3),r4)).mul(W.w)));
   R.assign(rb.mul(w0).add(r1.mul(W.x)).add(r2.mul(W.y)).add(r3.mul(W.z)).add(r4.mul(W.w)))});
  // neck, head and jaw; tail
  _s(pt.greaterThan(4.5).and(pt.lessThan(6.5)).or(pt.greaterThan(10.5)),()=>{
   const nk=pt.lessThan(5.5),a=ge(nk,iq.w,ir.y),t1=iq.x.add(a),t2=iq.x.add(a.mul(ge(nk,z(2),z(1.5)))),t3=ge(nk,t2.add(ir.w),iq.x.add(a.mul(1.8))),r1=cis(t1).toVar(),r2=cis(t2).toVar(),r3=cis(t3).toVar(),r4=cis(t3.sub(ge(nk,im.w,z(0)))).toVar(),p0=B(j0).toVar(),sx=ge(nk,str,z(0)).toVar(),d1=j1.sub(j0),d2=j2.sub(j1),q1=q.add(d1.mul(Gs($t(q.sub(j0),d1).div($t(d1,d1).max(1e-6)),0,1).mul(sx))),q2=q.add(d2.mul(Gs($t(q.sub(j1),d2).div($t(d2,d2).max(1e-6)),0,1).mul(sx))),p1=p0.add(rot(d1.mul(sx.add(1)),r1)).toVar(),p2=p1.add(rot(d2.mul(sx.add(1)),r2)).toVar(),p3=p2.add(rot(j3.sub(j2),r3));
   o.assign(o.mul(w0).add(p0.add(rot(q1.sub(j0),r1)).mul(W.x)).add(p1.add(rot(q2.sub(j1),r2)).mul(W.y)).add(p2.add(rot(q.sub(j2),r3)).mul(W.z)).add(p3.add(rot(q.sub(j3),r4)).mul(W.w)));
   R.assign(rb.mul(w0).add(r1.mul(W.x)).add(r2.mul(W.y)).add(r3.mul(W.z)).add(r4.mul(W.w)));
   yw.assign(ge(nk,ir.x.mul(W.x.mul(.2).add(W.y.mul(.55)).add(W.z).add(W.w)),ir.z.mul(W.x.mul(.45).add(W.y.mul(.8)).add(W.z.mul(1.1)).add(W.w.mul(1.25)))));
   x.mulAssign(ge(pt.greaterThan(10.5),Q(z(.42),z(1),fly),z(1)));
   const zz=o.x.sub(p0.x),cy=Je(yw),sy=kt(yw),xx=x.mul(cy).add(zz.mul(sy)).toVar();o.x.assign(p0.x.add(zz.mul(cy)).sub(x.mul(sy)));x.assign(xx)});
  // wings: shoulder and wrist, the hand folds back on the way up; on the ground they are away and the folded ones lie on the body
  _s(pt.greaterThan(6.5).and(pt.lessThan(8.5)),()=>{
   const sg=ge(pt.lessThan(7.5),z(1),z(-1)),s0=H(J1.x.mul(sg),J1.y,J1.z),wr=H(J1.w.mul(sg),J2.x,J2.y),am=il.z,a1=kt(ia.x).mul(am).add(.07).mul(sg).toVar(),a2=kt(ia.x.sub(.95)).mul(am).mul(.8).add(.03).mul(sg),up=yt(Je(ia.x),0).mul(am.mul(1.3).min(1)).mul(.6).add(z(1).sub(fly).mul(1.9)).mul(sg).toVar(),w1=rz(wr.sub(s0),a1).add(s0),pa1=rz(v.sub(s0),a1).add(s0),a3=a1.add(a2),pb=rz(t6(v.sub(wr),up),a3).add(w1),pw=Q(s0,pa1.mul(W.x).add(pb.mul(W.y)),K(.02,.35,fly)).toVar();
   n.assign(rz(n,a1).mul(W.x).add(rz(t6(n,up),a3).mul(W.y)));x.assign(pw.x);o.assign(B(It(pw.z,pw.y)))});
  _s(pt.greaterThan(8.5).and(pt.lessThan(9.5)),()=>{x.mulAssign(Q(z(1),z(.35),K(.05,.5,fly)))});
  const n2=rot(It(n.z,n.y),Ie(R)),p=H(x,o.y,o.x).toVar(),nn=t6(H(n.x,n2.y,n2.x),yw).toVar();
  _s(Rt(il.z).greaterThan(.01).and(fly.lessThan(.01)),()=>{const k=il.z,th=p.z.mul(k),r=p.x.add(z(1).div(k)),c=Je(th),s=kt(th);p.assign(H(r.mul(c).sub(z(1).div(k)),p.y,r.mul(s)));nn.assign(H(nn.x.mul(c).sub(nn.z.mul(s)),nn.y,nn.x.mul(s).add(nn.z.mul(c))))});
  const wp=cis(im.x),pr=rot(It(p.z,p.y),wp),nr=rot(It(nn.z,nn.y),wp),p4=rz(H(p.x,pr.y,pr.x),im.y).mul(sc).toVar(),n4=rz(H(nn.x,nr.y,nr.x),im.y),hd=z(PI/2).sub(ip.w),nw=Ie(t6(n4,hd)).toVar();
  vN.assign(nw);const pw=t6(p4,hd).add(ip.xyz).toVar();
  if(shell){const t=Dt(iv.w),L=le(iv.w).div(8192).mul(S.z).mul(z(1).sub(V(.25,S.y)));pw.addAssign(nw.mul(L.mul(t)));pw.y.subAssign(L.mul(t).mul(t).mul(.45))}
  return pw})();
 // ---------- fur, wool, feathers, skin ----------
 M.normalNode=oc(Ie(vN));
 M.colorNode=Ue(()=>{
  const p=vP.xyz,kd=le(vK.x.mod(8)),shn=le(vK.x.div(8)),kf=V(kd,.5),kb=V(.5,kd).mul(V(kd,1.5)),kw=V(2.5,kd).mul(V(kd,3.5)),fN=Rt(Ta(Uz(p),Vz(p))).toVar(),ax=fN.x.greaterThan(yt(fN.y,fN.z)),ay=fN.y.greaterThan(fN.z),uv=ge(ax,p.zy,ge(ay,p.xz,p.xy)).toVar(),fs=fe(vF.xyz).max(.3).toVar(),fl=ge(ax,vF.zy,ge(ay,vF.xz,vF.xy)).div(fs).toVar(),fd=fl.div(fe(fl).max(.15)).toVar(),wv=Js(uv.add(vK.z.mul(7)),1.7).toVar(),
   u2=uv.mul(fs).add(wv.xy.sub(.5).mul(.012)).toVar(),st=.0042,lic=Js(u2,24).x.add(Js(u2.add(fd.mul(st)),24).x).add(Js(u2.add(fd.mul(st*2)),24).x).add(Js(u2.sub(fd.mul(st)),24).x).add(Js(u2.sub(fd.mul(st*2)),24).x).div(5).toVar(),hair=vP.w,eye=V(.25,vF.w),col=vA.xyz.toVar(),pn=le(vT.w),sd=vK.z.mul(37).toVar();
  // coat patterns
  const big=Js(p.zy.add(p.x.mul(.6)).add(sd),.105).toVar(),b2=Js(p.zy.add(It(p.x.mul(-.5),p.x)).add(sd.mul(1.7)),.23).toVar();
  _s(pn.greaterThan(.5),()=>{
   const m1=K(.50,.535,big.x.mul(.72).add(b2.x.mul(.28)).add(lic.sub(.5).mul(.12))),str=kt(p.z.mul(64).add(wv.x.mul(7)).add(p.y.mul(9))).mul(.5).add(.5),m2=K(.50,.82,str.add(lic.sub(.5).mul(.6))).mul(.62),sp=Js(uv,ge(kb.greaterThan(.5),z(4.6),z(2.1))),m3=K(.42,.30,sp.z).mul(.72),m4=K(.42,.66,lic.mul(.6).add(b2.y.mul(.4))).mul(.42),m5=K(.46,.6,b2.x.mul(.6).add(lic.mul(.4))).mul(.7);
   const rug=K(.86,.90,p.y).mul(K(.66,.63,Rt(p.z.add(.02))));
   col.assign(Q(col,vT.xyz,K(.35,.75,vK.y.add(lic.sub(.5).mul(.5))).mul(ge(pn.lessThan(1.5),m1,ge(pn.lessThan(2.5),m2,ge(pn.lessThan(3.5),m3,ge(pn.lessThan(4.5),m4,m5)))).mul(z(1).sub(V(5.5,pn))).add(V(5.5,pn).mul(rug)))))});
  // strands: light tips, dark gaps; feathers in rows; curls of wool
  const con=lic.sub(.5).mul(2.6),fur=z(1).add(con.mul(Q(z(.10),z(.50),hair)).mul(kf.add(V(1.5,kd).mul(.35)))),tone=wv.y.sub(.5).mul(.22).add(1),
   bR=Dt(vK.w).max(.004),bY=le(vK.w).div(1000),al=p.z.mul(.78).sub(p.y.mul(.62)),ac=y0(p.x,p.y.sub(bY)).mul(bR),fz=bR.mul(.21),wl=Js(uv,13).toVar(),wool=wl.z.mul(.55).add(Js(uv,31).x.mul(.45)).sub(.42).mul(.75).mul(hair).add(1),
   row=al.div(fz).add(wv.x.mul(.8)),cu=ac.div(fz).add(le(row).mul(.5)),fx=Dt(cu).sub(.5),fy=Dt(row),sc=K(.30,.55,fe(It(fx,fy.mul(.8)))),fine=Js(It(ac.mul(4),al.mul(.5)).mul(z(.075).div(bR)),24).x.sub(.5),pole=K(.30,.85,fe(It(p.x,p.y.sub(bY))).div(bR)),feather=z(1).add(sc.mul(-.20).add(.08).mul(V(.22,hair)).mul(pole)).add(fine.mul(.30).mul(pole.mul(.8).add(.2)));
  col.assign(Q(H($t(col,H(.2126,.7152,.0722))),col,ge(kb.greaterThan(.5),z(.86),z(.68))));col.mulAssign(tone);col.mulAssign(Q(z(1),fur,V(kd,.5).add(V(1.5,kd).mul(V(kd,2.5))).add(V(3.5,kd))));col.mulAssign(Q(z(1),wool,kw));col.mulAssign(Q(z(1),feather,kb));
  // one of the dead: matted grey, dried blood, bare flesh in patches, all of it worst round the mouth
  _s(shn.greaterThan(6.5),()=>{const n1=Js(p.zy.add(p.x.mul(.7)).add(sd),.9).toVar(),n2=Js(uv.add(sd),5).toVar(),g=$t(col,H(.2126,.7152,.0722)),mz=K(.20,.42,p.z).mul(K(.62,.30,p.y)).toVar(),dr=K(.50,.60,n1.y.mul(.65).add(n2.y.mul(.35)).add(mz.mul(.35))).toVar(),fl=K(.60,.66,n1.x.mul(.72).add(n2.x.mul(.28)).add(mz.mul(.05))).toVar();
   col.assign(Q(col,H(g).mul(H(.80,.84,.68)),.72).mul(n2.z.mul(.7).add(.42)));col.assign(Q(col,H(.055,.009,.006).mul(n2.z.add(.4)),dr.mul(.80)));col.assign(Q(col,Q(H(.150,.014,.011),H(.34,.115,.085),K(.55,.80,n2.y)).mul(n2.x.mul(1.1).add(.40)),fl.mul(.92)))});
  // eye: iris round the pupil
  const iris=Q(H(.045,.022,.010),H(.42,.24,.045),ge(shn.greaterThan(.5).and(shn.lessThan(1.5)),z(1),z(0))),pu=K(.74,.82,vF.w);col.assign(Q(col,Q(iris,H(.004),pu),eye));
  const N=Ie(vN),up=K(-.85,.65,N.y).mul(.26).add(.74),V0=Ie(qe.sub(de)),rim=Le(z(1).sub(Gs($t(N,V0).abs(),0,1)),3).mul(kf.add(kw).mul(.55).add(kb.mul(.2))).mul(hair);
  col.mulAssign(Q(vA.w,z(1),eye).mul(up));col.mulAssign(rim.add(1));col.mulAssign(z(1).sub(Z.wet.mul(.25).mul(kf.add(kw))));
  return(shell?col.mul(Q(z(1),vK.w.mul(.75).add(.42),K(.10,.55,hair))):col).mul(Sa(de))})();
 const t=vK.w,eye=V(.25,vF.w);
 const kd_=vK.x.mod(8);M.roughnessNode=Q(Q(Q(z(.84),z(.5),Z.wet),ge(kd_.greaterThan(2).and(kd_.lessThan(3)),z(.34),ge(kd_.greaterThan(1).and(kd_.lessThan(2)),z(.62),z(.84))),z(.75)),z(.1),eye);
 M.emissiveNode=H(1.9,.10,.02).mul(eye).mul(V(6.5,le(vK.x.div(8)))).add(Ji(de).mul(vA.xyz).mul(.6)).add(H(.75,.68,.36).mul(eye).mul(V(.5,Dt(le(vK.x.div(8)).mul(.5)))).mul(Z.night).mul(.55));
 if(shell){const p=vP.xyz,fN=Rt(Ta(Uz(p),Vz(p))),ax=fN.x.greaterThan(yt(fN.y,fN.z)),ay=fN.y.greaterThan(fN.z),uv=ge(ax,p.zy,ge(ay,p.xz,p.xy)),fs=fe(vF.xyz).max(.3),fl=ge(ax,vF.zy,ge(ay,vF.xz,vF.xy)).div(fs),q=uv.mul(fs).sub(fl.mul(t.mul(.012))),sf=fl.div(fe(fl).max(.15)).mul(.0045),d=Js(q,34).x.add(Js(q.add(sf),34).x).add(Js(q.sub(sf),34).x).add(Js(q.add(sf.mul(2)),34).x).div(4).sub(.5).mul(1.7).add(.5).mul(.72).add(Js(q,7).x.mul(.28));M.opacityNode=V(Q(z(.34),z(.70),t),d).mul(V(vF.w,.25)).mul(V(.12,vP.w));M.alphaTest=.5}
 return M}
// ---------- one draw list per shape: near, far and the hair layers ----------
var AN87R=class{constructor(scene,shadows,G9){this.scene=scene;this.shadows=shadows;this.G=G9;this.sets=new Map;this.t=0;this.last=0;this.low=G9.quality==="low";this.fur=this.low?0:G9.quality==="medium"?5:8;this.o=new Float32Array(32);this.sh=[];load87()}
 part(k,l){const s=e6[k],m=(l===2?this.ms||=mat87(true):this.mn||=mat87(false)),src=l===2?this.sets.get(k+0):null,g=new io;if(src){for(const a in src.geo.attributes)a[0]!=="i"&&g.setAttribute(a,src.geo.attributes[a]);g.setIndex(src.geo.index)}else{const b=shape87(k,l);for(const a in b.attributes)g.setAttribute(a,b.attributes[a]);g.setIndex(b.index)}
  const max=l===2?24:l?s.max:Math.min(s.max,20),ib=new Tf(new Float32Array(max*32),32,1);ib.setUsage(ve);["iPos","iAnim","iPose","iPos2","iLeg","iMisc","iCol","iVar"].forEach((n,i)=>g.setAttribute(n,new Gr(ib,4,i*4)));const me=new at(g,m);me.frustumCulled=false;me.castShadow=!!(this.shadows&&s.shadow&&l!==2);me.receiveShadow=true;me.name="animals-"+k+(l===2?"-fur":l?"-far":"");this.scene.add(me);const e={geo:g,ib,mesh:me,max,n:0};this.sets.set(k+l,e);return e}
 get(k,l){return this.sets.get(k+l)||(l===2&&this.get(k,0),this.part(k,l))}
 begin(){for(const t of this.sets.values())t.n=0;const n=performance.now()/1e3;this.dt=Math.min(.1,Math.max(.001,n-this.last));this.last=n;this.t+=this.dt;this.sh.length=0}
 sink(k,x){const m=AN87?.h[k];return m?(m.by+(k==="seal"?.4:-.25)*m.r)*m.q:(x.o.leg||0)+(x.o.R||.1)*.75}
 add(k,e){let sm=1;if(k==="nestSmall"){k="nest";sm=.45}const M=AN87?.h[k];if(!M)return false;const o=this.o,c=e.coat,S=e.scale*sm*M.q,cam=this.G.camera.position,dx=e.x-cam.x,dy=e.y-cam.y,dz=e.z-cam.z,D=Math.sqrt(dx*dx+dy*dy+dz*dz),size=M.len*e.scale*sm,ref=e.ref,far=D>(this.low?9:17)*Math.pow(size,.72)+2;
  o[0]=e.x;o[1]=e.y;o[2]=e.z;o[3]=e.heading;o[4]=e.phase%6283.185;o[7]=S;for(let i=8;i<24;i++)o[i]=0;o[5]=o[6]=0;o[30]=e.seed||0;pose87(M,e,o,this,ref);
  const pat=e.plain?0:c[5]||0;o[24]=c[0];o[25]=c[1];o[26]=c[2]||c[0];o[27]=c[3];o[28]=c[4];o[29]=pat+8*(c[6]||0);o[30]=o[30];o[31]=M.k==="b"?Math.round(M.by*M.q*e.scale*sm*1000)+Math.min(.9,M.r*M.q*e.scale*sm):0;
  let s=this.get(k,far?1:0);if(s.n>=s.max){s=this.get(k,1);if(s.n>=s.max)return false}s.ib.array.set(o,s.n++*32);
  if(!far&&this.fur&&M.hair>.0045&&k!=="nest"&&k!=="hedgehog"&&D<5.5*Math.pow(size,.6)+1.5)this.sh.push([D/size,k,M.hair*e.scale,o.slice()]);return true}
 end(){if(this.sh.length){this.sh.sort((a,b)=>a[0]-b[0]);const nA=this.fur>5?3:2;for(const[,k,h,o]of this.sh.slice(0,nA)){const s=this.get(k,2),n=Math.min(this.fur,3+Math.ceil(h*260));for(let i=1;i<=n&&s.n<s.max;i++){o[31]=Math.floor(h*8192)+i/n*.98;s.ib.array.set(o,s.n++*32)}}}
  for(const t of this.sets.values()){t.geo.instanceCount=t.n;t.mesh.visible=t.n>0;if(!t.n)continue;t.ib.clearUpdateRanges();t.ib.addUpdateRange(0,t.n*32);t.ib.needsUpdate=true}}};
// ---------- how an animal holds itself ----------
// targets: 0 body pitch 1 up 2 forward 3 neck 4 look 5 tail lift 6 wag 7 head 8 front fold 9 hind fold 10 curl 11 whole pitch 12 roll 13 flying 14 jaw 15 step
const TG87=new Float32Array(17);
function pose87(M,e,o,R,ref){const T=TG87.fill(0),t=R.t,sd=(e.seed||0)*50,mode=e.mode||0,dt=R.dt,bird=M.k==="b",S=o[7],am=Math.abs(e.amp||0),spd=ref&&ref.speed||0,h=M.hipY,idle=Math.sin(t*.7+sd)*.5+Math.sin(t*1.31+sd*2)*.5,breath=Math.sin(t*2.1+sd);let ty=0,bob=0,ph=e.phase||0;
 T[4]=e.look||0;T[11]=e.pitch||0;const wg=e.wag||0;T[6]=Math.sin(t*(wg*9+1.5)+sd)*(wg*.9+.07);
 if(M.name==="nest")return;
 if(M.name==="bat"||bird&&(mode===3||mode===7)){T[13]=1;const lg=M.q>.55;if(M.name!=="bat"){T[0]=-(M.bp)*.92;if(LONG87.has(M.name)||M.name==="heron"){const a=(.10-M.nk-T[0])/1.6;T[3]=M.name==="heron"?a*.55:a;T[7]=-(T[0]+2*T[3])}else{T[3]=.05;T[7]=-(T[0]+.1)}T[8]=-1;T[5]=-.02;T[10]=mode===7?.05+.03*idle:M.small?1.0:lg?.62:.80;T[1]=mode===7?0:-Math.sin(ph)*.05}else T[10]=1;
  if(ref){const hd=ref._hd87??e.heading;let d=e.heading-hd;d-=Math.PI*2*Math.round(d/(Math.PI*2));ref._hd87=e.heading;T[12]=Math.max(-1.1,Math.min(1.1,d/dt*.55))}
 }else if(mode===8){o[1]+=M.w*S*Math.abs(Math.sin(e.look))*.96;T[4]=0;T[6]=0;T[12]=e.look;if(bird){T[3]=-.5;T[8]=.5;T[0]=-M.bp*.6}else{T[3]=-.22;T[7]=-.15;T[8]=-.22;T[9]=.3;T[5]=-.35}
 }else if(M.name==="seal"){if(mode===4){T[0]=.04*Math.sin(t*1.6+sd);T[5]=.22*Math.sin(t*3+sd);T[6]=.2*Math.sin(t*2.2+sd);T[3]=.16;T[7]=-.12}else{T[3]=.10+.08*idle;T[7]=.05*idle;T[5]=.05+.10*Math.max(0,Math.sin(t*.35+sd));T[1]=.004*breath}
 }else if(bird){const mv=mode===0&&am>.03,sw=mode===4;T[1]=.0025*breath;
  if(mode===1){const pk=Math.max(0,Math.sin(t*5.2+sd*3))*(Math.sin(t*.9+sd)>-.3?1:0);T[0]=-.42;T[1]=-.02;T[3]=M.gz[0]*(.62+.38*pk);T[7]=M.gz[1]*(.8+.2*pk);T[16]=M.gz[2]*pk;T[5]=.12;T[4]*=.3}
  else if(mode===2||mode===5){T[1]=-(M.by-M.r)*.92;T[8]=1;if(mode===5){T[4]=2.5;T[3]=-.12;T[7]=-.1}else T[7]=.04*idle}
  else if(mode===6){T[1]=-(M.by-M.r)*.34;T[8]=.3;T[4]+=.3*Math.sin(t*.9+sd);T[5]=.05*Math.sin(t*3+sd)}
  else if(sw){T[0]=-M.bp*.5;T[7]=M.bp*.5;T[1]=.006*Math.sin(t*1.7+sd);T[15]=.7;o[6]=3;o[4]=ph+t*3}
  else if(mv){const hop=M.small&&M.name!=="starling";o[6]=hop?4:3;T[15]=Math.min(1,am/.2);if(hop)bob=Math.abs(Math.sin(ph/2+.6))*h*.5;else{T[3]=.10*Math.sin(ph*2);T[7]=-.2*Math.sin(ph*2)}}
  else T[4]+=.35*Math.sign(Math.sin(t*.8+sd))*(Math.sin(t*2.3+sd*2)>0?1:0)*(M.small?1:.6);
 }else{ // four legs
  const mv=am>.03,low=M.by-M.r;T[1]=.0018*breath;T[4]+=mv?0:.22*idle;
  if(mode===2||mode===5){
   const lie=mode===5||!M.sit||(ref&&ref.state==="lie");
   if(!lie&&M.name==="squirrel"){T[0]=.95;T[2]=M.shZ*.10;T[1]=-M.by*.10+.002*breath;T[3]=-.30;T[7]=-.55+.05*Math.sin(t*6+sd);T[8]=2;T[9]=1;T[5]=-.35}
   else if(!lie){const L=Math.hypot(M.shZ-M.hipZ,M.shY-M.hipY),hy=M.name==="squirrel"?.85:.47,a=Math.asin(Math.min(.86,(h*(1-hy))/L)),c=Math.cos(a),s=Math.sin(a);T[0]=a;T[1]=M.shY*.985-(M.shZ*s+M.shY*c)+.0015*breath;T[2]=M.shZ-(M.shZ*c-M.shY*s)-.02*h;T[3]=-a*.32;T[7]=-a*.34;T[9]=1;T[5]=-a+(M.name==="squirrel"?.5:.04)}
   else{T[1]=-low*(M.hoof?1.02:.95)+.002*breath;T[9]=1;T[8]=M.hoof?-1:1;T[5]=-.32;T[3]=M.hoof?.02:-.12;if(mode===5){if(M.name==="hedgehog"){T[1]=-.17;T[3]=-.38;T[7]=-.45;T[8]=.9;T[9]=.9}else if(CURL87.has(M.name)||M.dog){T[10]=(M.name==="cat"?3.7:3.2)/M.len*M.q;T[3]=-.3;T[7]=-.25;T[4]=0;T[6]=0}}}
  }else if(mode===1&&!mv){const ch=Math.sin(t*3.4+sd);T[0]=-.12;T[1]=-.035;T[16]=M.gz[2];T[3]=M.gz[0]*(.98+.02*Math.sin(t*1.1+sd));T[7]=M.gz[1]+.05*ch;T[14]=.10*Math.max(0,ch);T[4]=.35*Math.sin(t*.43+sd);T[5]=0}
  else if(mv){const hr=h*S,hop=(e.amp||0)<0&&(e.pitch||0)===0,Fr=spd*spd/(9.8*Math.max(.02,hr)),was=ref?ref._g87||0:0;let g=hop?2:Fr<(was>0?.42:.55)?0:Fr<(was>1?1.9:2.5)?1:2;ref&&(ref._g87=g);o[6]=g;T[15]=1;const st=hr*Math.max(.95,Math.min(4.6,2.4*Math.pow(Math.max(.02,Fr),.34)));ref&&(ref._st=st);o[19]=st/S;
   const nd=(M.hoof?.045:.025);if(g===0){ty=h*(-.018+.010*Math.cos(ph*2));T[0]=.012*Math.sin(ph*2);T[3]=nd*Math.cos(ph*2+.6);T[7]=-nd*Math.cos(ph*2+.6)}else if(g===1){ty=h*(.02*Math.abs(Math.sin(ph)));T[3]=-.05}else{ty=h*(hop?.13:.07)*Math.cos(ph-.93*6.283)-h*.02;T[0]=(hop?.16:.11)*Math.cos(ph-.3);T[3]=-T[0]*.5-.10;T[7]=-T[0]*.2+.12;T[5]=.18}
   if(mode===1){T[3]=M.gz[0]*.9;T[7]=M.gz[1];T[16]=M.gz[2]*.8}}
  if(ref&&ref.z88&&mode!==1){T[14]=.42+.16*Math.sin(t*8.3+sd);T[5]=-.42;T[6]=0;T[3]-=.10;T[7]+=.06;T[4]+=.10*Math.sin(t*17+sd)*(Math.sin(t*1.7+sd)>.4?1:0);T[12]=.05*Math.sin(ph+sd)+.05*(sd%2>1?1:-1)}
 }
 const P=ref?ref._p87||(ref._p87=new Float32Array(17).fill(NaN)):null;let k=1-Math.exp(-7*dt);if(P){if(P[0]!==P[0]){P.set(T)}else{const kf=1-Math.exp(-5*dt),k2=1-Math.exp(-14*dt);for(let i=0;i<17;i++){const q=i===6?1:i===13||i===12?kf:i===15||i===11||mode===8?k2:(o[6]>0||T[15]>0)&&(i===0||i===3||i===7)?k2:k;P[i]+=(T[i]-P[i])*q}}}const A=P||T;
 o[5]=A[15];o[8]=A[0];o[9]=A[1]+(ty+bob)*A[15];o[10]=A[2];o[11]=A[3];o[12]=A[4];o[13]=A[5];o[14]=A[6];o[15]=A[7];o[16]=A[8];o[17]=A[9];o[18]=A[10];if(!o[19])o[19]=h*(o[6]>2?1.5:1.3);o[20]=A[11];o[21]=A[12];o[22]=A[13]<.004?0:A[13];o[23]=A[14];o[30]=Math.round(Math.max(0,A[16])*100)+Math.min(.97,o[30]%1);if(o[22]>0&&o[22]<1&&o[18]===0)o[18]=.6}
