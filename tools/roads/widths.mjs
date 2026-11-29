// Fits the network's carriageway widths to the buildings beside them (v0.59). OSM gives most service roads and many
// residential streets a default width; where the tiles' building footprints stand inside that carriageway (a
// garage row along a mews, a block beside a service road), the road is narrowed to clear the building by 15 cm,
// never below a sensible width for its class (service 3.0 m, residential / unclassified / living street 4.2 m,
// tertiary 5.5 m) and by no more than 1.4 m. A building standing further into a road than that is a genuine
// overlap (an archway, a canopy or a carport the road runs under) and is left alone: neither the building nor
// the road is moved. Writes www/world/widths.json, applied at load (roadDetail.applyWidths).
// Usage: node tools/roads/widths.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_BRIDGE, F_TUNNEL, F_DRIVE, F_ONEWAY } from '../../src/network.js';
import * as RP from '../../src/roadProfile.js';
const { repairGaps, alignRoads } = RP;
import { cleanSignals, motorwayLayout, kerbBusStops, applyStops, barriers } from '../../src/roadDetail.js';
import { Trains } from '../../src/trains.js';
import { Stations } from '../../src/stations.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const load = async f => { const raw = fs.readFileSync(path.join(root, f)); const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength); try { return decode(ab); } catch { return decode(await inflate(ab)); } };
const c = await load('www/world/network.bin');
const added = repairGaps(c); cleanSignals(c);
const net = new Network(c); net.addedBridges = added;
const rail = JSON.parse(fs.readFileSync(path.join(root, 'www/world/rail.json'), 'utf8'));
alignRoads(net, rail);
const trains = Object.assign(new Trains(null).setup(rail), { ready: true });
const stations = new Stations({ trains });
const stops = JSON.parse(fs.readFileSync(path.join(root, 'www/world/stops.json'), 'utf8'));
motorwayLayout(net); kerbBusStops(net); applyStops(net, stops); barriers(net);
const results = [];
globalThis.self = { postMessage: o => results.push(o) };
globalThis.fetch = async url => { const b = fs.readFileSync(path.join(root, 'www', url)); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
await import(process.env.WORKER || '../../src/tileWorker.js');
self.onmessage({ data: {
  type: 'init', pts: net.pts, pstart: net.pstart, pcount: net.pcount, width: net.width, flags: net.flags, cls: net.cls,
  pav: net.pav, lanesF: net.lanesF, lanesB: net.lanesB, cutA: net.cutA, cutB: net.cutB, ctrlA: net.ctrlA, ctrlB: net.ctrlB,
  classes: net.classes, crossings: net.crossings, ea: net.ea, eb: net.eb, rise: net.rise, addedBridges: net.addedBridges,
  shoulder: net.shoulder, strip: net.strip, barriers: net.barriers, merged: net.mergedBridges,
  slabs: [...(net.slabRange || new Map())].flatMap(([e, rs]) => rs.flatMap(r => [e, r[0], r[1]])), connector: net.connector,
  bays: (net.busBays || []).flatMap(b => [b.e, b.s, b.side, b.laneW, b.served ? 1 : 0]),
  approaches: net.controllers.flatMap(cc => cc.approaches.map(a => [a[0], a[1], a[2]])),
  driveCls: net.classes.map((cl, i) => [cl, i]).filter(([cl]) => !/footway|path|pedestrian|steps|cycleway|bridleway|corridor/.test(cl)).map(([, i]) => i),
  platforms: stations.footprints(), railLines: rail.lines.map(L => ({ p: L.p, off: L.off })),
} });


const MINW = { service: 3.0, residential: 4.2, unclassified: 4.2, living_street: 4.2, tertiary: 5.5 }, MAXCUT = 1.4;
const CELL = 50, P = net.pts, moved = new Set((net.mergedBridges || []).flatMap(m => m.moved));
const minD = new Map(), genuine = new Map();
const man = JSON.parse(fs.readFileSync(path.join(root, 'www/world/manifest.json'), 'utf8'));
let nt = 0;
for (const key of man.tiles) {
  results.length = 0;
  await self.onmessage({ data: { type: 'tile', url: 'world/tiles/' + key + '.bin', key, lod: 0 } });
  const out = results[0]; if (!out || out.error) continue;
  const col = out.buildings.col, CP = out.buildings.colPts;
  for (let k = 0; k < col.length; k += 4) {
    const st = col[k], n = col[k + 1], base = col[k + 3]; if (n === 2) continue;
    for (let q = 0; q < n; q++) {
      const ax = CP[(st + q) * 2], az = CP[(st + q) * 2 + 1], bx = CP[(st + (q + 1) % n) * 2], bz = CP[(st + (q + 1) % n) * 2 + 1];
      const m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
      for (let j = 0; j <= m; j++) {
        const x = ax + (bx - ax) * j / m, z = az + (bz - az) * j / m;
        const l = net.grid.get(Math.floor(x / CELL) * 65536 + Math.floor(z / CELL)); if (!l) continue;
        for (let i2 = 0; i2 < l.length; i2 += 2) {
          const e = l[i2], i = l[i2 + 1]; if (!(net.flags[e] & F_DRIVE) || (net.flags[e] & F_TUNNEL)) continue;
          const a = (net.pstart[e] + i) * 3, b = a + 3, vx = P[b] - P[a], vz = P[b + 2] - P[a + 2], L2 = vx * vx + vz * vz || 1e-6;
          const t = Math.max(0, Math.min(1, ((x - P[a]) * vx + (z - P[a + 2]) * vz) / L2)), d = Math.hypot(P[a] + vx * t - x, P[a + 2] + vz * t - z), hw = net.width[e] / 2;
          if (d - 0.1 >= hw - 0.3 || Math.abs(P[a + 1] + (P[b + 1] - P[a + 1]) * t - base) > 2.5) continue;
          if (!minD.has(e) || d < minD.get(e)) minD.set(e, d);
        }
      }
    }
  }
  if (++nt % 500 === 0) console.log(nt, 'tiles', minD.size, 'roads touched');
}
const edges = [], kept = [], why = {};
for (const [e, d] of minD) {
  const cls = net.clsName(e), w0 = net.width[e], want = 2 * (d + 0.15);
  const r = !(cls in MINW) ? 'class ' + cls : moved.has(e) ? 'merged lanes' : want < MINW[cls] ? 'would be narrower than ' + MINW[cls] + ' m' : w0 - want > MAXCUT ? 'more than ' + MAXCUT + ' m to trim' : null;
  if (r) { kept.push(e); why[r] = (why[r] || 0) + 1; continue; }
  edges.push([e, +Math.min(w0, want).toFixed(2)]);
}
fs.writeFileSync(path.join(root, 'www/world/widths.json'), JSON.stringify({ built: new Date().toISOString(), source: 'tools/roads/widths.mjs: carriageways narrowed clear of the tile building footprints', edges }));
console.log({ roads: minD.size, narrowed: edges.length, leftAsGenuineOverlap: kept.length, why });
