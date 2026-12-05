// Whole-map footpath audit: every pavement, path, plaza and foot deck the tile worker draws, walked the way the
// player walks it (Tiles.prototype.ground with the current height as reference, player.js walk()).
//
// For every metre of walkable surface it checks:
//   sink / float  the height the walker stands at against the surface drawn there (feet in or over the paving)
//   hole          no ground at all under a drawn walking surface (the walker would fall)
//   poke          the terrain mesh showing through the paving
//   step          a jump between two neighbouring walkable metres of the same surface (a lip or ledge in a path)
//   hump          up then down (or down then up) within 3 m along a path: the "pavement going up and down"
//   steep         a path climbing more than 1 in 4 over a metre, steadily (a ramp too steep; a sudden one is a step)
//   drop          a walkable metre with a fall of more than 1.2 m beside it and nothing to stop you (railing wanted)
//   wade          a footway in the network crossing open water with no deck (footbridge wanted)
//
// Usage: node tools/test/footpathAudit.mjs [--tiles=a_b,..] [--near=x,z,r] [--sample=N] [--out=file.json] [--max=N]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_BRIDGE, F_TUNNEL } from '../../src/network.js';
import { repairGaps, alignRoads } from '../../src/roadProfile.js';
import { cleanSignals, motorwayLayout, kerbBusStops, applyStops, barriers, applyWidths } from '../../src/roadDetail.js';
import { Trains } from '../../src/trains.js';
import { Stations } from '../../src/stations.js';
import { Tiles } from '../../src/tiles.js';
import { buildSurfaceIndex, terrainMeshHeight } from '../../src/drivingSurface.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k, d = null) => { const a = process.argv.find(s => s.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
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
await self.onmessage({ data: {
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

const TILE = 256;
const man = JSON.parse(fs.readFileSync(path.join(root, 'www/world/manifest.json'), 'utf8'));
const allKeys = man.tiles.map(t => typeof t === 'string' ? t : t.key), allSet = new Set(allKeys);
let keys = allKeys;
if (arg('tiles')) keys = arg('tiles').split(',');
else if (arg('near')) { const [x, z, r] = arg('near').split(',').map(Number); keys = allKeys.filter(k => { const [i, j] = k.split('_').map(Number); return Math.hypot((i + 0.5) * TILE - x, (j + 0.5) * TILE - z) < r + 181; }); }
else if (arg('sample')) { const n = +arg('sample'); keys = allKeys.filter((_, i) => i % n === 0); }
keys = [...keys].sort((a, b) => { const [ai, aj] = a.split('_').map(Number), [bi, bj] = b.split('_').map(Number); return ai - bi || aj - bj; });

if (arg('shard')) {
  const [index,count] = arg('shard').split('/').map(Number);
  if (!Number.isInteger(index) || !Number.isInteger(count) || index < 1 || index > count)
    throw Error('Expected --shard=index/count');
  const size = Math.ceil(keys.length / count);
  keys = keys.slice((index-1)*size,index*size);
}

// ---- tiles, built by the real worker, kept in a small LRU
const cache = new Map();
async function tile(key) {
  if (!allSet.has(key)) return null;
  if (cache.has(key)) { const v = cache.get(key); cache.delete(key); cache.set(key, v); return v; }
  results.length = 0;
  await self.onmessage({ data: { type: 'tile', url: `world/tiles/${key}.bin`, key, lod: 0 } });
  const o = results[0];
  if (!o || o.error) throw Error('Failed to build mapped tile '+key+': '+(o?.error || 'empty result'));
  const [ix, iz] = key.split('_').map(Number);
  const data = { ix, iz, ox: o.ox, oz: o.oz, heights: o.heights, lc: o.lc, terrain: { position: o.terrain.position }, ground: o.ground, decks: o.decks };
  const rec = { key, ix, iz, lod: 0, data, rails: o.rails || null, fb: o.footbridges || [] };
  rec.rearFences = o.buildings?.rearFencesPlaced || 0;
  rec.roofAlleys = o.roofAlleys || 0;
  rec.driveSurface = buildSurfaceIndex(data);
  rec.walk = walkIndex(data);
  cache.set(key, rec);
  if (cache.size > 160) cache.delete(cache.keys().next().value);
  return rec;
}
const WALK = new Set([1, 3, 4, 6]);
function walkIndex(data) {
  const P = data.ground?.position, T = data.ground?.extra, N = data.ground?.normal, grid = new Map();
  if (!P || !T) return { P, T, grid };
  for (let i = 0; i + 8 < P.length; i += 9) {
    const t = T[i / 3]; if (!WALK.has(t) && t !== 0 && t !== 5) continue;
    if (N && N[i + 1] < 0.5) continue;                      // kerb faces
    const x0 = Math.min(P[i], P[i + 3], P[i + 6]), x1 = Math.max(P[i], P[i + 3], P[i + 6]), z0 = Math.min(P[i + 2], P[i + 5], P[i + 8]), z1 = Math.max(P[i + 2], P[i + 5], P[i + 8]);
    for (let cx = Math.floor(x0 / 8); cx <= Math.floor(x1 / 8); cx++) for (let cz = Math.floor(z0 / 8); cz <= Math.floor(z1 / 8); cz++) { const k = cx * 65536 + cz; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); }
  }
  return { P, T, grid };
}
function triH(P, i, x, z) {
  const ax = P[i], az = P[i + 2], ux = P[i + 3] - ax, uz = P[i + 5] - az, vx = P[i + 6] - ax, vz = P[i + 8] - az, det = ux * vz - uz * vx;
  if (Math.abs(det) < 1e-8) return null;
  const u = ((x - ax) * vz - (z - az) * vx) / det, v = (ux * (z - az) - uz * (x - ax)) / det;
  if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) return null;
  return P[i + 1] + u * (P[i + 4] - P[i + 1]) + v * (P[i + 7] - P[i + 1]);
}
// drawn surfaces at a world point: [{y, t}]
function drawn(x, z) {
  const out = [], ix = Math.floor(x / TILE), iz = Math.floor(z / TILE), q = T.byNum.get(ix * 100003 + iz); if (!q) return out;
  const W = q.walk, lx = x - q.data.ox, lz = z - q.data.oz;
  for (const i of W.grid.get(Math.floor(lx / 8) * 65536 + Math.floor(lz / 8)) || []) { const y = triH(W.P, i, lx, lz); if (y != null) out.push({ y, t: W.T[i / 3] }); }
  return out;
}
const T = { byNum: new Map(), net, tileAt(x, z) { return this.byNum.get(Math.floor(x / TILE) * 100003 + Math.floor(z / TILE)) || null; },
  terrain: Tiles.prototype.terrain, landcover: Tiles.prototype.landcover, ground: Tiles.prototype.ground };

// ---- findings, merged into spots (8 m cells) so one bad kerb isn't a hundred findings
const KINDS = ['sink', 'float', 'hole', 'poke', 'step', 'hump', 'steep', 'drop', 'wade'];
const M = { tiles: 0, walkM: 0, railM: 0 }; for (const k of KINDS) M[k] = 0;
const spots = new Map();
function hit(kind, x, z, v, info) {
  M[kind]++;
  const k = `${kind}:${Math.floor(x / 8)}:${Math.floor(z / 8)}`, s = spots.get(k);
  if (!s) spots.set(k, { kind, x: Math.round(x), z: Math.round(z), v: +v.toFixed(2), n: 1, info });
  else { s.n++; if (v > s.v) { s.v = +v.toFixed(2); s.x = Math.round(x); s.z = Math.round(z); s.info = info; } }
}
// a railing (tile worker, v1.2) within 1.2 m of a point: the drop there is guarded
function railed(x, z) {
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const q = T.byNum.get((Math.floor(x / TILE) + dx) * 100003 + Math.floor(z / TILE) + dz); const R = q?.rails; if (!R) continue;
    const lx = x - q.data.ox, lz = z - q.data.oz;
    for (let k = 0; k < R.length; k += 6) { const ax = R[k], az = R[k + 1], vx = R[k + 2] - ax, vz = R[k + 3] - az, L2 = vx * vx + vz * vz || 1e-6, t = Math.max(0, Math.min(1, ((lx - ax) * vx + (lz - az) * vz) / L2)); if (Math.hypot(ax + vx * t - lx, az + vz * t - lz) < 1.2) return true; }
  }
  return false;
}
const roadName = (x, z) => { const h = net.nearest(x, z, 40, () => true); return h ? net.roadName(h.e) || net.classes[net.cls[h.e]] : ''; };

