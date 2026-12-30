"""Verify every listed tile and report the specific file on failure."""
from pathlib import Path
import json,zlib
root=Path(__file__).resolve().parents[2]/'game/www/world'
keys=json.loads((root/'manifest.json').read_text())['tiles']
assert len(set(keys))==len(keys)>0
for k in keys:
    path=root/'tiles'/(k+'.bin')
    try:
        assert zlib.decompress(path.read_bytes())[:4]==b'GCT1'
    except Exception as exc:
        raise RuntimeError(str(path)) from exc
print('PASS',len(keys),'tiles')
