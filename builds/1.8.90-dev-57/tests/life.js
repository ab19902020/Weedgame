// Q.life(kind, secs): make one street scene happen near the player and log how it goes
Q.fill=async(n=45,ms=40000)=>{await Q.wait(()=>GC.peds.list.length>=n,ms);return GC.peds.list.length};
Q.life=async(kind,secs=40,night=false)=>{const L=GC.street58,m=GC.brothers.me,log=[],errs=[];const w=console.warn;console.warn=(...a)=>{errs.push(a.map(x=>x?.stack||String(x)).join(' ').slice(0,300));w(...a)};
 for(const s of L.S)L.end(s);L.S.length=0;const T=L.t;L.t=1e9;const near=()=>GC.peds.list.filter(p=>{const d=Math.hypot(p.x-m.x,p.z-m.z);return d>3&&d<65&&L.free(p)});
 let s=null;for(let k=0;k<60&&!s;k++){L.free8=near();L.now=GC.time;const p=L.free8[Math.floor(Math.random()*L.free8.length)];if(p)L['n_'+kind](p,L.free8,night);s=L.S[0];if(!s)await new Promise(r=>setTimeout(r,150))}
 if(!s){L.t=T;console.warn=w;return{kind,none:true,free:near().length}}
 const t0=GC.time;let last='';while(GC.time-t0<secs&&L.S.includes(s)){const a=s.p[0],b=s.p[1],q=[s.k,s.at!=null?'met':'',b?Math.hypot(a.x-b.x,a.z-b.z).toFixed(1):'',s.p.map(p=>{const c=PPLst(p);return (c?.clip||'?')+(p.mode!=='scene'?'/'+p.mode:'')}).join('+'),(s.w||[]).length,s.hp?s.hp.map(x=>x.toFixed(0)).join('-'):'',s.out??''].join(' ');if(q!==last){last=q;log.push((GC.time-t0).toFixed(1)+' '+q)}await new Promise(r=>setTimeout(r,250))}
 const over=(GC.time-t0).toFixed(1),done=!L.S.includes(s);await new Promise(r=>setTimeout(r,2500));const after=s.p.map(p=>[p.mode,p.life58==null,PPLst(p)?.clip,p.gone||false,GC.peds.isRoad(p.x,p.z)]);L.t=T;console.warn=w;return{kind,over,done,log:log.slice(0,26),after,errs}};
const PPLst=p=>GC.people.c58.st.get(p);globalThis.PPLst=PPLst;
