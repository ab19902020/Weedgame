from paint87 import *
c=Car('police');x,y,z,az,nx,ny,nz=c.x,c.y,c.z,c.az,c.nx,c.ny,c.nz
X=lambda px:px*.0035-2.474
Y=lambda py:.11+(466-py)*.0035
S=lambda L:[(X(a),Y(b)) for a,b in L]
c.put(1+0*x,WHI,.24)
side=cov(az-.45,.01)*cov(1.9-np.abs(x)+9*(az>.72),.01)
c.put(cov(.66-az,.02)*cov(1.95-np.abs(x),.02)*cov(.86-y,.02),(22,23,25),.8)
# shoulder line: livery below, white above
xs=[-2.5,-1.9,.95,1.1,1.726,2.08,2.5];ys=[1.10,1.155,1.15,1.118,1.02,.93,.88];sh=np.interp(x,xs,ys)
liv=side*cov(sh-y)*cov(y-.40)*cov(2.10-x,.004)
w=.615;k=(x+1.5745)/w;f=np.floor(k);e=np.minimum(k-f,1-(k-f))*w;up=(y>.79);par=((np.clip(f,-1,99)+up+0)%2)
# distance to the nearest edge of a block, for clean borders
ed=np.minimum(np.where(k<0,-k*w,e),np.abs(y-.79));isy=(par==0);yy=np.where(isy,.5+np.minimum(ed/.004,.5),.5-np.minimum(ed/.004,.5))
c.put(liv,BLU,.3);c.put(liv*yy,YEL,.3)
c.mul(liv*(1-st(.40,.75,y))*.5,.72)
# rear: chevrons across tailgate and bumper
rear=cov(-2.02-x,.01)*cov(.80-az,.004)*cov(y-.40)*cov(1.10-y);rear=np.maximum(rear,cov(-x-2.30,.01)*cov(y-.40)*cov(1.0-y));chevron(c,rear)
# front corners
c.put(cov(x-2.10,.004)*side*cov(.93-y)*cov(y-.40)*0,WHI)
# plastic: sills, arches, lower bumpers
for wx in(-1.378,1.527):
    d=np.hypot(x-wx,y-.40);c.put(cov(.492-d)*cov(az-.6,.01),DRK,.72);c.put(cov(.475-d,.01)*cov(.90-az,.02),(12,12,13),.9)
c.put(cov(.40-y),DRK,.72);c.put(cov(.115+.12-y),(16,16,17),.85)
c.put(c.line(x,y,[(X(440),.425),(X(1015),.425)],.012)*side,(150,153,156),.3,.8)
# windows
dlo=c.poly(x,y,S([(184,160),(196,118),(230,74),(264,52),(420,47),(640,45),(765,49),(815,62),(888,104),(985,178),(690,176),(380,166)]),.008)*cov(az-.42,.01)
c.put(dlo,(20,21,23),.3)
for g in([(200,154),(209,120),(238,82),(268,62),(408,57),(379,156)],[(404,158),(432,57),(622,54),(640,164)],[(656,56),(760,59),(808,72),(880,114),(962,172),(686,168)]):c.put(c.poly(x,y,S(g))*dlo,(15,18,20),.06,0,1)
up=cov(y-1.1,.01);wf=cov(x-.30,.02)*cov(1.16-x,.02)*up
Z=lambda px:(px-1434)*.0035-1.0265
scr=[(-.60,1.515),(.60,1.515),(.735,1.13),(-.735,1.13)];c.put(c.poly(z,y,scr,.035)*wf,BLK,.35);c.put(c.poly(z,y,[(-.575,1.485),(.575,1.485),(.70,1.165),(-.70,1.165)])*wf,(15,18,20),.06,0,1)
c.put(cov(x-.93,.01)*cov(1.085-x,.01)*cov(y-1.085,.01)*cov(.80-az,.01)*cov(ny-.2,.1),(22,23,24),.7)
wr=cov(-1.78-x,.02)*cov(y-1.14,.01);c.put(c.poly(z,y,[(-.60,1.53),(.60,1.53),(.66,1.215),(-.66,1.215)],.03)*wr,BLK,.35);c.put(c.poly(z,y,[(-.575,1.505),(.575,1.505),(.625,1.24),(-.625,1.24)])*wr,(15,18,20),.06,0,1)
# roof: black rails, aerials, blue lights, number for the helicopter
top=cov(ny-.55,.1)
c.put(cov(.016-np.abs(az-.625))*cov(y-1.5,.01)*cov(.30-x,.01)*cov(x+1.95,.01)*0,BLK,.5)
c.put(c.text(z,x,0,-1.18,.34,'RC 17',.95)*top*cov(y-1.5,.01),(20,21,24),.4)
bar=cov(y-1.655,.004)*cov(x+.53,.01)*cov(-.25-x,.01);c.put(bar,(10,58,178),.12);c.put(bar*cov(.07-np.abs(az-.02)),(215,220,226),.15);sg=np.abs(((az-.07)/.12)%1-.5)*.12;c.put(bar*cov(.004-sg)*cov(az-.08),(6,20,60),.3)
c.put(cov(y-1.665,.004)*cov(-.80-x,.01),(18,18,20),.5)
# lamps: the old red, with clean edges
o=c.old;red=(o[:,0]>105)&(o[:,0]>2.1*np.maximum(o[:,1],o[:,2]));fr=c.field(red)*cov(-1.75-x,.02);lamp=cov(fr-.42,.12);c.put(lamp,(150,10,12),.12);c.put(lamp*cov(np.abs(((y-.7)/.05)%1-.5)-.41,.06),(205,34,30),.12)
hl=c.poly(x,y,S([(1222,250),(1290,243),(1392,270),(1405,300),(1310,296),(1244,272)]))*cov(az-.53,.005)*cov(x-1.75,.01);c.put(hl,(26,28,31),.08)
for zz in(.63,.74):
    d=np.hypot(az-zz,y-.805);c.put(cov(.036-d)*hl,(196,204,212),.08,.4);c.put(cov(.022-d)*hl,(250,252,255),.05)
