#!/bin/bash
# boomshots.sh PREFIX "js to fire" t1 t2 ... : fires, steps the simulation to each time and takes a picture (then a sheet)
cd "$(dirname "$0")"; P=$1; F=$2; shift 2; PORT=${PORT:-8095}; L=""; prev=0
./ev.sh $PORT "$F;return 1" >/dev/null
for t in "$@"; do d=$(python3 -c "print($t-$prev)"); prev=$t; ./ev.sh $PORT "GC.__hold=1;Q.sim($d);await Q.frames(2,5000);return 1" >/dev/null; ./ev.sh $PORT shot ${P}_$t >/dev/null; L="$L ../shots/${P}_$t.jpg"; done
python3 - $P ${COLS:-3} $L <<'PY'
import sys
from PIL import Image
p,c=sys.argv[1],int(sys.argv[2]);I=[Image.open(f).convert('RGB') for f in sys.argv[3:]]
w=1920//c;h=int(I[0].height*w/I[0].width);S=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
for k,i in enumerate(I): S.paste(i.resize((w,h)),((k%c)*w,(k//c)*h))
S.save(f'../shots/{p}.jpg',quality=88);print(S.size)
PY
