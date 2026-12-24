# anim.py : the creatures' moves. Every joint is kept as a turn about the body's own axes (x left, y up, z ahead) from the
# rest pose, so a pose can be bent, mixed and mirrored freely. Motion capture from the game's files plus moves keyed here.
import numpy as np,json,sys;from glb import Glb
A='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/characters/'
JN=['Hips','Spine','Spine 1','Chest','Neck','Head','Jaw']+[f'{a}_{s}' for s in 'LR' for a in('Shoulder','Upper_Arm','Lower_Arm','hand')]+[f'{a}_{s}' for s in 'LR' for a in('Upper_Leg','Lower_Leg','Foot','Toes')]
PA=[-1,0,1,2,3,4,5]+[3,7,8,9]+[3,11,12,13]+[0,15,16,17]+[0,19,20,21];IX={n:i for i,n in enumerate(JN)};NJ=len(JN)
V=lambda *a:np.array(a,float);D2=np.pi/180
def qm(a,b):
    ax,ay,az,aw=np.moveaxis(np.asarray(a),-1,0);bx,by,bz,bw=np.moveaxis(np.asarray(b),-1,0);return np.stack([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz],-1)
qc=lambda q:np.asarray(q)*V(-1,-1,-1,1)
def qr(q,v):v=np.concatenate([np.asarray(v,float),np.zeros(np.shape(v)[:-1]+(1,))],-1);return qm(qm(q,v),qc(q))[...,:3]
def ax(a,d):a=V(*a)/np.linalg.norm(a);return np.append(a*np.sin(d*D2/2),np.cos(d*D2/2))
def eu(x=0,y=0,z=0):return qm(ax((0,1,0),y),qm(ax((1,0,0),x),ax((0,0,1),z)))
def a2b(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);d=a@b
    if d<-.9999:return ax((0,1,0),180)
    q=np.append(np.cross(a,b),1+d);return q/np.linalg.norm(q)
def sl(a,b,t):
    a,b=np.asarray(a),np.asarray(b);d=(a*b).sum(-1,keepdims=True);b=np.where(d<0,-b,b);r=a+(b-a)*np.asarray(t)[...,None] if np.ndim(t) else a+(b-a)*t;return r/np.linalg.norm(r,axis=-1,keepdims=True)
g0=Glb(A+'casual.glb');N0={n.get('name'):n for n in g0.j['nodes']};par={}
for i,n in enumerate(g0.j['nodes']):
    for c in n.get('children',[]):par[g0.j['nodes'][c].get('name')]=n.get('name')
def world(name,lc=None):
    n=N0[name];t=V(*n.get('translation',(0,0,0)));q=V(*n.get('rotation',(0,0,0,1)));s=V(*n.get('scale',(1,1,1)));p=par.get(name)
    if p is None:return t,q,s
    a,b,c=world(p);return a+qr(b,t*c),qm(b,q),c*s
RW={n:world(n) for n in JN};P0=np.array([RW[n][0] for n in JN]);L0={n:V(*N0[n].get('rotation',(0,0,0,1))) for n in JN};PQ={n:world(par[n])[1] for n in JN};HS=world(par['Hips'])
def clip(f,name,t0=0,t1=None,fps=30,still=False):
    g=Glb(A+f);ch=g.clips()[name];T=max(v[0][-1] for v in ch.values());t1=T if t1 is None else min(t1,T);n=max(2,int(round((t1-t0)*fps))+1);ts=np.linspace(t0,t1,n);Q=np.zeros((n,NJ,4));Q[...,3]=1
    def samp(tm,x,k):
        i=np.clip(np.searchsorted(tm,ts,side='right')-1,0,len(tm)-1);j=np.minimum(i+1,len(tm)-1);d=np.where(tm[j]>tm[i],(ts-tm[i])/np.maximum(tm[j]-tm[i],1e-9),0).clip(0,1);d=d*0 if k=='STEP' else d;a,b=x[i],x[j]
        return sl(a,b,d) if x.shape[1]==4 else a+(b-a)*d[:,None]
    for i,nm in enumerate(JN):
        c=ch.get((nm,'rotation'))
        if c is None:continue
        l=samp(*c);Q[:,i]=qm(qm(PQ[nm][None],qm(l,qc(L0[nm])[None])),qc(PQ[nm])[None])
    c=ch.get(('Hips','translation'));H=np.zeros((n,3))
    if c is not None:H=HS[0]+qr(HS[1][None],samp(*c)*HS[2])-P0[0]
    return Q,H
