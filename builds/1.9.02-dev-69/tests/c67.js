// eight people in different moments: what a chase looks like, frozen
const g=GC,A=AR,m=g.brothers.me,X=m.x,Z=m.z,F=n=>__ev(n);g.peds.list.length=0;const aim=F('aim66'),arm=F('arm66');A.eye=[X+2,m.y+1.7,Z];A.T={x:X-14,y:m.y+1.3,z:Z};
A.ppl=()=>{const c=g.camera;c.position.set(...A.eye);c.updateMatrixWorld(true);g.people.draw(g.peds.list,c.position,160,1/60,null,null)};
const O={officer:true,cap:true};
A.P=[['carbine',{...O,rig:'officer'},{rl:.12}],['carbine',{...O,rig:'none'},{rl:.34}],['pistol',{...O,rig:'officer2'},{rl:.56}],['carbine',{...O,rig:'none'},{rl:.68}],['carbine',{...O,rig:'officer'},{lo:1}],['pistol',{...O,rig:'none'},{side:1}],['taser',{...O,rig:'officer2'},{}],['shotgun',{weapon:'pistol'},{rl:.4}],['carbine',{...O,rig:'none'},{low:1}],['pistol',{weapon:'pistol'},{lo:1}]].map(([k,o,s],i)=>{const p=A.ped(X+8,Z-6.5+i*1.45,Math.PI,o);arm(p,k);p.S=s;return p});
A.loop=(n)=>{for(let i=0;i<n;i++){g.time+=1/60;for(const p of A.P){p.lastX=p.x;p.lastZ=p.z;const s=p.S,a=p.arm66;if(!a)continue;if(s.low){p.pose='idle';p.speedNow=0}else{p.pose='aim';aim(p,A.T.x,A.T.y,A.T.z)}if(s.lo)a.lo=1;if(s.rl){a.rl=s.rl;a.rd=1e9;a.mag=0}if(s.side){const v=1.35;p.z+=((A.q=(A.q||0)+1/60)%1.6<.8?1:-1)*v/60;p.speedNow=v;p.gaitSpeed=v;p.phase=(p.phase||0)+v/60*3.6}}F('tick66')(g,1/60);A.ppl()}};
A.loop(5);await A.wait(2500);A.loop(110);
return JSON.stringify([A.P.map(p=>[p.arm66.key,g.people.rigs.active.has(p.id),+p.arm66.up.toFixed(2),+p.arm66.rl.toFixed(2),!!p.arm66.obj]),A.err.slice(0,3)])
