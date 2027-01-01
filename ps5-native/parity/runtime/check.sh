#!/usr/bin/env bash
# Linux only. Use a clean workspace for each source version.
set -eu
cd "$(dirname "$0")"
Q=$(realpath "${QUICKJS:?absolute QuickJS source directory}")
www=$(realpath "${RTC_WWW:-../../../../game/www}")
test -s "$www/app.js"
export RTC_WWW="$www"
ln -sfn "$www" www
ln -sfn "$www/rapier.js" rapier.js
npm ci
for k in poly host;do node_modules/.bin/esbuild "$k.js" --bundle --platform=browser --format=iife --outfile="$k.cjs";done
if [ ! -s cache/network.json ]; then node capture.cjs 1; fi
node prepare.cjs
node meshopt.cjs "$www"
python3 ../rig.py "$www" rig.bin
(cd ../gpu && cargo build --locked --lib)
g++ -O2 -std=c++20 -DHOST -I"$Q" -I"${PS5_OPENGL_PREFIX:?}/include" runtime.cpp "$Q/libquickjs.a" "${CARGO_TARGET_DIR:-../gpu/target}/debug/libcounty_gpu.a" -lz -l:libEGL.so.1 -l:libGL.so.1 -ldl -lpthread -o scene
EGL_PLATFORM=surfaceless ./scene
