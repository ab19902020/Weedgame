# for every dot of a car's texture: where on the car it sits (metres, +x front, +y up, +z right) and which way it faces
import json,numpy as np,sys,time
V='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/vehicles/'
def load(name,setn='services'):
    j=json.load(open(V+setn+'.json'));b=open(V+setn+'.bin','rb').read();L=j['layout'];n=j['vertices']
    pos=np.frombuffer(b,np.float32,n*3,0).reshape(-1,3).astype(np.float64)
    nr=np.frombuffer(b,np.int8,n*4,L['normal']['offset']).reshape(-1,4)[:,:3]/127.
    uv=np.frombuffer(b,np.uint16,n*2,L['uv']['offset']).reshape(-1,2)/65535.
    part=np.frombuffer(b,np.uint8,n,L['part']['offset'])
    ib=np.frombuffer(b,np.uint16,j['indices'],L['index']['offset']).astype(int)
    c=next(c for c in j['cars'] if c['name']==name);return j,c,pos,nr,uv,part,ib
def bake(name,size=2048,setn='services',far=False):
    j,c,pos,nr,uv,part,ib=load(name,setn);P=np.zeros((size,size,3),np.float32);N=np.zeros((size,size,3),np.float32);K=np.zeros((size,size),np.uint8)
    p=c['far'] if far else c;I=ib[p['iStart']:p['iStart']+p['iCount']]+(p['vStart'] if ib[p['iStart']:p['iStart']+p['iCount']].max()<p['vCount'] else 0);T=I.reshape(-1,3)
    U=uv[T]*size-.5
    for t,q in zip(T,U):
        x0,y0=np.floor(q.min(0)-1).astype(int);x1,y1=np.ceil(q.max(0)+1).astype(int);x0=max(x0,0);y0=max(y0,0);x1=min(x1,size-1);y1=min(y1,size-1)
        if x1<x0 or y1<y0: continue
        a,b,d=q;D=(b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1])
        if abs(D)<1e-9: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1))
        w1=((X-a[0])*(d[1]-a[1])-(d[0]-a[0])*(Y-a[1]))/D;w2=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/D;w0=1-w1-w2
        e=.02;m=(w0>=-e)&(w1>=-e)&(w2>=-e)
        if not m.any(): continue
        ys=Y[m];xs=X[m];W=np.stack([w0[m],w1[m],w2[m]],1);P[ys,xs]=W@pos[t];N[ys,xs]=W@nr[t];K[ys,xs]=1+part[t[0]]
    return c,P,N,K
if __name__=='__main__':
    from PIL import Image
    t=time.time();nm=sys.argv[1];c,P,N,K=bake(nm);print(nm,time.time()-t,np.bincount(K.ravel()),P[K>0].min(0),P[K>0].max(0))
    np.savez_compressed(nm+'.npz',P=P,N=N,K=K)
