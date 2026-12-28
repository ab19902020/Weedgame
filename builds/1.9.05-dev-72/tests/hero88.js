// the detailed cars with a driver, from the side and above
const T=GC.traffic,me=GC.brothers.me,out=[];AR.F=TR.F=[];TR.S=1;TR.scale(1);TR.hour?.(14);await TR.go(AT[0],AT[1],1500);
const hit=T.net.nearest(AT[0],AT[1],60,(e)=>(T.net.flags[e]&16));let i=0;
for(const m of MODELS){for(const v of [...T.list])if(v.kind==="traffic"||v.kind==="bus")T.remove?.(v);
 const c=T.spawnAt(hit.e*2,hit.s,{kind:"traffic",model:m,v:0});if(!c){out.push([m,"no"]);continue}c._fade=1;c.fade=1;c.hold88=1;
 const f=[Math.cos(c.heading),Math.sin(c.heading)];const upd=()=>{c.v=0;c._fade=1};
 for(const [k,ex] of (window.KK||[["drv",0],["side",0]])){const sd=k==='side'?1:0;
  TR.cam=()=>{upd();return sd?{e:[c.x+f[0]*1.2+f[1]*5,c.y+1.7,c.z+f[1]*1.2-f[0]*5],a:[c.x,c.y+.9,c.z],fov:50}:{e:[c.x+f[0]*4.6-f[1]*3.4,c.y+2.1,c.z+f[1]*4.6+f[0]*3.4],a:[c.x,c.y+.7,c.z],fov:50}};
  for(let q=0;q<10;q++){TR.frame(1/30);await PF.wait(60)}await TR.pic(m+" "+k,2);out.push([m,k,c.show71,!!c.hidden,c.kind,+(c.v||0).toFixed(1)]);window.RES=out}
 T.remove?.(c)}
TR.cam=null;return JSON.stringify(out)
