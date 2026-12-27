#!/bin/bash
# lab.sh OUT "who list js" "hats js" "views js" [scale w]
cd "$(dirname "$0")"; T=110 ./mk.sh 9374 "return await lab.run($2,$3,$4)" | cut -c1-600; T=60 ./mk.sh 9374 "RUN: const u=await p.evaluate(()=>window.OUT); if(!u)return 'none'; fs.writeFileSync('/tmp/claude-0/s/402911906921/scratchpad/shots/$1.jpg',Buffer.from(u.split(',')[1],'base64')); return u.length"; ./mk.sh 9374 LOG | tail -4 | cut -c1-500
