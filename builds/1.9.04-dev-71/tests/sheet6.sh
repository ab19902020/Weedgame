#!/bin/bash
# sheet6.sh NAME [x0 y0 w h] : the photos so far, two in a row, cut to the middle
cd "$(dirname "$0")"; n=$(./ev.sh 9341 "return TR.F.length" | tr -dc 0-9); ./carsheet.sh $1 0 $n 4 1600 >/dev/null; python3 -I - $1 $n ${2:-300} ${3:-180} ${4:-1000} ${5:-563} <<'P'
import sys
from PIL import Image
S='/tmp/claude-0/s/402911906921/scratchpad/shots/';nm,n,x,y,w,h=sys.argv[1],*map(int,sys.argv[2:7]);a=Image.open(S+nm+'.jpg');q=a.size[0]//min(4,4)
o=Image.new('RGB',(1600,450*((n+1)//2)))
for i in range(n):o.paste(a.crop(((i%4)*q+x,(i//4)*900+y,(i%4)*q+x+w,(i//4)*900+y+h)).resize((800,450)),((i%2)*800,(i//2)*450))
o.save(S+nm+'s.jpg',quality=88);print(n)
P
