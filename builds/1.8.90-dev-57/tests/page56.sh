#!/bin/bash
# page56.sh : start the test page (8094, control 8095)
cd "$(dirname "$0")"; pgrep -f "rig.cjs ../game56" >/dev/null || nohup setsid node rig.cjs ../game56/assets/www 8094 'backend=webgl&time=13&weather=clear&quality=medium&fresh=1' ../shots > out/rig.log 2>&1 < /dev/null &
sleep 3; cd "$(dirname "$0")"; ./re.sh 8095
