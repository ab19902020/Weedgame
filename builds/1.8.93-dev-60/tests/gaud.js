const out=[],wt=ms=>new Promise(r=>setTimeout(r,ms)),g=GC,m=g.brothers.me;let bad0=0,n0=0;
const note=n=>{const B=WG.filter(w=>w.err);out.push([n,'shaders '+(WG.length-n0),'refused '+(B.length-bad0),B.slice(bad0).map(w=>w.label).join(',')].join(' | '));n0=WG.length;bad0=B.length};
const step=async(n,f,ms=3500)=>{try{const r=await f();if(r===false)out.push(n+' | did not start');await wt(ms)}catch(e){out.push(n+' | '+String(e).slice(0,160))}note(n)};
const off=async()=>{try{g.fight28?.leave?.()}catch{}try{if(g.outbreak?.active)g.outbreak.act('leave')}catch{}await wt(300)};
note('town '+g.quality+' '+(g.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL'));
if(PART==='town'){
 await step('explosion, blood, fire',async()=>{g.fx?.explosion?.(m.x+6,m.y,m.z);g.combat?.explode?.(m.x+8,m.y,m.z)});
 await step('first person',async()=>{g.brothers.cam.fp=true;g.firstPerson?.set?.(true)});
 for(const k of['pistol','knife','shotgun'])await step('hold '+k,async()=>{g.combat?.give?.(k);g.combat?.select?.(k)},1500);
 await step('fight at the works',async()=>{const W=__ev('Works58');g.fight28=new W(g,'story')},14000);await off();
}
if(PART==='open'){
 await step('open outbreak',async()=>{g.outbreak.act('open');for(let i=0;i<120&&!g.outbreak.bus27;i++)await wt(100);if(!g.outbreak.bus27)return false;for(let i=0;i<150&&!g.outbreak.horde58?.Z?.ready&&!g.horde58?.Z?.ready;i++)await wt(100);out.push('active '+g.outbreak.active+' '+Object.keys(g.outbreak).filter(k=>/58|59/.test(k)).join())},9000);
 await step('outbreak, level 5',async()=>{const o=g.outbreak.bus27;o.wave=5;out.push('infected '+g.peds.list.filter(p=>p.infected).length)},7000);
}
if(PART==='bus'){for(const c of(window.CIT||['liverpool']))await step('Night Bus '+c,async()=>{const L=g.fight28=new(__ev('LastBus58'))(g,c);for(let i=0;i<220&&!L.ready&&!L.closed;i++)await wt(100);out.push(c+' ready '+L.ready+' zombies '+L.zk.join(','));const p=L.p;let i=0;for(const k of L.zk)L.Z.spawn(k,p.x-Math.sin(p.yaw)*4+i++*.4,p.y,p.z-Math.cos(p.yaw)*4,p.yaw);await wt(2500);L.leave()},300)}
return JSON.stringify({out,uncaptured:[...new Set(GERR)].filter(e=>!/^(PIPE|ASYNC)/.test(e)).slice(0,5).map(e=>e.slice(0,200)),errors:[...new Set(AE)].slice(0,5),pipe:PIPE},null,1)
