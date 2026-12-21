{
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const scene=new bl,renderer=new Cabins71(scene)
 const g={peds:{list:[],seatIn(v,o){return {...o}}},traffic:{list:[]},tiles:{ground(){return 0},insideBuilding(){return false}},brothers:{b:[{}]},police:{createIncident(){return {}}}}
 const combat=Object.assign(Object.create(YL.prototype),{G:g})
 const trace=(o,d)=>combat.trace(o,d,55,0)
 let cases=0
 renderer.start()
 for(const [model,def] of Object.entries(Os)){
  if(def.noTraffic||def.wheels===2||model.startsWith("bus")||def.H>2.65||def.open||def.prop)continue
  const v={kind:"traffic",model,def,id:'v'+cases,x:5,y:0,z:-5,v:10,heading:0}
  g.traffic.list=[v]
  let a=seat71(v)
  check(Number.isFinite(a.y+a.x+a.z+a.belt)&&a.y>a.belt,'layout '+model)
  const matrix=new zt().makeTranslation(5,0,-5)
  renderer.add(v,matrix,14,1)
  for(let angle of [0,.78,1.571,-1.8,3.142]){
   v.heading=angle
   const f=new G(Math.cos(angle),0,Math.sin(angle)),r=new G(-f.z,0,f.x)
   const head=new G(v.x,a.y,v.z).addScaledVector(f,a.x).addScaledVector(r,a.z)
   for(const axis of [r,r.clone().negate(),f]){
    const hit=trace(head.clone().addScaledVector(axis,8),axis.clone().negate())
    check(hit.kind==='motorist'&&hit.head&&hit.window71&&hit.t>7,'head '+model+' '+hit.kind+' '+angle)
    cases++
   }
   const low=head.clone().addScaledVector(r,8);low.y=a.belt-.13
   check(trace(low,r.clone().negate()).kind==='car','door')
   const high=low.clone();high.y=def.H+.21
   check(trace(high,r.clone().negate()).kind==='none','above')
   const empty=head.clone().addScaledVector(f,.27).addScaledVector(r,8)
   let missed=trace(empty,r.clone().negate())
   check(missed.kind==='none'&&missed.through71?.length===2,'empty '+model)
  }
 }
 renderer.finish()
 for(const batch of renderer.parts)check(batch.count>0&&batch.count<=batch.instanceMatrix.count&&batch.instanceMatrix.array.every(Number.isFinite)&&batch.instanceColor.array.every(Number.isFinite),'batch')
 console.log("PASS",cases,'head rays plus blocked door, above roof, empty pane and finite driver geometry',renderer.total)
 const v=g.traffic.list[0],a=v.seated71
 v.heading=0;v.v=0
 const target=new G(v.x+a.x,a.y,v.z+8)
 const d=new G(0,0,-1)
 const hit=trace(target,d)
 combat.impact(hit,d,{damage:40})
 check(v.crashed&&v.patient71.dead&&v.occupied===false&&!civil71(v),'driver hit')
 check(trace(target,d).kind==='car','repeat damage')
 for(const change of [{player:true},{parked:true},{occupied:false},{driverOut:true},{burnt:true},{kind:'police'}])check(!civil71({kind:'traffic',def:Os.hatch,...change}),'eligibility')
 console.log("PASS stationary impact, incident, no replacement driver, empty and service exclusions")
 const cam={yaw:17,lastUser:0},car={heading:3.13}
 check(seatYaw71(cam,car,0,.016)===0,'camera start')
 car.heading=-3.13;check(Math.abs(seatYaw71(cam,car,.1,.016))<.001,'angle wrap')
 cam.yaw+=Math.PI
 for(let j=0;j<180;j++)check(Math.abs(seatYaw71(cam,car,j/60,1/60))<=1.22,'yaw limit')
 check(Math.abs(cam.yaw-car.heading-Math.PI)<.005,'recenter')
 const c={aim9:false},bro={cam:{car:3,yaw:Math.PI,pitch:0},setNear(){}}
 car.heading=0;cabLook65(bro,car,c,true);c.aim9=true
 bro.cam.yaw=Math.PI-.09;cabLook65(bro,car,c,true);check(c.side65===1,'side hysteresis')
 bro.cam.yaw=Math.PI-.28;cabLook65(bro,car,c,true);check(c.side65===-1,'left aim')
 cabLook65(bro,car,c,false);check(bro.cam.yaw===Math.PI,'cockpit release')
 console.log('PASS cockpit tracking, yaw, wrap, return, window hysteresis')
 const raw=await mD('world/network.bin')
 Lht(raw);Hht(raw);const n=new nD(raw)
 const sim=new vI(n,{aspect(){return 'G'},t:0})
 const buses=new RG({net:n,traffic:sim,time:1})
 check(busCap71(buses)===10,'bus cap');buses.G.time=190;check(busCap71(buses)===11,'bus cap')
 console.log('PASS bus caps, routes',buses.routes.length,'stops',buses.servedStops.size)
 let rings=0,stop=0,tests=0
 const a1={id:'v1',wait:0},b1={id:'v2',wait:0}
 check(before71(n,a1,b1)!==before71(n,b1,a1),'one winner')
 for(let e=0;e<n.nEdges;e++){
  if(n.dead[e]||!(n.flags[e]&16)||n.len[e]<18)continue
  let h=e*2,node=n.endNode(h),out=n.outD.get(node).filter(b=>(b>>1)!==e)
  if(!out.length)continue
  let turn=out.find(b=>n.flags[b>>1]&Bl)
  if(turn!=null&&!(n.flags[e]&Bl)&&rings<45){
   const circ=n.inD.get(node).find(b=>n.flags[b>>1]&Bl)
   if(circ==null)continue
   const q={h:circ,id:'q',v:5,s:n.len[circ>>1]-3,len:4,y:1,ri:0,route:[circ,turn]}
   const u={h,id:'u',v:4,s:n.len[e]-8,len:4,y:1,ri:0,route:[h,turn]}
   check(before71(n,q,u)&&!before71(n,u,q),'circulating priority')
   if(!n.stopAt.get(h)?.length&&n.ctrlB[e]!==3)check(reserve71(sim,u,node,new Map([[circ,[q]]])),'roundabout entry')
   rings++
  }
  if(tests>=65&&!(n.ctrlB[e]===2&&stop<20))continue
  const car=sim.spawnAt(h,n.len[e]-15,{v:5,model:'hatch',route:[h,turn??out[0]]})
  car.s0=3.36;car.near=true
  const occ=new Map([[h,[car]]])
  for(let frame=0;frame<900&&car.h===h;frame++)sim.drive(car,1/60,occ)
  check(car.h!==h&&Number.isFinite(car.x+car.z),'failed clear junction '+h+' '+car.s+' '+n.ctrlB[e])
  sim.remove(car);tests++;if(n.ctrlB[e]===2)stop++
 }
 console.log("PASS",rings,"roundabout approaches,",tests,"clear junctions including",stop,"stop signs")
}
{
 const mat=gpt(Cpt)
 const mat2=VWt(new ae.Texture(),null,false,Os.sedan)
 checkMat(mat);checkMat(mat2)
 function checkMat(m){if(!m.maskNode)throw Error('no mask')}
 console.log("PASS procedural and packed glass material creation")
}
{
 const raw=await mD("world/network.bin");Lht(raw);Hht(raw)
 const n=new nD(raw),sim=new vI(n,{aspect(){return 'G'},t:0})
 let patients=0,inc=0,shards=0
 const game=sim.game71={peds:{list:[],seatIn(v,o){patients++;return {...o,mode:'inCar'}}},police:{createIncident(){inc++;return {}}},traffic:sim,tiles:{ground(){return -1000},insideBuilding(){return false}},brothers:{b:[{}]},breakables:{debris:{burst(){shards++}}}}
 const combat=Object.assign(Object.create(YL.prototype),{G:game})
 const h=n.len.findIndex((l,e)=>l>95&&(n.flags[e]&16)&&!n.dead[e])*2
 const v=sim.spawnAt(h,18,{v:12,model:"saloon"}),a=seat71(v)
 v._bm=new zt().makeRotationFromEuler(new ae.Euler(.1,-v.heading,.055,"YXZ")).setPosition(v.x,v.y,v.z)
 const ray=new G(a.x,a.y,a.z+9).applyMatrix4(v._bm),dir=new G(0,0,-1).transformDirection(v._bm)
 const hit=combat.trace(ray,dir,20,0)
 if(hit.kind!=="motorist")throw Error("tilted car trace")
 combat.impact(hit,dir,{damage:35})
 glass71(game,hit.window71,dir)
 if(v.v!==12||!v.stop71||shards!==1)throw Error("moving impact")
 const occ=new Map([[h,[v]]])
 for(let i=0;i<180&&!v.crashed;i++)sim.drive(v,1/60,occ)
 if(v.v||v.s<21||v.s>42||patients!==1||inc!==1||v.patient71.look!==a.look)throw Error("driver response")
 console.log("PASS moving car, slope, glass once, braking distance",v.s-18,"one incident, matching driver")
}
