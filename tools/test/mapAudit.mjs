// Whole-map audit of roads, bridges, railways and stations, run on what the game actually builds: the real
// tile worker (src/tileWorker.js) over every tile, fed as main.js / tiles.js feed it, plus the network after
// its load-time repairs (roadProfile.js, roadDetail.js) and the trains (trains.js) / platforms (stations.js).
//   roads      every drivable centreline sampled at <= 4 m: the ground (terrain mesh) must not rise through
//              the road (grass through tarmac, a deck buried in an abutment), and a road must meet its
//              neighbours at its ends (steps at junctions / bridge ends)
//   blockers   lamp posts, trees, street furniture, garden walls / fences / hedges, walls and guard rails,
//              buildings, parked-car slots and bushes standing in a carriageway, measured from the network's
//              own centrelines and widths (not only the tile's road polygons), at the road's level (a tree on
//              the ground under a flyover is not in the flyover's way)
//   bridges    every road deck: drawn, at its network height, continuous with its approaches; split
//              one-lane carriageways of a two-lane road on separate decks
//   railways   every line the trains run: no gaps between points, no steps, the track bed neither buried in
//              the ground nor hanging over it where no bridge carries it; every service reaches both ends and
//              opens its doors at every station
//   stations   railway stations on their line with platforms beside the track; bus stops at the kerb
// Usage: node tools/test/mapAudit.mjs [--tiles=a_b,c_d] [--json=out.json]   (exit code 1 when anything fails)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_BRIDGE, F_TUNNEL, F_DRIVE, F_ONEWAY } from '../../src/network.js';
import * as RP from '../../src/roadProfile.js';
const { repairGaps, alignRoads } = RP;
import { cleanSignals, motorwayLayout, kerbBusStops, applyStops, barriers, applyWidths } from '../../src/roadDetail.js';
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
if (!process.env.NO_WIDTHS && fs.existsSync(path.join(root, 'www/world/widths.json'))) applyWidths(net, JSON.parse(fs.readFileSync(path.join(root, 'www/world/widths.json'), 'utf8')));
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

// ------------------------------------------------------------------ carriageway queries (network based)
const CELL = 50, P = net.pts;
const drivable = e => (net.flags[e] & F_DRIVE) && !(net.flags[e] & F_TUNNEL);
// the carriageways (edge, distance from the centreline, half width, road height) within reach of a point
function carriageways(x, z, reach = 0) {
  const out = [], seen = new Set();
  const l = net.grid.get(Math.floor(x / CELL) * 65536 + Math.floor(z / CELL)); if (!l) return out;
  for (let k = 0; k < l.length; k += 2) {
    const e = l[k], i = l[k + 1]; if (!drivable(e)) continue;
    const a = (net.pstart[e] + i) * 3, b = a + 3, ax = P[a], az = P[a + 2], vx = P[b] - ax, vz = P[b + 2] - az, L2 = vx * vx + vz * vz || 1e-6;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)), d = Math.hypot(ax + vx * t - x, az + vz * t - z);
    const hw = net.width[e] / 2;
    if (d > hw + reach) continue;
    const key = e * 1e6 + i; if (seen.has(key)) continue; seen.add(key);
    out.push({ e, d, hw, y: P[a + 1] + (P[b + 1] - P[a + 1]) * t });
  }
  return out;
}
// in a carriageway: an object of radius r reaching more than `margin` inside the kerb line, at the road's level
const inCarriageway = (x, z, y, r = 0, margin = 0.15) => {
  for (const q of carriageways(x, z, r)) if (q.d - r < q.hw - margin && Math.abs(q.y - y) < 2.5) return q;
  return null;
};

