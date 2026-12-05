#!/bin/bash
# (v1.3.4) The car dealerships' art: the textures (textures.py: the source maps the models are built with, and the
# forecourt surfaces dealers.js lays at each lot) and the three buildings modelled in Blender (build_dealers.py:
# www/props/dealers/prestige.glb, motors.glb, lot.glb). The plots themselves are surveyed by
# tools/world/place_dealers.mjs (node, ~7 s) into src/dealerSites.js: re-run it after a world rebuild.
#   bash tools/dealers/build-dealers.sh [blender, or a Python with the bpy module]
set -e
cd "$(dirname "$0")/../.."
B=${1:-/opt/blender/blender-5.1.2-linux-x64/blender}
W=$(mktemp -d)
python3 tools/dealers/textures.py $W www/props/dealers
case "$B" in *python*) "$B" tools/dealers/build_dealers.py -- $W www/props/dealers ;;
  *) "$B" -b --python tools/dealers/build_dealers.py -- $W www/props/dealers ;; esac
rm -rf $W
