#!/usr/bin/env python3
"""Run the County 1.9.12 (dev-79): reproducible builder compatible with game/build.sh.
usage: build54.py BASE_WWW OUT_WWW
  1. Invokes builds/1.9.05-dev-72/build54.py on BASE_WWW into a temporary workspace
  2. Applies all 16 deterministic dev-73..dev-79 patch scripts cleanly into OUT_WWW
"""
import pathlib
import shutil
import subprocess
import sys
import tempfile

here = pathlib.Path(__file__).resolve().parent
repo = here.parent.parent
dev72_build = repo / "builds" / "1.9.05-dev-72" / "build54.py"
scr = here / "scripts"
orig_maker = here / "orig_maker"

base_www = pathlib.Path(sys.argv[1]).resolve()
out_www = pathlib.Path(sys.argv[2]).resolve()
py = sys.executable


def run(*args):
    subprocess.run([py, *map(str, args)], check=True)


with tempfile.TemporaryDirectory(prefix="rtc_dev79_") as td:
    tmp = pathlib.Path(td)
    orig = tmp / "orig"
    orig.mkdir(parents=True, exist_ok=True)

    # Step 1: produce pristine dev-72 base files (app.js, worker.js, hud.css, index.html)
    run(dev72_build, base_www, orig)
    shutil.copytree(orig_maker, orig / "maker")

    # Copy index.html if changed
    idx_src = orig / "index.html"
    idx_dst = out_www / "index.html"
    if not idx_dst.exists() or idx_dst.read_text() != idx_src.read_text():
        idx_dst.write_text(idx_src.read_text())

    # Ensure output maker subdirs exist
    (out_www / "maker/src/photo").mkdir(parents=True, exist_ok=True)
    (out_www / "maker/src/materials").mkdir(parents=True, exist_ok=True)

    # Step 2: run all 16 reproducible dev-73 .. dev-79 patch scripts
    app = out_www / "app.js"
    css = out_www / "hud.css"
    wrk = out_www / "worker.js"
    mkj = out_www / "maker/maker.js"
    mkc = out_www / "maker/maker.css"

    run(scr / "patch_npc73.py",        orig / "app.js",    app)
    run(scr / "patch_perf73.py",       app,                app, orig / "hud.css", css)
    run(scr / "patch_modes73.py",      app,                app)
    run(scr / "patch_char74.py",       app,                app, css, css)
    run(scr / "patch_maker74.py",      orig / "maker",     out_www / "maker")
    run(scr / "patch_map75_worker.py", orig / "worker.js", wrk)
    run(scr / "patch_map75_app.py",    app,                app)
    run(scr / "patch_hud75.py",        app,                app, css, css)
    run(scr / "patch_bikes76.py",      app,                app)
    run(scr / "patch_driveby76.py",    app,                app)
    run(scr / "patch_audio77.py",      app,                app)
    run(scr / "patch_cal77.py",        app,                app)
    run(scr / "patch_names77.py",      app, app, css, css, mkj, mkj, mkc, mkc)
    run(scr / "patch_maker78.py",      orig,               out_www)
    run(scr / "patch_waterrace79.py",  app, app, css, css)
    run(scr / "patch_v79.py",          app, app)

print("built dev-79 cleanly into", out_www)
