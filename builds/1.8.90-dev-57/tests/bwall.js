// on a bridge: does the barrier stop a car, does a walker stand on the deck and stop at the barrier, does traffic cross. BID set outside
const P=GC,B=P.island.bridges56.find(b=>b.id===BID),step=__ev('Myt'),cd=P.carDyn,me=P.brothers.me,n=B.p.length>>1,out={id:BID};
const lat=v=>{let b=[1e9,0,0];for(let i=0;i+1<B.p.length;i++){const a=B.p[i],c=B.p[i+1],vx=c[0]-a[0],vz=c[2]-a[2],L=Math.hypot(vx,vz),t=Math.max(0,Math.min(1,((v.x-a[0])*vx+(v.z-a[2])*vz)/L/L)),d=Math.hypot(v.x-a[0]-vx*t,v.z-a[2]-vz*t);if(d<b[0])b=[d,a[1]+(c[1]-a[1])*t,i]}return b};
P.wanted&&(P.wanted.level=0);if(me.vehicle){const v=P.brothers.vehicleOf(me);me.vehicle=null;v&&P.traffic.remove(v)}
const a=B.p[n],b=B.p[n+1],h=Math.atan2(b[2]-a[2],b[0]-a[0]);
// on foot first, and what traffic comes by
me.x=a[0];me.z=a[2];me.y=a[1];P._needGround=false;P.brothers.cam.yaw=h;let k=0;const seen=new Map;const run=async(s,f)=>{for(let t=0;t<s;){const T=performance.now();while(performance.now()-T<2500&&t<s){f&&f(t);step(1/30,P.time);t+=1/30;for(const q of P.traffic.list)if(!q.parked&&q!==f?.v){const l=lat(q);if(l[0]<9&&q.y>B.p[l[2]][1]-3)seen.set(q.id,[q.model,+(q.y-l[1]).toFixed(2),+(q.sp||0).toFixed(1)])}}await new Promise(r=>setTimeout(r,0))}};
await run(1);out.stand=[+(me.y-lat(me)[1]).toFixed(2),+lat(me)[0].toFixed(1)];
await run(TS);out.traffic=[...seen.values()].slice(0,6);out.nTraffic=seen.size;
for(const q of P.traffic.list.slice())if(!q.parked)P.traffic.remove(q);
const v=P.traffic.add({id:'w'+Date.now(),kind:'parked',model:'porsche911',paint:0x224488,x:a[0],y:a[1]+.1,z:a[2],heading:h+.55,parked:true,free:true});v.parked=false;v.player=true;v.free=true;v.hidden=false;me.vehicle=v.id;cd.ph(v);v.sp=24;v.ph.vx=Math.cos(h+.55)*24;v.ph.vz=Math.sin(h+.55)*24;
if(!cd.o56){cd.o56=cd.drive;cd.drive=function(q,dt,inp,...r){const f=window.brf;return cd.o56.call(this,q,dt,f&&q===f.v?{...inp,...f.inp}:inp,...r)}}window.brf={v,inp:{throttle:1,brake:0,steer:0,handbrake:false}};
let mx=0,my=0;const g=()=>{const l=lat(v);mx=Math.max(mx,l[0]);my=Math.max(my,Math.abs(v.y-l[1]))};g.v=v;await run(4,g);out.car={edge:+B.w0.toFixed(1),widest:+mx.toFixed(1),off:+my.toFixed(2),end:[+lat(v)[0].toFixed(1),+(v.sp||0).toFixed(1)]};window.brf=null;me.vehicle=null;P.traffic.remove(v);
// walk at the barrier
me.x=a[0];me.z=a[2];me.y=a[1];P.brothers.cam.yaw=h+Math.PI/2;await run(.3);window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}));document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}));await run(6);window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}));document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}));out.walk=[+lat(me)[0].toFixed(1),+(me.y-lat(me)[1]).toFixed(2)];
return JSON.stringify(out)
