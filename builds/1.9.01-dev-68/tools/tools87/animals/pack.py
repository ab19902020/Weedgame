# all animals -> one small file: header (JSON) + quantised near and far meshes
import sys,json,struct,time,zlib;from multiprocessing import Pool
import numpy as np
def oct_(v):
    v=v/np.abs(v).sum(1,keepdims=True).clip(1e-9);x,y,z=v.T;sx,sy=np.where(x>=0,1,-1),np.where(y>=0,1,-1);n=z<0;a=np.where(n,(1-abs(y))*sx,x);b=np.where(n,(1-abs(x))*sy,y);return np.clip(np.round(np.c_[a,b]*127),-127,127).astype(np.int8)
def order(o):
    # triangles sorted along the body, vertices in order of first use: smaller and faster
    P,F=o['P'],o['F'];c=P[F].mean(1);lo=P.min(0);g=((c-lo)/(np.ptp(P,0).max()+1e-9)*63).astype(int);k=np.zeros(len(F),int)
    for b in range(6):
        for a in range(3):k|=((g[:,a]>>b)&1)<<(3*b+a)
    pt=o['part'][F[:,0]].astype(int);F=F[np.lexsort((k,pt))];u,ix=np.unique(F.ravel(),return_index=True);old=u[np.argsort(ix)];inv=np.full(len(P),-1);inv[old]=np.arange(len(old));r={k:v[old] for k,v in o.items() if k!='F'};r['F']=inv[F];return r
def one(a):
    kind,name=a
    from core import build
    if kind=='b':
        from birds import make_bird;m=make_bird(name)
    elif kind=='m':
        from misc import MISC;m=MISC[name]()
    else:
        from quads import QUADS;m=QUADS[name]()
    L=[order(o) for o in build(m)];n=L[0];q=float(np.abs(n['P']).max()*1.02);body=(n['W'].sum(1)<.35)&(n['part']<7) if name not in('nest','hedgehog') else np.ones(len(n['P']),bool);B=n['P'][body];zm=np.abs(B[:,2]-np.median(B[:,2]))<np.ptp(B[:,2])*.18;b_=B[zm] if zm.any() else B
    five=(n['part']==5)&(n['W'][:,2]>.5)&(n['eye']<.5);h=n['P'][five] if five.any() else np.zeros((1,3));nose=h[np.argmax(h[:,2])]
    J={str(k):[float(x)/q for p in v for x in (p if hasattr(p,'__len__') else [p])] for k,v in m.J.items()}
    for o in L: # short hair around the eyes, so the fur never covers them
        e=o['eye']>.5
        if e.any() and kind!='b':
            for sx in(1,-1):
                k=e&(np.sign(o['P'][:,0])==sx)
                if k.any():c=o['P'][k].mean(0);R=np.linalg.norm(o['P'][k]-c,axis=1).max();d=np.linalg.norm(o['P']-c,axis=1)/R;o['hair']=o['hair']*np.clip((d-1.25)/1.6,0,1)
    # body measures from the trunk itself
    H=dict(k=kind,q=q,J=J,by=float((b_[:,1].min()+b_[:,1].max())/2/q),r=float(np.ptp(b_[:,1])/2/q),w=float(np.abs(b_[:,0]).max()/q),nose=[float(nose[2]/q),float(nose[1]/q)],len=float(np.ptp(n['P'][n['part']!=7][:,2]) if 1 else 0),hair=float(getattr(m,'hair',0)),head=[float(x)/q for x in m.head[:3]]+[float(m.head[3])/q]);D=[]
    if kind=='b':
        from birds import BIRDS;H['pitch']=BIRDS[name][1]['pitch']
    for o in L:
        nv=len(o['P']);s=lambda x,lo=0:np.clip(np.round(x*255),lo,255).astype(np.uint8);p=np.round(o['P']/q*32767).astype(np.int16)
        # every column is stored as the step from the vertex before it, high and low bytes apart: packs to about half
        ey=np.where(o['eye']>.5,.5+.5*o['pup'],0);bird=kind=='b';cols=[p[:,i] for i in range(3)];p12=np.round(o['P']/q*4095).astype(int);b=[]
        for i in range(3):d=np.diff(p12[:,i],prepend=0);z=((d<<1)^(d>>31))&0xffff;b+=[(z&255).astype(np.uint8).tobytes(),(z>>8).astype(np.uint8).tobytes()]
        W4=s(o['W'])>>3;C4=s(o['C'])>>2;by=[x[:,i].astype(np.int16)//2 for x in(oct_(o['N']),oct_(np.nan_to_num(o['flow'])+1e-6)) for i in(0,1)]+[o['part'].astype(np.int16)]+[W4[:,i] for i in range(4)]+[C4[:,i] for i in range(4)]+[s(o['ao'])>>2,s(ey)>>2,s(o['hair'])>>3]
        if bird:by[2]=by[2]*0;by[3]=by[3]*0
        b+=[(np.diff(x.astype(int),prepend=0)&255).astype(np.uint8).tobytes() for x in by]
        f=o['F'].ravel().astype(np.int64);assert nv<65536
        # rotate every triangle so its newest vertex comes last; store the distance below the highest vertex so far
        F=o['F'];r_=np.argmax(F,1);F=np.stack([F[np.arange(len(F)),(r_+k)%3] for k in(1,2,0)],1);f=F.ravel();hw=np.maximum.accumulate(np.r_[-1,f])[:-1]+1;z=hw-f;assert z.min()>=0
        z=z.reshape(-1,3);D.append((nv,len(f),b''.join(b),b''.join((z[:,i]&255).astype(np.uint8).tobytes()+(z[:,i]>>8).astype(np.uint8).tobytes() for i in range(3))))
    return name,H,D
if __name__=='__main__':
    from quads import QUADS;from birds import BIRDS;from misc import MISC
    jobs=[('q',k) for k in QUADS]+[('b',k) for k in BIRDS]+[('m',k) for k in MISC]
    if len(sys.argv)>2:jobs=[j for j in jobs if j[1] in sys.argv[2:]]
    t=time.time();blob=b'';head={}
    with Pool(4) as p:
        for name,H,D in p.imap(one,jobs):
            H['m']=[]
            for nv,ni,a,b in D:
                H['m'].append([len(blob),nv,ni]);blob+=a+b
                if len(blob)%2:blob+=b'\0'
            head[name]=H
    def rnd(x):return round(x,5) if isinstance(x,float) else [rnd(y) for y in x] if isinstance(x,list) else {k:rnd(v) for k,v in x.items()} if isinstance(x,dict) else x
    j=json.dumps(rnd(head),separators=(',',':')).encode();j+=b' '*((-len(j)-8)%4);out=b'AN87'+struct.pack('<I',len(j))+j+blob;open(sys.argv[1],'wb').write(out);print(len(head),'animals',len(out),'bytes, packed',len(zlib.compress(out,9)),round(time.time()-t),'s',sum(h['m'][0][1] for h in head.values()),'vertices')
