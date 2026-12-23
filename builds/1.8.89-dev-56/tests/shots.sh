#!/bin/bash
# shots.sh SHEET COLS "view"… : start a sheet on PORT (8095) and wait up to 105 s for it
cd "$(dirname "$0")"; rm -f out/$1.done; export PORT=${PORT:-8095} NF=${NF:-30}; s=$1; (timeout 600 ./surv.sh "$@" > /dev/null 2>&1 &)
for i in $(seq 1 44); do sleep 2; [ -f out/$s.done ] && break; done; ls out/$s.done; tail -2 out/hi$PORT.done
