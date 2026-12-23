#!/bin/bash
# ptab.sh : check the parody names: every rule compiles, changes its brand, and no new name is changed again
cd "$(dirname "$0")"; python3 -I - <<'P'
s=open('../game56/assets/www/worker.js').read()
i=s.index('var Cs=[["Tesco"'); k=s.index('function Ce(t)',i)
open('ptab.js','w').write(s[i:k]+';module.exports={rows:Cs,parody:ro}')
P
cat > ptest.js <<'J'
const {rows,parody}=require('./ptab.js');console.log('rules',rows.length);const E=rows.map(q=>{const o=q[3]||{};return new RegExp(o.whole?`^(?:${q[1]})$`:`(?<![\\p{L}\\p{N}&])(?:${q[1]})(?![\\p{L}\\p{N}])`,o.cs?'u':'iu')});const bad=[];
for(const r of rows){const a=r[2],h=E.findIndex(e=>e.test(a));if(h>=0)bad.push(r[0]+' -> '+a+' hit again by '+rows[h][0])}
console.log(bad.join('\n')||'every new name is stable');console.log(['ibis Liverpool Centre Albert Dock','H&M HOME','Rudy\u2019s Pizza Napoletana','Next to Nowhere Cafe','Slug and Lettuce','GoLocalExtra','H.Samuel','Revoluci\u00f3n de Cuba','Hollister','Costa','Everyman','The Office','Office'].map(parody).join(' ; '))
J
node ptest.js 2>&1 | tail -c 1500
