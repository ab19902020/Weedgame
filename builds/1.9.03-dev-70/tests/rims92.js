// every rim design on one car, with a finish and caliper of its own
const T=GC.traffic;AR.F=TR.F=[];TR.S=1;TR.scale(.8);await TR.hour(14);const me=GC.brothers.me;if(Math.hypot(me.x-AT[0],me.z-AT[1])>40)await TR.go(AT[0],AT[1],1500);const hit=T.net.nearest(AT[0],AT[1],60,(e)=>(T.net.flags[e]&16));for(const v of [...T.list])T.remove?.(v);
const c=T.spawnAt(hit.e*2,hit.s,{kind:"traffic",model:MODEL,v:0});c.hold88=1;const f=[Math.cos(c.heading),Math.sin(c.heading)],d=c.def,X=(d.wx||0)+d.wb/2;c.paint=c.color=0x20242a;
TR.cam=()=>{c.v=0;c.fade=c._fade=1;return{e:[c.x+f[0]*(X+.25)-f[1]*(d.W/2+1.15),c.y+d.wr+.18,c.z+f[1]*(X+.25)+f[0]*(d.W/2+1.15)],a:[c.x+f[0]*X-f[1]*d.W*.4,c.y+d.wr,c.z+f[1]*X+f[0]*d.W*.4],fov:36}};
for(const [r,w,k,b] of LIST){c.custom={paint:c.paint,secondary:0xb01010,twoTone:0,finish:0,pearl:0,wheel:w,rimStyle:r,tint:0,neon:0,plateText:"",plateStyle:0,spoiler:0,kit:0,stance:0,stripe:0,headlight:0,kitPaint:0,rimLip:0,smoke:0,horn:0,caliper:k};c.tune={brakes:b||0};for(let q=0;q<(TR.F.length?6:12);q++){MY(1/12,false);await PF.wait(30)}await TR.pic("rim "+r+" colour "+w,2)}
TR.cam=null;return TR.F.length
