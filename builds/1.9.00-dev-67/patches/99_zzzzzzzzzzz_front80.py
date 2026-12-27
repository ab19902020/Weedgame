# building fronts without the toy look (src/front80.js)
A='app.js';W='worker.js'
before(A,'function qdt() {\n',src('front80.js'))
# one set of numbers per building, and the windows of the upper floors
s=F[A];i=s.index('    x25 = lx5.add($t(v5, t5).mul(sg5).mul(dp5)),');
j=s.index('    X5 = { 20: x62.x, 21: x62.y, 30: x62.z, 23: x62.w };',i)
F[A]=s[:i]+'''    far5 = K(0.55, 1.5, yt(px5.div(hw5.mul(2).max(0.1)), py5.div(h5.max(0.1)))).toVar(),
    g5 = r.sub(le(r.div(32)).mul(32)),
    near5 = z(1).sub(far5).toVar(),
    k80 = kind80(p, a, g5),
    f80 = face80({ a, p, k: k80, lx: lx5, ly: ly5, hw: hw5, h: h5, W: W5, n, u5, px: px5, py: py5, near: near5, far: far5, N: N62, t5, sg: sg5, v5, w31, g5 }),
    rv62 = f80.shade,
    x62 = f80.X,
'''+s[j:]
# plaster and paint
rep(A,'''Q(H(1), Q(wt, Q(Q(c58, H(1.66, 1.63, 1.55), stu58), Q(H(1.5, 1.29, 0.96), H(1.5, 1.44, 1.32), V(p, 13)), ash58), P58), lt)''','''Q(H(1), plaster80(p, a).div(H(.392,.35,.337)), lt)''')
# brick: less glaring from one brick to the next, London stock is yellow going to soot
rep(A,'''q = Q(mt, Q(avg62, mt, Q(z(0.98), z(0.66), K(0.008, 0.06, ka(T.y)))).max(0), B.add(U).min(1)).toVar(),''','''br80 = ge(it.equal(_e(Ke.brick_dark)), z(0.6), ge(it.equal(_e(Ke.brick_buff)), z(0.46), z(0.86))),
    q = Q(mt, Q(avg62, mt, Q(br80, br80.mul(0.6), K(0.008, 0.06, ka(T.y)))).max(0).mul(ge(it.equal(_e(Ke.brick_buff)), Q(H(0.74,0.72,0.66), H(0.98,0.93,0.84), Ki(a.add(31.9))), H(1.06,1.08,1.12))), B.add(U).min(1)).toVar(),''')
# the plastered ground floor under a brick house: fewer, not white, cut like stone
rep(A,'V(Ki(a.add(51.3)), 0.62)','V(Ki(a.add(51.3)), 0.34)');rep(A,'V(Ki(a.add(51.3)), 0.2)','V(Ki(a.add(51.3)), 0.12)')
rep(A,'Ct = Q(Ct, H(0.86, 0.84, 0.78), stc58);','Ct = Q(Ct, plaster80(z(10), a).mul(0.96), stc58);\n    sm80.assign(stc58);')
rep(A,'''          .mul(z(1).sub(K(0.02, l58.add(0.1), Ve(j58, z(1).sub(j58)))))
          .mul(0.42)
          .mul(z(1).sub(K(0.1, 0.45, l58))),''','''          .mul(c5(z(0.013).sub(yt(z(0), Ve(Ve(j58, z(1).sub(j58)).mul(0.42), rx80))).div(qt.max(Yt)).add(1)).mul(Ve(z(1), z(0.026).div(qt))))
          .mul(0.3),''')
rep(A,'''    const ch58 = gf58''','''    const jr80 = Dt(T.x.div(0.94).add(le(T.y.div(0.42)).mul(0.5))),
      rx80 = Ve(jr80, z(1).sub(jr80)).mul(0.94);
    const ch58 = gf58''')
