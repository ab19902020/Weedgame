// Whole-map building ground audit (v0.68): runs the real tile worker (src/tileWorker.js) over the world's tiles, fed
// as the game feeds it, and for every building drawn compares its base (where its walls and door start) with the
// drawn ground just outside its walls: sampled at every corner and every 1.5 m along each wall, 0.5 m out.
//   buried     the ground stands above the base all the way round (the walls and doors sunk into it): the base is wrong
//   slopeSunk  on a slope, the uphill side buried by more than 0.5 m above the lowest side
// Usage: node tools/test/buildingGround.mjs [--part i/n] [--tiles a_b,c_d] [--out report.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network } from '../../src/network.js';
import { repairGaps, alignRoads } from '../../src/roadProfile.js';
import { cleanSignals, motorwayLayout, kerbBusStops, applyStops, barriers, applyWidths } from '../../src/roadDetail.js';
import { Trains } from '../../src/trains.js';
import { Stations } from '../../src/stations.js';
import { heightInTriangle } from './roadSurfaceAudit.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const BUMP = Number(arg('bump', 0.12)), TILE = 256, CELL = 4, TRACE = new Set(String(arg('trace', '')).split(',').filter(Boolean).map(Number));
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const load = async f => { const raw = fs.readFileSync(path.join(root, f)); const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength); try { return decode(ab); } catch { return decode(await inflate(ab)); } };
const c = await load('www/world/network.bin');
const added = repairGaps(c); cleanSignals(c);
const net = new Network(c); net.addedBridges = added;
const rail = JSON.parse(fs.readFileSync(path.join(root, 'www/world/rail.json'), 'utf8'));
alignRoads(net, rail);
const stations = new Stations({ trains: Object.assign(new Trains(null).setup(rail), { ready: true }) });
motorwayLayout(net); kerbBusStops(net); applyStops(net, JSON.parse(fs.readFileSync(path.join(root, 'www/world/stops.json'), 'utf8'))); barriers(net);
if (fs.existsSync(path.join(root, 'www/world/widths.json'))) applyWidths(net, JSON.parse(fs.readFileSync(path.join(root, 'www/world/widths.json'), 'utf8')));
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

