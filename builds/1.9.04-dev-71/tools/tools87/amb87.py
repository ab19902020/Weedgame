from paint87 import *
c=Car('ambulance');x,y,z,az,nx,ny,nz=c.x,c.y,c.z,c.az,c.nx,c.ny,c.nz;o=c.old
q=.004433;X=lambda px:px*q-3.15;Y=lambda py:2.777-py*q;GRN=(8,104,58);YE=(224,226,30)
yel=(o[:,0]>150)&(o[:,1]>150)&(o[:,2]<90);fy=np.clip((c.field(yel,.008,1.1)-.35)/.3,0,1);c.c=o.copy();c.mr=c.omr.copy();c.put(fy,YE,.3)
paint=fy;side=cov(az-.70,.01)*cov(np.abs(nz)-.25,.1)
b0,b1=.80,1.30;w=.56;k=(x+3.15)/w;f=np.floor(k);e=np.minimum(k-f,1-(k-f))*w;gr=np.where(f%2==1,.5+np.minimum(e/.004,.5),.5-np.minimum(e/.004,.5))
band=side*paint*cov(y-b0)*cov(b1-y)*cov(X(1290)-x);c.put(band*gr,GRN,.3)
for yy in(b0,b1):c.put(side*paint*cov(.012-np.abs(y-yy))*cov(X(1290)-x),(236,238,238),.3)
for sg in(1,-1):
    c.put(c.text(x*sg,y,X(285)*sg,1.98,.27,'AMBULANCE',1.80)*cov(z*sg-.7,.01)*paint,GRN,.3)
    c.put(c.text(x*sg,y,X(285)*sg,1.62,.10,'EMERGENCY CARE',1.10)*cov(z*sg-.7,.01)*paint,(16,60,130),.3)
    c.put(c.text(x*sg,y,X(1075)*sg,Y(395),.085,'AMBULANCE',.62)*cov(z*sg-.7,.01)*paint*0,GRN,.3)
# mirrored on the bonnet, to be read in the mirror of the car in front
c.put(c.text(z,y,0,1.30,.15,'AMBULANCE',1.25)*cov(x-1.6,.01)*cov(nx-.05,.1)*cov(1.45-y)*paint,GRN,.3)
c.put(c.text(-z,y,0,2.36,.13,'AMBULANCE',1.0)*cov(x-.9,.01)*cov(nx-.1,.1)*cov(y-2.2)*paint,GRN,.3)
rear=cov(X(26)-x,.01)*cov(-nx-.2,.1)*paint;chevron(c,rear*cov(y-.50)*cov(1.75-y),p=.22);c.put(rear*cov(.010-np.abs(y-1.75)),(236,238,238),.3)
c.put(c.text(z,y,0,1.98,.21,'AMBULANCE',1.45)*rear,GRN,.3)
rf=cov(ny-.6,.1)*cov(y-2.5,.01);c.put(c.text(z,x,0,-1.5,.50,'RC 09',1.4)*rf*paint,(20,21,24),.4)
plate(c,-z,y,0,.52,.52,.111,'RC09 AMB',False,cov(x-2.7,.01)*cov(nx+.2,.1));plate(c,z,y,0,.62,.52,.111,'RC09 AMB',True,cov(-2.9-x,.01)*cov(-nx-.1,.1))
# lower edge out of the weather, wheel arches dark
for wx in(X(343),X(1235)):
    d=np.hypot(x-wx,y-.42);c.put(cov(.46-d,.01)*cov(1.10-az,.02),(12,12,13),.9)
c.put(cov(.36-y)*(1-cov(x-X(1290))),DRK,.72)
print(c.save(86))
