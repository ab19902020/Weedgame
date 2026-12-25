// ---- 1.8.95: the big colour pictures (house fronts, cars, signs) are packed by the graphics chip itself, 4 bytes a pixel down to 1.
// Less to fetch for every pixel drawn, which is what makes a phone slow and warm. Only while playing, a small piece at a time, and only
// if this chip passes a test first; a picture with see-through parts, or one that changes, stays as it is.
var A62={on:null,list:[],job:null,wait:0,f:0,n:0,mb:0,skip:0,fmt:"astc-4x4-unorm-srgb"};
var ASTC62=`struct U{w:u32,h:u32,bx:u32,by:u32,row:u32,y0:u32,layer:u32,srgb:u32};
@group(0)@binding(0)var src:texture_2d_array<f32>;@group(0)@binding(1)var<storage,read_write>out:array<u32>;@group(0)@binding(2)var<uniform>u:U;@group(0)@binding(3)var<storage,read_write>low:atomic<u32>;
fn enc(c:vec3f)->vec3f{return select(c*12.92,1.055*pow(max(c,vec3f(.0031308)),vec3f(1./2.4))-.055,c>vec3f(.0031308));}
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)g:vec3u){
 if(g.x>=u.bx||g.y+u.y0>=u.by){return;}
 var p:array<vec3f,16>;var m=vec3f(0.);var lo=1.;var a0=vec3f(1.);var a1=vec3f(0.);let o=vec2u(g.x,g.y+u.y0)*4u;
 for(var i=0u;i<16u;i++){let q=min(o+vec2u(i&3u,i>>2u),vec2u(u.w-1u,u.h-1u));let t=textureLoad(src,q,u.layer,0);var c=clamp(t.rgb,vec3f(0.),vec3f(1.));if(u.srgb!=0u){c=enc(c);}p[i]=c;m+=c;lo=min(lo,t.a);a0=min(a0,c);a1=max(a1,c);}
 m=m/16.;atomicMin(&low,u32(lo*255.+.5));
 var xx=0.;var xy=0.;var xz=0.;var yy=0.;var yz=0.;var zz=0.;for(var i=0u;i<16u;i++){let d=p[i]-m;xx+=d.x*d.x;xy+=d.x*d.y;xz+=d.x*d.z;yy+=d.y*d.y;yz+=d.y*d.z;zz+=d.z*d.z;}
 var v=a1-a0;if(xy<0.&&yy>=xx){v.x=-v.x;}else if(xy<0.){v.y=-v.y;}if(select(xz,yz,yy>xx)<0.){v.z=-v.z;}
 for(var k=0;k<4;k++){v=vec3f(dot(vec3f(xx,xy,xz),v),dot(vec3f(xy,yy,yz),v),dot(vec3f(xz,yz,zz),v));let l=max(max(abs(v.x),abs(v.y)),abs(v.z));if(l<1e-9){v=vec3f(.577);break;}v=v/l;}
 v=normalize(v);var t0=1e9;var t1=-1e9;for(var i=0u;i<16u;i++){let d=dot(p[i]-m,v);t0=min(t0,d);t1=max(t1,d);}
 var e0=vec3u(clamp(m+v*t0,vec3f(0.),vec3f(1.))*255.+.5);var e1=vec3u(clamp(m+v*t1,vec3f(0.),vec3f(1.))*255.+.5);
 if(e1.x+e1.y+e1.z<e0.x+e0.y+e0.z){let s=e0;e0=e1;e1=s;}
 let b0=vec3f(e0)/255.;let ax=vec3f(e1)/255.-b0;let dd=max(dot(ax,ax),1e-9);
 var w=vec2u(0u);for(var i=0u;i<16u;i++){let q=u32(clamp(dot(p[i]-b0,ax)/dd,0.,1.)*7.+.5);
  for(var b=0u;b<3u;b++){if(((q>>b)&1u)!=0u){let k=127u-(i*3u+b);if(k>=96u){w.y|=1u<<(k-96u);}else{w.x|=1u<<(k-64u);}}}}
 // block mode 4x4, 8 steps; one part; plain RGB ends, 8 bits each from bit 17
 let r=e0.x|(e1.x<<8u)|(e0.y<<16u)|(e1.y<<24u);let s=e0.z|(e1.z<<8u);
 let n=g.y*u.row+g.x*4u;out[n]=0x53u|(8u<<13u)|(r<<17u);out[n+1u]=(r>>15u)|(s<<17u);out[n+2u]=(s>>15u)|w.x;out[n+3u]=w.y;}`;
