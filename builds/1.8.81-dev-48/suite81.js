{
const fs=globalThis.fs81
const check=(b,k)=>{if(!b)throw Error(k)}
let count=0
const models=new Map
for(const f of fs.readdirSync('assets/www/vehicles').filter(s=>s.endsWith('.json'))){
 const j=JSON.parse(fs.readFileSync('assets/www/vehicles/'+f)),h=j.layout
 const c=Uint8Array.from(fs.readFileSync('assets/www/vehicles/'+f.replace('.json','.bin'))).buffer
 for(const x of j.cars){
  const geo=new Zt(),u=new Float32Array(c,h.position.offset+x.vStart*12,x.vCount*3),v=new Uint8Array(c,h.part.offset+x.vStart,x.vCount),A=h.index.type==="u32"?new Uint32Array(c,h.index.offset+x.iStart*4,x.iCount):new Uint16Array(c,h.index.offset+x.iStart*2,x.iCount)
  geo.setAttribute("position",new ee(u,3));geo.setAttribute("part",new ee(Float32Array.from(v),1));geo.setIndex(new ee(A,1))
  models.set(x.name,geo)
 }
}
for(const [k,d] of Object.entries(Os)){
 if(d.driver||d.wheels===2||k.startsWith("bus"))continue
 const geo=models.get(k),b=vK(k,d,ra[k]?null:fYt(geo,d)),V={model:k,def:d}
 const W=b.wheel,seat={x:b.eyeX+(b.kind==="sport"?.06:0),y:b.eye+Math.min(.06,b.roofY-.11-b.eye),z:b.driver,ahead:12,yaw:0}
 seat64(seat,b,V)
 const pitch=Math.atan(seat.dip/12)
 const pos=(x,y)=>.5+Math.tan(Math.atan2(seat.y-y,x-seat.x)-pitch)/2/Math.tan(35*Math.PI/180)
 const top=pos(W.x-W.r*Math.sin(W.tilt),W.y+W.r*Math.cos(W.tilt)),sky=pos(b.ws1,b.roofY),road=pos(b.ws0,b.scut),dash=pos(b.dashBack,b.dashTop+.05)
 const limit=Math.min(top,road,dash),cut=seat.y/Math.tan(Math.atan((limit-.5)*2*Math.tan(35*Math.PI/180))+pitch)
 const cl=EYt(b,wYt(k,d,b),vYt(k,d,geo,b)).anchors.cluster,dial=pos(cl.x,cl.y)
 console.log(k,...[seat.x>=b.ws1?0:sky,top,road,dash,limit,pos(14,0),cut,dial,b.roofY-seat.y].map(x=>x.toFixed(3)))
 check(dial<.96&&dial>top,'dial '+k+' '+dial+' '+top)
 check(cut>0&&cut<8&&limit-pos(14,0)>.04,'sight '+k)
 for(const q of [-1,0,1]){
  let s={x:b.eyeX+(b.kind==="sport"?.06:0)+q*.045,y:b.eye+.048+q*.013,z:b.driver+q*.03,ahead:12,yaw:q*.061}
  seat64(s,b,V)
  check(s.y<b.roofY-.09&&s.x<W.x-.334&&s.y>b.scut+.11&&Number.isFinite(s.dip),'travel '+k)
 }
 count++
}
check(count===47,'coverage')
console.log("PASS",count,"road cabins with measurements where available")
for(const [k,d] of Object.entries(Os))if(d.driver){
 const s={x:d.driver.fwd,y:d.driver.eye,z:d.driver.side,yaw:0,dip:1.05,ahead:12}
 seat64(s,null,{def:d,model:k})
 check(s.x<d.L*.5&&s.y>d.wr&&s.dip>0,'driver '+k)
 console.log('PASS independent driver seat',k)
}
}