def fk(Q,H):# joints' turns and places
    n=len(Q);W=np.zeros_like(Q);P=np.zeros((n,NJ,3))
    for i in range(NJ):
        if PA[i]<0:W[:,i]=Q[:,i];P[:,i]=P0[i]+H
        else:p=PA[i];W[:,i]=qm(W[:,p],Q[:,i]);P[:,i]=P[:,p]+qr(W[:,p],np.broadcast_to(P0[i]-P0[p],(n,3)))
    return W,P
# ---- keyed moves: a pose is a set of turns; arms and legs are given by where they point
class Pose:
    def __init__(s,**k):s.q={n:V(0,0,0,1) for n in JN};s.h=V(0,0,0);s.arms(-1,(.30,-.95,.08),(.12,-.9,.42)) if not k.get('bare') else 0;s.arms(1,(.30,-.95,.08),(.12,-.9,.42)) if not k.get('bare') else 0
    def t(s,n,x=0,y=0,z=0):s.q[n]=qm(eu(x,y,z),s.q[n]);return s
    def spine(s,x=0,y=0,z=0):
        for n,k in(('Spine',.36),('Spine 1',.34),('Chest',.30)):s.t(n,x*k,y*k,z*k)
        return s
    def arms(s,side,up,fo,ha=None,tw=0):# directions as seen from the chest; x is outward
        x='L' if side>0 else 'R';m=V(side,1,1);u,f=V(*up)*m,V(*fo)*m;j=lambda a:P0[IX[f'{a}_{x}']];r0=j('Lower_Arm')-j('Upper_Arm');r1=j('hand')-j('Lower_Arm');q=qm(ax(u,tw*side),a2b(r0,u));s.q['Upper_Arm_'+x]=q;g=a2b(r1,qr(qc(q),f));s.q['Lower_Arm_'+x]=g;w=qm(q,g);hv=V(*(ha if ha is not None else fo))*m;s.q['hand_'+x]=a2b(r1,qr(qc(w),hv));return s
    def leg(s,side,foot,toe=0,pole=(0.12,0,1)):# foot: where the ankle goes, from under the hip, metres in body space; toe: pitch
        x='L' if side>0 else 'R';j=lambda a:P0[IX[f'{a}_{x}']];hq=s.q['Hips'];hp=P0[0]+s.h+qr(hq,j('Upper_Leg')-P0[0]);t=V(foot[0]*side+j('Foot')[0],foot[1],foot[2]+j('Foot')[2]);a=np.linalg.norm(j('Lower_Leg')-j('Upper_Leg'));b=np.linalg.norm(j('Foot')-j('Lower_Leg'));d=t-hp;L=min(np.linalg.norm(d),(a+b)*.998);d/=np.linalg.norm(d);po=V(pole[0]*side,pole[1],pole[2]);po=po-d*(po@d);po/=np.linalg.norm(po);ca=np.clip((a*a+L*L-b*b)/(2*a*L),-1,1);kn=hp+d*a*ca+po*a*np.sqrt(1-ca*ca);an=hp+d*L
        r0=j('Lower_Leg')-j('Upper_Leg');r1=j('Foot')-j('Lower_Leg');w1=a2b(r0,kn-hp);s.q['Upper_Leg_'+x]=qm(qc(hq),w1);w2=qm(a2b(qr(w1,r1),an-kn),w1);s.q['Lower_Leg_'+x]=qm(qc(w1),w2);s.q['Foot_'+x]=qm(qc(w2),eu(toe,side*8));return s
    def hand(s,side,tgt,pole=(1,-.2,-.6),ha=None):# hand to a place in body space
        x='L' if side>0 else 'R';A_=np.array([s.q[n] for n in JN])[None];W,P=fk(A_,s.h[None]);c=W[0,IX['Shoulder_'+x]];sp=P[0,IX['Upper_Arm_'+x]];j=lambda a:P0[IX[f'{a}_{x}']];a=np.linalg.norm(j('Lower_Arm')-j('Upper_Arm'));b=np.linalg.norm(j('hand')-j('Lower_Arm'));d=V(*tgt)-sp;L=min(np.linalg.norm(d),(a+b)*.998);d/=np.linalg.norm(d);po=V(pole[0]*side,pole[1],pole[2]);po-=d*(po@d);po/=np.linalg.norm(po);ca=np.clip((a*a+L*L-b*b)/(2*a*L),-1,1);el=sp+d*a*ca+po*a*np.sqrt(1-ca*ca);wr=sp+d*L;m=V(side,1,1);ci=qc(c);return s.arms(side,qr(ci,el-sp)*m,qr(ci,wr-el)*m,qr(ci,V(*ha))*m if ha is not None else None)
    def arr(s):return np.array([s.q[n] for n in JN]),s.h.copy()
