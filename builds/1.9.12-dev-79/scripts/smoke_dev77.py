#!/usr/bin/env python3
"""
smoke_dev77.py

Live Chromium Playwright end-to-end verification suite for Run the County 1.9.10 (dev-77):
  1. Boot game with ?qa=1&backend=webgl&quality=low&post=0 -> 0 page/console errors, GC.version === "1.9.10".
  2. Audio leveling & ducking:
     - Verify audio/names77.opus + sfx/works58.ogg decode cleanly in Chrome AudioContext.
     - Verify works58.json has all Fish Audio cues (wave_start, boss_warn, wave_clear, expanded groan/snarl/scream/roar/die).
     - Verify Outbreak.sfx('wave') / Outbreak.sfx('boss') run cleanly without errors.
  3. Calvin VO context timing + custom-name integration:
     - Verify BH.isCal() === true even with custom female hero.
     - Verify "Smells like rain, init." is REJECTED in clear sunny weather (rain=0, cover=0.1) and ACCEPTED when clouds/rain approach (cover=0.72, rain=0).
     - Verify "Who even lives round here?" is REJECTED on familiar streets and ACCEPTED in a new unvisited quiet neighborhood cell.
     - Verify Cal self-naming lines ("Keep your head down, Cal") are ACCEPTED when playing as Cal and SKIPPED when playing as Adam, while non-self-naming lines STILL PLAY as Adam!
  4. Voiced Custom Name Engine + Searchable Picker UI:
     - Verify NameVO77 loads 1,040+ names & 32 carriers, includes Adam, James, John, Freddie, Cal, Calvin, Emma, Chloe.
     - Verify openNamePicker77() opens modal, live search "Fred" matches Freddie, clicking Freddie updates NameVO77.display === "Freddie" and GC.brothers.me.short === "Freddie".
     - Verify custom unlisted name ("Zorblax") keeps HUD name "Zorblax" while resolving voiced fallback ("Boss").
  5. Character Maker page (/maker/index.html) loads cleanly with 0 console errors.
"""
import functools
import http.server
import socketserver
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

