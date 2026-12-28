// a kart, motocross and Formula One race in the outfit he has on: chase view from the front and his own view
const P=GC,B=P.brothers,me=B.me,O=P.outfits,W=ms=>new Promise(r=>setTimeout(r,ms)),out=[];P.renderer.setAnimationLoop(null);AR.F=TR.F=[];TR.S=1;TR.scale(1);TR.cam=null;O.wear='custom';me.wear='custom';
for(const[n,go,top,gear]of [['kart',()=>P.karting.quick('skyline'),'varsity','watch_steel'],['moto',async()=>{const R=P.racing;for(let q=0;R.city62!==99&&q<900;q++)R.update(.016);R.quickStart('moto-thedowns','dirtbike')},'corteiz_camo','none'],['f1',()=>P.circuit.enter(),'puffer_nvy','watch_gold']].filter(q=>!window.ONLY9||q[0]===ONLY9)){
 for(let i=0;i<200&&P.localJobs.busy();i++){MY(1/30,false);await W(30)}me.fit45={...O.fit,top,gear};await go();let i=0;for(;i<3000&&!P.racing.race;i++){MY(1/60,false);await W(8)}const R=P.racing.race;if(!R){out.push(n+' no race');continue}
 for(let k=0;k<150;k++){MY(1/30,false);if(k%20===0)await W(10)}const v=R.me.v,c=v;
 TR.cam=()=>{const a=c.heading,ch=Math.cos(a),sh=Math.sin(a),f=2.6,w=1.3;return{e:[c.x+ch*f-sh*w,c.y+1.7,c.z+sh*f+ch*w],a:[c.x,c.y+.85,c.z],fov:40}};for(let q=0;q<6;q++){MY(1/60,q>3);await W(100)}await TR.pic(n,2);TR.cam=null;B.cam.car=3;for(let i=0;i<30&&P.cockpit.driveArms.state!==2;i++){await W(100);MY(1/60,i%8===7)}
 for(let i=0;i<100;i++){P.arms93?.tick(true);await W(60);if(P.arms93?.baked===P.arms93?.key&&P.arms93?.done===2)break}for(let q=0;q<8;q++)MY(1/60,q>5);await TR.pic(n+' me',2);out.push([n,R.state,P.arms93.baked,v.model]);B.cam.car=0;P.racing.end('abandoned')}
return out
