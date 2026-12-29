#!/usr/bin/env python3
"""
dev-74 Character Maker Visual & UX Upgrades.
Applies cleanly from orig/maker/ -> extracted/assets/www/maker/.
Every replacement asserts count == 1.
"""
import sys
from pathlib import Path


def rep(src: str, old: str, new: str, label: str) -> str:
    n = src.count(old)
    if n != 1:
        raise RuntimeError(f"[{label}] expected 1 occurrence, found {n}\nOLD={old[:200]!r}")
    return src.replace(old, new, 1)


def patch_gamehead(s: str) -> str:
    # 1. Higher-fidelity hero LOD0 mesh & hair density (keeps street LOD1 far=1500 light!)
    s = rep(
        s,
        'async function make(engine, { onProgress = () => {}, size = 1024, near = [8200, 1100, 900], hairK = .24, far = 1500 } = {}) {',
        'async function make(engine, { onProgress = () => {}, size = 1024, near = [10500, 1400, 900], hairK = .34, far = 1500 } = {}) {',
        'GH1: upgrade hero LOD0 mesh and hair card budget',
    )

    # 2. Extract per-pixel skin roughness from pSkin.orm (Green channel) into a compact 512x512 WebP,
    #    raise color WebP quality 0.86->0.93 & hair alpha WebP quality 0.80->0.96, and return pSkin.normal + rough!
    s = rep(
        s,
        "    const color = await solidA.convertToBlob({ type: 'image/webp', quality: .86 }), ah = Math.round(size * AT.hair[3]), ah2 = new OffscreenCanvas(size, ah); ah2.getContext('2d').drawImage(ac, 0, 0); const alpha = await ah2.convertToBlob({ type: 'image/webp', quality: .8 }); await rest(1);",
        "    const color = await solidA.convertToBlob({ type: 'image/webp', quality: .93 }), ah = Math.round(size * AT.hair[3]), ah2 = new OffscreenCanvas(size, ah); ah2.getContext('2d').drawImage(ac, 0, 0); const alpha = await ah2.convertToBlob({ type: 'image/webp', quality: .96 });\n"
        "    let rough = null; if (gloss) { const rs = 512, rc = new OffscreenCanvas(rs, rs), rx = rc.getContext('2d'), ri = rx.createImageData(rs, rs), step = size / rs; for (let y = 0; y < rs; y++) for (let x = 0; x < rs; x++) { const v = gloss[((y * step | 0) * size + (x * step | 0)) * 4 + 1], o = (y * rs + x) * 4; ri.data[o] = ri.data[o + 1] = ri.data[o + 2] = v; ri.data[o + 3] = 255; } rx.putImageData(ri, 0, 0); rough = await rc.convertToBlob({ type: 'image/webp', quality: .90 }); } await rest(1);",
        'GH2: higher-quality color/alpha WebP + extract per-pixel skin roughness map',
    )

    s = rep(
        s,
        '    return { v: 1, lods, color, alpha, tone, hair: hairC, bald: !hair.some(h => h.name === \'scalp\' || h.name === \'sides\'), at: { eye: eyeY, eyeZ: (H.eyes[0][2] + H.eyes[1][2]) / 2, head: jh, neck: jn, top, chin, wide, front, back, low } };',
        '    return { v: 1, lods, color, alpha, norm: pSkin.normal || null, rough, tone, hair: hairC, bald: !hair.some(h => h.name === \'scalp\' || h.name === \'sides\'), at: { eye: eyeY, eyeZ: (H.eyes[0][2] + H.eyes[1][2]) / 2, head: jh, neck: jn, top, chin, wide, front, back, low } };',
        'GH3: return baked normal and roughness maps alongside color and alpha',
    )
    return s