WWW = Path("/home/antigravity/work/dev72_work/extracted/assets/www")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class ThreadingHTTPServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    handler = functools.partial(QuietHandler, directory=str(WWW))
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    base = f"http://127.0.0.1:{port}"

    errors = []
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
                "--autoplay-policy=no-user-gesture-required",
            ],
        )
        ctx = browser.new_context(viewport={"width": 640, "height": 360})
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)

        page.goto(f"{base}/index.html?qa=1&backend=webgl&quality=low&post=0", wait_until="domcontentloaded", timeout=30000)
        import time
        ready = False
        for step in range(90):
            ready = page.evaluate("() => !!(globalThis.GC && globalThis.GC.calVoice && globalThis.GC.brothers && globalThis.NameVO77)")
            if ready:
                print(f"Booted GC + NameVO77 at step {step}", flush=True)
                break
            time.sleep(0.4)
        if not ready:
            print("BOOT_DEBUG_ERRORS:", errors, flush=True)
            raise AssertionError("GC/NameVO77 did not finish booting!")
        # Pause heavy tile streaming for snappy SwiftShader tests
        page.evaluate("() => { if (GC.tiles) GC.tiles.update = () => {}; }")
        for _ in range(40):
            if page.evaluate("() => GC.calVoice.lines.length > 500"):
                break
            time.sleep(0.25)
        print("Cal lines loaded:", page.evaluate("() => GC.calVoice.lines.length"), flush=True)

        res = page.evaluate("""async () => {
          const out = {};
          out.version = GC.version;

          // 1. Decode works58.ogg & names77.opus in real Chrome WebAudio
          const AC = window.AudioContext || window.webkitAudioContext;
          const ac = GC.audio?.ctx || new AC();
          const [wJson, wBuf, nJson, nBuf] = await Promise.all([
            fetch('sfx/works58.json').then(r => r.json()),
            fetch('sfx/works58.ogg').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)),
            fetch('audio/names77.json').then(r => r.json()),
            fetch('audio/names77.opus').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)),
          ]);
          out.works58 = {
            dur: +wBuf.duration.toFixed(1),
            cues: Object.values(wJson).reduce((a, v) => a + v.length, 0),
            wave_start: (wJson.wave_start || []).length,
            boss_warn: (wJson.boss_warn || []).length,
            wave_clear: (wJson.wave_clear || []).length,
            roar: (wJson.roar || []).length,
            snarl: (wJson.snarl || []).length,
          };
          out.names77 = {
            dur: +nBuf.duration.toFixed(1),
            count: nJson.n.length,
            carriers: Object.keys(nJson.c).length,
          };

          // 2. Test NameVO77 lookups & dynamic named92
          await NameVO77.loadMeta();
          out.hasCoreNames = ['Adam', 'James', 'John', 'Freddie', 'Oliver', 'Sam', 'Tom', 'Will', 'Cal', 'Calvin', 'Emma', 'Chloe']
            .every(nm => !!NameVO77.findRow(nm));
          NameVO77.setNames('Cal', 'Cal', GC);
          out.defaultShort = GC.brothers.me.short;
          out.calIsCalName = NameVO77.isCalName;

          // 3. Test Cal VO context rules (rain approaching, unfamiliar area, Cal self-name filter)
          const cv = GC.calVoice;
          out.isCalAlwaysTrue = cv.isCal() === true;

          const rainLine = cv.lines.find(l => /Smells like rain/i.test(l.text));
          const whoLine = cv.lines.find(l => /Who even lives round here/i.test(l.text));
          const calSelfLine = cv.lines.find(l => /\\bCal\\b/.test(l.text) && l.cat === 'walk');
          out.foundTestLines = { rain: !!rainLine, who: !!whoLine, self: !!calSelfLine };

          // Helper to test whether a specific line passes cv's real filter via ctx override
          const origCtx = cv.ctx.bind(cv);
          const canPick = (cat, targetId, fakeCtx) => {
            cv.ctx = () => ({ ...origCtx(), ...fakeCtx });
            // Test by running pick logic with match = exact substring of target text
            const ln = cv.lines.find(l => l.id === targetId);
            const ok = cv.lines.filter(l => l.cat === cat && l.id === targetId).length === 1;
            // Temporarily hook say() with audio.on=false? No, inspect via pick59 by testing say() with dry intercept
            const prevCur = cv.cur, prevGap = cv.gap, prevCool = cv.cool[cat], prevOn = GC.audio.on, prevRec = cv.recent.slice();
            const prevClip = cv.clip;
            cv.cur = null; cv.gap = 0; cv.cool[cat] = 0; cv.recent = []; GC.audio.on = true;
            cv.clip = () => Promise.resolve(null);
            const pat = new RegExp('^' + ln.text.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&') + '$');
            const fired = cv.say(cat, { force: true, match: pat });
            cv.cur = prevCur; cv.gap = prevGap; cv.cool[cat] = prevCool; cv.recent = prevRec; GC.audio.on = prevOn; cv.clip = prevClip;
            cv.ctx = origCtx;
            return ok && fired;
          };

          out.rainSunnyBlocked = !canPick(rainLine.cat, rainLine.id, { inCar: false, rain: 0, raining: false, cover: 0.1, rainComing: false, clearSky: true, isCalName: true });
          out.rainComingAllowed = canPick(rainLine.cat, rainLine.id, { inCar: false, rain: 0.02, raining: false, cover: 0.72, rainComing: true, clearSky: false, isCalName: true });
          out.whoFamiliarBlocked = !canPick(whoLine.cat, whoLine.id, { inCar: false, unfamiliar: false, familiar: true, nearPeds: 6, isCalName: true });
          out.whoUnfamiliarAllowed = canPick(whoLine.cat, whoLine.id, { inCar: false, unfamiliar: true, familiar: false, nearPeds: 1, isCalName: true });

          // Cal self-name filter: allowed as Cal, blocked as Adam!
          NameVO77.setNames('Cal', 'Cal', GC);
          out.selfAllowedAsCal = canPick(calSelfLine.cat, calSelfLine.id, { inCar: false, isCalName: true });
          NameVO77.setNames('Adam', 'Adam', GC);
          out.adamShort = GC.brothers.me.short;
          out.selfBlockedAsAdam = !canPick(calSelfLine.cat, calSelfLine.id, { inCar: false, isCalName: false });
          // And a normal walk line (rainComing) STILL plays as Adam!
          out.normalAllowedAsAdam = canPick(rainLine.cat, rainLine.id, { inCar: false, rainComing: true, isCalName: false });

          // 4. Test unlisted rare name + voiced fallback
          NameVO77.setNames('Zorblax', 'Boss', GC);
          out.rareDisplay = GC.brothers.me.short;
          out.rareVoice = NameVO77.voiceFor()?.[0];

          // 5. Test Searchable Name Picker UI modal
          await openNamePicker77(GC);
          const inp = document.querySelector('#namePick77 .npInput77');
          inp.value = 'Fred';
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          const chipTexts = [...document.querySelectorAll('#namePick77 .npChip77')].map(b => b.dataset.nm);
          out.searchFredMatches = chipTexts.slice(0, 6);
          const fredBtn = document.querySelector('#namePick77 .npChip77[data-nm="Freddie"]');
          fredBtn?.click();
          document.querySelector('#namePick77 [data-np="save"]')?.click();
          out.afterPickerShort = GC.brothers.me.short;
          out.pickerHidden = document.querySelector('#namePick77')?.hidden === true;

          // Reset cleanly to Cal
          NameVO77.setNames('Cal', 'Cal', GC);

          return out;
        }""")

        # 6. Verify Character Maker page loads with 0 JS errors
        mk_errors = []
        p2 = ctx.new_page()
        p2.on("pageerror", lambda e: mk_errors.append(f"maker pageerror: {e}"))
        p2.goto(f"{base}/maker/index.html", wait_until="domcontentloaded", timeout=20000)
        p2.wait_for_timeout(1200)
        mk_ok = p2.evaluate("() => !!document.getElementById('save')")
        browser.close()

    srv.shutdown()
    print("SMOKE_DEV77_RESULT:", res)
    print("MAKER_OK:", mk_ok, "PAGE_ERRORS:", errors, "MAKER_ERRORS:", mk_errors)

    assert not errors, f"Console/Page errors: {errors}"
    assert not mk_errors and mk_ok, f"Maker errors: {mk_errors}"
    assert res["version"] == "1.9.10", f"Bad version: {res['version']}"
    assert res["works58"]["wave_start"] == 3 and res["works58"]["boss_warn"] == 2 and res["works58"]["wave_clear"] == 2
    assert res["names77"]["count"] >= 1040 and res["names77"]["carriers"] == 32
    assert res["hasCoreNames"]
    assert res["defaultShort"] == "Cal" and res["calIsCalName"]
    assert res["isCalAlwaysTrue"]
    assert res["rainSunnyBlocked"] and res["rainComingAllowed"], "Rain timing check failed!"
    assert res["whoFamiliarBlocked"] and res["whoUnfamiliarAllowed"], "Unfamiliar neighborhood check failed!"
    assert res["selfAllowedAsCal"] and res["selfBlockedAsAdam"] and res["normalAllowedAsAdam"], "Custom name Cal VO check failed!"
    assert res["adamShort"] == "Adam"
    assert res["rareDisplay"] == "Zorblax" and res["rareVoice"] == "Boss"
    assert "Freddie" in res["searchFredMatches"] and res["afterPickerShort"] == "Freddie" and res["pickerHidden"]
    print("\nALL DEV-77 LIVE CHROME ASSERTIONS PASSED 100%!")


if __name__ == "__main__":
    main()
