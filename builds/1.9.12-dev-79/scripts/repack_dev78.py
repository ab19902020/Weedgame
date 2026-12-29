#!/usr/bin/env python3
"""
repack_dev78.py BASE_APK WWW_DIR OUT_UNSIGNED_APK VERSION_NAME VERSION_CODE

Repacks Run-the-County-1.9.05-dev-72.apk into Run-the-County-1.9.11-dev-78.apk:
- Preserves EVERY SINGLE ONE of dev-72's 11,445 non-META-INF entries.
- Replaces the 11 modified files:
    AndroidManifest.xml (versionName + versionCode + app label)
    assets/www/app.js
    assets/www/hud.css
    assets/www/worker.js
    assets/www/maker/maker.js
    assets/www/maker/maker.css
    assets/www/maker/src/gamehead.js
    assets/www/maker/src/photo/texture.js
    assets/www/maker/src/materials/skin.js
    assets/www/sfx/works58.ogg
    assets/www/sfx/works58.json
- Adds the 2 Fish Audio 1,565-name voiced pack entries:
    assets/www/audio/names77.opus (ZIP_STORED, 4-byte aligned)
    assets/www/audio/names77.json (ZIP_DEFLATED)
"""
import os
import struct
import sys
import zipfile


def patch_manifest(data: bytes, vname: str, vcode: int) -> bytes:
    b = bytearray(data)
    pos = 8
    strings = []
    done = set()
    assert struct.unpack_from('<H', b, 0)[0] == 3, "Invalid AXML header"
    while pos < len(b):
        ctype, hsize, csize = struct.unpack_from('<HHI', b, pos)
        if ctype == 1:
            count, styles, flags, sstart, _ = struct.unpack_from('<IIIII', b, pos + 8)
            utf8 = bool(flags & 0x100)
            for o in struct.unpack_from('<%dI' % count, b, pos + hsize):
                p = pos + sstart + o
                if utf8:
                    p += 2 if b[p] & 0x80 else 1
                    m = b[p]
                    q = p + (2 if m & 0x80 else 1)
                    if m & 0x80:
                        m = (m & 0x7F) << 8 | b[p + 1]
                    strings.append((b[q:q + m].decode(), q, m, 'utf-8'))
                else:
                    n = struct.unpack_from('<H', b, p)[0]
                    strings.append((b[p + 2:p + 2 + n * 2].decode('utf-16le'), p + 2, n * 2, 'utf-16le'))
        elif ctype == 0x102 and strings[struct.unpack_from('<I', b, pos + 20)[0]][0] == 'manifest':
            astart, asize, acount = struct.unpack_from('<HHH', b, pos + 24)
            for k in range(acount):
                a = pos + 16 + astart + k * asize
                an = strings[struct.unpack_from('<I', b, a + 4)[0]][0]
                d = struct.unpack_from('<I', b, a + 16)[0]
                if an == 'versionCode':
                    print(f"  manifest versionCode: {d} -> {vcode}")
                    struct.pack_into('<I', b, a + 16, vcode)
                    done.add(an)
                elif an == 'versionName':
                    s, q, m, enc = strings[d]
                    new = vname.encode(enc)
                    assert len(new) == m, f"versionName byte length mismatch: {s!r} ({m}) vs {vname!r} ({len(new)})"
                    print(f"  manifest versionName: {s} -> {vname}")
                    b[q:q + m] = new
                    done.add(an)
                    for t, tq, tm, te in strings:
                        if t != s and s in t:
                            r = t.replace(s, vname).encode(te)
                            assert len(r) == tm, f"label byte length mismatch: {t!r}"
                            print(f"  manifest label: {t} -> {t.replace(s, vname)}")
                            b[tq:tq + tm] = r
        pos += csize
    assert done == {'versionCode', 'versionName'}, f"Incomplete manifest patch: {done}"
    return bytes(b)


