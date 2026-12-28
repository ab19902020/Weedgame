#!/bin/bash
# game/build.sh: builds app.js, worker.js, hud.css and index.html in game/www from game/base plus the newest builds/*/patches and builds/*/src.
# Needs python3 and node. The other files in game/www (models, sounds, the world) are finished and are not touched.
set -e; cd "$(dirname "$0")/.."; V=${V:-$(ls -d builds/1.[89].*/ | sort -V | tail -1)}
python3 -I "$V/build54.py" game/base game/www
T=$(mktemp -d); cp game/www/app.js "$T/a.mjs"; cp game/www/worker.js "$T/w.mjs"; node --check "$T/a.mjs"; node --check "$T/w.mjs"; rm -r "$T"; echo "OK, built from $V"
