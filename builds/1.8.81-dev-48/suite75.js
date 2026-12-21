{
const ok=(x,k)=>{if(!x)throw Error(k)}
const calBytes=disk73.readFileSync("assets/www/characters/cal.glb")
const asset=await new os().parseAsync(calBytes.buffer.slice(calBytes.byteOffset,calBytes.byteOffset+calBytes.length),'')
const game={people:{rigs:{load(){},templates:new Map([['cal',asset]])}}}
const scene=ZHt(game),match=new IHt('team',0,2,()=>{})
for(let i=0;i<120&&!game.xiData.parts;i++)await new Promise(r=>setTimeout(r,20))
ok(game.xiData.parts,"missing squad")
for(let i=0;i<4;i++){
 let seen=0,tri=0
 for(let j=0;j<30;j++){
  match.tick(1/60,{x:.86,z:.5})
  scene.render(match,i,1/60,"TEST")
  scene.scene.updateMatrixWorld(true)
 }
 scene.scene.traverseVisible(o=>{
  if(o.isSkinnedMesh){seen++;tri+=o.geometry.index.count/3;
   ok(o.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)),"pose")}
 })
 ok(seen>0,"missing side")
 console.log("view",i,"visible",seen,"player triangles",tri)
}
for(let k=0;k<3;k++){
 const m=new IHt("team",0,2,()=>{})
 m.goal=2.85;m.scorer=m.players[9];m.scoring=0;m.score[0]=k;m.wait=0
 for(let j=0;j<168;j++){
  m.tick(1/60,{})
  if(j%7===0){
   scene.render(m,0,1/60,"GOAL")
   scene.scene.updateMatrixWorld(true)
   scene.scene.traverseVisible(o=>{if(o.isBone)ok(o.matrixWorld.elements.every(Number.isFinite),"celebration")})
  }
 }
}
console.log('PASS 3 celebrations')
for(let a=0;a<360;a+=5)for(const p of match.players){
 Object.assign(p,{x:0,z:0,face:0,vx:0,vz:0,skill:0,kick:0})
 const theta=a*Math.PI/180
 for(let j=0;j<60;j++)match.run(p,Math.cos(theta),Math.sin(theta),7,1/60)
 ok(Math.cos(p.face-theta)>.999&&Math.hypot(p.x,p.z)>5,"steer "+a)
}
for(const [y,name] of [[.4,"Half-volley"],[.82,"Volley"],[1.86,"Header"]]){
 const m=new IHt("team",0,2,()=>{}),p=m.players[9]
 m.user=p;m.last=m.players[8];m.air=.51;m.owner=null;m.target=p;m.flagged=0
 p.x=43;p.z=0
 Object.assign(m.b,{x:43.5,y,z:.1,vx:11,vz:4,vy:-2})
 ok(strike27(m,p,m.b,{shoot:true,z:.56})&&p.finish27===name,name)
 for(let n=0;n<120&&m.b.x<52.61;n++)sht(m.b,1/60)
 ok(m.b.x>=52.61&&m.b.y<2.33&&Math.abs(m.b.z)<3.55,"finish "+name)
}
console.log("PASS 1584 directional runs and 3 aerial finishes")
let ratio=2
const gov=new DHt({renderer:{getPixelRatio:()=>ratio,setPixelRatio:v=>ratio=v}})
const start=ratio
for(let i=0;i<110;i++)gov.tick(50)
ok(ratio<start&&gov.fps===20,'slow')
const low=ratio
for(let i=0;i<600;i++)gov.tick(1000/60)
ok(ratio>low&&gov.fps===60,'recover')
gov.close();ok(ratio===2,'restore')
console.log('PASS dynamic scale and restore')
for(let alt of [true,false])for(let input of ["crouch","hit"]){
 const r={x:0,y:0,z:0,h:0,v:5,vy:0,flip:0,shove:0,pitch:0,roll:0,pushT:0}
 let earned="",buffered=false
 const sys=Object.assign(Object.create(gP.prototype),{mode:'skate',k:r,cur:{type:"skate_flame"},G:{time:1,brothers:{cam:{yaw:0},actor:[{t:0}],me:{},followCam(){}}},groundAt:()=>0,clip(){},award(label){earned=label},bail(){throw Error("bail")}})
 for(let j=0;j<72;j++){
  sys.G.time+=1/60
  const keys=new Set(j===0||j===54?['jump']:j===9?[input]:[])
  sys.skate(1/60,{axis:()=>({x:0,y:0}),held:new Set(alt?["run"]:[]),consume:k=>keys.delete(k)})
  if(earned&&r.air)buffered=true
 }
 ok(buffered&&earned.includes("CLEAN")&&Number.isFinite(r.x+r.z+r.v),"skate "+earned)
 console.log("PASS",earned,"buffered ollie")
}
}
