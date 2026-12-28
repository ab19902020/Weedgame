// tracks67.js and sites67.js from the layouts and the chosen places
import fs from 'fs';const S0='/tmp/claude-0/s/402911906921/scratchpad/';const {K67}=await import('./karts67.mjs');
const T=JSON.parse(fs.readFileSync(S0+'moto67/tracks67.json')),S=Function('return '+fs.readFileSync(S0+'moto67/out/motoSites67.js','utf8').match(/MOTO_SITES = (\{[\s\S]*\});/)[1])();
const Q={underground:{x:-5837,z:-6238.6,ylo:13.9,yhi:14.8,ang:.204,off:56.3,roadX:-5825.6,roadZ:-6293.7,street:'London Coast Road',town:'Battersea, London',estate:0},
hourglass:{x:-4116.2,z:-14941.6,ylo:23.9,yhi:25,ang:.29,off:56.2,roadX:-4100.1,roadZ:-14995.5,street:'Robert Hall Street',town:'Ordsall, Manchester',estate:0},
dockside:{x:-11817.1,z:-13763.4,ylo:17.4,yhi:20.1,ang:-2.95,off:85.3,roadX:-11833.3,roadZ:-13679.7,street:'Liverpool Coast Road',town:'Kirkdale, Liverpool',estate:0},
cliftonpark:{x:-14596.8,z:-4333.5,ylo:15.4,yhi:16.3,ang:1.88,off:94.5,roadX:-14506.8,roadZ:-4304.8,street:'Clanage Road',town:'Bower Ashton, Bristol',estate:0}};
const j=o=>JSON.stringify(o).replace(/"([a-zA-Z_]\w*)":/g,'$1:');
fs.writeFileSync(S0+'dev56/src/tracks67.js','// (1.8.98) A go-kart track and a motocross track in every city: the layouts and where they stand (used by the game and by its\n// tile worker, which keeps trees, fences and grass off them). Places found and jumps placed by the scripts in tools/city67.\nvar K67='+j(K67)+',\nQX67='+j(Q)+',\nMT67='+j(T)+',\nMS67='+j(S)+';\n');
const L=JSON.parse(fs.readFileSync(S0+'city67/sites67.json'));
fs.writeFileSync(S0+'dev56/src/sites67.js','// (1.8.98) Nightclubs, banks, jewellers and grow houses in London, Manchester, Liverpool and Bristol. Each is a real building of\n// the city (bkey, bi), with its door on the street. Ids stay the same for ever: saves know places by them.\nconst SITES67=[\n'+L.map(j).join(',\n')+'\n];\nconst FRONT67='+JSON.stringify(JSON.parse(fs.readFileSync(S0+'city67/front67.json'))).replace(/"(\d+)"/g,'$1')+';\n');
