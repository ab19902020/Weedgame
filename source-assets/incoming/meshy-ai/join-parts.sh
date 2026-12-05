#!/bin/sh
# Rebuild the .glb files that were split into parts to fit under GitHub's 100 MB file limit.
cd "$(dirname "$0")" || exit 1
for first in *.glb.part00; do
  [ -e "$first" ] || continue
  out="${first%.part00}"
  cat "$out".part* > "$out" || exit 1
done
grep -E 'Police_20261127|Radical_Ride' SHA256SUMS | sha256sum -c -
