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
if ! test -s county/assets/reading.bin || test "$here/bake.cjs" -nt county/assets/reading.bin; then
 node "$here/bake.cjs" "$www" county/assets/map.tmp
 mv county/assets/map.tmp county/assets/reading.bin
fi
cp "$here/main.cpp" county/code/
cp "$gl/app_heap.c" county/code/
sed 's/ps5-opengl.log/rtc-native.log/g' "$gl/runtime_shims.c" > county/code/runtime_shims.c
convert "$www/icon192.png" -resize 512x512! PNG32:county/sys/icon0.png
sed -e 's/01.000.000/1.000.001/g' -e 's/99005/99187/g' -e 's/PS5OPENGLTEST001/RUNTHECOUNTY0087/' -e 's/PS5 OpenGL 3.3 Tests/Run the County - Reading Test 01/' "$gl/param.json" > county/sys/param.json
test -f tooling/native/ps5-pie-base.ld || cp tooling/native/ps5-pie.ld tooling/native/ps5-pie-base.ld
cp "$gl/ps5-pie.ld" tooling/native/
sed -i '/write_u64(result.data, result.heap_size,/s/std::numeric_limits<std::uint64_t>::max()/0x10000000ULL/' tooling/native/sce_module_writer.cpp
cp -r "$sdk/include" county/
bash tools/setup-native-dependencies.sh
cp "$sdk"/lib/libSceAgc*.so .deps/native/ps5-payload-sdk/target/lib/
printf 'SEARCH_DIR(".deps/native/ps5-payload-sdk/target/lib")\nSEARCH_DIR("%s/lib")\nEXTERN(ps5_agc_gate2_run)\nGROUP("%s/lib/libPS5OpenGL.a" .deps/native/ps5-payload-sdk/target/lib/libunwind.a .deps/native/ps5-payload-sdk/target/lib/libc++abi.a .deps/native/ps5-payload-sdk/target/lib/libc++.a "%s/lib/linux/libclang_rt.builtins-x86_64.a")\n' "$sdk" "$sdk" "$(clang-18 --print-resource-dir)" > county/gl.a
make app APP_SOURCE_DIR=county/code APP_ASSETS=county/assets APP_SCE_SYS=county/sys APP_PARAM=county/sys/param.json APP_INCLUDE_PATHS=county/include APP_STATIC_ARCHIVES=county/gl.a APP_WRAP_SYMBOLS="malloc calloc realloc free posix_memalign malloc_usable_size"
