#!/bin/bash
# only.sh PORT : let only that test page run; the other pages I started are held (only.sh all lets them all go on)
kids(){ local p=$1 c; echo $p; for c in $(pgrep -P $p); do kids $c; done; }
for r in $(pgrep -f "node rig.cjs"); do port=$(tr '\0' ' ' < /proc/$r/cmdline | awk '{print $4}'); s=STOP; [ "$1" = all -o "$1" = "$port" ] && s=CONT; kill -$s $(kids $r) 2>/dev/null; echo "$port $s"; done
