#!/bin/bash
# The v1.3.3 Meshy cars (a W16-style hypercar, a luxury saloon and a luxury grand tourer, generated from text prompts
# with Meshy's text-to-3D) from source-assets/supplied/cars/meshy into www/vehicles/meshycars.*: the Blender stage
# (meshycars_blender.py: wheels cut, lamps found), then the array bake, each car's texture in its own quarter of the
# atlas and its paint keyed for the game's respray (bake-sport-cars.py key_paint).
#   bash tools/vehicles/bake-meshy-cars.sh [blender, or a Python with the bpy module]
set -e
cd "$(dirname "$0")/../.."
B=${1:-/opt/blender/blender-5.2.5-linux-x64/blender}
W=$(mktemp -d)
case "$B" in *python*) "$B" tools/vehicles/meshycars_blender.py -- source-assets/supplied/cars/meshy $W ;;
  *) "$B" -b --python tools/vehicles/meshycars_blender.py -- source-assets/supplied/cars/meshy $W ;; esac
python3 - "$W" <<'PY'
import importlib.util, sys
spec = importlib.util.spec_from_file_location('bsc', 'tools/vehicles/bake-sport-cars.py'); m = importlib.util.module_from_spec(spec)
sys.argv = ['x', sys.argv[1], sys.argv[1]]; spec.loader.exec_module(m)
KEY = (0.18, 0.55, 0.26)   # (a green no other texel on these cars has)
m.main(NAMES=['hyperw16', 'lux_saloon', 'lux_tourer'], CLS={'hyperw16': 'coupe', 'lux_saloon': 'saloon', 'lux_tourer': 'coupe'}, SET='meshycars',
       SUB=0, SOURCE="Generated from text prompts with Meshy's text-to-3D through the project owner's Meshy account (see docs/SOURCES.md)",
       KEYS={'hyperw16': (None, None, (0.048, 0.201, 0.452)),   # (its blue: paint by hue, the carbon stays black)
             'lux_saloon': (0.04, 0.115, KEY),                  # (black paint, under the grey glass and chrome)
             'lux_tourer': (0.25, 0.47, KEY)})                  # (silver paint, over the dark glass and trim, under the chrome)
PY
rm -rf $W
