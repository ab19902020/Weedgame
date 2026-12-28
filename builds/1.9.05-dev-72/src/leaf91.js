// ---- Hedges, low plants and the shaded middle of bushes: leaves in clumps with dark gaps between them, not smooth green plastic.
// c = colour so far, t = kind of surface, on = where it is foliage
function foliage91(c,t,on){return only58(c,on.greaterThan(.5),()=>{const p=de,up=V(.6,Rt(Yn.y)),W=Q(It(p.x.add(p.z.mul(1.31)),p.y),p.xz,up),a=Js(W,1/1.9),b=Js(W.add(It(.37,.11)),1/.62),d=Js(W.mul(It(1,1.25)),1/.21),e=Js(W.yx.mul(1.7),1/.1),
  v=b.r.mul(.3).add(d.g.mul(.42)).add(e.b.mul(.34)),gap=K(.38,.6,v),tone=Ki(le(p.x.mul(.13)).add(le(p.z.mul(.13)).mul(7.3))),
  leaf=Q(Q(H(.028,.062,.016),H(.045,.075,.02),tone),Q(H(.095,.165,.036),H(.125,.17,.05),tone),d.r.mul(.65).add(e.g.mul(.55)).clamp(0,1)),dry=K(.62,.8,a.g).mul(K(.5,.66,e.r));
  return Q(H(.009,.017,.007),Q(leaf,H(.16,.125,.055),dry.mul(.4)),gap.mul(.86).add(.14)).mul(a.r.mul(.5).add(.76))})}
