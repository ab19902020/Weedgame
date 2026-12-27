import fs from 'node:fs';import {net,ISL,T,lc,H,F_DRIVE,F_BRIDGE,F_TUNNEL} from './scan.mjs';
const man=JSON.parse(fs.readFileSync('/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/world/manifest.json'));
const [k,mode]=process.argv.slice(2);
const city=man.cities.find(c=>c.key===k),af=city.airfield;if(mode==='af'){console.log(k,JSON.stringify(af).slice(0,300));process.exit()}
const pl=JSON.parse(fs.readFileSync(`/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/world/city/${k}/places.json`));
const OK=new Set([0,6,7,15,17,18,5,10]);const anyRoad=e=>!net.dead[e]&&(net.flags[e]&F_DRIVE);const goodRoad=e=>anyRoad(e)&&!(net.flags[e]&(F_BRIDGE|F_TUNNEL))&&!net.layer[e];
const W=+process.argv[4],D=+process.argv[5],MAXR=+process.argv[6]||4,SHOW=+process.argv[7]||14;
// trees stand on tiles as pk? points; landmarks to keep clear of
const lm=pl.landmarks.map(l=>[l.x??l.o?.[0]??0,l.z??l.o?.[1]??0,l.name||l.id||'']);
const out=[];const AF=af&&(af.x!=null?[af.x,af.z]:af.a?[(af.a[0]+af.b[0])/2,(af.a[1]+af.b[1])/2]:null);
for(const [key,x0,z0,x1,z1] of ISL){if(key!==k)continue;for(let cx=x0*256;cx<(x1+1)*256;cx+=16)for(let cz=z0*256;cz<(z1+1)*256;cz+=16){if(!OK.has(lc(cx,cz)))continue;
 for(let a=0;a<6;a++){const an=a*Math.PI/6-Math.PI/2+.0001,c=Math.cos(an),s=Math.sin(an);let bad=0,n=0,lo=1e9,hi=-1e9,wood=0,soft=0,hard=0;
  const lim=Math.ceil((W/8+1)*(D/8+1)*.012);
  o:for(let u=-W/2;u<=W/2;u+=8)for(let v=-D/2;v<=D/2;v+=8){const x=cx+c*u-s*v,z=cz+s*u+c*v,q=lc(x,z);n++;if(!OK.has(q)){if(++bad>lim)break o}else if(q===5)wood++;else if(q===17||q===18)hard++;const y=H(x,z);if(y<lo)lo=y;if(y>hi)hi=y}
  if(bad>lim||hi-lo>MAXR||hi===lo)continue;out.push({x:cx,z:cz,a:+an.toFixed(3),bad,r:+(hi-lo).toFixed(1),y:+lo.toFixed(1),w:+(wood/n).toFixed(2),h:+(hard/n).toFixed(2)})}}}
const R=Math.hypot(W,D)/2;out.sort((p,q)=>(p.bad*2+p.r+p.w*3)-(q.bad*2+q.r+q.w*3));const pick=[];
for(const o of out){if(pick.length>=SHOW)break;if(pick.some(p=>Math.hypot(p.x-o.x,p.z-o.z)<220))continue;if(AF&&Math.hypot(o.x-AF[0],o.z-AF[1])<750)continue;
 if(net.nearest(o.x,o.z,Math.min(W,D)/2+2,anyRoad))continue;const r=net.nearest(o.x,o.z,R+45,goodRoad);if(!r)continue;
 let nl=1e9,nn='';for(const l of lm){const d=Math.hypot(l[0]-o.x,l[1]-o.z);if(d<nl){nl=d;nn=l[2]}}if(nl<Math.min(W,D)/2+20)continue;
 o.road=Math.round(Math.hypot(r.x-o.x,r.z-o.z));o.lm=Math.round(nl)+' '+nn;const d=man.districts.map(d=>[Math.hypot(d.x-o.x,d.z-o.z)/d.r,d.name]).sort((a,b)=>a[0]-b[0])[0];o.d=d[1]+' '+d[0].toFixed(1);pick.push(o)}
console.log(k,W,D,out.length);for(const o of pick)console.log(' ',JSON.stringify(o));
