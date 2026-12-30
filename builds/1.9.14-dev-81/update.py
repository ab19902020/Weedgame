"""Apply local edits against the exact dev-80 source and insert the four gameplay modules."""
from pathlib import Path
import sys,json,hashlib
here=Path(__file__).resolve().parent
def upgrade(s):
    raw=s.encode()
    if hashlib.sha1(b'blob %d\0'%len(raw)+raw).hexdigest()!='dea04bc1da7f088ec7132ef06306f47febc1c01a':
        raise ValueError('Expected unmodified dev-80 app.js')
    start=0
    pieces=[]
    for pos,old,new in json.loads((here/'patch.json').read_text()):
        if pos<start or not s.startswith(old,pos):raise ValueError(pos)
        pieces.extend([s[start:pos],new])
        start=pos+len(old)
    s=''.join(pieces)+s[start:]
    modules=''.join((here/name).read_text() for name in ['survival.js','bay.js','grounds.js','boots.js'])
    marker='const Roads80='
    assert s.count(marker)==1
    return s.replace(marker,modules+marker)
if __name__=='__main__':
    src,dst=map(Path,sys.argv[1:])
    dst.write_text(upgrade(src.read_text()))
