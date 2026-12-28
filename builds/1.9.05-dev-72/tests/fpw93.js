// first person with a weapon in each outfit: WEARS = [[wear, top, gear, gun],...], GUN = key, PITCH
const P=GC,me=P.brothers.me,B=P.brothers,O=P.outfits,out=[];P.renderer.setAnimationLoop(null);AR.F=TR.F=[];TR.S=1;TR.scale(1);TR.cam=null;if(!window.NOHOUR)await TR.hour(window.HR??14);
const step=async(n,dr=0,d=1/30)=>{for(let q=0;q<n;q++){MY(d,q>=n-dr)}await PF.wait(15)};me.vehicle=null;B.cam.car=0;B.cam.foot=window.FOOT??1;B.cam.pitch=window.PITCH??0;await step(4,1);
P.combat.select(GUN);for(let i=0;i<60&&P.combat.fpArms?.state!==2;i++){await step(1,i%6===0?1:0);await PF.wait(150)}
for(const [w,top,gear,gun] of WEARS){if(gun)P.combat.select(gun);O.wear=w;me.wear=w;me.fit45={...O.fit,...(top?{top}:{}),gear:gear||'none'};
 for(let i=0;i<100;i++){P.arms93?.tick(true);await PF.wait(60);if(P.arms93?.baked===P.arms93?.key&&P.arms93?.done===2)break}await step(24,2);await TR.pic((w==='custom'?top:w)+' '+(gun||''),2);out.push([w,P.combat.fpArms?.state,P.arms93?.baked,P.arms93?.done])}
return out
