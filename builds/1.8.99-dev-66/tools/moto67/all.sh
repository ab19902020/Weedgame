#!/bin/bash
# the four venues again: rows, models, small models, into the game's files
cd "$(dirname "$0")"; node tools/racing/build_moto_tracks.mjs out docklands,cottonmill,merseysands,thedowns | cut -c1-90
for i in docklands cottonmill merseysands thedowns; do (timeout 110 /tmp/claude-0/bv/bin/python tools/racing/moto_blender.py -- out/moto_${i}_blender.json glb/$i.glb > out/bl_$i.txt 2>&1; /tmp/claude-0/bv/bin/python quant.py glb/$i.glb www/$i.glb; cp www/$i.glb ../game57/assets/www/props/moto/; cp www/world/moto/$i.json ../game57/assets/www/world/moto/) & done; wait
