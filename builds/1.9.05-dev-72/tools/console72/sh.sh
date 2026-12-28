#!/bin/bash
# sh.sh out a b c d: four pictures in one sheet
cd /tmp/claude-0/s/402911906921/scratchpad/shots; python3 - "$@" <<'P'
import sys
from PIL import Image
o=sys.argv[1];a=[Image.open(f'{n}.jpg') for n in sys.argv[2:]];w,h=a[0].size;c=2 if len(a)>1 else 1;r=(len(a)+c-1)//c;s=Image.new('RGB',(w*c,h*r))
for i,x in enumerate(a):s.paste(x,((i%c)*w,(i//c)*h))
s.save(o+'.jpg',quality=88)
P
