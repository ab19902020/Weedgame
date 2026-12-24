// Q.dzStart(mode, area): a plane-drop match at once
Q.dzStart=async(mode='solo',area='Soho',pre=0)=>{const R=GC.royale;if(R.active)R.end();GC.wanted.level=0;const b=GC.brothers,v=b.vehicleOf(b.me);if(v)b.toggleVehicle(v);const r=await R.start(mode,area,{preload:pre});return [r,R.state,R.arena?.name,R.arena?.x|0,R.arena?.z|0].join()};
// Q.adv(sec): run the drop match forward without drawing
Q.adv=(s,dt=1/30)=>{const G=GC,R=G.royale;for(let t=0;t<s&&R.active;t+=dt){G.time+=dt;if(R.state==='drop'&&G.parachute.state)G.parachute.control(dt,G.input);R.update(dt)}return R.state+' '+R.t.toFixed(1)};
// Q.pause(on): stop drawing altogether, so a page that waits costs nothing
Q.pause=v=>{const R=GC.renderer;if(v){Q._lp=R.getAnimationLoop();R.setAnimationLoop(null)}else if(Q._lp){R.setAnimationLoop(Q._lp);Q._lp=null}return !!v};
