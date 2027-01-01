import sys,struct,zlib,pathlib
tiles=sorted(pathlib.Path(sys.argv[1]).glob('*.z'))
counts=[0,0,0,0]
with open(sys.argv[2],'wb') as f:
 f.write(struct.pack('<I',len(tiles)))
 f.seek(4+16*len(tiles))
 table=[]
 for tile in tiles:
  data=tile.read_bytes()
  raw=zlib.decompress(data)
  y,n,s=struct.unpack_from('<fII',raw)
  assert len(raw)==12+n*8+s*76 and n%3==0
  counts=[counts[0]+n,counts[1]+s,max(counts[2],n),max(counts[3],s)]
  table.append(struct.pack('<iiII',*map(int,tile.stem.split('_')),f.tell(),len(data)))
  f.write(data)
 f.seek(4)
 f.write(b''.join(table))
 print(len(tiles),counts)
