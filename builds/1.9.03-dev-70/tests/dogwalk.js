// a dog on a lead with its owner; also what lives here
await TR.go(AT[0],AT[1],9000);TR.hour(14);AR.F=TR.F=[];TR.S=1;TR.scale(1);const W=GC.wildlife;if(W._d0)W.draw=W._d0;
const v0=W.camInfo.visible;W.camInfo.visible=()=>true;const sim=W.sim,ps=GC.peds.near(AT[0],AT[1],120).filter(p=>p.id&&!p.officer&&!p.gone&&p.mode==='walk').sort((a,b)=>Math.hypot(a.x-AT[0],a.z-AT[1])-Math.hypot(b.x-AT[0],b.z-AT[1]));
let n=0,ds=[];for(const p of ps.slice(0,6)){const d=sim.attachDog(p,false,sim.rand());if(d)ds.push([p,d]);if(ds.length>=3)break}
TR.cam=()=>{const p=ds[0]?.[1];return p?{e:[p.x+2.6,p.y+1.35,p.z+2.6],a:[p.x,p.y+.55,p.z],fov:48}:null};
for(let i=0;i<50;i++){MY(1/20,false);await PF.wait(4)}
for(let k=0;k<ds.length;k++){const[o,d]=ds[k];TR.cam=()=>({e:[d.x+2.4,d.y+1.3,d.z+2.6],a:[(d.x+o.x)/2,d.y+.7,(d.z+o.z)/2],fov:50});for(let i=0;i<16;i++){MY(1/20,false);await PF.wait(20)}await TR.pic('dog'+k,1)}
TR.cam=null;W.camInfo.visible=v0;const c={};for(const a of sim.list)c[a.key]=(c[a.key]||0)+1;return JSON.stringify([ps.length,ds.length,ds.map(([o,d])=>[d.model||d.key,d.breed,Math.hypot(o.x-d.x,o.z-d.z).toFixed(1),(d.y-GC.tiles.ground(d.x,d.z)).toFixed(2)]),c])
