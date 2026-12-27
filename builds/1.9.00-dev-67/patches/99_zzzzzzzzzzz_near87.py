# (dev-67) which way a wall runs, from its own direction: the difference between two dots is noise from close by,
# and made the rooms behind shop windows grainy. Walls, glass and trims (kinds 19 and up) all run the same way round.
rep(A,'Vd = Ie(Ua.sub(gi.mul($t(gi, Ua))).add(H(1e-5, 0, 1e-5))),','Vd = ge(h.greaterThan(18.5), Ie(H(gi.z.negate(), 0, gi.x).add(H(1e-5, 0, 1e-5))), Ie(Ua.sub(gi.mul($t(gi, Ua))).add(H(1e-5, 0, 1e-5)))),')
rep(A,'''        .add(Vz(u5.x).mul($t(Vz(de), t5)))
        .greaterThan(0),''','''        .add(Vz(u5.x).mul($t(Vz(de), t5)))
        .greaterThan(0)
        .or(h.greaterThan(18.5)),''')