def keys(ks,fps=30,loop=False):# (time, pose): smooth through the keys
    ts=np.array([k[0] for k in ks]);A_=[k[1].arr() for k in ks];n=int(round(ts[-1]*fps))+1;Q=np.zeros((n,NJ,4));H=np.zeros((n,3))
    for i in range(1,len(A_)):
        q=A_[i][0];d=(q*A_[i-1][0]).sum(1);q[d<0]*=-1
    from scipy.interpolate import PchipInterpolator
    q=np.array([a[0] for a in A_]);h=np.array([a[1] for a in A_]);t=np.arange(n)/fps;t=np.minimum(t,ts[-1])
    if loop:
        k=len(ts);T=ts[-1];tt=np.concatenate([ts[:-1]-T,ts,ts[1:]+T]);qq=np.concatenate([q[:-1],q,q[1:]]);hh=np.concatenate([h[:-1],h,h[1:]])
        from scipy.interpolate import CubicSpline;Q=CubicSpline(tt,qq)(t);H=CubicSpline(tt,hh)(t)
    else:Q=PchipInterpolator(ts,q)(t);H=PchipInterpolator(ts,h)(t)
    return Q/np.linalg.norm(Q,axis=-1,keepdims=True),H
def stand(x=14,y=0,z=0,hz=0,hx=0,dy=-.02):# the stoop everything starts from
    p=Pose();p.h=V(0,dy,0);p.t('Hips',4,0,z*.3);p.spine(x,y,z);p.t('Neck',-4+hx,-y*.4,hz*.5);p.t('Head',-6+hx,-y*.3,hz*.5);p.t('Jaw',-3);p.leg(1,(.0,.093,.05));p.leg(-1,(.03,.093,-.10),6);return p
