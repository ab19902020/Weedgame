window.CR={};{const C=CR,g=GC,E8=__ev;g.renderer.setAnimationLoop(null);const cov=document.getElementById('gcLoad');if(cov)cov.style.display='none';g.hud.menu.close();
C.step=(n=1,dt=1/60)=>{for(let i=0;i<n;i++)E8('Myt')(dt,false)};
C.draw=()=>{const R=g.renderer;R._nodes.nodeFrame.update();if(R.info)R.info.frame=R._nodes.nodeFrame.frameId;E8('Myt')(1e-4,true)};
C.err=[];const ce=console.error;console.error=(...a)=>{C.err.push(a.map(x=>x?.stack||String(x)).join(' ').slice(0,400));ce(...a)};
C.wait=ms=>new Promise(r=>setTimeout(r,ms));
C.go=async(x,z,h=0)=>{g.teleport(x,z,h);for(let i=0;i<200;i++){C.step(1);C.draw();await C.wait(25);const m=g.brothers.me,k=(a,b)=>`${Math.floor(a/256)}_${Math.floor(b/256)}`;if(!g._needGround&&i>12&&!g.tiles.pending.has(k(m.x,m.z))&&g.tiles.tiles.has(k(m.x,m.z)))break}};
C.clear=(keep=[])=>{for(const v of[...g.traffic.list])if(!keep.includes(v)&&!v.player&&Math.hypot(v.x-g.brothers.me.x,v.z-g.brothers.me.z)<400)g.traffic.remove(v);g.peds.list.length=0;if(g.crash61)g.crash61.list.length=0};
C.car=(model,x,z,h,o={})=>{const y=g.tiles.ground(x,z)??0,v={id:'t'+Math.random().toString(36).slice(2),kind:o.kind||'parked',model,paint:o.paint??0x9a1f24,x,y,z,heading:h,parked:o.parked??true,free:true,sp:0,v:o.v||0};g.traffic.add(v);return v};
C.ped=(x,z,h=0,o={})=>{const L=E8('Es'),p={id:'cp'+Math.random().toString(36).slice(2),x,y:g.tiles.ground(x,z)??0,z,heading:h,look:L.randomLook(Math.random),speed:0,speedNow:0,mode:'scene',t:0,phase:0,alpha:1,visible:true,h:3,s:1,sideSign:1,lane:0,...o};g.peds.list.push(p);return p};
C.drive=v=>{const me=g.brothers.me;v.parked=false;v.player=true;me.vehicle=v.id;me.x=v.x;me.y=v.y;me.z=v.z};
C.cam=(p,t,fov=40)=>{C._c={p,t,fov}};const R=g.renderer,ap=c=>{const q=C._c;if(q&&c===g.camera){const p=typeof q.p==='function'?q.p():q.p,t=typeof q.t==='function'?q.t():q.t;c.position.set(...p);c.up.set(0,1,0);c.lookAt(...t);if(c.fov!==q.fov){c.fov=q.fov;c.updateProjectionMatrix()}c.updateMatrixWorld()}};
const o=R.render.bind(R);R.render=(s,c)=>{ap(c);return o(s,c)};if(g.post?.render){const pr=g.post.render.bind(g.post);g.post.render=(...a)=>{ap(g.camera);return pr(...a)}}
C.sheet=(cols,rows,w=480,h=216)=>{const c=document.createElement('canvas');c.width=cols*w;c.height=rows*h;const x=c.getContext('2d');let i=0;return{c,add:(label='')=>{C.draw();x.drawImage(R.domElement,0,0,R.domElement.width,R.domElement.height,(i%cols)*w,Math.floor(i/cols)*h,w,h);x.fillStyle='#fff';x.font='14px sans-serif';x.strokeStyle='#000';x.strokeText(label,(i%cols)*w+6,Math.floor(i/cols)*h+16);x.fillText(label,(i%cols)*w+6,Math.floor(i/cols)*h+16);i++},url:()=>c.toDataURL('image/jpeg',.85)}};
document.getElementById('hud')&&(document.getElementById('hud').style.visibility='hidden')}
return 'ok'
