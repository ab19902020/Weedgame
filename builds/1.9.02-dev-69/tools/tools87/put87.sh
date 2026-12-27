#!/bin/bash
# puts the repainted textures and the smoothed models into the game and the test copy
cd /tmp/claude-0/s/402911906921/scratchpad
for d in game57/assets/www www_t; do for n in "$@"; do for k in "" _n _mr; do f=services_$n$k.jpg; [ -f dev56/tex_orig/$f ] || cp game57/assets/www/vehicles/$f dev56/tex_orig/$f; rm -f $d/vehicles/$f; cp tex87/out_$n$k.jpg $d/vehicles/$f; done; done; rm -f $d/vehicles/services.bin; cp tex87/services_new.bin $d/vehicles/services.bin; done
