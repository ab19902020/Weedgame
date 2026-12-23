import sys,numpy as np,zlib,struct,json
DT = {'f4': np.float32, 'i2': np.int16, 'u2': np.uint16, 'u1': np.uint8, 'i4': np.int32, 'u4': np.uint32, 'i1': np.int8}
def load(f):
    b=zlib.decompress(open(f,'rb').read());n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=8+n
    return h,{k:np.frombuffer(b,DT[t],c,o+f) for k,(t,f,c) in h['arrays'].items()}
if __name__=='__main__':
    h,a=load(f'out/{sys.argv[1]}/network.bin');x,z,r=map(float,sys.argv[2:5]);P=a['pts'].reshape(-1,3);s=a['pstart'];c=a['pcount'];nm=h['names'];N=a['nodes'].reshape(-1,3)
    print(list(a))
    for n in np.flatnonzero(np.hypot(N[:,0]-x,N[:,2]-z)<r):
        print('node',n,N[n].round(1).tolist())
        for e in np.flatnonzero((a['ea']==n)|(a['eb']==n)):
            q=P[s[e]:s[e]+c[e]];print('   ',e,nm[a['name'][e]],h['classes'][a['cls'][e]],a['flags'][e],round(float(a['len'][e]),1),q[0].round(1).tolist(),q[-1].round(1).tolist())
