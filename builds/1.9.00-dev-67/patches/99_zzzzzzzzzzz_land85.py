# leaves, tarmac and paving without the toy look
A='app.js';W='worker.js'
s=F[A];i=s.index('function pUt(){let t=document.createElement("canvas");t.width=t.height=512');j=s.index('function BD(',i);F[A]=s[:i]+src('leaf85.js')+'function pUt(){return leafs85()}'+s[j:]
rep(A,'m=Q(H($t(m,H(.2126,.7152,.0722))),m,.8);','m=Q(H($t(m,H(.2126,.7152,.0722))).mul(H(1.05,1,.86)),m,.42).mul(.9);')
rep(A,'x=Q(H($t(x,Rdt)),x,.77);','x=Q(H($t(x,Rdt)).mul(H(1.05,1,.86)),x,.42).mul(.9);')
# tarmac cracks where the road is old, not everywhere: short, broken lines, some of them sealed with bitumen
rep(A,'.mul(K(0.7, 0.86, Js(e.xz, 1 / 41).b))','.mul(K(0.72, 0.84, Js(e.xz.add(It(5.3, 91.7)), 1 / 67).a))\n      .mul(K(0.44, 0.6, Js(e.xz.add(It(37.9, 3.1)), 1 / 3.7).g))')
rep(A,'g = Q(g, H(0.04, 0.04, 0.045), _.mul(0.34));','''g = Q(g, H(0.04, 0.04, 0.045), _.mul(0.3));
  // wheels polish two paler tracks, oil and rain leave darker clouds, and small stones show in the surface
  g = only58(g, s.greaterThan(0.001), (g) => {
    const w1 = Js(e.xz, 1 / 5.3), w2 = Js(e.xz.add(It(71.3, 19.9)), 1 / 0.31), nr = z(1).sub(K(0.03, 0.12, ka(e.x).max(ka(e.z))));
    return Q(H(zD(g)).mul(H(1.02, 1, 0.965)), g, 0.45).mul(Q(z(1), w1.r.mul(0.34).add(w1.g.mul(0.22)).add(0.74), s)).mul(z(1).add(w2.g.sub(0.5).mul(0.34).mul(nr).mul(s)));
  });''')
# paving outside the cities: grey concrete slabs, only faintly warm
rep(A,'''  // the cities' paving has its own colour''','''  g = only58(g, i.greaterThan(0.001), (g) => Q(g, Q(H(zD(g)).mul(H(1.045, 1, 0.925)), g, 0.3).mul(0.93), i));
  // the cities' paving has its own colour''')
# Portland stone and stucco as they stand in town: a little soot in them, no two buildings alike
rep(A,'const st=Q(z(.9),z(1.08),q80(a,.44721));','const st=Q(z(.68),z(.96),q80(a,.44721));')
# kerbs of cast concrete, not of boarded wall
rep(A,'ge(n.greaterThan(0.5), _e(Ke.concrete), ge(a.greaterThan(0.5), _e(Ke.asphalt)','ge(n.greaterThan(0.5), _e(Ke.concrete_wall), ge(a.greaterThan(0.5), _e(Ke.asphalt)')
rep(A,'H(1.95, 1.9, 1.78)','H(1.3, 1.31, 1.4)')
# steel sheds: real paint colours, and two in three stand on brickwork
rep(A,'''    it = ge(half54.mul(V(T.y, yt(n, 2.4).mul(1.02))).greaterThan(0.5)''','''    shed85 = ge(i54.equal(_e(Ke.cladding)), z(1), z(0)).mul(ht).toVar(),
    i85 = ge(shed85.mul(V(Ki(a.add(55.3)), 0.66)).mul(V(T.y, 2.03)).greaterThan(0.5), ge(Ki(a.add(56.1)).lessThan(0.5), _e(Ke.brick_red), _e(Ke.brick_buff)), i54),
    it = ge(half54.mul(V(T.y, yt(n, 2.4).mul(1.02))).greaterThan(0.5)''')
rep(A,'ge(Ki(a.add(98.1)).lessThan(0.6), _e(Ke.brick_red), _e(Ke.brick_dark)), i54),','ge(Ki(a.add(98.1)).lessThan(0.6), _e(Ke.brick_red), _e(Ke.brick_dark)), i85),')
rep(A,'Ht = Q(H(0.84, 0.89, 0.94), H(0.54, 0.65, 0.8), _),','Ht = ge(_.lessThan(0.3), H(2.3, 2.33, 2.32), ge(_.lessThan(0.52), H(1.42, 1.47, 1.5), ge(_.lessThan(0.68), H(0.62, 0.68, 0.74), ge(_.lessThan(0.8), H(0.5, 0.72, 1.02), ge(_.lessThan(0.9), H(0.62, 0.8, 0.66), H(1.9, 1.8, 1.56)))))),')
# offices with a concrete frame: thin floor edges, narrow piers on some, weathered; sheds have neither frame nor coloured panels
rep(A,'n, W: W5, px: px5, py: py5, far: far5 });','n, W: W5, px: px5, py: py5, far: far5, shed: shed85, g5: g });')

# light through leaves: yellow-green but soft, so crowns do not glow like plastic
rep(A,'mul(H(1.05,1.15,.45)).mul(Z.sunCol).mul(M.mul(.8).add(v.mul(.13)).add(.02))','mul(H(1,1.02,.52)).mul(Z.sunCol).mul(M.mul(.62).add(v.mul(.09)).add(.015))')
rep(A,'mul(H(1.05,1.15,.45)).mul(Z.sunCol).mul(k.mul(.8).add(S.mul(.13)).add(.02))','mul(H(1,1.02,.52)).mul(Z.sunCol).mul(k.mul(.62).add(S.mul(.09)).add(.015))')
