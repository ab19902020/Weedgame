// what Cal says in ordinary town life: the real events and states, wound on faster than the screen draws
const V=GC.calVoice,me=GC.brothers.me,E=GC.events,R=window.TVR={};window.HEARD=[];const wind=async(sec,fn)=>{for(let i=0;i<sec*10;i++){fn?.(i);V.update(.1);if(V.cur&&!V.cur.src)await new Promise(r=>setTimeout(r,40));if(V.cur?.src){try{V.cur.src.stop()}catch(e){}V.cur=null}}};
const part=async(n,sec,fn)=>{HEARD.length=0;V.cool={};V.gap=0;await wind(sec,fn);const c={};HEARD.filter(h=>h.startsWith('CAL')).forEach(h=>{const k=h.slice(4).split(':')[0];c[k]=(c[k]||0)+1});R[n]={cats:c,different:new Set(HEARD).size,total:HEARD.length,missing:HEARD.filter(h=>h.startsWith('!!')).length,say:HEARD.slice(0,3).map(h=>h.slice(4,90))}};
const sp=GC.brothers.speedNow;const D=Object.getOwnPropertyDescriptor(GC.brothers,'speedNow');Object.defineProperty(GC.brothers,'speedNow',{configurable:true,get:()=>1.4,set(){}});
Object.defineProperty(GC.brothers,'speedNow',{configurable:true,get:()=>0,set(){}});
const fake={x:me.x,z:me.z,react:{zone:'body'}};
const car0=(GC.traffic.list||[])[0]||{},car=Object.create(car0,{player:{value:true},x:{value:me.x},y:{value:me.y},z:{value:me.z}});
const W=GC.wanted,L=Object.getOwnPropertyDescriptor(W,'level');let lv=0,ph=W.phase;
Object.defineProperty(W,'level',{configurable:true,get:()=>lv,set(){}});
await part('police after him on foot, 2 minutes',120,i=>{lv=i<20?0:Math.min(4,1+(i/250|0));W.phase='active'});lv=0;
if(L)Object.defineProperty(W,'level',L);else delete W.level;
if(D)Object.defineProperty(GC.brothers,'speedNow',D);else delete GC.brothers.speedNow;
return JSON.stringify(R,null,1)
