const T=GC.traffic,me=GC.brothers.me,L=[...(T.cars||T.list)].filter(c=>c.x!=null).sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z)).slice(0,3),out=[];
AR.F=TR.F=[];TR.S=1;let i=0;for(const c of L){const f=[Math.cos(c.heading),Math.sin(c.heading)];TR.cam=()=>({e:[c.x+f[0]*5-f[1]*3,c.y+1.7,c.z+f[1]*5+f[0]*3],a:[c.x,c.y+.6,c.z],fov:52});for(let k=0;k<2;k++){MY(1/30,false);await PF.wait(20)}await TR.pic(c.def?.id+i++,2);out.push([c.def?.id,c.def?.L,c.def?.W,c.def?.H,c.scale,c.h1])}
TR.cam=null;return JSON.stringify(out)
