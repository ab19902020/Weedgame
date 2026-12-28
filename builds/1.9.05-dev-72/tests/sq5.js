GC.world.s.t=(window.HR??14)*3600;const F=GC.flight,S=F.st,p=S.p,set=()=>{p.set(-8850,310,-8371);S.q.setFromAxisAngle(new p.constructor(0,1,0),0);S.v.set(90,0,0)};TR.F=[];const T0=performance.now();
for(let i=0;i<500&&performance.now()-T0<25000;i++){set();MY(1/30,false);for(const q of GC.cityFar.L){const a=q.a;if(a?.it&&q.d8<1500)a.step(30)}await PF.wait(15);if(i>60&&!GC.tiles.pending.size&&!GC.tiles.ready?.length)break}
const e=[-8700,372,-8371],a=[-9150,190,-8371];TR.cam=()=>({e,a,fov:60});const P=async(n)=>{set();await TR.pic(n,2)};await P('all '+GC.tiles.tiles.size);
const by={};for(const t of GC.tiles.tiles.values())t.group.traverse(m=>{if(m.isMesh){const k=Object.keys(GC.tiles.mats).find(k=>GC.tiles.mats[k]===m.material)||m.name||'x';(by[k]||=[]).push(m)}});
for(const k of ['water','terrain']){const L=by[k]||[];for(const m of L)m.visible=false;await P('no '+k+' '+L.length);for(const m of L)m.visible=true}
for(const[k,m]of[['sea near',GC.scene.getObjectByName('sea near')]]){const v=m.material.visible;m.material.visible=false;await P('no '+k);m.material.visible=v}
return JSON.stringify([GC.tiles.airFade,Object.keys(by).map(k=>k+by[k].length),[...GC.tiles.tiles.keys()].slice(0,20)])
