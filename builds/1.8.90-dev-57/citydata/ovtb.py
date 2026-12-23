# Overture buildings with a height, in both city boxes: read only the row groups whose bounding boxes touch them
import pyarrow.parquet as pq,pyarrow.fs as fs,pyarrow as pa,json,time,sys
from concurrent.futures import ThreadPoolExecutor
t0=time.time();F=fs.S3FileSystem(anonymous=True,region='us-west-2',connect_timeout=20,request_timeout=60)
B={'lon':(-0.186,51.474,0.016,51.538),'bri':(-2.645,51.430,-2.555,51.478)}
base='overturemaps-us-west-2/release/2026-12-16.0/theme=buildings/type=building/'
fl=[i.path for i in F.get_file_info(fs.FileSelector(base)) if i.size>0];print(len(fl),'files',round(time.time()-t0,1),flush=True)
def scan(p):
    out=[]
    try:
        md=pq.ParquetFile(F.open_input_file(p)).metadata;names=[md.schema.column(i).path for i in range(md.num_columns)];ix={k:names.index('bbox.'+k) for k in('xmin','xmax','ymin','ymax')}
        for g in range(md.num_row_groups):
            r=md.row_group(g);s={k:r.column(i).statistics for k,i in ix.items()}
            if any(v is None for v in s.values()): out.append((p,g));continue
            for c,(w,so,e,n) in B.items():
                if s['xmin'].min<=e and s['xmax'].max>=w and s['ymin'].min<=n and s['ymax'].max>=so: out.append((p,g));break
    except Exception as x: return [('ERR',str(x)[:120])]
    return out
with ThreadPoolExecutor(24) as ex: R=[q for r in ex.map(scan,fl) for q in r]
print(len(R),'row groups',R[:3],round(time.time()-t0,1),flush=True);json.dump(R,open('ovt_groups2.json','w'))
