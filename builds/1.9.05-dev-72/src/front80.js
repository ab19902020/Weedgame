// The fronts of the buildings. Every window sits back in its wall, has a frame of its own time and place, and the stone, brick or
// plaster round it belongs to the building: gauged brick arches, sandstone lintels, moulded plaster, keystones. The sun reaches into
// the recess only as far as it would. W80 = the building's own numbers, the same ones the tile builder uses (worker: q80).
const q80=(a,k)=>Dt(a.mul(k));
function kind80(p,a,g5){const is=k=>V(k-.5,p).mul(V(p,k+.5)),q1=q80(a,.61803).toVar(),q2=q80(a,.75488).toVar(),q3=q80(a,.56984).toVar(),era=V(8.5,p),stu=yt(is(9),is(10)),ash=yt(is(11),is(16)),stk=is(12),red=yt(is(13),is(14)),home=z(1).sub(era),dw=home.mul(V(g5,2.5));
 const A=stk.mul(V(q1,.72)).add(red.mul(V(.5,q1)).mul(V(q1,.86))).add(dw.mul(V(q1,.6))).toVar(),B=red.mul(V(q1,.5)).add(dw.mul(V(.6,q1))).toVar(),C=stu.mul(V(q1,.7)).add(ash.mul(V(q1,.35))).add(stk.mul(V(.72,q1))).toVar(),D=ash.mul(V(.35,q1)).toVar();
 return{q1,q2,q3,era,stu,ash,stk,red,home,dw,A,B,C,D}}
// painted plaster, as light as it really is
function plaster80(p,a){const n=le(q80(a,.71321).mul(7.99)),w=le(q80(a,.44721).mul(4.99)),pick=(n,L)=>{let r=H(...L[L.length-1]);for(let i=L.length-2;i>=0;i--)r=ge(n.lessThan(i+1),H(...L[i]),r);return r};
 const bri=pick(n,[[.34,.19,.145],[.42,.32,.175],[.215,.265,.3],[.285,.315,.245],[.31,.28,.32],[.41,.285,.255],[.13,.205,.205],[.48,.435,.345]]),geo=pick(w,[[.47,.44,.375],[.445,.395,.305],[.49,.475,.435],[.35,.335,.305],[.42,.385,.32]]),hom=pick(w,[[.5,.455,.375],[.53,.51,.46],[.47,.405,.3],[.4,.415,.385],[.45,.42,.385]]);
 return ge(p.equal(9),bri,ge(p.lessThan(8.5),hom,geo))}
// the stone or plaster round doors and windows, ledges and cornices
function trim80(p,a,k){const c=ge(p.lessThan(8.5),H(.4,.375,.325),ge(p.lessThan(10.5),H(.47,.455,.405),ge(p.lessThan(11.5),H(.41,.39,.345),ge(p.lessThan(12.5),H(.46,.435,.375),ge(p.greaterThan(15.5),H(.46,.385,.265),ge(k.q3.lessThan(.62),H(.4,.305,.2),ge(k.q3.lessThan(.8),H(.29,.135,.085),H(.43,.405,.35))))))));
 return Q(c,plaster80(p,a).mul(1.06),k.stu.mul(V(.42,k.q3)))}