c.put(hl*cov(.0065-np.abs(y-(.862-.25*np.clip(x-2.1,0,1)))),(240,245,250),.1)
# nose: grille, inlets, plate
gr=c.poly(z,y,[(-.47,.86),(.47,.86),(.43,.62),(.36,.60),(-.36,.60),(-.43,.62)])*cov(x-2.0,.02);rim=c.poly(z,y,[(-.47,.86),(.47,.86),(.43,.62),(.36,.60),(-.36,.60),(-.43,.62)],.014)*cov(x-2.0,.02)
c.put(rim,(26,27,29),.35);c.put(gr,(9,9,10),.8);s8=np.abs((y/.036)%1-.5)*.036;c.put(gr*cov(s8-.0115),(44,46,48),.4,.3);c.flat=np.maximum(c.flat,gr)
dk=c.field((o.max(1)<62)&(x>1.9)&(y<.66)&(y>.36));c.put(cov(dk-.5,.12)*cov(x-1.95,.01)*cov(y-.38)*cov(.62-y),(14,14,15),.75)
bk=cov(x-2.1,.01)*cov(.80-az,.01)
c.put(cov(.055-np.abs(y-.335))*cov(.62-az)*cov(x-2.1,.01),(12,12,13),.85)
plate(c,-z,y,0,.512,.52,.111,'RC66 CTY',False,cov(x-2.05,.01)*cov(nx+.3,.1));plate(c,z,y,0,.935,.52,.111,'RC66 CTY',True,cov(-2.05-x,.01)*cov(-nx+.3,.1))
# words
for sg in(1,-1):c.put(c.text(x*sg,y,.5775*sg,.965,.108,'POLICE',.50)*cov(z*sg-.6,.01),(12,24,62),.35)
c.put(c.text(-z,-x,0,-1.72,.17,'POLICE',.92)*cov(y-.8,.01)*cov(x-1.2,.01),(16,44,120),.35)
tb=cov(np.minimum(.30-np.abs(z),.05-np.abs(y-1.075)))*cov(-2.0-x,.01)*cov(-nx-.1,.1);c.put(tb,BLU,.3);c.put(c.text(z,y,0,1.075,.062,'POLICE',.46)*tb,(240,242,244),.3)
# gaps between the panels, handles, mirrors
G=0*x
for L in([(-.146,.42),(-.146,1.15),(X(645),Y(60))],[(.949,.44),(.949,1.14)],[(X(357),1.155),(X(357),.93),(X(388),.84),(X(424),.67),(X(437),.44)]):G=np.maximum(G,c.line(x,y,L)*cov(az-.7,.01))
c.mul(G,.16);bon=np.abs(az-(.80-(x-1.03)*.17));c.mul(cov(.0035-bon)*cov(x-1.06,.01)*cov(2.12-x,.01)*cov(ny-.3,.1),.2);c.mul(cov(.003-np.abs(az-.66))*cov(-2.1-x,.01)*cov(y-.62)*cov(1.12-y),.25)
for hx,hy in((X(725),.99),(X(430),1.02)):
    a=cov(np.minimum(.105-np.abs(x-hx),.017-np.abs(y-hy)))*side;c.put(cov(np.minimum(.112-np.abs(x-hx),.024-np.abs(y-hy)))*side*.55,(10,10,12),.5);c.put(a,(28,29,31),.35)
mi=cov(az-.955,.006)*cov(y-1.03,.006)*cov(x-.45,.01)*cov(.80-x,.01);c.put(mi,(19,20,22),.3);c.put(mi*cov(-nx-.7,.1),(120,128,134),.05,.9)
print(c.save(86))
