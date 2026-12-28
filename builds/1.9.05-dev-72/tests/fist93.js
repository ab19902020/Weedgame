// bare fists, a throw and a kick in first person, in three outfits: WEARS = [[wear, top, gear, what]], what = guard | punch | throw key
const P=GC,me=P.brothers.me,B=P.brothers,O=P.outfits,C=P.combat,out=[];P.renderer.setAnimationLoop(null);AR.F=TR.F=[];TR.S=1;TR.scale(1);TR.cam=null;if(!window.NOHOUR)await TR.hour(14);
const step=async(n,dr=0,d=1/30,f)=>{for(let q=0;q<n;q++){f?.();MY(d,q>=n-dr)}await PF.wait(15)};me.vehicle=null;B.cam.car=0;B.cam.foot=1;B.cam.pitch=-.05;await step(4,1);
for(const[w,top,gear,what]of WEARS){O.wear=w;me.wear=w;me.fit45={...O.fit,...(top?{top}:{}),gear:gear||'none'};C.select(/guard|punch|kick/.test(what)?null:what);for(let i=0;i<60&&C.fpArms?.state!==2;i++){await step(1,i%6===0?1:0);await PF.wait(150)}
 for(let i=0;i<100;i++){P.arms93?.tick(true);await PF.wait(60);if(P.arms93?.baked===P.arms93?.key&&P.arms93?.done===2)break}const s=C.s[0],g=()=>{s.guard=3};await step(20,2,1/30,g);
 let ok='';if(what==='punch'||what==='kick'){try{ok=String(C.punch(0,what==='kick'?'kick':void 0))}catch(e){ok=e.message}await step(5,2,1/30,g)}
 await TR.pic((w==='custom'?top:w)+' '+what,2);out.push([w,what,ok,!!s.move,C.fpArms?.key,C.fpArms?.root?.visible])}
return out
