#!/bin/bash
# guns58.sh OUT COLS "weapon|action|u|ads" … : a sheet of first-person photos out of the game
cd "$(dirname "$0")"; O=$1;C=$2;shift 2;P=${PORT:-8095};n=0;L=();T=_${O}_;for v in "$@";do IFS='|' read -r w a u d <<<"$v";n=$((n+1));A=undefined;[ -n "$a" ] && A="'$a'";./ev.sh $P "const b=GC.brothers;if(GC.combat.weapon(b.active)?.key!=='$w'){GC.combat.select('$w');await Q.wait(()=>GC.combat.s[b.active].gun&&GC.combat.fpArms?.key==='$w',15000)}GC.qaAds=${d:-0};b.cam.pitch=${PITCH:-0};await Q.fpa($A,${u:-0},{n:3,dry:1});if(!$A){const R=GC.combat.fpArms.rig;R.act=null;R.next=1e9}await Q.frames(${NF:-12},40000);return 1" >/dev/null;./ev.sh $P shot $T$n >/dev/null;L+=(../shots/$T$n.jpg);done
python3 - "$O" "$C" "${L[@]}" <<'P'
import sys;from PIL import Image
o,c,*f=sys.argv[1:];c=int(c);w,h=(1920//c,864//c);I=Image.new('RGB',(w*c,h*-(-len(f)//c)))
for i,p in enumerate(f): I.paste(Image.open(p).resize((w,h),Image.LANCZOS),(i%c*w,i//c*h))
I.save('../shots/'+o+'.jpg',quality=88);print(I.size)
P
