// the face of a distant building: windows in real proportions with a surround and a sill, glass that takes the sky, a ground floor of its own.
// uv counts bays and floors, id is a number per building, tall says how far up a point stands (0 at the ground)
function farFace82(cl,uv,id0){const id=id0.toVarying().setInterpolation('flat').toVar(),fx=ka(uv.x).add(ka(uv.y)),fine=z(1).sub(K(.3,1.05,fx)).toVar(),c=le(uv),f=Dt(uv).toVar(),h=Dt(kt($t(c.add(id.mul(97.3)),It(12.9898,78.233))).mul(43758.5453)).toVar(),wall=V(-.5,uv.y).toVar(),aa=yt(fx.mul(.7),.002),on=x=>Gs(x.div(aa).add(.5),0,1),
 office=V(.8,Dt(id.mul(7.31))).toVar(),hw=Q(Q(z(.15),z(.205),Dt(id.mul(3.7))),z(.43),office).toVar(),y0=Q(z(.2),z(.3),office).toVar(),y1=Q(Q(z(.78),z(.7),Dt(id.mul(5.3))),z(.84),office).toVar(),gr=V(uv.y,1).mul(V(.45,Dt(id.mul(11.9)))).toVar(),
 HW=Q(hw,z(.42),gr),Y0=Q(y0,z(.14),gr),Y1=Q(y1,z(.72),gr),ax=Rt(f.x.sub(.5)).toVar(),win=on(HW.sub(ax)).mul(on(f.y.sub(Y0))).mul(on(Y1.sub(f.y))).mul(wall).toVar(),bar=on(z(.014).sub(Ve(ax,Rt(f.y.sub(Y0.add(Y1).mul(.5)))))).mul(z(1).sub(office)).mul(win),
 sur=on(HW.add(.045).sub(ax)).mul(on(f.y.sub(Y0.sub(.05)))).mul(on(Y1.add(.055).sub(f.y))).mul(wall).mul(z(1).sub(win)).mul(z(1).sub(gr)),head=on(f.y.sub(Y1.sub(.07))).mul(win),floor82=on(z(.022).sub(Rt(f.y.sub(.955)))).mul(wall).mul(V(.5,Dt(id.mul(2.9)))),
 sky=K(1,7,uv.y).mul(.55).add(h.mul(.45)),glass=Q(H(.022,.026,.03),Q(H($t(H(Z.horizon),H(.3,.5,.2))),H(Z.horizon),.42).mul(.27),sky.mul(z(1).sub(Z.night.mul(.9)))).mul(z(1).sub(head.mul(.55))),
 grime=Js(It(uv.x.mul(.21).add(id.mul(3)),uv.y.mul(.16)),1).g.mul(.3).add(.83),w=cl.mul(Q(z(1),grime,wall)).mul(z(1).add(sur.mul(.16)).sub(floor82.mul(.14))).mul(Q(z(1),z(.8),gr)),
 far=Q(w,glass,Q(z(.24),z(.5),office).mul(wall)),col=Q(far,Q(Q(w,glass,win),cl.mul(1.1),bar.mul(.7)),fine),
 lit=win.mul(V(.68,Dt(h.mul(3.17)))).mul(Q(H(1,.66,.34),H(.92,.92,.82),V(.75,Dt(h.mul(9.1)))));return{col,lit:Q(H(1,.72,.42).mul(.035).mul(wall),lit,fine)}}
