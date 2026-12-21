{
 const check=(ok,why)=>{if(!ok)throw Error(why)}
 let total=0,slowest=0,furthest=0
 for(const model of ['sports','kart','f1','dirtbike'])for(const hz of [20,30,60,90,120])for(const wet of [0,1])for(const speed of [0,8,29,62]){
 const dt=1/hz,car={player:true,id:1,model,def:Os[model],x:0,y:0,z:0,heading:0,sp:speed,boost:1,draft:.55,ers:1,lowDrag:true}
 const person={cash:30,vehicle:1},driver={player:true,v:car,done:12.4,i:0,lap:1}
 let saves=0,shown=0
 const r={t:12.4,state:"racing",V:{type:"p2p",id:"test",prize:250,checkpoints:[0],total:244},me:driver,racers:[driver],street:true}
 const game={time:0,traffic:{byId:new Map([[1,car]]),list:[car]},world:{s:{wet}},tiles:{landcover:()=>1,ground:()=>0,tileAt:()=>null,buildingsNear(){}},brothers:{me:person,vehicleOf:()=>car},input:{pressed:new Set(['nitro']),consume:()=>false},hud:{toast(){}},save:{now(){saves++}}}
 const dyn=game.carDyn=new gN(game);game.brothers.G=game
 const race=game.racing=Object.assign(Object.create(BN.prototype),{race:r,G:game,fx:{hide(){},flag:{wave(){}}},hud:{results(){shown++},close(){}},dress:{clear(){}},restoreStreets(){}})
 const ph=dyn.ph(car)
 race.finish();race.finish()
 check(saves===1&&person.cash===280&&person.races.test.runs===1,'duplicate payout')
 check(!shown&&!r.result&&r.state==='braking','early results')
 if(speed===29){
  ph.jump30={air:true};for(let j=0;j<20;j++)race.tick(dt)
  check(!shown&&ph.vx===speed,'frozen in air');ph.jump30=null
 }
 let j=0
 for(;j<6*hz&&!shown;j++){
  const h={throttle:1,brake:0,steer:0,handbrake:false}
  controls74(game.brothers,car,h,{gas:1,brake:0})
  check(!h.throttle&&h.brake===1&&!car.boost&&!car.lowDrag,'throttle')
  dyn.drive(car,dt,h);game.time+=dt;race.tick(dt)
  check(Number.isFinite(car.x+car.sp+ph.vx+ph.vz),'velocity '+model)
  if(shown)check(!car.sp&&!ph.vx&&!ph.vz&&car.brake,'moving under results')
 }
 check(shown===1&&r.result.time===12.4&&r.t===12.4&&r.stop74.quiet>=.34,'finish timeout '+model)
 slowest=Math.max(slowest,j*dt);furthest=Math.max(furthest,car.x)
 const x=car.x;ph.vx=5;car.x+=.2
 race.tick(dt);check(shown===1&&car.x===x&&!ph.vx,'park')
 race.end("done")
 const after={throttle:1}
 controls74(game.brothers,car,after,{gas:1,brake:0})
 check(!after.throttle,'held input after done')
 controls74(game.brothers,car,after,{gas:0,brake:0})
 after.throttle=1;controls74(game.brothers,car,after,{gas:1,brake:0})
 check(after.throttle===1&&!car.release74,'next gas')
 total++
 }
 console.log("PASS",total,"physics finish tests, longest stop including settle",slowest,"max m",furthest)
}
{
 const check=(x,label)=>{if(!x)throw Error(label)}
 const people=[]
 for(let trial=0;trial<2;trial++){
  const lead=trial?9.985:10.15,id="t"+trial,person={cash:0,vehicle:1}
  const me={player:true,i:0,cp:0,lap:0,v:{id:1,x:22,y:0,z:0,heading:0,sp:22,model:"sports",player:true,def:Os.sports}},other={name:"Rival",i:0,lap:0,done:lead,v:{id:2,x:90,y:0,z:0,heading:0,sp:0,model:"sports",def:Os.sports}}
  const r={t:10,me,racers:[me,other],street:true,V:{id,type:"p2p",name:"Test",dest:{x:40,z:0},total:500,prize:100,checkpoints:[0]},px:19,pz:0,state:"racing"}
  const g={input:{consume:()=>false,pressed:new Set()},tiles:{ground:()=>0,landcover:()=>1,tileAt:()=>null,buildingsNear(){}},traffic:{list:[me.v,other.v],byId:new Map([[1,me.v],[2,other.v]])},world:{s:{}},brothers:{me:person,vehicleOf(){return me.v}},hud:{toast(){},el(){return {hidden:true}}}}
  g.carDyn=new gN(g)
  const panel={classList:{toggle(){}},querySelector:()=>({}),hidden:true}
  const race=g.racing=Object.assign(Object.create(BN.prototype),{race:r,prog:()=>0,G:g,fx:{update(){},hide(){},flag:{wave(){}}}})
  const list={contains(){return true},toggle(){}}
  race.hud=Object.assign(Object.create(iK.prototype),{R:race,btn:{classList:list},el:{},q:()=>panel,kick(){}})
  const body=document.body.classList
  document.body.classList=list
  race.tick(.02);race.hud.update()
  check(r.state==="braking"&&race.hud.el.hidden&&panel.hidden&&!r.result,"finish crossed")
  for(let i=0;i<200;i++){race.tick(.02);race.hud.update()}
  check(!race.hud.el.hidden&&!panel.hidden&&r.result.place===trial+1,"classified")
  check(panel.innerHTML.includes(trial?"DEFEAT":"CHAMPION")&&panel.innerHTML.includes("rcDone"),'result panel')
  document.body.classList=body
  check(r.result.time===10.02&&person.races[id].runs===1&&person.cash===(trial?40:100),"record")
 }
 console.log('PASS real point-to-point trigger, gated HUD, win and loss, locked time, prize, controls')
 let mode={me:{v:{sp:38},i:0},t:1,summary74:{},V:{n:4,X:[0,12,19,25],Z:[0,0,0,0],VMAX:[39,30,7,7],gp:{}}}
 line74(mode);check(mode.summary74.guide.startsWith('BRAKE'),'gp')
 mode.V={mx:true};mode.me.v._mx={air:true,pred:{t:.83}};mode.t=2;line74(mode);check(mode.summary74.guide.startsWith("LAND"),"jump")
 mode.kart=true;mode.V={kart:true};mode.splits=[54,55.35,54.1];check(summary74(mode).includes("1.35s"),"laps")
 console.log('PASS braking forecast, jump cue and kart lap spread')
 const fx=[],b=new Bout28(0,(kind)=>fx.push(kind));b.open=0
 b.p.x=-.35;b.q.x=.35;b.time=1
 b.start(b.q,0);boutGuard74(b.p,b.q.move[8],b.time);b.time+=.05;b.hit(b.q,b.p)
 check(b.p.hp===100&&b.p.parries74===1&&b.q.stun>0&&fx[0]==="parry","parry")
 b.start(b.p,0);b.hit(b.p,b.q)
 check(b.p.counters===1&&b.q.hp<100,'riposte')
 for(let rank=0;rank<card28.length;rank++){
  const game=new Bout28(rank,()=>{})
  for(let j=0;j<7500&&!game.ended;j++)game.tick(1/90,{walk:1,guard:j%100<20?0:-1,want:j%31===0?rank%4:null})
  check(game.ended&&Number.isFinite(game.p.hp+game.q.hp),"bout "+rank)
 }
 console.log("PASS parry, riposte and all",card28.length,"opponents")
 const key={G:{},time:1},walker={type:1,turn:1,x:0,z:0}
 for(let j=0;j<5;j++){key.time+=2;kill74(key,walker,j===1,{how:j===4?'car':'shot'})}
 check(key.stats74.best===5&&key.stats74.head===1&&key.stats74.car===1,'chain')
 check(intercept74(walker,{x:10,z:0},10,.01)>0&&intercept74(walker,{x:1,z:0},1,.01)===0,'zombie')
 const gate={inside:v=>Math.abs(v.x)<1},course={prevZ:-4,prevPoint74:{x:-2,y:0,next:2},next:2}
 check(finishGate74(course,null,gate,new G(2,0,4))&&!finishGate74(course,null,gate,new G(.8,0,10)),'gate interpolation')
 const zone={t:2,zone:{x:0,z:0,r:80},G:{hud:{toast(s){people.push(s)}}}}
 zone74(zone,{x:-100,z:0},true);zone74(zone,{x:-100,z:0},true)
 check(people.length===1&&people[0].includes("E · 20 m"),"safe edge")
 console.log("PASS zombie stats, interception, swept gate and safe-zone warning")
}
