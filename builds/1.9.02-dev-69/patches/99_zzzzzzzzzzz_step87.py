# (dev-67) shop doorsteps are worn stone slabs, not white or red blocks. Marked by u over 600.
rep(W,'emit(point(A,y,d1),point(C,y,d1),point(C,y,d0),point(A,y,d0),[0,1,0],[[A,d1],[C,d1],[C,d0],[A,d0]],[floor,seed,cls,style*32+23])','emit(point(A,y,d1),point(C,y,d1),point(C,y,d0),point(A,y,d0),[0,1,0],[[A-mid+700,d1],[C-mid+700,d1],[C-mid+700,d0],[A-mid+700,d0]],[floor,seed,cls,style*32+23])')
rep(W,'point(C,y,d1),point(A,y,d1),23)','point(C,y,d1),point(A,y,d1),23,[[A-mid+700,s===N-1?rise:rise],[C-mid+700,rise],[C-mid+700,0],[A-mid+700,0]])')
rep(W,'emit(point(u,foot,d0),point(u,foot,d1),point(u,y,d1),point(u,y,d0),[dx*k,0,dz*k],null,[floor,seed,cls,style*32+23])','emit(point(u,foot,d0),point(u,foot,d1),point(u,y,d1),point(u,y,d0),[dx*k,0,dz*k],[[700.3,rise],[700.6,rise],[700.6,0],[700.3,0]],[floor,seed,cls,style*32+23])')
rep(A,'''    Px.mulAssign(rv62);
    return Px.mul(Sa(k));''','''    _s(m(23).greaterThan(0.5).and(T.x.greaterThan(600)), () => {
      const q = It(k.x.add(k.y.mul(0.6)), k.z.add(k.y.mul(0.8))),
        n1 = Js(q, 1 / 1.7).toVar(),
        n2 = Js(q, 1 / 0.23).toVar(),
        jx = Rt(Dt(T.x.sub(700).div(1.15)).sub(0.5)).mul(1.15),
        flat5 = V(0.5, kA.y);
      Px.assign(
        Q(H(0.2, 0.185, 0.16), H(0.4, 0.375, 0.33), n1.r.mul(0.55).add(n2.g.mul(0.45)))
          .mul(z(1).sub(K(0.02, 0.006, jx).mul(0.5)))
          .mul(Q(z(0.72), z(1), flat5))
          .mul(z(1).add(K(0.7, 0.2, Rt(T.x.sub(700))).mul(flat5).mul(0.16)))
          .mul(z(1).sub(K(0.55, 0.85, n1.b).mul(0.22))),
      );
    });
    Px.mulAssign(rv62);
    return Px.mul(Sa(k));''')