rep(A,'  Ct = Ct.mul(Ki(a.add(2.2)).mul(0.18).add(0.94)).mul(Et);','  const sm80 = z(0).toVar();\n  Ct = Ct.mul(Ki(a.add(2.2)).mul(0.18).add(0.94)).mul(Et);')
# brick arches over the windows
rep(A,'  const stone67 = Ct;','''  Ct = Q(Ct, Q(Ct.mul(0.35).add(ge(k80.stk.greaterThan(0.5), H(0.22, 0.13, 0.07), H(0.15, 0.062, 0.04))), H(0.3, 0.28, 0.24), f80.joint.mul(0.75)), f80.arch);
  const stone67 = Ct;''')
# frames and stonework
rep(A,'ge(R.lessThan(0.68), H(0.77, 0.76, 0.695), H(0.075, 0.102, 0.123))','frame80(p, a, k80)')
rep(A,'Px.assign(Q(Px, Q(H(0.53, 0.492, 0.41), H(0.66, 0.63, 0.55), P58), m(23)));\n      Px.assign(Q(Px, H(0.74, 0.73, 0.685), m(30)));','''const old80 = Js(It(k.x.add(k.z).mul(0.7), k.y.mul(0.22)), 1 / 1.7),
        new80 = Js(k.xz.add(k.y), 1 / 0.8);
      Px.assign(Q(Px, trim80(p, a, k80).mul(old80.g.mul(0.42).add(0.76)).mul(new80.r.mul(0.2).add(0.9)), m(23).add(m(30)).min(1)));''')
rep(A,'''      Q(H(0.012, 0.017, 0.021), H(0.05, 0.072, 0.084), K(0.12, 2.38, Re.mul(ii)))''','''      Q(H(0.012, 0.014, 0.015), H(0.03, 0.035, 0.037), K(0.12, 2.38, Re.mul(ii)))''')
rep(A,'''        Pdt(
          k,
          gi,
          po
            .mul(z(1).sub(uit.mul(0.62)))
            .mul(Q(z(0.5), z(0.9), Ki(xi.mul(17.3)).max(cn)))
            .mul(Q(Q(z(0.52), z(0.88), Oa.add(Rn.mul(0.5))), z(0.1), cn)),
        ),''','''        pn80.xyz.mul(po).mul(Q(z(1), z(0.45), cn)),''')
rep(A,'''    // glass: the room behind it, what it mirrors, and the light in it after dark
    _s(po.greaterThan(0.001), () => {
''','''    // glass: the room behind it, what it mirrors, and the light in it after dark
    _s(po.greaterThan(0.001), () => {
      const pn80 = pane80(k, gi, t5, xi.add(a.mul(0.013)), yt(T.y, 0), z(1)).toVar();
''')
# only the part of the sky a pane really sees
rep(A,'''    K(-0.05, 0.4, dit.y)
      .mul(0.72)
      .add(0.18)
      .mul(z(1).sub(uit.mul(0.6))),
    po,''','''    K(yt(z(11).sub(T.y), 0.5).div(15).sub(0.08), yt(z(11).sub(T.y), 0.5).div(15).add(0.16), dit.y)
      .mul(0.62)
      .add(0.07)
      .mul(z(1).sub(uit.mul(0.6))),
    po,''')
rep(A,'''  t.normalNode = Nb(
    gi,
    cit,
    Q(z(1), z(0.7), lt)''','''  t.receivedShadowNode = (s80) => s80.mul(f80.sun);
  const nb80 = (gi, cit, s80) =>
    oc(
      Ie(
        uk(gi, cit, s80)
          .add(t5.mul(sg5).mul(f80.rel.x))
          .add(H(0, 1, 0).mul(f80.rel.y)),
      ),
    );
  t.normalNode = nb80(
    gi,
    cit,
    Q(Q(z(1), z(0.7), lt), z(0.12), sm80)''')
rep(A,'const share = [N62, h, a, r, p, lx5, ly5, hw5, h5, px5, py5, far5, near5, rv62, x62,','const share = [N62, h, a, r, p, lx5, ly5, hw5, h5, px5, py5, far5, near5, k80.q1, k80.q2, k80.q3, k80.A, k80.B, k80.C, k80.D, f80.sun, rv62, f80.rel, f80.arch, f80.joint, x62, sm80,')
