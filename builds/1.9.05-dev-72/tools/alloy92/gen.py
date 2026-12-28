# Alloy wheels as real 3D shapes: each design is drawn as tapered strokes (and pockets, holes) for one repeat of the wheel, turned into a height field, meshed exactly along its edges, given side walls.
import numpy as np,json,sys
from math import pi
def P(r,a): a=np.radians(a);return np.array([r*np.sin(a),r*np.cos(a)])
def sd(X,Y,strokes,n,rot=(-1,0,1),k=.014):
    # inside distance (positive inside) of all strokes, smooth union
    D=np.full(X.shape,-9.)
    for t in rot:
        c,s=np.cos(2*pi/n*t),np.sin(2*pi/n*t)
        for st in strokes:
            for mir in ((1,-1) if st.get('m') else (1,)):
                p=st['p'];pts=[P(q[0],q[1])*np.array([mir,1])+np.array([q[3]*mir if len(q)>3 else 0,0]) for q in p]
                pts=[np.array([a[0]*c+a[1]*s,-a[0]*s+a[1]*c]) for a in pts]
                for i in range(len(p)-1):
                    a,b=pts[i],pts[i+1];d=b-a;L=d@d+1e-12;u=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1])/L,0,1)
                    e=p[i][2]+(p[i+1][2]-p[i][2])*u-np.hypot(X-a[0]-u*d[0],Y-a[1]-u*d[1])
                    kk=st.get('k',k);h=np.clip(.5+.5*(e-D)/kk,0,1);D=D*(1-h)+e*h+kk*h*(1-h)
    return D
S=lambda *p,m=0,**k:dict(p=p,m=m,**k)
rep=lambda L,*off:_rep(L,off)
def _rep(L,off):
    R=[]
    for st in L:
        for o in off:
            for sg in ((1,-1) if st.get('m') else (1,)): R.append(dict(st,m=0,p=tuple((q[0],q[1]*sg+o,q[2]) for q in st['p'])))
    return R
