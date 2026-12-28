// a zombie game in the outfit he has on: CITY, WEARS=[[wear,top,gear,gun]]
const P=GC,B=P.brothers,me=B.me,O=P.outfits,W=ms=>new Promise(r=>setTimeout(r,ms)),out=[];AR.F=TR.F=[];
const set=(w,top,gear)=>{O.wear=w;me.wear=w;me.fit45={...O.fit,...(top?{top}:{}),gear:gear||'none'}};set(...WEARS[0]);me.vehicle=null;TR.cam=null;
P.outbreak.act('bus:'+CITY);await W(500);const L=P.fight28;if(!L)return 'no game';for(let i=0;i<900&&!L.ready&&!L.closed;i++)await W(100);
const F8=L.frame.bind(L),S=L.S,dr=S.draw.bind(S);L.frame=()=>{};S.draw=()=>{};
const step=n=>{for(let i=0;i<n;i++)F8(1/30)};L.p.max=L.p.hp=9999;step(20);
const cv=P.renderer.domElement,grab=async g=>{window.NOR=0;window.NOSUB=0;S.draw=dr;F8(1/60);S.draw=()=>{};await DEV.queue.onSubmittedWorkDone();return g?await (window.GRAB||__ev('GRAB'))():0};
for(const[w,top,gear,gun]of WEARS){set(w,top,gear);if(gun)L.c.select(gun);for(let i=0;i<100;i++){P.arms93?.tick(true);await W(60);if(P.arms93?.baked===P.arms93?.key&&P.arms93?.done===2)break}step(30);for(let i=0;i<4;i++){await grab();await W(150)}TR.F.push([(top||w)+' '+(gun||''),await grab(1)]);out.push([w,top,P.arms93.baked,L.c.fpArms?.key,L.c.fpArms?.state])}
L.frame=F8;S.draw=dr;return out
