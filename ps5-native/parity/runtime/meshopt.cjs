// Expand required meshopt buffers at build time with the decoder already in dev-87.
const fs=require('fs'),path=require('path')
const root=path.resolve(process.argv[2]||'www'),out=path.resolve(process.argv[3]||'cache/unpacked')
const src=fs.readFileSync(path.join(root,'app.js'),'utf8')
const a=src.indexOf('Ra=(function(){var o14="b9H79'),b=src.indexOf(';var ah=',a)
if(a<0||b<0)throw Error('Unexpected decoder in dev-87')
const decoder=Function('return '+src.slice(a+3,b))()
const ext='EXT_meshopt_compression'
;(async()=>{
 await decoder.ready
 let files=0,views=0
 for(const name of fs.readdirSync(root,{recursive:true}).filter(s=>s.endsWith('.glb'))){
  const file=fs.readFileSync(path.join(root,name)),end=file.readUInt32LE(12)+20
  const g=JSON.parse(file.subarray(20,end)),bin=file.subarray(end+8)
  if(!g.extensionsUsed?.includes(ext))continue
  const blobs=[bin];let offset=bin.length
  for(const view of g.bufferViews){
   const m=view.extensions?.[ext];if(!m)continue
   if(m.buffer!==0||view.byteLength!==m.count*m.byteStride)throw Error(name)
   const l=m.byteOffset||0,buf=await decoder.decodeGltfBufferAsync(m.count,m.byteStride,bin.subarray(l,l+m.byteLength),m.mode,m.filter)
   view.buffer=0;view.byteOffset=offset;delete view.extensions[ext]
   if(!Object.keys(view.extensions).length)delete view.extensions
   const pad=(-buf.length)&3;blobs.push(buf,Buffer.alloc(pad));offset+=buf.length+pad;views++
  }
  if(g.bufferViews.some(v=>v.buffer!==0))throw Error(name)
  for(const key of ['extensionsUsed','extensionsRequired'])if(g[key])g[key]=g[key].filter(x=>x!==ext)
  g.buffers=[{byteLength:offset}]
  const str=Buffer.from(JSON.stringify(g)),json=Buffer.concat([str,Buffer.alloc((-str.length)&3,32)])
  const u=(...arr)=>Buffer.from(new Uint32Array(arr).buffer)
  const target=path.join(out,name);fs.mkdirSync(path.dirname(target),{recursive:true})
  fs.writeFileSync(target,Buffer.concat([u(0x46546c67,2,28+json.length+offset,json.length,0x4e4f534a),json,u(offset,0x004e4942),...blobs]))
  console.log('Decoded',name);files++
 }
 console.log(files,'GLBs',views,'compressed buffer views')
})()
