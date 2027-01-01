#!/usr/bin/env bash
# Compile the actual unmodified scripts separately. Failing launch is deliberate evidence of the next missing API.
set -eu
www=$(realpath "$1")
q=$(realpath "$2")
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
for f in app worker rapier art76 kiln-crown; do
 "$q/qjsc" -m -c -o "$d/$f.c" "$www/$f.js"
 grep -m1 'const uint32_t' "$d/$f.c"
done
echo 'globalThis.window=globalThis;globalThis.self=globalThis;' > "$d/aliases.js"
"$q/qjs" -I "$d/aliases.js" -m "$www/app.js"
