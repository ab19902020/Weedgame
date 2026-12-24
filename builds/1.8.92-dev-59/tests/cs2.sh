#!/bin/bash
cd "$(dirname "$0")"
{ python3 cst.py manchester 0 16 60 16 | awk 'NR%4==3'; python3 cst.py liverpool 0 16 60 16 | awk 'NR%4==1'; python3 cst.py bristol 0 16 60 16 | awk 'NR%4==1'; } > out/cs2.txt
mapfile -t V < out/cs2.txt; NF=10 PORT=8095 ./survsea.sh CL6 4 "${V[@]}" > /dev/null 2>&1; echo done > out/cs2.done
