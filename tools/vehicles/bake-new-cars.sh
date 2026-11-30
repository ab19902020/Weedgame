#!/bin/bash
# The v0.65 cars (Ferrari F40, Lambo, Jeep Renegade) from source-assets/supplied/cars into www/vehicles/supercars.*:
# unpack, convert the Jeep's ASCII FBX to OBJ, Blender stage (newcars_blender.py), then the array bake.
#   bash tools/vehicles/bake-new-cars.sh [blender]
set -e
cd "$(dirname "$0")/../.."
B=${1:-/opt/blender/blender-5.1.2-linux-x64/blender}
T=$(mktemp -d); W=$T/work; mkdir -p $W
cp source-assets/supplied/cars/ferrarif40.fbx $T/
(cd $T && unzip -q -o "$OLDPWD/source-assets/supplied/cars/LowPolyCarFBX.zip" -d LowPolyCarFBX && unzip -q -o "$OLDPWD/source-assets/supplied/cars/Jeep_Renegade_2016_fbx.zip")
python3 tools/vehicles/fbxascii2obj.py $T/Jeep_Renegade_2016_fbx/Jeep_Renegade_2016.fbx $T/Jeep_Renegade_2016_fbx/jeep.obj
"$B" -b --python tools/vehicles/newcars_blender.py -- $T $W
python3 - "$W" "$T" <<'PY'
import importlib.util, sys
spec = importlib.util.spec_from_file_location('bsc', 'tools/vehicles/bake-sport-cars.py'); m = importlib.util.module_from_spec(spec)
sys.argv = ['x', sys.argv[1], sys.argv[2]]; spec.loader.exec_module(m)
m.main(NAMES=['f40', 'lambo', 'renegade'], CLS={'f40': 'coupe', 'lambo': 'coupe', 'renegade': 'suv'}, SET='supercars',
       SOURCE='Supplied by the project owner: Ferrari F40, a Lamborghini-style supercar, Jeep Renegade 2016 (see docs/SOURCES.md)')
PY
rm -rf $T
