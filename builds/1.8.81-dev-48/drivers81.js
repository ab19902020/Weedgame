// Share the street citizens' atlas. Pose just the upper body and two arms.
// The source mesh faces +Z, the vehicle faces +X. Origin is the eye position.
let pack81=null
function citizenSeat81(src){
 const p=src.attributes.position.array,sk=src.attributes.skin.array,uv=src.attributes.uv.array,n=src.attributes.normal.array
 let sx=0,sz=0,heads=0
 const arms=[[],[]],min=[1,1]
 for(let i=0;i<p.length/3;i++){
  const j=i*3,y=p[j+1],b=sk[i*4]
  if(y>1.59&&y<1.71){sx+=p[j];sz+=p[j+2];heads++}
  if(b===3||b===4){arms[b-3].push(j);min[b-3]=Math.min(min[b-3],y)}
 }
 sx/=heads;sz/=heads
 // Trace the arm centreline in the authored pose to preserve sleeve volume.
 const lines=arms.map((arm,h)=>Array.from({length:24},(_,k)=>{
  const y=min[h]+(1.47-min[h])*k/23
  let x=0,z=0,total=0
  for(const j of arm){
   const w=1/(1+((p[j+1]-y)/.061)**4)
   x+=p[j]*w;z+=p[j+2]*w;total+=w
  }
  return [x/total,z/total]
 }))
 const data=[],coords=[],idx=[],map=new Map(),ix=src.index.array
 for(let j=0;j<ix.length;j+=3){
  if(Math.max(...[ix[j],ix[j+1],ix[j+2]].map(i=>p[3*i+1]))<.91&&![ix[j],ix[j+1],ix[j+2]].some(i=>sk[4*i]>=3))continue
  for(let l=j;l<j+3;l++){
   const i=ix[l],k=i*3
   if(!map.has(i)){
    const h=sk[i*4]-3,Y=p[k+1],head=Sn((Y-1.49)/.095,0,1)
    let x=p[k+2]-sz*head-.045*(1-head),y=Y-1.65,z=-p[k]+sx*head
    let nx=n[k+2],ny=n[k+1],nz=-n[k],grip=0,side=0
    if(h===0||h===1){
     const f=Sn((Y-min[h])/(1.47-min[h]),0,1)*23,q=Math.min(22,Math.floor(f)),t=f-q
     const line=lines[h],cx=line[q][0]*(1-t)+line[q+1][0]*t,cz=line[q][1]*(1-t)+line[q+1][1]*t
     const u=(1.405-Y)/.31,w=Sn((u-.65)/.56,0,1),join=Sn((1.44-Y)/.12,0,1)
     const angle=.37+1.54*w,co=Math.cos(angle),si=Math.sin(angle)
     side=h===0?-1:1
     const X=.02+.127*u+.179*Math.max(0,u-.89),H=-.245-.258*u+.412*Math.max(0,u-.89)
     x+=join*(X+co*(p[k+2]-cz)-x)
     y+=join*(H+si*(p[k+2]-cz)-y)
     z+=join*(side*(.218-.08*Sn(u-.82,0,1))-(p[k]-cx)-z)
     const n0=nx;nx=co*nx-si*ny;ny=si*n0+co*ny
     grip=Sn((u-.79)/1.02,0,1)
     const curl=Sn((u-1.83)/.41,0,1)
     if(curl>0){
      x=x*(1-curl)+(.459+.036*Math.sin(curl*3.14))*curl
      y=y*(1-curl)+(-.319+.018*Math.cos(curl*3.14))*curl
      z=z*(1-.46*curl)+.132*side*.46*curl
     }
    }
    map.set(i,coords.length/2)
    data.push(x,y,z,nx,ny,nz,head,grip,side,Sn((Y-.96)/.56,0,1))
    coords.push(uv[2*i],uv[2*i+1])
   }
   idx.push(map.get(i))
  }
 }
 return {data:Float32Array.from(data),uv:Float32Array.from(coords),index:Uint16Array.from(idx)}
}
class Drivers81{
 constructor(scene,pack){
  this.models=pack.models.slice(0,14).map(citizenSeat81)
  const g=this.geo=new Zt
  for(const [attr,size] of [['position',3],['normal',3],['uv',2]])g.setAttribute(attr,new ee(new Float32Array(26000*size),size).setUsage(ve))
  g.setIndex(new ee(new Uint16Array(112000),1).setUsage(ve))
  const m=new vt({map:pack.atlas81,roughness:.79,side:Ot})
  this.mesh=new at(g,m);this.mesh.frustumCulled=false;this.mesh.visible=false;scene.add(this.mesh)
  this.start()
 }
 start(){this.v=0;this.i=0;this.count=0}
 draw(a,M,yaw,turn,dip,slump){
  const model=this.models[a.person81]
  if(!model||this.count>=14||this.v+model.uv.length/2>26000||this.i+model.index.length>112000)return false
  this.count++
  const {data:P,index,uv}=model,g=this.geo,B=M.elements,xyz=g.attributes.position.array,n=g.attributes.normal.array
  const co=Math.cos(yaw),si=Math.sin(yaw),ct=Math.cos(turn),st=Math.sin(turn),cd=Math.cos(slump*.88),sd=Math.sin(slump*.88)
  g.attributes.uv.array.set(uv,this.v*2)
  for(let i=0;i<index.length;i++)g.index.array[this.i++]=index[i]+this.v
  for(let i=0;i<P.length;i+=10){
   const x=P[i],y=P[i+1],z=P[i+2],nx=P[i+3],ny=P[i+4],nz=P[i+5],h=P[i+6],gr=P[i+7],side=P[i+8],lean=P[i+9]
   const X=a.x+x+h*((co*cd-1)*x-si*z+sd*(y+.115))+(dip+slump*.139)*lean*(1-gr)
   const Y=a.y+y+h*((cd-1)*(y+.115)-sd*x)-lean*slump*.126+gr*(.052*(ct-1)-side*.14*st-slump*.112)
   const Z=a.z+z+h*(si*x+(co-1)*z)+gr*(side*.14*(ct-1)+.052*st)+slump*.046*lean
   const N=nx+h*((co*cd-1)*nx-si*nz+sd*ny),U=ny+h*((cd-1)*ny-sd*nx),V=nz+h*(si*nx+(co-1)*nz)
   const j=this.v++*3
   for(let k=0;k<3;k++){
    xyz[j+k]=B[k]*X+B[k+4]*Y+B[k+8]*Z+B[k+12]
    n[j+k]=B[k]*N+B[k+4]*U+B[k+8]*V
   }
  }
  return true
 }
 finish(){
  const g=this.geo
  this.mesh.visible=this.i>0;g.setDrawRange(0,this.i)
  if(!this.i)return
  for(const b of [g.index,g.attributes.position,g.attributes.normal,g.attributes.uv]){
   b.clearUpdateRanges();b.addUpdateRange(0,b===g.index?this.i:this.v*b.itemSize);b.needsUpdate=true
  }
 }
}
function occupant81(v){
 return !!(v.seated71&&v.patient71&&v.patient71.mode==='inCar'&&!v.patient71.gone&&!v.patient71.carried&&!v.player&&!v.burnt&&!v.burning)
}
function visibleCab81(v){
 return civil71(v)||occupant81(v)||!!(v.seated71&&v.glass71&&!v.burnt&&!v.burning&&!v.player&&!v.hidden)
}
function pose81(a,v,time,steering){
 const dt=Sn(time-(a.frame81??time),0,.12)
 a.frame81=time
 const down=a.hp<=0||v.patient71?.dead
 a.sag81=(a.sag81||0)+((down?1:0)-(a.sag81||0))*(1-Math.exp(-dt*6))
 a.turn81=(a.turn81||0)+(steering-(a.turn81||0))*(1-Math.exp(-dt*11))
 const target=down?.18:a.turn81*.69+.048*Math.sin(time*1.35+a.phase)+(v.ind===1?.21:v.ind===2?-.21:0)
 a.look81=(a.look81??target)+(target-(a.look81??target))*(1-Math.exp(-dt*6.8))
 a.flinch81=(a.flinch81||0)*Math.exp(-dt*4.2)
 a.dip81=(a.dip81||0)+((v.brake?.025:0)+a.flinch81*.05-(a.dip81||0))*(1-Math.exp(-dt*13))
}
