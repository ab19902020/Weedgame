# buildings whose outlines lie over one another, per island: python3 -I overlap.py WWW
import sys,os,glob,json
sys.path.insert(0,'/home/user/Weedgame/tools/pipeline')
import numpy as np, shapely
from multiprocessing import Pool
WWW=sys.argv[1]; T=256
R=[['london',-34,-49,24,-24],['london',-22,-50,-13,-50],['bristol',-61,-31,-40,-10],['liverpool',-52,-59,-35,-32],['manchester',-24,-71,8,-51],['manchester',-12,-50,8,-50]]
isl=lambda x,z:next((r[0] for r in R if r[1]<=x<=r[3] and r[2]<=z<=r[4]),'county')
def read(f):
    from lidar_buildings import read_tile
    k=os.path.basename(f)[:-4]; ix,iz=map(int,k.split('_')); r=read_tile(f); A=r[-1] if isinstance(r,tuple) else r
    A=next(q for q in (r if isinstance(r,tuple) else (r,)) if isinstance(q,dict) and 'bM' in q)
    if not len(A['bM']): return []
    M=np.asarray(A['bM']).reshape(-1,16); P,RR,C=np.asarray(A['bP']).astype(int),np.asarray(A['bR']).astype(int),np.asarray(A['bC']).reshape(-1,2)/10.; o=[]; a=b=0
    for i in range(len(M)):
        n=RR[a]; ring=C[b:b+n]+[ix*T,iz*T]; b+=int(np.sum(RR[a:a+P[i]])); a+=P[i]
        if n>2: o.append((k,i,isl(ix,iz),ring,float(M[i][2]),float(M[i][0]),int(M[i][10])))
    return o
if __name__=='__main__':
    with Pool(4) as p: B=[b for q in p.imap_unordered(read,glob.glob(WWW+'/world/tiles/*.bin'),chunksize=40) for b in q]
    G=shapely.make_valid(shapely.polygons([shapely.linearrings(b[3]) for b in B])); A=shapely.area(G); t=shapely.STRtree(G)
    i,j=t.query(G,predicate='intersects'); m=i<j; i,j=i[m],j[m]; I=shapely.area(shapely.intersection(G[i],G[j])); s=np.minimum(A[i],A[j])
    h=(I/s>.12)&(I>4); i,j,I,s=i[h],j[h],I[h],s[h]; S={}
    out=[]
    for a,b,q,w in zip(i,j,I,s):
        k=B[a][2]; S.setdefault(k,[0,0,0]); f=q/w; S[k][0 if f>.85 else 1 if f>.4 else 2]+=1
        out.append([k,B[a][0],B[a][1],B[b][0],B[b][1],round(float(f),2),round(float(w)),B[a][4],B[b][4],B[a][6],B[b][6],*[round(float(v)) for v in G[a].centroid.coords[0]]])
    n={}
    for b in B: n[b[2]]=n.get(b[2],0)+1
    print('buildings',n); print('overlaps [>85%, 40-85%, 12-40% of the smaller]',S); json.dump(out,open('out/overlap.json','w'))
