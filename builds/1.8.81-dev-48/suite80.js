{
const check=(a,name)=>{if(!a)throw Error(name)}
const seen80=new Set();let count=0,min=1,max=0
const matrix=new zt()
const scene=new bl
const control=Object.assign(Object.create(ZN.prototype),{G:{world:{hours:()=>22}},clusterC:document.createElement("canvas"),screenC:document.createElement("canvas"),clusterT:{},screenT:{}})
for(const [k,d] of Object.entries(Os)){
 if(d.driver||d.wheels===2||k.startsWith("bus"))continue
 const b=vK(k,d),V={model:k,def:d,ph:{ax:4,ay:6,rpm:4550,gear:3},sp:21}
 const p=wYt(k,d,b);check(p.model===k&&!seen80.has(p.seat),"profile "+k);seen80.add(p.seat)
 const s=EYt(b,wYt(k,d,b),vYt(k,d,null,b))
 check(s.wheel.attributes.position.array.every(Number.isFinite),"wheel "+k)
 const c=s.anchors.cluster,W=b.wheel
 const seat={x:b.eyeX+(b.kind==="sport"?.06:0),y:b.eye+.06,z:b.driver,ahead:12,yaw:0}
 seat64(seat,b,V)
 const pitch=Math.atan(seat.dip/12)
 const height=(x,y)=>.5+Math.tan(Math.atan2(seat.y-y,x-seat.x)-pitch)/2/Math.tan(35*Math.PI/180)
 const dial=height(c.x,c.y),top=height(W.x-W.r*Math.sin(W.tilt),W.y+W.r*Math.cos(W.tilt))
 const sky=height(b.ws1,b.roofY)
 const mirror=s.anchors.mirrors[0].c;check(height(mirror.x,mirror.y)>.02&&height(mirror.x,mirror.y)<.5,"mirror "+k)
 min=Math.min(min,dial);max=Math.max(max,dial)
 console.log(k,top.toFixed(3),dial.toFixed(3),sky.toFixed(3),s.static.index.count/3)
 check(top<dial&&top>.48&&dial<.953&&seat.y<b.roofY-.09&&seat.x<W.x-.34,'framing '+k)
 check(s.static.attributes.position.array.every(Number.isFinite),'geo '+k)
 const rig={Lc:b,tag76:tag76(scene,s.anchors.mirrors[0],b.kind,{})}
 control.cur=rig
 for(const dark of [false,true]){control.dark76=dark;control.drawCluster(V);control.drawScreen(V)}
 for(let j=0;j<100;j++)swing76(rig,V,.016,j===0)
 if(rig.tag76)check(Math.abs(rig.tag76.rotation.x)<.51&&rig.tag76.geometry.attributes.position.array.every(Number.isFinite),'tag')
 count++
}
console.log("PASS",count,"cars",min,max)
for(const hz of [20,30,60,90,120]){
 const n={};let peak=0
 for(let i=0;i<hz*4;i++)peak=Math.max(peak,sweep76(n,.76,1/hz))
 for(let i=0;i<hz*2;i++)sweep76(n,0,1/hz)
 check(n.wPhase===0&&peak>.96,"wipe "+hz)
}
console.log("PASS rain and park")
}
