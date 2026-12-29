#!/usr/bin/env python3
"""
smoke_dev76.py — Live Headless Chrome verification & visual capture for Build 1.9.09-dev-76:
  1. Verifies runtime version === 1.9.09 + dev-75 map continuity (0 bridge jumps, 19k+ links).
  2. Live carDyn physics benchmark across ALL bike classes:
     - Superbike (skin='superbike'): ~199 mph vmax, blazing acceleration, crisp high-speed steering & straight-line stability
     - Sports Bike (skin='cbr600'): ~179 mph vmax
     - Dirtbike / Scrambler: ~125 mph vmax, strong off-road/footpath grip
     - Push Bikes (bicycle, bmx, ebike): upgraded sprint speeds & footpath smoothness
  3. Live 3D Motorbike Drive-By Shooting test (3rd-person over-the-shoulder + 1-handed rider pose + gun barrel alignment + live firing) -> saves shot_bike_driveby76.png.
  4. Live 3D Car Drive-By Shooting test (right & left window, tucked off-hand, gun-to-crosshair barrel alignment + live firing) -> saves shot_car_driveby76.png.
  5. Asserts ZERO page errors and ZERO console errors.
"""
import base64
import functools
import http.server
import socketserver
import threading
import time
from playwright.sync_api import sync_playwright

