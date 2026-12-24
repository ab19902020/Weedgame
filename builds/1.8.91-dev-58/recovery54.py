"""recovery54.py BASE.apk SIGNED.apk OUTDIR : write layout54.json + signed54.dat, from which restore.py rebuilds SIGNED out of BASE."""
import sys, json, zlib, hashlib, struct, zipfile, os
b, s, out = sys.argv[1:4]; B = open(b, 'rb').read(); S = open(s, 'rb').read()
def spans(D, p):
    r = {}
    for i in zipfile.ZipFile(p).infolist():
        n, e = struct.unpack('<HH', D[i.header_offset + 26:i.header_offset + 30]); a = i.header_offset + 30 + n + e; r[i.filename] = (a, i.compress_size)
    return r
sb, ss = spans(B, b), spans(S, s); rec = []; lit = bytearray(); p = 0
def literal(a, c):
    if c <= a: return
    lit.extend(S[a:c])
    if rec and len(rec[-1]) == 1: rec[-1][0] += c - a
    else: rec.append([c - a])
for name, (a, n) in sorted(ss.items(), key=lambda q: q[1][0]):
    if name in sb and n > 64 and sb[name][1] == n and B[sb[name][0]:sb[name][0] + n] == S[a:a + n]: literal(p, a); rec.append([n, sb[name][0]]); p = a + n
literal(p, len(S))
json.dump({'apk': os.path.basename(s), 'sha256': [hashlib.sha256(B).hexdigest(), hashlib.sha256(S).hexdigest()], 'records': rec}, open(out + '/layout54.json', 'w'), separators=(',', ':'))
open(out + '/signed54.dat', 'wb').write(zlib.compress(bytes(lit), 9)); print('literal', len(lit), 'packed', os.path.getsize(out + '/signed54.dat'), 'records', len(rec), 'sha256', hashlib.sha256(S).hexdigest())
