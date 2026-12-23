window.Q=window.Q||{};
Q.wait=async(f,ms=30000)=>{const t=performance.now();while(!f()&&performance.now()-t<ms)await new Promise(r=>setTimeout(r,120));return Math.round(performance.now()-t)};
Q.frames=async(n,ms=30000)=>{const f=GC.frame;return Q.wait(()=>GC.frame>=f+n,ms)};
Q.near=(r=140)=>{const m=GC.brothers.me;for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const k=`${Math.floor((m.x+dx*r)/256)}_${Math.floor((m.z+dz*r)/256)}`;if(GC.tiles.pending.has?.(k))return false}return true};
Q.go=async(x,z,h=0)=>{GC.teleport(x,z,h);await Q.frames(2);await Q.wait(()=>!GC._needGround&&Q.near(),40000);await Q.frames(2)};
// free camera: overrides the camera right before render
Q.cam=(p,t,fov)=>{Q._c=p?{p,t,fov}:null;if(!Q._h){Q._h=1;const R=GC.renderer;const up=GC.camera.updateMatrixWorld.bind(GC.camera);
 for(const k of ['post']){} const o=R.render.bind(R);R.render=(s,c)=>{Q.ap(c);return o(s,c)};if(GC.post?.render){const pr=GC.post.render.bind(GC.post);GC.post.render=(...a)=>{Q.ap(GC.camera);return pr(...a)}}}};
Q.ap=c=>{if(!Q._c||!c.isPerspectiveCamera||c!==GC.camera)return;if(Q._all!==false)for(const t of GC.tiles.tiles.values())if(t.group){t.group.visible=true;if(t.lod===0)for(const c of t.group.children)if(!c.visible&&c.material!==GC.tiles.mats.building)c.visible=true}c.position.set(...Q._c.p);c.lookAt(...Q._c.t);if(Q._c.fov&&c.fov!==Q._c.fov){c.fov=Q._c.fov;c.updateProjectionMatrix()}c.updateMatrixWorld(true)};
Q.hud=v=>{document.getElementById('hud').style.visibility=v?'':'hidden'};
Q.info=()=>{const m=GC.brothers.me;return{x:+m.x.toFixed(1),y:+m.y.toFixed(1),z:+m.z.toFixed(1),h:m.heading,road:GC.roadName?.(m.x,m.z),f:GC.frame,i:GC.perf.info()}};

// drawing off (drives and other tests that need no picture): Q.off(true)
Q.off=v=>{Q._off=v;if(Q._o)return;Q._o=1;const R=GC.renderer,o=R.render.bind(R);R.render=(...a)=>Q._off?undefined:o(...a);if(GC.post?.render){const p=GC.post.render.bind(GC.post);GC.post.render=(...a)=>Q._off?undefined:p(...a)}};
