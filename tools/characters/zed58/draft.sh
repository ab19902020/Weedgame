#!/bin/bash
# draft.sh MODE KIND... : finish and draw several creatures, three at a time
cd "$(dirname "$0")"; m=$1; shift; rm -f out/draft.done
printf '%s\n' "$@" | OMP_NUM_THREADS=1 xargs -P 3 -I{} sh -c "venv/bin/python finish.py {} $m > out/{}.log 2>&1 && venv/bin/python look.py {} >> out/{}.log 2>&1"
echo done > out/draft.done