var CMP62=`@group(0)@binding(0)var a:texture_2d<f32>;@group(0)@binding(1)var b:texture_2d<f32>;@group(0)@binding(2)var<storage,read_write>o:array<atomic<u32>,2>;@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)g:vec3u){let x=sqrt(textureLoad(a,g.xy,0).rgb);let y=sqrt(textureLoad(b,g.xy,0).rgb);let e=abs(x-y);let m=u32(max(max(e.x,e.y),e.z)*1000.);atomicMax(&o[0],m);atomicAdd(&o[1],m);}`;
function astcStart62(be){A62.be=be;const d=A62.d=be.device;if(!be.isWebGPUBackend||!d?.features?.has("texture-compression-astc")||P.Q.get("astc")==="0"){A62.on=false;return}A62.on="test";
 (async()=>{A62.pipe=await d.createComputePipelineAsync({layout:"auto",compute:{module:d.createShaderModule({code:ASTC62}),entryPoint:"main"}});
  const cmp=await d.createComputePipelineAsync({layout:"auto",compute:{module:d.createShaderModule({code:CMP62}),entryPoint:"main"}});
  // from here to the end of the block nothing waits, so that the error scope holds only this
  d.pushErrorScope("validation");A62.out=d.createBuffer({size:65536*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC});
  // the test: a small coloured picture is packed, unpacked by the chip and compared
  const N=32,src=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,b=(x>>2)+(y>>2),t=((x&3)+(y&3))/6;src[i]=b%3===0?40+190*t:200-90*t;src[i+1]=b%3===1?60+150*t:90+60*t;src[i+2]=b%3===2?220-180*t:50+50*t;src[i+3]=255}
  const raw=d.createTexture({size:[N,N],format:"rgba8unorm-srgb",usage:6}),pk=d.createTexture({size:[N,N],format:"astc-4x4-unorm-srgb",usage:6});d.queue.writeTexture({texture:raw},src,{bytesPerRow:N*4},[N,N]);
  const low=d.createBuffer({size:4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),ce=d.createCommandEncoder();d.queue.writeBuffer(low,0,new Uint32Array([255]));astcPart62(ce,raw,pk,0,0,N,N,0,8,true,low,d.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}));
  const res=d.createBuffer({size:8,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),rd=d.createBuffer({size:8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),pa=ce.beginComputePass();pa.setPipeline(cmp);pa.setBindGroup(0,d.createBindGroup({layout:cmp.getBindGroupLayout(0),entries:[{binding:0,resource:raw.createView()},{binding:1,resource:pk.createView()},{binding:2,resource:{buffer:res}}]}));pa.dispatchWorkgroups(N/8,N/8);pa.end();ce.copyBufferToBuffer(res,0,rd,0,8);d.queue.submit([ce.finish()]);const eq=d.popErrorScope();A62.step=1;
  await rd.mapAsync(1);A62.step=2;const r=new Uint32Array(rd.getMappedRange());A62.err=[r[0],r[1]/N/N];rd.unmap();const e=await eq;A62.on=!e&&A62.err[0]<90&&A62.err[1]<16;if(e)A62.msg=e.message;for(const b of[raw,pk,low,res,rd])b.destroy()})().catch(e=>{A62.on=false;A62.msg=String(e)})}
function astcPart62(ce,raw,pk,mip,layer,w,h,y0,rows,srgb,low,ub){const d=A62.d,bx=Math.ceil(w/4),by=Math.ceil(h/4),row=Math.ceil(bx*16/256)*64;d.queue.writeBuffer(ub,0,new Uint32Array([w,h,bx,by,row,y0,layer,srgb?1:0]));
 const p=ce.beginComputePass();p.setPipeline(A62.pipe);p.setBindGroup(0,d.createBindGroup({layout:A62.pipe.getBindGroupLayout(0),entries:[{binding:0,resource:raw.createView({dimension:"2d-array",baseMipLevel:mip,mipLevelCount:1})},{binding:1,resource:{buffer:A62.out}},{binding:2,resource:{buffer:ub}},{binding:3,resource:{buffer:low}}]}));const n=Math.min(rows,by-y0);p.dispatchWorkgroups(Math.ceil(bx/8),Math.ceil(n/8));p.end();
 ce.copyBufferToTexture({buffer:A62.out,bytesPerRow:row*4,rowsPerImage:n},{texture:pk,mipLevel:mip,origin:[0,y0*4,layer]},[bx*4,n*4,1])}
