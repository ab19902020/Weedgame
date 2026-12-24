#!/bin/bash
# tp58.sh OUT COLS "weapon|aim|reload" … : the same guns in Cal's hands from outside
cd "$(dirname "$0")"; O=$1;C=$2;shift 2;P=${PORT:-8095};n=0;L=()
for v in "$@";do IFS='|' read -r w a r <<<"$v";n=$((n+1));./ev.sh $P "const b=GC.brothers,a=b.active,m=b.me,s=GC.combat.s[a];b.cam.foot=0;b.firstPerson=false;m.heading=0;if(GC.combat.weapon(a)?.key!=='$w'){GC.combat.select('$w')}s.aimT=${a:-0}?1e9:0;Q.hud(false);const h=b.cam.yaw;await Q.wait(()=>s.gun,9000);await Q.frames(2,9000);if(${r:-0}){s.mag['$w']=3;GC.combat.reload(a);const k=s.reloadT;s.reloadT=k*(1-${r:-0})}await Q.frames(3,9000);const q=Math.hypot(s.aimDir.x,s.aimDir.z)||1,f=[s.aimDir.x/q,s.aimDir.z/q],l=[f[1],-f[0]],sd=${SD:-1};const p=[m.x+f[0]*1.6+l[0]*sd*1.7,m.y+1.65,m.z+f[1]*1.6+l[1]*sd*1.7];Q.cam(p,[m.x+f[0]*.35,m.y+1.28,m.z+f[1]*.35],30);await Q.frames(4,20000);return 1" >/dev/null;./ev.sh $P shot _t$n >/dev/null;L+=(../shots/_t$n.jpg);done
python3 - "$O" "$C" "${L[@]}" <<'P'
import sys;from PIL import Image
o,c,*f=sys.argv[1:];c=int(c);w,h=(1920//c,864//c);I=Image.new('RGB',(w*c,h*-(-len(f)//c)))
for i,p in enumerate(f): I.paste(Image.open(p).resize((w,h),Image.LANCZOS),(i%c*w,i//c*h))
I.save('../shots/'+o+'.jpg',quality=88);print(I.size)
P