def swipe(side,k=1.):
    S=lambda:stand(16,0,0);a=S();b=S().spine(-6,side*-34*k,side*5);b.arms(side,(.9,.35,-.35),(.25,.85,.35),(.2,.8,.6));b.arms(-side,(.4,-.6,.55),(-.1,-.1,.95));b.t('Head',0,side*16,0).t('Jaw',12);b.leg(1,(0,.093,.14*(1 if side<0 else -.4)));b.leg(-1,(0,.093,.14*(1 if side>0 else -.4)))
    c=S().spine(12,side*14*k,side*-6);c.h=V(0,-.05,.10);c.arms(side,(.55,.12,.85),(.0,-.25,1.),(-.3,-.45,.8));c.arms(-side,(.55,-.8,-.1),(.3,-.7,.6));c.t('Jaw',20);c.leg(side,(0,.093,-.24),20);c.leg(-side,(0,.093,.30))
    d=S().spine(22,side*46*k,side*-12);d.h=V(0,-.09,.14);d.arms(side,(-.35,-.55,.75),(-.75,-.5,.35),(-.8,-.5,.1));d.arms(-side,(.7,-.7,-.3),(.4,-.8,.4));d.t('Jaw',14);d.leg(side,(0,.093,-.26),26);d.leg(-side,(0,.093,.30));e=S().spine(8,side*18,0);e.h=V(0,-.03,.05);e.arms(side,(.05,-.8,.5),(-.3,-.7,.5));e.leg(-side,(0,.093,.16))
    return keys([(0,a),(.34,b),(.44,b.t('Chest',0,-side*4)),(.56,c),(.68,d),(.86,e),(1.15,S())])
def grab():
    S=lambda:stand(16);b=stand(4);b.arms(1,(.75,.05,.55),(.25,.45,.8));b.arms(-1,(.75,.05,.55),(.25,.45,.8));b.t('Jaw',18).t('Head',-14);b.h=V(0,-.05,-.03);c=stand(24);c.h=V(0,-.06,.17);c.arms(1,(.30,.12,.95),(-.05,.05,1.),(-.2,-.5,.8));c.arms(-1,(.30,.12,.95),(-.05,.05,1.),(-.2,-.5,.8));c.t('Jaw',24).t('Head',-20);c.leg(-1,(0,.093,.34));c.leg(1,(0,.093,-.26),24)
    d=stand(34);d.h=V(0,-.09,.26);d.arms(1,(.55,-.15,.8),(-.5,.0,.75),(-.6,-.3,.4));d.arms(-1,(.55,-.15,.8),(-.5,.0,.75),(-.6,-.3,.4));d.t('Jaw',2).t('Head',-8,0,12).t('Neck',10);d.leg(-1,(0,.093,.36));d.leg(1,(0,.093,-.26),26);f=stand(30);f.h=V(0,-.08,.24);f.arms(1,(.6,-.2,.75),(-.5,.05,.75));f.arms(-1,(.6,-.2,.75),(-.5,.05,.75));f.t('Jaw',22).t('Head',-22,0,-10);f.leg(-1,(0,.093,.36));f.leg(1,(0,.093,-.26),26)
    return keys([(0,S()),(.30,b),(.52,c),(.74,d),(.92,f),(1.08,d),(1.5,S())])
def roar():
    a=stand(12);b=stand(30,0,0);b.arms(1,(.5,-.75,.35),(.05,-.4,.9));b.arms(-1,(.5,-.75,.35),(.05,-.4,.9));b.h=V(0,-.10,0);b.t('Head',14);b.leg(1,(.05,.093,.08));b.leg(-1,(.05,.093,-.1));R=[]
    for i in range(5):r=stand(-16,(-1)**i*7,(-1)**i*3);r.arms(1,(.82,-.42,-.28),(.62,-.55,.55),(.5,-.3,.8));r.arms(-1,(.82,-.42,-.28),(.62,-.55,.55),(.5,-.3,.8));r.t('Jaw',27-i*1.5).t('Head',-24,(-1)**i*13,(-1)**i*8).t('Neck',-10);r.h=V(0,-.04,.02);r.leg(1,(.05,.093,.08));r.leg(-1,(.05,.093,-.1));R.append(r)
    return keys([(0,a),(.35,b),(.62,R[0]),(.80,R[1]),(.98,R[2]),(1.16,R[3]),(1.36,R[4]),(1.9,stand(14))])
