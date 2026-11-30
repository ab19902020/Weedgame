// Whole-map road clearance audit: runs the real tile worker (src/tileWorker.js) in Node over the world's tiles, fed as
// main.js / tiles.js feed it, and checks every drivable road as it is actually built:
//   terrain   the ground mesh rising through the road surface (grass lumps in the carriageway, roads not full width)
//   gap       no road surface where the network has a road
//   struct    a wall, barrier, abutment or other solid mesh standing in the carriageway (0.25 to 3 m above it)
//   building  a building in the carriageway
//   plant     a tree or bush planted in the carriageway
//   bump      a bump or dip in the road surface: more than BUMP m off the straight line between points 2 m either side
// Every drivable edge is sampled at most every 2 m along it, on its centre line and at 30% of its width either side.
// A deck (a bridge, an approach slab, a covered road's ribbon) is drawn once, by the tile holding its middle, and
// reaches into its neighbours: samples on those edges are judged at the end against every tile's surfaces that reach
// into theirs, the tiles holding them built too where a run (--part) left them out.
// Usage: node tools/test/roadClearance.mjs [--part i/n] [--tiles a_b,c_d] [--out report.json]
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

// the drivable edges' samples, by tile: centre line and 30% of the width either side, at most every 2 m
const F_BRIDGE = 4, F_TUNNEL = 8, F_DRIVE = 16;
const byTile = new Map(), P = net.pts;
for (let e = 0; e < net.nEdges; e++) {
  if (!(net.flags[e] & F_DRIVE) || (net.flags[e] & F_TUNNEL)) continue;
  const s = net.pstart[e], n = net.pcount[e], w = net.width[e], offs = w >= 3 ? [0, -w * 0.3, w * 0.3] : [0];
  let along = 0;
  for (let k = 0; k + 1 < n; k++) {
    const a = (s + k) * 3, b = a + 3, dx = P[b] - P[a], dz = P[b + 2] - P[a + 2], dy = P[b + 1] - P[a + 1], l = Math.hypot(dx, dz);
    if (l < 0.05) continue;
    const m = Math.ceil(l / 2);
    for (let q = 0; q < m; q++) {
      const t = (q + 0.5) / m;
      for (const o of offs) {
        const x = P[a] + dx * t - dz / l * o, z = P[a + 2] + dz * t + dx / l * o, y = P[a + 1] + dy * t;
        const key = Math.floor(x / TILE) + '_' + Math.floor(z / TILE);
        let L = byTile.get(key); if (!L) byTile.set(key, L = []);
        L.push({ e, x, z, y, o, s: along + l * t });
      }
    }
    along += l;
  }
}
// edges whose deck another tile may draw
const slabEdges = new Set(net.slabRange ? net.slabRange.keys() : []);
const deferEdge = e => !!(net.flags[e] & F_BRIDGE) || slabEdges.has(e) || !!net.connector?.[e] || (net.flags[e] & 24) === 24 || !!net.mergedBridges?.has?.(e) || (net.addedBridges || []).includes?.(e);
// a mesh's triangles bucketed on a 4 m grid (tile coordinates), for point lookups
function bucket(pos, index, pick) {
  const g = new Map(), tri = index ? i => [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3] : i => [i * 3, i * 3 + 3, i * 3 + 6];
  const count = index ? index.length : pos.length / 3;
  for (let i = 0; i < count; i += 3) {
    if (pick && !pick(index ? i : i / 3)) continue;
    const [A, B, C] = tri(i);
    const x0 = Math.min(pos[A], pos[B], pos[C]), x1 = Math.max(pos[A], pos[B], pos[C]), z0 = Math.min(pos[A + 2], pos[B + 2], pos[C + 2]), z1 = Math.max(pos[A + 2], pos[B + 2], pos[C + 2]);
    for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++) for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++) {
      const k = cx * 100000 + cz; let L = g.get(k); if (!L) g.set(k, L = []); L.push([A, B, C]);
    }
  }
  return g;
}
const flat = new Float32Array(9);
function heights(g, pos, x, z) {
  const out = [];
  for (const [A, B, C] of g.get(Math.floor(x / CELL) * 100000 + Math.floor(z / CELL)) || []) {
    flat.set(pos.subarray(A, A + 3), 0); flat.set(pos.subarray(B, B + 3), 3); flat.set(pos.subarray(C, C + 3), 6);
    const y = heightInTriangle(x, z, flat, 0); if (y != null) out.push(y);
  }
  return out;
}
// triangles of one tile's mesh that reach out of it, in world coordinates, filed under each tile they reach into
const spill = { road: new Map(), solid: new Map() };
function spillOut(kind, pos, index, pick, ox, oz, own) {
  const count = index ? index.length : pos.length / 3, tri = index ? i => [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3] : i => [i * 3, i * 3 + 3, i * 3 + 6];
  for (let i = 0; i < count; i += 3) {
    if (pick && !pick(index ? i : i / 3)) continue;
    const [A, B, C] = tri(i);
    const x0 = Math.min(pos[A], pos[B], pos[C]), x1 = Math.max(pos[A], pos[B], pos[C]), z0 = Math.min(pos[A + 2], pos[B + 2], pos[C + 2]), z1 = Math.max(pos[A + 2], pos[B + 2], pos[C + 2]);
    if (x0 >= 0 && x1 <= TILE && z0 >= 0 && z1 <= TILE) continue;
    const t = new Float32Array([pos[A] + ox, pos[A + 1], pos[A + 2] + oz, pos[B] + ox, pos[B + 1], pos[B + 2] + oz, pos[C] + ox, pos[C + 1], pos[C + 2] + oz]);
    for (let tx = Math.floor((x0 + ox) / TILE); tx <= Math.floor((x1 + ox) / TILE); tx++) for (let tz = Math.floor((z0 + oz) / TILE); tz <= Math.floor((z1 + oz) / TILE); tz++) {
      const k = tx + '_' + tz; if (k === own) continue;
      let L = spill[kind].get(k); if (!L) spill[kind].set(k, L = []); L.push(t);
    }
  }
}
function spillHeights(kind, key, x, z) {
  const out = [];
  for (const t of spill[kind].get(key) || []) { const y = heightInTriangle(x, z, t, 0); if (y != null) out.push(y); }
  return out;
}
function roadPolys(A) {
  const C = A.roadC, R = A.roadR, Pp = A.roadP, out = []; if (!C || !Pp) return out;
  let ci = 0, ri = 0;
  for (let pi = 0; pi < Pp.length; pi++) { const poly = []; for (let k = 0; k < Pp[pi]; k++) { const n = R[ri++], ring = []; for (let q = 0; q < n; q++) ring.push([C[(ci + q) * 2] / 10, C[(ci + q) * 2 + 1] / 10]); ci += n; poly.push(ring); } out.push(poly); }
  return out;
}
const pip = (poly, x, z) => { let ins = false; for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; };
const depthIn = (polys, x, z) => { for (const poly of polys) if (pip(poly, x, z)) { let d = 1e9; for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, az] = ring[j], [bx, bz] = ring[i], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return d; } return -1; };

