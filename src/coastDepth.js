// Incremental camera-local bathymetry, sampled from the same terrain as collision.
export const DEPTH_N=192, DEPTH_STEP=4, DEPTH_SIZE=DEPTH_N*DEPTH_STEP;
export const encodeDepth=d=>Math.round(Math.max(0,Math.min(255,(d+2)*255/22)));
export const decodeDepth=b=>b*22/255-2;
// (v1.4.9) 16 bits of it: the high byte in red (as before), the low byte in blue. 8 bits was 9 cm a step, over a metre
// of a gently shelving beach, and the waves coming in along the depth (seaSwash.js) broke in terraces. (The two
// bytes are filtered apart and added back in the shader: filtering is linear, so the sum is the filtered depth.)
export const encodeDepth16=d=>Math.round(Math.max(0,Math.min(65535,(d+2)*65535/22)));
export const decodeDepth16=(hi,lo)=>(hi*256+lo)*22/65535-2;
export function coastDepthAt(tiles,island,x,z){
 const ix=Math.floor(x/256),iz=Math.floor(z/256),t=tiles.tiles.get(ix+'_'+iz);
 if(island.hasLand(ix,iz))return [-2,255];
 if(!t?.data?.heights)return [20,0,1];   // (unknown: open sea with no tile loaded; the grid shelves it from its known neighbours, below)
 const h=t.data.heights,gx=Math.min(63.99999,Math.max(0,(x-ix*256)/4)),gz=Math.min(63.99999,Math.max(0,(z-iz*256)/4)),i=gx|0,j=gz|0,a=gx-i,b=gz-j,k=j*65+i;
 const y=a>=b?h[k]+a*(h[k+1]-h[k])+b*(h[k+66]-h[k+1]):h[k]+b*(h[k+65]-h[k])+a*(h[k+66]-h[k+65]);
 return [island.seaY-y,0];
}
// (v1.4.9) rock at the water: the cliff face, or the boulders and shingle at its foot (island.js shoreCover: 21, 20)
export function rockAt(tiles,x,z){
 const t=tiles.tileAt?.(x,z),sc=t?.data?.shoreCover;if(!sc)return false;
 const lx=Math.floor((x-t.data.ox)/2),lz=Math.floor((z-t.data.oz)/2),v=sc[Math.min(127,Math.max(0,lz))*128+Math.min(127,Math.max(0,lx))];
 return v===20||v===21;
}
export class CoastDepthGrid{
 constructor(){this.data=new Uint8Array(DEPTH_N*DEPTH_N*4);this.data.fill(255);for(let i=0;i<this.data.length;i+=4){this.data[i+1]=0;this.data[i+3]=0;}this.cliffs=[];this.work=new Uint8Array(this.data.length);this.job=null;this.x=1e9;this.z=1e9;this.rev=-1;}
 update(tiles,island,x,z){
  const ox=Math.floor(x/96)*96-DEPTH_SIZE/2,oz=Math.floor(z/96)*96-DEPTH_SIZE/2,rev=tiles.loaded||0;
  if(!this.job&&(ox!==this.x||oz!==this.z||rev!==this.rev))this.job={x:ox,z:oz,row:0,rev};
  const job=this.job;if(!job)return false;const end=Math.min(DEPTH_N,job.row+16);
  for(let j=job.row;j<end;j++)for(let i=0;i<DEPTH_N;i++){const [dep,land,unk]=coastDepthAt(tiles,island,job.x+(i+.5)*DEPTH_STEP,job.z+(j+.5)*DEPTH_STEP),k=(j*DEPTH_N+i)*4;if(!this.unk)this.unk=new Uint8Array(DEPTH_N*DEPTH_N);this.unk[j*DEPTH_N+i]=unk?1:0;const e=encodeDepth16(dep);this.work[k]=e>>8;this.work[k+1]=land;this.work[k+2]=e&255;this.work[k+3]=land?0:rockAt(tiles,job.x+(i+.5)*DEPTH_STEP,job.z+(j+.5)*DEPTH_STEP)?255:0;}
  job.row=end;if(end<DEPTH_N)return false;this.shelve();this.rocks(job.x,job.z);this.data.set(this.work);this.x=job.x;this.z=job.z;this.rev=job.rev;this.job=null;return true;
 }
 // (v1.6.1) where no tile's loaded the sea was taken as 20 m deep, so the water's colour and swell changed at a hard,
 // straight edge beside the shallows that were loaded. Instead the unknown water shelves away from the nearest known
 // depth, about 1 in 11 (a chamfer distance pass each way over the grid: cheap, once per refresh)
 shelve(){
  const N=DEPTH_N,W=this.work,U=this.unk;if(!U)return;let any=0;for(let k=0;k<N*N;k++)if(U[k]){any=1;break;}if(!any)return;
  const D=new Float32Array(N*N);for(let k=0;k<N*N;k++)D[k]=U[k]?99:decodeDepth16(W[k*4],W[k*4+2]);
  const s1=.36,s2=.51;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;if(!U[k])continue;let v=D[k];
   if(i>0)v=Math.min(v,D[k-1]+s1);if(j>0){v=Math.min(v,D[k-N]+s1);if(i>0)v=Math.min(v,D[k-N-1]+s2);if(i<N-1)v=Math.min(v,D[k-N+1]+s2);}D[k]=v;}
  for(let j=N-1;j>=0;j--)for(let i=N-1;i>=0;i--){const k=j*N+i;if(!U[k])continue;let v=D[k];
   if(i<N-1)v=Math.min(v,D[k+1]+s1);if(j<N-1){v=Math.min(v,D[k+N]+s1);if(i<N-1)v=Math.min(v,D[k+N+1]+s2);if(i>0)v=Math.min(v,D[k+N-1]+s2);}D[k]=v;}
  for(let k=0;k<N*N;k++)if(U[k]){const e=encodeDepth16(Math.min(20,Math.max(D[k],.5)));W[k*4]=e>>8;W[k*4+2]=e&255;}
 }
 // (v1.4.9) the rock: the cliffs and the rock at their feet (rockAt) in the alpha, spread 16 m out into the water and fading, for the
 // surge round them (island.js IslandOcean); and the feet of the cliffs, where the waves break against them, for the
 // spray thrown up the face (seaSpray.js): water from 0 to 2.5 m deep with rock within 8 m, one every 12 m or so, with
 // the way to the rock
 rocks(ox,oz){
  const N=DEPTH_N,W=this.work,raw=new Uint8Array(N*N);let any=0;
  for(let k=0;k<N*N;k++)if(W[k*4+3]){raw[k]=1;any=1;}
  const cl=this.cliffs=[];if(!any)return;
  const dep=k=>decodeDepth16(W[k*4],W[k*4+2]),taken=new Set();
  for(let j=2;j<N-2;j++)for(let i=2;i<N-2;i++){
   const k=j*N+i,d=dep(k);if(d<0||d>2.5||W[k*4+1])continue;
   let rx=0,rz=0,n=0;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(raw[(j+b)*N+i+a]){rx+=a;rz+=b;n++;}
   if(!n)continue;const key=((i/3)|0)+'_'+((j/3)|0);if(taken.has(key))continue;taken.add(key);
   const l=Math.hypot(rx,rz)||1;cl.push({x:ox+(i+.5)*DEPTH_STEP,z:oz+(j+.5)*DEPTH_STEP,d,nx:rx/l,nz:rz/l,g:1});
  }
  // the alpha spread out: four cells (16 m) round each rock cell, fading
  const A=new Float32Array(N*N),B=new Float32Array(N*N);for(let k=0;k<N*N;k++)A[k]=raw[k];
  for(let pass=0;pass<2;pass++){const S=pass?B:A,D=pass?A:B;for(let j=0;j<N;j++)for(let i=0;i<N;i++){let m=0;for(let o=-4;o<=4;o++){const q=pass?j+o:i+o;if(q<0||q>=N)continue;const v=S[pass?q*N+i:j*N+q]*(1-Math.abs(o)/5);if(v>m)m=v;}D[j*N+i]=m;}}
  for(let k=0;k<N*N;k++)W[k*4+3]=Math.round(A[k]*255);
 }
}
