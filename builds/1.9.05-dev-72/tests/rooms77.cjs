const fs=require('fs');const R=require('path').resolve(__dirname,'..'),G=R+'/../../game/www/'; // which room does every known shop name get? node tests/rooms77.cjs
const src=fs.readFileSync(R+'/src/shopin77.js','utf8');const {kind77,KIN77}=new Function(src+';return{kind77,KIN77}')();
const W=fs.readFileSync(G+'worker.js','utf8');const i=W.indexOf('var Cs=[['),j=W.indexOf(']];',i);const Cs=[...W.slice(i,W.indexOf(',xn=',i)).matchAll(/\["((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)"/g)].map(m=>[m[1],m[2],eval('"'+m[3]+'"')]);
const nm=k=>k===0?'(none)':k<5?['shelves','cafe','burger','pub'][k-1]:KIN77[k-5];
const by={};for(const c of Cs){const k=nm(kind77({id:200,label:c[2]},999));(by[k]??=[]).push(c[2])}
const m=W.match(/TRA57=("[^"]*"|\[[^\]]*\]|'[^']*')/);const tr=m?(m[1][0]==='['?eval(m[1]):eval(m[1]).split(/[|,]/)):[];
for(const t of tr)(by[nm(kind77({id:200,label:"Smith's "+t},999))]??=[]).push('*'+t);
// what falls through: same name, eight keys give different rooms
const un=Cs.map(c=>c[2]).concat(tr.map(t=>"Smith's "+t)).filter(n=>new Set([0,1,2,3,4,5,6,7].map(k=>kind77({id:200,label:n},k))).size>1);
for(const k in by)console.log(k+':',by[k].filter(n=>!un.includes(n.replace('*',"Smith's "))).join(', '));console.log('\nNO TRADE',un.length,un.join(', '))
