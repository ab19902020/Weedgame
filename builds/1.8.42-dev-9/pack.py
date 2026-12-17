import zipfile
import os

orig_apk = "Run-the-County-1.8.41-dev.apk"
unsigned_apk = "unsigned.apk"
WWW = "extracted/assets/www"

replacements = {
    "assets/www/app.js": f"{WWW}/app.js",
    "assets/www/hud.css": f"{WWW}/hud.css",
    "assets/www/worker.js": f"{WWW}/worker.js",
    "assets/www/world/interiors.json": f"{WWW}/world/interiors.json",
}

for pack in ["extras", "sportcars", "supercars", "carpack"]:
    for ext in ["bin", "json"]:
        replacements[f"assets/www/vehicles/{pack}.{ext}"] = f"{WWW}/vehicles/{pack}.{ext}"

for look in ["county", "dark", "mx", "regent", "ridge", "west", "woodley"]:
    replacements[f"assets/www/characters/looks/{look}.jpg"] = f"{WWW}/characters/looks/{look}.jpg"

new_files = {
    "assets/www/characters/looks/track.jpg": (f"{WWW}/characters/looks/track.jpg", zipfile.ZIP_STORED),
    "assets/www/characters/looks/cal_zones.png": (f"{WWW}/characters/looks/cal_zones.png", zipfile.ZIP_STORED),
}

def is_old_sig(name):
    if not name.startswith("META-INF/"):
        return False
    base = name[len("META-INF/"):]
    return base == "MANIFEST.MF" or base.endswith((".SF", ".RSA", ".DSA", ".EC"))

replaced = []
added = []
seen = set()

with zipfile.ZipFile(orig_apk, "r") as zin, zipfile.ZipFile(unsigned_apk, "w") as zout:
    ref_dt = zin.getinfo("assets/www/characters/looks/dark.jpg").date_time
    ref_attr = zin.getinfo("assets/www/characters/looks/dark.jpg").external_attr
    for item in zin.infolist():
        if is_old_sig(item.filename):
            continue
        seen.add(item.filename)
        new_info = zipfile.ZipInfo(filename=item.filename, date_time=item.date_time)
        new_info.compress_type = item.compress_type
        new_info.external_attr = item.external_attr
        if item.filename in replacements:
            with open(replacements[item.filename], "rb") as rf:
                data = rf.read()
            zout.writestr(new_info, data, compress_type=item.compress_type)
            replaced.append((item.filename, len(data)))
        else:
            data = zin.read(item.filename)
            if item.filename=="AndroidManifest.xml":
                import struct
                old=struct.pack("<I",10841)
                assert data.count(old)==1
                data=data.replace(old,struct.pack("<I",10849)).replace("1.8.41".encode("utf-16le"),"1.8.42".encode("utf-16le"))
            zout.writestr(new_info, data, compress_type=item.compress_type)

    # Append brand-new assets that did not exist in dev-1.apk
    for arcname, (disk_path, ctype) in new_files.items():
        assert arcname not in seen, f"{arcname} already existed in orig APK!"
        with open(disk_path, "rb") as rf:
            data = rf.read()
        new_info = zipfile.ZipInfo(filename=arcname, date_time=ref_dt)
        new_info.compress_type = ctype
        new_info.external_attr = ref_attr
        zout.writestr(new_info, data, compress_type=ctype)
        added.append((arcname, len(data)))

missing_rep = set(replacements.keys()) - {r[0] for r in replaced}
assert not missing_rep, f"Failed to replace expected entries: {missing_rep}"

print(f"Built {unsigned_apk} ({os.path.getsize(unsigned_apk):,} bytes)")
print(f"  Replaced {len(replaced)} files:")
for name, sz in replaced:
    print(f"    - {name}: {sz:,} bytes")
print(f"  Added {len(added)} new files:")
for name, sz in added:
    print(f"    + {name}: {sz:,} bytes")
