// TR.rec(name, seconds, {cam(t,dt), each(i,t), dt, sub, every, warm}): films a shot, one JPEG per frame at 24 a second. every>1 = a cheap preview with only some of the frames drawn
{const g=GC,T=TR;let R0=Math.random;T.seed=n=>{let a=n>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};T.unseed=()=>{Math.random=R0};
T.up=async(n,f,b)=>{await fetch('http://localhost:9399/'+n+'/'+f,{method:'POST',body:b})};
T.jpg=async()=>{const u=await GRAB(),s=atob(u.split(',')[1]),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a};
T.step=(dt,n=1)=>{for(let i=0;i<n;i++)MY(dt,false)};
T.wait=async(sec,f)=>{const n=Math.round(sec*30);for(let i=0;i<n;i++){f?.(i/30);MY(1/30,false);if(i%6===0)await PF.wait(3)}};
T.tiles=async(ms=9000)=>{const t=performance.now();while(g.tiles.pending.size&&performance.now()-t<ms){await PF.wait(10);MY(1/240,false)}};
T.rec=async(name,sec,o={})=>{const dt=o.dt||1/24,sub=o.sub||2,ev=T.every||o.every||1,N=Math.round(sec*24);let t=0;const c0=T.cam;await T.up(name,'clear','');let f0=true,k=0;g.skyBake?.update(0,true);const T0=performance.now();
 for(let i=0;i<N;i++){o.each?.(i,t);T.cam=o.cam?d=>o.cam(t,d):null;const draw=i%ev===0;for(let s=0;s<sub-1;s++)(T.stepF||(d=>MY(d,false)))(dt/sub);if(draw){if(ev>1)g.skyBake?.update(0,true);if(f0){for(let w=0;w<(o.warm??2);w++){await T.frame(1e-5);await PF.wait(220)}f0=false}await T.frame(dt/sub);await T.up(name,String(++k).padStart(4,'0')+'.jpg',await T.jpg())}else (T.stepF||(d=>MY(d,false)))(dt/sub);t+=dt;window.PROG=name+' '+(i+1)+'/'+N+' '+((performance.now()-T0)/1000|0)+'s';if(i%8===0)await PF.wait(1)}
 T.cam=c0;return name+' '+k+' frames '+((performance.now()-T0)/1000).toFixed(0)+'s'}
T.L=(a,b,t)=>a+(b-a)*t;T.E=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};T.mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
// small hand-held movement
T.hand=(t,s=1)=>[Math.sin(t*1.9)*.02*s+Math.sin(t*5.1+1)*.008*s,Math.sin(t*2.3+2)*.018*s+Math.sin(t*6.3)*.007*s,Math.sin(t*1.5+4)*.02*s];
}return 1
