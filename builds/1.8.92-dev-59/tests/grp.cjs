// grp.cjs files.. : road-check hits grouped by street
const fs=require('fs');const H=process.argv.slice(2).filter(f=>fs.existsSync(f)).flatMap(f=>JSON.parse(fs.readFileSync(f)).H);const g={};for(const h of H){const k=h.kind+'|'+h.road+'|br'+h.bridge;(g[k]??=[]).push(h)}
const m=Object.entries(g).sort((a,b)=>b[1].length-a[1].length);console.log(H.length,'hits',m.length,'groups');for(const[k,v]of m.slice(0,28)){const q=v.sort((a,b)=>b.ins-a.ins)[0];console.log(v.length,k,'h',Math.min(...v.map(h=>h.h0)),Math.max(...v.map(h=>h.h1)),'at',q.x,q.z,q.key,'in',q.ins,'e',q.e)}
