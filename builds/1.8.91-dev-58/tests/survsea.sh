#!/bin/bash
# surv.sh SHEET COLS "NAME|cx|cy|cz|tx|ty|tz|fov"... : a contact sheet of several views, taken one after another
o=$1; c=$2; shift 2; NF=${NF:-30} ./hisea.sh "$@" >/dev/null 2>&1
python3 - "$o" "$c" "$@" <<'P'
import sys
from PIL import Image,ImageDraw
o,c=sys.argv[1],int(sys.argv[2]);n=[a.split('|')[0] for a in sys.argv[3:]];w=1600//c;h=w*76//160;r=-(-len(n)//c);S=Image.new('RGB',(w*c,h*r));d=ImageDraw.Draw(S)
for i,k in enumerate(n):
    try: S.paste(Image.open(f'../shots/{k}.jpg').resize((w,h)),(i%c*w,i//c*h))
    except Exception: pass
    d.text((i%c*w+6,i//c*h+4),k,fill=(255,60,60))
S.save(f'../shots/{o}.jpg',quality=84)
P
echo done > out/$o.done