def bang():# both fists on whatever is in the way
    R=[]
    for i,(s,t) in enumerate(((1,0),(-1,.38),(1,.76),(-1,1.14),(1,1.52))):
        p=stand(12,s*14,0);p.arms(s,(.42,.62,.62),(-.05,.72,.62),(-.1,.3,.95));p.arms(-s,(.40,.18,.88),(-.05,.35,.92),(-.05,.75,.65));p.t('Head',-6,-s*10,s*12).t('Jaw',10+i%2*8);p.h=V(0,-.03,.03);R.append((t,p))
        if i<4:q=stand(20,-s*8,0);q.arms(s,(.38,.15,.9),(-.05,.25,.95),(-.05,.8,.6));q.arms(-s,(.42,.30,.8),(-.02,.5,.8));q.t('Head',2,s*6,-s*7).t('Jaw',18);q.h=V(0,-.04,.07);R.append((t+.17,q))
    return keys(R,loop=True)
def crawl():# no legs left, or none that work: hauled along by the arms
    R=[]
    for i in range(5):
        s=1 if i%2==0 else -1
        for k,u in((0,0),(.42,.5)):
            p=Pose();p.h=V(s*.02*(1-2*u),-.845-.0*u,0);p.t('Hips',84,0,s*7*(1-2*u));p.spine(-14,0,s*-15*(1-2*u));p.t('Neck',-26);p.t('Head',-34,0,s*7).t('Jaw',12 if u else 4)
            z=.62;y=.05;p.hand(s,(.24*s,y,z+.44-(.0 if not u else .22)),(1,.7,-.3),(0,-.25,1));p.hand(-s,(-.27*s,y+(.10 if u else 0),z+.06+(.0 if not u else .22)),(1,.8,-.3),(0,-.35,1))
            for q in(1,-1):p.q['Upper_Leg_'+('L' if q>0 else 'R')]=eu(6,q*6,q*(5+4*(1-2*u)*s*q));p.q['Lower_Leg_'+('L' if q>0 else 'R')]=eu(5);p.q['Foot_'+('L' if q>0 else 'R')]=eu(62)
            if i*1.+u<=4:R.append((i*.84+k,p))
    return keys(R,loop=True)
def scuttle():# the skinless one: on hands and feet, belly low, fast
    R=[];n=8
    for i in range(n+1):
        a=i/n*2*np.pi;p=Pose();p.h=V(.03*np.sin(a),-.47+.025*np.sin(2*a),0);p.t('Hips',68,8*np.sin(a),6*np.sin(a));p.spine(8,-12*np.sin(a),-6*np.sin(a));p.t('Neck',-34);p.t('Head',-40,-8*np.sin(a),9*np.sin(a+1)).t('Jaw',9+6*np.sin(2*a))
        f=lambda ph:(.20*np.cos(a+ph),max(0,np.sin(-(a+ph)))*.13)
        for s in(1,-1):
            z,l=f(0 if s>0 else np.pi);p.leg(s,(.17,.10+l,-.10+z*1.05),18+l*150,(1.1,.35,.75));z,l=f(np.pi if s>0 else 0);p.hand(s,(.30*s,.05+l,.60+z*1.1),(1,.55,-.35),(0.1,-.35+.3*(l>.03),.9))
        R.append((i/n*.62,p))
    return keys(R,loop=True)
def pounce():
    a=Pose();a.h=V(0,-.56,-.1);a.t('Hips',60).spine(16).t('Neck',-30).t('Head',-36);
    for s in(1,-1):a.leg(s,(.17,.10,-.05),20,(1.1,.4,.7));a.hand(s,(.26*s,.05,.45),(1,.6,-.4),(0,-.3,.9))
    b=Pose();b.h=V(0,-.05,.25);b.t('Hips',42).spine(6).t('Neck',-16).t('Head',-26).t('Jaw',26)
    for s in(1,-1):b.arms(s,(.55,.30,.8),(-.05,.25,.95),(-.1,-.35,.9));b.q['Upper_Leg_'+('L' if s>0 else 'R')]=eu(22,s*8,s*10);b.q['Lower_Leg_'+('L' if s>0 else 'R')]=eu(34);b.q['Foot_'+('L' if s>0 else 'R')]=eu(40)
    c=Pose();c.h=V(0,-.40,.30);c.t('Hips',58).spine(18).t('Neck',-20).t('Head',-30).t('Jaw',6)
    for s in(1,-1):c.leg(s,(.18,.10,.02),12,(1.1,.4,.7));c.arms(s,(.25,-.4,.85),(-.45,-.55,.6))
    return keys([(0,a),(.24,a.t('Chest',4)),(.46,b),(.62,b.t('Jaw',-16)),(.86,c),(1.1,a)])
