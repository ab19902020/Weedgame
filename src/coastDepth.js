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
 if(!t?.data?.heights)return [20,0];
 const h=t.data.heights,gx=Math.min(63.99999,Math.max(0,(x-ix*256)/4)),gz=Math.min(63.99999,Math.max(0,(z-iz*256)/4)),i=gx|0,j=gz|0,a=gx-i,b=gz-j,k=j*65+i;
 const y=a>=b?h[k]+a*(h[k+1]-h[k])+b*(h[k+66]-h[k+1]):h[k]+b*(h[k+65]-h[k])+a*(h[k+66]-h[k+65]);
 return [island.seaY-y,0];
}
export class CoastDepthGrid{
 constructor(){this.data=new Uint8Array(DEPTH_N*DEPTH_N*4);this.data.fill(255);for(let i=0;i<this.data.length;i+=4)this.data[i+1]=0;this.work=new Uint8Array(this.data.length);this.job=null;this.x=1e9;this.z=1e9;this.rev=-1;}
 update(tiles,island,x,z){
  const ox=Math.floor(x/96)*96-DEPTH_SIZE/2,oz=Math.floor(z/96)*96-DEPTH_SIZE/2,rev=tiles.loaded||0;
  if(!this.job&&(ox!==this.x||oz!==this.z||rev!==this.rev))this.job={x:ox,z:oz,row:0,rev};
  const job=this.job;if(!job)return false;const end=Math.min(DEPTH_N,job.row+16);
  for(let j=job.row;j<end;j++)for(let i=0;i<DEPTH_N;i++){const [dep,land]=coastDepthAt(tiles,island,job.x+(i+.5)*DEPTH_STEP,job.z+(j+.5)*DEPTH_STEP),k=(j*DEPTH_N+i)*4;const e=encodeDepth16(dep);this.work[k]=e>>8;this.work[k+1]=land;this.work[k+2]=e&255;this.work[k+3]=255;}
  job.row=end;if(end<DEPTH_N)return false;this.data.set(this.work);this.x=job.x;this.z=job.z;this.rev=job.rev;this.job=null;return true;
 }
}