def main():
    base_apk, www_dir, out_apk, vname, vcode_str = sys.argv[1:6]
    vcode = int(vcode_str)

    rel_replace = [
        'app.js',
        'hud.css',
        'worker.js',
        'maker/maker.js',
        'maker/maker.css',
        'maker/src/gamehead.js',
        'maker/src/photo/texture.js',
        'maker/src/materials/skin.js',
        'sfx/works58.ogg',
        'sfx/works58.json',
    ]
    replacements = {
        f'assets/www/{rel}': open(os.path.join(www_dir, rel), 'rb').read()
        for rel in rel_replace
    }
    additions = [
        ('assets/www/audio/names77.opus', open(os.path.join(www_dir, 'audio/names77.opus'), 'rb').read(), True),
        ('assets/www/audio/names77.json', open(os.path.join(www_dir, 'audio/names77.json'), 'rb').read(), False),
    ]

    if os.path.exists(out_apk):
        os.remove(out_apk)

    with zipfile.ZipFile(base_apk, 'r') as src:
        entries = [i for i in src.infolist() if not i.is_dir() and not i.filename.startswith('META-INF/')]
        print(f"Base APK non-META-INF entries: {len(entries)}")

        changed = []
        with open(out_apk, 'wb') as fh, zipfile.ZipFile(fh, 'w', allowZip64=False) as dst:
            for info in entries:
                old = src.read(info)
                if info.filename == 'AndroidManifest.xml':
                    data = patch_manifest(old, vname, vcode)
                elif info.filename in replacements:
                    data = replacements[info.filename]
                else:
                    data = old

                if data != old:
                    changed.append(info.filename)

                stored = (info.compress_type == 0) or (info.filename == 'resources.arsc')
                zi = zipfile.ZipInfo(info.filename, date_time=info.date_time)
                zi.compress_type = zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED
                zi.external_attr = info.external_attr or (0o644 << 16)
                if stored:
                    al = 16384 if info.filename.endswith('.so') else 4
                    k = -(fh.tell() + 30 + len(info.filename.encode('utf-8')) + 6) % al
                    zi.extra = struct.pack('<HHH', 0xD935, 2 + k, al) + b'\0' * k
                dst.writestr(zi, data, compresslevel=9)

            for fname, data, stored in additions:
                zi = zipfile.ZipInfo(fname, date_time=(2026, 12, 29, 17, 30, 0))
                zi.compress_type = zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED
                zi.external_attr = 0o644 << 16
                if stored:
                    al = 4
                    k = -(fh.tell() + 30 + len(fname.encode('utf-8')) + 6) % al
                    zi.extra = struct.pack('<HHH', 0xD935, 2 + k, al) + b'\0' * k
                dst.writestr(zi, data, compresslevel=9)

    with zipfile.ZipFile(out_apk, 'r') as chk:
        assert chk.testzip() is None, "CRC error in repacked APK!"
        out_entries = chk.infolist()
        assert len(out_entries) == len(entries) + len(additions), (
            f"Entry count mismatch: {len(out_entries)} vs {len(entries) + len(additions)}"
        )

    misaligned = 0
    with open(out_apk, 'rb') as h:
        with zipfile.ZipFile(h, 'r') as chk:
            for info in chk.infolist():
                if info.compress_type != 0:
                    continue
                h.seek(info.header_offset)
                n, e = struct.unpack('<HH', h.read(30)[26:30])
                al = 16384 if info.filename.endswith('.so') else 4
                if (info.header_offset + 30 + n + e) % al != 0:
                    misaligned += 1

    expected_changed = {'AndroidManifest.xml', *replacements.keys()}
    assert misaligned == 0, f"{misaligned} misaligned stored entries!"
    assert set(changed) == expected_changed, f"Unexpected changed set: {changed} vs {expected_changed}"
    print(
        f"Repack complete: {out_apk} ({os.path.getsize(out_apk):,} bytes), "
        f"entries={len(out_entries)} (base {len(entries)} + {len(additions)} new), "
        f"changed={len(changed)}, misaligned={misaligned}"
    )


if __name__ == '__main__':
    main()
