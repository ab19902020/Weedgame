// the swap itself, with a plain copy (or magenta when SWM=1) in place of the packed picture
const A=__ev('A62'),d=DEV;GC.skyBake.update=()=>{};GC.ibl.update=()=>{};for(let i=0;i<120;i++)MY(1/60,true);await VW([-2857+0,60,-2194],[-2830,58,-2194],{n:1}).catch(()=>{});
A.be=GC.renderer.backend;A.d=d;A.on=true;A.fmt='rgba8unorm-srgb';A.pipe=1;
const mag=d.createBuffer({size:16777216,usage:4|8});{const u=new Uint32Array(4194304).fill(0xffff00ff);d.queue.writeBuffer(mag,0,u)}
window.__part=(ce,raw,pk,mip,layer,w,h,y0,rows)=>{const H=Math.min(rows*4,h-y0*4);if(window.SWM)ce.copyBufferToTexture({buffer:mag,bytesPerRow:Math.ceil(w*4/256)*256},{texture:pk,mipLevel:mip,origin:[0,y0*4,layer]},[w,H,1]);else ce.copyTextureToTexture({texture:raw,mipLevel:mip,origin:[0,y0*4,layer]},{texture:pk,mipLevel:mip,origin:[0,y0*4,layer]},[w,H,1])};__ev('astcPart62=(...a)=>window.__part(...a)');
window.PK=A.list.map(q=>q.t);const n0=A.list.length;const t0=performance.now();let n=0;while(performance.now()-t0<120000&&(A.list.length||A.job)){MY(1/60,false);GC.frame++;__ev('astcTick62')(GC.renderer._textures);n++;if(A.job)await d.queue.onSubmittedWorkDone();else await PF.wait(5)}
return JSON.stringify({n0,done:A.n,mb:A.mb|0,skip:A.skip,left:A.list.length,msg:A.msg,sec:(performance.now()-t0)/1000|0})+' '+GERR.slice(0,3).join(' // ')
