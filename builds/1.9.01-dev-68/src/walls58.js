// (dev-58) walls, roofs and paving that have been out in the weather. Each is worked out only on the surfaces that show it
const only58=(c,on,f)=>Ue(()=>{const R=(c||H(0)).toVar();_s(on,()=>{R.assign(f(R))});return R})();
// c colour, uv metres along and up the wall, a the building's number, o {B wall, lt render, brick, w31 city front, lx,ly,hw,h,n its windows, near, px,py size of a pixel}
function weather58(c,uv,a,o){return only58(c,o.B.greaterThan(.5),c=>{const W=It(uv.x.add(a.mul(3.7)),uv.y),b=Js(W,1/13).toVar(),s=Js(It(uv.x.add(a.mul(1.3)),uv.y.mul(.07)),1/2.3).toVar(),old=Ki(a.add(63.1)).mul(.75).add(.25);
 let v=c.mul(b.g.sub(.5).mul(.24).add(1));
 const g=K(.42,.82,b.r).mul(.55).add(K(.5,.88,s.g).mul(.6)).min(1).mul(old).mul(o.B);
 v=v.mul(Q(H(1),H(.68,.65,.58),g.mul(Q(z(.42),z(.66),o.lt))));
 // rain runs off the ends of the sills
 const d=ge(o.ly.lessThan(0),o.ly.negate(),o.n.sub(o.ly)),e=z(1).sub(K(.03,.17,Rt(Rt(o.lx).sub(o.hw.add(.02))))),t=o.w31.mul(o.near).mul(Cs(d.mul(-1.15))).mul(V(.07,d)).mul(Gs(o.hw.add(.11).sub(Rt(o.lx)).mul(9),0,1)).mul(K(.35,.8,s.b).mul(.5).add(e.mul(.75)));
 v=v.mul(Q(H(1),H(.56,.53,.48),t.mul(old).mul(.7)));
 // damp and green near the ground
 v=Q(v,v.mul(H(.78,.88,.68)),K(.45,.85,b.a).mul(z(1).sub(K(.2,2.6,uv.y))).mul(o.B).mul(.5));
 // no two bricks alike
 if(!globalThis.lite58){const u=v.toVar();v=u;_s(o.brick.greaterThan(.5).and(ka(uv.y).lessThan(.1)),()=>{const r=le(uv.y.div(.075)),h=DD(H(le(uv.x.div(.225).add(r.mul(.5))),r,a));u.mulAssign(h.mul(.34).add(.85).sub(V(.95,h).mul(.26)))})}
 // nothing on a wall is whiter than fresh paint
 return Q(c,v.mul(1.07).div(v.mul(.34).add(1)),o.B)})}
// a flat roof: sheets of felt, patches, pools that dried out, gravel, moss
function flat58(c,k,a,px,on){return only58(null,on.greaterThan(.5),()=>{const p=k.xz,b=Js(p,1/17).toVar(),m=Js(p.add(a),1/4.3).toVar(),st=Ki(le(p.x.div(1.05)).mul(.371).add(a.mul(.77))),far=z(1).sub(K(.1,.5,px));
 let v=c.mul(st.mul(.2).add(.9)).mul(b.b.sub(.5).mul(.3).add(1));const pond=K(.53,.72,b.r),rim=K(.46,.53,b.r).mul(z(1).sub(pond));
 v=Q(v,v.mul(H(.52,.51,.47)),pond.mul(.7));v=Q(v,v.mul(1.32).add(.012),rim.mul(.4));
 const q=p.add(a.mul(1.7)).div(It(3.1,4.7)),i=le(q),f=Dt(q),h=DD(H(i.x,i.y,a));v=Q(v,v.mul(ge(V(.95,h).greaterThan(.5),z(1.35),z(.62))),V(.88,h).mul(V(.12,f.x)).mul(V(f.x,h.mul(.5).add(.4))).mul(V(.1,f.y)).mul(V(f.y,.8)).mul(.75));
 const lap=z(1).sub(K(.02,.05,Rt(Dt(p.y.div(7.6).add(st)).sub(.5)).mul(7.6))).mul(far);v=v.mul(z(1).sub(lap.mul(.3)));
 const gv=V(.6,Ki(a.add(5.3)));if(!globalThis.lite58)v=v.mul(Q(z(1),Js(p,1/.6).b.mul(1.1).add(.45),gv.mul(far)));
 v=Q(v,H(.09,.105,.045),K(.64,.88,m.g).mul(.5));return v.min(H(.6,.59,.56)).mul(Q(z(.24),z(1),V(k.y,qe.y)))})}
