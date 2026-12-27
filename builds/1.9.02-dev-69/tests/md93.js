const G=GC,me=G.brothers.me,o=[];AR.F=TR.F=[];TR.S=1;TR.scale(1);await TR.hour(14);
const step=async(n,f)=>{for(let i=0;i<n;i++){f?.(i);MY(1/60,false);if(i%6===0)await PF.wait(12)}};const R=(...a)=>{o.push(a.join(" "));window.RES=o};
const shot=async(n,cam)=>{TR.cam=cam;for(let i=0;i<8;i++){TR.frame(1/30);await PF.wait(40)}await TR.pic(n,2);R("pic",n)};
if(G.boards.mode!=="skate"){G.phone.act("go92","skate");for(let i=0;i<60&&G.boards.mode!=="skate";i++)await step(20)}
G.skate92.wait=0;G.boards.award("Test flip",120);await step(6);const S=G.skate92,y=G.skatepark.y,P=G.skatepark.P;R("on",S.on);
await shot("park",()=>({e:[P.x+14,y+6.5,P.z+P.D/2+9],a:[P.x-4,y+.8,P.z-4],fov:55}));
const q=S.S[1];await shot("letter",()=>({e:[q.x+3.5,y+2,q.z+5],a:[q.x,y+1.1,q.z],fov:45}));
S.stop(false);G.boards.putDown();
// jump out high over open country
const x0=me.x+260,z0=me.z+260;me.x=x0;me.z=z0;me.y=(G.tiles.terrain(x0,z0)||20)+260;TR.cam=null;G.parachute.start({x:8,y:-6,z:3},.4);await step(20);R("state",G.parachute.state);
if(G.parachute.state!=="canopy"){G.parachute.v.y=-20;G.parachute.deploy()}await PF.wait(120);await step(4);const T=G.bull92;R("target",JSON.stringify(T.at),"height",Math.round(me.y-(G.tiles.terrain(me.x,me.z)||0)));
if(T.at){const ty=G.tiles.terrain(T.at.x,T.at.z);await shot("target",()=>({e:[T.at.x+34,ty+30,T.at.z+34],a:[T.at.x,ty,T.at.z],fov:50}));await shot("target2",()=>({e:[me.x,me.y+3,me.z],a:[T.at.x,ty+6,T.at.z],fov:55}));
me.x=T.at.x+3;me.z=T.at.z;me.y=ty+4;TR.cam=null;await step(200);R("landed",G.parachute.state,JSON.stringify(JSON.parse(localStorage.getItem("rtc.trails.28")).medals92.chute))}
return JSON.stringify(["END",o])