// --probe=x,z[,r]: print the drawn surfaces (type:height), the walker's ground and the terrain mesh round a spot
if (arg('probe')) {
  const [px, pz, pr = 4] = arg('probe').split(',').map(Number), ix = Math.floor(px / TILE), iz = Math.floor(pz / TILE);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const r = await tile(`${ix + dx}_${iz + dz}`); if (r) T.byNum.set((ix + dx) * 100003 + iz + dz, r); }
  for (let z = pz - pr; z <= pz + pr; z++) {
    const row = [];
    for (let x = px - pr; x <= px + pr; x++) {
      const D = drawn(x + 0.5, z + 0.5).sort((a, b) => b.y - a.y), g = T.ground(x + 0.5, z + 0.5), q = T.tileAt(x, z);
      const tm = terrainMeshHeight(q.data.terrain, x + 0.5 - q.data.ox, z + 0.5 - q.data.oz);
      row.push((D.map(d => d.t + ':' + d.y.toFixed(1)).join('/') || '-').padEnd(13) + ' g' + (g ?? NaN).toFixed(1) + ' t' + tm.toFixed(1) + ' c' + T.landcover(x + 0.5, z + 0.5));
    }
    console.log(String(z).padStart(6), row.join(' | '));
  }
  // the carriageways round it (centreline height at the nearest point, kerb distance)
  const seenE = new Set();
  for (let e = 0; e < net.nEdges; e++) {
    const s0 = net.pstart[e], c0 = net.pcount[e], Pp = net.pts; let best = null;
    for (let q = 0; q + 1 < c0; q++) { const a = (s0 + q) * 3, b = a + 3, vx = Pp[b] - Pp[a], vz = Pp[b + 2] - Pp[a + 2], L2 = vx * vx + vz * vz || 1e-6, t = Math.max(0, Math.min(1, ((px - Pp[a]) * vx + (pz - Pp[a + 2]) * vz) / L2)), d = Math.hypot(Pp[a] + vx * t - px, Pp[a + 2] + vz * t - pz); if (!best || d < best.d) best = { d, y: Pp[a + 1] + (Pp[b + 1] - Pp[a + 1]) * t }; }
    if (best && best.d - net.width[e] / 2 < 25 && !seenE.has(e)) { seenE.add(e); console.log(`edge ${e} ${net.roadName(e) || ''} ${net.classes[net.cls[e]]} flags ${net.flags[e]} kerb ${(best.d - net.width[e] / 2).toFixed(1)} m y ${best.y.toFixed(2)}`); }
  }
  process.exit(0);
}
const t0 = Date.now(), maxT = +arg('max', 0) || Infinity;
for (const key of keys) {
  if (M.tiles >= maxT) break;
  const [ix, iz] = key.split('_').map(Number);
  T.byNum.clear();
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const r = await tile(`${ix + dx}_${iz + dz}`); if (r) T.byNum.set((ix + dx) * 100003 + iz + dz, r); }
  const me = T.byNum.get(ix * 100003 + iz); if (!me) continue;
  M.tiles++; M.rearFences = (M.rearFences || 0) + me.rearFences;
  M.roofAlleys = (M.roofAlleys || 0) + me.roofAlleys;
  M.footbridges = (M.footbridges || 0) + ((me.fb?.length || 0) / 3);
  if (me.rails) for (let k = 0; k < me.rails.length; k += 6) M.railM += Math.hypot(me.rails[k + 2] - me.rails[k], me.rails[k + 3] - me.rails[k + 1]);
  const ox = me.data.ox, oz = me.data.oz;
  // a 1 m lattice: the walk surface and where the walker stands at every point
  const N = 256, vis = new Float32Array(N * N).fill(NaN), typ = new Int8Array(N * N).fill(-1), gnd = new Float32Array(N * N).fill(NaN), ter = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = ox + i + 0.5, z = oz + j + 0.5, k = j * N + i;
    const tm = terrainMeshHeight(me.data.terrain, x - ox, z - oz); ter[k] = tm;
    const D = drawn(x, z); if (!D.length) continue;
    // the walking surface: the uppermost walkable one at the lowest level drawn here (a foot deck over a road is
    // its own level and is walked from its own approaches, checked by the step test between neighbours)
    let w = null; for (const d of D) if (WALK.has(d.t) && (w == null || d.y > w.y + 0.01 && d.y < w.y + 1.5 || d.y < w.y - 1.5)) w = d;
    if (!w) continue;
    // anything road-level drawn over the walking surface (a road polygon or deck overlapping it) wins
    const top = D.reduce((m, d) => d.y > m && d.y < w.y + 0.25 ? d.y : m, w.y);
    vis[k] = top; typ[k] = w.t; M.walkM++;
    const g = T.ground(x, z, top + 0.3);
    gnd[k] = g ?? NaN;
    if (!Number.isFinite(g)) { hit('hole', x, z, 9, 'no ground'); continue; }
    if (top - g > 0.12) hit('sink', x, z, top - g, roadName(x, z));
    else if (g - top > 0.12) hit('float', x, z, g - top, roadName(x, z));
    if (w.t !== 6 && tm > top + 0.04) hit('poke', x, z, tm - top, roadName(x, z));
  }
  // A tile's last metre and the first metre of its neighbour are walked by
  // the same character. Count these joins separately from interior samples.
  for (const [di,dj] of [[1,0],[0,1]]) {
    if (!T.byNum.has((ix+di)*100003+iz+dj)) continue;
    for (let q=0;q<N;q++) {
      const i=di ? N-1 : q, j=dj ? N-1 : q, k=j*N+i;
      if (!Number.isFinite(vis[k])) continue;
      const x=ox+i+0.5+di, z=oz+j+0.5+dj;
      const other=drawn(x,z).filter(s=>s.t===typ[k] && Math.abs(s.y-vis[k])<1.5);
      if (!other.length) continue;
      const ground=T.ground(x,z,gnd[k]+0.3);
      M.walkJoins=(M.walkJoins||0)+1;
      if (!Number.isFinite(ground)) hit('hole',x,z,9,'tile boundary');
      else if (Math.abs(ground-gnd[k])>0.45) M.joinSteps=(M.joinSteps||0)+1;
    }
  }
  // neighbours: steps, steep climbs, drops off the edge
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i; if (!(vis[k] === vis[k])) continue;
    const x = ox + i + 0.5, z = oz + j + 0.5;
    for (const [di, dj] of [[1, 0], [0, 1]]) {
      const i2 = i + di, j2 = j + dj; if (i2 >= N || j2 >= N) continue;
      const k2 = j2 * N + i2;
      if (vis[k2] === vis[k2]) {
        const d = Math.abs(vis[k2] - vis[k]);
        if (d > 1.5) continue;                                  // a deck over the other: different levels
        // the walker going over: stand at k, step to k2 (ground with the current height as reference)
        const gy = T.ground(x + di, z + dj, (gnd[k] === gnd[k] ? gnd[k] : vis[k]) + 0.3);
        const jump = gy == null ? 9 : Math.abs(gy - (gnd[k] === gnd[k] ? gnd[k] : vis[k]));
        // (v1.2.2) a sudden ledge stands out from the slope either side of it; a steady climb of more than 26 cm a metre is
        // a steep ramp (counted as steep), not a ledge
        const kb = (j - dj) * N + (i - di), kf = (j2 + dj) * N + (i2 + di);
        const sideD = Math.max(i - di >= 0 && j - dj >= 0 && vis[kb] === vis[kb] ? Math.abs(vis[k] - vis[kb]) : 0, i2 + di < N && j2 + dj < N && vis[kf] === vis[kf] ? Math.abs(vis[kf] - vis[k2]) : 0);
        if (typ[k] === typ[k2] && d > 0.26 && d > sideD * 1.8 + 0.08) hit('step', x, z, d, `ledge t${typ[k]} ` + roadName(x, z));
        else if (typ[k] === typ[k2] && d > 0.26) hit('steep', x, z, d, `ramp t${typ[k]} ` + roadName(x, z));
        else if (jump > 0.45) hit('step', x, z, jump, `walker t${typ[k]}>${typ[k2]} d${d.toFixed(2)} ` + roadName(x, z));
        else if (d > 0.34 && typ[k] === typ[k2]) hit('steep', x, z, d, roadName(x, z));   // (unreachable since the ramp test above; kept for jump-free cases)
      } else {
        // the edge of the walkway: how far down is it to whatever is beside it?
        const g2 = T.ground(x + di, z + dj, vis[k] + 0.3), drop = vis[k] - (g2 ?? ter[k2] ?? vis[k]);
        if (drop > 1.2 && T.landcover(x + di, z + dj) !== 3 && !railed(x + di * 0.5, z + dj * 0.5)) hit('drop', x, z, drop, roadName(x, z));
      }
    }
    for (const [di, dj] of [[-1, 0], [0, -1]]) {
      const i2 = i + di, j2 = j + dj; if (i2 < 0 || j2 < 0) continue;
      const k2 = j2 * N + i2; if (vis[k2] === vis[k2]) continue;
      const g2 = T.ground(x + di, z + dj, vis[k] + 0.3), drop = vis[k] - (g2 ?? ter[k2] ?? vis[k]);
      if (drop > 1.2 && T.landcover(x + di, z + dj) !== 3 && !railed(x + di * 0.5, z + dj * 0.5)) hit('drop', x, z, drop, roadName(x, z));
    }
    // humps: over 3 m along each axis, up then down by more than 25 cm each way
    for (const [di, dj] of [[1, 0], [0, 1]]) {
      const ka = (j - dj) * N + (i - di), kb = (j + dj) * N + (i + di), kc = (j + 2 * dj) * N + (i + 2 * di);
      if (i - di < 0 || j - dj < 0 || i + 2 * di >= N || j + 2 * dj >= N) continue;
      if (!(vis[ka] === vis[ka] && vis[kb] === vis[kb] && vis[kc] === vis[kc])) continue;
      if (typ[ka] !== typ[k] || typ[kc] !== typ[k]) continue;
      const up = vis[k] - vis[ka], dn = vis[kb] - vis[k], d2 = vis[kc] - vis[kb];
      const bump = Math.min(Math.abs(up), Math.abs(dn + d2)) * (Math.sign(up) !== Math.sign(dn + d2) ? 1 : 0);
      if (bump > 0.25) hit('hump', x, z, bump, roadName(x, z));
    }
  }
  // footways crossing open water at ground level: a footbridge wanted
  if (M.tiles % 50 === 0) console.error(`${M.tiles}/${keys.length} tiles, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
// footways (network walk classes) over water without a bridge deck, checked on the network itself
const seen = new Set();
for (let e = 0; e < net.nEdges; e++) {
  if (!net.walkCls.has(net.cls[e]) || (net.flags[e] & (F_BRIDGE | F_TUNNEL))) continue;
  const s = net.pstart[e], n = net.pcount[e], P = net.pts;
  for (let q = 0; q + 1 < n; q++) {
    const a = (s + q) * 3, b = a + 3, L = Math.hypot(P[b] - P[a], P[b + 2] - P[a + 2]);
    for (let u = 0.5; u < L; u += 2) {
      const x = P[a] + (P[b] - P[a]) * u / L, z = P[a + 2] + (P[b + 2] - P[a + 2]) * u / L, key = `${Math.floor(x / TILE)}_${Math.floor(z / TILE)}`;
      if (!keys.includes(key)) continue;
      const r = cache.get(key); if (!r) continue;
      const lx = Math.floor((x - r.data.ox) / 2), lz = Math.floor((z - r.data.oz) / 2);
      if (r.data.lc[Math.min(127, Math.max(0, lz)) * 128 + Math.min(127, Math.max(0, lx))] !== 4) continue;
      // a crossing has water on both sides of the path (a towpath along a bank has land on one)
      const ux = (P[b] - P[a]) / L, uz = (P[b + 2] - P[a + 2]) / L;
      if (![1, -1].every(sg => T.landcover.call({ tileAt: (X, Z) => cache.get(`${Math.floor(X / TILE)}_${Math.floor(Z / TILE)}`) }, x - uz * 3 * sg, z + ux * 3 * sg) === 4)) continue;
      const id = `${e}`; if (seen.has(id)) continue;
      // a footbridge the worker built over it (v1.2) or a foot deck drawn there
      let bridged = false; for (const q of cache.values()) { if (!q) continue; for (let k = 0; k < q.fb.length; k += 3) if (Math.hypot(q.fb[k] - x, q.fb[k + 1] - z) < q.fb[k + 2] / 2 + 3) bridged = true; }
      if (bridged) continue;
      seen.add(id);
      hit('wade', x, z, 1, `${net.roadName(e) || net.classes[net.cls[e]]} (edge ${e})`);
    }
  }
}
const list = [...spots.values()].sort((a, b) => b.n * b.v - a.n * a.v);
const S = {}; for (const k of KINDS) S[k] = list.filter(s => s.kind === k).length;
console.log(JSON.stringify({ ...M, spots: S, secs: Math.round((Date.now() - t0) / 1000) }));
for (const k of KINDS) for (const s of list.filter(s => s.kind === k).slice(0, +arg('show', 6))) console.log(JSON.stringify(s));
if (arg('out')) fs.writeFileSync(arg('out'), JSON.stringify({ totals: M, spots: list }, null, 1));