// ------------------------------------------------------------------ per-tile pass
const man = JSON.parse(fs.readFileSync(path.join(root, 'www/world/manifest.json'), 'utf8'));
const keys = arg('tiles') ? arg('tiles').split(',') : man.tiles;
const keySet = new Set(keys);
const S = {
  tiles: 0, tileErrors: 0, roadSamples: 0, roadBuried: 0, deckBuried: 0,
  blockers: { lamp: 0, tree: 0, pole: 0, bin: 0, bench: 0, pillarBox: 0, hedge: 0, fence: 0, gardenWall: 0, shrub: 0, wall: 0, building: 0, parkedCar: 0, bush: 0, pier: 0 },
  checked: { lamp: 0, tree: 0, prop: 0, wall: 0, building: 0, parkedCar: 0, bush: 0, pier: 0 },
};
const ex = { roadBuried: [], deckBuried: [], blockers: [] };
const note = (list, o) => { if (list.length < 400) list.push(o); };
const BRK = { 1: 'pole', 2: 'bin', 3: 'bin', 4: 'bench', 5: 'pillarBox', 7: 'hedge', 8: 'fence', 9: 'gardenWall', 10: 'shrub' };
// rail points by tile, checked against that tile's ground
const railByTile = new Map(), railFloat = [], railBuried = [];
rail.lines.forEach((L, li) => { for (let i = 0; i < L.p.length; i += 3) { const k = Math.floor(L.p[i] / 256) + '_' + Math.floor(L.p[i + 2] / 256); if (!railByTile.has(k)) railByTile.set(k, []); railByTile.get(k).push([li, i / 3]); } });
const railDeckNear = [];   // drawn railway decks (world points + half width)
const terrainAt = (out, lx, lz) => { const Tp = out.terrain.position, tn = Math.round(Math.sqrt(Tp.length / 3)), st = 256 / (tn - 1); const gx = Math.max(0, Math.min(tn - 1.0001, lx / st)), gz = Math.max(0, Math.min(tn - 1.0001, lz / st)), i = Math.floor(gx), j = Math.floor(gz), fu = gx - i, fv = gz - j; const h = (a, b) => Tp[((j + b) * tn + i + a) * 3 + 1]; return fu >= fv ? h(0, 0) + fu * (h(1, 0) - h(0, 0)) + fv * (h(1, 1) - h(1, 0)) : h(0, 0) + fv * (h(0, 1) - h(0, 0)) + fu * (h(1, 1) - h(0, 1)); };
// road samples per tile
const samplesByTile = new Map();
for (let e = 0; e < net.nEdges; e++) {
  if (!drivable(e)) continue;
  const s = net.pstart[e], n = net.pcount[e], w = net.width[e];
  for (let i = 0; i + 1 < n; i++) {
    const a = (s + i) * 3, b = a + 3, dx = P[b] - P[a], dz = P[b + 2] - P[a + 2], l = Math.hypot(dx, dz); if (l < 0.05) continue;
    const m = Math.ceil(l / 4);
    for (let q = 0; q < m; q++) {
      const t = (q + 0.5) / m;
      for (const o of w >= 3 ? [0, -w * 0.3, w * 0.3] : [0]) {
        const x = P[a] + dx * t - dz / l * o, z = P[a + 2] + dz * t + dx / l * o, y = P[a + 1] + (P[b + 1] - P[a + 1]) * t;
        const k = Math.floor(x / 256) + '_' + Math.floor(z / 256); if (!keySet.has(k)) continue;
        if (!samplesByTile.has(k)) samplesByTile.set(k, []);
        samplesByTile.get(k).push(x, z, y, e);
      }
    }
  }
}
for (const key of keys) {
  results.length = 0;
  await self.onmessage({ data: { type: 'tile', url: 'world/tiles/' + key + '.bin', key, lod: 0 } });
  const out = results[0]; if (!out || out.error) { S.tileErrors++; console.log('error', key, out?.error?.slice(0, 200)); continue; }
  S.tiles++;
  const ox = out.ox, oz = out.oz;
  // road triangles of this tile (surfaces 0 asphalt, 5 tarmac) for the top drawn surface
  const G = out.ground, GP = G.position, tris = new Map();
  for (let i = 0; i + 8 < GP.length; i += 9) {
    const sf = G.extra[i / 3]; if (sf !== 0 && sf !== 5) continue;
    const x0 = Math.min(GP[i], GP[i + 3], GP[i + 6]), x1 = Math.max(GP[i], GP[i + 3], GP[i + 6]), z0 = Math.min(GP[i + 2], GP[i + 5], GP[i + 8]), z1 = Math.max(GP[i + 2], GP[i + 5], GP[i + 8]);
    for (let cx = Math.floor(x0 / 8); cx <= Math.floor(x1 / 8); cx++) for (let cz = Math.floor(z0 / 8); cz <= Math.floor(z1 / 8); cz++) { const k = cx * 1024 + cz; if (!tris.has(k)) tris.set(k, []); tris.get(k).push(i); }
  }
  const topRoad = (lx, lz) => { let best = -Infinity; for (const i of tris.get(Math.floor(lx / 8) * 1024 + Math.floor(lz / 8)) || []) { const ax = GP[i], az = GP[i + 2], ux = GP[i + 3] - ax, uz = GP[i + 5] - az, vx = GP[i + 6] - ax, vz = GP[i + 8] - az, det = ux * vz - uz * vx; if (Math.abs(det) < 1e-8) continue; const u = ((lx - ax) * vz - (lz - az) * vx) / det, v = (ux * (lz - az) - uz * (lx - ax)) / det; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; best = Math.max(best, GP[i + 1] + u * (GP[i + 4] - GP[i + 1]) + v * (GP[i + 7] - GP[i + 1])); } return best; };
  // ---- roads: the ground never rises through a road
  const RS = samplesByTile.get(key) || [];
  for (let k = 0; k < RS.length; k += 4) {
    const x = RS[k], z = RS[k + 1], y = RS[k + 2], e = RS[k + 3], lx = x - ox, lz = z - oz;
    S.roadSamples++;
    const tY = terrainAt(out, lx, lz);
    if (net.flags[e] & F_BRIDGE) {
      if (tY > y + 0.05) { S.deckBuried++; note(ex.deckBuried, { e, name: net.roadName(e), x: Math.round(x), z: Math.round(z), road: +y.toFixed(2), ground: +tY.toFixed(2) }); }
      continue;
    }
    const top = topRoad(lx, lz), drawn = top > -Infinity ? top : y;
    if (tY > drawn + 0.12 && tY > y + 0.12) { S.roadBuried++; note(ex.roadBuried, { e, name: net.roadName(e), cls: net.clsName(e), x: Math.round(x), z: Math.round(z), road: +drawn.toFixed(2), ground: +tY.toFixed(2) }); }
  }
  // ---- blockers
  const blk = (kind, x, z, y, r, margin, cat) => { S.checked[cat]++; const q = inCarriageway(x, z, y, r, margin); if (q) { S.blockers[kind]++; note(ex.blockers, { kind, key, x: +x.toFixed(1), z: +z.toFixed(1), road: net.roadName(q.e), cls: net.clsName(q.e), e: q.e, inside: +(q.hw - q.d + r).toFixed(2) }); } };
  for (let k = 0; k < out.lamps.length; k += 4) blk('lamp', out.lamps[k] + ox, out.lamps[k + 2] + oz, out.lamps[k + 1], 0.12, 0.15, 'lamp');
  for (let k = 0; k < out.trees.length; k += 4) blk('tree', out.trees[k] + ox, out.trees[k + 2] + oz, out.trees[k + 1], 0.3, 0.15, 'tree');
  const B = out.brk, BR = 14;
  for (let k = 0; k < B.length; k += BR) {
    const kind = BRK[B[k]]; if (!kind) continue;
    const y = B[k + 13];
    if ([4, 7, 8, 9].includes(B[k])) { for (const t of [0, 0.5, 1]) blk(kind, B[k + 3] + (B[k + 5] - B[k + 3]) * t + ox, B[k + 4] + (B[k + 6] - B[k + 4]) * t + oz, y, B[k + 7] / 2, 0.15, 'prop'); }
    else blk(kind, B[k + 3] + ox, B[k + 4] + oz, y, B[k + 7] || 0.2, 0.15, 'prop');
  }
  // walls and guard rails (2-point colliders) and building footprints (rings), world coordinates
  const col = out.buildings.col, CP = out.buildings.colPts;
  for (let k = 0; k < col.length; k += 4) {
    const st = col[k], n = col[k + 1], base = col[k + 3];
    const cat = n === 2 ? 'wall' : 'building';
    S.checked[cat]++;
    let hit = null;
    for (let q = 0; q < (n === 2 ? 1 : n) && !hit; q++) {
      const ax = CP[(st + q) * 2], az = CP[(st + q) * 2 + 1], bx = CP[(st + (q + 1) % n) * 2], bz = CP[(st + (q + 1) % n) * 2 + 1];
      const L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(L / 1));
      for (let j = 0; j <= m && !hit; j++) { const x = ax + (bx - ax) * j / m, z = az + (bz - az) * j / m; const q2 = inCarriageway(x, z, base, 0.1, 0.3); if (q2) hit = [x, z, q2]; }
    }
    if (hit) { S.blockers[cat]++; S.checked[cat]--; S.checked[cat]++; note(ex.blockers, { kind: cat, key, x: +hit[0].toFixed(1), z: +hit[1].toFixed(1), road: net.roadName(hit[2].e), cls: net.clsName(hit[2].e), e: hit[2].e, inside: +(hit[2].hw - hit[2].d).toFixed(2) }); }
  }
  for (let k = 0; k < out.slots.length; k += 4) blk('parkedCar', out.slots[k] + ox, out.slots[k + 2] + oz, out.slots[k + 1], 0.9, 0.5, 'parkedCar');
  const BU = out.bushes || []; for (let k = 0; k < BU.length; k += 8) blk('bush', BU[k] + ox, BU[k + 2] + oz, BU[k + 1] - BU[k + 4] * 0.5, Math.min(BU[k + 3], BU[k + 5]) * 0.35, 0.2, 'bush');
  const PR = out.piers || []; for (let k = 0; k < PR.length; k += 8) { const y = terrainAt(out, PR[k], PR[k + 1]); blk('pier', PR[k] + ox, PR[k + 1] + oz, y, Math.min(PR[k + 4], PR[k + 5]), 0.1, 'pier'); }
  // drawn railway decks
  const DL = out.deckLines || []; for (let k = 0; k < DL.length;) { const n = DL[k], kind = DL[k + 1], w = DL[k + 2]; if (kind === 2) for (let q = 0; q < n; q++) railDeckNear.push(DL[k + 3 + q * 3] + ox, DL[k + 3 + q * 3 + 2] + oz, w / 2 + 3); k += 3 + n * 3; }
  // ---- railway bed against the ground
  for (const [li, i] of railByTile.get(key) || []) {
    const L = rail.lines[li], x = L.p[i * 3], y = L.p[i * 3 + 1], z = L.p[i * 3 + 2], bed = y - 0.32, g = terrainAt(out, x - ox, z - oz);
    if (g > bed + 0.35) railBuried.push({ line: L.name, i, x: Math.round(x), z: Math.round(z), bed: +bed.toFixed(2), ground: +g.toFixed(2) });
    else if (bed - g > 0.6) railFloat.push({ line: L.name, i, x: Math.round(x), z: Math.round(z), bed: +bed.toFixed(2), ground: +g.toFixed(2) });
  }
  if (S.tiles % 500 === 0) console.log(S.tiles, JSON.stringify({ roadBuried: S.roadBuried, deckBuried: S.deckBuried, blockers: S.blockers }));
}
// a hanging track bed is fine on a drawn railway deck
const onRailDeck = (x, z) => { for (let k = 0; k < railDeckNear.length; k += 3) if (Math.hypot(railDeckNear[k] - x, railDeckNear[k + 1] - z) < railDeckNear[k + 2] + 6) return true; return false; };
const railFloating = railFloat.filter(r => !onRailDeck(r.x, r.z));

