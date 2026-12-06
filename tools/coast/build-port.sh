#!/bin/bash
# North Bay Container Port models: the Meshy AI sources (add-orange-mclaren-supercar branch,
# source-assets/incoming/meshy-ai) through Blender (port_blender.py), then gltfpack (meshopt geometry,
# float positions so the containers can be instanced straight from the file) into www/assets/port/.
#   bash tools/coast/build-port.sh <meshy dir> [blender] [gltfpack]
set -e
cd "$(dirname "$0")/../.."
SRC=${1:?meshy source dir}; B=${2:-blender}; GP=${3:-gltfpack}
T=$(mktemp -d)
"$B" -b --python tools/coast/port_blender.py -- "$SRC" "$T"
mkdir -p www/assets/port
for n in containers ship office; do "$GP" -i "$T/$n.glb" -o "www/assets/port/$n.glb" -cc -kn -km -vpf; done
rm -rf "$T"
