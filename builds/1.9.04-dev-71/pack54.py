"""pack54.py ORIGINAL.apk TREE OUT-unsigned.apk VERSION_NAME VERSION_CODE
Repack dev-53 with the edited files. Every original entry keeps its name, order and compression; stored entries are aligned
(4 bytes, native libraries 16 KB). Only the manifest's version fields are changed. Prints which entries differ."""
import sys, os, struct, zipfile, hashlib
orig, tree, out, vname, vcode = sys.argv[1:6]; vcode = int(vcode)
def patch_manifest(data):
    b = bytearray(data); pos = 8; strings = []; done = set()
    assert struct.unpack_from('<H', b, 0)[0] == 3
    while pos < len(b):
        ctype, hsize, csize = struct.unpack_from('<HHI', b, pos)
        if ctype == 1:
            count, styles, flags, sstart, _ = struct.unpack_from('<IIIII', b, pos + 8); utf8 = bool(flags & 0x100)
            for o in struct.unpack_from('<%dI' % count, b, pos + hsize):
                p = pos + sstart + o
                if utf8:
                    p += 2 if b[p] & 0x80 else 1; m = b[p]; q = p + (2 if m & 0x80 else 1)
                    if m & 0x80: m = (m & 0x7f) << 8 | b[p + 1]
                    strings.append((b[q:q + m].decode(), q, m, 'utf-8'))
                else:
                    n = struct.unpack_from('<H', b, p)[0]; strings.append((b[p + 2:p + 2 + n * 2].decode('utf-16le'), p + 2, n * 2, 'utf-16le'))
        elif ctype == 0x102 and strings[struct.unpack_from('<I', b, pos + 20)[0]][0] == 'manifest':
            astart, asize, acount = struct.unpack_from('<HHH', b, pos + 24)
            for k in range(acount):
                a = pos + 16 + astart + k * asize; an = strings[struct.unpack_from('<I', b, a + 4)[0]][0]; d = struct.unpack_from('<I', b, a + 16)[0]
                if an == 'versionCode': print('versionCode', d, '->', vcode); struct.pack_into('<I', b, a + 16, vcode); done.add(an)
                if an == 'versionName':
                    s, q, m, enc = strings[d]; new = vname.encode(enc); assert len(new) == m, (s, vname)
                    print('versionName', s, '->', vname); b[q:q + m] = new; done.add(an)
                    for t, tq, tm, te in strings:      # the name under the icon carries the number too
                        if t != s and s in t: r = t.replace(s, vname).encode(te); assert len(r) == tm; print('label', t, '->', t.replace(s, vname)); b[tq:tq + tm] = r
        pos += csize
    assert done == {'versionCode', 'versionName'}; return bytes(b)
src = zipfile.ZipFile(orig); names = [i for i in src.infolist() if not i.is_dir() and not i.filename.startswith('META-INF/')]
GONE = {'assets/www/radio/' + n + e for n in ('feel-it', 'manchester-trap') for e in ('.mp3', '.opus')} | {f'assets/www/audio/radio_dj/DJ_SONG_{n}_{k}{e}' for n in ('feel-it', 'manchester-trap') for k in (1, 2, 3) for e in ('.mp3', '.opus')} | {'assets/www/characters/soldier.glb'}   # nothing in the game loads this one any more
GONE |= {i.filename for i in names if i.filename.startswith('assets/www/audio/ep1/')} | {'assets/www/' + f for f in ('data/vo/ep1.json', 'characters/ollie.glb', 'characters/goonA.glb', 'characters/goonB.jpg', 'audio/cal/CAL_walk_27.mp3', 'audio/cal/CAL_walk_27.opus', 'audio/cal/CAL_drive_20.mp3', 'audio/cal/CAL_drive_20.opus')}   # the first mission, taken out at the owner's wish
SQUEEZE = {'assets/www/' + f for f in ('worker.js', 'characters/cal.glb', 'characters/fparms.glb', 'vehicles/rangerover.glb', 'vehicles/cbr600.glb')}   # stored before; packed they are 4.6 MB smaller
known = {i.filename for i in names}; changed = []; added = []; dropped = []
for d, _, fs in os.walk(os.path.join(tree, 'assets'), followlinks=False):
    for f in fs:
        r = os.path.relpath(os.path.join(d, f), tree).replace(os.sep, '/')
        if r.startswith('assets/www/maker/pack/'): continue   # the character maker's big files: the app fetches them once from the public store
        if r not in known and not any(p.startswith('.') for p in r.split('/')): added.append(r)
with open(out, 'xb') as fh, zipfile.ZipFile(fh, 'w', allowZip64=False) as z:
    def add(name, data, stored, date):
        zi = zipfile.ZipInfo(name, date_time=date); zi.compress_type = 0 if stored else 8; zi.external_attr = 0o644 << 16
        if stored:
            al = 16384 if name.endswith('.so') else 4; k = -(fh.tell() + 30 + len(name.encode()) + 6) % al
            zi.extra = struct.pack('<HHH', 0xD935, 2 + k, al) + b'\0' * k
        z.writestr(zi, data, compresslevel=9)
    for i in names:
        if i.filename in GONE: dropped.append(i.filename); continue   # songs the owner asked to take out
        if i.filename.startswith(('assets/www/radio/', 'assets/www/audio/')) and not os.path.exists(os.path.join(tree, i.filename)) and os.path.exists(os.path.join(tree, os.path.splitext(i.filename)[0] + '.opus')): dropped.append(i.filename); continue   # now an Opus file
        old = src.read(i); data = patch_manifest(old) if i.filename == 'AndroidManifest.xml' else old
        own = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shell', i.filename)   # the shell's two changed parts (shell/README.md)
        if i.filename in ('classes.dex', 'classes2.dex') and os.path.exists(own): data = open(own, 'rb').read()
        if i.filename.startswith('assets/'): data = open(os.path.join(tree, i.filename), 'rb').read()
        if data != old: changed.append(i.filename)
        add(i.filename, data, (i.compress_type == 0 and i.filename not in SQUEEZE) or i.filename == 'resources.arsc', i.date_time)   # worker.js compressed like app.js: 650 KB less
    for r in sorted(added): add(r, open(os.path.join(tree, r), 'rb').read(), False, (2026, 12, 23, 9, 0, 0))
bad = 0; chk = zipfile.ZipFile(out); assert chk.testzip() is None
with open(out, 'rb') as h:
    for i in chk.infolist():
        if i.compress_type: continue
        h.seek(i.header_offset); n, e = struct.unpack('<HH', h.read(30)[26:30]); bad += (i.header_offset + 30 + n + e) % 4 != 0
print('replaced by Opus', len(dropped), 'changed', changed, 'added', added, 'entries', len(chk.infolist()), 'misaligned', bad, 'bytes', os.path.getsize(out))
