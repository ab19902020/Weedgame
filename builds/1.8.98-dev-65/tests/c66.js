const g=GC,A=AR,m=g.brothers.me,X=m.x,Z=m.z,F=n=>__ev(n);g.peds.list.length=0;
const aim=F('aim66'),arm=F('arm66');A.T={x:X-6,y:m.y+1.3,z:Z+1};A.eye=[X+3,m.y+1.6,Z+.8];
A.ppl=()=>{const c=g.camera;c.position.set(...A.eye);c.updateMatrixWorld(true);g.people.draw(g.peds.list,c.position,160,1/60,null,null)};
const mk=(z,key,o)=>{const p=A.ped(X+8,z,Math.PI,o);arm(p,key);return p};
A.P=[mk(Z-1.6,'carbine',{officer:true,cap:true,rig:'officer'}),mk(Z,'pistol',{officer:true,cap:true,rig:'officer2'}),mk(Z+1.6,'carbine',{officer:true,cap:true,rig:'none'}),mk(Z+3.2,'pistol',{weapon:'pistol'})];
A.hold=true;A.loop=(n,f)=>{for(let i=0;i<n;i++){g.time+=1/60;for(const p of A.P){p.lastX=p.x;if(A.hold){p.pose='aim';aim(p,A.T.x,A.T.y,A.T.z)}else p.pose='idle'}f?.(i);F('tick66')(g,1/60);A.ppl()}};
A.loop(5);await A.wait(1500);A.loop(80);
return JSON.stringify([A.P.map(p=>[g.people.rigs.active.has(p.id),+p.arm66.up.toFixed(2),+(g.time-p.arm66.at).toFixed(2),!!p.arm66.obj,p.arm66.m.toArray().map(v=>+v.toFixed(2)).join()]),A.err.slice(0,3)])
