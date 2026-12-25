// (dev-62) work done only where a pixel shows it. on: condition, k: 1 number, 2 pair, 3 colour, 4 four numbers
const gate62 = (on, k, f) =>
  Ue(() => {
    const R = (k === 1 ? z(0) : k === 2 ? It(0, 0) : k === 3 ? H(0) : ke(0, 0, 0, 0)).toVar();
    _s(on, () => {
      R.assign(f());
    });
    return R;
  })().toVar();
const only62 = (w, f) => gate62(w.greaterThan(0.001), 4, f);
// what stands in front is drawn first, so that what it hides costs nothing: solid things near to far, buildings, paving, land, leaves, sky
function class62(i) {
  const m = i.material,
    o = i.object;
  if (m.name === "Background.material") return 9;
  if (m.alphaTest > 0 && m.positionNode) return 5;
  const n = o.name;
  return n === "terrain" ? 4 : n === "ground" ? 3 : n === "buildings" ? 2 : 1;
}
function rank62(i) {
  const o = i.object;
  if (o._m62 !== i.material) {
    o._m62 = i.material;
    o._c62 = class62(i);
  }
  return o._c62;
}
function order62(a, b) {
  return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || rank62(a) - rank62(b) || a.z - b.z || a.id - b.id;
}
// light on leaves: sun, sky and lamps, without the mirror terms that leaves do not show
let Leaf62 = null;
function leaf62(m, alpha) {
  Leaf62 ||= class extends cA {
    direct({ lightDirection: t, lightColor: e, reflectedLight: s }) {
      const n = ji.dot(t).clamp();
      s.directDiffuse.addAssign(n.mul(e).mul(yb({ diffuseColor: eb })));
    }
    indirect(t) {
      const { ambientOcclusion: o, irradiance: e, iblIrradiance: i, reflectedLight: s } = t.context;
      s.indirectDiffuse.addAssign(
        e
          .mul(yb({ diffuseColor: eb }))
          .add(i.mul(eb.add(0.03)).mul(1 / Math.PI))
          .mul(o),
      );
    }
  };
  m.setupLightingModel = () => new Leaf62();
  m.alpha62 = alpha;
}
function qdt() {
  let o14 = wUt(), // the rooms behind the shop windows
    t = hM(),
    N62 = kA.toVar(); // the wall's own direction, without the bumps of the brick
  let e = Te("bA", "vec4").toVarying().setInterpolation("flat"),
    s = le(e.y.add(0.5)),
    a = s.sub(le(s.div(1e3)).mul(1e3)).toVar(),
    r = le(e.z.add(0.5)).toVar(),
    l = le(e.w.add(0.5)),
    c = le(l.div(32)),
    h = l.sub(c.mul(32)).toVar(),
    d = le(c.div(256)),
    u = c.sub(d.mul(256)),
    f = le(u.div(32)),
    p = u.sub(f.mul(32)).toVar(),
    w31 = V(30.5, h),
    n = ge(w31.greaterThan(0.5), le(e.x.div(8)).div(256).add(2.4), e.x),
    K5 = le(s.div(1e3)),
    k5 = le(K5.div(32)),
    hw5 = K5.sub(k5.mul(32)).mul(0.07).toVar(),
    h5 = k5.sub(le(k5.div(32)).mul(32)).mul(0.075).toVar(),
    lo5 = le(K5.div(1024)).mul(0.06),
    W5 = yt(e.x.sub(le(e.x.div(8)).mul(8)), 0.5),
    u5 = re(),
    lx5 = u5.x.sub(le(u5.x.div(W5)).add(0.5).mul(W5)).toVar(),
    ly5 = u5.y.sub(le(u5.y.div(n)).mul(n)).sub(lo5).toVar(),
    px5 = ka(u5.x).max(0.0004).toVar(),
    py5 = ka(u5.y).max(0.0004).toVar(),
    c5 = (v) => Gs(v, 0, 1),
    cov5 = (d, hwid, px) => c5(hwid.sub(d).div(px).add(0.5)).mul(Ve(z(1), z(hwid).mul(2).div(px))),
    box5 = (x, y, d) => c5(hw5.sub(d).sub(Rt(x)).div(px5).add(0.5)).mul(c5(Ve(y.sub(d), h5.sub(d).sub(y)).div(py5).add(0.5))),
    t5 = H(N62.z.negate(), 0, N62.x),
    sg5 = ge(
      Uz(u5.x)
        .mul($t(Uz(de), t5))
        .add(Vz(u5.x).mul($t(Vz(de), t5)))
        .greaterThan(0),
      z(1),
      z(-1),
    ),
    v5 = Ie(de.sub(qe)),
    dp5 = z(0.11).div(yt($t(v5, N62).negate(), 0.12)),
    x25 = lx5.add($t(v5, t5).mul(sg5).mul(dp5)),
    y25 = ly5.add(v5.y.mul(dp5)),
    far5 = K(0.55, 1.5, yt(px5.div(hw5.mul(2).max(0.1)), py5.div(h5.max(0.1)))).toVar(),
    o5 = Q(box5(lx5, ly5, z(0)), hw5.mul(2).mul(h5).div(W5.mul(n)), far5),
    in5 = Q(box5(x25, y25, z(0)), z(1), far5),
    era5 = V(8.5, p),
    odd5 = a.sub(le(a.div(2)).mul(2)),
    tri5 = a.sub(le(a.div(3)).mul(3)),
    g5 = r.sub(le(r.div(32)).mul(32)),
    bar5 = ge(
      era5.greaterThan(0.5),
      yt(cov5(Rt(y25.sub(h5.mul(0.5))), z(0.028), py5), ge(tri5.greaterThan(0.5), cov5(Rt(x25), z(0.016), px5), cov5(Rt(Rt(x25).sub(hw5.mul(0.33))), z(0.014), px5))),
      yt(cov5(Rt(x25), z(0.026), px5), cov5(Rt(y25.sub(h5).add(0.35)), z(0.025), py5)),
    ),
    fr5 = yt(z(1).sub(box5(x25, y25, z(0.07))), bar5)
      .mul(z(1).sub(far5))
      .add(far5.mul(0.2)),
    near5 = z(1).sub(far5).toVar(),
    band5 = (X, Y0, Y1) => c5(X.sub(Rt(lx5)).div(px5).add(0.5)).mul(c5(Ve(ly5.sub(Y0), z(Y1).sub(ly5)).div(py5).add(0.5))),
    sill5 = band5(hw5.add(0.06), z(-0.085), z(0)).mul(near5),
    sur5 = yt(band5(hw5.add(0.13), z(0), h5), band5(hw5.add(0.2), h5, h5.add(0.19)))
      .mul(z(1).sub(box5(lx5, ly5, z(0))))
      .mul(near5)
      .mul(era5),
    lin5 = band5(hw5.add(0.11), h5, h5.add(0.15)).mul(near5).mul(z(1).sub(era5)).mul(V(g5, 2.5)),
    wh5 = yt(V(8.5, p).mul(V(p, 10.5)), yt(V(11.5, p).mul(V(p, 12.5)), V(13.5, p).mul(V(p, 14.5)).mul(odd5))),
    rv62 = z(1).toVar(),
    x62 = only62(w31, () => {
      // the shade in the reveal round a painted-in window
      rv62.assign(
        z(1).sub(
          c5(
            o5
              .mul(z(1).sub(in5))
              .mul(0.46)
              .add(o5.mul(in5).mul(K(h5.sub(0.34), h5, y25)).mul(near5).mul(0.36))
              .add(band5(hw5.add(0.08), z(-0.2), z(-0.085)).mul(near5).mul(0.24)),
          ),
        ),
      );
      return ke(o5.mul(in5).mul(z(1).sub(fr5)), o5.mul(in5).mul(fr5), sur5.mul(wh5), c5(sill5.add(lin5).add(sur5.mul(z(1).sub(wh5)))));
    }),
    X5 = { 20: x62.x, 21: x62.y, 30: x62.z, 23: x62.w };
  X5[19] = c5(z(1).sub(X5[20]).sub(X5[21]).sub(X5[30]).sub(X5[23]));
  let m = (dl) => {
      const b = V(dl - 0.5, h).mul(V(h, dl + 0.5));
      return X5[dl] ? b.add(w31.mul(X5[dl])) : b;
    },
    A = V(0.5, h).mul(V(h, 1.5)),
    g = r.sub(le(r.div(32)).mul(32)).toVar(),
    x = V(31.5, r.sub(le(r.div(64)).mul(64))),
    b = le(r.div(64)).toVar(),
    y = V(0.5, b),
    w = pe(Gb, It(b.add(0.5).div(kD), z(0.5))).rgb.toVar(),
    v = V(70.5, b).mul(V(b, 84.5)),
    E = V(143.5, b).mul(V(b, 159.5)),
    T = re(),
    k = de,
    S = Ki(a).toVar(),
    _ = Ki(a.add(17.3)).toVar(),
    C = Ki(a.add(3.1)).toVar(),
    R = Ki(a.add(41.7)).toVar(),
    B = V(h, 1.5).add(m(4)).add(m(6)).add(m(19)),
    D = m(2).add(m(9)).add(m(13)),
    F = m(7),
    N = m(8),
    I = m(10),
    L = m(11),
    U = m(12),
    W = m(14),
    O = m(15),
    Y = m(16),
    j = m(17),
    J = m(18),
    et = V(2.5, h).mul(V(h, 3.5)),
    ot = V(4.5, h).mul(V(h, 5.5)),
    ht = V(0.5, g).mul(V(g, 2.5)),
    ct = V(1.5, g).mul(V(g, 2.5)),
    dt = V(7.5, g).mul(V(g, 8.5)),
    bt = V(5.5, g).mul(V(g, 6.5)),
    X = ge(
      S.lessThan(Q(z(0.4), z(0.2), ct)),
      _e(Ke.brick_red),
      ge(S.lessThan(Q(z(0.55), z(0.62), ct)), _e(Ke.brick_dark), ge(S.lessThan(0.8), _e(Ke.render), ge(S.lessThan(0.92), _e(Ke.pebbledash), _e(Ke.brick_buff)))),
    ),
    nt = ge(
      dt.greaterThan(0.5),
      _e(Ke.cladding),
      ge(
        bt.greaterThan(0.5),
        ge(S.lessThan(0.45), _e(Ke.concrete_wall), ge(S.lessThan(0.75), _e(Ke.brick_red), _e(Ke.render))),
        ge(g.equal(9), _e(Ke.stone), ge(S.lessThan(0.4), _e(Ke.brick_red), ge(S.lessThan(0.6), _e(Ke.brick_dark), _e(Ke.render)))),
      ),
    ),
    tt = ge(ht.greaterThan(0.5), X, nt),
    P58 = V(8.5, p),
    p58 = ge(p.lessThan(8.5), p, ge(p.lessThan(11.5), z(3), ge(p.equal(12), z(5), ge(p.equal(13), z(1), ge(p.equal(14), z(2), z(3)))))),
    ash58 = ge(p.equal(11), z(1), ge(p.equal(16), z(1), z(0))),
    stu58 = ge(p.equal(10), z(1), z(0)),
    i54 = ge(
      p58.equal(1),
      _e(Ke.brick_red),
      ge(
        p58.equal(2),
        _e(Ke.brick_dark),
        ge(
          p58.equal(3),
          _e(Ke.render),
          ge(p58.equal(4), _e(Ke.pebbledash), ge(p58.equal(5), _e(Ke.brick_buff), ge(p58.equal(6), _e(Ke.stone), ge(p58.equal(7), _e(Ke.concrete_wall), ge(p58.equal(8), _e(Ke.cladding), tt))))),
        ),
      ),
    ),
    half54 = ge(i54.equal(_e(Ke.render)), z(1), z(0))
      .mul(ht)
      .mul(V(Ki(a.add(97.3)), 0.45))
      .mul(z(1).sub(P58)),
    it = ge(half54.mul(V(T.y, yt(n, 2.4).mul(1.02))).greaterThan(0.5), ge(Ki(a.add(98.1)).lessThan(0.6), _e(Ke.brick_red), _e(Ke.brick_dark)), i54),
    st = ge(R.lessThan(Q(z(0.45), z(0.85), ct)), _e(Ke.roof_slate), _e(Ke.roof_clay)),
    rt = ge(et.greaterThan(0.5), _e(Ke.felt), ge(f.equal(1), _e(Ke.roof_slate), ge(f.equal(2), _e(Ke.roof_clay), ge(f.equal(3), _e(Ke.felt), st)))),
    ut = ge(B.add(U).greaterThan(0.5), it, ge(ot.greaterThan(0.5), ge(P58.greaterThan(0.5), it, _e(Ke.brick_red)), rt)),
    ft = It(T.x, T.y),
    mt = jr(ut, ft).toVar(),
    avg62 = pe(Fb, It(0.5)).depth(ut).level(12).rgb.toVar(),
    q = Q(mt, Q(avg62, mt, Q(z(0.98), z(0.66), K(0.008, 0.06, ka(T.y)))).max(0), B.add(U).min(1)).toVar(),
    lt = ge(it.equal(_e(Ke.render)), z(1), z(0)).mul(B).toVar(),
    At = ge(it.equal(_e(Ke.pebbledash)), z(1), z(0)).mul(B),
    xt = z(1)
      .sub(lt)
      .sub(At)
      .mul(ge(it.equal(_e(Ke.cladding)), z(0), z(1)))
      .mul(B),
    wt = ge(
      _.lessThan(0.26),
      H(1.52, 1.42, 1.2),
      ge(_.lessThan(0.5), H(1.62, 1.59, 1.5), ge(_.lessThan(0.66), H(1.5, 1.34, 1.04), ge(_.lessThan(0.8), H(1.32, 1.42, 1.32), ge(_.lessThan(0.92), H(1.28, 1.4, 1.5), H(1.52, 1.3, 1.2))))),
    ),
    n58 = le(_.mul(7.99)),
    c58 = ge(
      n58.lessThan(1),
      H(1.5, 0.72, 0.55),
      ge(
        n58.lessThan(2),
        H(1.55, 1.14, 0.42),
        ge(
          n58.lessThan(3),
          H(0.5, 0.93, 1.34),
          ge(n58.lessThan(4), H(0.78, 1.28, 0.98), ge(n58.lessThan(5), H(1.12, 0.86, 1.36), ge(n58.lessThan(6), H(1.52, 0.96, 1.0), ge(n58.lessThan(7), H(0.36, 0.86, 0.9), H(1.62, 1.52, 1.3))))),
        ),
      ),
    ),
    Ht = Q(H(0.84, 0.89, 0.94), H(0.54, 0.65, 0.8), _),
    jt = Ki(a.add(13.7)),
    pt = Q(H(0.815, 0.85, 0.92), H(1.235, 1.028, 0.825), jt),
    Et = Js(It(T.x.mul(0.35), T.y.mul(0.35)), 0.5)
      .g.sub(0.5)
      .mul(0.09)
      .add(1.04),
    Ct = q
      .mul(Q(H(1), Q(wt, Q(Q(c58, H(1.66, 1.63, 1.55), stu58), Q(H(1.5, 1.29, 0.96), H(1.5, 1.44, 1.32), V(p, 13)), ash58), P58), lt))
      .mul(Q(H(1), pt, xt))
      .mul(Q(H(1), H(1.3), At))
      .mul(Q(H(1), Ht.mul(1.3), ge(it.equal(_e(Ke.cladding)), z(1), z(0))));
  Ct = Ct.mul(Ki(a.add(2.2)).mul(0.18).add(0.94)).mul(Et);
  let Yt = ka(T.x).max(1e-4).toVar(),
    qt = ka(T.y).max(1e-4).toVar(),
    Jt = z(1)
      .sub(K(0.015, 0.055, qt))
      .mul(xt),
    Wt = T.y.div(0.075),
    me = Dt(T.x.div(0.225).add(le(Wt).mul(0.5))),
    ce = Dt(Wt),
    Ee = Ve(ce, z(1).sub(ce)),
    Ge = Ve(me, z(1).sub(me)).mul(3),
    Se = z(1).sub(K(0.012, 0.111, Ve(Ee, Ge))),
    is = Jt.mul(z(1).sub(K(0.045, 0.14, Yt)));
  Ct = Q(Ct, Ct.mul(0.36).add(H(0.178, 0.164, 0.144)), Se.mul(is).mul(0.75));
  let cs = lt.mul(K(0.78, 0.96, Js(It(T.x.mul(2.2), z(0.3)), 0.4).r)).mul(K(0.2, 4, T.y));
  Ct = Ct.mul(z(1).sub(cs.mul(0.225)));
  let Fs = Js(It(T.x.mul(0.7), T.y), 1 / 0.2),
    $e = ht
      .mul(m(1))
      .mul(V(Ki(a.add(8.8)), 0.34))
      .mul(V(T.x, Q(z(1.4), z(6), C)))
      .mul(V(T.y, Q(z(1.1), z(4.6), _)))
      .mul(V(0.4, Fs.r));
  Ct = Q(Ct, H(0.07, 0.2, 0.06).mul(Fs.g.mul(0.55).add(0.6)), $e);
  let rs = z(1).sub(K(z(0.3).sub(qt), z(0.3).add(qt), T.y)),
    ds = z(1).sub(K(z(0.02).sub(qt), z(0.02).add(qt), T.y)),
    Ei = z(1)
      .sub(K(0, 0.08, Ve(Dt(T.y.div(0.24)), z(1).sub(Dt(T.y.div(0.24))))).mul(z(1).sub(K(0.03, 0.1, qt))))
      .mul(0.18),
    Ii = Q(H(0.24, 0.23, 0.22), H(0.32, 0.29, 0.26), C);
  ((Ct = Q(Ct, Ct.mul(0.72), rs.mul(z(1).sub(ds)))), (Ct = Q(Ct, Q(Ct.mul(0.62), Ii, 0.48).mul(z(1).sub(Ei)), ds)));
  let En = z(1)
    .sub(K(z(0.014).sub(qt), z(0.014).add(qt), Rt(T.y.sub(0.18))))
    .mul(Ve(z(1), z(0.018).div(qt)));
  Ct = Ct.mul(z(1).sub(En.mul(0.38)));
  let hi = Js(It(T.x.mul(1.3), T.y.mul(2.4)), 0.85),
    da = hi.r,
    ya = K(0.56, -0.05, T.y).mul(V(-0.15, T.y)).mul(da.mul(0.55).add(0.45));
  Ct = Ct.mul(z(1).sub(ya.mul(0.31))).mul(hi.g.sub(0.5).mul(0.09).add(1));
  Ct = Q(Ct, H(0.74, 0.72, 0.66), half54.mul(m(19)).mul(z(1).sub(K(0.055, 0.075, Rt(T.y.sub(yt(n, 2.4).mul(1.02)))))));
  {
    const fh58 = yt(n, 2.4),
      gf58 = V(T.y, fh58).mul(B).mul(P58),
      stc58 = gf58.mul(ge(p.equal(12), V(Ki(a.add(51.3)), 0.62), ge(p.equal(13), V(Ki(a.add(51.3)), 0.2), z(0))));
    Ct = Q(Ct, H(0.86, 0.84, 0.78), stc58);
    const ch58 = gf58.mul(stc58.add(ash58).add(stu58).min(1)),
      j58 = Dt(T.y.div(0.42)),
      l58 = qt.div(0.42);
    Ct = Ct.mul(
      z(1).sub(
        ch58
          .mul(z(1).sub(K(0.02, l58.add(0.1), Ve(j58, z(1).sub(j58)))))
          .mul(0.42)
          .mul(z(1).sub(K(0.1, 0.45, l58))),
      ),
    );
    const k58 = T.y.div(0.36),
      o58 = Dt(T.x.div(0.82).add(le(k58).mul(0.5))),
      r58 = Dt(k58);
    Ct = Ct.mul(
      z(1).sub(
        ash58
          .mul(B)
          .mul(z(1).sub(ch58))
          .mul(z(1).sub(K(0, 0.055, Ve(Ve(r58, z(1).sub(r58)), Ve(o58, z(1).sub(o58)).mul(2.3)))))
          .mul(0.2)
          .mul(z(1).sub(K(0.04, 0.15, qt))),
      ),
    );
  }
  Ct = front58(Ct, T, a, { w31, P58, lx: lx5, ly: ly5, hw: hw5, h: h5, lo: lo5, n, W: W5, px: px5, py: py5, far: far5 });
  Ct = weather58(Ct, T, a, { B, lt, brick: is, w31, lx: lx5, ly: ly5, hw: hw5, h: h5, n, near: near5 });
  const stone67 = Ct;
  let ii = yt(n, 2.4).toVar(),
    Ai = le(yt(T.y, 0).div(ii)),
    Re = Dt(yt(T.y, 0).div(ii)),
    vs = ge(ht.greaterThan(0.5), Q(z(2.4), z(3.2), C), ge(bt.greaterThan(0.5), Q(z(1.5), z(3), C), Q(z(2.6), z(4), C))),
    width54 = e.z.sub(r).mul(256),
    fit54 = width54.div(le(width54.div(vs).add(0.5)).max(1)),
    pitch54 = ge(width54.greaterThan(0.001), fit54.max(0.1), vs),
    ti = le(T.x.div(pitch54)),
    We = Dt(T.x.div(pitch54)),
    hs = Yt,
    Zs = qt,
    Cn = (dl, ul, fl) =>
      z(1)
        .sub(K(ul.sub(fl), ul.add(fl), dl))
        .mul(Ve(z(1), ul.div(fl))),
    Wi = le(Ki(a.add(61.7)).mul(3)),
    Rn = bt.mul(V(0.5, Wi)).mul(V(Wi, 1.5)),
    Oa = bt.mul(V(1.5, Wi)),
    Xo = V(2.5, g).mul(V(g, 3.5)),
    hf = Q(Q(ge(dt.greaterThan(0.5), z(0.9), z(0.78)), z(0.84), Rn), z(0.975), Oa),
    by = Xo.mul(V(Ki(a.add(71.3)), 0.6)),
    yy = le(Ki(a.add(72.1)).mul(2)).add(2),
    wy = ti.add(le(Ki(a.add(73.7)).mul(3))),
    Od = by.mul(V(wy.sub(le(wy.div(yy)).mul(yy)), 0.5)).mul(V(0.5, Ai)),
    t0 = le(Ki(a.add(75.5)).mul(4)).add(1),
    df = Xo.mul(V(Ki(a.add(75.9)), 0.7))
      .mul(V(Rt(ti.sub(t0)), 0.5))
      .mul(z(1).sub(Od)),
    Rr = Q(Q(Q(Q(ge(dt.greaterThan(0.5), z(0.72), z(0.38)), z(0.3), Rn), z(0.03), Oa), z(0.035), Od), z(0.12), df),
    Vg = x.mul(A).mul(V(0.5, Ai)),
    Qg = x.mul(z(1).sub(A)).mul(V(Ai, 0.5)),
    Ud = Q(Q(Rr, z(0.46), Vg), z(0.68), Qg),
    $n = Q(Q(Q(hf, z(0.93), df), z(0.7), Vg), z(0.85), Qg),
    gi = N62,
    ln = Uz(k),
    Wg = Vz(k),
    Br = Uz(T.x),
    Mh = Vz(T.x),
    Ua = Ta(Wg, gi).mul(Br).add(Ta(gi, ln).mul(Mh)),
    Vd = Ie(Ua.sub(gi.mul($t(gi, Ua))).add(H(1e-5, 0, 1e-5))),
    Qd = Ie(de.sub(qe)),
    yc = $t(Qd, Vd),
    Zo = Qd.y,
    wc = yt($t(Qd, gi.negate()), 0.05),
    e0 = K(0.86, 0.995, Re)
      .mul(V(0.5, Ai))
      .mul(B)
      .mul(z(1).sub(Oa))
      .mul(
        Js(It(T.x.mul(0.85), z(0.42)), 0.55)
          .r.mul(0.55)
          .add(0.45),
      );
  Ct = Ct.mul(z(1).sub(e0.mul(0.22)));
  let s0 = Q(z(0.11), z(0.155), xt.mul(ht.add(Xo).min(1)))
      .div(wc)
      .mul(z(1).sub(dt))
      .mul(z(1).sub(Oa)),
    Mc = We.add(yc.mul(s0).div(vs)),
    zr = Re.add(Zo.mul(s0).div(ii)),
    bs = z(0.16).div(wc),
    Da = Re.add(Zo.mul(bs).div(ii)),
    cn = m(25),
    po = m(20).add(m(25)),
    qd = cn.greaterThan(0.5),
    ky = ge(qd, z(6), z(3.2)),
    Jg = vs.mul(0.5),
    ff = Mc.sub(0.5).mul(vs),
    W1 = ge(qd, Da.mul(ii), zr.mul(ii)),
    pf = ky.div(wc),
    mf = ge(qd, z(1e4), ge(yc.greaterThan(0), Jg.sub(ff), Jg.add(ff)).div(Rt(yc).max(0.001))),
    Af = ge(Zo.lessThan(0), W1.div(Zo.negate().max(0.001)), z(1e4)),
    Yd = ge(Zo.greaterThan(0), ii.sub(W1).div(Zo.max(0.001)), z(1e4)),
    Sh = Ve(Ve(pf, mf), Ve(Af, Yd)),
    rl = V(pf, Sh.add(1e-4)),
    Hs = V(mf, Sh.add(1e-4)).mul(z(1).sub(rl)),
    Ti = V(Af, Sh.add(1e-4)).mul(z(1).sub(rl)).mul(z(1).sub(Hs)),
    xi = ge(qd, DD(H(a, z(0), z(0))), DD(H(a, Ai, ti))),
    gr = Q(H(0.55, 0.5, 0.42), H(0.42, 0.48, 0.5), Ki(xi.mul(91))),
    ll = ge(rl.greaterThan(0.5), gr, ge(Hs.greaterThan(0.5), gr.mul(0.75), ge(Ti.greaterThan(0.5), H(0.22, 0.16, 0.12), H(0.75, 0.74, 0.7)))),
    gf = W1.add(Zo.mul(Sh)),
    a2 = ge(qd, T.x.add(yc.mul(Sh)), ff.add(yc.mul(Sh))),
    tx = wc.mul(Sh),
    mo = z(1).sub(K(0.03, 0.1, yt(hs, Zs))),
    cl = rl
      .mul(z(1).sub(cn))
      .mul(V(gf, Q(z(0.7), z(1.1), xi)))
      .mul(V(Rt(a2.sub(xi.sub(0.5).mul(vs))), vs.mul(0.25)))
      .mul(Q(z(0.15), z(0.6), mo)),
    hl = V(35.5, b)
      .mul(V(b, 41.5))
      .add(V(159.5, b).mul(V(b, 167.5))),
    q1 = V(41.5, b).mul(V(b, 49.5)).add(V(167.5, b)),
    _h = E.add(hl).add(q1).min(1),
    o22 = hl.add(q1.mul(2)).add(E.mul(3)),
    r2 = Q(z(1.6), z(2.4), _h),
    b6 = cn
      .mul(Q(rl.add(Hs).min(1), rl, _h))
      .mul(V(gf, r2))
      .mul(mo),
    gS = ge(rl.greaterThan(0.5), a2, tx),
    xS = pe(o14, It(Dt(gS.div(4).add(xi.mul(0.71))), o22.add(gf.div(r2).clamp(0.006, 0.994)).div(4))).rgb,
    Bn = ll.mul(z(1).sub(cl));
  ((Bn = Q(Bn, ll.mul(Q(H(0.4, 0.4, 0.42), H(0.95, 0.78, 0.58), _h)), cn)),
    (Bn = Q(Bn, H(0.05, 0.05, 0.055), cn.mul(z(1).sub(_h)).mul(V(2.75, gf)).mul(rl.add(Hs).min(1)))),
    (Bn = Q(Bn, Bn.mul(0.5), cn.mul(z(1).sub(rl)).mul(z(1).sub(Hs)).mul(z(1).sub(Ti)))),
    (Bn = Q(Bn, xS.mul(1.13), b6)));
  let bS = z(1).sub(rl).mul(z(1).sub(Hs)).mul(z(1).sub(Ti)),
    Sy = cn
      .mul(bS)
      .mul(V(Dt(tx.div(1.6)), 0.12))
      .mul(V(Rt(Dt(a2.div(2.4)).sub(0.5)), 0.38));
  Bn = Q(Bn, H(2.42, 2.19, 1.83), Sy);
  let _y = a2.div(3.25).add(xi.mul(3)),
    ex = le(_y),
    Cy = Ki(ex.add(xi.mul(11))),
    hO = V(Cy, 0.54),
    y6 = Z.t.mul(0.48).add(Cy.mul(37)),
    yS = kt(y6).mul(1.28).clamp(-1, 1),
    w6 = Dt(_y).sub(0.5).sub(yS.mul(0.31)).mul(3.25),
    Y1 = gf.mul(Cy.mul(0.23).add(0.92)),
    wS = Rt(kt(yS.mul(14)))
      .mul(0.15)
      .add(0.064),
    MS = V(Rt(Rt(w6).sub(wS)), 0.067).mul(V(Y1, 0.78)),
    vS = V(Rt(w6), z(0.21).sub(yt(Y1.sub(1.29), 0).mul(0.44)))
      .mul(V(0.74, Y1))
      .mul(V(Y1, 1.5)),
    ES = yt(MS, vS).mul(V(0, Y1)),
    TS = V(fe(It(w6, Y1.sub(1.6))), 0.122),
    dO = cn.mul(z(1).sub(_h)).mul(rl).mul(hO).mul(ES.add(TS).min(1)).mul(mo),
    uO = Q(H(0.08, 0.09, 0.12), H(0.35, 0.12, 0.1), Ki(ex.mul(5.3)));
  ((Bn = Q(Bn, Q(uO, H(0.55, 0.4, 0.32), TS.mul(0.9)), dO)), (Bn = Bn.mul(Cs(Sh.mul(-0.12)))), (Bn = Q(gr.mul(0.55), Bn, z(1).sub(K(0.05, 0.18, yt(hs, Zs))))));
  let j1 = z(1).sub(cn),
    kS = Ki(xi.mul(23.7)),
    M6 = Ki(xi.mul(41.3)),
    sx = zr
      .sub(Ud)
      .div(yt($n.sub(Ud), 0.1))
      .clamp(0, 1),
    Ry = kt(sx.mul(3.14159)).mul(0.12).mul(V(0.4, kS)),
    v6 = Jg.mul(Q(z(0.46), z(0.68), kS).add(Ry)),
    SS = kt(ff.mul(28).add(xi.mul(14)))
      .mul(0.11)
      .mul(mo)
      .add(0.92),
    $1 = ht
      .add(Xo)
      .min(1)
      .mul(j1)
      .mul(V(xi, 0.52))
      .mul(K(v6.sub(hs), v6.add(hs), Rt(ff))),
    _S = ht
      .add(Xo)
      .min(1)
      .mul(j1)
      .mul(V(0.52, xi))
      .mul(V(xi, 0.72))
      .mul(z(0.48).add(kt(ff.mul(38)).mul(0.06).mul(mo))),
    CS = ii.mul(Q(z(0.42), z(0.84), Ki(xi.mul(7)))),
    fO = ht.add(Xo).min(1).mul(V(0.72, xi)).mul(V(xi, 0.88)),
    pO = bt.mul(V(xi, 0.45)),
    RS = fO
      .add(pO)
      .min(1)
      .mul(j1)
      .mul(K(CS.sub(Zs), CS.add(Zs), W1)),
    BS = Q(
      z(0.82),
      V(0.32, Dt(W1.mul(11)))
        .mul(0.26)
        .add(0.66),
      mo,
    ),
    Ch = Q(Q(H(0.33, 0.24, 0.205), H(0.816, 0.728, 0.602), Ki(xi.mul(37))), H(0.246, 0.353, 0.425), V(0.7, M6)).mul(SS),
    X1 = Q(H(0.74, 0.72, 0.67), H(0.58, 0.62, 0.66), bt).mul(BS);
  ((Bn = Q(Bn, Ch, $1)), (Bn = Q(Bn, X1, RS)), (Bn = Q(Bn, H(0.78, 0.78, 0.76), _S)));
  Bn = Q(Bn, w, cn.mul(y).mul(0.09));
  let ix = Q(z(0.045), Z.roomsAwake, Z.night),
    zy = K(M6.sub(0.035), M6.add(0.035), ix).add(cn).min(1),
    E6 = Q(
      H(1, 0.562, 0.247),
      H(0.709, 0.852, 1),
      Q(
        V(0.75, Ki(xi.mul(13))),
        z(1)
          .sub(_h)
          .mul(0.42)
          .add(Ki(a.add(17)).mul(0.4)),
        cn,
      ),
    ),
    zS = Js(k.xz, 1 / 3.1).g.toVar(),
    xf = ge(rt.equal(_e(Ke.roof_slate)), z(1), z(0)),
    nx = V(Ki(a.add(5.7)), 0.42).mul(z(1).sub(xf)),
    l2 = z(1).sub(xf).sub(nx),
    T6 = Q(Q(z(0.33), z(0.165), nx), z(0.3), xf),
    k6 = Q(Q(z(0.33), z(0.1), nx), z(0.22), xf),
    DS = le(T.y.div(k6)),
    FS = T.x.div(T6).add(Dt(DS.mul(0.5)).mul(z(1).sub(l2))),
    Tyt = le(FS),
    mO = Dt(FS),
    Qst = Dt(T.y.div(k6)),
    NS = DD(H(DS.mul(1.37), Tyt.mul(0.71), a.mul(0.013))),
    kyt = yt(hs.div(T6), Zs.div(k6)),
    IS = z(1).sub(K(0.22, 0.65, kyt)),
    Syt = K(0.7, 1, Qst)
      .mul(0.53)
      .add(
        z(1)
          .sub(K(0, 0.1, Qst))
          .mul(-0.08),
      ),
    _yt = z(1)
      .sub(K(0, Q(z(0.045), z(0.02), l2), Ve(mO, z(1).sub(mO))))
      .mul(Q(z(0.5), z(0.25), l2)),
    Cyt = l2.mul(kt(mO.mul(6.2832)).mul(0.1)),
    Ryt = Q(
      z(0.86),
      z(1)
        .sub(Syt)
        .sub(_yt)
        .add(Cyt)
        .add(NS.sub(0.5).mul(Q(z(0.385), z(0.28), l2))),
      IS,
    ),
    Byt = Q(H(0.062, 0.07, 0.088), H(0.135, 0.142, 0.15), _).mul(Q(H(1), H(1.12, 0.98, 1.1), V(0.82, NS).mul(IS))),
    zyt = Q(Q(H(0.2, 0.074, 0.044), H(0.15, 0.06, 0.038), NS.mul(IS).add(_.mul(0.4)).min(1)), H(0.13, 0.05, 0.03), V(0.9, NS).mul(IS).mul(0.7)),
    Dyt = ge(_.lessThan(0.4), H(0.09, 0.055, 0.04), ge(_.lessThan(0.72), H(0.15, 0.062, 0.042), H(0.075, 0.075, 0.08))),
    Wst = Byt.mul(xf).add(zyt.mul(nx)).add(Dyt.mul(l2)),
    Fyt = Gs($t(q, H(0.333)).div($t(avg62, H(0.333)).max(0.02)), 0.6, 1.4),
    Nyt = z(1).sub(
      Cn(
        Rt(Dt(T.x.div(0.45)).sub(0.5))
          .sub(0.5)
          .abs(),
        z(0.03),
        hs.div(0.45),
      ).mul(0.35),
    ),
    Iyt = m(2),
    Gyt = Q(Wst.mul(Q(z(0.9), Nyt, m(9))).mul(Q(z(0.93), z(0.92), xf)), Wst.mul(Ryt), Iyt)
      .mul(Q(z(1), Fyt, 0.3))
      .mul(Q(H(1), H(0.54, 0.79, 0.42), K(0.54, 0.79, zS).mul(Q(z(0.49), z(0.25), xf))))
      .mul(Ki(a.add(9.9)).mul(0.3).add(0.81)),
    Lyt = Rt(Dt(T.x.mul(0.95).add(_)).sub(0.5)),
    Pyt = z(1)
      .sub(K(0.012, hs.add(0.045), Lyt))
      .mul(z(1).sub(K(0.08, 0.45, hs))),
    Hyt = q
      .mul(zS.mul(0.18).add(0.91))
      .mul(z(1).sub(Pyt.mul(0.21)))
      .mul(
        ge(
          P58.greaterThan(0.5),
          ge(_.lessThan(0.45), H(0.42, 0.44, 0.47), ge(_.lessThan(0.8), H(0.66, 0.69, 0.73), H(1.05, 1.01, 0.92))),
          ge(V(3.5, g).mul(V(0.5, _)).greaterThan(0.5), H(1.12, 1.12, 1.1), H(0.72, 0.72, 0.73)),
        ),
      );
  let bO = ge(R.lessThan(0.8), H(0.74, 0.73, 0.7), ge(R.lessThan(0.93), H(0.035, 0.035, 0.04), H(0.17, 0.1, 0.055))),
    Kyt = ge(_.lessThan(0.22), H(0.75), H(0.03, 0.03, 0.032));
  let Jyt = Ve(T.x, z(0.95).sub(T.x)),
    t4t = Ve(T.y, z(1).sub(T.y)),
    e4t = z(1).sub(K(0.035, 0.05, Ve(Jyt, t4t.mul(0.78)))),
    s4t = z(1).sub(K(0.2, 0.22, fe(It(T.x.sub(0.475), T.y.sub(0.5).mul(0.78))))),
    Xst = Q(Q(w.mul(0.8), H(0.75, 0.68, 0.5), s4t.mul(0.85)), H(0.62, 0.45, 0.12), e4t),
    i4t = V(0.5, Dt(T.x.div(Q(z(0.23), z(0.48), Ki(a.add(2.8)))))).mul(V(0.35, Ki(a.add(31.3)))),
    n4t = Q(w.mul(0.85).max(H(0.03)), H(0.78, 0.74, 0.62), i4t).mul(Q(z(1), z(0.82), V(T.y, z(0)))),
    a4t = V(0, T.y).max(V(Rt(Dt(T.x.div(0.3)).sub(0.5)).mul(0.3), T.y.add(0.22).sub(0.06))),
    Zst = Js(k.xz.add(It(k.y, k.y.mul(0.7))), 1 / 0.25),
    o4t = Q(H(0.05, 0.13, 0.04), Q(H(0.85, 0.034, 0.135), Q(H(0.94, 0.52, 0.04), H(0.74, 0.29, 0.84), _), V(0.5, Zst.g)), V(0.55, Zst.r)),
    r4t = Q(Q(H(0.03, 0.032, 0.035), w.mul(0.45), y.mul(0.7)), H(0.62, 0.6, 0.55), V(0.78, Ki(a.add(52.1))));
  let cit = Jp(ut, ft),
    LS = gUt(k),
    vO = LS.y,
    C4t = LS.z,
    rx = Js(It(T.x, T.y), 1 / 0.6),
    R4t = z(1)
      .sub(K(0.02, 0.13, vO.add(rx.r.sub(0.5).mul(0.1))))
      .mul(B),
    B4t = z(1)
      .sub(K(0.08, 0.85, vO.add(rx.g.sub(0.5).mul(0.35))))
      .mul(B),
    z4t = z(1)
      .sub(K(0, 0.022, Rt(rx.b.sub(0.5))))
      .mul(z(1).sub(K(0.25, 1.4, vO)))
      .mul(B)
      .mul(z(1).sub(po));
  const bare = B.add(U).min(1),
    roof = D.add(et).min(1),
    trim = V(20.5, h).add(w31).min(1),
    sign = J.add(W).add(O).add(Y).add(j).min(1),
    wO = F.add(N).add(L).add(I).add(sign).min(1),
    Px = H(0).toVar(),
    glow = H(0).toVar(),
    dit = sc(rM().negate(), gi),
    away = z(1).sub(yt($t(gi, rM()), 0)),
    uit = Le(away, 3),
    bf = V(0.004, Z.bFire.w),
    hurt = V(0.5, Z.bdN);
  // worked out once, before any branch
  const share = [N62, h, a, r, p, lx5, ly5, hw5, h5, px5, py5, far5, near5, rv62, x62, S, _, C, R, qt, Yt, g, b, it, rt, ut, mt, avg62, q, lt, w, ii, zS];
  t.colorNode = Ue(() => {
    Px.assign(H(0));
    glow.assign(H(0));
    // walls, garage doors
    _s(bare.add(w31).greaterThan(0.001), () => {
      Px.assign(stone67.mul(Q(z(1), z(0.86), Z.wet)));
    });
    // roofs
    _s(D.greaterThan(0.5), () => {
      Px.assign(slate58(Gyt, T, a, D).mul(z(1).sub(m(9).mul(0.3))));
    });
    _s(et.greaterThan(0.5), () => {
      Px.assign(flat58(Hyt, k, a, ka(k.x).max(ka(k.z)), et));
    });
    Px.addAssign(
      q
        .mul(ot)
        .add(bO.mul(F.add(L.mul(0.92))))
        .add(Kyt.mul(N))
        .add(H(0.42, 0.2, 0.1).mul(I)),
    );
    // shop signs, awnings, flower boxes
    _s(sign.greaterThan(0.001), () => {
      Px.addAssign(
        r4t
          .mul(J)
          .add(Xst.mul(W))
          .add(H(0.018, 0.018, 0.02).mul(O))
          .add(n4t.mul(a4t.mul(0.25).add(0.75)).mul(Y))
          .add(o4t.mul(j)),
      );
      glow.addAssign(Xst.mul(W).mul(Z.night).mul(0.5));
    });
    Px.mulAssign(Q(z(1), Q(z(0.8), z(0.6), roof), Z.wet.mul(z(1).sub(bare.max(trim)))));
    Px.assign(Q(Px, lM, xk(gi, k).mul(roof)));
    // the parts made of their own geometry, and the frames of the city fronts
    _s(trim.greaterThan(0.001), () => {
      Px.assign(Q(Px, ge(R.lessThan(0.68), H(0.77, 0.76, 0.695), H(0.075, 0.102, 0.123)), m(21)));
      _s(m(22).greaterThan(0.5), () => {
        const door = doorLook54(T, Yt, qt, a, Ki);
        Px.assign(door.col);
        glow.addAssign(
          door.glass
            .mul(H(1, 0.6, 0.28))
            .mul(Z.night)
            .mul(V(0.45, Ki(a.add(12.9))))
            .mul(0.55),
        );
      });
      Px.assign(Q(Px, Q(H(0.53, 0.492, 0.41), H(0.66, 0.63, 0.55), P58), m(23)));
      Px.assign(Q(Px, H(0.74, 0.73, 0.685), m(30)));
      Px.assign(Q(Px, H(0.72, 0.41, 0.119), m(24)));
      Px.assign(Q(Px, H(0.035, 0.063, 0.078), m(26)));
      Px.assign(Q(Px, ge(S.lessThan(0.36), H(0.054, 0.28, 0.278), ge(S.lessThan(0.69), H(0.52, 0.103, 0.062), H(0.098, 0.193, 0.324))), m(27)));
      Px.assign(Q(Px, H(0.282, 0.162, 0.078), m(28)));
      Px.assign(Q(Px, H(0.94, 0.71, 0.405), m(29)));
      glow.addAssign(
        m(29)
          .mul(H(1, 0.58, 0.21))
          .mul(Z.night)
          .mul(2.2),
      );
    });
    // glass: the room behind it, what it mirrors, and the light in it after dark
    _s(po.greaterThan(0.001), () => {
      const day = z(1).sub(Z.night),
        lamp = zy.mul(Q(z(0.55), Q(z(0.38), z(0.74).add(Ki(a.add(7)).mul(0.34)), Z.night), cn)).mul(
          gf
            .div(ii)
            .mul(0.6)
            .add(0.55)
            .mul(Q(z(0.8), z(1.15), rl)),
        ),
        room = Bn.toVar();
      Px.assign(
        Q(
          Px,
          Q(H(0.012, 0.017, 0.021), H(0.05, 0.072, 0.084), K(0.12, 2.38, Re.mul(ii)))
            .mul(Ki(xi.mul(51.7)).mul(1.1).add(0.5))
            .add(room.mul(Ki(xi.mul(17.9)).mul(0.3).add(0.24))),
          po,
        ),
      );
      glow.addAssign(
        room
          .mul(po)
          .mul(
            E6.mul(lamp)
              .add(day.mul(Q(z(0.07), z(0.04), Z.cover)))
              .add(cn.mul(day).mul(0.45)),
          )
          .mul(z(1).sub(Le(away, 2).mul(0.82))),
      );
      glow.addAssign(
        H(Z.horizon)
          .mul(0.05)
          .mul(po)
          .mul(z(1).sub(K(-0.05, 0.35, dit.y)))
          .mul(z(1).sub(Z.night.mul(0.85)))
          .mul(z(1).sub(cn.mul(0.6))),
      );
      glow.addAssign(
        Pdt(
          k,
          gi,
          po
            .mul(z(1).sub(uit.mul(0.62)))
            .mul(Q(z(0.5), z(0.9), Ki(xi.mul(17.3)).max(cn)))
            .mul(Q(Q(z(0.52), z(0.88), Oa.add(Rn.mul(0.5))), z(0.1), cn)),
        ),
      );
      _s(bf.greaterThan(0.5), () => {
        glow.addAssign(
          H(1.6, 0.55, 0.12)
            .mul(po)
            .mul(z(1).sub(K(Z.bFire.z.mul(0.8), Z.bFire.z.mul(1.08), fe(k.xz.sub(Z.bFire.xy)))))
            .mul(Z.bFireHeat)
            .mul(V(0.3, Ki(xi.mul(5.1))))
            .mul(
              kt(Z.t.mul(9).add(k.x.mul(1.3)))
                .mul(0.15)
                .add(kt(Z.t.mul(23).add(k.z)).mul(0.08))
                .add(0.8),
            ),
        );
      });
    });
    // a wet roof mirrors the sky
    _s(D.mul(Z.wet).greaterThan(0.02), () => {
      glow.addAssign(Pdt(k, gi, Z.wet.mul(0.25)));
    });
    // shell holes, cracks and soot, only while something is broken
    _s(hurt.greaterThan(0.5), () => {
      Px.assign(Q(Px, Px.mul(0.62).add(H(0.06, 0.055, 0.05)), B4t.mul(0.75)));
      Px.assign(Q(Px, Q(H(0.33, 0.15, 0.09), H(0.45, 0.43, 0.4), V(0.5, rx.a)).mul(rx.r.mul(0.5).add(0.6)), R4t));
      Px.mulAssign(z(1).sub(z4t.mul(0.6)));
      Px.assign(Q(Px, H(0.025, 0.022, 0.02), LS.w.mul(rx.r.mul(0.6).add(0.55)).mul(B.add(po).add(wO).min(1)).clamp(0, 1).mul(0.92)));
      const shot = po.mul(C4t),
        web = z(1)
          .sub(
            K(
              0,
              0.035,
              Rt(Dt(rx.g.mul(7)).sub(0.5))
                .sub(0.44)
                .abs(),
            ),
          )
          .mul(shot);
      Px.assign(Q(Q(Px, H(0.012, 0.012, 0.014), shot.mul(0.75)), H(0.42, 0.45, 0.46), web.mul(0.55)));
      glow.mulAssign(z(1).sub(shot.mul(0.7)));
    });
    _s(bf.greaterThan(0.5), () => {
      Px.assign(
        Q(
          Px,
          H(0.02, 0.018, 0.016),
          z(1)
            .sub(K(Z.bFire.z.mul(0.8), Z.bFire.z.mul(1.08), fe(k.xz.sub(Z.bFire.xy))))
            .mul(Z.bFire.w)
            .mul(
              Js(It(k.x.add(k.z).mul(0.7), k.y.mul(0.25)), 1 / 1.6)
                .r.mul(0.7)
                .add(0.45),
            )
            .clamp(0, 0.92),
        ),
      );
    });
    Px.mulAssign(rv62);
    return Px.mul(Sa(k));
  })();
  t.roughnessNode = Q(
    Q(
      Q(
        cit.b
          .mul(0.32)
          .add(0.62)
          .add(Ki(a.add(29.1)).sub(0.5).mul(0.12).mul(B))
          .clamp(0.45, 0.96),
        z(0.35),
        Z.wet.mul(roof.add(B.mul(0.4))),
      ),
      z(0.4),
      wO,
    ),
    Q(z(0.18), z(0.28), cn),
    po,
  );
  t.metalnessNode = m(24).mul(0.63);
  t.envMapIntensity = 0.24;
  t.aoNode = Q(
    z(1),
    K(-0.05, 0.4, dit.y)
      .mul(0.72)
      .add(0.18)
      .mul(z(1).sub(uit.mul(0.6))),
    po,
  );
  {
    let dl = gk(H(k.x.add(gi.x.mul(0.55)), k.y, k.z.add(gi.z.mul(0.55))));
    t.aoNode = t.aoNode.mul(Q(z(1), Q(dl, z(1), K(0, 2.2, T.y)), B));
  }
  t.normalNode = Nb(
    gi,
    cit,
    Q(z(1), z(0.7), lt)
      .mul(z(1).sub(m(30).add(m(23).mul(0.8)).add(m(7)).add(m(8)).add(m(21)).add(m(22).mul(0.9)).min(1)))
      .mul(z(1).sub(po.add(wO).min(1)))
      .mul(z(1).sub(D.mul(0.8))),
  );
  t.emissiveNode = glow.add(Ji(k).mul(Px));
  let fit = (dl, ul, fl, n0, X4t) => {
      let pit = k.xz.sub(dl),
        mit = $t(pit, ul),
        Ait = $t(pit, fl),
        Z4t = X4t.mul(V(-0.8, mit))
          .mul(V(mit, n0.x.add(0.8)))
          .mul(V(-0.8, Ait))
          .mul(V(Ait, n0.y.add(0.8)))
          .mul(V(n0.z.sub(0.3), k.y))
          .mul(V(k.y, n0.z.add(n0.w))),
        git = qe.xz.sub(dl),
        xit = H($t(git, ul), qe.y, $t(git, fl)),
        TO = k.sub(qe),
        bit = H($t(TO.xz, ul), TO.y, $t(TO.xz, fl)),
        yit = H(1, 1, 1).div(bit.add(V(Rt(bit), H(1e-5)).mul(1e-4))),
        Dy = H(0, n0.z, 0).sub(xit).mul(yit),
        Fy = H(n0.x, n0.z.add(n0.w), n0.y).sub(xit).mul(yit),
        K4t = yt(yt(Ve(Dy.x, Fy.x), Ve(Dy.y, Fy.y)), Ve(Dy.z, Fy.z)),
        wit = Ve(Ve(yt(Dy.x, Fy.x), yt(Dy.y, Fy.y)), yt(Dy.z, Fy.z));
      return Z4t.mul(V(K4t, wit)).mul(V(1.02, wit));
    },
    $4t = yt(fit(Z.shO0, Z.shX0, Z.shY0, Z.shWD0, Z.shOn0), fit(Z.shO1, Z.shX1, Z.shY1, Z.shWD1, Z.shOn1)).mul(V(0.5, po));
  const cut = cM(de).and($4t.lessThan(0.5)).and(LS.x.lessThan(0.5)).and(Ldt(de));
  t.maskShadowNode = cut;
  t.maskNode = Ue(() => {
    for (const s of share) s.toStack?.();
    return cut;
  })();
  return t;
}
function Vdt() {
  let o14 = hM();
  o14.maskNode = cM(de);
  let t = Te("surf", "float"),
    e = de,
    s = V(t, 0.5).add(V(4.5, t).mul(V(t, 5.5))),
    i = V(0.5, t)
      .mul(V(t, 1.5))
      .add(V(5.5, t).mul(V(t, 6.5))),
    n = V(1.5, t).mul(V(t, 2.5)),
    a = V(2.5, t).mul(V(t, 3.5)),
    r = V(3.5, t).mul(V(t, 4.5)),
    l = V(6.5, t),
    c = Js(e.xz, 1 / 37).a,
    h = Js(e.xz, 1 / 23).g,
    d = i.mul(V(0.68, c)).mul(V(t, 1.5)),
    u = ge(
      s.add(d).greaterThan(0.5),
      _e(Ke.asphalt),
      ge(i.greaterThan(0.5), _e(Ke.flags), ge(n.greaterThan(0.5), _e(Ke.concrete), ge(a.greaterThan(0.5), _e(Ke.asphalt), ge(r.greaterThan(0.5), _e(Ke.blocks), _e(Ke.gravel))))),
    ),
    f = fd(e).mul(ge(a.greaterThan(0.5), z(1.6), z(1))),
    p = vD(u, f, K(0.3, 0.7, Js(e.xz, 1 / 11).g)),
    m = H(1.16, 1.14, 1.1)
      .mul(K(0.48, 0.74, h).mul(-0.14).add(1.058))
      .mul(c.mul(0.205).add(0.9)),
    A = ge(
      s.greaterThan(0.5),
      m,
      ge(
        d.greaterThan(0.5),
        H(1.04),
        ge(
          r.greaterThan(0.5),
          H(1.16, 1.06, 0.96),
          ge(a.greaterThan(0.5), H(0.94, 0.935, 0.92), ge(l.greaterThan(0.5), H(0.84, 0.815, 0.78), ge(V(2.1, t).mul(V(t, 2.5)).greaterThan(0.5), H(1.95, 1.9, 1.78), H(1.12, 1.11, 1.07)))),
        ),
      ),
    ),
    g = p.mul(A);
  g = only58(g, s.greaterThan(0.001), (g) =>
    g.add(
      H(0.55, 0.52, 0.46)
        .mul(
          K(0.8, 0.88, Js(e.xz, 1 / 0.07).r)
            .mul(s)
            .mul(0.135),
        )
        .mul(z(1).sub(K(0.018, 0.083, ka(e.x).max(ka(e.z))))),
    ),
  );
  // tarmac: patches, cracks
  g = only58(g, s.greaterThan(0.001), (g) => {
    let b = le(e.xz.mul(0.065)),
      y = DD(H(b.x, b.y, 2.2)),
      w = Dt(e.x.mul(0.065)),
      M = Dt(e.z.mul(0.065)),
      v = y.mul(0.24),
      E = Dt(y.mul(39)).mul(0.32),
      T = V(0.91, y)
        .mul(K(v, v.add(0.006), w))
        .mul(V(w, 0.86))
        .mul(K(E, E.add(0.006), M))
        .mul(V(M, 0.86))
        .mul(s);
    return Q(g, g.mul(H(0.72, 0.7, 0.68)), T);
  });
  let _ = gate62(s.greaterThan(0.001), 1, () => {
    let k = Js(e.xz.add(It(13.1, 7.7)), 1 / 6.1).r,
      S = ka(k).max(1e-4);
    return s
      .mul(z(1).sub(K(S.mul(0.6), S.mul(1.6).add(0.004), Rt(k.sub(0.5)))))
      .mul(K(0.62, 0.76, Js(e.xz, 1 / 41).b))
      .mul(z(1).sub(K(0.01, 0.03, S)));
  });
  g = Q(g, H(0.04, 0.04, 0.045), _.mul(0.52));
  let C = K(0.012, 0.04, Dt(e.x.div(0.6))).mul(K(0.012, 0.04, Dt(e.z.div(0.9)))),
    R = i.mul(z(1).sub(V(0.5, d)));
  g = Q(g.mul(0.73), g, Q(z(1), C, R));
  // slabs: moss in the joints; concrete: stains
  g = only58(g, R.greaterThan(0.001), (g) => Q(g, H(0.14, 0.34, 0.08), R.mul(V(0.992, Js(e.xz, 1 / 1.3).r)).mul(V(0.4, Js(e.xz, 1 / 0.16).g))));
  g = only58(g, n.greaterThan(0.001), (g) => Q(g, g.mul(H(0.84, 0.92, 0.8)), n.mul(K(0.6, 0.92, Js(e.xz, 1 / 1.5).r).mul(0.35))));
  // the cities' paving has its own colour
  const pc56 = i.add(r).add(l).add(n).min(1);
  g = only58(g, pc56.greaterThan(0.001), (g) => {
    const sl56 = le(e.xz.div(It(0.6, 0.9))),
      hs56 = Dt(kt($t(sl56, It(12.9898, 78.233))).mul(43758.5453));
    return Q(
      g,
      tint57(e)
        .mul(zD(g).mul(0.62).add(0.12))
        .mul(hs56.mul(0.16).add(0.92))
        .mul(Q(z(1), z(0.86), r)),
      pc56.mul(inCity57(e)).mul(0.9),
    );
  });
  const n9 = Js(e.xz, 1 / 9).toVar(),
    n2 = Js(e.xz, 1 / 2.7).toVar();
  g = pave58(g, e, R.max(r).max(n).min(1), n9, n2);
  // open to the sky (rain, snow) or under a roof
  const damp = Z.wet.max(Z.puddle).max(Z.snowCover);
  let F = z(1)
      .sub(gate62(damp.greaterThan(0.001), 1, () => ID(e)))
      .toVar(),
    N = Z.wet.mul(F),
    L = K(z(1).sub(Z.puddle.mul(0.55)), z(1.065).sub(Z.puddle.mul(0.55)), n9.a.mul(0.6).add(n2.g.mul(0.4)))
      .mul(F)
      .mul(s.add(r).add(i.mul(0.6)).add(a).min(1))
      .toVar();
  g = g.mul(Q(z(1), z(0.63), N)).mul(Q(z(1), z(0.64), L));
  let U = xk(kA, e, Q(z(1), z(0.6), s))
    .mul(F)
    .toVar();
  g = only58(g, U.greaterThan(0.001), (g) =>
    Q(
      g,
      Q(
        lM,
        lM.mul(H(0.6, 0.6, 0.58)),
        s.mul(
          Js(e.xz, 1 / 1.3)
            .b.mul(0.6)
            .add(0.3),
        ),
      ),
      U,
    ),
  );
  let W = Jp(u, f);
  const g62 = g;
  o14.colorNode = Ue(() => {
    for (const q of [n9, n2, F, L, U, dt]) q.toStack();
    return g62.mul(Sa(e));
  })();
  o14.roughnessNode = Q(Q(Q(Q(W.b.mul(0.3).add(0.66), z(0.42), _), z(0.385), N), z(0.125), L), z(0.7), U);
  // rings where the drops land
  let dt = gate62(Z.rain.mul(L).greaterThan(0.001), 2, () => {
      let O = e.xz.mul(2.4),
        Y = Dt($t(le(O), It(0.31831, 0.73157))),
        j = Dt(Z.t.mul(1.85).add(Y)),
        J = Dt(O)
          .sub(0.5)
          .add(
            It(Y, Dt(Y.mul(7)))
              .sub(0.5)
              .mul(0.34),
          ),
        ot = fe(J).sub(j.mul(0.31)),
        ht = z(1)
          .sub(K(0, 0.055, Rt(ot)))
          .mul(z(1).sub(j))
          .mul(Z.rain)
          .mul(L),
        ct = J.mul(ht).mul(1.6);
      return ct;
    }),
    up = Ie(H(dt.x, 1, dt.y)),
    mir = yt(N.mul(0.32), L.mul(0.75));

  return (
    (o14.normalNode = oc(Q(uk(Yn, W, Q(z(1.26), z(0.57), N)), up, K(0.3, 0.7, L)))),
    (o14.aoNode = gk(e)),
    (o14.emissiveNode = Ji(e)
      .mul(g.add(0.04))
      .add(gate62(mir.greaterThan(0.003), 3, () => Hdt(e, up, mir, L)))),
    o14
  );
}
function Odt() {
  let o14 = hM();
  o14.maskNode = cM(de);
  let t = Te("aslot", "vec2"),
    e = de,
    s = Ue(([rs]) => {
      let ds = t
        .mul(128)
        .add(Gs(ws.xz.add(rs).div(2), 0.5, 127.5))
        .div(Xp);
      return pe(l1, ds).r.mul(255);
    }),
    i = (rs) =>
      V(0.5, rs)
        .mul(V(rs, 3.5))
        .add(V(7.5, rs).mul(V(rs, 10.5)))
        .add(V(11.5, rs).mul(V(rs, 12.5)))
        .add(V(16.5, rs).mul(V(rs, 17.5)))
        .min(1),
    n = ws.xz.div(2).sub(0.5),
    a = Gs(le(n), 0, 126),
    r58 = n.sub(a),
    r = Gs(r58, 0, 1),
    l = (rs, ds) =>
      pe(
        l1,
        t
          .mul(128)
          .add(a.add(It(rs, ds)))
          .add(0.5)
          .div(Xp),
      )
        .rg.mul(255)
        .toVar(),
    c5 = l(0, 0),
    h5 = l(1, 0),
    d5 = l(0, 1),
    u5 = l(1, 1),
    c = c5.r,
    h = h5.r,
    d = d5.r,
    u = u5.r,
    mix58 = (f) => Q(Q(f(c5), f(h5), r58.x), Q(f(d5), f(u5), r58.x), r58.y),
    all58 = (o, f) => o(o(f(c5), f(h5)), o(f(d5), f(u5))),
    sd58 = mix58((q) => Ve(q.g, 199))
      .sub(77)
      .div(35),
    pd58 = mix58((q) => q.g)
      .sub(201)
      .div(12.56)
      .sub(1),
    f = i(c),
    p = i(h),
    m = i(d),
    A = i(u),
    g = Q(Q(f, p, r.x), Q(m, A, r.x), r.y),
    x = V(
      Js(e.xz, 1 / 3.1)
        .r.sub(0.5)
        .mul(0.14)
        .add(0.5),
      g,
    ),
    b = Js(e.xz, 1 / 5.3)
      .rg.sub(0.5)
      .mul(Q(z(2.4), z(0.45), x)),
    y = Ue(([rs]) => pe(Ak, It(rs.add(0.5).div(32), 0.5)).rgb),
    w = s(b),
    M = (rs, ds) => ds.add(0.01).mul(z(1).sub(Rt(rs.sub(x)))),
    v = M(f, z(1).sub(r.x).mul(z(1).sub(r.y))),
    E = M(p, r.x.mul(z(1).sub(r.y))),
    T = M(m, z(1).sub(r.x).mul(r.y)),
    k = M(A, r.x.mul(r.y)),
    S = ge(E.greaterThan(v), h, c),
    _ = yt(v, E),
    C = ge(k.greaterThan(T), u, d),
    R = yt(T, k),
    B00 = ge(Rt(i(w).sub(x)).lessThan(0.5), w, ge(R.greaterThan(_), C, S)),
    hi58 = all58(yt, (q) => q.r),
    B0 = ge(
      Ve(Ve(f, p), Ve(m, A)).greaterThan(0.5),
      ge(
        Q(Q(V(hi58.sub(0.5), c), V(hi58.sub(0.5), h), r.x), Q(V(hi58.sub(0.5), d), V(hi58.sub(0.5), u), r.x), r.y).greaterThan(0.5),
        hi58,
        all58(Ve, (q) => q.r),
      ),
      B00,
    ),
    as58 = (q) => V(0.5, q).mul(V(q, 1.5)),
    pv58 = (q) => q.mul(i(q)).mul(z(1).sub(as58(q))),
    aA58 = Q(Q(as58(c), as58(h), r.x), Q(as58(d), as58(u), r.x), r.y),
    aP58 = yt(yt(pv58(c), pv58(h)), yt(pv58(d), pv58(u))),
    hd58 = i(B0),
    nt58 = (q) => Q(q, z(-1), as58(q)),
    mx58 = all58(yt, (q) => nt58(q.r)),
    pv5 = V(0.5, aP58),
    rg58 = Js(e.xz, 1 / 2.1).r.sub(0.5),
    in58 = sd58.add(rg58.mul(0.5).mul(z(1).sub(pv5))),
    B9 = ge(aA58.lessThan(0.004).or(mx58.lessThan(-0.5)), B0, ge(in58.lessThan(0), z(1), ge(pv5.greaterThan(0.5), aP58, ge(as58(B0).greaterThan(0.5), mx58, B0)))),
    so58 = all58(yt, (q) => Q(z(-1), q.r, z(1).sub(i(q.r)))),
    mp58 = all58(yt, (q) => V(1.5, q.r).mul(V(q.r, 2.5))),
    B8 = ge(so58.greaterThan(-0.5).and(mp58.greaterThan(0.5)).and(sd58.greaterThan(1.3)).and(sd58.lessThan(3.42)), ge(sd58.add(rg58.mul(0.16)).lessThan(2.45), z(2), so58), B9),
    w58 = (q) => V(9.5, q).mul(V(q, 10.5)),
    no58 = all58(yt, (q) => Q(q.r, z(-1), w58(q.r))),
    B = ge(
      all58(Ve, (q) => q.g)
        .greaterThan(200)
        .and(all58(yt, (q) => w58(q.r)).greaterThan(0.5))
        .and(no58.greaterThan(-0.5)),
      ge(pd58.add(rg58.mul(Q(z(0.06), z(0.5), V(-0.5, so58)))).lessThan(0.36), z(10), ge(w58(B8).greaterThan(0.5), no58, B8)),
      B8,
    ),
    kw58 = ka(sd58).add(0.001),
    kb58 = z(1)
      .sub(K(0.07, yt(kw58, 0.02).add(0.07), Rt(sd58.sub(0.07))))
      .mul(z(0.15).div(yt(kw58, 0.15)))
      .mul(pv5)
      .mul(V(0.004, aA58)),
    D = ge(
      hd58.greaterThan(0.5),
      y(B),
      y(B)
        .mul(0.5)
        .add(y(s(b.add(It(1.6, 0)))).mul(0.25))
        .add(y(s(b.add(It(0, -1.6)))).mul(0.25)),
    ),
    F = V(3.5, B).mul(V(B, 4.5)),
    N = V(18.5, B).mul(V(B, 19.5)),
    I = V(19.5, B).mul(V(B, 20.5)),
    L = V(20.5, B).mul(V(B, 21.5)),
    U = yUt(B),
    W = V(B, 0.5)
      .add(V(6.5, B).mul(V(B, 7.5)))
      .add(V(10.5, B).mul(V(B, 11.5)))
      .add(V(12.5, B).mul(V(B, 16.5)))
      .min(1),
    O = fd(e),
    Y = Js(e.xz, 1 / 41).a,
    j = vD(U, O, K(0.35, 0.65, Js(e.xz, 1 / 13).g)),
    J = Q(H(1), Gs(D.div(H(0.44, 0.56, 0.28)), 0.6, 1.65), W.mul(0.6)),
    et = V(6.5, B)
      .mul(V(B, 7.5))
      .add(V(12.5, B).mul(V(B, 13.5)))
      .mul(V(0.5, Dt(e.x.mul(0.08).add(e.z.mul(0.02)))).mul(0.06)),
    ot = V(5.5, B)
      .mul(V(B, 6.5))
      .mul(kt(e.x.mul(2.2).add(e.z.mul(0.6))).mul(0.07)),
    ht = V(B, 0.5)
      .add(V(6.5, B).mul(V(B, 7.5)))
      .add(V(10.5, B).mul(V(B, 11.5)))
      .add(V(12.5, B).mul(V(B, 13.5)))
      .add(V(15.5, B).mul(V(B, 16.5)))
      .min(1),
    ct = Js(e.xz, 1 / 6.1).r,
    dt = K(0.39, 0.76, Y.mul(0.55).add(ct.mul(0.45))).mul(z(1).sub(Z.wet.mul(0.16))),
    bt = H(zD(j))
      .mul(Q(H(0.34, 0.738, 0.295), H(0.854, 1.028, 0.444), dt))
      .mul(Q(H(1), J, 0.33))
      .mul(ct.mul(0.36).add(0.82)),
    wd58 = V(4.5, B).mul(V(B, 5.5)),
    sc58 = V(14.5, B).mul(V(B, 15.5)),
    fl58 = H(zD(j)).mul(Q(H(1, 0.88, 0.56), H(0.47, 0.74, 0.34), K(0.3, 0.62, ct.mul(0.5).add(Y.mul(0.5)).add(sc58.mul(0.12))))),
    cn58 = Q(H(0.04, 0.078, 0.024), H(0.15, 0.235, 0.07), K(0.3, 0.72, ct.mul(0.7).add(Y.mul(0.3)))),
    X = Q(Q(j.mul(J), bt, ht.mul(0.77)), Q(fl58, cn58, wd58.mul(K(Ib.mul(0.7), Ib, fe(qe.xz.sub(e.xz))))), wd58.max(sc58).mul(0.9)),
    nt = Q(H(0.68, 0.57, 0.39), H(0.94, 0.85, 0.66), ct).mul(zD(j).mul(0.45).add(0.72)),
    tt = kt(e.y.mul(3.4).add(Js(e.xz, 1 / 19).g.mul(2.6)))
      .mul(0.5)
      .add(0.5),
    it = Q(H(0.3, 0.31, 0.29), H(0.64, 0.62, 0.56), Js(e.xz, 1 / 5.5).g)
      .mul(Q(z(0.72), z(1.12), K(0.14, 0.8, tt)))
      .mul(zD(j).mul(0.35).add(0.78)),
    st = Dt(sM(Z.t, e.xz)),
    rt = dk(Z.t, e.xz),
    ut = e.y.sub(12),
    ft = udt(st, rt),
    mt = z(1)
      .sub(K(ft.sub(0.02), ft.add(0.05), ut))
      .max(z(1).sub(K(0.02, 0.12, ut))),
    q = gate62(N.add(I).greaterThan(0.001), 1, () =>
      N.add(I)
        .min(1)
        .mul(mt)
        .mul(z(1).sub(K(0.8, 1.2, ut))),
    ),
    lt = N.mul(K(ft.sub(0.035), ft.sub(0.012), ut))
      .mul(z(1).sub(K(ft.sub(0.008), ft.add(0.004), ut)))
      .mul(K(0.22, 0.32, st))
      .mul(z(1).sub(K(0.55, 0.85, st)))
      .mul(K(0.45, 0.7, Js(e.xz, 1 / 1.7).b))
      .mul(z(1).sub(K(0.8, 1.2, ut))),
    At = z(1).sub(K(12, 42, fe(e.xz.sub(qe.xz)))),
    xt = kt(e.x.mul(13).add(e.z.mul(7)).add(Y.mul(17)))
      .mul(0.027)
      .mul(At),
    wt = nt.mul(Q(H(1), H(0.52, 0.56, 0.61), q)).mul(z(1).add(xt));
  X = only58(X, N.greaterThan(0.001), (X) => Q(Q(X, wt, N.mul(0.94)), H(0.93, 0.94, 0.92), lt.mul(0.85)));
  let Ht = Q(H(0.27, 0.26, 0.24), H(0.6, 0.57, 0.52), zD(j));
  X = only58(X, I.greaterThan(0.001), (X) => Q(X, Ht.mul(Q(z(1), z(0.64), q)), I));
  X = only58(X, L.greaterThan(0.001), (X) => Q(X, it, L.mul(0.88)));
  let jt = X.mul(Y.mul(0.22).add(0.92)).mul(z(1).add(et).add(ot)),
    near62 = fe(e.xz.sub(qe.xz));
  // clover and daisies: too small to be seen from further off
  jt = only58(jt, ht.greaterThan(0.001).and(near62.lessThan(85)), (jt) =>
    Q(
      Q(
        jt,
        jt.mul(H(0.62, 1, 0.5)),
        ht
          .mul(V(0.72, Js(e.xz, 1 / 0.45).r))
          .mul(V(Js(e.xz, 1 / 0.11).g, 0.42))
          .mul(0.4),
      ),
      H(0.92, 0.9, 0.74),
      ht.mul(V(0.968, Js(e.xz, 1 / 0.16).b)),
    ),
  );
  let Ct = K(0.012, 0.04, Dt(e.x.div(0.6))).mul(K(0.012, 0.04, Dt(e.z.div(0.9))));
  jt = Q(jt, jt.mul(Q(z(0.68), z(1.06), Ct)), V(1.5, B).mul(V(B, 2.5)));
  jt = only58(jt, V(1.5, B).mul(V(B, 3.5)).greaterThan(0.001), (jt) => {
    const sl56 = le(e.xz.div(It(0.6, 0.9))),
      hs56 = Dt(kt($t(sl56, It(12.9898, 78.233))).mul(43758.5453));
    return Q(jt, tint57(e).mul(zD(jt).mul(0.62).add(0.13)).mul(hs56.mul(0.16).add(0.92)), inCity57(e).mul(0.9));
  });
  jt = only58(jt, kb58.greaterThan(0.001), (jt) =>
    Q(
      jt,
      H(0.47, 0.455, 0.43).mul(
        Js(e.xz, 1 / 1.3)
          .r.mul(0.35)
          .add(0.8),
      ),
      kb58.mul(0.85),
    ),
  );
  let Yt = gate62(Z.wet.max(Z.snowCover).greaterThan(0.001), 1, () => ID(e)),
    qt = Z.wet.mul(z(1).sub(Yt));
  jt = jt.mul(Q(z(1), Q(z(0.66), z(0.88), W), qt));
  let Jt = Z.t,
    Wt = Js(e.xz.add(It(Jt.mul(0.9), Jt.mul(0.4))), 1 / 7).rg,
    me = Js(e.xz.add(It(Jt.mul(-0.5), Jt.mul(0.7))), 1 / 2.3).rg,
    ce = Wt.add(me)
      .sub(1)
      .mul(Q(z(0.12), z(0.35), Z.rain).add(fe(Z.wind).mul(0.01))),
    Ee = gate62(F.greaterThan(0.001), 3, () => Ie(H(ce.x, 1, ce.y)));
  jt = only58(jt, F.greaterThan(0.001), (jt) => Q(jt, Q(H(0.18, 0.2, 0.16), H(0.12, 0.18, 0.17), Js(e.xz, 1 / 2.7).g), F));
  let Se = xk(kA, e, z(1).sub(F)).mul(z(1).sub(Yt));
  jt = Q(jt, lM, Se);
  // light through moving water
  let is = yt(F, K(11.95, 11.55, e.y));
  jt = only58(jt, is.greaterThan(0.001), (jt) => {
    let cs = yt(Z.sunDir.y, 0)
        .mul(z(1).sub(Z.night))
        .mul(z(1).sub(Z.cover.mul(0.6))),
      Fs = oM(e.xz, Z.t)
        .mul(is)
        .mul(Cs(yt(z(12).sub(e.y), 0).mul(-0.085)))
        .mul(cs)
        .mul(Q(z(0.55), Q(z(1.5), z(2.1), K(12.2, 11, e.y)), Z.uw));
    return jt.mul(z(1).add(Fs)).mul(Q(H(1, 1, 1), H(1.02, 1.42, 1.5), is.mul(Z.uw).mul(K(12.2, 11, e.y))));
  });
  let $e = Jp(U, O);
  return (
    (o14.colorNode = Ue(() => {
      q.toStack();
      return jt.mul(Sa(e));
    })()),
    (o14.roughnessNode = Q(Q(Q($e.b.mul(0.35).add(0.62), Q(z(0.32), z(0.68), ht), yt(qt, q.mul(0.85))), z(0.8), F), z(0.78), Se)),
    (o14.normalNode = oc(Q(uk(Yn, $e, z(1.03)), Q(Yn, Ee, 0.34), F))),
    (o14.aoNode = gk(e)),
    (o14.emissiveNode = Ji(e).mul(jt)),
    o14
  );
}
