# 1.9.00: windows of a burning building show flames that lick up from the sill, one window after the other,
# and dark smoke stains above them; no more flat orange panes
rep(A,"""        glow.addAssign(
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
""","""        const fx88 = u5.x,
          fq88 = Ki(xi.mul(5.1)),
          // each window catches at its own moment, burns for a while and goes black
          on88 = K(fq88.mul(0.85), fq88.mul(0.85).add(0.06), Z.bFire.w.add(Z.bFireHeat.mul(0.06))).mul(
            z(1).sub(K(fq88.mul(0.85).add(0.2), fq88.mul(0.85).add(0.36), Z.bFire.w).mul(0.93)),
          ),
          up88 = ly5.div(h5.max(0.4)).clamp(0, 1.2),
          n88 = Js(It(fx88.mul(0.55), k.y.mul(0.3).sub(Z.t.mul(0.55))), 1 / 1.3).r,
          m88 = Js(It(fx88.mul(1.3).add(3.7), k.y.mul(0.7).sub(Z.t.mul(1.15))), 1 / 1.1).g,
          // tongues of flame: tall where the noise is high, gone near the top
          fl88 = n88.mul(1.15).add(m88.mul(0.75)).sub(0.02).sub(up88.mul(0.95)).toVar(),
          beat88 = kt(Z.t.mul(9).add(fx88.mul(1.3)))
            .mul(0.12)
            .add(kt(Z.t.mul(23).add(k.z)).mul(0.07))
            .add(0.85);
        glow.addAssign(
          H(0.3, 0.05, 0.006)
            .mul(z(1.2).sub(up88.mul(0.75)))
            .add(H(1.35, 0.3, 0.025).mul(K(0.18, 0.55, fl88)))
            .add(H(1.15, 0.72, 0.13).mul(K(0.55, 1.05, fl88)))
            .mul(po)
            .mul(in88)
            .mul(Z.bFireHeat)
            .mul(on88)
            .mul(beat88),
        );
""")

# the fire keeps to the outline of its own building (it was a circle, so the neighbours across the street glowed too)
rep(A,"bFireHeat:zu54(0)","bFireHeat:zu54(0),bFireB:zu54(new De(1,0,0,0))")
rep(A,"""    bf = V(0.004, Z.bFire.w),
""","""    bf = V(0.004, Z.bFire.w),
    df88 = k.xz.sub(Z.bFire.xy),
    in88 = V(
      yt(Rt($t(df88, Z.bFireB.xy)).sub(Z.bFireB.z), Rt(df88.x.mul(Z.bFireB.y).sub(df88.y.mul(Z.bFireB.x))).sub(Z.bFireB.w)),
      0.35,
    ),
""")
rep(A,"""          z(1)
            .sub(K(Z.bFire.z.mul(0.8), Z.bFire.z.mul(1.08), fe(k.xz.sub(Z.bFire.xy))))
            .mul(Z.bFire.w)
""","""          in88
            .mul(Z.bFire.w)
""")
rep(A,"Object.assign(this,{cx:l,cz:c,r:d});let u=Math.max(1,Math.round(n/a));","Object.assign(this,{cx:l,cz:c,r:d,box:box88(t,e,s)});let u=Math.max(1,Math.round(n/a));")
rep(A,"fK=class{constructor(t,e,s,i,n,a,r){Object.assign(this,{P:t","""box88=(P,s,n)=>{let b=null;for(let i=0,j=n-1;i<n;j=i++){let x=P[(s+i)*2]-P[(s+j)*2],z=P[(s+i)*2+1]-P[(s+j)*2+1],L=Math.hypot(x,z);if(L<1)continue;x/=L;z/=L;let a=1e9,c=-1e9,d=1e9,e=-1e9;for(let k=0;k<n;k++){let X=P[(s+k)*2],Z=P[(s+k)*2+1],u=X*x+Z*z,v=X*z-Z*x;a=Math.min(a,u);c=Math.max(c,u);d=Math.min(d,v);e=Math.max(e,v)}let A=(c-a)*(e-d);if(!b||A<b.A)b={A,x,z,u:(a+c)/2,v:(d+e)/2,hu:(c-a)/2,hv:(e-d)/2}}return b?{x:b.u*b.x+b.v*b.z,z:b.u*b.z-b.v*b.x,ux:b.x,uz:b.z,hu:b.hu,hv:b.hv}:{x:0,z:0,ux:1,uz:0,hu:0,hv:0}},fK=class{constructor(t,e,s,i,n,a,r){Object.assign(this,{P:t""")
rep(A,"Z.bFire.value.set(n.cx,n.cz,n.r+.8,n.char)","Z.bFire.value.set(n.box.x,n.box.z,n.r+.8,n.char),Z.bFireB.value.set(n.box.ux,n.box.uz,n.box.hu,n.box.hv)")
