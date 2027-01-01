#!/usr/bin/env bash
set -eu
here=$(cd "$(dirname "$0")" && pwd)
www=$(realpath "$1")
county=$(realpath "$2")
cache=$(realpath -m "$3")
mkdir -p "$cache/tiles"
init=$here/../wgpu04/init.v8
test -s "$init"
jobs=${JOBS:-4}
export RTC_ALL=1
pids=()
for ((i=0;i<jobs;i++)); do
 node "$here/detail.cjs" "$www" "$init" "$cache/tiles" "$i" "$jobs" "$county" > "$cache/worker-$i.log" &
 pids+=("$!")
done
failed=0
for p in "${pids[@]}"; do wait "$p" || failed=1;done
if ((failed));then exit 1;fi
python3 "$here/pack.py" "$cache/tiles" "$cache/detail.bin" "$www/world/manifest.json"
