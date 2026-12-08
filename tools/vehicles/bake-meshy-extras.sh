#!/bin/bash
# (v1.5.4) The owner's last Meshy uploads (source-assets/incoming/meshy-ai on the add-orange-mclaren-supercar branch):
# the Azure Odyssey yacht, the Leonida Nexus speedboat, the Midnight Glide and Radical Ride boards and the police
# motorbike. Blender (meshy_extras_blender.py: turned to the game's axes, real size, decimated, 1024/512 px maps, the
# bike's tyres split off to spin), then gltfpack (meshopt geometry, names kept).
#   bash tools/vehicles/bake-meshy-extras.sh <meshy dir> [blender, or a Python with the bpy module] [gltfpack]
set -e
cd "$(dirname "$0")/../.."
M=${1:?meshy dir}; B=${2:-blender}; GP=${3:-gltfpack}
W=$(mktemp -d)
case "$B" in *python*) "$B" tools/vehicles/meshy_extras_blender.py -- "$M" $W ;;
  *) "$B" -b --python tools/vehicles/meshy_extras_blender.py -- "$M" $W ;; esac
mkdir -p www/props/boats www/props/boards www/props/bikes
pack() { [ -f $W/$1.glb ] && "$GP" -i $W/$1.glb -o www/props/$2/$1.glb -cc -kn -km -vpf; }
pack azure_yacht boats; pack leonida boats; pack skate_midnight boards; pack skate_radical boards; pack police_bike bikes
rm -rf $W
ls -la www/props/boats www/props/boards www/props/bikes