// ------------------------------------------------------------------ network-wide checks
// junction / bridge-end steps: every end of a drivable edge meets the others at its node
const ends = new Map();
for (let e = 0; e < net.nEdges; e++) { if (!drivable(e)) continue; const s = net.pstart[e], n = net.pcount[e]; for (const [node, i] of [[net.ea[e], s], [net.eb[e], s + n - 1]]) { if (!ends.has(node)) ends.set(node, []); ends.get(node).push([e, P[i * 3 + 1]]); } }
const steps = [];
for (const [node, l] of ends) { const ys = l.map(v => v[1]); const r = Math.max(...ys) - Math.min(...ys); if (r > 0.35) steps.push({ node, range: +r.toFixed(2), bridge: l.some(([e]) => net.flags[e] & F_BRIDGE), edges: l.map(([e]) => e), x: Math.round(net.nodes[node * 3]), z: Math.round(net.nodes[node * 3 + 2]) }); }
// steep grades on drivable roads (a wall for traffic)
const steep = [];
for (let e = 0; e < net.nEdges; e++) { if (!drivable(e)) continue; const s = net.pstart[e], n = net.pcount[e]; for (let i = 0; i + 1 < n; i++) { const a = (s + i) * 3, b = a + 3, l = Math.hypot(P[b] - P[a], P[b + 2] - P[a + 2]); if (l > 0.5 && Math.abs(P[b + 1] - P[a + 1]) / l > 0.2) { steep.push({ e, name: net.roadName(e), cls: net.clsName(e), grade: +((P[b + 1] - P[a + 1]) / l).toFixed(2), x: Math.round(P[a]), z: Math.round(P[a + 2]) }); break; } } }
// split decks: a two-lane road crossing on two separate one-lane one-way decks (see roadProfile.splitBridgePairs)
const splitPairs = RP.splitBridgePairs ? RP.splitBridgePairs(net).filter(p => !p.merged) : legacySplitPairs();
// (before splitBridgePairs existed: the same rule, read straight off the network)
function legacySplitPairs() {
  const out = [], brs = [];
  for (let e = 0; e < net.nEdges; e++) { const f = net.flags[e]; if ((f & F_BRIDGE) && (f & F_ONEWAY) && (f & F_DRIVE) && net.lanesF[e] === 1 && !/motorway|_link/.test(net.clsName(e))) brs.push(e); }
  const mid = e => { const m = net.pstart[e] + (net.pcount[e] >> 1); return [P[m * 3], P[m * 3 + 2]]; };
  const dir = e => { const a = net.pstart[e] * 3, b = (net.pstart[e] + net.pcount[e] - 1) * 3, dx = P[b] - P[a], dz = P[b + 2] - P[a + 2], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  for (const e of brs) for (const g of brs) { if (g <= e) continue; const [a, b] = mid(e), [c, d] = mid(g), [u, v] = dir(e), [p, q] = dir(g); if (Math.hypot(a - c, b - d) < 40 && u * p + v * q < -0.8) out.push({ a: e, b: g, name: net.roadName(e), x: Math.round(a), z: Math.round(b) }); }
  return out;
}
// railways: point gaps and steps
const railGaps = [], railSteps = [];
for (const L of rail.lines) for (let i = 3; i < L.p.length; i += 3) {
  const d = Math.hypot(L.p[i] - L.p[i - 3], L.p[i + 2] - L.p[i - 1]), dy = Math.abs(L.p[i + 1] - L.p[i - 2]);
  if (d > 40) railGaps.push({ line: L.name, i: i / 3, gap: +d.toFixed(1), x: Math.round(L.p[i]), z: Math.round(L.p[i + 2]) });
  if (d > 0.1 && dy / d > 0.05) railSteps.push({ line: L.name, i: i / 3, grade: +(dy / d).toFixed(3), x: Math.round(L.p[i]), z: Math.round(L.p[i + 2]) });
}
// services: a full cycle of every line, each train reaching both ends of its run and stopping at every station
const services = [];
for (const line of trains.lines) {
  const T = trains.trains.filter(t => t.line === line);
  const reach = { lo: Infinity, hi: -Infinity }, served = new Set();
  const Lt = line.Lt;
  for (let t = 0; t < line.cycle; t += 2) { trains.t = t; trains.update?.(0); for (const tr of T) { reach.lo = Math.min(reach.lo, tr.s); reach.hi = Math.max(reach.hi, tr.s); if (tr.status === 'at station' && tr.station >= 0) served.add(line.names[tr.station]); } }
  const missing = line.names.filter(nm => !served.has(nm));
  const lo = line.term0 ? line.centre[0] - Lt / 2 - 2 : Lt - 2, hi = line.term1 ? line.centre.at(-1) + Lt / 2 + 2 : line.len - 2;
  services.push({ line: line.name, len: Math.round(line.len), trains: T.length, from: Math.round(reach.lo), to: Math.round(reach.hi), short: reach.lo > lo + 40 || reach.hi < hi - 40, missingStops: missing });
}
// stations: on their line, platforms beside the running track
const stationIssues = [];
for (const st of rail.stations) {
  let best = Infinity; for (const L of rail.lines) for (let i = 0; i < L.p.length; i += 3) best = Math.min(best, Math.hypot(L.p[i] - st.x, L.p[i + 2] - st.z));
  const onLine = rail.lines.some(L => L.stops.some(s => s.name === st.name));
  if (best > 15 || !onLine) stationIssues.push({ name: st.name, offTrack: +best.toFixed(1), onLine });
}
const fp = stations.footprints ? stations.footprints() : [];
// bus stops: the flag at the kerb of a drivable road, not in the carriageway and not far from it
const busIssues = [];
// (the flags where the game puts them: net.busStops after kerbBusStops, applyStops and tidyBusStops; a dropped
// stop has no flag)
for (const s of net.busStops) {
  if (s.dropped) continue;
  const [x, z] = s;
  const q = net.nearest(x, z, 40, e => drivable(e) && !(net.flags[e] & F_BRIDGE) && !/footway|path|cycleway|steps|pedestrian|track|bridleway|corridor/.test(net.clsName(e)));
  if (!q) busIssues.push({ x, z, issue: 'no road within 40 m' });
  else if (q.d < net.width[q.e] / 2 - 0.3) busIssues.push({ x, z, issue: 'in the carriageway', road: net.roadName(q.e), d: +q.d.toFixed(1) });
  else if (q.d > net.width[q.e] / 2 + 12) busIssues.push({ x, z, issue: 'far from the road', road: net.roadName(q.e), d: +q.d.toFixed(1) });
}
const blockerTotal = Object.values(S.blockers).reduce((a, b) => a + b, 0);
const totals = {
  tiles: S.tiles, tileErrors: S.tileErrors, roadSamples: S.roadSamples,
  roadBuried: S.roadBuried, deckBuried: S.deckBuried, junctionSteps: steps.length, bridgeEndSteps: steps.filter(s => s.bridge).length, steepRoads: steep.length,
  splitBridgePairs: splitPairs.length, blockers: blockerTotal, blockersByKind: S.blockers, checked: S.checked,
  railGaps: railGaps.length, railSteps: railSteps.length, railBuried: railBuried.length, railFloating: railFloating.length,
  servicesShort: services.filter(s => s.short).length, stopsMissed: services.reduce((a, s) => a + s.missingStops.length, 0),
  stationIssues: stationIssues.length, platforms: fp.length, busStops: net.busStops.length, busStopsDropped: net.busStops.filter(s => s.dropped).length, busStopIssues: busIssues.length,
};
console.log(JSON.stringify(totals, null, 1));
const report = { totals, services, stationIssues, busIssues: busIssues.slice(0, 200), steps: steps.slice(0, 200), steep, splitPairs, railGaps, railSteps: railSteps.slice(0, 200), railBuried: railBuried.slice(0, 300), railFloating: railFloating.slice(0, 300), examples: ex };
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(report, null, 1));
const fail = totals.tileErrors || totals.roadBuried || totals.deckBuried || totals.blockers || totals.splitBridgePairs || totals.railGaps || totals.servicesShort || totals.stopsMissed || totals.stationIssues || totals.busStopIssues;
if (fail) process.exitCode = 1;
