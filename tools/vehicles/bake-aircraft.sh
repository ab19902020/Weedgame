#!/bin/bash
# (v1.5.3) The owner's Meshy aircraft (source-assets/incoming/meshy-ai on the add-orange-mclaren-supercar branch) into
# www/props/aircraft/: Blender (aircraft_blender.py: nose to +X, real size, the rotor or propeller split off as 'spin',
# decimated, 1024 px maps), then gltfpack (meshopt geometry, float positions so the spin node keeps its exact origin).
#   bash tools/vehicles/bake-aircraft.sh <meshy dir> [blender, or a Python with the bpy module] [gltfpack]
set -e
cd "$(dirname "$0")/../.."
M=${1:?meshy dir}; B=${2:-blender}; GP=${3:-gltfpack}
W=$(mktemp -d)
case "$B" in *python*) "$B" tools/vehicles/aircraft_blender.py -- "$M" $W ;;
  *) "$B" -b --python tools/vehicles/aircraft_blender.py -- "$M" $W ;; esac
mkdir -p www/props/aircraft
for n in heli jet lightplane; do "$GP" -i $W/$n.glb -o www/props/aircraft/$n.glb -cc -kn -km -vpf; done
rm -rf $W
ls -la www/props/aircraft
