# distant buildings (src/far82.js): the blocks that stand in for a street until it is there
A='app.js'
s=F[A];i=s.index("const uv=re(),fx=ka(uv.x).add(ka(uv.y)),fine=z(1).sub(K(.35,1.1,fx))");j=s.index(" const g=farG56=",i)
F[A]=s[:i]+"""const m2=Te('mid','vec3').xz,cl=Te('color','vec3'),f82=farFace82(Q(cl,H($t(cl,H(.3,.59,.11))),.3),re(),Dt(kt($t(m2,It(12.9898,78.233)).mul(.013)).mul(4375.85)));m.colorNode=f82.col.mul(Q(H(1),H(.34,.39,.5),Z.night));m.emissiveNode=f82.lit.mul(Z.night).mul(1.05);
"""+s[j:]
before(A,'let farB56=null,farG56=null;',src('far82.js'))
rep(A,'const e5=','const e5=') if False else None
s=F[A];i=s.index("return e.colorNode=Q(Q(B,B.mul(.72),N.mul(.6)),D,C).mul(Q(H(1),H(.3,.34,.44),Z.night)),e.emissiveNode=H(1,.78,.45).mul(N).mul(I).mul(Z.night).mul(.55),e}")
j=s.index(",e}",i)
F[A]=s[:i]+"""const al82=ge(Rt(ws.x).greaterThan(.4995).and(Rt(k.x).greaterThan(.5)),y,b),bw82=ge(Rt(k.x).greaterThan(.5),u,d),nb82=le(bw82.div(Q(z(4.2),z(3.1),V(bw82,14))).add(.5)).max(1),uv82=It(al82.div(bw82.max(.5)).add(.5).mul(nb82),ge(C.greaterThan(.5),z(-9),x.sub(3).div(3.05))),f82=farFace82(B,uv82,Dt(kt(r.mul(12.9898).add(l.mul(78.233)).mul(.013)).mul(4375.85)));return e.colorNode=Q(f82.col,D,C).mul(Q(H(1),H(.3,.34,.44),Z.night)),e.emissiveNode=f82.lit.mul(z(1).sub(C)).mul(Z.night).mul(.6)"""+s[j:]
