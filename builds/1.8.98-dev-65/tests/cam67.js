// trailer camera: TR.cam = fn(dt)->{e:[x,y,z],a:[x,y,z],fov,roll} replaces the game's own camera just before the frame is drawn. TR.frame(dt) steps and draws one frame
const g=GC;g.renderer.setAnimationLoop(null);window.TR={cam:null,F:[]};const T=TR;
{g.transit._tr0=g.transit._tr0||g.transit.syncCabins.bind(g.transit);g.transit.syncCabins=function(dt){g.transit._tr0(dt);window.TR.set?.(dt)}}
T.set=dt=>{if(!T.cam)return;const o=T.cam(dt);if(!o)return;const c=g.camera;c.position.set(...o.e);c.up.set(0,1,0);c.lookAt(...o.a);if(o.roll)c.rotateZ(o.roll);if(o.fov&&Math.abs(c.fov-o.fov)>.01){c.fov=o.fov;c.updateProjectionMatrix()}c.updateMatrixWorld(true)};
T.frame=async(dt=1/30)=>{window.NOR=0;window.NOSUB=0;MY(dt,true);await DEV.queue.onSubmittedWorkDone();window.NOR=1};
T.hour=async h=>{if(g._hw){g.world.hours=g._hw;g._hw=null}g.world.setHour(h);g._hw=g.world.hours.bind(g.world);g.world.hours=()=>h;for(let i=0;i<4;i++)MY(1/60,false);if(g.skyBake){g.skyBake.update(0,true);while(g.ibl&&g.ibl.stage!=='idle')g.ibl.update(0);g.ibl?.update(0,true)}};g.Q.set?.('fixedres','1');T.scale=s=>{g.post.setScale?.(s)};
T.pic=async(name,n=2)=>{for(let i=0;i<n;i++)await T.frame(1/60);T.F.push([name,await GRAB()])};
T.go=async(x,z,ms=20000)=>{const m=g.brothers.me,v=g.brothers.vehicleOf(m);v&&g.traffic.remove(v);m.vehicle=null;m.inside=null;g.teleport(x,z);let q=0;const t0=performance.now();while(performance.now()-t0<ms){MY(1/30,false);await PF.wait(8);if(!g.tiles.pending.size&&++q>30)break}return Math.round(performance.now()-t0)};
return 1
