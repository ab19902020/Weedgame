#!/usr/bin/env bash
# Builds the console title: build-ps5.sh <game/www> <a disposable copy of the native-app boilerplate> <ps5-opengl source> <output folder>
# Needs PS5_OPENGL_PREFIX (the GL 4.6 SDK), RTC_QJS (QuickJS built for the console), RTC_RUN (the folder build-host.sh fills) and clang 18.
set -eu
here=$(cd "$(dirname "$0")" && pwd);www=$(realpath "$1");app=$(realpath "$2");gl=$(realpath "$3")/native-app;out=$4
sdk=$(realpath "${PS5_OPENGL_PREFIX:?}");qjs=$(realpath "${RTC_QJS:?}");run=$(realpath "${RTC_RUN:?}");work=$(dirname "$run");unset PS5_PAYLOAD_SDK
export CARGO_TARGET_DIR=${RTC_TARGET:-$work/target-ps5}
sh "$here/ui/vendor.sh"
(cd "$here/ui" && RUSTFLAGS='-C panic=abort --cfg ps5 --cfg libc_unstable_freebsd_version="11"' cargo +nightly-2027-01-01 build --lib --release -j4 -Zbuild-std=std,panic_abort -Zjson-target-spec --target "$here/../parity/gpu/x86_64-ps5-freebsd.json")
cd "$app";test -f tooling/native/sce_module_writer.cpp;rm -rf county;mkdir -p county/{code,assets,sys}
sed -i "/^ninja_edge LINK /{ /--gc-sections/!s/--eh-frame-hdr/--eh-frame-hdr --gc-sections/; }" tools/build.sh
test -f tooling/native/ps5-pie-base.ld || cp tooling/native/ps5-pie.ld tooling/native/ps5-pie-base.ld
cp "$gl/ps5-pie.ld" tooling/native/
if grep -q "result.heap_size, std::numeric_limits" tooling/native/sce_module_writer.cpp; then sed -i '/write_u64(result.data, result.heap_size,/s/std::numeric_limits<std::uint64_t>::max()/0x10000000ULL/' tooling/native/sce_module_writer.cpp; fi
bash tools/setup-native-dependencies.sh
cp "$sdk"/lib/libSceAgc*.so .deps/native/ps5-payload-sdk/target/lib/
PS5_PAYLOAD_SDK=$app/.deps/native/ps5-payload-sdk PS5_CLANG=${PS5_CLANG:-$(command -v clang-18)} USE_CCACHE=0 AR=llvm-ar-18 sh "$here/opus.sh" "$work/opus-ps5" sh "$app/tooling/prospero-clang18"
# The game's two WebAssembly modules, already turned into C by build-host.sh
wasm='-DWASM_RT_USE_MMAP=0 -DWASM_RT_MEMCHECK_BOUNDS_CHECK=1 -DWASM_RT_TRAP_HANDLER=wasmTrap -DWASM_RT_MAX_CALL_STACK_DEPTH=2000'
if [ ! -s "$work/wasm-ps5/libwasm.a" ]||[ "$work/wasm/gate.inc" -nt "$work/wasm-ps5/libwasm.a" ]; then
 rm -rf "$work/wasm-ps5";mkdir -p "$work/wasm-ps5"
 (cd "$work/wasm";export PS5_PAYLOAD_SDK=$app/.deps/native/ps5-payload-sdk PS5_CLANG=${PS5_CLANG:-$(command -v clang-18)} USE_CCACHE=0;ls *.c|xargs -P4 -I{} sh "$app/tooling/prospero-clang18" -O2 -w $wasm -c {} -o "$work/wasm-ps5/{}.o")
 llvm-ar-18 rcs "$work/wasm-ps5/libwasm.a" "$work"/wasm-ps5/*.o
fi
cp "$work"/wasm/{*.h,gate.inc} county/code/;cp "$work/wasm-ps5/libwasm.a" county/
cp "$here"/src/*.{cpp,hpp,h} "$qjs/../qjs/quickjs.h" county/code/
cp "$here/src/compat.c" county/code/missing.c;cp "$here/../parity/compat.c" county/code/
cp "$work"/sound/opus/include/*.h "$work/sound/minimp3/minimp3.h" "$work/glconst.inc" county/code/
# The script, the page and the decoders all live in this heap
sed "s/heap_size = 128u/heap_size = 3584u/;s/= 3584u \* 1024u/= (size_t)3584u * 1024u/" "$gl/app_heap.c" > county/code/app_heap.c
sed 's/ps5-opengl.log/rtc-full.log/g' "$gl/runtime_shims.c" > county/code/runtime_shims.c
convert "$www/icon192.png" -resize 512x512! PNG32:county/sys/icon0.png
sed -e 's/01.000.000/1.000.013/g' -e 's/99005/99199/g' -e 's/PS5OPENGLTEST001/RUNTHECOUNTY1387/' -e 's/PS5 OpenGL 3.3 Tests/Run the County - Full Port Preview 13/' "$gl/param.json" > county/sys/param.json
cp -r "$sdk/include" county/
cp "$CARGO_TARGET_DIR/x86_64-ps5-freebsd/release/libcounty_ui.a" "$work/opus-ps5/libopus.a" county/
llvm-ar-18 rcs county/libquickjs.a "$qjs"/*.o
D=.deps/native/ps5-payload-sdk/target/lib
printf 'SEARCH_DIR("%s")\nSEARCH_DIR("%s/lib")\nEXTERN(ps5_agc_gate2_run)\nGROUP(county/libcounty_ui.a county/libopus.a county/libquickjs.a county/libwasm.a .deps/native/zlib/root/usr/lib/libz.a "%s/lib/libPS5OpenGL.a" %s/libunwind.a %s/libc++abi.a %s/libc++.a "%s/lib/linux/libclang_rt.builtins-x86_64.a")\n' $D "$sdk" "$sdk" $D $D $D "$(clang-18 --print-resource-dir)" > county/gl.a
printf 'Run the County\n' > county/assets/about.txt
USE_CCACHE=0 make app APP_SOURCE_DIR=county/code APP_ASSETS=county/assets APP_SCE_SYS=county/sys APP_PARAM=county/sys/param.json APP_INCLUDE_PATHS=county/include APP_STATIC_ARCHIVES=county/gl.a APP_DEFINITIONS="${wasm//-D/}" APP_WRAP_SYMBOLS="malloc calloc realloc free posix_memalign malloc_usable_size"
mkdir -p "$out";cp -r dist/PPSA99199/. "$out"/
