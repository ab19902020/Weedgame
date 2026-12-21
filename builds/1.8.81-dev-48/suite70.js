{
const check=(ok,why)=>{if(!ok)throw Error(why)}
const events={}
const match=(mode="team",side=0)=>new IHt(mode,side,2,key=>events[key]=(events[key]||0)+1)
const m=match(),b=m.b
console.log(typeof jHt, typeof $Gt,typeof Ne)
const step=(m,duration)=>{for(let i=0;i<Math.round(duration*60);i++)m.tick(1/60,{x:1,z:1})}
for(const [name,x,z,n,key] of [["Corner",52.1,33.55,null,"cross"],["Throw in",7,-33.75,null,"pass"],["Free kick",28,2,null,"curl"],["Offside",24,6,null,"shoot"],["Goal kick",-47,0,0,"shoot"],["Penalty",41.5,0,9,"power"]]){
 m.restart(0,x,z,name,n)
 let fixed=[b.x,b.z],p=m.owner
 step(m,2)
 check(m.owner===p&&fixed[0]===b.x&&fixed[1]===b.z,"stationary "+name)
 if(name==="Free kick")check(m.players.filter(q=>q.team&&Math.abs(Qp(q,b)-9.24)<.1).length>=4,'wall')
 if(name==="Throw in")check(m.wings70[0].arm70&&p.z<-34,'thrower')
 m.command(key,1,-.7);check(!m.owner&&Number.isFinite(b.vx+b.vy+b.vz)&&Math.hypot(b.vx,b.vz)>1,'delivery '+name)
 if(name==="Offside")check(m.target,'indirect pass')
 if(name==="Corner"||name==="Throw in"||name==="Goal kick")check(!m.flagged,'offside exemption')
 console.log("PASS",name)
}
const fire=(team,speed,z=0)=>{
 const game=match(),gk=game.players[0]
 game.wait=0;game.owner=null;game.last=game.players[team?20:9];game.air=.62;game.target=null
 Object.assign(gk,{x:-50,z:0})
 Object.assign(game.b,{x:-49.56,y:.43,z,vx:-speed,vz:0,vy:0,curve:0})
 game.tick(.01);return game
}
let a=fire(1,11)
check(a.gloves70&&a.b.vx===0,'catch')
step(a,.8);a.command("pass",1,0);check(!a.owner&&a.target&&a.b.vx>0,'distribution')
a=fire(1,12);step(a,8.1);check(a.setPiece==="Corner"&&a.owner.team===1,'keeper timeout')
a=fire(1,35);check(!a.owner&&a.b.vx>0&&Math.abs(a.b.vz)>8,'parry')
a=fire(0,10);check(!a.gloves70,'back pass')
console.log('PASS save, outlet, eight seconds, parry, back-pass')
for(const [x,z,last,type] of [[52.8,9,1,'Corner'],[52.8,9,0,'Goal kick'],[8,34.22,0,'Throw in']]){
 let g=match();g.wait=0;g.owner=null;g.last=g.players[11*last+9];Object.assign(g.b,{x,z,y:.5,vx:1,vy:0,vz:1});g.tick(.01);check(g.setPiece===type&&g.owner.team!==last,'boundary '+type)
}
const scene=new bl,draw=jHt(scene,bj)
for(const detail of [true,false]){
 draw(m,detail)
 for(const child of scene.children)if(child.instanceMatrix)check(child.count<=child.instanceMatrix.count&&child.instanceMatrix.array.every(Number.isFinite),'mesh '+child.count)
}
console.log('PASS boundary awards, 25 pitch actors and flags in both rendering paths')
for(const speed of [13,31]){
 let k={x:Ne.x+1,z:0,side:0,lift:0,dive:0,high:1,time:0,wait:.1},ball={x:Ne.x+1.16,z:Ne.z,y:.92,vx:-speed,vz:0,vy:0,curve:0}
 qct(ball,.018,()=>0,0,k,()=>{})
 check(k.saved&&(speed===13?k.grip&&ball.vx===0:!k.grip&&ball.vx>0),'yard '+speed)
 if(k.grip){
 let done=false,training={k,ball,origin:{x:0,z:0},P:{gy:0,ground:()=>0},activeBody:()=>({x:Ne.x+13,z:Ne.z+4}),reset:()=>done=true}
 for(let i=0;i<180&&!done;i++)return70(training,1/60)
 check(done,'garden return')
 }
}
console.log('PASS garden catches, return and hard-shot parries')
for(let fps of [30,60,90]){
 let g=match("watch")
 for(let j=0;j<fps*330&&!g.over;j++){
  g.tick(1/fps)
  check(Number.isFinite(g.b.x+g.b.y+g.b.z)&&g.players.every(p=>Number.isFinite(p.x+p.z+p.face)),'finite')
 }
 check(g.over&&g.half===2,'match stuck '+g.setPiece+' '+g.time)
 console.log('PASS full AI match',fps,g.score)
}
console.log(events)
}
{
 const assert=(x,msg)=>{if(!x)throw Error(msg)}
 for(const half of [1,2])for(const side of [0,1]){
  const g=new IHt("team",side,2)
  g.half=half;const d=g.dir(side)
  for(const [x,type] of [[26,"Free kick"],[38,"Penalty"]]){
   g.reset(side);g.wait=0;g.held=1
   const p=g.players[(1-side)*11+3],q=g.owner
   Object.assign(q,{face:d>0?0:Math.PI,x:x*d,z:0,vx:0,vz:0})
   Object.assign(p,{x:(x-1)*d,z:0,vx:d*6,vz:0,cool:0})
   Object.assign(g.b,{x:(x+.5)*d,z:0})
   fc26Challenge(g,p,q,false)
   assert(g.setPiece===type&&g.owner.team===side,'foul '+type)
  }
  g.restart(side,22*d,2,"Offside")
  g.officials70(.016)
  assert(g.wings70.some(w=>w.arm70===2&&w.end===-d),'flag')
  g.wait=0;g.command("pass",d,0)
  assert(!g.owner&&g.target,'indirect kick')
  g.restart(side,8,33.75,"Throw in")
  g.wait=0;let p=g.owner;g.command("pass",d,-1)
  Object.assign(g.b,{x:p.x,z:Math.sign(p.z)*33.93,y:.16,vx:0,vz:0,vy:0})
  g.air=.5;g.tick(.01)
  assert(g.owner?.team!==side&&g.setPiece==="Indirect",'second touch')
 }
 console.log("PASS both halves, both teams, foul area, penalty, offside flag and illegal second touch")
}
