// the F1 car: empty, then with him in it, near the cockpit; then a kart twice
const P=GC,B=P.brothers,me=B.me,O=P.outfits,W=ms=>new Promise(r=>setTimeout(r,ms)),out=[];P.renderer.setAnimationLoop(null);AR.F=TR.F=[];TR.S=1;TR.scale(1);TR.cam=null;for(let i=0;i<200&&P.localJobs.busy();i++){MY(1/30,false);await W(30)}
O.wear='custom';me.wear='custom';me.fit45={...O.fit,top:'track_red',gear:'none'};B.cam.car=0;
for(const[m,on]of (window.LS||[['f1',0],['f1',1],['kart',1]])){const c=P.traffic.add({id:'fx'+m+on+Date.now(),kind:'parked',model:m,paint:0x1d7a78,x:me.x+(on?0:3),y:me.y,z:me.z+(on?0:3),heading:me.heading,parked:true,free:true});if(on){c.parked=false;c.player=true;me.vehicle=c.id;P.carDyn.ph(c)}
TR.cam=()=>{const a=c.heading,ch=Math.cos(a),sh=Math.sin(a),f=2.3,w=.9,k=m==='kart'?-.2:.3;return{e:[c.x+ch*f-sh*w,c.y+1.75,c.z+sh*f+ch*w],a:[c.x+ch*k,c.y+.75,c.z+sh*k],fov:32}};for(let i=0;i<14;i++){MY(1/30,i>10);await W(120)}await TR.pic(m+(on?' in':' empty'),2);
if(on){c.player=false;c.parked=true;me.vehicle=null}P.traffic.remove(c);for(let i=0;i<3;i++)MY(1/30,false)}TR.cam=null;return out
