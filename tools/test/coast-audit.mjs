// Run with npm ci && node tools/test/coast-audit.mjs. Uses actual shipped world files.
import fs from 'node:fs';
import zlib from 'node:zlib';
import {decode} from '../../src/data.js';
import {Network} from '../../src/network.js';
import {repairGaps,alignRoads} from '../../src/roadProfile.js';
import {cleanSignals,motorwayLayout,kerbBusStops,applyStops,barriers,applyWidths} from '../../src/roadDetail.js';
import {IslandModel,PAD_SITES as COASTAL_SITES,COASTAL_BEACHES} from '../../src/island.js';
import {clipToIsland} from '../../src/coastClip.js';
import {connectCoast} from '../../src/coastRoads.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../../www/world/'+p,import.meta.url),'utf8'));
const raw=zlib.inflateSync(fs.readFileSync(new URL('../../www/world/network.bin',import.meta.url)));
const data=decode(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
const addedBridges=repairGaps(data);cleanSignals(data);
const net=new Network(data);net.addedBridges=addedBridges;
const optional=p=>{try{return read(p)}catch{return null}};
alignRoads(net,optional('rail.json'));motorwayLayout(net);kerbBusStops(net);applyStops(net,optional('stops.json'));barriers(net);applyWidths(net,optional('widths.json'));
const I=new IslandModel(read('manifest.json'),read('coast_edges.json'));
clipToIsland(net,I);const roads=connectCoast(net,I,COASTAL_SITES,COASTAL_BEACHES);
console.table(roads.report);
for(const p of roads.paths)for(let i=1;i<p.p.length;i++){const a=p.p[i-1],b=p.p[i],L=Math.hypot(b[0]-a[0],b[2]-a[2]);if(Math.abs(a[1]-b[1])>(p.walk?.25:.14)*L+.005)throw Error('Grade exceeded');}
console.log('Connected',roads.report.filter(r=>r.connected).length,'of',roads.report.length);
console.log('Unresolved',roads.report.filter(r=>!r.connected||r.walkAccess===false).map(r=>r.name).join(', '));
const missing=roads.report.filter(r=>!r.connected||r.walkAccess===false);
for(const r of missing)console.log('Approaches',r.name,JSON.stringify(r.approaches));
if(roads.report.length!==COASTAL_SITES.length+COASTAL_BEACHES.length||missing.length)process.exitCode=1;

const trunk=net.nearest(0,0,1500,e=>!net.dead[e]&&net.classes[net.cls[e]]==='primary'&&(net.flags[e]&16));
if(!trunk)throw Error('Missing central Reading road');
function reachable(reverse){
 const seen=new Uint8Array(net.nNodes),queue=[net.ea[trunk.e]];
 seen[queue[0]]=1;
 for(let i=0;i<queue.length;i++){
  const halves=(reverse?net.inD:net.outD).get(queue[i]);
  for(const h of halves){
   const n=reverse?net.startNode(h):net.endNode(h);
   if(!seen[n]){seen[n]=1;queue.push(n);}
  }
 }
 return seen;
}
const outbound=reachable(false),inbound=reachable(true);
for(const r of roads.report)if(r.connected&&(!outbound[r.node]||!inbound[r.node]))
 throw Error('No round trip from central Reading to '+r.name);

const footprints=new Map();
function ringsAt(ix,iz){
 const key=ix+'_'+iz;
 if(!I.hasLand(ix,iz))return [];
 if(footprints.has(key))return footprints.get(key);
 const raw=zlib.inflateSync(fs.readFileSync(new URL('../../www/world/tiles/'+key+'.bin',import.meta.url)));
 const a=decode(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)).arrays;
 let ri=0,ci=0;const rings=[];
 for(const count of a.bP||[])for(let k=0;k<count;k++){
  const n=a.bR[ri++],ring=[];
  for(let j=0;j<n;j++,ci++)if(!k)ring.push([ix*256+a.bC[ci*2]/10,iz*256+a.bC[ci*2+1]/10]);
  if(!k&&n>=3)rings.push(ring);
 }
 footprints.set(key,rings);return rings;
}
function nearRing(x,z,ring,radius){
 let inside=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [ax,az]=ring[j],[bx,bz]=ring[i],dx=bx-ax,dz=bz-az;
  if((az>z)!==(bz>z)&&x<ax+dx*(z-az)/dz)inside=!inside;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
  if(Math.hypot(x-ax-t*dx,z-az-t*dz)<radius)return true;
 }
 return inside;
}
for(const path of roads.paths)for(let i=1;i<path.p.length;i++){
 const a=path.p[i-1],b=path.p[i],steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/2));
 const radius=path.width/2+(path.walk?0:1.4);
 for(let j=0;j<=steps;j++){
  const f=j/steps,x=a[0]+f*(b[0]-a[0]),z=a[2]+f*(b[2]-a[2]);
  for(let ix=Math.floor((x-radius)/256);ix<=Math.floor((x+radius)/256);ix++)
   for(let iz=Math.floor((z-radius)/256);iz<=Math.floor((z+radius)/256);iz++)
    if(ringsAt(ix,iz).some(r=>nearRing(x,z,r,radius)))throw Error('Building in coastal approach at '+[x,z]);
 }
}
console.log('Verified round-trip driving connections and mapped building clearance.');
