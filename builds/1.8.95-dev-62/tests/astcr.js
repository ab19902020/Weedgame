// packs a 512x512 piece of real pictures; returns blocks and source as base64
const A=__ev('A62'),d=DEV,part=__ev('astcPart62');const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const pick=[...TEXS].filter(([t])=>t.format==='rgba8unorm-srgb'&&t.width>=512&&t.height>=512&&t.mipLevelCount>1).slice(0,window.AN||8);const out=[];
for(const[t,q]of pick){const W=t.width,H=t.height,L=t.depthOrArrayLayers,m=Math.max(0,Math.log2(Math.min(W,H)/512)|0),w=W>>m,h=H>>m,ly=Math.min(3,L-1);const N=512;
const low=d.createBuffer({size:4,usage:128|4|8}),ub=d.createBuffer({size:32,usage:64|8}),fk=d.createTexture({size:[W,H,L],mipLevelCount:t.mipLevelCount,format:'astc-4x4-unorm-srgb',usage:7});const rb=d.createBuffer({size:128*128*16,usage:9}),rr=d.createBuffer({size:N*N*4,usage:9}),ce=d.createCommandEncoder();d.queue.writeBuffer(low,0,new Uint32Array([255]));
// only the first 512 wide piece: rows of w/4 blocks
const row=Math.ceil(w/4*16/256)*256;part(ce,t,fk,m,ly,w,h,0,128,true,low,ub);const big=d.createBuffer({size:row*128,usage:9});ce.copyBufferToBuffer(A.out,0,big,0,row*128);const rlow=d.createBuffer({size:4,usage:9});ce.copyBufferToBuffer(low,0,rlow,0,4);ce.copyTextureToBuffer({texture:t,mipLevel:m,origin:[0,0,ly]},{buffer:rr,bytesPerRow:N*4},[N,N,1]);d.queue.submit([ce.finish()]);await big.mapAsync(1);await rr.mapAsync(1);await rlow.mapAsync(1);const src=new Uint8Array(big.getMappedRange()),bl=new Uint8Array(128*128*16);for(let y=0;y<128;y++)bl.set(src.subarray(y*row,y*row+2048),y*2048);
out.push({n:q[1],m,low:new Uint32Array(rlow.getMappedRange())[0],a:b64(bl),r:b64(new Uint8Array(rr.getMappedRange()))});fk.destroy()}
return JSON.stringify(out)