def patch_maker_js(s: str) -> str:
    # 1. Support returning straight into Fresh Start or gameplay when saved/left
    s = rep(
        s,
        "const leave = () => { let to = '../index.html'; try { const u = new URL(from.url || to, location.href); if (u.origin === location.origin && !/\\/maker\\//.test(u.pathname)) to = u.href; if (from.playing) sessionStorage.setItem('go63', '1'); sessionStorage.removeItem('maker92'); } catch { } location.replace(to); };",
        "const leave = (goNow = false) => { let to = '../index.html'; try { const u = new URL(from.url || to, location.href); if (u.origin === location.origin && !/\\/maker\\//.test(u.pathname)) to = u.href; if (from.playing || goNow || from.fresh) sessionStorage.setItem('go63', '1'); if (from.fresh) sessionStorage.setItem('fresh74', '1'); sessionStorage.removeItem('maker92'); } catch { } location.replace(to); };",
        'MK1: seamless return to gameplay or Fresh Start',
    )

    # 2. Smooth per-tab camera auto-framing + lighting preview state
    s = rep(
        s,
        "let E, H, dirty = 0, cam = { yaw: -14, pitch: 2, dist: 1, y: 0, vy: 0 }, scale = 1, slow = 0, stopped = false; const canvas = $('view'), wake = (ms = 900) => { dirty = Math.max(dirty, performance.now() + ms); };",
        "let E, H, dirty = 0, cam = { yaw: -14, pitch: 2, dist: 1, y: 0, vy: 0 }, camGoal = null, lightIdx = 0, scale = 1, slow = 0, stopped = false; const canvas = $('view'), wake = (ms = 900) => { dirty = Math.max(dirty, performance.now() + ms); };\n"
        "const LIGHTS74 = [{ name: 'Studio', yaw: 25, exp: 1.14 }, { name: 'Side', yaw: 88, exp: 1.16 }, { name: 'Bright', yaw: -18, exp: 1.24 }, { name: 'Dramatic', yaw: 140, exp: 1.04 }];\n"
        "const TAB_CAM74 = { Who: { dist: 1.04, y: .015, pitch: 2 }, Hair: { dist: 1.04, y: .02, pitch: 2 }, Face: { dist: .86, y: -.01, pitch: 1 }, Skin: { dist: .84, y: -.01, pitch: 1 }, Eyes: { dist: .70, y: .025, pitch: 0 }, Glasses: { dist: .74, y: .02, pitch: 0 }, Beard: { dist: .78, y: -.055, pitch: 3 } };\n"
        "function setLight74(i) { lightIdx = i; const L = LIGHTS74[i] || LIGHTS74[0]; if (E) { E.params.exposure = L.exp; if (E.env) E.env.yaw = L.yaw * Math.PI / 180; E.reset = true; } const bar = $('lightBar'); if (bar) [...bar.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); wake(1600); }",
        'MK2: add per-tab camera auto-framing and studio lighting preview presets',
    )

    # 3. Lerp camGoal inside loop() and cancel camGoal on manual pointer/wheel interaction
    s = rep(
        s,
        "  if (Math.abs(cam.vy) > .05) { cam.yaw += cam.vy; cam.vy *= .92; wake(300); }",
        "  if (camGoal) { let left = 0; for (const k of ['dist', 'y', 'pitch']) { const d = camGoal[k] - cam[k]; if (Math.abs(d) > .002) { cam[k] += d * .16; left = 1; } else cam[k] = camGoal[k]; } if (left) wake(300); else camGoal = null; }\n"
        "  if (Math.abs(cam.vy) > .05) { cam.yaw += cam.vy; cam.vy *= .92; wake(300); }",
        'MK3: smooth camera goal interpolation in render loop',
    )
    s = rep(
        s,
        "canvas.addEventListener('pointerdown', e => { at.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); cam.vy = 0; });",
        "canvas.addEventListener('pointerdown', e => { at.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); cam.vy = 0; camGoal = null; });",
        'MK4: cancel auto-framing on manual pointer drag',
    )
    s = rep(
        s,
        "canvas.addEventListener('wheel', e => { e.preventDefault(); cam.dist = clamp(cam.dist * Math.exp(e.deltaY * .001), .45, 1.9); wake(); }, { passive: false });",
        "canvas.addEventListener('wheel', e => { e.preventDefault(); camGoal = null; cam.dist = clamp(cam.dist * Math.exp(e.deltaY * .001), .45, 1.9); wake(); }, { passive: false });",
        'MK5: cancel auto-framing on manual wheel zoom',
    )

    # 4. Trigger smooth camera auto-framing when switching tabs (when not keeping scroll)
    s = rep(
        s,
        "function show(t, keep) { tab = t;",
        "function show(t, keep) { const prevTab = tab; tab = t; if (!keep && prevTab !== t && TAB_CAM74[t]) { camGoal = { ...TAB_CAM74[t] }; wake(1200); }",
        'MK6: auto-frame camera smoothly when switching maker tabs',
    )

    # 5. Higher-resolution 256x256 portrait thumbnail & consistent studio lighting during portrait capture
    s = rep(
        s,
        "const portrait = () => { const keep = { ...cam }; Object.assign(cam, { yaw: -12, pitch: 2, dist: .92 }); size(); aim(); for (let i = 0; i < 10; i++) E.render(i ? 1e-3 : 1 / 60); const w = canvas.width, q = canvas.height, s = Math.min(w, q), c = document.createElement('canvas'); c.width = c.height = 192; c.getContext('2d').drawImage(canvas, (w - s) / 2, (q - s) / 2, s, s, 0, 0, 192, 192); Object.assign(cam, keep); wake(); return new Promise(r => c.toBlob(r, 'image/jpeg', .84)); };",
        "const portrait = () => { const keep = { ...cam }, kExp = E.params.exposure, kYaw = E.env?.yaw; E.params.exposure = 1.14; if (E.env) E.env.yaw = 25 * Math.PI / 180; Object.assign(cam, { yaw: -12, pitch: 2, dist: .88, y: 0 }); size(); aim(); for (let i = 0; i < 12; i++) E.render(i ? 1e-3 : 1 / 60); const w = canvas.width, q = canvas.height, s = Math.min(w, q), c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(canvas, (w - s) / 2, (q - s) / 2, s, s, 0, 0, 256, 256); E.params.exposure = kExp; if (E.env && kYaw != null) E.env.yaw = kYaw; Object.assign(cam, keep); wake(); return new Promise(r => c.toBlob(r, 'image/jpeg', .90)); };",
        'MK7: upgrade portrait thumbnail to 256x256 JPEG 0.90 under consistent studio light',
    )

    # 6. Store norm & rough blobs in IndexedDB record + pass goNow=true on Play button after save
    s = rep(
        s,
        "    const p = { id: mine?.id || 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, body: o.body, use: { hero: false, street: false }, bin: pack(head), color: head.color, alpha: head.alpha, thumb: pic, made: mine?.made || Date.now(), edit: { person: c.id, local: !!c.local, look: state() } };",
        "    const p = { id: mine?.id || 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, body: o.body, use: { hero: false, street: false }, bin: pack(head), color: head.color, alpha: head.alpha, norm: head.norm || null, rough: head.rough || null, thumb: pic, made: mine?.made || Date.now(), edit: { person: c.id, local: !!c.local, look: state() } };",
        'MK8: persist baked facial normal and roughness maps on saved character record',
    )
    s = rep(
        s,
        "h('button.go', { onclick: leave }, 'Play')",
        "h('button.go', { onclick: () => leave(true) }, 'Play')",
        'MK9: Play button after saving returns straight into gameplay',
    )
    s = rep(
        s,
        "h('button.ghost', { onclick: leave }, 'Play now')",
        "h('button.ghost', { onclick: () => leave(true) }, 'Play now')",
        'MK9b: Play now button on character card returns straight into gameplay',
    )

    # 7. Auto-load active custom hero when reopening maker + mount #lightBar studio lighting switcher
    s = rep(
        s,
        "  $('lbtns').replaceChildren(h('button.ghost', { onclick: leave }, 'Back to the game')); await people.read(); const mine = people.list.find(p => p.id === from.edit), first = mine?.edit && !mine.edit.local ? mine.edit.person : Q.get('person') || 'marco';",
        "  $('lbtns').replaceChildren(h('button.ghost', { onclick: () => leave(false) }, 'Back to the game')); await people.read(); const activeHero = people.list.find(p => p.use?.hero && p.edit?.person); const mine = people.list.find(p => p.id === from.edit) || (!Q.get('person') && activeHero) || null, first = mine?.edit && !mine.edit.local ? mine.edit.person : Q.get('person') || 'marco';",
        'MK10: default to editing active custom hero instead of resetting to Marco',
    )
    s = rep(
        s,
        "  E.params.exposure = 1.12; if (E.env) E.env.yaw = 25 * Math.PI / 180; E.set({ clothes: { top: 'tee', topColor: '#23262d' } });",
        "  E.params.exposure = 1.14; if (E.env) E.env.yaw = 25 * Math.PI / 180; E.set({ clothes: { top: 'tee', topColor: '#23262d' } });\n"
        "  const lbar = h('div', { id: 'lightBar', role: 'group', 'aria-label': 'Lighting preview' }, ...LIGHTS74.map((L, i) => h('button', { 'aria-pressed': String(i === 0), onclick: () => setLight74(i) }, L.name))); $('stage').append(lbar);",
        'MK11: mount studio lighting preview pill on 3D stage',
    )
    return s


