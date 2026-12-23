import sys,os;sys.argv=['x','../game57/assets/www'];sys.path.insert(0,'.')
exec(open('sect.py').read().split("if __name__")[0])
import shapely
from collections import Counter
cl=H['classes'];foot={i for i,c in enumerate(cl) if c in('footway','path','pedestrian','steps','cycleway','bridleway','corridor')}
A=[];Wd=[]
for e in range(len(N['pstart'])):
    if N['cls'][e] in foot or N['flags'][e]&12: continue
    s,c=int(N['pstart'][e]),int(N['pcount'][e])
    if c>1: A.append(shapely.linestrings(P[s:s+c][:,[0,2]]));Wd.append(N['width'][e]/2)
t=shapely.STRtree(A);Wd=np.array(Wd)
for k in sys.argv[1:] and ['-21_-39','-19_-40','-7_-41','12_-37','-48_-20','-50_-22','-45_-42','-7_-63','-28_-8','-3_-3']:
    ix,iz=map(int,k.split('_'));h,a=read_tile(f'{W}/tiles/{k}.bin');lc=a['lc'].reshape(128,128);r,c=np.mgrid[0:128,0:128];X=ix*256+c.ravel()*2+1;Z=iz*256+r.ravel()*2+1
    pt=shapely.points(X,Z);i,j=t.query(pt,predicate='dwithin',distance=14);d=shapely.distance(pt[i],np.array(A,object)[j])-Wd[j];sd=np.full(len(pt),9.);np.minimum.at(sd,i,d);sd=sd.reshape(128,128);T=lc==1
    print(k,'tarmac',T.sum(),'of it off the network >1 m',(T&(sd>1)).sum(),'>2.5',(T&(sd>2.5)).sum(),'| on network, not tarmac',(~T&(sd<-1)).sum(),'classes next to',Counter(lc[(sd>0)&(sd<2)].tolist()).most_common(5))
