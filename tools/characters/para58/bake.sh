#!/bin/bash
cd "$(dirname "$0")"; rm -f out/bake.done; for k in "$@"; do (OMP_NUM_THREADS=2 ../zed/venv/bin/python finish2.py $k > out/$k.log 2>&1 && ../zed/venv/bin/python look.py $k >> out/$k.log 2>&1) & done; wait; echo ok > out/bake.done
