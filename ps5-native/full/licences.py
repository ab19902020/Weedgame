"""Collects the licence texts of everything compiled into the full port: licences.py <output file> <folder holding opus, minimp3, qjs and gl sources>"""
import json, subprocess, sys
from pathlib import Path
here, work = Path(__file__).resolve().parent, Path(sys.argv[2])
out = ["Run the County, full port: licences of the parts it is built from\n",
 "The PS5 graphics library (ps5-opengl) and the app template are GPL-3.0-or-later, (c) 2026 BlackBearReloaded. The source of this port is ps5-native/full in the public repository ab19902020/Weedgame.",
 "The style engine (stylo, selectors, cssparser and related crates) is MPL-2.0; its source is at crates.io under the versions below. The one patched crate, blitz-dom, is described in ps5-native/full/ui/vendor.sh.\n"]
texts = {}
def add(name, text): texts.setdefault(text.strip(), []).append(name)
for name, f in [('Opus', 'full/sound/opus/COPYING'), ('QuickJS', 'qjs/LICENSE'), ('ps5-opengl and the app template', 'gl/LICENSE'), ('ps5-opengl third parties', 'gl/THIRD_PARTY_NOTICES.md')]:
    add(name, (work / f).read_text())
add('minimp3', 'minimp3 is released under CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/')
add('wabt (wasm2c runtime)', 'Apache License 2.0, Copyright WebAssembly Community Group participants. https://www.apache.org/licenses/LICENSE-2.0')
for f in sorted((here / 'fonts').glob('LICENSE*')): add(f.stem.replace('LICENSE-', 'Font: '), f.read_text())
meta = json.loads(subprocess.run(['cargo', '+nightly-2027-01-01', 'metadata', '--offline', '--format-version', '1'], cwd=here / 'ui', capture_output=True, check=True).stdout)
bare = []
for p in sorted(meta['packages'], key=lambda p: p['name']):
    if p['name'] == 'county_ui': continue
    name = f"{p['name']} {p['version']} ({p['license']})"
    found = [f for f in sorted(Path(p['manifest_path']).parent.iterdir()) if f.is_file() and f.name.upper().startswith(('LICENSE', 'LICENCE', 'COPYING', 'NOTICE', 'UNLICENSE'))]
    for f in found: add(name, f.read_text(errors='replace'))
    if not found: bare.append(name)
out += ['Crates that carry only a licence name: ' + ', '.join(bare) + '\n']
for text, names in texts.items(): out += ['=' * 80, ', '.join(names), '-' * 80, text, '']
Path(sys.argv[1]).write_text('\n'.join(out))
print(len(texts), 'texts,', len(bare), 'by name only')
