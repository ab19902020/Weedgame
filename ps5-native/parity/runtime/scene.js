// Bring visible Three.js triangles into a native wgpu render pass.
let framesDrawn=0
globalThis.sceneFrame=(scene,camera)=>{
 if(!camera.isPerspectiveCamera||scene!==GC.scene||GC.frame<28||framesDrawn>=2)return
 if(framesDrawn===1&&GC.frame<35)return
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true)
 const m=camera.matrixWorldInverse.clone(),p=camera.projectionMatrix.elements
 const counts={meshes:0,instances:0,unsupported:0,far:0,skinned:0}
 scene.traverseVisible(obj=>{
  if(!obj.isMesh||!obj.layers.test(camera.layers))return
  const geo=obj.geometry,pos=geo.attributes.position,idx=geo.index?.array
  const mat=Array.isArray(obj.material)?obj.material[0]:obj.material
  if(!mat?.visible||mat.opacity===0)return
  if(!pos||pos.itemSize!==3||pos.isInterleavedBufferAttribute||!(pos.array instanceof Float32Array)||obj.isBatchedMesh){counts.unsupported++;return}
  let a=pos.array
  const view=obj.matrixWorld.clone()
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
   const data=new Float64Array([...e,a.byteOffset,a.length,idx?.byteOffset??0,idx?.BYTES_PER_ELEMENT??0,first,n,color])
   meshNative(data.buffer,a.buffer,idx?.buffer??a.buffer,palette?.buffer??null)
   counts.instances++
  }
 })
 const near=camera.near,far=camera.far
 presentNative(new Float64Array([p[0],p[5],far/(near-far),far*near/(near-far)]).buffer)
 console.log('SCENE',GC.frame,JSON.stringify(counts))
 framesDrawn++
}
