// a kart or motocross race on every new track, the game's own driver in my seat: LST, KIND, MAXT, MS
const g=GC,R=g.racing,m=g.brothers.me,D=g.carDyn,out=[];g.renderer.setAnimationLoop(null);g.wanted.level=0;
if(!window._od){window._od=D.drive.bind(D);D.drive=(v,t,c)=>_od(v,t,R.race?.state==='racing'&&v===R.race.me.v&&R.race.me.done==null?(R.ai(R.race.me)||c):c)}
for(const id of LST){if(R.race)R.end('done');const w=g.brothers.vehicleOf(m);w&&g.traffic.remove(w);m.vehicle=null;m.inside=null;let t0=performance.now();
 if(KIND==='kart')g.karting.quick(id);else R.quickStart(id,'dirtbike');while(!R.race&&performance.now()-t0<25000){MY(1/30,false);await PF.wait(6)}
 const s=R.race;if(!s){out.push(id+' did not start '+m.x.toFixed(0)+','+m.z.toFixed(0));continue}const V=s.V,M=s.me;Object.assign(M,{grip:1.02,skill:1.03,brakeG:.9,aggr:.6,slip:0,formP:0,formW:.1,pace:1,lat:0,latT:0});
 let still=0,resets=0,off=0,n=0,low=9,hi=-9,air=0;t0=performance.now();const where={};
 while(R.race===s&&s.state!=='finished'&&s.t<MAXT&&performance.now()-t0<MS){MY(1/30,false);if(++n%6===0)await PF.wait(1);const v=M.v;if(s.state!=='racing')continue;const sp=Math.abs(v.sp||0);still=sp<.8?still+1/30:0;if(still>4){resets++;(where[M.i]||=0);where[M.i]++;R.resetCar();still=0}if((M.off||0)>V.HW[M.i]+1)off++;const dy=v.y-V.Y[M.i];low=Math.min(low,dy);hi=Math.max(hi,dy)}
 out.push(`${id}: ${s.state} ${s.t.toFixed(0)}s place ${s.result?.place??'-'} my lap ${M.lap}/${V.laps} ${(M.i/V.n*100).toFixed(0)}% resets ${resets} ${JSON.stringify(where)} off ${(off/30).toFixed(1)}s height ${low.toFixed(2)}..${hi.toFixed(2)} | ${s.racers.filter(q=>!q.player).map(q=>q.done!=null?q.done.toFixed(0)+'s':q.dnf?'dnf':(q.lap+q.i/V.n).toFixed(2)+(q.unstuck?'u'+q.unstuck:'')).join(' ')}`);window.PROG=out.slice();R.end('done');for(let i=0;i<6;i++)MY(1/30,false)}
return out.concat(AR.err.slice(0,5))
