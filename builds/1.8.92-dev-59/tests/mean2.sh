#!/bin/bash
# mean2.sh "spots" : the same places in the old release (8099) and the new build (8097), each page running alone, twice
cd "$(dirname "$0")"; for r in 1 2; do for c in 8099 8097; do ./only.sh $((c-1)) >/dev/null; sleep 1; echo "== $c"; ./mean.sh $c "$1"; done; done; ./only.sh all >/dev/null; echo ALLDONE
