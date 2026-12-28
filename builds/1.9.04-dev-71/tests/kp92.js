// kp92: kart race pictures with the game's own camera. KV venue, AT = [seconds,...], setup(f,R) before each picture
const P=GC,amt=__ev('amt'),cd=P.carDyn,T=TR;P.renderer.setAnimationLoop(null);TR.arch=()=>{};window.LN=null;P.kartItems92=true;
if(!cd.o55){cd.o55=cd.drive;cd.drive=function(v,dt,inp,...a){if(window.auto55&&P.racing.race&&v===P.racing.race.me.v&&P.racing.race.state==='racing'){const m=P.racing.race.me;for(const k of['skill','grip'])m[k]??=1.02;m.brakeG??=1;m.pace=1.02;const q=amt(m.line||P.racing.race.V,m,v,cd.ph(v),P.traffic.list,dt,P.tiles,P.breakables);return cd.o55.call(this,v,dt,{...inp,...q},...a)}return cd.o55.call(this,v,dt,inp,...a)}}
window.auto55=true;T.F.length=0;P.racing.race&&P.racing.end('abandoned');P.karting.quick(KV);for(let i=0;i<7000&&!P.racing.race;i++){MY(1/60,false);await new Promise(r=>setTimeout(r,8))}
for(let q=0;q<4;q++)MY(1/60,false);const R=P.racing.race,f=P.racing.fun92;let t0=performance.now();
for(const [at,name,js] of AT){for(let k=0;k<6000&&R.t<at&&P.racing.race;k++){MY(1/60,false);if(k%20===0)await new Promise(r=>setTimeout(r,1))}if(js)await new Function('P','R','f','MY','return(async()=>{'+js+'})()')(P,R,f,MY);await T.pic(name,3);window.PROG=name}
return 'done '+((performance.now()-t0)/1000|0)+'s'
