// (dev-68) the bed of a railway drawn in its own coordinates (x along the line, y across, in metres): stones browned by iron and oil,
// concrete or timber sleepers with chamfered edges and clips, the shade beside every sleeper and under the rails. One quad for a whole
// stretch of line, where there used to be two triangles for every sleeper; it fades to its mean colour before it could shimmer
// railway stone: the same grey brown on the bed, on its shoulders and on the land beside the line
const stone90=(h,e)=>H(zD(h)).mul(Q(H(.36,.33,.3),H(.5,.44,.38),K(.3,.7,Js(e.xz,1/7).g)));
function track90(c,h,s,t,e){return only58(c,t.greaterThan(29.5),()=>{
 const u=s.x,v=s.y,a=Rt(v),fu=ka(u),f=yt(fu,ka(v)).max(.002),far=K(.13,.42,fu),q=u.div(.65),k=Ki(le(q).add(.5)),d=Rt(Dt(q).sub(.5)).mul(.65),n=Js(It(u,v),1/5.3),m=Js(It(u,v),1/.9).toVar(),r=Rt(a.sub(.7175)),wood=V(30.5,t);
 const E=z(1.25).add(k.sub(.5).mul(.08)).add(m.r.sub(.5).mul(.2)),on=z(1).sub(K(z(.128).sub(f.mul(.6)),z(.128).add(f.mul(.6)),d)).mul(z(1).sub(K(E.sub(f),E.add(f),a))),iron=Cs(r.mul(-3.4));
 let b=stone90(h,e).mul(m.r.mul(.5).add(.75)).mul(Q(H(1),H(.86,.6,.42),iron.mul(.75))).mul(z(1).sub(z(1).sub(K(.12,.6,a)).mul(n.r).mul(.55)));
 b=b.mul(Q(z(1),Q(z(.42),z(1),K(.125,.215,d)),z(1).sub(K(1.2,1.34,a)).mul(z(1).sub(far))));
 const grain=Js(It(u.mul(9),v.mul(.8)),1/1.1).g,conc=H(.29,.28,.26).mul(m.g.mul(.4).add(.72)).mul(k.mul(.22).add(.86)),tim=H(.125,.094,.07).mul(grain.mul(1.1).add(.4)).mul(k.mul(.5).add(.72));
 let l=Q(conc,tim,wood).mul(Q(H(1),H(.72,.53,.4),iron.mul(.62)));
 l=l.mul(z(1).add(K(.088,.102,d).mul(z(1).sub(K(.112,.126,d))).mul(.24).mul(z(1).sub(wood)))).mul(z(1).sub(K(.112,.128,d).mul(.4)));
 const clip=z(1).sub(K(.05,.066,d)).mul(K(.05,.06,r)).mul(z(1).sub(K(.13,.145,r)));l=Q(l,H(.07,.05,.038),clip.mul(.85));
 const o=Q(b,l,Q(on,z(.39).mul(z(1).sub(K(1.15,1.35,a))),far));
 return o.mul(z(1).sub(z(1).sub(K(.04,.15,r)).mul(.55)))})}
// (dev-68) the side of a bridge, drawn in metres: u along it, v up from the underside (the deck's edge to 1.2, the parapet above).
// 32 riveted plate girders in a railway company's paint, rust running from the ribs; 33 cast concrete in panels; 34 brick with stone bands
function deck90(c,h,s,t,e){return only58(c,t.greaterThan(31.5),()=>{
 const u=s.x,v=s.y,fx=ka(u).max(ka(v)).max(.002),far=K(.05,.22,fx),W=It(u,v),n=Js(W,1/6.1).toVar(),m=Js(It(u,v.mul(.11)),1/2.3).toVar(),lum=zD(h),steel=V(t,32.5),brick=V(33.5,t),band=(y,w)=>z(1).sub(K(w,w.add(fx),Rt(v.sub(y)))),under=(y,d)=>K(0,d,y.sub(v)).mul(V(v,y)).add(V(y,v)).min(1);
 const id=Ki(le(e.x.add(e.z.mul(.7)).div(170)).add(3.3)),paint=ge(id.lessThan(.24),H(.035,.085,.06),ge(id.lessThan(.45),H(.1,.135,.16),ge(id.lessThan(.62),H(.13,.035,.03),ge(id.lessThan(.8),H(.055,.06,.065),H(.2,.215,.2)))));
 // steel: flanges top and bottom, a rib every metre and a half, rivets along both
 const r=Rt(Dt(u.div(1.52)).sub(.5)).mul(1.52),rib=z(1).sub(K(.05,z(.05).add(fx),r)),side=Dt(u.div(1.52)).sub(.5),fl=band(.05,z(.055)).max(band(1.2,z(.075))).max(band(2.26,z(.05))),dot=It(Dt(u.div(.13)).sub(.5).mul(.13),yt(Rt(v.sub(1.02)).min(Rt(v.sub(.17))),0)),riv=z(1).sub(K(.014,.024,fe(dot))).add(z(1).sub(K(.014,.024,fe(It(Rt(r.sub(.085)),Dt(v.div(.13)).sub(.5).mul(.13)))))).min(1).mul(z(1).sub(K(.012,.03,fx)));
 const rust=K(.52,.8,m.g).mul(K(.3,.62,n.r)).mul(.85),dirt=z(1).sub(K(.0,.5,v)).mul(.2);
 let st=paint.mul(n.g.mul(.5).add(.75)).mul(z(1).add(fl.mul(.28)).add(rib.mul(.2))).mul(Q(z(1),under(z(1.14),z(.16)).mul(.45).add(.55),V(v,1.2))).mul(Q(z(1),z(.66),K(.05,.06,r).mul(z(1).sub(K(.06,.17,r))).mul(V(0,side)).mul(z(1).sub(far)))).mul(z(1).add(riv.mul(.45)));
 st=Q(st,H(.165,.062,.024).mul(n.b.mul(.8).add(.55)),rust).mul(z(1).sub(dirt));
 // concrete: panels with open joints, a shadow under the parapet, rain streaks and green where it stays wet
 const J=Rt(Dt(u.div(3.05)).sub(.5)).mul(3.05),jt=z(1).sub(K(.012,z(.02).add(fx),J)).mul(z(1).sub(far)),streak=K(.5,.86,m.g).mul(Q(z(1),z(.5),K(.2,1.1,v)));
 let co=H(.36,.345,.315).mul(lum.mul(1.3).add(.42).clamp(.6,1.3)).mul(n.g.sub(.5).mul(.4).add(1)).mul(z(1).sub(streak.mul(.5))).mul(z(1).sub(jt.mul(.6))).mul(under(z(1.2),z(.1)).mul(.4).add(.6)).mul(z(1).add(band(2.24,z(.06)).mul(.18)));co=Q(co,co.mul(H(.66,.8,.52)),K(.55,.85,n.b).mul(.7));
 // brick: a stone band at the deck and one on top
 const sb=band(1.2,z(.12)).max(band(2.24,z(.07)));let br=h.mul(n.g.mul(.5).add(.72)).mul(z(1).sub(K(.45,.85,m.g).mul(.4))).mul(under(z(1.08),z(.12)).mul(.45).add(.55));br=Q(br,H(.33,.31,.27).mul(n.r.mul(.6).add(.68)),sb);
 return Q(Q(co,st,steel),br,brick)})}
