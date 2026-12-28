// every closed car with him inside, seen through the windscreen: MODS
const P=GC,me=P.brothers.me,B=P.brothers,out=[];P.renderer.setAnimationLoop(null);AR.F=TR.F=[];TR.S=1;TR.scale(1);TR.cam=null;
if(window.FIT){me.wear=FIT.w;P.outfits.wear=FIT.w;me.fit45=FIT.f?{...FIT.f}:me.fit45}
for(const m of MODS){const c=P.traffic.add({id:'cb93'+m+Date.now(),kind:'parked',model:m,paint:0x20242a,x:me.x,y:me.y,z:me.z,heading:me.heading,parked:true,free:true});if(!c){out.push(m+' none');continue}c.parked=false;c.player=true;me.vehicle=c.id;P.carDyn.ph(c);B.cam.car=0;B.cam.cine=null;
TR.cam=()=>{const a=c.heading,ch=Math.cos(a),sh=Math.sin(a),s=c.seated71||{x:0,y:1.2,z:.35},f=(c.def?.L||4)*.5+.75,w=-.55;return{e:[c.x+ch*f-sh*w,c.y+s.y+.62,c.z+sh*f+ch*w],a:[c.x+ch*(s.x+.3),c.y+s.y-.22,c.z+sh*(s.x+.3)],fov:window.FV||34}};
for(let i=0;i<8;i++){MY(1/30,i===7);await PF.wait(20)}if(!(window.LD93||={})[m]){for(let i=0;i<5;i++){await PF.wait(200);MY(1/30,i===4)}LD93[m]=1}for(let i=0;i<4;i++)MY(1/30,i>1);await TR.pic(m,2);out.push([m,!!c.show71,c._rigShown,c.def.H]);
TR.cam=null;c.player=false;c.parked=true;c.camInside=false;me.vehicle=null;P.traffic.remove(c);for(let i=0;i<2;i++)MY(1/30,false)}
return out
