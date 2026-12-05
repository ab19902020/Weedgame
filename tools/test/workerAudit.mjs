// Runs the real tile worker (src/tileWorker.js) in Node over every built tile, fed exactly as main.js/tiles.js
// feed it, and audits what it makes: lamp posts, trees, street furniture (telegraph poles, pillar boxes, bins,
// benches) and bridge piers standing in a carriageway (more than 25 cm inside the tile's road polygons).
// Usage: node tools/test/workerAudit.mjs [maxTiles]   (WORKER=path to audit another copy of the worker)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network } from '../../src/network.js';
import { repairGaps, alignRoads } from '../../src/roadProfile.js';
import { cleanSignals, motorwayLayout, kerbBusStops, applyStops, barriers, applyWidths } from '../../src/roadDetail.js';
import { Trains } from '../../src/trains.js';
import { Stations } from '../../src/stations.js';
import { RoadSurfaceAudit } from './roadSurfaceAudit.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const load = async f => { const raw = fs.readFileSync(path.join(root, f)); const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength); try { return decode(ab); } catch { return decode(await inflate(ab)); } };
const c = await load('www/world/network.bin');
const added = repairGaps(c); cleanSignals(c);
const net = new Network(c); net.addedBridges = added;
const rail = JSON.parse(fs.readFileSync(path.join(root, 'www/world/rail.json'), 'utf8'));
alignRoads(net, rail);
const stations = new Stations({ trains: Object.assign(new Trains(null).setup(rail), { ready: true }) });
motorwayLayout(net); kerbBusStops(net); applyStops(net, JSON.parse(fs.readFileSync(path.join(root, 'www/world/stops.json'), 'utf8'))); barriers(net);
if (!process.env.NO_WIDTHS && fs.existsSync(path.join(root, 'www/world/widths.json'))) applyWidths(net, JSON.parse(fs.readFileSync(path.join(root, 'www/world/widths.json'), 'utf8')));
const results = [];
globalThis.self = { postMessage: o => results.push(o) };
globalThis.fetch = async url => { const b = fs.readFileSync(path.join(root, 'www', url)); return { ok: true, json: async () => JSON.parse(b.toString('utf8')), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
await import(process.env.WORKER || '../../src/tileWorker.js');
self.onmessage({ data: {
  type: 'init', pts: net.pts, pstart: net.pstart, pcount: net.pcount, width: net.width, flags: net.flags, cls: net.cls,
  pav: net.pav, lanesF: net.lanesF, lanesB: net.lanesB, cutA: net.cutA, cutB: net.cutB, ctrlA: net.ctrlA, ctrlB: net.ctrlB,
  classes: net.classes, crossings: net.crossings, ea: net.ea, eb: net.eb, rise: net.rise, addedBridges: net.addedBridges, merged: net.mergedBridges,
  shoulder: net.shoulder, strip: net.strip, barriers: net.barriers,
  slabs: [...(net.slabRange || new Map())].flatMap(([e, rs]) => rs.flatMap(r => [e, r[0], r[1]])), connector: net.connector,
  bays: (net.busBays || []).flatMap(b => [b.e, b.s, b.side, b.laneW, b.served ? 1 : 0]),
  approaches: net.controllers.flatMap(cc => cc.approaches.map(a => [a[0], a[1], a[2]])),
  driveCls: net.classes.map((cl, i) => [cl, i]).filter(([cl]) => !/footway|path|pedestrian|steps|cycleway|bridleway|corridor/.test(cl)).map(([, i]) => i),
  platforms: stations.footprints(), railLines: rail.lines.map(L => ({ p: L.p, off: L.off })),
} });
// exact road polygons of a tile for the audit (independent of the worker's own index)
function roadPolys(A, layer = 'road') {
  const C = A[layer+'C'], R = A[layer+'R'], P = A[layer+'P'], out = []; if (!C || !P) return out;
  let ci = 0, ri = 0;
  for (let pi = 0; pi < P.length; pi++) { const poly = []; for (let k = 0; k < P[pi]; k++) { const n = R[ri++], ring = []; for (let q = 0; q < n; q++) ring.push([C[(ci + q) * 2] / 10, C[(ci + q) * 2 + 1] / 10]); ci += n; poly.push(ring); } const outer = poly[0];
    if (!outer?.length) continue;
    poly.bounds = outer.reduce(([l,t,r,b],[x,z]) => [Math.min(l,x),Math.min(t,z),Math.max(r,x),Math.max(b,z)], [Infinity,Infinity,-Infinity,-Infinity]);
    out.push(poly); }
  return out;
}
const pip = (poly, x, z) => { const [l,t,r,b] = poly.bounds; if(x<l || x>r || z<t || z>b) return false; let c = false; for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const depthIn = (polys, x, z) => { for (const poly of polys) if (pip(poly, x, z)) { let d = 1e9; for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, az] = ring[j], [bx, bz] = ring[i]; if ((Math.abs(ax - bx) < 1e-3 && Math.abs(ax / 32 - Math.round(ax / 32)) < 1e-4) || (Math.abs(az - bz) < 1e-3 && Math.abs(az / 32 - Math.round(az / 32)) < 1e-4)) continue; const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1; let t = ((x - ax) * ex + (z - az) * ez) / L2; t = Math.max(0, Math.min(1, t)); d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t)); } return d; } return 0; };
const man = JSON.parse(fs.readFileSync(path.join(root, 'www/world/manifest.json'), 'utf8'));
const keys = process.env.TILES ? process.env.TILES.split(',') : man.tiles.slice(0, Number(process.argv[2]) || man.tiles.length);
const surface = process.env.ROAD_SURFACE === '1' ? new RoadSurfaceAudit(net, keys) : null;
const S = { barrierSamples: 0, barrierSamplesInRoad: 0, parking: 0, parkingInRoad: 0, walkObstructions: 0, tiles: 0, tileErrors: 0, lamps: 0, lampsInRoad: 0, trees: 0, treesInRoad: 0, props: 0, propsInRoad: 0, piers: 0, piersInRoad: 0 }, ex = [];
for (const key of keys) {
  results.length = 0;
  await self.onmessage({ data: { type: 'tile', url: 'world/tiles/' + key + '.bin', key, lod: 0 } });
  const out = results[0]; if (!out || out.error) { S.tileErrors++; console.log('error', key, out?.error?.slice(0, 200)); continue; }
  const { arrays: A } = await load('www/world/tiles/' + key + '.bin');
  const polys = roadPolys(A), walk = [...roadPolys(A,'path'), ...roadPolys(A,'pave')]; S.tiles++; surface?.consume(out);
  const chk = (kind, x, z, r, sub = '') => { S[kind]++; const w = depthIn(walk,x,z); if (w > r) { S.walkObstructions++; if(ex.length < 20) ex.push(['walk '+kind+sub,key,x,z,w]); } const d = depthIn(polys, x, z); if (d > r) { S[kind + 'InRoad']++; if (ex.length < 20) ex.push([kind + sub, key, Math.round(x + out.ox), Math.round(z + out.oz), +d.toFixed(2)]); } };
  for (let k = 0; k < out.lamps.length; k += 4) chk('lamps', out.lamps[k], out.lamps[k + 2], 0.25);
  for (let k = 0; k < out.trees.length; k += 4) chk('trees', out.trees[k], out.trees[k + 2], 0.25);
  const B = out.brk, BR = 14;
  for (let k = 0; k < B.length; k += BR) { if ([1, 2, 3, 5, 10].includes(B[k])) chk('props', B[k + 3], B[k + 4], 0.2, ':' + B[k]); else if (B[k] === 4) chk('props', (B[k + 3] + B[k + 5]) / 2, (B[k + 4] + B[k + 6]) / 2, 0.2, ':4'); }
  for (let k = 0; k < B.length; k += BR) {
    if (![4,7,8,9].includes(B[k])) continue;
    const x = B[k+3], z = B[k+4], dx = B[k+5]-x, dz = B[k+6]-z;
    const n = Math.max(1, Math.ceil(Math.hypot(dx,dz)/0.5));
    for (let i=0; i<=n; i++) chk('barrierSamples',x+dx*i/n,z+dz*i/n,0.05,':'+B[k]);
  }
  for (let k = 0; k < out.slots.length; k += 4) {
    const [x,,z,heading] = out.slots.subarray(k,k+4), dx = Math.cos(heading), dz = Math.sin(heading);
    for(const u of [-2,0,2]) for(const v of [-0.8,0,0.8]) chk('parking', x+dx*u-dz*v,z+dz*u+dx*v,0.05);
  }
  const PR = out.piers || []; for (let k = 0; k < PR.length; k += 8) {
    S.piers++;
    const [x,z,ux,uz,al,ac] = PR.subarray(k,k+6);
    let hit = null;
    for (let i = 0; i <= Math.ceil(al*8); i++) for (let j = 0; j <= Math.ceil(ac*8); j++) {
      const u = -al + 2*al*i/Math.max(1,Math.ceil(al*8)), v = -ac + 2*ac*j/Math.max(1,Math.ceil(ac*8));
      const px = x+ux*u-uz*v, pz = z+uz*u+ux*v;
      if (px < 0 || pz < 0 || px >= 256 || pz >= 256) continue;
      const w = depthIn(walk,px,pz); if (w > 0.1) { S.walkObstructions++; if(ex.length < 20) ex.push(['walk pier',key,px,pz,w]); }
      const d = depthIn(polys,px,pz); if (d > 0.1) hit = [px,pz,d];
    }
    if (hit) { S.piersInRoad++; if (ex.length < 20) ex.push(['pierFootprint',key,Math.round(hit[0]+out.ox),Math.round(hit[1]+out.oz),+hit[2].toFixed(2)]); }
  }
  if (S.tiles % 500 === 0) console.log(S.tiles, JSON.stringify(S));
}
console.log(JSON.stringify(S)); for (const e of ex) console.log(JSON.stringify(e));

if (S.barrierSamplesInRoad || S.parkingInRoad || S.walkObstructions || S.tileErrors || S.tiles !== keys.length || S.piersInRoad || S.lampsInRoad || S.treesInRoad || S.propsInRoad) process.exitCode = 1;

if (surface) {
  const report=surface.report();
  console.log('road surface audit',JSON.stringify(report.totals));
  for (const r of report.roadIssues.slice(0,30)) console.log(JSON.stringify(r));
  if(process.env.ROAD_REPORT)fs.writeFileSync(process.env.ROAD_REPORT,JSON.stringify(report,null,2)+'\n');
  if(report.totals.noSurface || report.totals.heightMismatch || report.totals.junctionCandidates || report.totals.gradeCandidates)process.exitCode=1;
}
