const g=GC,m=g.brothers.me;AR.F=[];TR.F=[];await TR.hour(22);const X=m.x,Z=m.z;
const S=g.traffic.list.filter(c=>c.kind!=='parked'&&!c.parked&&!/bike|cycle|scoot/i.test(c.model)&&Math.hypot(c.x-X,c.z-Z)<260).sort((a,b)=>Math.hypot(a.x-X,a.z-Z)-Math.hypot(b.x-X,b.z-Z));
const c=S[0],x=c.x,z=c.z,h=c.heading;for(const q of S)if(Math.hypot(q.x-x,q.z-z)<7)g.traffic.remove(q);
const v=g.traffic.add({id:'nd'+Math.random().toString(36).slice(2),kind:'parked',model:'bmwm3',paint:0x224488,x,y:g.tiles.ground(x,z)??0,z,heading:h,parked:false,free:true});m.vehicle=v.id;v.player=true;g.carDyn.ph(v);m.x=x;m.z=z;g.brothers.cam.yaw=h+Math.PI;v.lights=true;
for(let i=0;i<40;i++){MY(1/30,false);if(i%10===0)await PF.wait(60)}
TR.cam=null;await TR.pic('own car, chase',3);
const C=Math.cos(v.heading),s=Math.sin(v.heading);TR.cam=()=>({e:[v.x+C*11-s*2.4,v.y+1.3,v.z+s*11+C*2.4],a:[v.x,v.y+.6,v.z],fov:50});await TR.pic('own car, front',2);
const o=g.traffic.add({id:'ne'+Math.random().toString(36).slice(2),kind:'parked',model:'jaguargt2',paint:0xaa2222,x:v.x+C*16-s*2.9,y:v.y,z:v.z+s*16+C*2.9,heading:v.heading+Math.PI,parked:false,free:true});o.lights=true;o.on=true;
TR.cam=()=>({e:[v.x-C*7,v.y+2.6,v.z-s*7],a:[v.x+C*12,v.y+.5,v.z+s*12],fov:62});await TR.pic('car coming the other way',3);
AR.F=TR.F;const N=g.lamps68||0;return {model:c.model,sp:v.sp}
