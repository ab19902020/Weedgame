#!/bin/bash
# st4.sh SHEET 'x,y,z,yaw,pitch[,fov]'... : several views of the stage on one sheet
cd "$(dirname "$0")"; n=$1; shift; i=0; L=(); for v in "$@"; do ./ev.sh 8095 "STF=()=>STV($v);await new Promise(r=>setTimeout(r,1200));return 1" >/dev/null; ./ev.sh 8095 shot ${n}_$i > /dev/null; L+=("../shots/${n}_$i.jpg"); i=$((i+1)); done
python3 - "$n" "${L[@]}" <<'P'
import sys;from PIL import Image
f=[Image.open(p) for p in sys.argv[2:]];c=2 if len(f)>1 else 1;w,h=f[0].size;r=(len(f)+c-1)//c;s=Image.new('RGB',(w*c,h*r))
for i,m in enumerate(f):s.paste(m,((i%c)*w,(i//c)*h))
s.save(f'../shots/{sys.argv[1]}.jpg',quality=88)
P
curl -s 127.0.0.1:8095/log | sort | uniq -c | tail -4 | cut -c1-700
