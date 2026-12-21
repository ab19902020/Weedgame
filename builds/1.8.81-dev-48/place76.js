{
const game={scene:new bl,camera:new Xn(73,2,.09,300),quality:"low",Q:new URLSearchParams(),vehicleRenderer:{meshes:{}}}
const cockpit=new ZN(game)
cockpit.driveArms.pose=()=>false
const world=new zt()
for(const name of ['sports','rangerover','van','saloon']){
 const v={model:name,def:Os[name],ph:{ax:0,ay:0,rpm:1000,gear:1},sp:3}
 for(let j=0;j<10;j++){
  v.lights=j>=5;v.ph.ay=j-5
  cockpit.place(v,world,Math.sin(j))
  const obj=cockpit.cur
  obj.grp.updateMatrixWorld(true)
  obj.grp.traverse(m=>{if(!m.matrixWorld.elements.every(Number.isFinite))throw Error(name)})
  if(!obj.grp.visible||!obj.hands[0].visible||!obj.mirrors.length)throw Error("cabin")
 }
 console.log("PASS cockpit assembly and update",name)
}
}
