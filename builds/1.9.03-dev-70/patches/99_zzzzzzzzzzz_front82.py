# shop fronts with joinery in real paint colours and a stall riser under the glass; calmer light in windows by day
A='app.js';W='worker.js'
before(A,'function qdt() {\n','''// the woodwork of a shop front: black, bottle green, navy, oxblood, cream, oak, aluminium, slate
function joinery80(a){const n=le(q80(a,.3127).mul(7.99)),L=[[.024,.025,.027],[.018,.042,.03],[.021,.032,.062],[.082,.021,.019],[.4,.37,.29],[.1,.058,.033],[.19,.2,.205],[.055,.068,.074]];let r=H(...L[7]);for(let i=6;i>=0;i--)r=ge(n.lessThan(i+1),H(...L[i]),r);return r}
''')
rep(A,'''    r4t = Q(Q(H(0.03, 0.032, 0.035), w.mul(0.45), y.mul(0.7)), H(0.62, 0.6, 0.55), V(0.78, Ki(a.add(52.1))));''','''    r4t = joinery80(a);''')
rep(A,'Px.assign(Q(Px, H(0.035, 0.063, 0.078), m(26)));','Px.assign(Q(Px, joinery80(a), m(26)));')
rep(A,'n4t = Q(w.mul(0.85).max(H(0.03)), H(0.78, 0.74, 0.62), i4t)','n4t = Q(Q(H($t(w, H(0.25, 0.6, 0.15))), w, 0.66).mul(0.68).max(H(0.03)), H(0.52, 0.49, 0.42), i4t)')
rep(A,'''        H(Z.horizon)
          .mul(0.05)''','''        H(Z.horizon)
          .mul(0.006)''')
# lamps in rooms hardly show by day, and curtains are not lit from the front
rep(A,'Q(z(0.55), Q(z(0.38), z(0.74).add(Ki(a.add(7)).mul(0.34)), Z.night), cn)','Q(z(0.55), Q(z(0.1), z(0.74).add(Ki(a.add(7)).mul(0.34)), Z.night), cn)')
rep(A,'H(0.246, 0.353, 0.425), V(0.7, M6))','H(0.3, 0.315, 0.32), V(0.7, M6))')
rep(A,'H(0.816, 0.728, 0.602)','H(0.62, 0.58, 0.5)')
# Portland and Bath stone walls
rep(A,'return ge(p.equal(9),bri,ge(p.lessThan(8.5),hom,geo))}','const st=Q(z(.9),z(1.08),q80(a,.44721));return ge(p.equal(9),bri,ge(p.lessThan(8.5),hom,ge(p.equal(16),H(.455,.385,.275).mul(st),ge(p.equal(11),H(.49,.465,.41).mul(st),geo))))}')
# the glass stands on a panelled riser
rep(W,'(show?.29:commercial?.65:.77)','(show?.52:commercial?.65:.77)')
rep(W,"    if(entry&&era58_&&!show&&!pair54&&hi+.55<end){","    if(show&&!entry&&lo-first>.2){rect(l,r,Math.max(first,j*floor-.3),lo-.075,26,.02);const n=Math.max(1,Math.round((r-l)/.85)),q=(r-l)/n,y0=j*floor+.1,y1=lo-.16;if(y1-y0>.14)for(let i=0;i<n;i++)rect(l+i*q+.09,l+(i+1)*q-.09,y0,y1,26,.034)}\n    if(entry&&era58_&&!show&&!pair54&&hi+.55<end){")
# the building's number: above 8 million a float has no halves left, so adding one half gave every second building with tall
# windows its neighbour's number, and the wall round the windows another stone than the rest of the house
rep(A,'    s = le(e.y.add(0.5)),\n    a = s.sub(le(s.div(1e3)).mul(1e3)).toVar(),','    s = ge(e.y.greaterThan(4e6), e.y, le(e.y.add(0.5))),\n    a = s.sub(le(s.div(1e3)).mul(1e3)).toVar(),')
rep(A,'const share = [N62, h, a, r, p, lx5,','const share = [N62, t5, sg5, xt, h, a, r, p, lx5,')
