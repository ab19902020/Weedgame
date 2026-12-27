# Fair-weather clouds low, wide and ragged at the edges; the Thames, the Avon and the Mersey in their own colours
A='app.js'
rep(A,'clear:{cover:.12,rain:0,fog:28e-5,wind:3,dark:0,base:1450,thick:850,type:1,cirrus:.32,','clear:{cover:.17,rain:0,fog:28e-5,wind:3,dark:0,base:1350,thick:620,type:.94,cirrus:.3,')
rep(A,'broken:{cover:.36,rain:0,fog:42e-5,wind:5,dark:0,base:1200,thick:1500,type:.92,cirrus:.2,','broken:{cover:.4,rain:0,fog:42e-5,wind:5,dark:0,base:1150,thick:980,type:.86,cirrus:.34,')
rep(A,'clearing:{cover:.28,rain:0,fog:5e-4,wind:7,dark:0,base:1100,thick:2100,type:1,cirrus:.25,','clearing:{cover:.31,rain:0,fog:5e-4,wind:7,dark:0,base:1100,thick:1250,type:.95,cirrus:.4,')
rep(A,'c=Q(z(.16),z(.1),Z.cover),h=yt(K(Z.covThr.sub(c.mul(.5)),Z.covThr.add(c),l)','c=Q(z(.3),z(.12),Z.cover),h=yt(K(Z.covThr.sub(c.mul(.62)),Z.covThr.add(c),l)')
rep(A,'p=H(n.x,t.mul(1.5),n.y),m=Xz(xD,p.div(4300))','p=H(n.x,t.mul(1.9),n.y),m=Xz(xD,H(n.x,t.mul(2.3),n.y).div(5600))')
rep(A,'b=Xz(bD,p.div(620).add(H(Z.t.mul(.004),0,0))).level(0).r','b=Xz(bD,p.div(780).add(H(Z.t.mul(.004),0,0))).level(0).r')
rep(A,'.mul(Q(z(.42),z(.22),Z.cover)).mul(z(1).sub(K(6e3,24e3,e)));x=Fft(x,y,z(1))}','.mul(Q(z(.66),z(.26),Z.cover)).mul(z(1).sub(K(9e3,34e3,e).mul(.7)));x=Fft(x,y,z(1));x=x.mul(K(0,Q(z(.34),z(.12),Z.cover),x))}')
before(A,'function Udt(){','''function mud58(p){const b=(cx,cz,hx,hz)=>K(0,120,Ve(z(hx).sub(Rt(p.x.sub(cx))),z(hz).sub(Rt(p.z.sub(cz))))),l=b(-1152,-9344,7552,3200),r=b(-12800,-5120,2816,2816),m=b(-11008,-11648,2304,3456).mul(.55);return{a:yt(yt(l,r),m),br:r}}
''')
rep(A,'rt=Q(Q(H(.14,.46,.42),H(.038,.275,.285),K(.25,3.2,p)),H(.006,.042,.094),st).add(H(.12,.34,.32).mul(shCaust))','mud=mud58(s),rt=Q(Q(Q(H(.14,.46,.42),H(.038,.275,.285),K(.25,3.2,p)),H(.006,.042,.094),st).add(H(.12,.34,.32).mul(shCaust)),Q(Q(H(.17,.15,.088),H(.062,.066,.038),K(0,5,p)),Q(H(.2,.155,.095),H(.088,.074,.045),K(0,5,p)),mud.br),mud.a.mul(.9))')
rep(A,'.mul(da).mul(z(1).sub(st.mul(.45)))','.mul(da).mul(z(1).sub(st.mul(.45))).mul(z(1).sub(mud.a.mul(.88)))')
rep(A,'C=Q(Q(H(.155,.247,.164),H(.035,.142,.132),K(.08,1.48,s)),H(.009,.045,.075),_)','mud=mud58(t),C=Q(Q(Q(H(.155,.247,.164),H(.035,.142,.132),K(.08,1.48,s)),H(.009,.045,.075),_),Q(H(.13,.125,.075),H(.052,.062,.04),_),mud.a.mul(.8))')
# flat roofs: bitumen, lead, gravel and pale membrane instead of one beige
rep(A,'mul(ge(V(3.5,g).mul(V(.5,_)).greaterThan(.5),H(1.5),H(.85)))','mul(ge(P58.greaterThan(.5),ge(_.lessThan(.45),H(.42,.44,.47),ge(_.lessThan(.8),H(.66,.69,.73),H(1.05,1.01,.92))),ge(V(3.5,g).mul(V(.5,_)).greaterThan(.5),H(1.12,1.12,1.1),H(.72,.72,.73))))')
# high cloud: long soft streaks, not contour lines
rep(A,'.level(0).rg.sub(.5).mul(3500),T=v.add(E)','.level(0).rg.sub(.5).mul(900),T=v.add(E)')
rep(A,'S=pe(Dl,T.div(It(9e3,1500))).level(0).a','S=pe(Dl,T.div(It(17e3,3900))).level(0).a')
rep(A,'.mul(S.mul(.35).add(.65)).mul(.45).mul(K(11e4,3e4,A))','.mul(S.mul(.3).add(.62)).mul(.4).mul(K(9e4,2e4,A))')