// window frames: old sashes are off-white, black, green or grey; new ones white, grey or brown
function frame80(p,a,k){const q=k.q3,o=ge(q.lessThan(.56),H(.56,.545,.49),ge(q.lessThan(.72),H(.03,.032,.035),ge(q.lessThan(.8),H(.025,.05,.036),ge(q.lessThan(.92),H(.15,.16,.165),H(.44,.4,.31))))),h=ge(q.lessThan(.78),H(.62,.62,.6),ge(q.lessThan(.93),H(.052,.058,.064),H(.11,.06,.035)));return ge(p.greaterThan(8.5),o,h)}
function face80(o){const{a,p,k,lx,ly,hw,h,n,u5,px,py,near,far,N,t5,sg,v5,w31,g5}=o,c5=x=>Gs(x,0,1),cov=(d,w,x)=>c5(z(w).sub(d).div(x).add(.5)).mul(Ve(z(1),z(w).mul(2).div(x))),
 box=(x,y,d)=>c5(hw.sub(d).sub(Rt(x)).div(px).add(.5)).mul(c5(Ve(y.sub(d),h.sub(d).sub(y)).div(py).add(.5))),
 band=(X,Y0,Y1)=>c5(X.sub(Rt(lx)).div(px).add(.5)).mul(c5(Ve(ly.sub(Y0),z(Y1).sub(ly)).div(py).add(.5)));
 const fine=z(1).sub(K(.05,.085,yt(px,py))).mul(near).toVar();const sun=z(1).toVar(),shade=z(1).toVar(),rel=It(0,0).toVar(),arch=z(0).toVar(),joint=z(0).toVar();
 const X=gate62(w31.greaterThan(.001),4,()=>{
  const dp=Q(z(.105),z(.175),k.era),c=yt($t(v5,N).negate(),.14),m=dp.div(c),x=lx.add($t(v5,t5).mul(sg).mul(m)).toVar(),y=ly.add(v5.y.mul(m)).toVar(),hole=Q(box(lx,ly,z(0)),hw.mul(2).mul(h).div(o.W.mul(n)),far).toVar(),deep=Q(box(x,y,z(0)),z(1),far).toVar();
  // glazing: six over six, two over two, plain sashes, iron warehouse lights; at home one, two or three casements
  const iron=k.red.mul(V(.7,k.q2)),six=k.era.mul(V(k.q2,.4)),two=k.era.mul(V(.4,k.q2)).mul(V(k.q2,.7)),fw=Q(z(.078),z(.043),k.era),
   grid=(v,s,c)=>{const f=Dt(v.div(s).mul(c));return Ve(f,z(1).sub(f)).mul(s).div(c)},w2=hw.mul(2),
   nx=ge(k.era.greaterThan(.5),ge(iron.greaterThan(.5),z(4),ge(six.greaterThan(.5),z(3),z(2))),ge(k.q2.lessThan(.3),z(1),ge(k.q2.lessThan(.72),z(2),z(3)))),ny=ge(iron.greaterThan(.5),z(5),z(4)),
   bx=cov(grid(x.add(hw),w2,nx),Q(z(.041),z(.0135),k.era),px).mul(z(1).sub(k.era.mul(z(1).sub(iron)).mul(z(1).sub(six)).mul(z(1).sub(two)))),
   by=cov(grid(y,h,ny),z(.0125),py).mul(yt(iron,six)),rail=cov(Rt(y.sub(h.mul(.5))),z(.024),py).mul(k.era).mul(z(1).sub(iron)),top=cov(Rt(y.sub(h).add(.38)),z(.036),py).mul(k.home).mul(V(.3,k.q2)).mul(V(z(0),x.mul(ge(k.q2.lessThan(.5),z(1),z(1e4)).add(0)).add(ge(k.q2.lessThan(.5),z(0),z(1e4)))));
  const fr=yt(z(1).sub(box(x,y,fw)),yt(yt(bx,by),yt(rail,top))).mul(z(1).sub(far)).add(far.mul(Q(z(.27),z(.17),k.era))).toVar();
  // round the opening
  const sill=band(hw.add(.075),z(-.09),z(0)),D0=yt(Rt(lx).sub(hw),yt(ly.negate(),ly.sub(h))).toVar(),up=ly.sub(h),fl=le(u5.y.div(n)),first=V(.5,fl).mul(V(fl,1.5)),
   arc=c5(hw.add(.015).add(up.mul(.42)).sub(Rt(lx)).div(px).add(.5)).mul(c5(Ve(up,z(.3).sub(up)).div(py).add(.5))).mul(k.A).mul(Q(z(1),c5(z(.225).sub(up).div(py).add(.5)),k.home)),
   lin=band(hw.add(.13),h,h.add(Q(z(.27),z(.16),k.home))).mul(k.B),
   mou=c5(z(.15).sub(D0).div(px).add(.5)).mul(V(-.001,ly)).mul(k.C),hood=band(hw.add(.23),h.add(.2),h.add(.31)).mul(k.C).mul(first),fri=band(hw.add(.15),h.add(.1),h.add(.2)).mul(k.C).mul(first),
   key=c5(z(.085).add(up.mul(.2)).sub(Rt(lx)).div(px).add(.5)).mul(c5(Ve(up,z(.32).sub(up)).div(py).add(.5))).mul(k.D.add(k.A.mul(k.era).mul(V(.6,k.q3)))),
   out=z(1).sub(hole),trim=c5(yt(yt(sill,lin),yt(yt(mou,hood),yt(fri,key)))).mul(out).mul(near).toVar();
  arch.assign(arc.mul(out).mul(near).mul(z(1).sub(trim)));const in1=hole.mul(deep).toVar(),R80=ke(in1.mul(z(1).sub(fr)),in1.mul(fr),z(0),trim).toVar();
  // the small things only as far as a pixel can show them
  _s(fine.greaterThan(.001),()=>{const fan=Dt(lx.div(up.mul(.42).div(hw).add(1)).add(.0375).div(.075)).mul(.075);joint.assign(cov(Ve(fan,z(.075).sub(fan)),z(.005),px).mul(arch));
  // the sun: how much of the recess it reaches, and what the ledges throw down the wall
  const L=Z.sunDir,ln=yt($t(L,N),.09),sx=$t(L,t5).mul(sg).div(ln).clamp(-5,5),sy=L.y.div(ln).clamp(-5,5),sf=px.mul(.7).add(.012),rect=(x,y,X,a,b)=>c5(X.sub(Rt(x)).div(sf).add(.5)).mul(c5(Ve(y.sub(a),z(b).sub(y)).div(sf).add(.5))),
   lit=rect(x.add(sx.mul(dp)),y.add(sy.mul(dp)),hw,z(0),h),thr=(P,X,a,b)=>yt(rect(lx.add(sx.mul(P)),ly.add(sy.mul(P)),X,a,b),rect(lx.add(sx.mul(P*.5)),ly.add(sy.mul(P*.5)),X,a,b)),
   ov=yt(thr(.085,hw.add(.075),z(-.09),z(0)).mul(z(1).sub(sill)),thr(.17,hw.add(.23),h.add(.2),h.add(.31)).mul(k.C).mul(first).mul(z(1).sub(hood)));
  sun.assign(Q(z(1),z(1).sub(ov.mul(out)).mul(z(1).sub(in1)).add(in1.mul(lit)),fine));
  // sides of the recess and edges of the mouldings catch the light differently
  const side=hole.mul(z(1).sub(deep)),e=(d,w)=>c5(z(1).sub(Rt(d).div(w))),sgx=ge(lx.greaterThan(0),z(1),z(-1)),ax=V(yt(ly.negate(),up),Rt(lx).sub(hw)),dx=sgx.mul(ax),dy=ge(up.greaterThan(ly.negate()),z(1),z(-1)).mul(z(1).sub(ax)),
   prof=e(D0.sub(.143),.012).mul(1.1).add(e(D0.sub(.088),.01).mul(.8)).sub(e(D0.sub(.072),.01).mul(.7)).sub(e(D0.sub(.012),.014).mul(.6)).mul(mou).mul(z(1).sub(hood)).mul(z(1).sub(fri)),
   edge=(m,y0,y1)=>e(ly.sub(y1),.016).sub(e(ly.sub(y0),.016)).mul(m);
  rel.assign(It(dx,dy).mul(prof).add(It(0,edge(sill,z(-.09),z(0)).add(edge(lin,h,h.add(Q(z(.27),z(.16),k.home)))).add(edge(hood,h.add(.2),h.add(.31))))).mul(near).mul(z(1).sub(K(.008,.03,px))).add(It(ge(Rt(x).greaterThan(hw),sgx.negate(),z(0)),ge(y.greaterThan(h),z(-1),ge(y.lessThan(0),z(1),z(0)))).mul(side).mul(2.4)).mul(fine));
  shade.assign(z(1).sub(fine.mul(c5(side.mul(.34).add(in1.mul(K(h.sub(.3),h,y)).mul(near).mul(.3)).add(in1.mul(K(hw.sub(.16),hw,Rt(x))).mul(near).mul(.2)).add(out.mul(z(1).sub(sill)).mul(band(hw.add(.1),z(-.22),z(-.085))).mul(near).mul(.26)).add(out.mul(z(1).sub(trim)).mul(K(.24,.15,D0)).mul(k.C).mul(near).mul(.16))))))});
  return R80});
 return{X,sun,shade,rel,arch,joint}}
