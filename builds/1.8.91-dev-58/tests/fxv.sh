#!/bin/bash
# fxv.sh NAME 'sed script': rebuild only the effects class with a change and photograph still flashes
cd "$(dirname "$0")"; node -e '
const fs=require("fs");let s=fs.readFileSync("../dev56/src/stage58.js","utf8");const i=s.indexOf("class Fx58{");const sd=(s+fs.readFileSync("../dev56/src/zed58.js","utf8")).match(/const sm58=[^;]*;/)[0];s=s.slice(i);if(process.argv[1]){const[a,b]=process.argv[1].split("=>>");if(!s.includes(a))throw "no "+a;s=s.replace(a,b)}
fs.writeFileSync("/tmp/claude-0/fxv.js","__ev("+JSON.stringify(sd+"window.Fx9="+s)+");WK.S.scene.remove(WK.S.fx.m,WK.S.fx.sm);WK.S.fx=new Fx9(WK.S);"+fs.readFileSync("fl.js","utf8"))' "$2"
curl -s --max-time 100 --data-binary @/tmp/claude-0/fxv.js 127.0.0.1:8095/eval | cut -c1-300; ./ev.sh 8095 shot fxv_$1; curl -s 127.0.0.1:8095/log | grep -v '^ *at ' | sort | uniq -c | tail -4 | cut -c1-600
