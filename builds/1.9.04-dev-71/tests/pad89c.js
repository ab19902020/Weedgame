const R={},g=GC,me=g.brothers.me,c=g.brothers.cam,T=()=>document.getElementById("toast")?.textContent;const pd=__ev('pad89');
// a car: the nearest one
let v=null,b=1e9;for(const o of g.traffic.list||g.traffic.cars||[...g.traffic.byId.values()]){if(o.dead||o.def.wheels===2||!o.def||o.train)continue;const d=Math.hypot(o.x-me.x,o.z-me.z);if(d<b){b=d;v=o}}
R.v=v?.model;me.x=v.x+1.8*Math.sin(v.heading);me.z=v.z-1.8*Math.cos(v.heading);me.y=v.y;await PX.wait(300);
await PX.press(3,90);await PX.wait(3500);R.inCar=me.vehicle;R.car=[c.car];
for(let i=0;i<5;i++){await PX.press(8,80);await PX.wait(100);R.car.push(c.car)}R.t=T();
await PX.press(13);await PX.wait(120);R.mapDown=!document.getElementById("map").hidden;await PX.press(1);await PX.wait(120);
await PX.press(17);await PX.wait(120);R.map17=!document.getElementById("map").hidden;await PX.press(1);await PX.wait(120);
PX.b(7,1);await PX.wait(1200);R.speed=g.brothers.vehicleOf(me)?.sp;PX.b(7,0);PX.b(6,1);await PX.wait(1200);PX.b(6,0);R.speed2=g.brothers.vehicleOf(me)?.sp;
await PX.press(8,700);await PX.wait(150);R.list=[...document.querySelectorAll("#list89 .grid89 button")].map(b=>b.textContent);R.dl=[...document.querySelectorAll("#list89 dt")].map(b=>b.textContent).slice(0,6);
return R;