function bucket(pos, index) {
  const g = new Map(), count = index ? index.length : pos.length / 3;
  for (let i = 0; i < count; i += 3) {
    const A = (index ? index[i] : i) * 3, B = (index ? index[i + 1] : i + 1) * 3, C = (index ? index[i + 2] : i + 2) * 3;
    const x0 = Math.min(pos[A], pos[B], pos[C]), x1 = Math.max(pos[A], pos[B], pos[C]), z0 = Math.min(pos[A + 2], pos[B + 2], pos[C + 2]), z1 = Math.max(pos[A + 2], pos[B + 2], pos[C + 2]);
    for (let cx = Math.floor(x0 / 4); cx <= Math.floor(x1 / 4); cx++) for (let cz = Math.floor(z0 / 4); cz <= Math.floor(z1 / 4); cz++) { const k = cx * 100000 + cz; let L = g.get(k); if (!L) g.set(k, L = []); L.push([A, B, C]); }
  }
  return g;
}
const flat = new Float32Array(9);
function groundAt(g, pos, x, z) {
  let best = null;
  for (const [A, B, C] of g.get(Math.floor(x / 4) * 100000 + Math.floor(z / 4)) || []) {
    flat.set(pos.subarray(A, A + 3), 0); flat.set(pos.subarray(B, B + 3), 3); flat.set(pos.subarray(C, C + 3), 6);
    const y = heightInTriangle(x, z, flat, 0); if (y != null && (best == null || y > best)) best = y;
  }
  return best;
}
const inside = (P, s, n, x, z) => { let ins = false; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = P[(s + i) * 2], zi = P[(s + i) * 2 + 1], xj = P[(s + j) * 2], zj = P[(s + j) * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; };
const man = JSON.parse(fs.readFileSync(path.join(root, 'www/world/manifest.json'), 'utf8'));
let keys = arg('tiles') ? arg('tiles').split(',') : man.tiles.map(t => typeof t === 'string' ? t : t.key || (t.i + '_' + t.j));
const part = arg('part'); if (part) { const [i, n] = part.split('/').map(Number); keys = keys.filter((_, k) => k % n === i); }
const T = { tiles: 0, buildings: 0, buried: 0, buried1: 0, buriedMax: 0, slopeSunk: 0, slopeSunkMax: 0, floating: 0, floatingMax: 0, samples: 0 }, worst = [];
for (const key of keys) {
  results.length = 0;
  await self.onmessage({ data: { type: 'tile', url: 'world/tiles/' + key + '.bin', key, lod: 0 } });
  const out = results[0]; if (!out || out.error || !out.buildings?.col) continue;
  T.tiles++;
  const ox = out.ox, oz = out.oz, TR = out.terrain, g = bucket(TR.position, TR.index), col = out.buildings.col, colLow = out.buildings.colLow, P = out.buildings.colPts;
  for (let k = 0; k < col.length; k += 4) {
    const s = col[k], n = col[k + 1], top = col[k + 2], base = col[k + 3]; if (n < 3 || top - base < 1.5) continue;
    const low = colLow ? colLow[k >> 2] : base - 0.6;
    T.buildings++;
    let deep = 0, lo = 1e9, gap = 0, at = null;
    for (let i = 0; i < n; i++) {
      const ax = P[(s + i) * 2] - ox, az = P[(s + i) * 2 + 1] - oz, bx = P[(s + (i + 1) % n) * 2] - ox, bz = P[(s + (i + 1) % n) * 2 + 1] - oz, L = Math.hypot(bx - ax, bz - az);
      if (L < 0.3) continue;
      const nx = -(bz - az) / L, nz = (bx - ax) / L, m = Math.max(1, Math.ceil(L / 1.5));
      for (let q = 0; q <= m; q++) {
        const px = ax + (bx - ax) * q / m, pz = az + (bz - az) * q / m;
        let x = px + nx * 0.5, z = pz + nz * 0.5;
        if (inside(P, s, n, x + ox, z + oz)) { x = px - nx * 0.5; z = pz - nz * 0.5; }
        if (x < 0 || z < 0 || x > 256 || z > 256) continue;
        const y = groundAt(g, TR.position, x, z); if (y == null) continue;
        T.samples++;
        lo = Math.min(lo, y - base);
        if (y - base > deep) { deep = y - base; at = [Math.round(x + ox), Math.round(z + oz)]; }
        if (low - y > gap) gap = low - y;
      }
    }
    // buried: the ground above the base all the way round (the base is wrong); on a slope: buried on the uphill side
    // by more than 0.5 m; floating: the plinth skirt bottom stands above the ground on the downhill side (> 0.05 m)
    if (lo > 0.15 && lo < 1e8) { T.buried++; if (lo > 1) T.buried1++; T.buriedMax = Math.max(T.buriedMax, lo); if (worst.length < 400) worst.push({ key, at, buried: +lo.toFixed(2) }); }
    else if (deep - Math.max(0, lo) > 0.5 && deep > 0.5) { T.slopeSunk++; T.slopeSunkMax = Math.max(T.slopeSunkMax, deep); }
    if (gap > 0.05) { T.floating++; T.floatingMax = Math.max(T.floatingMax, gap); }
  }
  if (T.tiles % 200 === 0) console.log('progress', JSON.stringify(T));
}
worst.sort((a, b) => b.buried - a.buried);
const OUT = arg('out'); if (OUT) fs.writeFileSync(OUT, JSON.stringify({ totals: T, worst }, null, 1));
console.log('TOTALS', JSON.stringify(T)); console.log('worst', JSON.stringify(worst.slice(0, 12)));
