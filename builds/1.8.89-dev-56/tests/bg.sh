#!/bin/bash
# bg.sh SHEET PORT "shot args"... : photographs in the background; writes shots/SHEET.jpg and out/SHEET.done
cd "$(dirname "$0")"; S=$1; P=$2; shift 2; rm -f out/$S.done; N=""
for a in "$@"; do timeout 60 ./look.sh $P $a > /dev/null 2>&1; set -- $a; N="$N $1"; done; python3 -I sheet.py $S $N > out/$S.done 2>&1; echo done >> out/$S.done
