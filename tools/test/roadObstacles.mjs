// Whole-map carriageway obstacle audit: runs the real tile worker (src/tileWorker.js) in Node over the world's tiles
// and checks every collider a car can hit against every drivable road as built:
//   wall      a static collider segment (garden wall, railing, planter or phone-box ring, kerb rail...) in the carriageway
//   building  a building footprint over the carriageway
//   brk       a breakable (bin, bench, bollard, pillar box, fence, hedge, low wall, pole, shrub) in the carriageway
//   lamp      a street lamp in the carriageway
//   tree      a tree or bush in the carriageway
// A collider counts when it reaches more than MARGIN m inside the road's edge (its half width) at a point of the road
// within 2.5 m of its base height (so a wall under a bridge, or a fence on the deck's verge, is not counted).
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

const BR = 14;
const MARGIN = Number(arg('margin', 0.5)), SC = 8;
const F_BRIDGE = 4, F_TUNNEL = 8, F_DRIVE = 16, P = net.pts;
// the drivable edges' centre lines sampled every metre, on an 8 m grid: [x, z, y, half width, edge]
const grid = new Map();
for (let e = 0; e < net.nEdges; e++) {
  if (!(net.flags[e] & F_DRIVE) || (net.flags[e] & F_TUNNEL)) continue;
  const s = net.pstart[e], n = net.pcount[e], hw = net.width[e] / 2;
  for (let k = 0; k + 1 < n; k++) {
    const a = (s + k) * 3, b = a + 3, dx = P[b] - P[a], dz = P[b + 2] - P[a + 2], l = Math.hypot(dx, dz), m = Math.max(1, Math.ceil(l));
    for (let q = 0; q <= m; q++) {
      const t = q / m, x = P[a] + dx * t, z = P[a + 2] + dz * t, y = P[a + 1] + (P[b + 1] - P[a + 1]) * t;
      const key = Math.floor(x / SC) * 100000 + Math.floor(z / SC); let L = grid.get(key); if (!L) grid.set(key, L = []); L.push([x, z, y, hw, e]);
    }
  }
}
const segD = (px, pz, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(px - ax - vx * t, pz - az - vz * t); };
// the worst intrusion of a shape into any carriageway: dist(sample) gives the shape's distance from a centre-line point
function intrude(x0, z0, x1, z1, y, dist) {
  let best = null;
  for (let cx = Math.floor((x0 - 12) / SC); cx <= Math.floor((x1 + 12) / SC); cx++) for (let cz = Math.floor((z0 - 12) / SC); cz <= Math.floor((z1 + 12) / SC); cz++) {
    for (const s of grid.get(cx * 100000 + cz) || []) {
      if (y != null && Math.abs(s[2] - y) > 2.5) continue;
      const d = dist(s[0], s[1]), inside = s[3] - d;
      if (inside > MARGIN && (!best || inside > best.inside)) best = { inside, e: s[4], x: s[0], z: s[1], ry: s[2], hw: s[3] };
    }
  }
  return best;
}
// (--poly) the carriageway as each tile draws it (its road polygons, junction mouths and all): a collider standing
// more than MARGIN inside one counts, wherever the network's centre lines are
const POLY = process.argv.includes('--poly');
const load2 = async f => { const raw = fs.readFileSync(path.join(root, f)); const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength); try { return decode(ab); } catch { return decode(await inflate(ab)); } };
function roadPolys(A) {
  const C = A.roadC, R = A.roadR, Pp = A.roadP, out = []; if (!C || !Pp) return out;
  let ci = 0, ri = 0;
  for (let pi = 0; pi < Pp.length; pi++) { const poly = []; for (let k = 0; k < Pp[pi]; k++) { const n = R[ri++], ring = []; for (let q = 0; q < n; q++) ring.push([C[(ci + q) * 2] / 10, C[(ci + q) * 2 + 1] / 10]); ci += n; poly.push(ring); } out.push(poly); }
  return out;
}
const pip = (poly, x, z) => { let ins = false; for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; };
const depthIn = (polys, x, z) => { let best = -1; for (const poly of polys) if (pip(poly, x, z)) { let d = 1e9; for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, az] = ring[j], [bx, bz] = ring[i], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t)); } best = Math.max(best, d); } return best; };
const man = JSON.parse(fs.readFileSync(path.join(root, 'www/world/manifest.json'), 'utf8'));
let keys = arg('tiles') ? arg('tiles').split(',') : man.tiles.map(t => typeof t === 'string' ? t : t.key || (t.i + '_' + t.j));
const part = arg('part'); if (part) { const [i, n] = part.split('/').map(Number); keys = keys.filter((_, k) => k % n === i); }
const T = { tiles: 0, wall: 0, building: 0, brk: 0, lamp: 0, tree: 0 }, hits = [];

