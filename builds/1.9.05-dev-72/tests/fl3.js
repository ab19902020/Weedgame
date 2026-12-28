// fl3: window.JP=[x,y,z,heading deg] puts the plane there; loads streets and the air city; window.VF pictures as in fl2; VF name 'cam' = the game's own camera
window.RES=null;const F=GC.flight,S=F.st,L=[],T0=performance.now();if(window.HR!==undefined)GC.world.s.t=HR*3600;const[X0,Y0,Z0,D0]=window.JP,h=D0*Math.PI/180;
const set=()=>{S.p.set(X0,Y0,Z0);S.q.setFromAxisAngle(new S.p.constructor(0,1,0),-h);S.v?.set?.(Math.cos(h)*(S.v.length()||90),0,Math.sin(h)*(S.v.length()||90))};
set();for(let i=0;i<14;i++){Q.fly(.05,Q.up(4));set()}
for(let i=0;i<900&&performance.now()-T0<22000;i++){MY(1/30,false);set();for(const q of GC.cityFar.L){const a=q.a;if(a?.it&&q.d8<1500)a.step(30)}await PF.wait(12);const T=GC.tiles;if(i>25&&!T.pending.size&&!T.ready?.length&&!GC.cityFar.L.some(q=>q.a?.it&&q.d8<1500))break}
for(let i=0;i<6;i++){MY(1/30,false);set()}
L.push('ready '+(performance.now()-T0|0),[GC.tiles.tiles.size,GC.tiles.airFade.toFixed(2),__ev('Z').airK.value.toFixed(2)].join());
const p=S.p,X=Math.cos(h),Z8=Math.sin(h);let first=1;for(const[nm,b,u,s,a,d,f]of window.VF){const e=[p.x-X*b-Z8*s,p.y+u,p.z-Z8*b+X*s],t=[p.x+X*a,p.y-d,p.z+Z8*a];TR.cam=()=>({e,a:t,fov:f});if(first){first=0;await TR.pic('zz0',1)}await TR.pic(nm,1);set()}
TR.F=TR.F.filter(q=>(q.n||q.name||q[0])!=='zz0');L.push((performance.now()-T0|0)+' ms');window.RES=JSON.stringify(L);return window.RES;
