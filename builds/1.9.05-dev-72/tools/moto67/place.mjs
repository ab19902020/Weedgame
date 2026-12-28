// jump placer: for each straight a recipe; each piece is sized from its speed, then spaced so the lip has its run-up
import {centreline,curvature,jumpParts,jumpWindow,featureH} from './src/motoTracks.js';import {T67} from './tracks67.mjs';import {JUMP_ASSIST} from './src/mxTricks.js';import fs from 'fs';
const t=(h,v)=>({type:'table',h,lip:.44,land:.36,v}),d=(h,v,h2=+(h+.5).toFixed(2))=>({type:'double',h,h2,lip:h>=2.6?.49:.47,land:.37,v}),st=(h,h2,v)=>({type:'step',h,h2,lip:.47,v,top:4}),w=(n,h=.48)=>({type:'whoops',n,h,len:+(n*3.35).toFixed(1)}),r=(n,h=.55)=>({type:'rollers',n,h,len:n*5}),m=(h=.9,len=13)=>({type:'mound',h,len}),lg=()=>({type:'log',len:.9,h:.38,prop:'log'});
// [first s, last s, features...]: g(n) = a gap of n metres before the next one
const R={
 docklands:[[18,120,t(1.7,14),d(2.3,14.5)],[154,251,d(2.7,16),w(5,.5)],[285,382,d(2.2,14.5),st(1.3,2.3,14)],[416,548,t(1.7,14.5),d(2.5,15.5)],[560,646,d(2.3,15)]],
 cottonmill:[[20,125,d(2.2,14),t(1.8,15)],[140,208,d(2.4,15)],[237,278,w(7,.46)],[318,361,r(6,.7)],[368,448,d(2.6,15.5)],[480,522,m(1,14)],[549,594,t(1.2,12.5)]],
 merseysands:[[20,118,r(4,.8),d(2.1,14.5)],[146,247,t(1.9,15.5),r(5,.75)],[290,376,m(1.1,15),d(2.2,14.5)],[409,516,w(7,.55),d(2.6,15.5)],[522,594,t(1.8,15)]],
 thedowns:[[50,203,r(4,.5),t(1.8,16),d(2.3,16.5)],[214,366,lg(),st(1.2,2.1,14),d(2.2,15.5)],[384,522,t(1.6,15),w(7,.45)],[540,657,d(2.4,16),r(4,.55)],[664,772,m(1,14),t(1.7,15)],[888,937,lg()]],
};
let bad=0;const out={};
for(const [id,L] of Object.entries(R)){const T=T67[id],{rows,L:len}=centreline(T,1),n=rows.length;const F=[];
 const kv=s=>Math.abs(curvature(rows,((Math.round(s)%n)+n)%n,4));
 for(const [a,b,...fs] of L){let s=a;const items=fs.map(f=>{const g={...f};if(g.v)g.len=Math.ceil(jumpParts(g).len*10)/10;return g});
  const tot=items.reduce((q,f)=>q+f.len,0);
  // the run each jump needs from the bend (or bumps) before it: 17 m to its lip
  const need=items.map((f,i)=>{if(!f.v)return i?2:1;const up=jumpParts(f).up;const prev=items[i-1];return i===0?Math.max(1,17-up):(prev.type==='whoops'||prev.type==='mound')?Math.max(3,17-up):Math.max(3,9-up*.3)});
  const spare=b-a-tot-need.reduce((x,y)=>x+y,0);
  if(spare<0){console.log(id,a,b,'does not fit by',(-spare).toFixed(1));bad++}
  // share the spare: most of it between the pieces, some at the end
  const share=Math.max(0,spare)/(items.length+1);
  items.forEach((f,i)=>{s+=need[i]+Math.min(share,i?14:9);f.s=Math.round(s);if(f.s<s-.5)f.s++;s=f.s+f.len;F.push(f)});
  if(s>b+.5){console.log(id,a,b,'runs past',s.toFixed(1));bad++}
 }
 let end=-1;for(const f of F){if(f.s<end+1.5){console.log(id,f.type,f.s,'overlap');bad++}end=f.s+f.len;if(!f.v)continue;const p=jumpParts(f);
  for(let s=Math.floor(f.s);s<=end;s++)if(kv(s)>=1/19){console.log(id,f.type,f.s,'bend at',s,(1/kv(s)).toFixed(0));bad++;break}
  const w0=jumpWindow(f,0),w1=jumpWindow(f,JUMP_ASSIST);if(!(w0[0]<=f.v&&w0[1]>=f.v)||!(w1[0]<=f.v*.9&&w1[1]>=f.v*1.1)){console.log(id,f.type,f.s,'window',w0,w1,f.v);bad++}
  if(f.type==='double'&&p.gap<10){console.log(id,'gap',p.gap);bad++}
  const lip=f.s+p.up;let s=Math.floor(f.s);while(s>f.s-80&&kv(s)<1/19)s--;const from=Math.max(s,...F.filter(g=>(g.type==='whoops'||g.type==='mound')&&g.s+g.len<=f.s&&g.s+g.len>f.s-80).map(g=>g.s+g.len));if(lip-from<15){console.log(id,f.type,f.s,'run-up',(lip-from).toFixed(1));bad++}}
 T.features=F;out[id]=T;console.log(id,len.toFixed(0),F.map(f=>f.type+'@'+f.s+'+'+f.len+(f.v?' v'+f.v+' gap'+(jumpParts(f).gap||jumpParts(f).top).toFixed(0):'')).join(', '))}
fs.writeFileSync('tracks67.json',JSON.stringify(out));console.log('bad',bad);
