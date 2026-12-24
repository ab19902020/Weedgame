#!/bin/bash
# tr58.sh : seven places, one call each, then what the page logged
cd "$(dirname "$0")"; N0=$(curl -s 127.0.0.1:8095/log | wc -l)
for L in "['reading rain',-7424,-2449,10,'rain']" "['windsor clear',7600,2900,13,'clear']" "['sonning fog',-3195,-4523,8,'fog']" "['london night rain',-3800,-9800,21,'rain']" "['liverpool dusk',-11500,-10900,16,'clear']" "['manchester night',-2100,-15400,22,'clear']" "['bristol overcast',-12600,-5200,12,'overcast']"; do ./ev.sh 8095 "$(cat tour.js);return await Q.tour([$L])" | cut -c1-200; done
curl -s 127.0.0.1:8095/log | tail -n +$((N0+1)) | grep -iv "toNonIndexed\|ReadPixels" | sort | uniq -c | sort -rn | head -12 | cut -c1-260; echo END
