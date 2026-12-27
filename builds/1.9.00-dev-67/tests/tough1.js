// how much a hit hurts: the player's own car, against a wall and against a parked car, and the same car when it is not the player's (as before)
const g=GC,cd=g.carDyn,me=g.brothers.me,OX=-5246.45,OZ=-13761.79,out=[];g.wanted&&(g.wanted.level=0);
const clr=()=>{for(const q of g.traffic.list.slice())if(Math.hypot(q.x-me.x,q.z-me.z)<300)g.traffic.remove(q);g.peds.list.length=0};
await TR.go(OX-188,OZ-85,1500);const sum=v=>v.dmg?v.dmg.map(x=>+x.toFixed(2)).join('/'):'0';
const add=(x,z,h,p)=>{const v=g.traffic.add({id:'tq'+Math.random().toString(36).slice(2),kind:'parked',model:'bmwm3',paint:0x224488,x,y:g.tiles.ground(x,z)??0,z,heading:h,parked:true,free:true});return v};
for(const kind of['wall','car'])for(const mph of[20,40,60,90,120])for(const mine of[1,0]){clr();const s=mph*.447,h=-Math.PI/2;const x=OX-188,z=kind=='wall'?OZ-100:OZ-60;
 const v=add(x,z,h),o=kind=='car'?add(x+.3,z-16,h+Math.PI/2):null;v.parked=false;v.free=true;me.vehicle=v.id;v.player=true;cd.ph(v);v.sp=s;v.ph.vx=0;v.ph.vz=-s;v.eng=0;me.x=x;me.z=z;
 const D=cd.damage,N=v;let hits=[];const dm=cd.damage.bind(cd);cd.damage=(t,e,ss,i,n)=>{if(t===N)hits.push(+n.toFixed(1));return dm(t,e,ss,i,mine?n:n*6)};
 let vmin=s,t=0,y=0;for(;t<2.2;t+=1/60){MY(1/60,false);if(t<1.2)vmin=Math.min(vmin,Math.hypot(v.ph.vx,v.ph.vz));y=Math.max(y,Math.abs(v.roll||0))}
 cd.damage=D;delete cd.damage;out.push([kind,mph,mine?'mine':'(wall as before)','dmg '+sum(v),'eng '+(v.eng||0).toFixed(2),'moved '+(z-v.z).toFixed(1),o?'other '+sum(o):'',hits.slice(0,3).join(',')].join(' | '));me.vehicle=null;g.traffic.remove(v);o&&g.traffic.remove(o);await PF.wait(5)}
return out