const BRK = { 1: 'pole', 2: 'wheelie bin', 3: 'bin/stand', 4: 'bench', 5: 'pillar box/bollard', 7: 'hedge', 8: 'fence', 9: 'low wall', 10: 'shrub' };
const note = (kind, what, key, b, extra) => { T[kind]++; hits.push({ kind, what, tile: key, edge: b.e, road: net.roadName(b.e), cls: net.classes[net.cls[b.e]], inside: +b.inside.toFixed(2), hw: +b.hw.toFixed(2), roadY: +b.ry.toFixed(2), bridge: !!(net.flags[b.e] & F_BRIDGE), x: Math.round(b.x), z: Math.round(b.z), ...extra }); };
for (const key of keys) {
  results.length = 0;
  await self.onmessage({ data: { type: 'tile', url: 'world/tiles/' + key + '.bin', key, lod: 0 } });
  const out = results[0]; if (!out || out.error) { if (out?.error) console.log('error', key, out.error.slice(0, 160)); continue; }
  T.tiles++;
  const ox = out.ox, oz = out.oz, B = out.buildings;
  if (POLY) {
    const polys = roadPolys((await load2('www/world/tiles/' + key + '.bin')).arrays);
    const Hh = out.heights, hAt = (x, z) => { const gx = Math.max(0, Math.min(63.999, (x - ox) / 4)), gz = Math.max(0, Math.min(63.999, (z - oz) / 4)), i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j; return Hh[j * 65 + i] * (1 - u) * (1 - v) + Hh[j * 65 + i + 1] * u * (1 - v) + Hh[(j + 1) * 65 + i] * (1 - u) * v + Hh[(j + 1) * 65 + i + 1] * u * v; };
    // (only where a car on the drawn road there would meet it: carPhysics gathers a collider unless the car's above its
    // top - 0.35 or its base is over the car + 1.6)
    let TOP = 1e9, BASE = -1e9;
    const deepest = pts => { let m = -1, at = null; for (const [x, z, r] of pts) { const y = hAt(x, z); if (y > TOP - 0.35 || BASE > y + 1.6) continue; const d = depthIn(polys, x - ox, z - oz) - r; if (d > m) { m = d; at = [x, z]; } } return [m, at]; };
    const seg = (ax, az, bx, bz, r) => { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5)), L = []; for (let q = 0; q <= n; q++) L.push([ax + (bx - ax) * q / n, az + (bz - az) * q / n, r]); return L; };
    const hitP = (what, pts, extra = {}) => { const [d, at] = deepest(pts); if (d > MARGIN) { T.poly = (T.poly || 0) + 1; hits.push({ kind: 'poly', what, tile: key, inside: +d.toFixed(2), x: Math.round(at[0]), z: Math.round(at[1]), ...extra }); } };
    if (B?.col) for (let k = 0; k < B.col.length; k += 4) {
      const st = B.col[k] * 2, n = B.col[k + 1], top = B.col[k + 2], base = B.col[k + 3], C = B.colPts; if (top - base < 0.2) continue;
      TOP = top; BASE = base;
      if (n === 2) { const R = out.rails || [], isRail = (() => { for (let q = 0; q < R.length; q += 6) if (Math.abs(R[q] + ox - C[st]) < 0.01 && Math.abs(R[q + 1] + oz - C[st + 1]) < 0.01) return true; return false; })(); hitP((isRail ? 'rail' : 'wall') + ' h' + (top - base).toFixed(1), seg(C[st], C[st + 1], C[st + 2], C[st + 3], 0.1)); }
      else { const pts = []; for (let q = 0; q < n; q++) { const a = st + q * 2, b = st + ((q + 1) % n) * 2; pts.push(...seg(C[a], C[a + 1], C[b], C[b + 1], 0)); } hitP('building n' + n, pts); }
    }
    TOP = 1e9; BASE = -1e9;
    const brk = out.brk || [];
    for (let i = 0; i < brk.length; i += BR) {
      const kind = brk[i];
      if (kind === 4 || (kind >= 7 && kind <= 9)) hitP('brk ' + (BRK[kind] || kind), seg(brk[i + 3] + ox, brk[i + 4] + oz, brk[i + 5] + ox, brk[i + 6] + oz, 0.1));
      else hitP('brk ' + (BRK[kind] || kind), [[brk[i + 3] + ox, brk[i + 4] + oz, brk[i + 7]]]);
    }
    const lp = out.lamps || []; for (let k = 0; k < lp.length; k += 4) hitP('lamp', [[lp[k] + ox, lp[k + 2] + oz, 0.11]]);
    const tr = out.trees || []; for (let k = 0; k < tr.length; k += 4) hitP('tree', [[tr[k] + ox, tr[k + 2] + oz, 0.15]]);
    continue;
  }
  // static colliders (world coordinates): [start, n, top, base] into colPts
  if (B?.col) for (let k = 0; k < B.col.length; k += 4) {
    const st = B.col[k] * 2, n = B.col[k + 1], top = B.col[k + 2], base = B.col[k + 3], C = B.colPts;
    if (top - base < 0.2) continue;
    if (n === 2) {
      const ax = C[st], az = C[st + 1], bx = C[st + 2], bz = C[st + 3];
      const b = intrude(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), base, (px, pz) => segD(px, pz, ax, az, bx, bz));
      const R = out.rails || [], isRail = (() => { for (let q = 0; q < R.length; q += 6) if (Math.abs(R[q] + ox - ax) < 0.01 && Math.abs(R[q + 1] + oz - az) < 0.01) return true; return false; })();
      if (b) note('wall', (isRail ? 'rail ' : 'wall ') + 'h' + (top - base).toFixed(2), key, b, { base: +base.toFixed(2), ax: Math.round(ax), az: Math.round(az), bx: Math.round(bx), bz: Math.round(bz) });
    } else {
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const ring = [];
      for (let q = 0; q < n; q++) { const x = C[st + q * 2], z = C[st + q * 2 + 1]; ring.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const inPoly = (px, pz) => { let ins = false; for (let i = 0, j = n - 1; i < n; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > pz) !== (zj > pz) && px < (xj - xi) * (pz - zi) / (zj - zi) + xi) ins = !ins; } return ins; };
      const b = intrude(x0, z0, x1, z1, base, (px, pz) => { if (inPoly(px, pz)) return -1; let d = 1e9; for (let i = 0, j = n - 1; i < n; j = i++) d = Math.min(d, segD(px, pz, ring[j][0], ring[j][1], ring[i][0], ring[i][1])); return d; });
      if (b) note('building', 'n' + n, key, b, {});
    }
  }
  const brk = out.brk || [];
  for (let i = 0; i < brk.length; i += BR) {
    const kind = brk[i], y = brk[i + 13];
    if (kind === 4 || (kind >= 7 && kind <= 9)) {
      const ax = brk[i + 3] + ox, az = brk[i + 4] + oz, bx = brk[i + 5] + ox, bz = brk[i + 6] + oz, T2 = kind === 4 ? 0.25 : Math.max(0.1, brk[i + 7] / 2);
      const b = intrude(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), y, (px, pz) => segD(px, pz, ax, az, bx, bz) - T2);
      if (b) note('brk', BRK[kind] || 'k' + kind, key, b, {});
    } else {
      const x = brk[i + 3] + ox, z = brk[i + 4] + oz, r = brk[i + 7];
      const b = intrude(x, z, x, z, y, (px, pz) => Math.hypot(px - x, pz - z) - r);
      if (b) note('brk', BRK[kind] || 'k' + kind, key, b, {});
    }
  }
  const lp = out.lamps || [];
  for (let k = 0; k < lp.length; k += 4) { const x = lp[k] + ox, z = lp[k + 2] + oz; const b = intrude(x, z, x, z, lp[k + 1], (px, pz) => Math.hypot(px - x, pz - z) - 0.11); if (b) note('lamp', 'lamp', key, b, {}); }
  const tr = out.trees || [];
  for (let k = 0; k < tr.length; k += 4) { const x = tr[k] + ox, z = tr[k + 2] + oz; const b = intrude(x, z, x, z, tr[k + 1], (px, pz) => Math.hypot(px - x, pz - z) - 0.15); if (b) note('tree', 'tree', key, b, {}); }
  if (T.tiles % 100 === 0) console.log('progress', T.tiles, JSON.stringify(T));
}
const OUT = arg('out'); if (OUT) fs.writeFileSync(OUT, JSON.stringify({ totals: T, hits }, null, 1));
console.log('TOTALS', JSON.stringify(T));
const by = {}; for (const h of hits) { const k = h.kind + ':' + h.what.replace(/ h[\d.]+$/, '').replace(/^n\d+$/, 'poly'); by[k] = (by[k] || 0) + 1; }
console.log('BY', JSON.stringify(by));
for (const h of hits.slice(0, 30)) console.log(JSON.stringify(h));