def patch_maker_css(s: str) -> str:
    extra = (
        "\n/* dev-74 visual & lighting preview polish */\n"
        "#stage:after{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 42%,transparent 52%,rgba(8,9,14,.55) 100%)}\n"
        "#lightBar{position:absolute;right:12px;bottom:calc(12px + var(--sb));z-index:2;display:flex;gap:4px;padding:4px;border-radius:6px;background:#101117d9;border:1px solid var(--line);backdrop-filter:blur(6px)}\n"
        "#lightBar button{min-height:32px;padding:0 10px;border-radius:4px;font:700 11.5px/1 GCSans,sans-serif;text-transform:uppercase;letter-spacing:.03em;color:var(--mist)}\n"
        "#lightBar button[aria-pressed=true]{background:var(--acid);color:#12140a}\n"
        ".mine article{border:1px solid var(--line)}.mine i{box-shadow:0 2px 8px #0007}\n"
        "@media (orientation:portrait){#lightBar{top:calc(10px + var(--st));bottom:auto;right:10px}#lightBar button{min-height:28px;padding:0 8px;font-size:10.5px}}\n"
    )
    if '#lightBar' in s:
        raise RuntimeError('maker.css already patched!')
    return s + extra


def main():
    orig_dir = Path(sys.argv[1]) if len(sys.argv) > 2 else Path('/home/antigravity/work/dev72_work/orig/maker')
    out_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else Path('/home/antigravity/work/dev72_work/extracted/assets/www/maker')

    gh_in = (orig_dir / 'src/gamehead.js').read_text()
    gh_out = patch_gamehead(gh_in)
    (out_dir / 'src/gamehead.js').write_text(gh_out)

    mk_in = (orig_dir / 'maker.js').read_text()
    mk_out = patch_maker_js(mk_in)
    (out_dir / 'maker.js').write_text(mk_out)

    css_in = (orig_dir / 'maker.css').read_text()
    css_out = patch_maker_css(css_in)
    (out_dir / 'maker.css').write_text(css_out)

    print(
        f"Maker dev-74 patches applied cleanly: "
        f"gamehead.js {len(gh_in)}->{len(gh_out)}, "
        f"maker.js {len(mk_in)}->{len(mk_out)}, "
        f"maker.css {len(css_in)}->{len(css_out)}"
    )


if __name__ == '__main__':
    main()
