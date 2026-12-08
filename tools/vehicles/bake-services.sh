#!/bin/bash
# (v1.5.3) The emergency services' vehicles, from the owner's Meshy uploads (source-assets/incoming/meshy-ai on the
# add-orange-mclaren-supercar branch) into www/vehicles/services.*: the police SUV, the police van and the box
# ambulance. The same two stages as the Meshy cars (meshycars_blender.py SERVICES, then bake_meshy_hq.py).
#   bash tools/vehicles/bake-services.sh <meshy dir> [blender, or a Python with the bpy module]
set -e
cd "$(dirname "$0")/../.."
M=${1:?meshy dir}; B=${2:-blender}
W=$(mktemp -d); mkdir -p $W/src
ln -s "$(realpath "$M")/Meshy_AI_Police_Patrol_at_the_Construction_Site_20260920_texture.glb" $W/src/police.glb
ln -s "$(realpath "$M")/Meshy_AI_Police_Van_On_Patrol_20261118_texture.glb" $W/src/policevan.glb
ln -s "$(realpath "$M")/Meshy_AI_Modern_Box_Ambulance_20261120_image-to-3d-texture.glb" $W/src/ambulance.glb
case "$B" in *python*) "$B" tools/vehicles/meshycars_blender.py -- $W/src $W/work services ;;
  *) "$B" -b --python tools/vehicles/meshycars_blender.py -- $W/src $W/work services ;; esac
python3 tools/vehicles/bake_meshy_hq.py $W/work www/vehicles services
rm -rf $W
