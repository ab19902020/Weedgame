// SC(name): plays a scene without drawing and lists tables that changed silently and objects standing in the wrong place
const g=GC;window.__stale=()=>{// stale: every object below a resting group must stand where a full recalculation would put it
const M=__ev('zt');const bad={};let n=0;const w=(o,pm,rest)=>{const loc=o.matrixAutoUpdate?new M().compose(o.position,o.quaternion,o.scale):o.matrix;const m=new M().multiplyMatrices(pm,loc);n++;
if(rest||1){const a=m.elements,b=o.matrixWorld.elements;let d=0;for(let i=0;i<16;i++)d=Math.max(d,Math.abs(a[i]-b[i]));let v=true;for(let p=o;p;p=p.parent)if(!p.visible){v=false;break}if(d>.002&&v){let p=o;while(p.parent&&p.parent!==GC.scene)p=p.parent;const k=(o.name||o.type)+'<'+(o.parent?.name||o.parent?.type)+' in '+(p.name||p.type)+'#'+p.id+' z'+p.z62+' d'+d.toFixed(3);bad[k]=(bad[k]||0)+1}}
for(const c of o.children)w(c,m,rest||c.z62===2)};
w(GC.scene,new M(),false);return n+' objects, stale and visible: '+JSON.stringify(bad)
};
window.SCR=async(n,each)=>{for(let i=0;i<n;i++){each&&each(i);MY(1/60,true);if(i%10===0)DIRTY();if(i%15===0)await PF.wait(0)}};
window.SCERR=[];const oe=console.error;console.error=(...a)=>{SCERR.push(a.map(x=>x?.stack||String(x)).join(' ').slice(0,300));oe(...a)};
const stale=()=>__stale();
window.SC=async name=>{const m=g.brothers.me;window.NOSUB=1;m.hp=100;SCERR.length=0;const hp=()=>{m.hp=100};
 if(name==='rain'||name==='snow'){g.world.force(name);for(let i=0;i<10;i++){g.world.s.seg.blend=.01;MY(1/20,true)}await SCR(200,i=>{hp();g.input.keys.add('KeyW')});g.input.keys.delete('KeyW');}
 else if(name==='shoot'){g.world.force('clear');const C=g.combat;const k=Object.keys(C.arsenal||{}).length;C.give?.('smg',200);C.select?.('smg');await SCR(200,i=>{hp();const s=C.s[g.brothers.active];s&&(s.aim=1);try{C.fire?.(g.brothers.active)}catch(e){SCERR.push('fire '+e.message)}})}
 else if(name==='swarm'||name==='start'){g.outbreak.act(name);await SCR(420,hp)}
 else if(name==='leave'){g.outbreak.act('leave');await SCR(60,hp)}
 else if(name.startsWith("bus:")){g.outbreak.act(name);for(let i=0;i<900&&!(g.fight28?.p&&(g.fight28.ready||i>300));i++){MY(1/30,true);await PF.wait(10)}await SCR(400,()=>{const p=g.fight28?.p;p&&(p.hp=100)});SCERR.unshift("[bus] foes "+(g.fight28?.live?.length)+" round "+(g.fight28?.n??g.fight28?.round)+" "+g.fight28?.constructor.name)}
 else await SCR(200,hp);
 if(name.startsWith("bus:")){}const r=name+': '+DIRTYR()+'\n   '+stale()+(SCERR.length?'\n   ERR '+SCERR.slice(0,3).join(' // '):'')+' zombies '+g.peds.list.filter(p=>p.infected&&!p.dead).length+' mode '+(g.outbreak.mode||g.outbreak.active);return r};return 1
