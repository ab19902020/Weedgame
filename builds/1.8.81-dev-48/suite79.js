{
const game={scene:new bl,camera:new Xn(73,2,.09,300),quality:"low",Q:new URLSearchParams(),vehicleRenderer:{meshes:{},heroCars:new HN(new bl)}}
const cockpit=new ZN(game),rig=cockpit.driveArms
rig.load()
for(let i=0;i<400&&rig.state===1;i++)await new Promise(r=>setTimeout(r,20))
if(!rig.ready)throw Error("arm rig")
let count=0,shoulders=0,visible=0
rig.root.traverse(o=>{
 if(!o.isSkinnedMesh)return
 let a=o.geometry.attributes
 console.log(o.material.name,a.position.count,!!o.userData.paint79)
 if(!o.userData.paint79||!a.color)throw Error("missing details")
 for(const b of Object.values(a))if(!b.array.every(Number.isFinite)||b.count!==a.position.count)throw Error("attribute")
 for(let i=0;i<a.position.count;i++)if(Math.abs(a.skinWeight.array.slice(4*i,4*i+4).reduce((x,y)=>x+y,0)-1)>.005)throw Error("weights "+i)
 for(const j of new Set(o.geometry.index.array)){
  for(let k=0;k<4;k++)if(a.skinWeight.array[j*4+k]>.5&&o.skeleton.bones[a.skinIndex.array[j*4+k]].name.includes('Shoulder'))shoulders++
  visible++
 }
})
console.log("rig",visible,shoulders)
if(shoulders||visible<1200)throw Error("sleeve cut")
const world=new zt()
for(const name of ['sports','rangerover','van','saloon']){
 let maxGap=0
 const v={model:name,def:Os[name],ph:{ax:0,ay:0,rpm:1000,gear:1},sp:3}
 const b=cockpit.layout(name,v.def)
 game.camera.position.set(b.eyeX-.05,b.eye,b.driver)
 for(let j=0;j<100;j++){
  if(cockpit.cur)cockpit.cur.tS=performance.now()/1000-.033
  v.handSkin=[11829861,9002566,12817525][Math.floor(j/20)%3]
  v.handCloth=j<50?3230040:13113378
  cockpit.place(v,world,.58*Math.sin(j*.11))
  rig.root.updateMatrixWorld(true)
  rig.root.traverse(o=>{
   const a=o.userData.paint79
   if(!a)return
   const got=o.material.color.clone().multiply(a.base).getHex()
   if(got!==(a.sleeve?v.handCloth:v.handSkin===11829861?0xad8577:v.handSkin))throw Error([name,j,got,v.handSkin,rig.skin79,rig.lastSkin79,rig.root.visible].join(" "))
  })
  rig.root.traverse(o=>{if(o.isBone&&!o.matrixWorld.elements.every(Number.isFinite))throw Error("invalid bone")})
  for(let i=0;i<2;i++){const gap=rig.arms.palm(i?"L":"R").p.distanceTo(cockpit._af.hands[i].p);maxGap=Math.max(maxGap,gap)}
  if(cockpit.cur.Lc!==b&&cockpit.cur.Lc.kind!==b.kind)throw Error("stale cockpit");if(!rig.root.visible||!cockpit.cur.ownArms)throw Error("fallback")
  count++
 }
 if(maxGap>.005)throw Error("hand alignment");console.log("PASS full steering cycle",name,maxGap)
}
console.log("PASS",count,"frames")
}