# n repeats, s strokes, g pockets milled into the face, h holes, lug angle in degrees, dish = how deep the middle sits, face = machined face, lip = where the spokes meet the rim
DS={
 'y10':dict(n=5,lug=36,dish=.20,face=0,s=[S((.14,0,.095),(.40,0,.062)),S((.38,0,.058),(.54,9,.046),(.96,18,.036),m=1)],g=[S((.22,0,.004),(.43,0,.020))]),
 'star20':dict(n=5,lug=36,dish=.17,face=1,s=[S((.14,0,.095),(.34,0,.060)),S((.32,0,.054),(.48,15.5,.046),(.70,16.5,.042),m=1),S((.69,16.5,.040),(.96,8,.031),m=1),S((.69,16.5,.040),(.96,27.5,.031),m=1)],g=[S((.18,0,.002),(.36,0,.014)),S((.70,16.6,.004),(.80,17.0,.012),m=1)]),
 'twin5':dict(n=5,lug=36,dish=.19,face=0,s=[S((.13,0,.105),(.32,0,.085)),S((.24,13,.050),(.60,7.6,.045),(.96,6.8,.048),m=1)],g=[S((.36,9.8,.006),(.88,6.9,.016),m=1)]),
 'v10cut':dict(n=5,lug=0,dish=.15,face=1,s=[S((.15,18,.070),(.32,16.5,.054),(.96,18,.032),m=1)],g=[S((.34,13.6,.010),(.72,16.4,.006),m=1),S((.38,20,.006),(.70,19.3,.003),m=1)]),
 'blade10':dict(n=5,lug=0,dish=.21,face=0,s=[S((.15,24,.070),(.34,20,.050),(.96,18,.028),m=1),S((.26,31,.040),(.66,19.5,.012),m=1)],g=[S((.40,23.5,.008),(.66,20.3,.004),m=1)]),
 'w15':dict(n=5,lug=0,dish=.18,face=0,s=[S((.14,36,.085),(.33,36,.060)),S((.31,36,.052),(.45,26,.043),(.96,23.5,.034),m=1),S((.32,36,.050),(.96,36,.034)),S((.45,26,.036),(.62,13,.034),(.96,10.5,.032),m=1)],g=[S((.60,24.6,.004),(.92,23.6,.013),m=1),S((.45,36,.008),(.92,36,.013))]),
 'v10':dict(n=5,lug=0,dish=.19,face=0,s=[S((.15,20,.068),(.31,18.5,.047),(.96,18,.030),m=1)],g=[]),
 'twist10':dict(n=5,lug=30,dish=.20,face=0,s=[S((.13,-26,.070),(.30,-12,.050),(.60,-3,.036),(.96,0,.028)),S((.13,10,.070),(.30,24,.050),(.60,33,.036),(.96,36,.028))],g=[]),
 'cross':dict(n=5,lug=0,dish=.17,face=1,s=[S((.17,36,.060),(.30,30,.040),(.96,6,.027),m=1),S((.17,20,.055),(.42,24,.036),(.96,30,.027),m=1)],g=[S((.40,26,.004),(.62,17,.007),m=1)]),
 'petal':dict(n=5,lug=0,dish=.17,face=1,s=[S((.14,36,.090),(.32,36,.058)),S((.30,36,.052),(.43,21,.046),(.60,16.5,.042),m=1),S((.58,17,.040),(.76,8.5,.034),(.96,8.5,.030),m=1),S((.60,17,.040),(.78,25,.034),(.96,27.5,.030),m=1)],g=[S((.18,36,.002),(.33,36,.012))]),
 'swirl':dict(n=5,lug=20,dish=.20,face=1,s=[S((.12,-34,.066),(.27,-16,.056),(.55,2,.038),(.96,13,.024)),S((.12,-4,.060),(.27,10,.050),(.55,24,.036),(.96,33,.024))],g=[S((.30,-8,.010),(.58,8,.004))]),
 'mesh':dict(n=5,lug=0,dish=.10,face=0,lip=.84,s=rep([S((.18,18,.040),(.42,0,.034),(.62,-6,.028),(.84,-9,.025),m=1),S((.42,0,.034),(.62,9,.026),(.84,9,.025),m=1)],0,36)+[S((.25,-36,.03),(.25,36,.03))],g=[]),
 'hex5':dict(n=5,lug=36,dish=.18,face=0,s=[S((.13,0,.115),(.44,0,.080)),S((.42,0,.072),(.64,15,.062),(.96,19.5,.056),m=1)],g=[S((.24,0,.020),(.46,0,.028)),S((.58,10,.006),(.92,18.6,.022),m=1)]),
 'star5':dict(n=5,lug=36,dish=.18,face=0,s=[S((.13,0,.11),(.40,0,.074)),S((.38,0,.060),(.62,14,.047),(.96,15,.040),m=1),S((.60,14,.030),(.96,25,.028),m=1)],g=[S((.20,0,.004),(.42,0,.022))]),
 'multi20':dict(n=5,lug=0,dish=.13,face=1,s=rep([S((.18,9,.040),(.40,9,.031),(.96,9,.026),m=1)],0,36)+[S((.2,-36,.05),(.2,36,.05))],g=[]),
 'five':dict(n=5,lug=36,dish=.16,face=0,s=[S((.12,0,.135),(.50,0,.092),(.96,0,.102))],g=[S((.34,0,.024),(.88,0,.050))]),
 'six':dict(n=6,lug=30,dish=.17,face=0,s=[S((.12,0,.115),(.45,0,.074),(.96,0,.082))],g=[S((.36,0,.012),(.90,0,.034))]),
 'six2':dict(n=6,lug=0,dish=.16,face=0,s=[S((.14,30,.09),(.33,30,.060)),S((.31,30,.054),(.52,21.5,.045),(.96,15,.038),m=1),S((.40,30,.034),(.70,30,.024)),S((.68,30,.024),(.96,24.5,.022),m=1)],g=[S((.58,20.4,.005),(.92,15.6,.015),m=1)]),
 'eight':dict(n=4,lug=0,dish=.13,face=0,s=rep([S((.13,0,.085),(.45,0,.052),(.96,0,.058))],0,45),g=rep([S((.38,0,.008),(.90,0,.024))],0,45)),
 'four':dict(n=4,lug=45,dish=.24,face=0,lip=.80,s=[S((.12,0,.13),(.50,0,.10),(.80,0,.13))],g=[S((.34,0,.03),(.72,0,.06))]),
 'steel':dict(n=4,lug=45,dish=.10,face=0,s='disc',h=rep([S((.70,0,.085),(.701,0,.085))],22.5,-22.5),g=[]),
 'aero':dict(n=5,lug=36,dish=.03,face=0,s='disc',h=rep([S((.50,4,.020),(.88,10,.036))],-18,18),g=rep([S((.3,-14,.004),(.9,-8,.012))],-18,18)),
 'fan':dict(n=4,lug=45,dish=.06,face=0,s='disc',h=rep([S((.44,-7,.022),(.88,5,.040))],-30,0,30),g=[]),
 'wire':dict(n=12,lug=0,lugs=0,dish=.16,face=1,lip=.88,s=[S((.16,0,.0085),(.88,13,.0075),m=1),S((.19,15,.0075),(.88,4,.0075),m=1)],g=[]),
 'slot5':dict(n=5,lug=36,dish=.12,face=0,s='disc',h=[S((.64,-14,.105),(.64,14,.105))],g=[]),
}
# ---- meshing -------------------------------------------------------------------
def build(name,NR=330,NA=0):
    d=DS[name];n=d['n'];half=pi/n;lip=d.get('lip',.96);NA=NA or int(max(60,760/n));r0=.095
    rs=np.linspace(r0,lip,NR+1);an=np.linspace(-half,half,NA+1);R,A=np.meshgrid(rs,an,indexing='ij')
    lugs=d.get('lugs',n);la=np.radians(d['lug'])
    def F(R,A):
        X=R*np.sin(A);Y=R*np.cos(A)
        D=(np.full(X.shape,.5) if d['s']=='disc' else sd(X,Y,d['s'],n))
        hub=.175-R;kk=.03;h=np.clip(.5+.5*(hub-D)/kk,0,1);D=D*(1-h)+hub*h+kk*h*(1-h)
        if lugs and d['s']!='disc':
            for t in range(-2,3):
                a=la+2*pi/lugs*t;e=.058-np.hypot(X-.185*np.sin(a),Y-.185*np.cos(a));h=np.clip(.5+.5*(e-D)/.02,0,1);D=D*(1-h)+e*h+.02*h*(1-h)
        # where the spokes run into the rim
        e=(R-lip+.012);h=np.clip(.5+.5*(e-D)/.03,0,1);D=D*(1-h)+e*h+.03*h*(1-h)
        if d.get('h'): D=np.minimum(D,-sd(X,Y,d['h'],n,k=.001))
        return X,Y,D
    def Zf(R,A):
        X,Y,D=F(R,A);u=np.clip((R-.24)/(lip-.24),0,1)
        z=-d['dish']*(1-u**1.35)
        if name in('steel',): z=z+.05*np.exp(-((R-.45)/.12)**2)
        bw=.020;c=.034 if d['s']!='disc' else .014;q=np.clip(D/bw,0,1);z=z-c*(1-q)**1.35
        M=np.clip((D-bw*.80)/(bw*.30),0,1)
        if d['g']:
            G=sd(X,Y,d['g'],n,k=.004);w=np.clip((G+.006)/.011,0,1);z=z-.020*w*w*(3-2*w);M=M*(1-np.clip((G+.010)/.006,0,1))
        L=np.zeros(X.shape)
        if lugs:
            for t in range(-2,3):
                a=la+2*pi/lugs*t;dd=np.hypot(X-.185*np.sin(a),Y-.185*np.cos(a));w=np.clip((.040-dd)/.006,0,1);z=z-.035*w;L=np.maximum(L,np.clip((.044-dd)/.004,0,1))
        w=np.clip((R-.125)/.012,0,1);z=z-.012*(1-w)
        M=M*(1-L)*w
        return z,D,M,L
    e=1e-3
    z,D,M,L=Zf(R,A);D[(D>0)&(D<2e-4)]=2e-4;D[(D<=0)&(D>-2e-4)]=-2e-4
    def nrm(R,A):
        zr=(Zf(R+e,A)[0]-Zf(R-e,A)[0])/(2*e);za=(Zf(R,A+e/R)[0]-Zf(R,A-e/R)[0])/(2*e)
        rx,ry=np.sin(A),np.cos(A);tx,ty=np.cos(A),-np.sin(A)
        N=np.stack([-(zr*rx+za*tx),-(zr*ry+za*ty),np.ones_like(R)],-1);return N/np.linalg.norm(N,axis=-1,keepdims=True)
    V=[];key={};T=[];edges=[]
    def add(r,a,lock):
        k=(round(r,6),round(a,6))
        if k in key:return key[k]
        key[k]=len(V);V.append((r,a,lock));return key[k]
    for i in range(NR):
        for j in range(NA):
            q=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)];dv=[D[c] for c in q]
            if max(dv)<=0:continue
            poly=[]
            for c in range(4):
                a,b=q[c],q[(c+1)%4];da,db=dv[c],dv[(c+1)%4]
                if da>0:poly.append((rs[a[0]],an[a[1]],0))
                if (da>0)!=(db>0):
                    t=da/(da-db);poly.append((rs[a[0]]+(rs[b[0]]-rs[a[0]])*t,an[a[1]]+(an[b[1]]-an[a[1]])*t,1))
            ids=[add(p[0],p[1],0) for p in poly]
            for k in range(1,len(ids)-1):
                if len({ids[0],ids[k],ids[k+1]})==3:T.append((ids[0],ids[k+1],ids[k]))
            for k in range(len(poly)):
                if poly[k][2] and poly[(k+1)%len(poly)][2]:edges.append((ids[k],ids[(k+1)%len(poly)]))
    V=np.array(V);r,a=V[:,0],V[:,1];z,Dv,M,L=Zf(r,a);N=nrm(r,a)
    pos=np.stack([r*np.sin(a),r*np.cos(a),z],-1);ao=np.clip(.72+.28*np.clip(r/.6,0,1),0,1)*(1-.45*L)
    lock=(np.abs(np.abs(a)-half)<1e-6)
    nv=len(V);P2=[pos];N2=[N];M2=[M];A2=[ao];K2=[lock];T=[tuple(t) for t in T]
    # side walls: from the edge back to the hidden side, slightly narrowing
    if edges:
        E=np.array(sorted({x for e2 in edges for x in e2}));ix={v:i for i,v in enumerate(E)}
        re,ae=r[E],a[E];h=2e-3
        gr=(F(re+h,ae)[2]-F(re-h,ae)[2])/(2*h);ga=(F(re,ae+h/re)[2]-F(re,ae-h/re)[2])/(2*h)
        out=-np.stack([gr*np.sin(ae)+ga*np.cos(ae),gr*np.cos(ae)-ga*np.sin(ae)],-1);out/=np.linalg.norm(out,axis=1,keepdims=True)+1e-9
        th=.115 if d['s']!='disc' else .05
        if name=='wire':th=.012
        top=pos[E].copy();bot=pos[E].copy();bot[:,2]-=th;bot[:,:2]-=out*.012
        wn=np.concatenate([out*.98,np.full((len(E),1),.18)],1);wn/=np.linalg.norm(wn,axis=1,keepdims=True)
        P2+=[top,bot];N2+=[wn,wn];M2+=[np.zeros(len(E))]*2;A2+=[np.full(len(E),.62),np.full(len(E),.22)];K2+=[lock[E]]*2
        m=len(E)
        for p,q in edges:
            i,j=nv+ix[p],nv+ix[q];T+=[(i,j,i+m),(j,j+m,i+m)]
    return dict(pos=np.concatenate(P2),nor=np.concatenate(N2),mac=np.concatenate(M2),ao=np.concatenate(A2),lock=np.concatenate(K2),tri=np.array(T),n=n,lugs=lugs,lug=d['lug'],lip=lip,dish=d['dish'],face=d['face'])
if __name__=='__main__':
    names=sys.argv[1:] or list(DS);J={};buf=[];off=0
    for nm in names:
        b=build(nm);a=np.concatenate([b['pos'],b['nor'],b['mac'][:,None],b['ao'][:,None],b['lock'][:,None]],1).astype('<f4');t=b['tri'].astype('<u4')
        J[nm]=dict(v=[off,len(a)],i=[off+a.nbytes,len(t)*3],**{k:(float(b[k]) if k!='n' else b[k]) for k in('n','lugs','lug','lip','dish','face')});buf+=[a.tobytes(),t.tobytes()];off+=a.nbytes+t.nbytes
    open('raw.bin','wb').write(b''.join(buf));json.dump(J,open('raw.json','w'));print({k:v['i'][1]//3 for k,v in J.items()})
