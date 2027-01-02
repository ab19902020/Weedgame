#!/bin/sh
# Builds QuickJS with the game's busiest functions compiled in: quickjs.sh <pristine source> <output folder> <compiler...>
# HOT names the list of functions (aot/hot.gz unless given; "count" builds the engine that makes such a list; COUNT=1 adds the same counting to a compiled one, to see what it missed).
# A build guided by a profile of the game was tried and measured no faster, so there is none here.
set -e
here=$(cd "$(dirname "$0")" && pwd); src=$(realpath "$1"); mkdir -p "$2"; out=$(realpath "$2"); shift 2; HOT=${HOT:-$here/aot/hot.gz}
rm -rf "$out/src"; node "$here/aot/engine.cjs" "$src" "$out/src"; cd "$out/src"; V=$(cat VERSION)
printf '#include "quickjs-internal.h"\nconst AotItem aot_items[1]; const int aot_item_count = 0;\n' > aot-table.c; D=
[ -z "$COUNT" ] || D=-DAOT_COUNT
if [ "$HOT" = count ]; then D=-DAOT_COUNT; else node "$here/aot/compile.cjs" "$HOT" opcodes.json . 24; fi
rm -f "$out"/*.o
ls quickjs.c libregexp.c libunicode.c cutils.c dtoa.c aot-*.c | xargs -P4 -I{} sh -c 'f=$1; shift; o=-O3; case $f in aot-*[0-9]s.c) o="-Os -fno-tree-slp-vectorize";; aot-*) o="-O2 -fno-tree-slp-vectorize";; esac; "$@" $o -c $f -o "$0/${f%.c}.o"' "$out" {} "$@" -fwrapv -fno-semantic-interposition -fno-math-errno -ffunction-sections -fdata-sections -w -D_GNU_SOURCE $D -DCONFIG_VERSION="\"$V\""
rm -f "$out/libquickjs.a"; ${AR:-ar} rcs "$out/libquickjs.a" "$out"/*.o; cp quickjs.h "$out/"
