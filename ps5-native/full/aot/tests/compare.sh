#!/bin/sh
# Same script, interpreted and compiled: compare.sh <pristine QuickJS source> <working folder> <script>...
set -e
here=$(cd "$(dirname "$0")" && pwd); src=$(realpath "$1"); mkdir -p "$2"; w=$(realpath "$2"); shift 2; for s in "$@"; do set -- "$@" "$(realpath "$s")"; shift; done
CC=${CC:-gcc}; F="-O1 -fwrapv -w -D_GNU_SOURCE -DCONFIG_VERSION=\"x\" -I$w/src"
node "$here/../engine.cjs" "$src" "$w/src"
for f in libregexp libunicode cutils dtoa; do [ -f "$w/$f.o" ] || $CC $F -c "$w/src/$f.c" -o "$w/$f.o" & done
printf '#include "quickjs-internal.h"\nconst AotItem aot_items[1]; const int aot_item_count = 0;\n' > "$w/none.c"
rm -f "$w/count.o" "$w/quickjs.o"
$CC $F -DAOT_COUNT -c "$w/src/quickjs.c" -o "$w/count.o" & $CC $F ${SAN:-} -c "$w/src/quickjs.c" -o "$w/quickjs.o" & wait
$CC $F -DAOT_COUNT "$here/run.c" "$w/none.c" "$w"/count.o "$w"/libregexp.o "$w"/libunicode.o "$w"/cutils.o "$w"/dtoa.o -lm -lpthread -o "$w/count"
bad=0; cd "$w"
for s in "$@"; do
 n=$(basename "$s"); rm -f "$w/hot.txt"; AOT_MIN=0 ./count "$s" > "$n.want" 2>/dev/null || true
 node "$here/../compile.cjs" "$w/hot.txt" "$w/src/opcodes.json" "$w/gen" 4
 rm -f gen/*.o
 for i in gen/aot-*.c; do $CC $F ${SAN:-} -I"$w/src" -c $i -o "${i%.c}.o" & done; wait
 $CC $F ${SAN:-} "$here/run.c" gen/aot-*.o quickjs.o libregexp.o libunicode.o cutils.o dtoa.o -lm -lpthread -o "$w/compiled"
 ./compiled "$s" aot > "$n.got" || true
 if cmp -s "$n.want" "$n.got"; then echo "$n: $(wc -l < "$n.want") lines the same"; else echo "$n: DIFFERENT"; diff "$n.want" "$n.got" | cut -c1-400 | head -${SHOW:-12}; bad=1; fi
done
exit $bad
