#!/bin/bash
# (v1.7.16) The project owner's Meshy F1 car into www/vehicles/f1car.*: the same two stages as the Meshy cars
# (bake-meshy-cars.sh), its source unpacked from the owner's branch (add-meshy-models-20261209) into a work folder.
#   bash tools/vehicles/bake-f1.sh <a Python with the bpy module, or blender> <dir with f1.glb>
set -e
cd "$(dirname "$0")/../.."
B=$1; SRC=$2; WHICH=${3:-f1}   # (v1.7.18: f1b, the second car, from a dir with f1b.glb)
W=$(mktemp -d)
case "$B" in *python*) "$B" tools/vehicles/meshycars_blender.py -- "$SRC" $W $WHICH ;;
  *) "$B" -b --python tools/vehicles/meshycars_blender.py -- "$SRC" $W $WHICH ;; esac
python3 tools/vehicles/bake_meshy_hq.py $W www/vehicles $WHICH
rm -rf $W
