#!/bin/bash
# see.sh NAME eye at fov ["js before"]: one picture of the running online game
EVT=${EVT-50} ./ev.sh 9331 "$5;return await RUN.see([$2],[$3],{fov:$4})" >/dev/null; curl -s -m 20 "localhost:9331/grab?name=$1" >/dev/null; ./ev.sh 9331 "RUN.go();return 1" >/dev/null; ls -la ../shots/$1.jpg | awk '{print $5,$9}'