WWW = "/home/antigravity/work/dev72_work/extracted/assets/www"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    handler = functools.partial(QuietHandler, directory=WWW)
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"
    print(f"Serving {WWW} at {base}", flush=True)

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
            page = ctx.new_page()
            cdp = ctx.new_cdp_session(page)

            def snap(path):
                data = cdp.send("Page.captureScreenshot", {"format": "png"})["data"]
                with open(path, "wb") as fh:
                    fh.write(base64.b64decode(data))

            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)

            page.goto(f"{base}/index.html?qa=1&backend=webgl&quality=low&post=0", wait_until="domcontentloaded", timeout=30000)
            ready = False
            for _ in range(60):
                ready = page.evaluate("() => !!(globalThis.GC && globalThis.GC.net && globalThis.GC.tiles && globalThis.GC.carDyn && globalThis.GC.combat && globalThis.GC.people?.c58?.ready)")
                if ready:
                    break
                time.sleep(0.4)
            assert ready, "GC did not finish booting"

            # ------------------------------------------------------------------
            # TEST 1: Version, dev-75 Map Continuity & ALL Bike Physics Benchmarks
            # ------------------------------------------------------------------
            t1 = page.evaluate("""() => {
                const G = globalThis.GC, N = G.net;
                // Bridge jumps check
                const gSum = new Float64Array(N.nNodes), gCnt = new Uint16Array(N.nNodes);
                for (let e = 0; e < N.nEdges; e++) {
                    if (N.dead[e] || (N.flags[e] & 12) || N.pcount[e] < 2) continue;
                    const s0 = N.pstart[e], s1 = s0 + N.pcount[e] - 1;
                    gSum[N.ea[e]] += N.pts[s0*3+1]; gCnt[N.ea[e]]++;
                    gSum[N.eb[e]] += N.pts[s1*3+1]; gCnt[N.eb[e]]++;
                }
                let brJumps = 0;
                for (let e = 0; e < N.nEdges; e++) {
                    if (N.dead[e] || !(N.flags[e] & 4) || N.pcount[e] < 2) continue;
                    const a = N.ea[e], b = N.eb[e];
                    if (gCnt[a] && Math.abs(N.pts[N.pstart[e]*3+1] - gSum[a]/gCnt[a]) > 0.2) brJumps++;
                    if (gCnt[b] && Math.abs(N.pts[(N.pstart[e]+N.pcount[e]-1)*3+1] - gSum[b]/gCnt[b]) > 0.2) brJumps++;
                }

                // Simulate each bike class cleanly in carDyn on flat open surface
                const bikes = [
                    { label: 'superbike', model: 'motorcycle', skin: 'superbike' },
                    { label: 'cbr600', model: 'motorcycle', skin: 'cbr600' },
                    { label: 'police_bike', model: 'motorcycle', skin: 'police_bike' },
                    { label: 'dirtbike', model: 'dirtbike', skin: 'mx_orange' },
                    { label: 'moped', model: 'moped', skin: null },
                    { label: 'ebike', model: 'ebike', skin: null },
                    { label: 'bicycle', model: 'bicycle', skin: null },
                    { label: 'bmx', model: 'bmx', skin: null },
                ];
                const oldVG = G.tiles.vehicleGround;
                const oldLC = G.tiles.landcover;
                const oldTA = G.tiles.tileAt;
                const oldON = G.tiles.on56;
                const oldBN = G.tiles.buildingsNear;
                G.tiles.vehicleGround = () => 10;
                G.tiles.landcover = () => 1; // asphalt road
                G.tiles.tileAt = () => ({ data: { ox: 0, oz: 0 } });
                G.tiles.on56 = () => true;
                G.tiles.buildingsNear = () => {};
                const res = {};
                try {
                    for (const b of bikes) {
                        const v = G.traffic.add({ id: 'qa76-' + b.label, kind: 'parked', model: b.model, skin: b.skin || undefined, x: 0, y: 10, z: 0, heading: 0, parked: false, free: true, player: true, noSave: true });
                        v.fuel = 1;
                        const ph = G.carDyn.ph(v);
                        // 8 seconds full throttle acceleration
                        let sp3 = 0, sp8 = 0;
                        for (let i = 0; i < 480; i++) {
                            G.carDyn.drive(v, 1/60, { throttle: 1, brake: 0, steer: 0, handbrake: false, assists: 1 });
                            if (i === 179) sp3 = Math.hypot(ph.vx, ph.vz);
                        }
                        sp8 = Math.hypot(ph.vx, ph.vz);
                        // Test 0.35s cornering response at speed
                        let maxW = 0;
                        for (let i = 0; i < 21; i++) {
                            G.carDyn.drive(v, 1/60, { throttle: 0.7, brake: 0, steer: 0.85, handbrake: false, assists: 1 });
                            maxW = Math.max(maxW, Math.abs(ph.w));
                        }
                        // Release steering for 0.6s -> verify gyroscopic stability (no wobble!)
                        for (let i = 0; i < 36; i++) {
                            G.carDyn.drive(v, 1/60, { throttle: 0.7, brake: 0, steer: 0, handbrake: false, assists: 1 });
                        }
                        const settleW = Math.abs(ph.w);
                        // Test 1.0s braking
                        const preBrk = Math.hypot(ph.vx, ph.vz);
                        for (let i = 0; i < 60; i++) {
                            G.carDyn.drive(v, 1/60, { throttle: 0, brake: 1, steer: 0, handbrake: false, assists: 1 });
                        }
                        const postBrk = Math.hypot(ph.vx, ph.vz);
                        // Test dirt/footpath surface grip for dirtbike & bicycle
                        let grassSurf = null;
                        if (b.label === 'dirtbike' || b.label === 'bicycle') {
                            G.tiles.landcover = () => (b.label === 'dirtbike' ? 7 : 10);
                            G.carDyn.surface(v, ph);
                            grassSurf = +ph.surf.toFixed(2);
                            G.tiles.landcover = () => 1;
                        }
                        res[b.label] = {
                            sp3_mps: +sp3.toFixed(1),
                            sp8_mps: +sp8.toFixed(1),
                            sp8_mph: Math.round(sp8 * 2.23694),
                            maxW: +maxW.toFixed(2),
                            settleW: +settleW.toFixed(3),
                            brkDrop: +(preBrk - postBrk).toFixed(1),
                            grassSurf,
                        };
                        G.traffic.remove(v);
                    }
                } finally {
                    G.tiles.vehicleGround = oldVG;
                    G.tiles.landcover = oldLC;
                    G.tiles.tileAt = oldTA;
                    G.tiles.on56 = oldON;
                    G.tiles.buildingsNear = oldBN;
                }
                return { version: G.version, brJumps, linkCount: G.peds.graph.linkCount, bikes: res };
            }""")
            print("[TEST 1] Version, Map Continuity & Bike Physics:", t1, flush=True)
            assert t1["version"] == "1.9.09", f"Expected version 1.9.09, got {t1['version']}"
            assert t1["brJumps"] == 0, f"Bridge jumps regressed: {t1['brJumps']}"
            assert t1["linkCount"] > 15000
            B = t1["bikes"]
            # Superbike must be MUCH faster than before (was 51 m/s max) and faster than cbr600 & dirtbike!
            assert B["superbike"]["sp8_mps"] >= 70.0, f"Superbike too slow: {B['superbike']}"
            assert B["superbike"]["sp8_mps"] > B["cbr600"]["sp8_mps"] > B["dirtbike"]["sp8_mps"], f"Bike speed hierarchy off: {B}"
            assert B["dirtbike"]["sp8_mps"] >= 46.0 and B["dirtbike"]["grassSurf"] >= 0.85, f"Dirtbike off-road perf off: {B['dirtbike']}"
            assert B["ebike"]["sp8_mps"] >= 16.0 and B["bicycle"]["sp8_mps"] >= 13.5 and B["bmx"]["sp8_mps"] >= 12.5, f"Push bikes too slow: {B}"
            assert B["bicycle"]["grassSurf"] >= 0.90, f"Bicycle footpath grip low: {B['bicycle']}"
            assert B["superbike"]["maxW"] >= 0.35 and B["superbike"]["settleW"] < 0.15, f"Superbike steering/stability off: {B['superbike']}"
            assert B["superbike"]["brkDrop"] >= 12.0, f"Superbike braking weak: {B['superbike']}"

            # ------------------------------------------------------------------
            # TEST 2: Live 3D Motorbike Drive-By Shooting (3P Rider + Gun + Visual)
            # ------------------------------------------------------------------
            print("[TEST 2] Testing live 3D Motorbike Drive-By...", flush=True)
            page.evaluate("""() => {
                const G = globalThis.GC, B = G.brothers, me = B.me;
                const b = document.getElementById('boot'); if (b) b.style.display = 'none';
                G.hud.menu.close();
                if (G.loading) G.loading.active = false;
                // Give & equip pistol for crisp drive-by test
                G.arms63?.give?.('pistol', 45);
                G.arms63?.give?.('uzi', 96);
                G.combat.select('pistol', B.active);
                if (!B.me.weapon) { B.me.weapon = 'pistol'; G.combat.s[B.active].mag['pistol'] = 15; }
                // Spawn White Superbike right at player and mount in 3rd-person
                const v = G.traffic.add({ id: 'qa76-live-sb', kind: 'parked', model: 'motorcycle', skin: 'superbike', paint: 0xf2f4f8, x: me.x, y: me.y, z: me.z, heading: me.heading, parked: false, free: true, player: true, noSave: true });
                v.fuel = 1;
                me.vehicle = v.id;
                G.carDyn.ph(v);
                B.cam.car = 0;
                B.cam.yaw = me.heading + Math.PI + 0.65; // aim 37 deg off to the right side!
                B.cam.pitch = 0.02;
                G.input.held.add('aim');
            }""")
            # Wait for 1st frame + tile, then stop distant tile streaming so SwiftShader runs fast!
            bike_ok = None
            for idx in range(14):
                bike_ok = page.evaluate("""() => {
                    const G = globalThis.GC, c = G.countyCab, st = G.combat.s[G.brothers.active];
                    if (G.frame >= 2 && G.tiles && !G.tiles._paused76) {
                        G.tiles._paused76 = true;
                        G.tiles.update = () => {};
                    }
                    const v = c?.car;
                    const sideBtn = c?.controls65?.children?.[2];
                    let barrelDot = null;
                    if (st?.posed && st.gun && st.aimDir) {
                        const mz = new G.THREE.Vector3(0, 0, 1).applyQuaternion(st.gunQ).normalize();
                        barrelDot = +mz.dot(st.aimDir).toFixed(3);
                    }
                    return {
                        frame: G.frame,
                        wkey: G.combat.weapon(G.brothers.active)?.key || null,
                        allowed: !!c?.allowed,
                        aim9: !!c?.aim9,
                        isBike: v?.def?.wheels === 2,
                        sideHidden: sideBtn ? !!sideBtn.hidden : null,
                        posed: !!st?.posed,
                        gunVis: !!st?.gun?.visible,
                        barrelDot,
                        fpArmsVis: !!G.combat.fpArms?.root?.visible,
                    };
                }""")
                print(f"  [TEST 2 poll {idx}] {bike_ok}", flush=True)
                if bike_ok["frame"] >= 2 and bike_ok["aim9"] and bike_ok["posed"]:
                    break
                time.sleep(0.5)
            # Fire 1 shot while aiming on the superbike!
            bike_shot = page.evaluate("""() => {
                const G = globalThis.GC, c = G.countyCab, k = G.brothers.active;
                const w = G.combat.weapon(k);
                const before = G.combat.s[k].mag[w.key];
                c.press = true; c.held = true;
                return { before, wkey: w.key, f0: G.frame };
            }""")
            for _ in range(12):
                bike_after = page.evaluate("""() => {
                    const G = globalThis.GC, c = G.countyCab, k = G.brothers.active;
                    const w = G.combat.weapon(k);
                    return { after: G.combat.s[k].mag[w.key], f: G.frame };
                }""")
                if bike_after["after"] < bike_shot["before"]:
                    break
                time.sleep(0.35)
            page.evaluate("() => { globalThis.GC.countyCab.held = false; }")
            snap("/home/antigravity/work/dev72_work/shot_bike_driveby76.png")
            print("[TEST 2] Live 3P Superbike Drive-By:", bike_ok, bike_shot, bike_after, flush=True)
            assert bike_ok["allowed"] and bike_ok["aim9"] and bike_ok["isBike"], f"Bike drive-by failed: {bike_ok}"
            assert bike_ok["posed"] and bike_ok["gunVis"], f"3P bike gun not posed/visible: {bike_ok}"
            assert not bike_ok["fpArmsVis"], f"1P arms should be hidden during 3P bike drive-by: {bike_ok}"
            assert bike_ok["barrelDot"] is not None and bike_ok["barrelDot"] > 0.85, f"Bike gun barrel misaligned: {bike_ok}"
            assert bike_after["after"] < bike_shot["before"], f"Bike drive-by shot did not fire: {bike_shot} -> {bike_after}"

            # ------------------------------------------------------------------
            # TEST 3: Live 3D Car Drive-By Shooting (Right + Left Window + Barrel Alignment)
            # ------------------------------------------------------------------
            print("[TEST 3] Testing live 3D Car Drive-By...", flush=True)
            page.evaluate("""() => {
                const G = globalThis.GC, B = G.brothers, me = B.me;
                const old = B.vehicleOf(me);
                if (old) { old.player = false; G.traffic.remove(old); }
                const car = G.traffic.add({ id: 'qa76-live-car', kind: 'parked', model: 'saloon', paint: 0x223344, x: me.x, y: me.y, z: me.z, heading: me.heading, parked: false, free: true, player: true, noSave: true });
                car.fuel = 1;
                me.vehicle = car.id;
                G.carDyn.ph(car);
                B.cam.car = 0;
                G.combat.select('uzi', B.active);
                if (B.me.weapon !== 'uzi') { B.me.weapon = 'uzi'; G.combat.s[B.active].mag['uzi'] = 32; }
                G.input.held.add('aim');
            }""")
            car_ok = None
            for idx in range(14):
                car_ok = page.evaluate("""() => {
                    const G = globalThis.GC, c = G.countyCab, st = G.combat.s[G.brothers.active], v = c?.car;
                    let barrelDot = null, outDist = null, leftTucked = null;
                    if (st?.posed && st.gun && v) {
                        const cl = G.combat.camLine(G.brothers.b[G.brothers.active]);
                        const mz = new G.THREE.Vector3(0, 0, 1).applyQuaternion(st.gunQ).normalize();
                        barrelDot = +mz.dot(cl.d).toFixed(3);
                        const dx = -Math.sin(v.heading) * (c.side65 || 1), dz = Math.cos(v.heading) * (c.side65 || 1);
                        outDist = +(((st.muzzle.x - v.x) * dx + (st.muzzle.z - v.z) * dz) - v.def.W * 0.5).toFixed(3);
                        const L = G.combat.fpArms?.rig?.L;
                        if (L?.up) leftTucked = L.up.position.y < L.upPos.y - 0.2;
                    }
                    return {
                        frame: G.frame,
                        wkey: G.combat.weapon(G.brothers.active)?.key || null,
                        allowed: !!c?.allowed,
                        aim9: !!c?.aim9,
                        down: +(c?.down || 0).toFixed(2),
                        side65: c?.side65,
                        posed: !!st?.posed,
                        gunVis: !!st?.gun?.visible,
                        barrelDot,
                        outDist,
                        leftTucked,
                    };
                }""")
                print(f"  [TEST 3 poll {idx}] {car_ok}", flush=True)
                if car_ok["aim9"] and car_ok["down"] > 0.5 and car_ok["posed"]:
                    break
                time.sleep(0.4)
            # Fire 1 burst from car window & snap screenshot
            car_shot = page.evaluate("""() => {
                const G = globalThis.GC, c = G.countyCab, k = G.brothers.active;
                const w = G.combat.weapon(k);
                const before = G.combat.s[k].mag[w.key];
                c.press = true; c.held = true;
                return { before, wkey: w.key };
            }""")
            for _ in range(12):
                car_after = page.evaluate("""() => {
                    const G = globalThis.GC, c = G.countyCab, k = G.brothers.active;
                    const w = G.combat.weapon(k);
                    return { after: G.combat.s[k].mag[w.key] };
                }""")
                if car_after["after"] < car_shot["before"]:
                    break
                time.sleep(0.3)
            page.evaluate("() => { globalThis.GC.countyCab.held = false; }")
            snap("/home/antigravity/work/dev72_work/shot_car_driveby76.png")
            # Switch to opposite window side and verify smooth left-window alignment too!
            page.evaluate("() => { globalThis.GC.countyCab.switch65 = true; }")
            car_left = None
            for _ in range(12):
                car_left = page.evaluate("""() => {
                    const G = globalThis.GC, c = G.countyCab, st = G.combat.s[G.brothers.active], v = c?.car;
                    const dx = -Math.sin(v.heading) * (c.side65 || 1), dz = Math.cos(v.heading) * (c.side65 || 1);
                    const outDist = +(((st.muzzle.x - v.x) * dx + (st.muzzle.z - v.z) * dz) - v.def.W * 0.5).toFixed(3);
                    const cl = G.combat.camLine(G.brothers.b[G.brothers.active]);
                    const mz = new G.THREE.Vector3(0, 0, 1).applyQuaternion(st.gunQ).normalize();
                    return { side65: c.side65, outDist, barrelDot: +mz.dot(cl.d).toFixed(3) };
                }""")
                if car_left["side65"] == -car_ok["side65"]:
                    break
                time.sleep(0.3)
            print("[TEST 3] Live Car Drive-By (Right + Left Window):", car_ok, car_shot, car_after, "LEFT:", car_left, flush=True)
            assert car_ok["allowed"] and car_ok["aim9"] and car_ok["posed"] and car_ok["gunVis"], f"Car drive-by failed: {car_ok}"
            assert car_ok["outDist"] is not None and car_ok["outDist"] >= 0.02, f"Car gun clipping inside body: {car_ok}"
            assert car_ok["barrelDot"] is not None and car_ok["barrelDot"] > 0.90, f"Car gun barrel misaligned: {car_ok}"
            assert car_after["after"] < car_shot["before"], f"Car drive-by shot did not fire: {car_shot} -> {car_after}"
            assert car_left["side65"] == -car_ok["side65"] and car_left["outDist"] >= 0.02 and car_left["barrelDot"] > 0.90, f"Car left-window drive-by off: {car_left}"

            print(f"page_errors={len(page_errors)}, console_errors={len(console_errors)}", flush=True)
            for e in page_errors:
                print("  PAGEERR:", e)
            for e in console_errors:
                print("  CONSOLE_ERR:", e)
            assert len(page_errors) == 0, f"Page errors: {page_errors}"
            assert len(console_errors) == 0, f"Console errors: {console_errors}"
            print("\nDEV-76 LIVE CHROME BIKES + SUPERBIKE + DRIVE-BY (BIKE & CAR) + FOOTPATH TEST 100% PASSED!")
            browser.close()
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
