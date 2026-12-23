/* (dev-54) A front door drawn in its own coordinates (x across from the middle, y up from the threshold): panelled, glazed,
   planked or modern, in eight paints, with letterbox and handle. No extra geometry. */
function doorLook54(T,fx,fy,a,hash){
 const x=T.x,y=T.y,ax=Rt(x),f=yt(fx,fy).max(.002),near=z(1).sub(K(.014,.05,f)),k=hash(a.add(81.3)),t=hash(a.add(93.7))
 const A=V(k,.36),B=V(.36,k).mul(V(k,.62)),C=V(.62,k).mul(V(k,.82)),D=V(.82,k)
 const pick=(p,q,r,s)=>A.mul(p).add(B.mul(q)).add(C.mul(r)).add(D.mul(s))
 const cx=pick(.205,.2,.2,0),px=C.mul(x).add(z(1).sub(C).mul(ax)),hx=pick(.132,.128,.062,.17)
 const panel=(cy,hy,w)=>{const u=px.sub(cx),v=y.sub(cy),d=yt(Rt(u).sub(w),Rt(v).sub(hy)),inside=z(1).sub(K(f.negate(),f,d)),ring=inside.mul(K(-.034,-.026,d)),flat=V(Rt(u).sub(w),Rt(v).sub(hy))
  return{inside,shade:ring.mul(Q(V(0,u).mul(.36).sub(.18),V(v,0).mul(.8).sub(.44),flat))}}
 const p1=panel(pick(.47,.4,1.14,1.5),pick(.29,.21,.76,.17),hx),p2=panel(pick(1.4,1.03,-9,-9),pick(.47,.3,.1,.1),hx),p3=panel(pick(-9,1.68,-9,-9),pick(.1,.17,.1,.1),hx)
 const glass=A.mul(p2.inside.mul(V(.3,t))).add(B.mul(p3.inside)).add(C.add(D).mul(p1.inside)).min(1)
 const paint=ge(t.lessThan(.13),H(.028,.05,.13),ge(t.lessThan(.26),H(.33,.035,.04),ge(t.lessThan(.4),H(.022,.023,.026),ge(t.lessThan(.53),H(.035,.13,.075),ge(t.lessThan(.66),H(.72,.71,.68),ge(t.lessThan(.78),H(.12,.19,.21),ge(t.lessThan(.89),H(.25,.31,.25),H(.27,.135,.06))))))))
 const plank=D.mul(z(1).sub(K(.003,.012,Ve(Dt(x.add(.03).div(.13)),z(1).sub(Dt(x.add(.03).div(.13)))).mul(.13)))),groove=C.mul(z(1).sub(K(.004,.012,Rt(Dt(y.div(.34)).sub(.5)).mul(.34)))).mul(z(1).sub(p1.inside))
 let c=paint.mul(z(1).add(p1.shade.add(p2.shade).add(p3.shade).mul(near).mul(z(1).sub(glass)))).mul(z(1).sub(plank.add(groove).mul(near).mul(.45))).mul(K(-.02,.1,y).mul(.4).add(.6)).mul(K(.02,.07,z(2.06).sub(y)).mul(.25).add(.75))
 const lead=z(1).sub(K(.004,.01,Rt(Dt(x.add(y).div(.15)).sub(.5)).mul(.106))).add(z(1).sub(K(.004,.01,Rt(Dt(x.sub(y).div(.15)).sub(.5)).mul(.106)))).min(1).mul(V(.55,t)).mul(near)
 c=Q(c,Q(H(.05,.075,.085),H(.2,.27,.29),K(.9,1.95,y)).mul(z(1).sub(lead.mul(.6))),glass)
 const box=(u,v,w,h)=>z(1).sub(K(f.mul(-.5),f.mul(.5),yt(Rt(x.sub(u)).sub(w),Rt(y.sub(v)).sub(h))))
 const metal=box(.4,.98,.016,.1).add(box(.365,1.02,.05,.011)).add(z(1).sub(D).mul(z(1).sub(C)).mul(box(0,.86,.125,.021))).min(1)
 c=Q(c,ge(t.lessThan(.5),H(.66,.45,.17),H(.55,.56,.57)),metal.mul(.9))
 return{col:c,glass}
}