const man = JSON.parse(fs.readFileSync(path.join(root, 'www/world/manifest.json'), 'utf8'));
let keys = arg('tiles') ? arg('tiles').split(',') : man.tiles.map(t => typeof t === 'string' ? t : t.key || (t.i + '_' + t.j));
const part = arg('part'); if (part) { const [i, n] = part.split('/').map(Number); keys = keys.filter((_, k) => k % n === i); }
const T = { tiles: 0, samples: 0, terrain: 0, terrainMax: 0, gap: 0, struct: 0, building: 0, plant: 0, bump: 0, bumpMax: 0 };
const byEdge = new Map(), examples = { terrain: [], gap: [], struct: [], building: [], plant: [], bump: [] };
const note = (kind, e, x, z, amount) => {
  let r = byEdge.get(e); if (!r) byEdge.set(e, r = { edge: e, name: net.roadName(e), cls: net.classes[net.cls[e]], bridge: !!(net.flags[e] & F_BRIDGE), counts: {}, max: {}, x: Math.round(x), z: Math.round(z) });
  r.counts[kind] = (r.counts[kind] || 0) + 1; r.max[kind] = Math.max(r.max[kind] || 0, +amount.toFixed(2));
  if (examples[kind].length < 40) examples[kind].push({ edge: e, name: r.name, x: Math.round(x), z: Math.round(z), amount: +amount.toFixed(2) });
};
const built = new Set(), deferred = [];
async function build(key) {
  results.length = 0;
  await self.onmessage({ data: { type: 'tile', url: 'world/tiles/' + key + '.bin', key, lod: 0 } });
  const out = results[0]; if (!out || out.error) { console.log('error', key, out?.error?.slice(0, 160)); return null; }
  built.add(key);
  const isRoad = i => out.ground.extra[i * 3] === 0 || out.ground.extra[i * 3] === 5;
  if (out.ground?.position) spillOut('road', out.ground.position, null, isRoad, out.ox, out.oz, key);
  if (out.struct?.position) spillOut('solid', out.struct.position, out.struct.index || null, null, out.ox, out.oz, key);
  return out;
}
for (const key of keys) {
  const S = byTile.get(key); if (!S) continue;
  const out = await build(key); if (!out) continue;
  T.tiles++;
  const ox = out.ox, oz = out.oz, G = out.ground, ST = out.struct, TR = out.terrain;
  const road = G?.position ? bucket(G.position, null, i => G.extra[i * 3] === 0 || G.extra[i * 3] === 5) : new Map();
  const terr = bucket(TR.position, TR.index);
  const solid = ST?.position ? bucket(ST.position, ST.index || null) : new Map();
  const bld = out.buildings?.position ? bucket(out.buildings.position, out.buildings.index || null) : new Map();
  const { arrays: A } = await load('www/world/tiles/' + key + '.bin');
  const polys = roadPolys(A);
  // trees and bushes in the carriageway (deeper inside a road polygon than their own reach)
  const plants = [];
  for (let k = 0; k < (out.trees?.length || 0); k += 4) plants.push([out.trees[k], out.trees[k + 2], 0.35]);
  for (let k = 0; k < (out.bushes?.length || 0); k += 8) plants.push([out.bushes[k], out.bushes[k + 2], Math.max(out.bushes[k + 3], out.bushes[k + 5]) * 0.42]);
  for (const [x, z, r] of plants) { const d = depthIn(polys, x, z); if (d > r + 0.2) { T.plant++; if (examples.plant.length < 40) examples.plant.push({ x: Math.round(x + ox), z: Math.round(z + oz), depth: +d.toFixed(2) }); } }
  // each sample: the road surface under it (the one nearest the network's height), then what stands in it or under it
  const line = new Map();
  for (const s of S) {
    const lx = s.x - ox, lz = s.z - oz; T.samples++;
    const ys = heights(road, G.position, lx, lz);
    if (deferEdge(s.e)) { deferred.push({ s, key, ys, sol: heights(solid, ST.position, lx, lz), bh: heights(bld, out.buildings.position, lx, lz) }); continue; }
    if (!ys.length) { T.gap++; note('gap', s.e, s.x, s.z, 0); continue; }
    const ry = ys.reduce((b, y) => Math.abs(y - s.y) < Math.abs(b - s.y) ? y : b, ys[0]);
    if (s.o === 0) { let L = line.get(s.e); if (!L) line.set(s.e, L = []); L.push([s.s, ry, s.x, s.z]); }
    if (TRACE.has(s.e) && s.o === 0) console.log('trace', s.e, 's', s.s.toFixed(1), 'net', s.y.toFixed(2), 'road', ry.toFixed(2), 'all', ys.map(y => y.toFixed(2)).join('/'), 'terrain', heights(terr, TR.position, lx, lz).map(y => y.toFixed(2)).join('/'), Math.round(s.x), Math.round(s.z));
    if (!(net.flags[s.e] & F_BRIDGE)) {
      const ty = heights(terr, TR.position, lx, lz);
      if (ty.length) { const over = Math.max(...ty) - ry; if (over > 0.0) { T.terrain++; T.terrainMax = Math.max(T.terrainMax, over); note('terrain', s.e, s.x, s.z, over); } }
    }
    for (const y of heights(solid, ST.position, lx, lz)) if (y > ry + 0.25 && y < ry + 3) { T.struct++; note('struct', s.e, s.x, s.z, y - ry); break; }
    for (const y of heights(bld, out.buildings.position, lx, lz)) if (y > ry + 0.25 && y < ry + 3) { T.building++; note('building', s.e, s.x, s.z, y - ry); break; }
  }
  // bumps: along each edge's centre line, how far each point is off the line between the points 2 m either side
  for (const [e, L] of line) {
    L.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i + 1 < L.length; i++) {
      const [s0, y0] = L[i - 1], [s1, y1, x1, z1] = L[i], [s2, y2] = L[i + 1];
      if (s2 - s0 > 6 || s2 - s0 < 1) continue;
      const off = Math.abs(y1 - (y0 + (y2 - y0) * (s1 - s0) / (s2 - s0)));
      if (off > BUMP) { T.bump++; T.bumpMax = Math.max(T.bumpMax, off); note('bump', e, x1, z1, off); }
    }
  }
  if (T.tiles % 200 === 0) console.log('progress', T.tiles, JSON.stringify(T));
}
// the deck samples: first the tiles that may draw their decks, where this run left them out (a sample's own tile's
// neighbours, while it has no surface near the network's height)
const near = d => [...d.ys, ...spillHeights('road', d.key, d.s.x, d.s.z)].some(y => Math.abs(y - d.s.y) < 1.5);
const extra = new Set();
for (const d of deferred) if (!near(d)) { const [i, j] = d.key.split('_').map(Number); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (i + a) + '_' + (j + b); if (!built.has(k) && man.tiles.some(t => (typeof t === 'string' ? t : t.key || (t.i + '_' + t.j)) === k)) extra.add(k); } }
if (extra.size) console.log('building', extra.size, 'neighbouring tiles for their decks');
for (const k of extra) await build(k);
const dline = new Map();
for (const d of deferred) {
  const { s } = d, ys = [...d.ys, ...spillHeights('road', d.key, s.x, s.z)];
  const close = ys.filter(y => Math.abs(y - s.y) < 1.5);
  if (!close.length) { T.gap++; note('gap', s.e, s.x, s.z, 0); continue; }
  const ry = close.reduce((b, y) => Math.abs(y - s.y) < Math.abs(b - s.y) ? y : b, close[0]);
  if (s.o === 0) { let L = dline.get(s.e); if (!L) dline.set(s.e, L = []); L.push([s.s, ry, s.x, s.z]); }
  if (TRACE.has(s.e) && s.o === 0) console.log('trace', s.e, 's', s.s.toFixed(1), 'net', s.y.toFixed(2), 'road', ry.toFixed(2), 'all', ys.map(y => y.toFixed(2)).join('/'), 'deck', Math.round(s.x), Math.round(s.z));
  for (const y of [...d.sol, ...spillHeights('solid', d.key, s.x, s.z)]) if (y > ry + 0.25 && y < ry + 3) { T.struct++; note('struct', s.e, s.x, s.z, y - ry); break; }
  for (const y of d.bh) if (y > ry + 0.25 && y < ry + 3) { T.building++; note('building', s.e, s.x, s.z, y - ry); break; }
}
for (const [e, L] of dline) {
  L.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i + 1 < L.length; i++) {
    const [s0, y0] = L[i - 1], [s1, y1, x1, z1] = L[i], [s2, y2] = L[i + 1];
    if (s2 - s0 > 6 || s2 - s0 < 1) continue;
    const off = Math.abs(y1 - (y0 + (y2 - y0) * (s1 - s0) / (s2 - s0)));
    if (off > BUMP) { T.bump++; T.bumpMax = Math.max(T.bumpMax, off); note('bump', e, x1, z1, off); }
  }
}
const edges = [...byEdge.values()].sort((a, b) => Object.values(b.counts).reduce((x, y) => x + y, 0) - Object.values(a.counts).reduce((x, y) => x + y, 0));
const report = { totals: T, edges: edges.length, worst: edges.slice(0, 60), examples };
const OUT = arg('out'); if (OUT) fs.writeFileSync(OUT, JSON.stringify({ ...report, all: edges }, null, 1));
console.log('TOTALS', JSON.stringify(T), 'edges with issues', edges.length);
for (const k of Object.keys(examples)) console.log(k, JSON.stringify(examples[k].slice(0, 6)));
