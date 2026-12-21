{
 const raw=await mD('world/network.bin')
 Lht(raw);Hht(raw)
 const n=new nD(raw)
 console.log(n.nEdges,typeof Force34,n.at(10,1,[]))
 const check=(result,name)=>{if(!result)throw Error(name)}
 const m={vehicle:1},c={id:1,player:true,heading:0},g={net:n,brothers:{me:m},peds:{list:[]},traffic:{list:[],spawnAt(h,s,o){const [x,y,z,dx,dz]=n.at(h,s,[]);return {...o,h,s,x,y,z,heading:Math.atan2(dz,dx),id:88,def:{W:2},ri:0,route:[h]}},retire(){}},hud:{toast(){},nav:{pin:null}},tiles:{ground:(x,z,y)=>y-.6,insideBuilding:()=>false}}
 globalThis.Audio=class{}
 const d=new Force34(g)
 d.car=c;d.say=()=>{}
 let min=Infinity,max=0,count=0,miss=0
 const starts=[]
 for(let e=0;e<n.nEdges;e+=89){
  if(n.dead[e]||!(n.flags[e]&16)||n.len[e]<15)continue
  const [x,y,z]=n.at(e*2,8,[]);Object.assign(c,{x,y,z})
  const a=d.site69(count%2===1);count++
  if(!a){miss++;continue}
  const gap=dist34(a,c);min=Math.min(min,gap);max=Math.max(max,gap)
  check(gap>=235,'distance');starts.push({x,y,z})
 }
 console.log('Network',count,'tests, no route',miss,'range',min,max)
 check(starts.length>0,'no starts')
 let successes=0,failures=0
 d.resolve=ok=>{if(ok)successes++;else failures++;d.release();d.phase="next"}
 for(let i=0;i<5;i++){
  for(const a of starts){Object.assign(c,a);Object.assign(m,a,{vehicle:1});c.player=true;d.call();if(d.sus)break}
  const v=d.sus
  check(d.phase==='respond'&&v,'dispatch')
  for(let j=0;j<12;j++)d.tick69(.5,v,c)
  check(d.phase==='respond','wait for player')
  const move=(o,p,k=0)=>Object.assign(o,{x:p.x+k,y:p.y,z:p.z})
  move(m,v);move(c,v);d.tick69(.05,v,c)
  if(!d.walk69){
   check(d.phase==='chase','chase start')
   for(let j=0;j<250;j++){v.v=12;d.tick69(.04,v,c)}
   check(d.phase==='chase'&&successes===i,'ten seconds of contact')
   if(i===2)d.strips=[{x:v.x,y:v.y,z:v.z,strip:{removeFromParent(){}}}]
   d.siren=2
   for(let j=0;j<1300&&d.phase==='chase';j++)d.tick69(.04,v,c)
   check(d.phase==='foot'&&(!d.hit||i===2),'stop and bail')
  }else{
   check(d.phase==='scene','scene')
   d.foot(d.runner,.04);d.foot(d.witness69,.04)
   check(d.runner.fighting69===(i===1),'fighter')
   d.tick69(.04,v,c)
   if(i===1){m.vehicle=null;c.player=false;move(m,d.runner);d.order69()}
  }
  const p=d.runner;check(d.phase==='foot','foot phase')
  m.vehicle=1;c.player=true
  for(let j=0;j<100;j++){move(c,p);d.tick69(.04,v,c);d.order69()}
  check(d.phase==='foot','vehicle cannot arrest')
  m.vehicle=null;c.player=false
  for(let j=0;j<110;j++){d.foot(p,.04);move(m,p);d.tick69(.04,v,m)}
  check(d.phase==='foot','proximity cannot arrest')
  g.tiles.rayBlocked=()=>true;d.act(3);check(!d.signal69,'wall');g.tiles.rayBlocked=()=>false
  d.act(3)
  for(let j=0;j<40;j++){d.foot(p,.04);move(m,p);d.tick69(.04,v,m)}
  check(d.phase==='detain','stop command')
  d.act(3);d.tick69(.6,v,m);move(m,p,5);d.tick69(.04,v,m);check(!d.cuff69&&!d.hold,'interrupted cuff')
  move(m,p);d.act(3);for(let j=0;j<50&&d.sus;j++)d.tick69(.04,v,m)
  check(successes===i+1&&!failures&&!d.sus&&p.gone,'custody '+i)
  console.log('PASS',d.caseName, 'custody and cleanup')
 }
 Object.assign(g,{camera:new Xn(),phone:{open:false},radio:{opened:false},outbreak:{active:false}})
 g.hud.el=()=>({hidden:true});g.hud.nav.set=function(pin){this.pin=pin}
 const ui=()=>({style:{}})
 Object.assign(d,{el:{querySelector:ui},title:ui(),status:ui(),tag:ui(),proj:new G,btn:Array.from({length:5},ui),serial69:0,phase:'next',timer:14})
 c.player=true;m.vehicle=1
 for(let i=0;i<130;i++)d.update(.1)
 check(!d.sus,'cooldown')
 for(let i=0;i<30;i++)d.update(.1)
 check(d.phase==='respond'&&g.hud.nav.pin?.patrol34,'dispatch and GPS '+d.phase)
 d.timer=.02;d.update(.1)
 check(!d.sus&&failures===1&&successes===5,'expiry without arrest')
 console.log('PASS shift cooldown, dispatch HUD, nav pin and failed response without arrest')
}
