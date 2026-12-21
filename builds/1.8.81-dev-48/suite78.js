{
const check=(a,m)=>{if(!a)throw Error(m)}
const out=[]
for(const mx of [false,true]){
 const kit=raceLid78(mx,mx?0xf4f1e7:0xd41020,mx?0xef4b14:0xf6f7ee)
 const parts=[]
 for(const key of ['shell','trim','lens']){
  const geo=kit[key];if(!geo)continue
  const attrs=geo.toNonIndexed().attributes
  const data={key}
  for(const k of ['position','normal','color']){
   const a=attrs[k].array
   check(a.every(Number.isFinite),k)
   data[k]=Array.from(a)
  }
  parts.push(data)
  console.log(mx?"MX":"GP",key,attrs.position.count/3)
 }
 out.push(parts)
}
disk73.writeFileSync("lid78.json",JSON.stringify(out))
const scene=new bl,traffic={list:[]},sys=new sO({scene,traffic})
for(let i=0;i<12;i++)traffic.list.push({id:i,def:Os[i%2?'f1':'f1b'],player:i===0,livery:i,sp:33,ph:{steer:.3,ay:-7,ax:4},_bm:new zt().makeTranslation(i*3,0,0)})
for(let j=0;j<90;j++)sys.update()
for(const m of sys.layers)check(m.count===12&&m.instanceMatrix.array.every(Number.isFinite),'field')
traffic.list[0].camInside=true;traffic.list[2].hidden=true;sys.update();check(sys.shell.count===10,'camera')
traffic.list.length=0;sys.update();check(sys.visor.count===0,'clear')
console.log("PASS both Formula cars, 12 liveries, cockpit, hidden, cleanup")
for(let i=0;i<10;i++){
 const a=yut("mx",i),b=yut("mx",i)
 check(a!==b&&a.children[0].geometry===b.children[0].geometry&&a.children.length===2,"cache")
}
console.log("PASS ten MX schemes, shared geometry")
}
{
 const bytes=disk73.readFileSync("assets/www/characters/cal.glb")
 const actor=await new os().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 const scene=new bl,root=new Gt,body=actor.scene,head=body.getObjectByName("Head"),v={id:"brother0",look:{h:1},mxBike:{skin:"mx_orange"}}
 scene.add(root);root.add(body)
 const h={head,root,body};Kut(h,v,true)
 for(let j=0;j<120;j++){
  root.rotation.y=j*.05;head.rotation.y=.4*Math.sin(j*.1);head.rotation.x=.15*Math.cos(j*.13)
  fVt(h,v);scene.updateMatrixWorld(true)
  if(h.helmet.position.distanceTo(head.getWorldPosition(new G))>.001||!h.helmet.matrixWorld.elements.every(Number.isFinite))throw Error("head mount")
 }
 console.log("PASS 120 Cal head transforms")
}
