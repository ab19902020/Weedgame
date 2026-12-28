// IDS: races driven by the game's own driver in my car, without drawing: who comes home, crashes, resets, traffic and police about
const g=GC,R=g.racing,m=g.brothers.me,D=g.carDyn;g.renderer.setAnimationLoop(null);m.vehicle=null;
if(!window._od){window._od=D.drive.bind(D);D.drive=(v,t,c)=>_od(v,t,R.race?.state==='racing'&&v===R.race.me.v&&R.race.me.done==null?(R.ai(R.race.me)||c):c)}
if(!g._hw){g._hw=g.world.hours.bind(g.world);}if(typeof HOUR!=='undefined')g.world.hours=()=>HOUR;
while(R.city62!==99){R.update(.016)}
const out=[];window.PROG=[];
for(const id of IDS){const V=R.find(id);if(!V){out.push(id+' missing');continue}
 if(R.race)R.end('done');g.wanted.clear?.();g.wanted.level=0;g.teleport(V.X[V.start],V.Z[V.start]);let t0=performance.now();while((g.tiles.pending.size||performance.now()-t0<1500)&&performance.now()-t0<15000){MY(1/30,false);await PF.wait(4)}
 if(m.vehicle){const v=g.brothers.vehicleOf(m);v&&g.traffic.remove(v);m.vehicle=null}
 R.quickStart(id,'porsche911');t0=performance.now();while(!R.race&&performance.now()-t0<20000){MY(1/30,false);await PF.wait(5)}
 const s=R.race;if(!s){out.push(id+' did not start');continue}
 const M=s.me;Object.assign(M,{grip:1.04,skill:1.06,brakeG:.95,aggr:.6,slip:0,formP:0,formW:.1,pace:1,lat:0,latT:0});const pots=[s.pot67?.all||0,s.heat67?Math.round(s.heat67.at):'-'];
 let tr=0,pol=0,stuck=0,resets=0,off=0,n=0,wl=0,cars=0;const y0=m.cash;t0=performance.now();let lastS=0,still=0,hitN=0;const dress=!!R.dr62;
 while(R.race===s&&s.state!=='finished'&&s.t<(typeof MAXT==='undefined'?420:MAXT)&&performance.now()-t0<(typeof MS==='undefined'?55000:MS)){MY(1/30,false);if(n%8===0){let w=0;while(g.tiles.pending.size&&w++<400)await PF.wait(3)}n++;const v=M.v;
  if(s.state==='racing'){const sp=Math.abs(v.sp||0);still=sp<1.2?still+1/30:0;if(still>4){(window.JAM||=[]).length<14&&JAM.push([s.t.toFixed(0),M.i,'off',(M.off||0).toFixed(1),'hw',V.HW[M.i].toFixed(1),(V.RX?.[M.i]||0).toFixed(1),(V.X[M.i]|0)+','+(V.Z[M.i]|0),...g.traffic.list.filter(q=>q!==v&&!q.hidden&&Math.hypot(q.x-v.x,q.z-v.z)<12).map(q=>{const c=Math.cos(v.heading),k=Math.sin(v.heading),x=q.x-v.x,z=q.z-v.z;return `${q.kind[0]}${q.parked?'P':''}${q.crashed?'C':''}${q.brokenDown?'B':''}${q.burnt?'X':''} a${(x*c+z*k).toFixed(1)} b${(-x*k+z*c).toFixed(1)} v${(q.v||q.sp||0).toFixed(1)} jam${(q.jam67||0).toFixed(1)}`})].join(' '));R.resetCar();resets++;still=0}if((M.off||0)>8)off++;if(n%30===0){tr=Math.max(tr,g.traffic.list.filter(q=>q.kind==='traffic'&&!q.parked&&!q.hidden&&Math.hypot(q.x-v.x,q.z-v.z)<220).length);pol=Math.max(pol,g.traffic.list.filter(q=>q.kind==='police'&&!q.hidden&&Math.hypot(q.x-v.x,q.z-v.z)<250).length);wl=Math.max(wl,g.wanted.level)}}
  if(n%200===0)await PF.wait(0)}
 out.push(`${id}: ${s.state} t ${s.t.toFixed(0)}s place ${s.result?.place??'-'} prize ${s.result?.prize??'-'} pot ${pots} lap ${M.lap}/${V.laps} at ${(M.i/V.n*100).toFixed(0)}% resets ${resets} off ${(off/30).toFixed(1)}s traffic near ${tr} police ${pol} stars ${wl} walls ${dress} | ${s.racers.filter(q=>!q.player).map(q=>`${q.model} ${q.done!=null?q.done.toFixed(0)+'s':q.dnf?'dnf':(q.lap+'.'+(q.i/V.n*100).toFixed(0))}`).join(', ')} | avg speed me ${((M.lap*V.total+V.S[M.i]-V.S[V.start])/Math.max(1,s.t)).toFixed(1)} rivals ${(s.racers.filter(q=>!q.player).map(q=>((q.lap*(q.line||V).total+(q.line||V).S[q.i]-(q.line||V).S[(q.line||V).start||0])/Math.max(1,q.done??s.t)).toFixed(1))).join(' ')} | wall time ${((performance.now()-t0)/1000).toFixed(0)}s`);window.PROG=out.slice();R.end('done')}
return out.concat(AR.err.slice(0,4))
