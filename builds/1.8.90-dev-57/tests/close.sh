#!/bin/bash
# close.sh PORT NAME i [d] [fov] [side] : photograph person i of the building we're in
cd "$(dirname "$0")"; ./ev.sh $1 "return await Q.close($3,${4:-2.4},${5:-52},${6:-0})"; echo; ./ev.sh $1 shot $2; ./ev.sh $1 "Q.off(true);return 1" >/dev/null
