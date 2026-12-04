// Fictional woodland track, surveyed against the shipped GCT1 landcover in tile -7_-13.
// Centre: 1.2 km northeast of Woodley; sampled corridor avoids roads, buildings, rail and water.
export const MX_SITE=Object.freeze({x:-1610,z:-3122,ang:Math.PI/6,scale:.65,half:3.7,edge:4.7,name:'Woodley Woodland MX'});
const N=[[-48,-33],[0,-33],[47,-33],[58,-12],[42,8],[10,5],[-1,20],[30,35],[6,47],[-40,42],[-61,12]];
const S=MX_SITE,c=Math.cos(S.ang)*S.scale,s=Math.sin(S.ang)*S.scale;
const raw=[];
for(let j=0;j<N.length;j++){
  const [a,b,d,e]=[-1,0,1,2].map(k=>N[(j+k+N.length)%N.length]);
  for(let i=0;i<32;i++){
    const t=i/32,u=t*t,w=u*t;
    const [x,z]=[0,1].map(k=>.5*(2*b[k]+(-a[k]+d[k])*t+(2*a[k]-5*b[k]+4*d[k]-e[k])*u+(-a[k]+3*b[k]-3*d[k]+e[k])*w));
    raw.push([S.x+x*c-z*s,S.z+x*s+z*c]);
  }
}
const cumulative=[0];for(let i=0;i<raw.length;i++){const a=raw[i],b=raw[(i+1)%raw.length];cumulative.push(cumulative.at(-1)+Math.hypot(b[0]-a[0],b[1]-a[1]));}
export const MX_LENGTH=cumulative.at(-1);
const wrap=d=>((d%MX_LENGTH)+MX_LENGTH)%MX_LENGTH;
export function mxPoint(distance){
  const d=wrap(distance+27);let lo=0,hi=raw.length;
  while(lo+1<hi){const mid=(lo+hi)>>1;if(cumulative[mid]<=d)lo=mid;else hi=mid;}
  const a=raw[lo],b=raw[(lo+1)%raw.length],f=(d-cumulative[lo])/(cumulative[lo+1]-cumulative[lo]);
  return {x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,heading:Math.atan2(b[1]-a[1],b[0]-a[0]),s:wrap(distance)};
}
const count=Math.ceil(MX_LENGTH), step=MX_LENGTH/count;
export const MX_ROWS=Array.from({length:count},(_,i)=>mxPoint(i*step));
const grid=new Map(), cell=8, key=(x,z)=>Math.floor(x/cell)+','+Math.floor(z/cell);
for(let i=0;i<count;i++){
  const a=MX_ROWS[i],b=MX_ROWS[(i+1)%count];
  for(let x=Math.floor((Math.min(a.x,b.x)-9)/cell);x<=Math.floor((Math.max(a.x,b.x)+9)/cell);x++)
    for(let z=Math.floor((Math.min(a.z,b.z)-9)/cell);z<=Math.floor((Math.max(a.z,b.z)+9)/cell);z++){
      const k=x+','+z;let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(i);
    }
}
export function mxNearest(x,z){
  if(Math.abs(x-S.x)>60||Math.abs(z-S.z)>60)return null;
  const ids=grid.get(key(x,z));if(!ids)return null;
  let best=null,bd=Infinity;
  for(const i of ids){
    const a=MX_ROWS[i],b=MX_ROWS[(i+1)%count],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz;
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l2)),rx=x-a.x-dx*t,rz=z-a.z-dz*t,d=rx*rx+rz*rz;
    if(d<bd){bd=d;best={i,t,d:Math.sqrt(d),off:(-dz*rx+dx*rz)/Math.sqrt(l2),s:wrap((i+t)*step)};}
  }
  return best;
}
export function onMxPlot(x,z,r=0){const q=mxNearest(x,z);return !!q&&q.d<S.edge+.7+Math.min(3,Math.max(0,r));}
// Raised dirt tabletop and three rolling whoops; smooth takeoff/landing, no discontinuity.
function hump(s,start,len,h){const t=(s-start)/len;return t>0&&t<1?h*Math.sin(Math.PI*t)**2:0;}
export function mxJump(s){s=wrap(s);return hump(s,5,15,1.35)+hump(s,67,12,.85)+hump(s,116,5,.25)+hump(s,122,5,.30)+hump(s,128,5,.28)+hump(s,184,12,.9);}
export function mxBank(s){
  const a=mxPoint(s-4).heading,b=mxPoint(s+4).heading,d=Math.atan2(Math.sin(b-a),Math.cos(b-a));
  return Math.max(-.45,Math.min(.45,d*.7));
}
export function mxVenue(height=()=>47.4){
  const n=Math.round(MX_LENGTH/4),line=Array.from({length:n},(_,i)=>{const p=mxPoint(i*MX_LENGTH/n);return [p.x,height(p.x,p.z)??47.4,p.z,S.half];});
  const grid=Array.from({length:6},(_,i)=>{const back=4+Math.floor(i/2)*6,j=(n-Math.round(back*n/MX_LENGTH))%n,p=mxPoint(j*MX_LENGTH/n),side=(i%2?1:-1)*1.25;return [p.x-Math.sin(p.heading)*side,p.z+Math.cos(p.heading)*side,p.heading,j];});
  return {id:'woodley-mx',name:S.name,kind:'circuit',type:'circuit',mx:true,laps:3,prize:1200,start:0,roads:[],line,grid,checkpoints:[.19,.38,.57,.76,.9].map(f=>Math.floor(n*f)).concat(0)};
}
