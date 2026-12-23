import pyarrow.parquet as pq,pyarrow.fs as fs,json,collections,shapely,numpy as np
from concurrent.futures import ThreadPoolExecutor
F=fs.S3FileSystem(anonymous=True,region='us-west-2');R=json.load(open('ovt_groups2.json'))
B={'lon':(-0.186,51.474,0.016,51.538),'bri':(-2.645,51.430,-2.555,51.478)}
f0=pq.ParquetFile(F.open_input_file(R[0][0]));print(f0.schema_arrow.names)
cols=[c for c in('id','names','sources','height','num_floors','min_height','roof_shape','roof_height','facade_material','facade_color','class','bbox','geometry') if c in f0.schema_arrow.names]
def rd(q):
    t=pq.ParquetFile(F.open_input_file(q[0])).read_row_group(q[1],columns=cols);bb=t['bbox'].combine_chunks();x=np.asarray(bb.field('xmin'));y=np.asarray(bb.field('ymin'));out=[]
    for c,(w,s,e,n) in B.items():
        m=np.flatnonzero((x>w)&(x<e)&(y>s)&(y<n))
        if len(m): out+=[(c,r) for r in t.take(m).to_pylist()]
    return out
with ThreadPoolExecutor(6) as ex: A=[r for o in ex.map(rd,R) for r in o]
import pickle;pickle.dump(A,open('ovtb.pkl','wb'))
for c in B:
    L=[r for k,r in A if k==c];h=[r['height'] for r in L if r['height']];print(c,len(L),'with height',len(h),'floors',sum(1 for r in L if r['num_floors']),np.percentile(h,[5,25,50,75,95,99.5]).round(1) if h else '')
    print(collections.Counter((s['dataset'],s.get('property') or '') for r in L for s in r['sources']).most_common(8))
