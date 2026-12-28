from paint87 import *
c=Car('policevan');x,y,z,az,nx,ny,nz=c.x,c.y,c.z,c.az,c.nx,c.ny,c.nz;o=c.old
# picture dots of the first straight view (2423 px sheet shown at 2044) -> metres
q=2423/2044*.0035;X=lambda px:px*q-2.9645;Y=lambda py:2.657-py*q
S=lambda L:[(X(a),Y(b)) for a,b in L]
c.put(1+0*x,WHI,.24);side=cov(az-.62,.01)
c.put(cov(.62-y,.02)*cov(2.0-x,.02),(22,23,25),.8)
# belt of blocks between waist and bumper line
top=np.interp(x,[-3,1.75,2.2,2.6],[Y(303),Y(326),Y(345),Y(378)]);bot=np.interp(x,[-3,-2.6,2.0,2.7],[Y(438),Y(440),Y(462),Y(470)])
b=np.array([X(83),X(264),X(446),X(638),X(822),X(1005),X(1170),X(1290)]);liv=side*cov(top-y)*cov(y-bot)*cov(x-X(83),.004)*cov(X(1290)-x,.004)
i=np.clip(np.searchsorted(b,x)-1,0,7);ed=np.minimum(np.abs(x-b[i]),np.abs(x-b[np.clip(i+1,0,7)]));isy=(i%2==0);yy=np.where(isy,.5+np.minimum(ed/.004,.5),.5-np.minimum(ed/.004,.5));c.put(liv,BLU,.3);c.put(liv*yy,YEL,.3);c.mul(liv*(1-st(.75,1.1,y))*.45,.75)
# lower plastics and arches
low=cov(bot-y)*side;c.put(low,DRK,.72);c.put(cov(Y(515)-y)*side,(24,25,26),.8)
for wx in(X(300),X(1172)):
    d=np.hypot(x-wx,y-.42);c.put(cov(.485-d),(24,25,26),.75);c.put(cov(.45-d,.01)*cov(1.12-az,.02),(12,12,13),.9)
# back doors: chevrons, windows, lamps
rear=cov(X(66)-x,.01);chevron(c,cov(X(72)-x,.01)*cov(y-.62)*cov(1.62-y)*cov(1.06-az),p=.2)
rw=c.poly(z,y,[(-.80,Y(745-600)),(.80,Y(745-600)),(.83,Y(885-600)),(-.83,Y(885-600))]);c.put(c.poly(z,y,[(-.80,Y(145)),(.80,Y(145)),(.83,Y(285)),(-.83,Y(285))],.025)*rear,BLK,.4);c.put(rw*rear*cov(np.abs(z)-.035),(15,18,20),.07);c.mul(cov(.004-np.abs(z))*rear*cov(y-.55),.2)
lp=cov(.055-np.abs(az-1.02),.004)*cov(X(86)-x,.006)*cov(y-Y(438))*cov(Y(303)-y);c.put(lp,(150,10,12),.14);c.put(lp*cov(np.abs(((y-.7)/.06)%1-.5)-.42,.06),(210,36,32),.14)
for y0,y1,col in((1.10,1.19,(214,110,20)),(.90,.97,(226,226,222))):c.put(lp*cov(y-y0)*cov(y1-y),col,.14)
c.put(rear*cov(.60-y),DRK,.75)
# cab windows, windscreen
w=[(858,137),(985,133),(1012,140),(1145,300),(1140,312),(870,302),(858,285)];sw=c.poly(x,y,S(w),.012)*cov(az-.6,.01);c.put(sw,BLK,.4)
for g in([(870,146),(980,143),(1000,288),(884,290),(872,278)],[(994,146),(1010,150),(1128,296),(1012,290)]):c.put(c.poly(x,y,S(g))*sw,(15,18,20),.06,0,1)
wf=cov(x-1.05,.02)*cov(y-1.38,.01);sc=[(-.735,Y(133)),(.735,Y(133)),(.80,Y(288)),(-.80,Y(288))];c.put(c.poly(z,y,sc,.03)*wf,BLK,.35);c.put(c.poly(z,y,[(-.70,Y(143)),(.70,Y(143)),(.765,Y(272)),(-.765,Y(272))])*wf,(15,18,20),.06,0,1)
# nose
fr=cov(x-1.95,.02);nose=c.field((o.max(1)<70)&(x>1.6)&(y<1.32));c.put(cov(nose-.5,.12)*cov(x-1.75,.01)*cov(1.31-y),(24,25,26),.6)
gx=cov(x-2.3,.02);g=c.poly(z,y,[(-.62,1.02),(.62,1.02),(.56,.80),(-.56,.80)])*gx;c.put(g,(10,10,11),.8);c.put(g*cov(.010-np.abs((y/.05)%1-.5)*.05),(70,73,76),.35,.5);c.flat=np.maximum(c.flat,g)
hl=c.poly(x,y,S([(1254,366),(1398,380),(1400,418),(1330,416),(1290,408)]))*cov(az-.62,.006);c.put(hl,(28,30,33),.08)
for dz,r in((.80,.052),(.905,.045)):
    d=np.hypot(az-dz,y-1.03);c.put(cov(r-d)*cov(x-2.2,.02),(200,207,214),.08,.4);c.put(cov(r*.6-d)*cov(x-2.2,.02),(250,252,255),.05)
