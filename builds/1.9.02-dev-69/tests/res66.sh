#!/bin/bash
cd "$(dirname "$0")"; for i in $(seq 1 ${2:-16}); do r=$(EVT=8 ./ev.sh $(($1+1)) "return window.RES"); [ -n "$r" ] && [ "$r" != null ] && { echo "$r" | python3 rep66.py; exit; }; sleep 2.5; done; echo "still running"
