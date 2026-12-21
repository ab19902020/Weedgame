{
 const check=(x,label)=>{if(!x)throw Error(label)};
 const g={scene:{add(){}},tiles:{insideBuilding:()=>false,bodyClear:()=>true,ground:()=>0},events:{emit(){}},dt:.1};
 const fx=g.gore=new _G(g),run=g.outbreak=new sD(g);run.kills=0;
 const sys=g.peds=Object.assign(Object.create(nG.prototype),{G:g,queueRemove(){},disturb(){},rand:()=>.45,ground(a){a.y=0}});
 function make(i=1){
  const a={infected:true,x:0,y:0,z:0,hp:60,fallAge:0,heading:0,t:0,phase:0,think:0,swipe:0,stun:0,cd:0,type:0,turn:1,look:{h:1}};
  infected64(a,i);return a
 }
 function drive(a,speed,from=0,to=0){
  const v={player:true,def:{L:4,W:2},heading:0,y:0,sp:speed,oldX64:from,oldZ64:0};
  sys.list=[a];sys.sweep({v,x:to,z:0,speed:Math.abs(speed)})
 }
 let a=make();drive(a,60,-3,3);
 check(a.split64&&a.dead&&run.kills===1&&fx.partIndex===9,"fast sweep");
 drive(a,20);check(run.kills===1,"double kill");
 fx.updateFragments(.1);check(fx.fragments[0].position.y>1.6&&fx.fragments[4].position.y>1,"launch");
 const b=make();drive(b,-30,2,-1);check(b.split64&&fx.fragments[9].velocity.x<0,"reverse");
 for(let v of [3,5.9,6,8.99,9,13.99,14,20,22,50]){
  const z=make();drive(z,v);check(!!z.split64===(v>=9)&&!!z.dead===(v>=6),"threshold "+v)
 }
 const victim=make();run.hit(victim,1,100,{how:"explosion"});check(victim.split64,"blast");
 const low=make();drive(low,8);run.step(low,.36,{},5);check(low.fall>.98&&low.x>0&&low.x<2.3,"slide");
 for(let i=0;i<40;i++){drive(make(i),i%2?18:25);fx.updateFragments(.04)}
 for(let i=0;i<145;i++)fx.updateFragments(.034);
 check(fx.fragments.every(p=>p.age>=4.5&&Number.isFinite(p.position.y)),"pool reuse");
 console.log("PASS split, reverse, speed limits, low slide, explosions, repeated impacts and fragment expiry");
 for(const v of [3,10,16,34]){
  const p={x:0,z:0,y:0};drive(p,v);check(p.impact.knockdown&&!!p.dead===(v>=16),"ped");
  for(let i=0;i<22;i++)sys.updateImpact(p,.03);
  check(p.fall>.96&&p.y===0&&p.x<13,"bounded fall")
 }
 for(const p of [{x:0,z:1.4,y:0},{x:0,z:0,y:-4},{x:0,z:0,y:4},{x:0,z:0,y:0,mode:"inCar"}]){
  drive(p,55,-3,3);check(!p.impact,"false hit")
 }
 const z=make();fx.bullet(z,new G(0,.5,0),new G(1,0,0),{zone:"leg",weapon:{damage:39},limbBit:4});
 run.step(z,.1,{x:10,z:0,y:0},10);check(z.crawling&&z.speed<=.8,"leg");
 console.log("PASS pedestrian knockdowns, vertical clearance, lateral misses, passengers, infected leg shots");
 const car={player:true,x:2,y:2,z:4},lamp={fx:2,fy:.7,fz:.65},p=new G(),d=new G();
 for(const high of [false,true])for(const grade of [-.12,0,.12])for(const angle of [0,1.57,3.14,-1]){
  const c=Math.cos(angle),s=Math.sin(angle);car.pitch=Math.atan(grade);
  g.tiles.ground=(x,z)=>2+grade*((x-2)*c+(z-4)*s);
  lamp64(car,lamp,g,c,s,.1,p,d,high);
  check(Math.abs(d.y-grade)<.001&&Math.abs(p.x-2-c*2)<.001,"slope")
 }
 console.log("PASS 24 headlamp aim cases");
 const me={vehicle:true},radio=Object.assign(Object.create(jF.prototype),{G:{brothers:{me,vehicleOf:()=>({id:7})},hud:{menu:{el:{hidden:true}},el:()=>({hidden:true})}},devices:new Map,current:"shart",context:"car:7",button:{},audio:{paused:false,currentTime:87},fade:1,fadeTo:1,duck:1,nextSave48:Infinity,setVolume(){}});
 radio.link64(true);
 for(const v of [true,false,true]){
  me.vehicle=v;
  for(let i=0;i<18;i++){radio._t=performance.now()-100;radio.update()}
  check(Math.abs(radio.attenuation-(v?1:.89))<.001&&radio.audio.currentTime===87&&radio.current==="shart","radio")
 }
 radio.link64(false);check(radio.context==="car:7","unlink");
 console.log("PASS radio link, exit, return, volume ramp and unlink with simulated audio element");
 for(let hz of [20,30,60,90,120]){
  const R={_m:new zt()},v={x:0,z:0,player:true,touch61:[.1,0,.1,0]};
  ride64(R,v,{},1/hz);
  for(let i=0;i<hz;i++){
    R._m.makeRotationZ(.06);R._m.elements[13]=.14;ride64(R,v,{},1/hz);
    if(!i)check(v.ride64.y<.14&&v.ride64.y>.05&&v.ride64.p<.06,"compression");
  }
  check(Math.abs(v.ride64.y-.14)<.001&&v.touch61[0]===.1,"settle");
  v._air=true;ride64(R,v,{},1/hz);check(!v.ride64,"jump reset")
 }
 for(const L of [3.2,4.6,5.9]){
  let seat={x:0,y:1,dip:.2};seat64(seat,{roofY:1.11,wheel:{x:.39}},{def:{L}});
  check(seat.x>.14&&seat.x<.21&&seat.y<1.03,"seat clearance")
 }
 console.log("PASS camera clearance and suspension at 20, 30, 60, 90, 120 Hz");
 const officer={look:{top:15856110},hiVis:true,officer:true,rig:"officer2",id:"pc1",x:1,z:0,y:0};
 officer64(officer);const look=officer.look;officer.dead=true;officer64(officer);
 fx.bullet(officer,new G(),new G(1,0,0),{zone:"leg",weapon:{damage:120},limbBit:4});
 check(!officer.hiVis&&!officer.lostLimbs&&officer.look===look&&hVt(officer,true)==="officer2","uniform");
 const y={hp:100,cash:100,x:300,z:0},world={brothers:{me:y},time:100,wanted:{level:0}},job={G:world},site={dx:0,dz:0,id:1};
 world.interiors={bankJobs:job};
 shop64(world,site,100,false,false);shop64(world,site,100,false,false);shop64(world,{...site,id:2},1000,true,false);
 check(job.run49.combo===415,"shop chain");bankRun49(job,null,.1);check(y.cash===515&&!job.run49,"shop settlement");
 bankScore49(job,site,100,"window");bankScore49(job,site,200,"safe");
 check(bonus64(job.run49,10,y)===10750,"bank rewards");
 world.time+=211;bankRun49(job,null,.01);check(y.cash===515&&!job.run49,"timeout");
 console.log("PASS officer outfit and rig continuity, chain shops, no duplicate shop, bonus settlement, bank objectives and timeout")
}
{
 const check=(a,l)=>{if(!a)throw Error(l)};
 let frames=0;
 const world={time:0,tiles:{insideBuilding:()=>false,ground:()=>0,bodyClear:()=>true},events:{emit(){}},scene:{add(){}},dt:1/60};
 const sys=world.peds=Object.assign(Object.create(nG.prototype),{G:world,queueRemove(){},disturb(){},rand:()=>.3,ground(a){a.y=0}});
 world.gore=new _G(world);
 for(let hz of [20,30,60,120])for(let speed of [4,10,18,34,-22]){
  const car={player:true,def:{W:1.86,H:1.5,L:4.7},x:0,y:0,z:0,heading:0,sp:speed,camInside:true};
  const a={x:Math.sign(speed)*2.59,y:0,z:.2,hp:100};sys.list=[a];
  sys.sweep({v:car,x:0,z:0,speed:Math.abs(speed)});
  check(a.flight65,"impact");let max=0,hit=0;
  for(let i=0;i<2.3*hz;i++){
    car.x+=speed/hz;
    sys.updateImpact(a,1/hz);
    project65(sys,{draw(rows){const p=rows[0];max=Math.max(max,p.y);if(p.flight65&&p.flight65.age>.18&&p.y+.12<bodyClear65(p,car))hit++}},[a]);
    check(a.y===0,"ground restored");
    frames++;
  }
  check(!a.flight65&&max>(Math.abs(speed)>=10?1.3:.15),"flight "+hz+" "+speed+" "+max);
  check(!hit,"through body "+hz+" "+speed+" "+hit);
  check(!!car.stains65===(speed>=5),"forward only")
 }
 console.log("PASS",frames,"vehicle impact frames in both directions, rooftop clearance, ground return");
 const v={x:42,y:3,z:8,def:{W:1.9,L:4.6,H:1.6},heading:0,id:7,camInside:true};
 world.brothers={me:{vehicle:7},vehicleOf(){return v}};
 for(let i=0;i<10;i++)glassHit65(v,.45,16,true);
 glass65(world,.1);check(!world.glass65.hidden&&v.stains65.length===5,"glass");
 v.camInside=false;glass65(world,.1);check(world.glass65.hidden,"chase camera");
 v.camInside=true;glass65(world,6);check(world.glass65.hidden&&!v.stains65.length,"fade");
 console.log("PASS glass pooling, cockpit view, chase camera and fade");
 const camera=world.camera=new Xn(60,16/9,.1,1600),cab=world.countyCab={car:v,allowed:true,down:1,acting:true};
 const me=world.brothers.me,B=Object.assign(world.brothers,{G:world,cam:{pitch:.3,yaw:0},setNear(x){camera.near=x},active:0,b:[me],actor:[{}]});
 const gun=Object.assign(Object.create(YL.prototype),{G:world,s:[{aimDir:new G(),muzzle:new G(),gunQ:new Vt(),aim:1,mag:{},pump:0,gun:new Xn()}],fpArms:{pose(){}},ensureGun(){},templates:new Map()});
 world.combat=gun;
 let tested=0;
 for(let w of E3.filter(w=>county9.canUseWindow(v,w))){
  me.weapon=w.key;
  for(const head of [0,.95,2.4,-2.7])for(const side of [-1,1]){
   v.heading=head;B.cam.yaw=head+Math.PI+side*.8;cab.aim9=false;
   cabLook65(B,v,cab,true);cab.aim9=true;
   windowCam65(B,v,cab);
   check(cab.side65===side,"side");
   for(let i=0;i<15;i++)cabGun65(world,cab,1/30);
   const m=gun.s[0].muzzle,ray=gun.camLine(me);
   const lateral=p=>side*((p.z-v.z)*Math.cos(head)-(p.x-v.x)*Math.sin(head));
   check(lateral(camera.position)>.95&&lateral(m)>.95&&lateral(ray.o)>.95,"window offsets "+w.key);
   check(ray.d.dot(m.clone().sub(camera.position).normalize())>.82,"muzzle alignment "+w.key);
   check(ray.o.distanceTo(camera.position)<.05,"short range");
   cab.switch65=true;cabLook65(B,v,cab,true);check(cab.side65===-side,"swap");
   cabLook65(B,v,cab,false);check(Math.abs(B.cam.yaw-head-Math.PI-side*.8)<1e-5,"restore");
   tested++
  }
 }
 check(tested>=8,"no weapons");console.log("PASS window aim, muzzle, side switch, release, close aim",tested,"cases")
}
{
 const ok=(p,t)=>{if(!p)throw Error(t)};
 const v={x:0,y:0,z:0,def:{L:4.7,W:1.9,H:1.55},heading:0,id:555};
 const c={car:v,allowed:true,down:.22,aim9:true,side65:1,press:true};
 const w=E3.find(t=>t.hold==='pistol'&&!t.melee);
 const me={x:0,y:0,z:0,vehicle:555,weapon:w.key};
 const g={time:1,countyCab:c,camera:new Xn(65,16/9,.035,1800),controller:{padAim:false},hud:{wheelOpen:false},input:{held:new Set()},peds:{disturb(){}},events:{emit(){}}};
 const b=g.brothers={G:g,active:0,cam:{yaw:Math.PI+.72,pitch:.04},me,actor:[{}],b:[me],setNear(){}};
 const S={aimT:0,aim:0,mag:{},gun:new Xn(),gunQ:new Vt(),aimDir:new G(),muzzle:new G(),recoil:0,pump:0,shake:0,fireT:0,bloom:0};
 let fires=0,trigger=0,origin,flash;
 const combat=g.combat=Object.assign(Object.create(YL.prototype),{s:[S],G:g,fpArms:{pose(){}},ensureGun(){},sample(){},fx:{flash(r){flash=r.clone()},puff(){},tracer(){},casing(){}},trace(r,d,max){return {kind:'none',t:max,p:r.clone().addScaledVector(d,max)}},impact(){fires++},update(dt,p,h){if(p){trigger++;origin=S.muzzle.clone();this.trigger(0,w,p,h,dt)}}});
 windowCam65(b,v,c);
 driveFire65(g,1/60);ok(!trigger&&c.pending65>0,"early input");
 c.down=1;driveFire65(g,1/60);
 ok(trigger===1&&fires>0&&origin.distanceTo(flash)<1e-6&&flash.z>v.def.W/2,"trigger plus actual muzzle");
 driveFire65(g,1/60);
 ok(trigger===1&&!c.acting&&!g.controller.padAim&&S.mag[w.key]===w.mag-1,"one round only");
 console.log("PASS queued single press through lowering window, trigger, ammo, muzzle flash, state cleanup");
}
