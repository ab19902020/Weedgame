set -e
# The Linux version: build-host.sh. WORK is a folder for everything it makes (it must hold the node_modules of web/package.json, and sound/ with the Opus and minimp3 sources),
# RTC_QJS_HOST the engine from quickjs.sh. The program runs from $WORK/run
F=$(cd "$(dirname "$0")" && pwd); W=$(realpath "$F/../../game/www"); O=$(realpath "${WORK:-/home/user/tc/full}"); Q=${RTC_QJS_HOST:-$O/../qjs-host}
export PATH=/opt/node24/bin:$PATH CARGO_TARGET_DIR=$O/target

export NODE_PATH=$O/node_modules
node $F/constants.cjs /usr/include/GL/glcorearb.h $O/glconst.inc
sh $F/ui/vendor.sh
(cd $F/ui && cargo +nightly-2027-01-01 build --release 2>&1 | grep -E "^(error|warning: unused)|-->" || true)
$O/node_modules/.bin/esbuild $F/web/index.js --bundle --platform=browser --format=iife --outfile=$O/run/web.js --log-level=warning
$O/node_modules/.bin/esbuild $F/web/worker.js --bundle --platform=browser --format=iife --outfile=$O/run/worker-web.js --log-level=warning
$O/node_modules/.bin/esbuild $F/../parity/runtime/host.js --bundle --platform=browser --format=iife --outfile=$O/run/node-host.cjs --log-level=warning
(cd $O/run && node $F/prepare.cjs $W && { [ -s cache/bake.json ] || { cp $F/capture.cjs . && node capture.cjs $W | tail -2 && node $F/prepare.cjs $W; }; })
WASM='-DWASM_RT_USE_MMAP=0 -DWASM_RT_MEMCHECK_BOUNDS_CHECK=1 -DWASM_RT_TRAP_HANDLER=wasmTrap -DWASM_RT_MAX_CALL_STACK_DEPTH=2000'
if [ ! -s $O/wasm/libwasm.a ]||[ $F/wasm.cjs -nt $O/wasm/libwasm.a ]; then rm -rf $O/wasm;node $F/wasm.cjs $W $O/wasm;(cd $O/wasm;ls *.c|xargs -P4 -I{} gcc -O2 -w $WASM -c {});ar rcs $O/wasm/libwasm.a $O/wasm/*.o; fi
sh $F/opus.sh $O/opus-host cc
g++ -O2 $WASM -I$O/wasm -g -std=c++20 -DHOST -Wall -Wno-unused-variable -Wno-misleading-indentation -I$F/src -I$O -I$Q -I$O/sound/opus/include -I$O/sound/minimp3 $F/src/*.cpp $Q/libquickjs.a $O/opus-host/libopus.a $O/wasm/libwasm.a $O/target/release/libcounty_ui.a -lz -ldl -lpthread -lm -l:libEGL.so.1 -l:libGL.so.1 -o ${OUT:-$O/county}
