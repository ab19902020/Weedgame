#!/usr/bin/env python3
"""
End-to-end Headless Chrome verification for dev-74 Custom Character Upgrades:
1. First-launch auto pop-up (.charPop74) on clean title screen + Play as Cal dismissal.
2. Fresh Start click triggers .charPop74 pop-up when no custom hero is active.
3. Live IndexedDB custom hero with baked norm + rough maps:
   - Hero92.load() decodes color, alpha, norm, rough textures
   - skinmat92() TSL shader compiles & renders live frames on real hero mesh with 0 errors
   - Title quick-switcher (.faceStrip74) and Phone Wardrobe (.wardStrip74 + real name header)
   - Zero-reload switchHero92() between norm+rough hero -> legacy hero -> Cal
"""
import functools
import http.server
import threading
import time
from playwright.sync_api import sync_playwright

WWW_DIR = "/home/antigravity/work/dev72_work/extracted/assets/www"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class ThreadedServer(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    httpd = ThreadedServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=WWW_DIR))
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"
    print(f"Serving {WWW_DIR} at {base}")

    page_errors = []
    console_errors = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path="/usr/bin/google-chrome",
                headless=True,
                args=[
                    "--no-sandbox",
                    "--disable-dev-shm-usage",
                    "--use-gl=angle",
                    "--use-angle=swiftshader-webgl",
                    "--enable-unsafe-swiftshader",
                    "--ignore-gpu-blocklist",
                ],
            )
            ctx = browser.new_context(viewport={"width": 640, "height": 360})
            ctx.add_init_script("""
                const _raf74 = window.requestAnimationFrame.bind(window);
                const _q74 = [];
                window.__freezeRaf74 = false;
                window.requestAnimationFrame = cb => window.__freezeRaf74 ? (_q74.push(cb), 0) : _raf74(cb);
                window.__unfreezeRaf74 = () => { window.__freezeRaf74 = false; while (_q74.length) _raf74(_q74.shift()); };
            """)
            page = ctx.new_page()
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)

            # ------------------------------------------------------------------
            # TEST 1: Clean first-launch start-screen pop-up & Fresh Start hook
            # ------------------------------------------------------------------
            page.goto(f"{base}/index.html?renderer=webgl", wait_until="domcontentloaded", timeout=30000)
            pop_ok = False
            for _ in range(40):
                st1 = page.evaluate("""() => {
                    const el = document.querySelector('.charPop74');
                    return el && !el.hidden ? { title: el.querySelector('h2')?.textContent || '', w: el.getBoundingClientRect().width } : null;
                }""")
                if st1 and st1["w"] > 100:
                    pop_ok = True
                    break
                time.sleep(0.5)
            assert pop_ok, "Auto first-launch pop-up did not appear"
            page.evaluate("() => { const b = document.getElementById('boot'); if (b) b.style.display = 'none'; }")
            page.screenshot(path="/home/antigravity/work/dev72_work/shot_popup74.png", timeout=15000)
            print("[TEST 1a] Auto first-launch pop-up visible:", st1)
            assert "Create your character" in st1["title"]

            # Dismiss with "Play as Cal"
            page.evaluate("() => document.querySelector('.charPop74 [data-cp=\"skip\"]').click()")
            time.sleep(0.2)
            assert page.evaluate("() => document.querySelector('.charPop74').hidden") is True
            assert page.evaluate("() => localStorage.getItem('county.charPrompt74')") == "1"
            print("[TEST 1b] Play as Cal dismissed pop-up cleanly & saved charPrompt74=1")

            # Trigger Fresh Start pop-up (clear session skipPop74)
            page.evaluate("() => { sessionStorage.removeItem('skipPop74'); document.querySelector('[data-t=\"m:fresh\"]').click(); }")
            time.sleep(0.3)
            skip_txt = page.evaluate("() => !document.querySelector('.charPop74').hidden ? document.querySelector('.charPop74 [data-cp=\"skip\"]')?.textContent : null")
            print("[TEST 1c] Fresh Start triggered pop-up:", repr(skip_txt))
            assert skip_txt and "Skip" in skip_txt

            # ------------------------------------------------------------------
            # TEST 2: Live Hero92 shader (norm + rough + IN58 + wet + SSS + eye)
            #         + Title & Wardrobe quick-switcher + zero-reload switching
            # ------------------------------------------------------------------
            page.goto(f"{base}/index.html?qa=1&renderer=webgl", wait_until="domcontentloaded", timeout=30000)
            for _ in range(40):
                ready = page.evaluate("() => !!(globalThis.GC && globalThis.GC.people?.c58?.ready && globalThis.GC.faces92)")
                if ready:
                    break
                time.sleep(0.5)
            assert ready, "GC / Crowd58 / faces92 did not become ready"

            # Create two valid HD92 characters (Alex with norm+rough, Sam legacy without norm+rough)
            res = page.evaluate("""async () => {
                const mkBlob = async (w, h, fill) => {
                    const c = new OffscreenCanvas(w, h), x = c.getContext('2d');
                    x.fillStyle = fill; x.fillRect(0, 0, w, h);
                    return await c.convertToBlob({ type: 'image/webp', quality: 0.9 });
                };
                // Build a valid minimal HD92 binary with skin + eye + hair tris
                const enc = new TextEncoder();
                const n = 6;
                const pos = new Int16Array([
                    -800, 0, 1200,   800, 0, 1200,   0, 1200, 1200, // skin tri (u < 0.5)
                    -600, 1400, 800, 600, 1400, 800, 0, 2200, 800   // hair tri (u >= 0.5)
                ]);
                const nor = new Int8Array([0,0,127, 0,0,127, 0,0,127, 0,127,0, 0,127,0, 0,127,0]);
                const bone = new Uint8Array([255,0, 255,0, 255,0, 255,0, 255,0, 255,0]);
                const uv = new Uint16Array([
                    8000, 32000, 24000, 32000, 16000, 16000,
                    40000, 10000, 56000, 10000, 48000, 20000
                ]);
                const shut = new Int16Array(n * 3);
                const open = new Int16Array(n * 3);
                const idx = new Uint16Array([0, 1, 2, 3, 4, 5]);
                const parts = []; let sz = 0;
                const add = a => {
                    const at = sz, u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
                    parts.push(u); sz += u.length;
                    if (sz % 4) { const p = new Uint8Array(4 - sz % 4); parts.push(p); sz += p.length; }
                    return at;
                };
                const lod0 = { n, solid: 1, face: 1, tris: 2, p: add(pos), q: add(nor), b: add(bone), t: add(uv), shut: add(shut), open: add(open), i: add(idx) };
                const hdr = enc.encode(JSON.stringify({ v: 1, lods: [lod0, lod0], tone: [0.42, 0.25, 0.18], hair: [0.06, 0.04, 0.03], bald: false, at: { eye: 1.662, eyeZ: 0.05 } }));
                const hl = (hdr.length + 3) & ~3;
                const buf = new Uint8Array(8 + hl + sz);
                buf.set(enc.encode('HD92'));
                new DataView(buf.buffer).setUint32(4, hl, true);
                buf.fill(32, 8, 8 + hl); buf.set(hdr, 8);
                let off = 8 + hl; for (const p of parts) { buf.set(p, off); off += p.length; }

                const color = await mkBlob(256, 128, '#c89070');
                const alpha = await mkBlob(128, 80, '#ffffff');
                const norm  = await mkBlob(128, 128, '#8080ff');
                const rough = await mkBlob(64, 64, '#888888');
                const thumb = await mkBlob(64, 64, '#d09878');

                const P = globalThis.GC;
                await P.faces92.put({ id: 'hero-alex', name: 'Alex', body: 'm', use: { hero: true, street: false }, bin: buf.buffer, color, alpha, norm, rough, thumb, made: Date.now() });
                await P.faces92.put({ id: 'hero-sam',  name: 'Sam',  body: 'f', use: { hero: false, street: false }, bin: buf.buffer.slice(0), color, alpha, thumb, made: Date.now() - 1000 });
                await P.faces92.reload();
                return {
                    heroOk: !!P.faces92.FC.hero?.ok,
                    hasNorm: !!P.faces92.FC.hero?.tex?.n,
                    hasRough: !!P.faces92.FC.hero?.tex?.r,
                    hasNormalNode: !!P.faces92.FC.hero?.skin?.normalNode,
                    shortName: P.brothers.me.short,
                    titleChips: document.querySelectorAll('.faceStrip74 .fsChip74').length,
                    activeChip: document.querySelector('.faceStrip74 .fsChip74.on span')?.textContent,
                };
            }""")
            print("[TEST 2a] Hero92 loaded with norm+rough:", res)
            assert res["heroOk"] and res["hasNorm"] and res["hasRough"] and res["hasNormalNode"]
            assert res["shortName"] == "Alex"
            assert res["titleChips"] == 3 and res["activeChip"] == "Alex"
            page.evaluate("() => { const b = document.getElementById('boot'); if (b) b.style.display = 'none'; }")
            page.screenshot(path="/home/antigravity/work/dev72_work/shot_title74.png")

            # Close menu and render live frames so Hero92.fit() + upgraded skinmat92 TSL shader compile & draw on GPU!
            page.evaluate("() => { globalThis.GC.hud.menu.close(); }")
            for _ in range(45):
                fr = page.evaluate("() => ({ frame: globalThis.GC.frame, fitted: globalThis.GC.faces92.FC.hero?.on?.size || 0 })")
                if fr["frame"] >= 2 and fr["fitted"] >= 1:
                    break
                time.sleep(0.5)
            print("[TEST 2b] Live GPU render with upgraded Hero92 shader:", fr, flush=True)
            assert fr["frame"] >= 2 and fr["fitted"] >= 1, f"Hero92 did not fit & render: {fr}"

            # Freeze RAF briefly so SwiftShader yields compositor for Phone Wardrobe screenshot
            page.evaluate("() => { window.__freezeRaf74 = true; }")
            time.sleep(0.4)

            # Open Phone Wardrobe and verify real name + quick switcher + live zero-reload switch!
            ward = page.evaluate("""async () => {
                const P = globalThis.GC;
                P.phone.toggle(true);
                P.phone.go('wardrobe40');
                const head = document.querySelector('.phApp-head span')?.textContent;
                const chips = [...document.querySelectorAll('.wardStrip74 .wsChip74')].map(b => ({
                    name: b.querySelector('span')?.textContent,
                    on: b.classList.contains('on'),
                    arg: b.dataset.arg
                }));
                return { head, chips };
            }""")
            page.screenshot(path="/home/antigravity/work/dev72_work/shot_wardrobe74.png", animations="disabled", timeout=15000)
            print("[TEST 2c] Phone Wardrobe UI:", ward, flush=True)
            assert ward["head"] == "Alex · Mix & Match", f"Bad header: {ward['head']}"
            assert len(ward["chips"]) == 3 and any(c["name"] == "Alex" and c["on"] for c in ward["chips"])

            # Live zero-reload switch to Sam (legacy save without norm/rough)
            page.evaluate("() => document.querySelector('.wardStrip74 .wsChip74[data-arg=\"hero-sam\"]').click()")
            for _ in range(25):
                st = page.evaluate("() => ({ short: globalThis.GC.brothers.me.short, ok: !!globalThis.GC.faces92.FC.hero?.ok, hasN: !!globalThis.GC.faces92.FC.hero?.tex?.n })")
                if st["short"] == "Sam" and st["ok"]:
                    break
                time.sleep(0.25)
            print("[TEST 2d] Live zero-reload switch to legacy Sam:", st, flush=True)
            assert st["short"] == "Sam" and st["ok"] and not st["hasN"]

            # Resume RAF for 1 rendered frame with legacy Sam to confirm fallback shader compiles cleanly too
            f0 = page.evaluate("() => { window.__unfreezeRaf74(); return globalThis.GC.frame; }")
            for _ in range(35):
                if page.evaluate("() => globalThis.GC.frame") >= f0 + 1:
                    break
                time.sleep(0.35)
            page.evaluate("() => { window.__freezeRaf74 = true; }")

            # Live zero-reload switch back to Cal
            page.evaluate("() => document.querySelector('.wardStrip74 .wsChip74[data-arg=\"\"]').click()")
            for _ in range(25):
                st2 = page.evaluate("() => ({ short: globalThis.GC.brothers.me.short, hero: globalThis.GC.faces92.FC.hero })")
                if st2["short"] == "Cal" and st2["hero"] is None:
                    break
                time.sleep(0.25)
            print("[TEST 2e] Live zero-reload switch back to Cal:", st2, flush=True)
            assert st2["short"] == "Cal" and st2["hero"] is None

            # TEST 3: Verify maker/src/gamehead.js ES module & maker.css load cleanly in browser
            mk = page.evaluate(f"""async () => {{
                const mod = await import("{base}/maker/src/gamehead.js");
                const css = await (await fetch("{base}/maker/maker.css")).text();
                return {{ hasMakeHead: typeof mod.makeHead === "function", hasAT: !!mod.AT?.skin, hasLightBarCss: css.includes("#lightBar") }};
            }}""")
            print("[TEST 3] Maker ES module & CSS verified in Chrome:", mk, flush=True)
            assert mk["hasMakeHead"] and mk["hasAT"] and mk["hasLightBarCss"]

            print(f"page_errors={len(page_errors)}, console_errors={len(console_errors)}")
            for e in page_errors:
                print("  PAGEERR:", e)
            for e in console_errors:
                print("  CONSOLE_ERR:", e)
            assert len(page_errors) == 0, f"Page errors: {page_errors}"
            assert len(console_errors) == 0, f"Console errors: {console_errors}"
            print("\nDEV-74 LIVE CHROME CUSTOM CHARACTER + SHADER + POP-UP SMOKE TEST 100% PASSED!")
            browser.close()
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
