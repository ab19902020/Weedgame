// Bring visible Three.js triangles into a native wgpu render pass.
let framesDrawn=0
globalThis.sceneFrame=(scene,camera)=>{
 if(!camera.isPerspectiveCamera||scene!==GC.scene||GC.frame<28||framesDrawn>=2)return
 if(framesDrawn===1&&GC.frame<35)return
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true)
 const m=camera.matrixWorldInverse.clone(),p=camera.projectionMatrix.elements
 const counts={meshes:0,crowd:0,instances:0,unsupported:0,far:0,skinned:0,repacked:0,groups:0,textured:0}
 scene.traverseVisible(obj=>{
  if(!obj.isMesh||!obj.layers.test(camera.layers))return
  const geo=obj.geometry,pos=geo.attributes.position,idx=geo.index?.array
  const multiple=Array.isArray(obj.material),mat=multiple?obj.material.find(m=>m?.visible):obj.material
  if(!mat?.visible||mat.opacity===0)return
  if(obj.poseTable87){
   m.multiplyMatrices(camera.matrixWorldInverse,obj.matrixWorld)
   if(crowd87(obj,(points,colors)=>{
    const first=geo.drawRange.start,n=Math.min(idx.length-first,geo.drawRange.count)
    if(n<3)return
    const data=new Float64Array([...m.elements,0,points.length,idx.byteOffset,idx.BYTES_PER_ELEMENT,first,n,0,255])
    meshNative(data.buffer,points.buffer,idx.buffer,colors.buffer)
    counts.crowd++;counts.instances++
   })){counts.meshes++;return}
  }
  if(!pos||pos.itemSize!==3||obj.isBatchedMesh){console.log("Unsupported mesh",obj.name,geo.type,Object.keys(geo.attributes).join(","));counts.unsupported++;return}
  let a=pos.array
  const view=obj.matrixWorld.clone()
  if(!obj.isSkinnedMesh&&(pos.isInterleavedBufferAttribute||pos.normalized||!(a instanceof Float32Array))){
   a=new Float32Array(pos.count*3)
   for(let j=0;j<pos.count;j++){a[3*j]=pos.getX(j);a[3*j+1]=pos.getY(j);a[3*j+2]=pos.getZ(j)}
   counts.repacked++
  }
  if(obj.isSkinnedMesh){
   a=new Float32Array(pos.count*3);const point=obj.position.clone()
   for(let j=0;j<pos.count;j++)obj.getVertexPosition(j,point).toArray(a,j*3)
   counts.skinned++
  }
  let color=({terrain:0x587140,ground:0x464950,markings:0xf4edc9,plants:0x507237,buildings:0xad745a})[obj.name]??(geo.attributes.wDepth?0x377381:mat.color?.getHex?.()??0x9eabb0)
  const attr=geo.attributes,colors=attr.color
  let palette=null
  if(colors||attr.bA||attr.surf){
   palette=new Uint32Array(pos.count)
   const brick=[0x99614d,0xc8a383,0xad715b,0xa8553c,0xe0d8ca,0xc39b71,0xcac6bc,0x926154]
   const road=[0x35373b,0x878681,0x979891,0x5d6163,0x888681,0x75443f,0x929488]
   const srgb=v=>Math.min(255,Math.round(Math.sqrt(Math.max(v,0))*255))
   for(let j=0;j<pos.count;j++){
    let rgb=color
    if(attr.bA)rgb=Math.abs(attr.normal.getY(j))>.65?0x5a5351:brick[attr.bA.getY(j)&7]
    else if(obj.name==='ground'&&attr.surf)rgb=road[Math.floor(attr.surf.getX(j))%7]
    else if(colors)rgb=srgb(colors.getX(j))*65536+srgb(colors.getY(j))*256+srgb(colors.getZ(j))
    palette[j]=rgb
   }
  }
  // dev-87 Cal mesh uses a single texture and a known vertex/index layout.
  const cal=obj.isSkinnedMesh&&pos.count===22444&&idx?.length===96000&&attr.uv
  if(cal){
   palette=new Uint32Array(pos.count)
   const pack=x=>Math.round(Math.min(1,Math.max(0,x))*4095)
   for(let i=0;i<pos.count;i++)palette[i]=(pack(attr.uv.getX(i))<<12)|pack(attr.uv.getY(i))
   counts.textured++
  }
  const range=geo.drawRange,first=range.start,n=Math.min(range.count,(idx?.length??pos.count)-first)
  if(n<3)return
  counts.meshes++
  for(let k=0;k<(obj.isInstancedMesh?obj.count:1);k++){
   if(obj.isInstancedMesh){obj.getMatrixAt(k,view);view.premultiply(obj.matrixWorld)}
   m.multiplyMatrices(camera.matrixWorldInverse,view)
   const e=m.elements
   if(geo.boundingSphere){
    const {center:c,radius:r}=geo.boundingSphere,R=r*m.getMaxScaleOnAxis()
    const z=-(e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14])
    if(z+R<0||z-R>400||Math.abs(e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12])>Math.max(z,0)/p[0]+R*2){counts.far++;continue}
   }
   for(const group of multiple?geo.groups:[{start:first,count:n}]){
   const mtl=multiple?obj.material[group.materialIndex]:mat
   if(!mtl?.visible||mtl.opacity===0)continue
   const left=Math.max(first,group.start),right=Math.min(first+n,group.start+group.count)
   if(right-left<3)continue
   if(multiple)counts.groups++
   const tint=multiple?(mtl.color?.getHex?.()??color):color
   const data=new Float64Array([...e,a.byteOffset,a.length,idx?.byteOffset??0,idx?.BYTES_PER_ELEMENT??0,left,right-left,tint,cal?254:attr.bA?253:255])
   meshNative(data.buffer,a.buffer,idx?.buffer??a.buffer,palette?.buffer??null)
   counts.instances++
   }
  }
 })
 const near=camera.near,far=camera.far
 const c=camera.matrixWorld.elements
 presentNative(new Float64Array([p[0],p[5],far/(near-far),far*near/(near-far),c[0],c[1],c[2],c[4],c[5],c[6],c[12],c[13],c[14]]).buffer)
 console.log('SCENE',GC.frame,JSON.stringify(counts))
 framesDrawn++
}