def slam():# the butcher: both arms up, and down
    S=lambda:stand(10,dy=-.03);b=stand(-14,dy=-.02);[b.arms(s,(.35,.92,-.1),(-.25,.75,-.6),(-.2,.6,-.7)) for s in(1,-1)];b.t('Head',-10);b.leg(1,(.06,.093,.10));b.leg(-1,(.06,.093,-.14));c=stand(30);c.h=V(0,-.10,.16);[c.arms(s,(.22,.05,.97),(-.12,-.35,.93),(-.1,-.6,.8)) for s in(1,-1)];c.leg(1,(.06,.093,.34));c.leg(-1,(.06,.093,-.20),18);d=stand(52);d.h=V(0,-.20,.18);[d.arms(s,(.20,-.72,.66),(-.08,-.88,.46),(-.05,-.6,.8)) for s in(1,-1)];d.t('Head',-16);d.leg(1,(.06,.093,.34));d.leg(-1,(.06,.093,-.20),24)
    return keys([(0,S()),(.55,b),(.78,b.t('Chest',-4)),(.94,c),(1.04,d),(1.42,d.t('Chest',-3)),(1.95,S())])
def charge():
    Q,H=clip('casual.glb','run');n=len(Q)
    for nm,x in(('Spine',14),('Spine 1',10),('Chest',8),('Neck',-10),('Head',-12)):Q[:,IX[nm]]=qm(eu(x)[None],Q[:,IX[nm]])
    for s in 'LR':
        k=1 if s=='L' else -1;p=Pose().arms(k,(.62,.02,.75),(.0,.42,.9));
        for a in('Upper_Arm','Lower_Arm','hand'):Q[:,IX[f'{a}_{s}']]=sl(Q[:,IX[f'{a}_{s}']],p.q[f'{a}_{s}'][None],.72)
    return Q,H
CJ=json.load(open(A+'crowd58.json'));CB=np.fromfile(A+'crowd58.bin','<i2').reshape(-1,87)
CM={'Hips':'pelvis','Spine':'spine','Spine 1':('spine','chest'),'Chest':'chest','Neck':'neck','Head':'head','Jaw':'head'}
for s_ in 'LR':CM.update({f'Shoulder_{s_}':'clav'+s_,f'Upper_Arm_{s_}':'arm'+s_,f'Lower_Arm_{s_}':'fore'+s_,f'hand_{s_}':'hand'+s_,f'Upper_Leg_{s_}':'thigh'+s_,f'Lower_Leg_{s_}':'shin'+s_,f'Foot_{s_}':'foot'+s_,f'Toes_{s_}':'toe'+s_})
def crowd(name,t0=0,t1=None,step=1):# the crowd's clips keep whole-body turns from an arms-down rest
    c=next(c for c in CJ['clips'] if c[0]==name);r=CB[c[1]:c[1]+c[2]][int(t0*30):None if t1 is None else int(t1*30)+1][::step].astype(float);n=len(r);q=r[:,:84].reshape(n,21,4)/32767;q/=np.linalg.norm(q,axis=-1,keepdims=True);J=np.array(CJ['joints']);b={x:i for i,x in enumerate(CJ['bones'])};H=r[:,84:]/8000;H=(H-V(0,J[0][1],0))*(P0[0][1]/J[0][1])
    W=np.zeros((n,NJ,4));kid={'Upper_Arm':'Lower_Arm','Lower_Arm':'hand','Upper_Leg':'Lower_Leg','Lower_Leg':'Foot'};bk={'arm':'fore','fore':'hand','thigh':'shin','shin':'foot'}
    for i,nm in enumerate(JN):
        m=CM[nm]
        if isinstance(m,tuple):W[:,i]=sl(q[:,b[m[0]]],q[:,b[m[1]]],.5);continue
        a=V(0,0,0,1);p=nm[:-2]
        if p in kid:s_=nm[-1];a=a2b(P0[IX[f'{kid[p]}_{s_}']]-P0[i],J[b[bk[m[:-1]]+s_]]-J[b[m]])
        elif p=='hand':s_=nm[-1];a=a2b(P0[i]-P0[IX[f'Lower_Arm_{s_}']],J[b['hand'+s_]]-J[b['fore'+s_]])
        W[:,i]=qm(q[:,b[m]],a[None])
    Q=W.copy()
    for i in range(1,NJ):Q[:,i]=qm(qc(W[:,PA[i]]),W[:,i])
    return Q,H
