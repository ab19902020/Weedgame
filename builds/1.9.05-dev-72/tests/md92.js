// medals, daily challenges, skate session, landing target: everything through the game's own doors
const G=GC,me=G.brothers.me,o=[];AR.F=TR.F=[];TR.S=1;TR.scale(1);await TR.hour(14);
const step=async(n,f)=>{for(let i=0;i<n;i++){f?.(i);MY(1/60,false);if(i%6===0)await PF.wait(12)}};const R=(...a)=>{o.push(a.join(" "));window.RES=o};
localStorage.removeItem("rtc.trails.28");
const c0=me.cash;
// the phone page
G.phone.toggle(true);await step(5);G.phone.act("games92");await step(10);R("page",document.querySelectorAll(".gm92 .row").length,document.querySelectorAll(".gm92 .day").length,[...document.querySelectorAll(".gm92 .day b:not(.tick92)")].map(e=>e.textContent).join(" / "));window.WAITP=1;await PF.wait(6000);
G.phone.act("go92","skate");R("phone open after play",G.phone.open);
for(let i=0;i<60&&G.boards.mode!=="skate";i++)await step(20);R("mode",G.boards.mode,"park",G.skatepark.built);
const B=G.boards,I=G.input;let k=B.k;const press=n=>I.pressed.add?.(n);
R("input keys",Object.keys(I).slice(0,14).join(","));
B.award("Test flip",120);await step(12);const S=G.skate92;R("session",S.on,Math.round(S.t),"letters",S.S?.length,S.S?.map(q=>q.x.toFixed(0)+","+q.h.toFixed(1)+","+q.z.toFixed(0)).join(" "));
window.WAITP=2;await PF.wait(6000);
// ride through every letter
for(const q of S.S){k=B.k;if(!k)break;k.x=q.x;k.z=q.z;k.y=G.skatepark.y+q.h-.95;await step(2)}
R("got",S.got.size,"score",B.score-S.s0,"mode",B.mode);
S.t=.05;if(B.mode!=="skate"){R("bailed")}await step(20);R("after",S.on,JSON.stringify(G.brothers&&JSON.parse(localStorage.getItem("rtc.trails.28")||"{}").medals92));
window.WAITP=3;await PF.wait(6000);await step(80);R("cash",Math.round(me.cash-c0));
return JSON.stringify(["END",o])
