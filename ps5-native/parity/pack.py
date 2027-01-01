"""Pack every original world tile with bounds matching the native reader."""
import sys,struct,zlib,pathlib,json,math
folder,out,manifest=map(pathlib.Path,sys.argv[1:])
expected=json.loads(manifest.read_text())['tiles']
tiles=sorted(folder.glob('*.z'))
keys={t.stem for t in tiles}
if len(keys)!=6035 or keys!=set(expected):raise ValueError(f'check tile set, missing {sorted(set(expected)-keys)[:5]}, unexpected {sorted(keys-set(expected))[:5]}')
counts=[0,0,0,0]
tmp=out.with_suffix('.tmp')
with open(tmp,'wb') as f:
 f.write(struct.pack('<I',len(tiles)))
 f.seek(4+16*len(tiles))
 table=[]
 for tile in tiles:
  data=tile.read_bytes()
  raw=zlib.decompress(data)
  y,n,s=struct.unpack_from('<fII',raw)
  if not (math.isfinite(y) and len(raw)==12+n*8+s*76<=16000000 and n%3==0 and n<1900000 and s<2000 and len(data)<16000000): raise ValueError(tile)
  if f.tell()+len(data)>=2**31: raise OverflowError('native index offset exceeds signed 32 bits')
  counts=[counts[0]+n,counts[1]+s,max(counts[2],n),max(counts[3],s)]
  table.append(struct.pack('<iiII',*map(int,tile.stem.split('_')),f.tell(),len(data)))
  f.write(data)
 f.seek(4)
 f.write(b''.join(table))
tmp.replace(out)
print('Tiles, vertices, sign records, largest vertex count, largest sign count',len(tiles),*counts)
