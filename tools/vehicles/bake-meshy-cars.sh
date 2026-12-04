#!/bin/bash
# The Meshy cars (v1.3.4: a W16-style hypercar, a luxury saloon and a luxury grand tourer, made with Meshy-6's
# text-to-3D at 300,000 triangles with PBR maps) from source-assets/supplied/cars/meshy-hq into www/vehicles/meshycars.*:
# the Blender stage (meshycars_blender.py: wheels cut, the body brought down to its budgets, parts sorted, all in the
# game's frame), then the array bake (bake_meshy_hq.py: each car's own colour, normal and metallic-roughness maps).
#   bash tools/vehicles/bake-meshy-cars.sh [blender, or a Python with the bpy module]
set -e
cd "$(dirname "$0")/../.."
B=${1:-/opt/blender/blender-5.2.5-linux-x64/blender}
W=$(mktemp -d)
case "$B" in *python*) "$B" tools/vehicles/meshycars_blender.py -- source-assets/supplied/cars/meshy-hq $W ;;
  *) "$B" -b --python tools/vehicles/meshycars_blender.py -- source-assets/supplied/cars/meshy-hq $W ;; esac
python3 tools/vehicles/bake_meshy_hq.py $W
rm -rf $W
