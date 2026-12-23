// load a worker.js in Node: returns tile(key)->built tile
const fs=require('fs'),v8=require('v8'),path=require('path');
module.exports=(WWW,NET)=>{const N=v8.deserialize(fs.readFileSync(NET));const res=[];
 global.self={postMessage:o=>res.push(o)};global.fetch=async u=>{const b=fs.readFileSync(path.join(WWW,u));return new Response(b)};
 (0,eval)(fs.readFileSync(process.env.WORKER||path.join(WWW,'worker.js'),'utf8'));self.onmessage({data:N.msg});
 return {N,tile:async(key,lod=0)=>{res.length=0;await self.onmessage({data:{type:'tile',url:'world/tiles/'+key+'.bin',key,lod}});return res[0]}}};