plate(c,-z,y,0,.50,.52,.111,'RC24 VAN',False,cov(x-2.4,.01)*cov(nx+.3,.1));plate(c,z,y,0,.50,.52,.111,'RC24 VAN',True,cov(-2.4-x,.01)*cov(-nx+.3,.1))
# words
for sg in(1,-1):c.put(c.text(x*sg,y,X(350)*sg,Y(212),.25,'POLICE',1.50)*cov(z*sg-.7,.01),(16,44,120),.32)
c.put(c.text(-z,y,0,1.22,.105,'POLICE',.80)*cov(x-1.7,.01)*cov(y-1.10)*cov(1.36-y),(16,44,120),.32)
tb=cov(np.minimum(.52-np.abs(z),.085-np.abs(y-1.735)))*rear*0;c.put(tb,BLU,.3)
hd=cov(np.minimum(.42-az,.055-np.abs(y-Y(103))))*cov(np.abs(x)-.95,.01);c.put(hd,BLU,.3);c.put(np.where(x>0,c.text(-z,y,0,Y(103),.07,'POLICE',.62),c.text(z,y,0,Y(103),.07,'POLICE',.62))*hd,(240,242,244),.3)
rf=cov(ny-.6,.1)*cov(y-2.35,.01);c.put(c.text(z,x,0,-1.4,.42,'RC 24',1.15)*rf,(20,21,24),.4)
bar=cov(y-2.545,.005)*cov(x-.05,.01)*cov(.75-x,.01);c.put(bar,(10,58,178),.12);c.put(bar*cov(.10-az),(215,220,226),.15);sg=np.abs(((az-.10)/.13)%1-.5)*.13;c.put(bar*cov(.004-sg)*cov(az-.11),(6,20,60),.3)
# panel gaps, handles, mirrors
G=0*x
for L in([(X(842),Y(120)),(X(842),Y(470))],[(X(1072),Y(330)),(X(1072),Y(440))],[(X(462),Y(60)),(X(462),Y(470))],[(X(83),Y(60)),(X(83),Y(300))],[(X(462),Y(292)),(X(842),Y(296))]):G=np.maximum(G,c.line(x,y,L)*side)
c.mul(G,.2);c.mul(cov(.004-np.abs(y-Y(350)-.0*x))*side*cov(X(1290)-x)*cov(x-X(83)),.45)
for hx in(X(890),X(490)):
    a=cov(np.minimum(.10-np.abs(x-hx),.018-np.abs(y-Y(341))))*side;c.put(cov(np.minimum(.11-np.abs(x-hx),.027-np.abs(y-Y(341))))*side*.6,(10,10,12),.5);c.put(a,(28,29,31),.4)
mi=cov(az-1.075,.006)*cov(y-1.35,.006)*cov(x-1.4,.02);c.put(mi,(22,23,25),.45);c.put(mi*cov(-nx-.7,.1),(120,128,134),.05,.9)
print(c.save(86))
