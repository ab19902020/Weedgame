#!/bin/bash
# zdev.sh 'js' : load the zombie game's sources into the running test page (no rebuild), then run js there
cd "$(dirname "$0")"; node -e '
const fs=require("fs"),S="../dev56/src/";let c=["zed58.js","stage58.js","works58.js"].filter(f=>fs.existsSync(S+f)).map(f=>fs.readFileSync(S+f,"utf8")).join("\n").replace(/\+"\.webp"\)/g,"+\".webp?"+Date.now()+"\")").replace(/"(works\.json|works\.bin|works_p\.bin)"/g,"\"$1?"+Date.now()+"\"");c+="\n;Object.assign(window,{Zed58,Stage58,Fx58,zload58"+(c.includes("class Works58")?",Works58":"")+"});";
fs.writeFileSync("/tmp/claude-0/zdev"+(process.env.C||8095)+".js","__ev("+JSON.stringify(c)+");"+process.argv[1])' "$1"
curl -s --max-time 170 --data-binary @/tmp/claude-0/zdev${C:-8095}.js 127.0.0.1:${C:-8095}/eval | cut -c1-1500; echo