def build():
    C={};c,f,h='casual.glb','fight_rig.glb','chase_rig.glb'
    C['idle']=clip(c,'idle',0,6);C['walk']=clip(c,'walk');C['run']=clip(c,'run');C['sprint']=clip(h,'sprint');C['face']=clip(f,'react_face',0,1.5);C['gut']=clip(f,'react_gut',0,1.5);C['hit']=clip(f,'react_hit',0,1.3);C['down']=clip(h,'knock_down');C['fall']=clip(h,'falling_down');C['up']=clip(h,'stand_up1');C['fit']=clip(h,'tased_c',0,3.2)
    for n,k in(('limp','limp'),('drunk','walk_drunk'),('drunk2','walk_drunk2'),('drunk3','walk_drunk3'),('old','walk_old'),('heavy','run_heavy'),('sway','idle_drunk'),('die','death'),('shot','shot_back_fall'),('down1','knock_down1'),('blown','blown_back'),('up2','stand_up2'),('up3','stand_up3')):C[n]=crowd(k)
    C['swipeL']=swipe(1);C['swipeR']=swipe(-1);C['grab']=grab();C['roar']=roar();C['bang']=bang();C['crawl']=crawl();C['scuttle']=scuttle();C['pounce']=pounce();C['slam']=slam();C['swing']=swipe(-1,1.5);C['charge']=charge();return C
if __name__=='__main__':
    C=build();LOOP={'limp','drunk','drunk2','drunk3','old','heavy','sway','idle','walk','run','sprint','bang','crawl','scuttle','charge'};off=0;meta={};B=[]
    for n,(Q,H) in C.items():
        Q=Q.copy()
        for i in range(1,len(Q)):d=(Q[i]*Q[i-1]).sum(-1);Q[i][d<0]*=-1
        a=np.concatenate([np.round(Q.reshape(len(Q),-1)*32767),np.round(H*8000)],1).astype(np.int16);B.append(a);meta[n]=dict(o=off,n=len(Q),loop=int(n in LOOP));off+=a.size;print('%-9s %3d frames %.2fs  hips y %.2f..%.2f  z %.2f..%.2f'%(n,len(Q),(len(Q)-1)/30,H[:,1].min(),H[:,1].max(),H[:,2].min(),H[:,2].max()))
    np.concatenate([b.ravel() for b in B]).tofile('out/zedclips.bin');json.dump(dict(joints=JN,parent=PA,rest=np.round(P0,5).tolist(),clips=meta),open('out/zedclips.json','w'));print(off*2,'bytes')
    np.savez('out/clips.npz',**{k+'_q':v[0] for k,v in C.items()},**{k+'_h':v[1] for k,v in C.items()})
