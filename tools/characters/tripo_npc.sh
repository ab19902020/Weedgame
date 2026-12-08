#!/usr/bin/env bash
# (v1.7.5) Episode One's people from the owner's Tripo models (source-assets/supplied/characters), each on its own
# Tripo rig as it came (re-rigged on to the street skeleton, their faces cracked along the texture seams):
#   ollie.glb  the "man in a jacket" (green bomber, white tee, jeans): the game's first Cal, as prepare-hero.mjs made
#              him (git show ea20fac3^:www/characters/cal.glb is the same file)
#   goonA.glb  the "man in a tracksuit", his maroon tracksuit made black (only the clips the kidnappers use)
#   goonB.jpg  the same man's colour map, the tracksuit navy and his skin darker (riggedPeople.js goonB: file goonA)
#   bash tools/characters/tripo_npc.sh <work dir>   (needs @gltf-transform/core, functions and sharp, as prepare-hero.mjs)
set -euo pipefail
W=$1; SRC=source-assets/supplied/characters; T=tools/characters
mkdir -p "$W"
node $T/prepare-hero.mjs $SRC/man_in_jacket_3d_model.glb www/characters/ollie.glb
node $T/prepare-hero.mjs $SRC/man_in_tracksuit_3d_model1.glb "$W/ts_hero.glb" --idle-from agree
blender -b --python $T/tripo_texture.py -- $SRC/man_in_tracksuit_3d_model1.glb "$W/ts_tex.png"
python3 $T/tripo_recolour.py "$W/ts_tex.png" "$W/goonA.png" "$W/goonB.png"
python3 $T/glb_shrink_images.py "$W/ts_hero.glb" "$W/goonA_all.glb" 1024 --no-fill --colour "$W/goonA.png"
node $T/glb_keep_clips.mjs "$W/goonA_all.glb" www/characters/goonA.glb idle run walk jump turn afraid agree
python3 -c "from PIL import Image; Image.open('$W/goonB.png').convert('RGB').resize((1024, 1024), Image.LANCZOS).save('www/characters/goonB.jpg', quality=88)"
