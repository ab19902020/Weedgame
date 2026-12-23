#!/bin/bash
# rooms.sh PORT PREFIX room:corner ... : photograph rooms of the house you're in
P=$1; N=$2; shift 2; i=0; for r in "$@"; do i=$((i+1)); ./ev.sh $P "return await Q.room('${r%%:*}',${r##*:})" | tr -d '\n '; ./ev.sh $P shot $N$i; done