// a picture has reached the graphics chip: is it one worth packing later?
function astcSee62(tex){if(A62.on===false||tex.isVideoTexture||tex.isRenderTargetTexture||tex.isCompressedTexture)return;const seen=tex.n62=(tex.n62||0)+1;if(seen>1){A62.list=A62.list.filter(q=>q.t!==tex);if(seen>3)return}A62.list.push({t:tex,at:performance.now()})}
function astcTick62(textures){const now=performance.now();if(A62.old&&P.frame>A62.old[1]){A62.old[0].destroy();A62.old=null}if(A62.on===null){if(P.renderer?.backend?.isWebGPUBackend){if(P.frame>240)astcStart62(P.renderer.backend)}else{A62.on=false;A62.list=[]}return}if(A62.on!==true||P.loading?.active)return;
 const be=A62.be,d=A62.d;let j=A62.job;
 if(!j){if(!A62.list.length||A62.old||now<A62.wait)return;const i=A62.list.findIndex(q=>now-q.at>5000);if(i<0)return;const{t}=A62.list.splice(i,1)[0],g=be.get(t),D8=g.textureDescriptorGPU;if(!D8||!g.texture||D8.format!=="rgba8unorm-srgb"||D8.mipLevelCount<2||D8.sampleCount>1)return;const{width:w,height:h,depthOrArrayLayers:l=1}=D8.size;if(w%4||h%4||w*h*l<2e6||t.isCubeTexture||t.isDataTexture&&t.version>1)return;
  j=A62.job={t,g,v:t.version,raw:g.texture,w,h,l,m:D8.mipLevelCount,mip:0,layer:0,y:0,low:d.createBuffer({size:4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),ub:d.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),pk:d.createTexture({label:(t.name||"")+" packed",size:[w,h,l],mipLevelCount:D8.mipLevelCount,format:A62.fmt,usage:7})};d.queue.writeBuffer(j.low,0,new Uint32Array([255]));return}
 const quit=()=>{for(const b of[j.low,j.ub])b.destroy();A62.job=null;A62.wait=now+400};
 if(j.done){if(j.done===1)return;const good=j.done===2&&j.t.version===j.v&&be.get(j.t).texture===j.raw;if(!good){j.pk.destroy();A62.skip++;quit();return}
  // swap: every binding that shows this picture is made anew on its next use
  const s=textures.get(j.t);j.g.texture=j.pk;for(const k of Object.keys(j.g))if(k.startsWith("view-"))delete j.g[k];for(const b of s.bindGroups||[]){const n=be.get(b);n.groups=void 0;n.versions=void 0}j.t.version++;j.t.n62--;s.version=j.t.version;s.generation="p"+j.t.version;s.packed62=true;W62.g++;W62.n=1;const old=j.raw;A62.old=[old,P.frame+40];A62.n++;A62.mb+=j.w*j.h*j.l*4*1.33*.75/1048576;quit();return}
 if(j.t.version!==j.v||be.get(j.t).texture!==j.raw){j.pk.destroy();quit();return}
 if((A62.f=(A62.f+1)%2))return;
 let left=32768;d.pushErrorScope("validation");const ce=d.createCommandEncoder();do{const w=Math.max(1,j.w>>j.mip),h=Math.max(1,j.h>>j.mip),bx=Math.ceil(w/4),by=Math.ceil(h/4),rows=Math.max(8,Math.min(by-j.y,Math.floor(left/bx)&~7||8));astcPart62(ce,j.raw,j.pk,j.mip,j.layer,w,h,j.y,rows,true,j.low,j.ub);left-=bx*rows;j.y+=rows;if(j.y>=by){j.y=0;if(++j.mip>=j.m){j.mip=0;if(++j.layer>=j.l){j.done=1;break}}}break}while(left>0);
 let rd=null;if(j.done){rd=d.createBuffer({size:4,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});ce.copyBufferToBuffer(j.low,0,rd,0,4)}d.queue.submit([ce.finish()]);const k=j;d.popErrorScope().then(e=>{if(e){k.err=1;A62.msg=e.message}});
 if(j.done){rd.mapAsync(1).then(()=>{const a=new Uint32Array(rd.getMappedRange())[0];rd.unmap();rd.destroy();k.done=!k.err&&a>=250?2:3}).catch(()=>{k.done=3})}}
