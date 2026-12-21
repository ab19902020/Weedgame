{
 const check=(b,k)=>{if(!b)throw Error(k)}
 const fs=global.disk73
 const j=JSON.parse(fs.readFileSync("assets/www/characters/citizens.json"))
 const buf=Uint8Array.from(fs.readFileSync("assets/www/characters/citizens.bin")).buffer
 const pack={atlas81:new ae.Texture,models:j.citizens.slice(0,14).map(o=>{
  let m=new Zt()
  for(const [k,size,D,scale] of [["position",3,Float32Array,1],["skin",4,Float32Array,1],["normal",4,Int8Array,127],["uv",2,Uint16Array,65535]]){
   let p=new D(buf,j.layout[k].offset+o.vStart*size*D.BYTES_PER_ELEMENT,o.vCount*size)
   let q=Float32Array.from([...p].filter((v,i)=>k!=="normal"||i%4<3),x=>x/scale)
   m.setAttribute(k,new ee(q,k==="normal"?3:size))
  }
  m.setIndex(new ee(new Uint16Array(buf,j.layout.index.offset+o.iStart*2,o.iCount),1))
  return m
 })}
 pack81=pack
 const renderer=new Cabins71(new bl),M=new zt
 const cars=Array.from({length:14},(_,id)=>({id,kind:"traffic",model:"saloon",def:Os.saloon,x:0,y:0,z:0,heading:0,v:8}))
 let ch=0
 for(let f=0;f<60;f++){
  renderer.start()
  for(const v of cars){
   const a=seat71(v);a.person81=v.id;v.steerVis=Math.sin(f*.21)*.3
   if(f===16){v.glass71=8;v.stop71=true;a.hp=0}
   if(f===23){v.v=0;park71({peds:{seatIn(){return {mode:"inCar"}}}},v)}
   check(visibleCab81(v),'black panes')
   if(f>=23)check(!civil71(v)&&occupant81(v),'patient')
   renderer.add(v,M,16,f/60)
  }
  renderer.finish()
  const d=renderer.driver81
  check(d.mesh.visible&&d.count===14&&d.i===d.geo.drawRange.count,'mesh batch '+d.count)
  if(f===0||f===18||f===59){
   for(const a of Object.values(d.geo.attributes))check(a.array.every(Number.isFinite),'vertex data')
   check(d.geo.index.array.slice(0,d.i).every(i=>i<d.v),'indices')
   console.log('driver frame',f,d.count,d.v,d.i/3)
  }
 }
 for(const v of cars){
  check(v.seated71.sag81>.9,'posture')
  v.patient71.mode='scene';check(visibleCab81(v)&&!occupant81(v),'empty after extraction')
  v.burnt=true;check(!visibleCab81(v),'destroyed')
 }
 renderer.start();renderer.finish();check(!renderer.driver81.mesh.visible,'despawn')
 console.log('PASS 14 textured drivers, tilt, impact, patient transfer, removal')
 const units=Array.from({length:12},(_,i)=>({x:20+i*10,y:0,z:0,id:i,status:'patrol',def:Os.police}))
 const game={time:3,events:{on(){}},police:{units,officers:[]},traffic:{byId:new Map(units.map(v=>[v.id,v])),list:[]},tiles:{insideBuilding(){return false}},brothers:{me:{x:0,y:0,z:0}}}
 const wanted=new fG(game,null)
 wanted.level=3;check(wanted.searchR()===225,'tier3')
 wanted.spawnT=4;wanted.setLevel(5)
 const target={x:0,z:0,y:0,h:0,sp:21,vx:21,vz:0,L:4,W:2,car:{}}
 wanted.spotted(target);wanted.seen=true
 for(let i=0;i<100;i++)wanted.bringIn(.05,target,target)
 console.log('dispatch at 5 seconds',wanted.units.length);check(wanted.units.length>=6,'initial response')
 for(let i=0;i<220;i++)wanted.bringIn(.05,target,target)
 check(wanted.units.length===9,'cap')
 wanted.phase="search";check(wanted.searchR()===435,'circle');wanted.searchT=32;check(wanted.searchR()===525,'expansion')
 const areas=wanted.units.map(u=>sector81(wanted,u,true))
 check(new Set(areas.map(a=>a[0])).size===9,'independent sectors')
 wanted.phase='active';wanted.straight=2;wanted.suspectSp=21
 for(const [i,u] of wanted.units.entries()){
  Object.assign(u,{heading:0,x:-13-i*8,z:i%2?3:-2,ph:{vx:16,vz:0},sp:16})
  if(i<6)u.law.mode="drive"
 }
 for(let i=0;i<180;i++){
  game.time+=.016;wanted.plan(target);pursuit61(wanted,target);wave81(wanted,target)
  for(const u of wanted.units.filter(u=>u.law.mode==="drive")){
   const d=wanted.driver(u,u.law,target,.016)
   check([d.steer,d.throttle,d.brake].every(Number.isFinite),'driving')
  }
 }
 console.log('PASS search radius, deployment, tactics',wanted.units.map(t=>t.law.role))
}
