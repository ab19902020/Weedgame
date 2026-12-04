// Run with npm ci && node tools/test/coast-audit.mjs. Uses actual shipped world files.
import fs from 'node:fs';
import zlib from 'node:zlib';
import {decode} from '../../src/data.js';
import {Network} from '../../src/network.js';
import {repairGaps,alignRoads} from '../../src/roadProfile.js';
import {cleanSignals,motorwayLayout,kerbBusStops,applyStops,barriers,applyWidths} from '../../src/roadDetail.js';
import {IslandModel,COASTAL_SITES,COASTAL_BEACHES} from '../../src/island.js';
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
