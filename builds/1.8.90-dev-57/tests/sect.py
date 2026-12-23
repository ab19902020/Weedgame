"""sect.py WWW edge… : road height, ground under it and 6/12/20 m to each side"""
import sys,os,json,zlib,struct,numpy as np
sys.path.insert(0,'/home/user/Weedgame/tools/pipeline')
from lidar_buildings import read_tile
W=sys.argv[1]+'/world';DT={'f4':np.float32,'i2':np.int16,'u2':np.uint16,'u1':np.uint8,'i4':np.int32,'u4':np.uint32,'i1':np.int8}
b=zlib.decompress(open(W+'/network.bin','rb').read());n=struct.unpack('<I',b[4:8])[0];H=json.loads(b[8:8+n]);N={k:np.frombuffer(b,DT[t],c,8+n+o) for k,(t,o,c) in H['arrays'].items()};P=N['pts'].reshape(-1,3);C={}
def g(x,z):
    k=(int(x//256),int(z//256))
    if k not in C:
        f=f'{W}/tiles/{k[0]}_{k[1]}.bin'
        if not os.path.exists(f): return float('nan')
        h,A=read_tile(f);C[k]=A['h'].reshape(65,65)/100+h['hmin']
    G=C[k];u,v=(x-k[0]*256)/4,(z-k[1]*256)/4;c,r=min(int(u),63),min(int(v),63);u-=c;v-=r
    return (G[r,c]*(1-u)+G[r,c+1]*u)*(1-v)+(G[r+1,c]*(1-u)+G[r+1,c+1]*u)*v
if __name__=='__main__':
    for e in map(int,sys.argv[2:]):
        s,c=int(N['pstart'][e]),int(N['pcount'][e]);print(e,H['classes'][N['cls'][e]],H['names'][N['name'][e]],'fl',N['flags'][e],'layer',N['layer'][e],'len',round(float(N['len'][e])),'w',N['width'][e])
        for i in range(0,c,max(1,c//8)):
            p=P[s+i];q=P[s+min(i+1,c-1)]-P[s+max(i-1,0)];l=np.hypot(q[0],q[2]) or 1;nx,nz=-q[2]/l,q[0]/l
            print('   ',int(p[0]),int(p[2]),'road',round(float(p[1]),1),'under',round(g(p[0],p[2]),1),'left',*[round(g(p[0]+nx*d,p[2]+nz*d),1) for d in(6,12,20)],'right',*[round(g(p[0]-nx*d,p[2]-nz*d),1) for d in(6,12,20)])