// a pitched roof: courses that aged differently, lichen, soot below the ridge
function slate58(c,uv,a,on){return only58(null,on.greaterThan(.5),()=>{const b=Js(uv.add(a.mul(2.3)),1/6.7).toVar(),r=Ki(le(uv.y.div(.24)).mul(.713).add(a)),m=Js(uv.mul(It(1,.35)).add(a),1/2.1).toVar();
 let v=c.mul(b.r.mul(.7).add(.68)).mul(r.mul(.16).add(.92));v=Q(v,v.mul(1.2).add(H(.035,.036,.026)),K(.6,.86,m.g).mul(.55));return Q(v,H(.06,.075,.03),K(.7,.92,b.a).mul(.42))})}
// pavement: old spills, chewing gum, slabs that were changed
function pave58(g,e,on,b,m){return only58(g,on.greaterThan(.01),g=>{const px=ka(e.x).max(ka(e.z));let v=g.mul(b.g.sub(.5).mul(.22).add(1));v=v.mul(z(1).sub(K(.5,.82,b.r).mul(.22))).mul(z(1).sub(K(.58,.86,m.b).mul(.16)));
 const i=le(e.xz.div(It(.6,.9))),h=DD(H(i.x,i.y,3.1));v=v.mul(ge(h.greaterThan(.965),z(.72),ge(h.lessThan(.03),z(1.2),z(1))));
 if(!globalThis.lite58){const q=e.xz.div(.47),c=le(q),f=Dt(q).sub(.5),w=DD(H(c.x,c.y,8.4)),o=f.sub(It(Dt(w.mul(17)),Dt(w.mul(53))).sub(.5).mul(.6)),r=z(.035).add(Dt(w.mul(7)).mul(.035));v=v.mul(z(1).sub(V(.7,w).mul(z(1).sub(K(r,r.add(.03),fe(o)))).mul(z(1).sub(K(.01,.035,px))).mul(.45)))}
 
 // laid at different times: long zones of warm and cool stone, trenches filled with asphalt
 const z1=Js(le(e.xz.div(It(1.2,1.8))).mul(It(1.2,1.8)),1/61),zn=K(.47,.5,z1.r),zb=K(.55,.58,z1.b);v=v.mul(Q(H(1),H(1.05,1.02,.985),zn)).mul(Q(z(1),z(.88),zb));
 const q=e.xz.add(It(7.7,3.1)).div(It(23,19)),w=le(q),f=Dt(q),d=DD(H(w.x,w.y,4.4)),t=V(.72,d).mul(V(.03,f.x)).mul(V(f.x,d.mul(.5).sub(.12))).mul(V(.2,f.y)).mul(V(f.y,.26));
 return Q(g,Q(v,H(.075,.075,.074).mul(b.a.mul(.4).add(.8)),t.mul(.85)),on)})}
