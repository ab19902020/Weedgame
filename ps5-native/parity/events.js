// Host bindings for the dev-87 incident director supplied by bake.cjs.
class at {
 constructor(){
  this.position={set(x,y,z){Object.assign(this,{x,y,z})}}
  this.rotation={set(x,y,z){Object.assign(this,{x,y,z})}}
 }
 removeFromParent(){}
}
const compass28=(p,q)=>["N","NE","E","SE","S","SW","W","NW"][(Math.round(Math.atan2(q.x-p.x,p.z-q.z)*4/Math.PI)+8)%8],team59=()=>false
let run
function begin(){
 const r={open59:true,active:true,time:0,ring59:0,popFeed:notice,sfx(){},
   pn88:{on:true,L:{man:true},c:[],spin:c=>spin(c.id)}}
 const g={brothers:{me:{}},traffic:{list:[]},peds:{list:[]},carDyn:{makeLoose:true},
  fleet58:{fr:{get:()=>({g:{far:true},m:true})}},tiles:{ground:height,bodyClear:free},
  scene:{add(){}},hud:{banner:notice}}
 run=new Incidents87({g,r,began:true,crT:0})
}
function update(dt,x,y,z,h,hp,n){
 const g=run.g,r=run.r;r.time+=dt
 Object.assign(g.brothers.me,{x,y,z,heading:h,hp})
 g.traffic.list=[]
 for(let i=0;i<n;i++)g.traffic.list.push({id:i,kind:'traffic',def:{mass:1200},x:traffic(i,0),y:traffic(i,1),z:traffic(i,2),heading:traffic(i,3),v:traffic(i,4)})
 run.tick(dt)
 const p=run.plane?.mesh
 if(p?.visible)jet(p.position.x,p.position.y,p.position.z,p.rotation.y,p.rotation.z,p.rotation.x,run.plane.hit?1:0)
 const wave=1+Math.floor(r.time/45)
 const noise=run.noise
 difficulty(run.target(36,wave),run.delay(wave),run.boost,r.time<r.rush28?1:0,noise?.x||0,noise?.z||0,noise?.range||0)
}
begin()
