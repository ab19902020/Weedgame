import {net,ISL,T,lc,H,F_DRIVE,F_BRIDGE,F_TUNNEL} from './scan.mjs';
const NAMES=['grass','road','pave','bldg','water','wood','farm','park','parking','rail','path','garden','plaza','pitch','allot','scrub','cemetery','hard','brown','sand'];
for(const k of ['london','manchester','liverpool','bristol']){const n=new Array(20).fill(0);let t=0;for(const v of T.values())if(v.k===k){for(const c of v.lc)n[c]++;t++}
const s=n.reduce((a,b)=>a+b);console.log(k,t,'tiles',NAMES.map((q,i)=>q+' '+(n[i]/s*100).toFixed(1)).join(', '))}
// rotated boxes: every 16 m, 6 angles; a cell is good when open ground
const OK=new Set([0,5,6,7,10,13,14,15,17,18,12,8]);
const anyRoad=e=>!net.dead[e]&&(net.flags[e]&F_DRIVE);
function boxes(k,W,D,best=8){const out=[];
 for(const [key,x0,z0,x1,z1] of ISL){if(key!==k)continue;
 for(let cx=x0*256;cx<(x1+1)*256;cx+=16)for(let cz=z0*256;cz<(z1+1)*256;cz+=16){if(!OK.has(lc(cx,cz)))continue;
  for(let a=0;a<6;a++){const an=a*Math.PI/6-Math.PI/2+.0001,c=Math.cos(an),s=Math.sin(an);let bad=0,n=0,lo=1e9,hi=-1e9,soft=0,wood=0;
   const lim=Math.ceil((W/8+1)*(D/8+1)*.02);
   outer:for(let u=-W/2;u<=W/2;u+=8)for(let v=-D/2;v<=D/2;v+=8){const x=cx+c*u-s*v,z=cz+s*u+c*v,q=lc(x,z);n++;if(!OK.has(q)){if(++bad>lim)break outer}else if(q===5)wood++;const y=H(x,z);if(y<lo)lo=y;if(y>hi)hi=y}
   if(bad>lim)continue;out.push({x:Math.round(cx),z:Math.round(cz),a:+an.toFixed(3),bad,n,r:+(hi-lo).toFixed(1),y:+lo.toFixed(1),w:+(wood/n).toFixed(2)})}}}
 out.sort((p,q)=>p.bad-q.bad||p.r-q.r);const pick=[];for(const o of out){if(pick.length>=best)break;if(pick.some(p=>Math.hypot(p.x-o.x,p.z-o.z)<250))continue;
  const r=net.nearest(o.x,o.z,Math.hypot(W,D)/2+90,anyRoad);if(!r)continue;o.road=Math.round(Math.hypot(r.x-o.x,r.z-o.z));if(net.nearest(o.x,o.z,Math.min(W,D)/2-6,anyRoad))continue;pick.push(o)}
 return [out.length,pick]}
for(const k of ['london','manchester','liverpool','bristol'])for(const [n,W,D] of [['mx',160,112],['kart',110,70]]){const [c,p]=boxes(k,W,D);console.log(k,n,c);for(const o of p)console.log('  ',JSON.stringify(o))}
