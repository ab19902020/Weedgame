#!/bin/bash
# ov.sh: bake the whole sky and its light now (the test draws too few frames to do it by itself)
E=$((${P:-9340}+1)); cd "$(dirname "$0")"; EVT=60 ./ev.sh $E "const g=GC;g.skyBake.update(0,true);while(g.ibl&&g.ibl.stage!=='idle')g.ibl.update(0);g.ibl?.update(0,true);return 1"
