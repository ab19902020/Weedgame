// dr92: a drone race flown along the course line; checks rings and gate bonus, takes pictures
const P=GC,T=TR,R=P.droneRace,LG=[];P.renderer.setAnimationLoop(null);TR.arch=()=>{};window.LN=null;T.F.length=0;const m=P.brothers.me;m.items||={};
if(!P.drone.kit()){const k=P.drone.kit;P.drone.kit=()=>({id:'kestrel',model:'kestrel',battery:1})}
R.race&&R.end('quit');R.start(KD);for(let i=0;i<7000&&!R.race;i++){MY(1/60,false);await new Promise(r=>setTimeout(r,8))}
const t=R.race;if(!t)return 'no race '+JSON.stringify(P.drone.kit());const pop=R.pop.bind(R);R.pop=x=>{pop(x);Promise.resolve().then(()=>LG.push(t.t.toFixed(1)+' '+R.q('.drPop').textContent))};
for(let i=0;i<900&&t.state==='countdown';i++){MY(1/60,false);if(i%10===0)await new Promise(r=>setTimeout(r,2))}
let L=t.line2,s=Math.max(0,L.gateS[0]-6),pics=0,ri=0;const D=P.drone;for(let i=0;i<SEC*60&&R.race===t&&t.state==='racing';i++){s+=22/60;const k=R.idx(L,s);if(k>=L.P.length-2)break;const a=L.P[k],b=L.P[k+1],f=(s-L.S[k])/Math.max(.01,L.S[k+1]-L.S[k]);D.p.lerpVectors(a,b,f);D.v.subVectors(b,a).normalize().multiplyScalar(22);D.state='flying';D.broken=false;const yaw=Math.atan2(-D.v.x,-D.v.z);D.q.setFromAxisAngle({x:0,y:1,z:0},yaw);D.yawWant=yaw;MY(1/60,false);if(i%12===0)await new Promise(r=>setTimeout(r,1));
 const nr=t.rings92?.findIndex(r=>r.t<=0&&r.c.distanceTo(D.p)<13&&r.c.distanceTo(D.p)>10);if(pics<3&&nr>=0&&nr!==window.LN&&(window.LN=nr,true)){pics++;await T.pic('ring'+nr,3);s-=.0}}
return JSON.stringify({name:t.C.name,g0:[...L.gateS].slice(0,4).map(x=>+x.toFixed(1)),rings:t.rings92?.length,gates:t.gates.length,passed:t.passed.length,score:t.score92,state:t.state,done:t.done,place:R.place?.(),log:LG.slice(0,24),mode:D.mode,view:P.brothers.cam?.mode})
