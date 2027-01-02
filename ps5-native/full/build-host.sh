set -e
F=/home/user/ab19902020/weedgame/ps5-native/full; W=/home/user/ab19902020/weedgame/game/www; O=/home/user/tc/full; Q=/home/user/tc/qjs-host
export PATH=/opt/node24/bin:$PATH CARGO_TARGET_DIR=$O/target

export NODE_PATH=$O/node_modules
node $F/constants.cjs /usr/include/GL/glcorearb.h $O/glconst.inc
sh $F/ui/vendor.sh
(cd $F/ui && cargo +nightly-2027-01-01 build --release 2>&1 | grep -E "^(error|warning: unused)|-->" || true)
$O/node_modules/.bin/esbuild $F/web/index.js --bundle --platform=browser --format=iife --outfile=$O/run/web.js --log-level=warning
$O/node_modules/.bin/esbuild $F/web/worker.js --bundle --platform=browser --format=iife --outfile=$O/run/worker-web.js --log-level=warning
$O/node_modules/.bin/esbuild $F/../parity/runtime/host.js --bundle --platform=browser --format=iife --outfile=$O/run/node-host.cjs --log-level=warning
(cd $O/run && node $F/prepare.cjs $W && { [ -s cache/bake.json ] || (cp $F/capture.cjs . && node capture.cjs $W | tail -2); })
g++ -O2 -g -std=c++20 -DHOST -Wall -Wno-unused-variable -Wno-misleading-indentation -I$F/src -I$O -I$Q $F/src/*.cpp $Q/libquickjs.a $O/target/release/libcounty_ui.a -lz -ldl -lpthread -lm -l:libEGL.so.1 -l:libGL.so.1 -o $O/county
