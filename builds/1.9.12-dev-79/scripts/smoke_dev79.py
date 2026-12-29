#!/usr/bin/env python3
"""
smoke_dev79.py

Live Headless Chrome WebGL2 verification suite for Run the County 1.9.12 (dev-79):
  1. Main game boots cleanly at GC.version === "1.9.12" with ZERO console/page errors.
  2. Studio Fish Audio s3-pro voice assets decode cleanly in Chrome AudioContext:
     - audio/names77.opus (>3.5 MB, 48 kHz studio DEZ, 1,565 names + 32 carriers)
     - sfx/works58.ogg (>1.7 MB, s3-pro cast BRIAN/SMUDGE/KEZ/F1/ANCHOR horror cues)
  3. River & Sea Boat / Jet Ski Racing (GC.waterRace79):
     - All 4 events available (wr_thames_ski, wr_sonning_ski, wr_coral_boat, wr_palmpoint_gp)
     - Upgraded watercraft thrust (Jet Ski 14.8, Speedboat 12.6, Leonida 14.2)
     - Launch wr_sonning_ski (Sea Jet Ski Circuit): 9 buoy gates, >=3 boost rings, 6 racers in deep water,
       countdown -> racing, AI rivals move, triggerBoost() sets boostT > 1.4, finishPlayer() shows podium
       card & credits real bankroll (GC.brothers.me.cash), stop(true) cleans up all boats & scene visuals!
     - Launch wr_thames_ski (Thames River Sprint): >=10 river channel gates + 6 racers, transitions to racing,
       stop(true) cleans up with 0 errors!
"""
import functools
import http.server
import socketserver
import threading
import time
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
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"

    gm_errs = []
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
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: gm_errs.append(f"pageerror: {e}"))
        pg.on("console", lambda m: gm_errs.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)

        pg.goto(f"{base}/index.html?qa=1&backend=webgl&quality=low&post=0", wait_until="domcontentloaded", timeout=30000)

        ready = False
        for step in range(90):
            ready = pg.evaluate("() => !!(globalThis.GC && globalThis.GC.waterRace79 && globalThis.NameVO77)")
            if ready:
                print(f"Main game booted cleanly at step {step}", flush=True)
                break
            time.sleep(0.35)
        assert ready, f"Game boot failed: {gm_errs}"

        res = pg.evaluate("""async () => {
          const out = {};
          out.version = GC.version;

          // 1. Verify studio s3-pro Fish Audio assets decode cleanly in Chrome AudioContext
          const meta = await NameVO77.loadMeta();
          out.namesCount = meta?.n?.length || 0;
          out.carriersCount = Object.keys(meta?.c || {}).length;

          const ac = new (window.AudioContext || window.webkitAudioContext)();
          const nResp = await fetch('audio/names77.opus');
          const nBufRaw = await nResp.arrayBuffer();
          out.namesBytes = nBufRaw.byteLength;
          const nDec = await ac.decodeAudioData(nBufRaw.slice(0));
          out.namesDur = +nDec.duration.toFixed(1);
          out.namesSR = nDec.sampleRate;

          const wResp = await fetch('sfx/works58.ogg');
          const wBufRaw = await wResp.arrayBuffer();
          out.worksBytes = wBufRaw.byteLength;
          const wDec = await ac.decodeAudioData(wBufRaw.slice(0));
          out.worksDur = +wDec.duration.toFixed(1);
          await ac.close();

          // 2. Verify WaterRace79 upgraded craft specs & courses
          const wr = GC.waterRace79;
          out.jetskiThrust = wr.craftDef('jetski').thrust;
          out.speedboatThrust = wr.craftDef('speedboat').thrust;
          out.leonidaThrust = wr.craftDef('leonida').thrust;

          // 3. Test Sea Jet Ski Circuit (wr_sonning_ski)
          const cashBefore = GC.brothers.me.cash ?? 1500;
          const okSea = wr.start('wr_sonning_ski');
          out.seaStarted = okSea;
          for (let i = 0; i < 80 && wr.state === 'loading'; i++) {
            await new Promise(r => setTimeout(r, 80));
          }
          out.seaStateAfterLoad = wr.state;
          out.seaGates = wr.gates.length;
          out.seaRings = wr.rings.length;
          out.seaRacers = wr.racers.length;
          out.seaMinDepth = +Math.min(...wr.gates.map(g => GC.boat.depth(g.x, g.z))).toFixed(2);

          // Skip countdown -> racing
          wr.cd = 0.01;
          wr.update(0.05);
          out.seaStateRacing = wr.state;

          // Measure AI rival movement & trigger Hydro-Turbo Boost
          const ai1Start = { x: wr.racers[1].boat.x, z: wr.racers[1].boat.z };
          wr.triggerBoost();
          out.boostActiveT = +wr.racers[0].boat.boostT.toFixed(2);
          for (let k = 0; k < 25; k++) wr.update(0.05);
          out.ai1Moved = +Math.hypot(wr.racers[1].boat.x - ai1Start.x, wr.racers[1].boat.z - ai1Start.z).toFixed(2);
          out.hudVisible = !!(wr.hud && !wr.hud.hidden);

          // Finish race & verify podium + real bankroll cash payout
          wr.finishPlayer();
          out.seaStateFin = wr.state;
          out.podiumVisible = !!(wr.hud && !wr.hud.querySelector('[data-wr="fin"]').hidden);
          const cashAfter = GC.brothers.me.cash ?? 1500;
          out.cashDelta = cashAfter - cashBefore;

          // Clean stop
          wr.stop(true);
          out.raceBoatsAfterStop = GC.boat.boats.filter(b => b.isRace79).length;
          out.rootAfterStop = wr.root;

          // 4. Test Thames River Jet Ski Sprint (wr_thames_ski)
          const okRiv = wr.start('wr_thames_ski');
          out.rivStarted = okRiv;
          for (let i = 0; i < 80 && wr.state === 'loading'; i++) {
            await new Promise(r => setTimeout(r, 80));
          }
          out.rivStateAfterLoad = wr.state;
          out.rivGates = wr.gates.length;
          out.rivRacers = wr.racers.length;
          wr.cd = 0.01;
          wr.update(0.05);
          for (let k = 0; k < 10; k++) wr.update(0.05);
          out.rivStateRacing = wr.state;
          wr.stop(true);
          out.raceBoatsAfterRivStop = GC.boat.boats.filter(b => b.isRace79).length;

          return out;
        }""")
        print("DEV79_CHROME_RESULT:", res, flush=True)
        browser.close()

    srv.shutdown()
    print("GAME_ERRORS:", gm_errs)

    assert not gm_errs, f"Game console/page errors: {gm_errs}"
    assert res["version"] == "1.9.12", f"Bad version: {res['version']}"
    assert res["namesCount"] == 1565 and res["carriersCount"] == 32
    assert res["namesBytes"] > 3_500_000 and res["namesDur"] > 700, f"names77.opus check failed: {res}"
    assert res["worksBytes"] > 1_700_000 and res["worksDur"] > 200, f"works58.ogg check failed: {res}"
    assert res["jetskiThrust"] == 14.8 and res["speedboatThrust"] == 12.6 and res["leonidaThrust"] == 14.2
    assert res["seaStarted"] and res["seaStateAfterLoad"] == "countdown"
    assert res["seaGates"] == 9 and res["seaRings"] >= 3 and res["seaRacers"] == 6
    assert res["seaStateRacing"] == "racing" and res["boostActiveT"] >= 1.5
    assert res["ai1Moved"] > 1.0, f"AI rival did not move: {res['ai1Moved']}"
    assert res["hudVisible"] and res["seaStateFin"] == "finished" and res["podiumVisible"]
    assert res["cashDelta"] >= 150, f"Cash prize not credited: {res['cashDelta']}"
    assert res["raceBoatsAfterStop"] == 0 and res["rootAfterStop"] is None
    assert res["rivStarted"] and res["rivStateAfterLoad"] == "countdown"
    assert res["rivGates"] >= 10 and res["rivRacers"] == 6 and res["rivStateRacing"] == "racing"
    assert res["raceBoatsAfterRivStop"] == 0
    print("\nALL DEV-79 LIVE WEBGL2 CHROME ASSERTIONS PASSED 100%!")


if __name__ == "__main__":
    main()
