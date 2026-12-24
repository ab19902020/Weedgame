const S=Q.sheet(4,480,300),sn=n=>SNAP(S,n),p=LB.p,R=[];const seat=()=>{const f=LB.b.f,o=f.out(-1,0);p.x=o[0];p.z=o[1];p.y=f.y+.42;p.vx=p.vz=0};
if(LB.sch.held){LB.pts+=5000;LB.door(LB.dr.main)}LB.have=["pistol","ak"];LB.c.s[0].mag.ak=30;LB.res.ak=600;LB.pickGun("ak");LB.round=5;seat();STEP(2);
let leg=0;const T0=performance.now();for(let k=0;k<4&&performance.now()-T0<56e3;k++){LB.sch.t=Math.min(LB.sch.t,2.5);seat();let n=0,ab=0,cl=0,hv=0;const s0=LB.stat.kills,d0=BST.dmg;
 BOT(9);await sn("leg "+k+" v"+LB.b.v.toFixed(1)+" "+LB.live.map(q=>(q.ab||0)).join(""));
 while(LB.sch.st==="go"&&n<30&&performance.now()-T0<60e3){n++;BOT(4,{mv:i=>{if(i%15===0){ab=Math.max(ab,LB.live.filter(q=>q.ab===1).length);cl=Math.max(cl,LB.live.filter(q=>q.ab===2).length);if(!LB.onB){hv++;seat()}LB.res.ak=600}}});if(n===5)await sn("riding, aboard "+LB.live.filter(q=>q.ab===1).length+" hanging "+LB.live.filter(q=>q.ab===2).length)}
 R.push(`leg ${k}: ${LB.sch.st} stop ${LB.sch.i} after ${(n*4+9)}s, kills ${LB.stat.kills-s0}, aboard max ${ab}, hanging max ${cl}, thrown off ${hv}, damage ${Math.round(BST.dmg-d0)}, round ${LB.round}`);if(LB.sch.i){const f=LB.b.f;p.yaw=f.yaw-Math.PI/2+Math.PI*0;p.pitch=0;STEP(1);await sn("stop "+LB.stopName(LB.sch.i))}}
R.push(JSON.stringify(BST));window.RR=R;return S.url()
