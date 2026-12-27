#!/bin/bash
# ev.sh PORT 'js'   |  ev.sh PORT shot name
if [ "$2" = shot ]; then curl -s "localhost:$1/shot?name=$3"; else curl -s --max-time ${EVT:-170} --data-binary "$2" localhost:$1/eval; fi; echo