// what a pane mirrors: the houses across the street up to their roofs, the sky above them. Old glass is never quite flat
function pane80(w,N,t5,id,hgt,amt){const r1=Ki(id.mul(17.7)).sub(.5),r2=Ki(id.mul(29.3)).sub(.5),n=Ie(N.add(t5.mul(r1.mul(.045))).add(H(0,1,0).mul(r2.mul(.03)))),s=rM(),r=sc(s.negate(),n),hz=yt(fe(r.xz),.05),az=y0(r.z,r.x),blk=le(az.mul(5.1).add(w.x.add(w.z).mul(.013))),top=Ki(blk.add(3.7)).mul(9).add(7).sub(hgt),hid=z(1).sub(K(top.div(15).sub(.035),top.div(15).add(.035),r.y.div(hz))),
 day=z(1).sub(Z.night.mul(.93)),win=V(.55,Dt(az.mul(41))).mul(V(.45,Dt(r.y.div(hz).mul(5.3)))),opp=Q(H(.21,.19,.165),H(.13,.1,.085),Ki(blk.add(9.1))).mul(Q(z(1),z(.55),win)).mul(H(Z.horizon)).mul(day).mul(Q(z(1),z(.62),Z.cover)),
 f=Le(z(1).sub(yt($t(n,s),0)),4).mul(.86).add(.075),sky=zA(H(r.x,yt(r.y,.02),r.z)).mul(z(1).sub(Z.night.mul(.75)));return ke(Q(sky,opp,hid).mul(f).mul(amt),hid)}
