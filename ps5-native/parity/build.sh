#!/usr/bin/env bash
# Run with a dedicated, disposable copy of the native-app boilerplate.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
www=$(realpath "$1")
app=$(realpath "$2")
gl=$(realpath "$3")/native-app
sdk=$(realpath "${PS5_OPENGL_PREFIX:?}")
unset PS5_PAYLOAD_SDK
cd "$app"
test -f tooling/native/sce_module_writer.cpp
mkdir -p county/{code,assets,sys}
(cd "$here/gpu" && bash build)
cp "${CARGO_TARGET_DIR:-$here/gpu/target}/x86_64-ps5-freebsd/release/libcounty_gpu.a" county/
sed -i "/^ninja_edge LINK /{ /--gc-sections/!s/--eh-frame-hdr/--eh-frame-hdr --gc-sections/; }" tools/build.sh
# Set RTC_BASE to the assets folder of a verified Preview 11 to reuse the files this version does not change.
if [ -n "${RTC_BASE:-}" ]; then
 grep ' ./assets/' "$here/CONTENTS11.sha256" | sed 's# ./assets/# ./#' > county/base.sha256
 (cd "$RTC_BASE" && sha256sum -c --quiet) < county/base.sha256
 cp "$RTC_BASE"/* county/assets/
else
if ! test -s county/assets/county.bin || test "$here/world.cjs" -nt county/assets/county.bin; then
 node "$here/world.cjs" "$www" county/assets/map.tmp
 python3 "$here/crossings.py" county/assets/map.tmp
 python3 "$here/audit.py" county/assets/map.tmp
 mv county/assets/map.tmp county/assets/county.bin
fi
# Never ship a partial tile cache under a full-world title ID.
printf '%s  %s\n' 85951182e0c038adc6198fe067ffece9f623bf1e64f629cd598c8668c870e0fe "${RTC_DETAIL:?}" | sha256sum -c -
if [ ! -e county/assets/detail.bin ] || ! [ "$RTC_DETAIL" -ef county/assets/detail.bin ]; then
 cp "$RTC_DETAIL" county/assets/detail.bin
fi
python3 "$here/media.py" "$www" county/assets/media.bin
python3 "$here/infected.py" "$www" county/assets/infected.bin
python3 "$here/rig.py" "$www" county/assets/rig.bin
node "$here/roads.cjs" "$www" county/assets/roads.bin
convert "$www/menu/home.webp" -depth 8 rgba:county/assets/home.bin
node "$here/bake.cjs" "$www" county/assets/models.bin
fi
cp "$here/"*.hpp county/code/
node "$here/drive.cjs" "$www" county/code/drive10.hpp
node "$here/races.cjs" "$www" county/assets/races.bin
node "$here/decks.cjs" "$www" county/assets/decks.bin
python3 "$here/weapons.py" "$www" county/code/stats.hpp county/assets/guns.bin
cp "$www/weapons/SOURCES.txt" county/assets/WEAPONS.txt
if [ -z "${RTC_BASE:-}" ]; then
 python3 "$here/sound.py" "$www" county/assets/audio.bin
 python3 "$here/font.py" "${RTC_FONT:-/usr/share/fonts/truetype/artifacts/inter/Inter_700Bold.ttf}" county/assets/font.bin
fi
cp "$www/fonts/LICENSE-Inter.txt" county/assets/
cp "$www/sfx/CREDITS.txt" county/assets/
cp "$RTC_PAC/include/quickjs/quickjs.h" county/code/
cp "$RTC_PAC/lib/quickjs/libquickjs.a" county/
cp "$here/main.cpp" county/code/
cp "$here/compat.c" county/code/
sed "s/heap_size = 128u/heap_size = 512u/" "$gl/app_heap.c" > county/code/app_heap.c
sed 's/ps5-opengl.log/rtc-wgpu12.log/g' "$gl/runtime_shims.c" > county/code/runtime_shims.c
convert "$www/icon192.png" -resize 512x512! PNG32:county/sys/icon0.png
sed -e 's/01.000.000/1.000.012/g' -e 's/99005/99198/g' -e 's/PS5OPENGLTEST001/RUNTHECOUNTY1287/' -e 's/PS5 OpenGL 3.3 Tests/Run the County - WGPU Preview 12/' "$gl/param.json" > county/sys/param.json
test -f tooling/native/ps5-pie-base.ld || cp tooling/native/ps5-pie.ld tooling/native/ps5-pie-base.ld
cp "$gl/ps5-pie.ld" tooling/native/
if grep -q "result.heap_size, std::numeric_limits" tooling/native/sce_module_writer.cpp; then sed -i '/write_u64(result.data, result.heap_size,/s/std::numeric_limits<std::uint64_t>::max()/0x10000000ULL/' tooling/native/sce_module_writer.cpp; fi
cp -r "$sdk/include" county/
bash tools/setup-native-dependencies.sh
cp "$sdk"/lib/libSceAgc*.so .deps/native/ps5-payload-sdk/target/lib/
printf 'SEARCH_DIR(".deps/native/ps5-payload-sdk/target/lib")\nSEARCH_DIR("%s/lib")\nEXTERN(ps5_agc_gate2_run)\nGROUP(county/libcounty_gpu.a county/libquickjs.a .deps/native/zlib/root/usr/lib/libz.a "%s/lib/libPS5OpenGL.a" .deps/native/ps5-payload-sdk/target/lib/libunwind.a .deps/native/ps5-payload-sdk/target/lib/libc++abi.a .deps/native/ps5-payload-sdk/target/lib/libc++.a "%s/lib/linux/libclang_rt.builtins-x86_64.a")\n' "$sdk" "$sdk" "$(clang-18 --print-resource-dir)" > county/gl.a
USE_CCACHE=0 make app APP_SOURCE_DIR=county/code APP_ASSETS=county/assets APP_SCE_SYS=county/sys APP_PARAM=county/sys/param.json APP_INCLUDE_PATHS=county/include APP_STATIC_ARCHIVES=county/gl.a APP_WRAP_SYMBOLS="malloc calloc realloc free posix_memalign malloc_usable_size"
