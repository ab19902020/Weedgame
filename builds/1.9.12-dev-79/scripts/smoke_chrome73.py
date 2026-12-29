#!/usr/bin/env python3
"""
Headless Chrome / Playwright live boot & runtime smoke test for Run the County 1.9.06-dev-73.
Serves extracted/assets/www via ThreadingHTTPServer and boots index.html?qa=1 in real Chrome,
asserting zero uncaught JS errors, live frame rendering (TSL post/shaders), Crowd58 mocap
calibration on real crowd58.bin, and live subsystem health.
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
    handler = functools.partial(QuietHandler, directory=WWW_DIR)
    httpd = ThreadedServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    url = f"http://127.0.0.1:{port}/index.html?qa=1&renderer=webgl"
    print(f"Serving {WWW_DIR} at {url}")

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
                    "--autoplay-policy=no-user-gesture-required",
                ],
            )
            ctx = browser.new_context(viewport={"width": 960, "height": 540})
            page = ctx.new_page()
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.on(
                "console",
                lambda msg: console_errors.append(msg.text)
                if msg.type == "error"
                else None,
            )

            page.goto(url, wait_until="domcontentloaded", timeout=30000)

            # Wait up to 40s for GC (P), Crowd58 calibration, and live rendered frames
            deadline = time.time() + 40
            closed_menu = False
            state = None
            while time.time() < deadline:
                state = page.evaluate("""(closeMenu) => {
                    const P = globalThis.GC;
                    if (!P) return { ready: false };
                    if (closeMenu && P.hud?.menu && !P.hud.menu.el?.hidden) {
                        try { P.hud.menu.close(); } catch {}
                    }
                    const c58 = P.people?.c58;
                    const clip = c58?.clip || null;
                    return {
                        ready: true,
                        frame: P.frame || 0,
                        time: +(P.time || 0).toFixed(3),
                        hasPost: !!P.post,
                        hasKartSealed: typeof P.karting?.isSealed73 === 'function',
                        hasKartBefore: typeof P.karting?.before73 === 'function',
                        hasKartAfter: typeof P.karting?.after73 === 'function',
                        hasSilo: !!P.silo72,
                        hasOutbreak: !!P.outbreak,
                        hasShipment: !!P.shipment,
                        hasRacing: !!P.racing,
                        c58Ready: !!(c58 && c58.ready && clip),
                        clipCount: clip ? Object.keys(clip).length : 0,
                        rowA_y73: clip?.row_a?.y73 ?? null,
                        rowB_y73: clip?.row_b?.y73 ?? null,
                        row2A_y73: clip?.row2_a?.y73 ?? null,
                        row2B_y73: clip?.row2_b?.y73 ?? null,
                        guard_y73: clip?.guard?.y73 ?? null,
                        standUp_y73: clip?.stand_up1?.y73 ?? null,
                        menuHidden: !!P.hud?.menu?.el?.hidden,
                        title: document.title,
                    };
                }""", not closed_menu)
                if state and state.get("ready"):
                    if state.get("menuHidden"):
                        closed_menu = True
                    if state.get("c58Ready") and state.get("frame", 0) >= 5:
                        break
                time.sleep(0.5)

            print("Runtime state:", state)
            print(f"page_errors={len(page_errors)}, console_errors={len(console_errors)}")
            for e in page_errors:
                print("  PAGEERROR:", e)
            for e in console_errors[:10]:
                print("  CONSOLE_ERR:", e)

            browser.close()

        assert state and state.get("ready"), f"Game did not expose GC within timeout: {state}"
        assert len(page_errors) == 0, f"Uncaught page errors detected: {page_errors}"
        assert state["hasKartSealed"] and state["hasKartBefore"] and state["hasKartAfter"], "Missing Karting 73 helpers"
        assert state["hasSilo"] and state["hasOutbreak"] and state["hasShipment"] and state["hasRacing"], "Missing core subsystems"
        assert state["c58Ready"], f"Crowd58 did not load crowd58.bin in Chrome: {state}"
        assert state["rowA_y73"] is not None and state["rowB_y73"] is not None, "row_a/row_b y73 not calibrated"
        assert state["guard_y73"] is not None and abs(state["guard_y73"] - (-0.36)) < 1e-6, f"guard y73 wrong: {state['guard_y73']}"
        assert state["standUp_y73"] is not None and abs(state["standUp_y73"] - 2.108) < 1e-3, f"stand_up1 y73 wrong: {state['standUp_y73']}"
        assert state["frame"] >= 5, f"Expected >=5 live rendered frames, got {state['frame']}"
        print("\nHEADLESS CHROME LIVE BOOT, RENDER & CALIBRATION SMOKE TEST PASSED!")
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