// office blocks and flats that are not old fronts: ribbon windows, infill panels under the windows, or the edges of the concrete floors
function front58(c,uv,a,o){return only58(c,o.w31.greaterThan(.5).and(o.P58.lessThan(.5)).and(o.shed.lessThan(.5)).and(o.g5.greaterThan(2.5)),c=>{const R1=Ki(a.add(81.7)),R2=Ki(a.add(23.9)),R3=Ki(a.add(47.3)),c5=x=>Gs(x,0,1),V1=c5(Ve(o.ly,o.h.sub(o.ly)).div(o.py).add(.5)),H1=c5(o.hw.sub(Rt(o.lx)).div(o.px).add(.5)),va=o.h.div(o.n),ha=o.hw.mul(2).div(o.W),on=o.w31.mul(z(1).sub(o.P58)),
 rib=z(1).sub(V(.3,R1)),pan=V(.3,R1).mul(z(1).sub(V(.52,R1))),frm=V(.52,R1).mul(z(1).sub(V(.82,R1))),
 m1=Q(V1.mul(z(1).sub(H1)),va.mul(z(1).sub(ha)),o.far),below=c5(z(0).sub(o.ly).div(o.py).add(.5)),m2=Q(H1.mul(z(1).sub(V1)).mul(below),ha.mul(z(1).sub(va)).mul(.5),o.far),
 dark=Q(H(.05,.056,.062),c.mul(.5),V(.4,R2)),lum=$t(c,H(.3,.59,.11)),
 col=ge(R2.lessThan(.2),H(.15,.175,.19),ge(R2.lessThan(.45),H(.25,.25,.235),ge(R2.lessThan(.58),H(.15,.17,.15),ge(R2.lessThan(.74),H(.26,.235,.19),H(.07,.075,.08))))),
 sl=o.ly.add(o.lo),fy=Ve(sl.sub(le(sl.div(o.n)).mul(o.n)),o.n.sub(sl.sub(le(sl.div(o.n)).mul(o.n)))),slab=c5(z(.13).sub(fy).div(o.py).add(.5)),pier=c5(z(.11).sub(o.W.mul(.5).sub(Rt(o.lx))).div(o.px).add(.5)).mul(V(.6,R3)),fr=Q(yt(slab,pier),z(.1),o.far),
 b=Js(It(uv.x,uv.y.mul(.5)),1/3.3),con=H(.3,.292,.27).mul(R3.mul(.4).add(.72)).mul(b.g.mul(.7).add(.62)).mul(lum.mul(.5).add(.9)),seam=z(1).sub(c5(z(.03).sub(Rt(Rt(o.lx).sub(o.hw.add(.02)))).div(o.px).add(.5)).mul(.3).mul(z(1).sub(o.far)));
 let v=Q(c,dark,m1.mul(rib));v=Q(v,col.mul(seam).mul(b.g.mul(.3).add(.85)),m2.mul(pan).mul(.94));v=Q(v,con,fr.mul(frm).mul(.92));return Q(c,v,on)})}
// cast concrete of bridges and walls: day joints, rain streaks from the top, damp and soot
function cast58(w,h,s,e,t){return only58(w,t.lessThan(.5),w=>{const on=V(t,.5),W=It(s.x,s.y.add(e.y)),b=Js(W,1/9).toVar(),k=Js(It(s.x,e.y.mul(.05)),1/2.6),px=ka(s.x).max(ka(e.y)),lum=$t(h,H(.3,.59,.11)),q=Q(z(1),lum.mul(1.7).add(.3),z(.42).mul(z(1).sub(K(.02,.12,px)))),J=Rt(Dt(s.x.div(5.4)).sub(.5)).mul(5.4),j=z(1).sub(K(.02,.06,J)).mul(z(1).sub(K(.05,.2,px)));
 let c=H(.31,.3,.275).mul(q.clamp(.6,1.35)).mul(b.g.sub(.5).mul(.34).add(1)).mul(z(1).sub(K(.45,.85,k.g).mul(.38))).mul(z(1).sub(j.mul(.35)));c=Q(c,c.mul(H(.72,.82,.62)),K(.62,.9,b.b).mul(.6));return Q(w,c,on)})}
// the hand-made landmarks: stone that rain has washed and soot has kept, never whiter than Portland stone after a clean
function stone58(c,lay){const p=de,N0=Rt(Yn.y),v=z(1).sub(V(.6,N0)),W=It(p.x.add(p.z.mul(1.31)),p.y),b=Js(W,1/14).toVar(),s=Js(It(W.x,p.y.mul(.06)),1/3.1),st=z(1).sub(V(17.5,lay).mul(V(lay,18.5)));
 let q=c.mul(b.g.sub(.5).mul(.26).add(1)).mul(z(1).sub(K(.46,.84,s.g).mul(.3).mul(v))).mul(Q(H(1),H(.8,.77,.7),K(.5,.86,b.r).mul(.6)));
 return Q(c,q.mul(1.02).div(q.mul(.42).add(1)),st)}
