#!/bin/bash
# mk.sh PORT "script" | mk.sh PORT @file
b="$2"; [ "${b:0:1}" = "@" ] && b="$(cat "${b:1}")"
curl -s --max-time ${T:-110} --data-binary @- http://127.0.0.1:$(( $1 + 1 ))/ <<< "$b"; echo
