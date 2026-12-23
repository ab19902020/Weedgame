# laid circuits: rubbered racing line, and a proper wet surface (as the town's roads have)
rep('app.js','return e.colorNode=t?Q(H(.78,.78,.74),s,z(this.o.dark?.08:.18)):s.mul(this.o.dark?H(.5,.5,.53):H(.82,.82,.84)),e}_verge(){',
 'return wetTrack54(e,s,t?Q(H(.78,.78,.74),s,z(this.o.dark?.08:.18)):s.mul(this.o.dark?H(.5,.5,.53):H(.82,.82,.84)),t),e}_verge(){')
rep('app.js','e=V(z(.5),Dt(re().x.div(3)));return t.colorNode=Q(H(.92,.92,.9),H(.78,.06,.05),e),t}','e=V(z(.5),Dt(re().x.div(3)));return t.colorNode=Q(H(.92,.92,.9),H(.78,.06,.05),e).mul(Q(z(1),z(.7),Z.wet)),t.roughnessNode=Q(z(.7),z(.2),Z.wet),t}')
before('app.js','var WN=class{constructor(t,e){this.G=t,this.arms=e','''function wetTrack54(m,tex,col,line){
 const p=de.xz,wet=Z.wet,n=Js(p,1/9).a.mul(.6).add(Js(p,1/2.7).g.mul(.4)),pud=K(z(1).sub(Z.puddle.mul(.5)),z(1.09).sub(Z.puddle.mul(.5)),n)
 // rubber laid down along the middle of the track, broken up, and lighter patches of newer tarmac
 const lat=re().y,groove=line?z(0):z(1).sub(K(1.2,4.6,Rt(lat.add(Js(p,1/61).g.sub(.5).mul(5))))).mul(Js(p,1/3.3).r.mul(.5).add(.5)),patch=Js(p,1/27).b
 m.colorNode=col.mul(Q(z(1.06),z(.9),patch)).mul(z(1).sub(groove.mul(.3))).mul(Q(z(1),z(line?.86:.62),wet)).mul(Q(z(1),z(line?.9:.62),pud.mul(wet)))
 m.roughnessNode=Q(Q(z(line?.75:.92).sub(groove.mul(.16)),z(.34),wet),z(.1),pud.mul(wet))
 m.emissiveNode=Hdt(de,H(0,1,0),yt(wet.mul(.4),pud.mul(wet).mul(.8)),pud.mul(wet))
}
''')
