#!/bin/bash
# fl.sh TAG "spots" [opts] : flicker pictures for each spot -> shots/TAG-SPOT.jpg, numbers printed
cd "$(dirname "$0")"; for k in $2; do ./sheet.sh 8095 $1-$k "Q.hud(false);Q.full?.();const r=await Q.fl1('$k',{${3}});return Q.flpic()+' '+r"; done
