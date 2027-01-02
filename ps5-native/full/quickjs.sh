#!/bin/sh
# Builds QuickJS from its unpacked source: quickjs.sh <source> <output folder> <compiler...>
# A build guided by a profile of the game was tried and measured no faster, so there is none here.
set -e
src=$(realpath "$1"); mkdir -p "$2"; out=$(realpath "$2"); shift 2
cd "$src"; V=$(cat VERSION)
for f in quickjs libregexp libunicode cutils dtoa; do "$@" -O3 -fwrapv -fno-semantic-interposition -fno-math-errno -ffunction-sections -fdata-sections -w -D_GNU_SOURCE -DCONFIG_VERSION="\"$V\"" -c $f.c -o "$out/$f.o"; done
${AR:-ar} rcs "$out/libquickjs.a" "$out"/*.o; cp quickjs.h "$out/"
