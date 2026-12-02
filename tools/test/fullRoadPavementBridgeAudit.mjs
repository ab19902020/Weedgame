// Whole-map comprehensive audit of ALL roads, side pavements, kerbs, bridges, approaches,
// tile seams, and vehicle/pedestrian ground contact across every tile in Berkshire.
// Runs the REAL roadProfile.js, roadDetail.js, tileWorker.js, drivingSurface.js,
// Tiles.prototype.vehicleGround/ground, CarDynamics.prototype.finish, and Three.js wheel matrix.
//
// Usage:
//   node tools/test/fullRoadPavementBridgeAudit.mjs [--tiles=a_b,c_d] [--sample=N] [--out=/tmp/out.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { decode, inflate } from '../../src/data.js';
import { Network, F_BRIDGE, F_TUNNEL, F_DRIVE } from '../../src/network.js';
import { repairGaps, alignRoads } from '../../src/roadProfile.js';
import { cleanSignals, motorwayLayout, kerbBusStops, applyStops, barriers, applyWidths } from '../../src/roadDetail.js';
import { Trains } from '../../src/trains.js';
import { Stations } from '../../src/stations.js';
import { Tiles } from '../../src/tiles.js';
import { CarDynamics, params } from '../../src/carPhysics.js';
import { MODELS } from '../../src/vehicles.js';
import { buildSurfaceIndex, sampleSurfaces, terrainMeshHeight, seatVehiclePose } from '../../src/drivingSurface.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k, d = null) => {
  const eq = process.argv.find(a => a.startsWith(`--${k}=`));
  if (eq) return eq.slice(k.length + 3);
  const idx = process.argv.indexOf(`--${k}`);
  return idx >= 0 ? process.argv[idx + 1] : d;
};
const load = async f => {
  const raw = fs.readFileSync(path.join(root, f));
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  try { return decode(ab); } catch { return decode(await inflate(ab)); }
};

// 1. Load & prepare the live road network exactly as main.js does
const c = await load('www/world/network.bin');
const added = repairGaps(c);
cleanSignals(c);
const net = new Network(c);
net.addedBridges = added;
const rail = JSON.parse(fs.readFileSync(path.join(root, 'www/world/rail.json'), 'utf8'));
alignRoads(net, rail);
const trains = Object.assign(new Trains(null).setup(rail), { ready: true });
const stations = new Stations({ trains });
const stops = JSON.parse(fs.readFileSync(path.join(root, 'www/world/stops.json'), 'utf8'));
motorwayLayout(net);
kerbBusStops(net);
applyStops(net, stops);
barriers(net);
if (fs.existsSync(path.join(root, 'www/world/widths.json'))) {
  applyWidths(net, JSON.parse(fs.readFileSync(path.join(root, 'www/world/widths.json'), 'utf8')));
}

// 2. Boot the real tileWorker in Node
const results = [];
globalThis.self = { postMessage: o => results.push(o) };
globalThis.fetch = async url => {
  const b = fs.readFileSync(path.join(root, 'www', url));
  return {
    ok: true,
    json: async () => JSON.parse(b.toString('utf8')),
    arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
  };
};
await import('../../src/tileWorker.js');
self.onmessage({
  data: {
    type: 'init',
    pts: net.pts, pstart: net.pstart, pcount: net.pcount, width: net.width, flags: net.flags, cls: net.cls,
    pav: net.pav, lanesF: net.lanesF, lanesB: net.lanesB, cutA: net.cutA, cutB: net.cutB, ctrlA: net.ctrlA, ctrlB: net.ctrlB,
    classes: net.classes, crossings: net.crossings, ea: net.ea, eb: net.eb, rise: net.rise, addedBridges: net.addedBridges,
    shoulder: net.shoulder, strip: net.strip, barriers: net.barriers, merged: net.mergedBridges,
    slabs: [...(net.slabRange || new Map())].flatMap(([e, rs]) => rs.flatMap(r => [e, r[0], r[1]])),
    connector: net.connector,
    bays: (net.busBays || []).flatMap(b => [b.e, b.s, b.side, b.laneW, b.served ? 1 : 0]),
    approaches: net.controllers.flatMap(cc => cc.approaches.map(a => [a[0], a[1], a[2]])),
    driveCls: net.classes.map((cl, i) => [cl, i]).filter(([cl]) => !/footway|path|pedestrian|steps|cycleway|bridleway|corridor/.test(cl)).map(([, i]) => i),
    platforms: stations.footprints(), railLines: rail.lines.map(L => ({ p: L.p, off: L.off })),
  },
});

const TILE = 256, NT = 65;
const man = JSON.parse(fs.readFileSync(path.join(root, 'www/world/manifest.json'), 'utf8'));
const allKeys = man.tiles.map(t => (typeof t === 'string' ? t : t.key || `${t.i}_${t.j}`));
const allKeySet = new Set(allKeys);
const sampleStep = Math.max(1, Number(arg('sample', 1)) || 1);
let targetKeys = arg('tiles')
  ? arg('tiles').split(',').filter(Boolean)
  : allKeys.filter((_, idx) => idx % sampleStep === 0);
const part = arg('part');
if (part) {
  const [pi, pn] = part.split('/').map(Number);
  targetKeys = [...targetKeys].sort((a, b) => {
    const [ax, az] = a.split('_').map(Number);
    const [bx, bz] = b.split('_').map(Number);
    return ax - bx || az - bz;
  });
  const chunk = Math.ceil(targetKeys.length / pn);
  targetKeys = targetKeys.slice(pi * chunk, (pi + 1) * chunk);
}
const targetSet = new Set(targetKeys);

// Pre-index drivable road samples and bridge end nodes by tile
const P = net.pts;
const drivable = e => (net.flags[e] & F_DRIVE) && !(net.flags[e] & F_TUNNEL);
const slabEdges = new Set(net.slabRange ? net.slabRange.keys() : []);
const roadSamplesByTile = new Map();
const bridgeEndSamplesByTile = new Map();

for (let e = 0; e < net.nEdges; e++) {
  if (!drivable(e)) continue;
  const s = net.pstart[e], n = net.pcount[e], w = net.width[e], hw = w * 0.5;
  const isBridge = !!(net.flags[e] & F_BRIDGE);
  const isDecked = isBridge || slabEdges.has(e) || !!net.connector?.[e];
  const hasPav = net.pav ? net.pav[e] : 0;
  let along = 0;
  for (let k = 0; k + 1 < n; k++) {
    const a = (s + k) * 3, b = a + 3;
    const dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2];
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const ux = dx / len, uz = dz / len;
    const lx = -uz, lz = ux; // perpendicular
    const m = Math.max(1, Math.ceil(len / 4));
    for (let q = 0; q < m; q++) {
      const t = (q + 0.5) / m;
      const cx = P[a] + dx * t, cy = P[a + 1] + dy * t, cz = P[a + 2] + dz * t;
      const key = `${Math.floor(cx / TILE)}_${Math.floor(cz / TILE)}`;
      if (!targetSet.has(key)) continue;
      let list = roadSamplesByTile.get(key);
      if (!list) roadSamplesByTile.set(key, list = []);
      list.push({
        e, segJ: s + k, x: cx, y: cy, z: cz, ux, uz, lx, lz, hw, isBridge, isDecked, hasPav,
        s: along + len * t,
        heading: Math.atan2(uz, ux),
      });
    }
    along += len;
  }
  // Bridge end transitions (only where another drivable road connects to the bridge end)
  if (isBridge) {
    for (const [endIdx, dirSign, nodeId] of [[0, 1, net.ea[e]], [n - 1, -1, net.eb[e]]]) {
      const hasApproach = (net.outD[nodeId] || []).some(h => (h >> 1) !== e) ||
        Array.from({ length: net.nEdges }, (_, e2) => e2).some(e2 => e2 !== e && drivable(e2) && (net.ea[e2] === nodeId || net.eb[e2] === nodeId));
      if (!hasApproach) continue;
      const a = (s + endIdx) * 3;
      const b = (s + endIdx + dirSign) * 3;
      const dx = P[b] - P[a], dz = P[b + 2] - P[a + 2], len = Math.hypot(dx, dz) || 1;
      const ux = dx / len, uz = dz / len; // points INTO bridge
      const x = P[a], y = P[a + 1], z = P[a + 2];
      const key = `${Math.floor(x / TILE)}_${Math.floor(z / TILE)}`;
      if (!targetSet.has(key)) continue;
      let list = bridgeEndSamplesByTile.get(key);
      if (!list) bridgeEndSamplesByTile.set(key, list = []);
      list.push({ e, x, y, z, ux, uz, hw, name: net.roadName(e) });
    }
  }
}

// LRU cache of built tiles (>3 full Z-columns of 54 tiles) so each tile is built once across the entire map
const CACHE_MAX = 180;
const tileCache = new Map();
const buildTile = async key => {
  if (!allKeySet.has(key)) return null;
  if (tileCache.has(key)) {
    const val = tileCache.get(key);
    tileCache.delete(key);
    tileCache.set(key, val);
    return val;
  }
  results.length = 0;
  await self.onmessage({ data: { type: 'tile', url: `world/tiles/${key}.bin`, key, lod: 0 } });
  const out = results[0];
  if (!out || out.error) return { error: out?.error || 'empty' };
  const [ix, iz] = key.split('_').map(Number);
  // Keep only the fields needed for ground/road/pavement/bridge/slot checks to keep RAM tiny
  const slim = {
    ix: out.ix, iz: out.iz, ox: out.ox, oz: out.oz,
    heights: out.heights, lc: out.lc,
    terrain: { position: out.terrain.position },
    ground: out.ground,
    decks: out.decks,
    slots: out.slots,
  };
  const driveSurface = buildSurfaceIndex(slim);
  const byType = buildTypedIndex(slim);
  const rec = { key, ix, iz, lod: 0, data: slim, driveSurface, byType };
  tileCache.set(key, rec);
  if (tileCache.size > CACHE_MAX) {
    const oldest = tileCache.keys().next().value;
    tileCache.delete(oldest);
  }
  return rec;
};

function buildTypedIndex(data) {
  const GP = data.ground?.position, types = data.ground?.extra, N = data.ground?.normal;
  const CELL = 16;
  const grid = new Map();
  if (!GP || !types) return { GP, types, N, grid };
  for (let i = 0; i + 8 < GP.length; i += 9) {
    const type = types[i / 3];
    if (type !== 0 && type !== 1 && type !== 2 && type !== 3 && type !== 4 && type !== 5 && type !== 6) continue;
    const x0 = Math.min(GP[i], GP[i + 3], GP[i + 6]), x1 = Math.max(GP[i], GP[i + 3], GP[i + 6]);
    const z0 = Math.min(GP[i + 2], GP[i + 5], GP[i + 8]), z1 = Math.max(GP[i + 2], GP[i + 5], GP[i + 8]);
    for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++) {
      for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++) {
        const k = cx * 65536 + cz;
        let l = grid.get(k);
        if (!l) grid.set(k, l = []);
        l.push(i);
      }
    }
  }
  return { GP, types, N, grid };
}

function triHeight(P, i, x, z) {
  const ax = P[i], az = P[i + 2], ux = P[i + 3] - ax, uz = P[i + 5] - az, vx = P[i + 6] - ax, vz = P[i + 8] - az;
  const det = ux * vz - uz * vx;
  if (Math.abs(det) < 1e-8) return null;
  const u = ((x - ax) * vz - (z - az) * vx) / det, v = (ux * (z - az) - uz * (x - ax)) / det;
  if (u < -2e-3 || v < -2e-3 || u + v > 1.002) return null;
  const cu = Math.max(0, Math.min(1, u)), cv = Math.max(0, Math.min(1 - cu, v));
  return P[i + 1] + cu * (P[i + 4] - P[i + 1]) + cv * (P[i + 7] - P[i + 1]);
}

function sampleTyped(tilesObj, x, z, allowedTypes) {
  const out = [];
  const t = tilesObj.tileAt(x, z);
  if (!t) return out;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const q = tilesObj.byNum.get((t.ix + dx) * 100003 + (t.iz + dz));
      if (!q) continue;
      const idx = q.byType;
      const lx = x - q.data.ox, lz = z - q.data.oz;
      const list = idx.grid.get(Math.floor(lx / 16) * 65536 + Math.floor(lz / 16));
      if (!list) continue;
      for (let m = 0; m < list.length; m++) {
        const i = list[m];
        const tp = idx.types[i / 3];
        if (!allowedTypes.has(tp)) continue;
        if (idx.N && idx.N[i + 1] < 0.5) continue; // skip vertical kerb faces
        const y = triHeight(idx.GP, i, lx, lz);
        if (y !== null) out.push({ y, type: tp });
      }
    }
  }
  return out;
}

const ALL_DRIVABLE_TYPES = new Set([0, 1, 3, 4, 5, 6]);
const ROAD_TYPES = new Set([0, 5]);
const PAVE_TYPES = new Set([1]);
const WALK_TYPES = new Set([1, 3, 4]);

function pickAtLevel(cands, ref, maxUp = 1.6, maxDown = 1.6) {
  let best = null;
  for (const c of cands) {
    const y = typeof c === 'number' ? c : c.y;
    if (y > ref + maxUp || y < ref - maxDown) continue;
    if (best === null || y > best) best = y;
  }
  return best;
}

// Lightweight Tiles harness calling REAL Tiles.prototype.vehicleGround, ground, terrain, landcover
const mockTiles = {
  byNum: new Map(),
  net,
  tileAt(x, z) {
    const ix = Math.floor(x / TILE), iz = Math.floor(z / TILE);
    return this.byNum.get(ix * 100003 + iz) || null;
  },
  terrain: Tiles.prototype.terrain,
  landcover: Tiles.prototype.landcover,
  ground: Tiles.prototype.ground,
  vehicleGround: Tiles.prototype.vehicleGround,
};

const mockG = {
  tiles: mockTiles,
  world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 },
  events: { emit() {} },
  traffic: { list: [] },
};
const dyn = new CarDynamics(mockG);
const TEST_MODEL = 'saloon';
const TEST_DEF = MODELS[TEST_MODEL];
const TEST_P = params(TEST_MODEL);
const WHEEL_A = TEST_DEF.wb / 2;
const WHEEL_W = TEST_DEF.W / 2 - 0.105;
const WHEEL_O = TEST_DEF.wx || 0;
const _e = new THREE.Euler();
const _q = new THREE.Quaternion();
const _m = new THREE.Matrix4();
const _s = new THREE.Vector3(1, 1, 1);
const _p = new THREE.Vector3();
const _wp = new THREE.Vector3();

// Metrics
const M = {
  tiles: 0,
  tileErrors: 0,
  // Roads
  roadSamples: 0,
  roadNoSurface: 0,
  roadTerrainPoke01: 0,
  roadTerrainPoke05: 0,
  roadTerrainPoke15: 0,
  roadTerrainPokeMax: 0,
  roadNetMismatch08: 0,
  roadNetMismatch20: 0,
  roadNetMismatch35: 0,
  roadNetMismatchMax: 0,
  roadFloat25: 0,
  roadFloat40: 0,
  roadFloatMax: 0,
  roadBump06: 0,
  roadBump12: 0,
  roadBumpMax: 0,
  roadTileSeamSamples: 0,
  roadTileSeam03: 0,
  roadTileSeam10: 0,
  roadTileSeamMax: 0,
  // Pavements & Kerbs
  paveTriSamples: 0,
  paveTerrainPoke01: 0,
  paveTerrainPoke05: 0,
  paveTerrainPokeMax: 0,
  paveFloatTerrain20: 0,
  paveSinkTerrain08: 0,
  kerbPairSamples: 0,
  kerbTooLow: 0,      // paveY - roadY < 0.02
  kerbTooHigh: 0,     // paveY - roadY > 0.28
  kerbStepErrMax: 0,
  kerbFaceGap03: 0,   // kerb bottom > terrainY + 0.02 or top != pave
  paveTileSeamSamples: 0,
  paveTileSeam03: 0,
  paveTileSeam10: 0,
  paveTileSeamMax: 0,
  // Bridges & Approaches
  bridgeSamples: 0,
  bridgeNoDeck: 0,
  bridgeDeckBuried: 0,
  bridgeEndChecked: 0,
  bridgeEndGap: 0,
  bridgeEndStep04: 0,
  bridgeEndStep12: 0,
  bridgeEndStepMax: 0,
  // Player Vehicle Wheel Contact (actual CarDynamics.finish + Three.js wheel matrix)
  carPoses: 0,
  wheelsChecked: 0,
  tyreSink04: 0,
  tyreSink10: 0,
  tyreSinkMax: 0,
  tyreFloat05: 0,
  tyreFloat12: 0,
  tyreFloatMax: 0,
  wheelFallbackTrap: 0,
  // NPC Traffic & Parked Cars & Pedestrians
  npcChecked: 0,
  npcTyreErr06: 0,
  npcTyreErrMax: 0,
  parkedChecked: 0,
  parkedTyreErr06: 0,
  parkedTyreErrMax: 0,
  pedChecked: 0,
  pedFeetErr06: 0,
  pedFeetErrMax: 0,
};

const examples = {
  roadTerrainPoke: [],
  roadNoSurface: [],
  roadNetMismatch: [],
  roadFloat: [],
  roadBump: [],
  roadTileSeam: [],
  paveTerrainPoke: [],
  paveFloatTerrain: [],
  kerbTooLow: [],
  kerbTooHigh: [],
  paveTileSeam: [],
  bridgeEndGap: [],
  bridgeEndStep: [],
  bridgeDeckBuried: [],
  tyreSink: [],
  tyreFloat: [],
  wheelFallbackTrap: [],
  parkedTyreErr: [],
  pedFeetErr: [],
};
const pushEx = (cat, item) => {
  const arr = examples[cat];
  if (arr.length < 30) arr.push(item);
  else {
    // Keep worst examples
    let minIdx = 0;
    for (let i = 1; i < arr.length; i++) if ((arr[i].err || 0) < (arr[minIdx].err || 0)) minIdx = i;
    if ((item.err || 0) > (arr[minIdx].err || 0)) arr[minIdx] = item;
  }
};

// Sort targetKeys spatially in Morton/row order for high cache hit rate
const sortedKeys = [...targetKeys].sort((a, b) => {
  const [ax, az] = a.split('_').map(Number);
  const [bx, bz] = b.split('_').map(Number);
  return ax - bx || az - bz;
});

const tStart = Date.now();
for (let ti = 0; ti < sortedKeys.length; ti++) {
  const key = sortedKeys[ti];
  const [ix, iz] = key.split('_').map(Number);
  // Load tile + 8 neighbours into mockTiles
  mockTiles.byNum.clear();
  const center = await buildTile(key);
  if (!center || center.error) { M.tileErrors++; continue; }
  mockTiles.byNum.set(ix * 100003 + iz, center);
  // Load neighbours only if tile has roads/pavements/bridges/slots
  const hasRoads = (roadSamplesByTile.get(key)?.length || 0) > 0;
  const hasBEnds = (bridgeEndSamplesByTile.get(key)?.length || 0) > 0;
  if (hasRoads || hasBEnds) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        if (dx === 0 && dz === 0) continue;
        const nk = `${ix + dx}_${iz + dz}`;
        if (!allKeySet.has(nk)) continue;
        const nb = await buildTile(nk);
        if (nb && !nb.error) mockTiles.byNum.set((ix + dx) * 100003 + (iz + dz), nb);
      }
    }
  }
  // Register sagDeck for loaded tiles
  const sagDeck = new Map();
  for (const t of mockTiles.byNum.values()) {
    if (t.data.decks) for (const j of t.data.decks) sagDeck.set(j, (sagDeck.get(j) || 0) + 1);
  }
  net.sagDeck = sagDeck;
  M.tiles++;

  const out = center.data;
  const ox = out.ox, oz = out.oz;

  // ---------------- A. ROADS, KERBS & WHEEL CONTACT ----------------
  const rSamples = roadSamplesByTile.get(key) || [];
  const edgeLine = new Map();
  for (let si = 0; si < rSamples.length; si++) {
    const rs = rSamples[si];
    M.roadSamples++;
    const lx = rs.x - ox, lz = rs.z - oz;
    const tMeshY = terrainMeshHeight(out.terrain, lx, lz);
    const hRawY = mockTiles.terrain(rs.x, rs.z);
    const roadCands = sampleTyped(mockTiles, rs.x, rs.z, ROAD_TYPES);
    const roadY = pickAtLevel(roadCands, rs.y + 0.045, 1.5, 1.5);

    if (rs.isBridge) {
      M.bridgeSamples++;
      if (roadY === null) {
        M.bridgeNoDeck++;
        pushEx('roadNoSurface', { key, e: rs.e, name: net.roadName(rs.e), x: +rs.x.toFixed(1), z: +rs.z.toFixed(1), bridge: true, err: 1 });
      } else if (tMeshY !== null && tMeshY > roadY - 0.02) {
        const over = tMeshY - roadY;
        M.bridgeDeckBuried++;
        pushEx('bridgeDeckBuried', { key, e: rs.e, name: net.roadName(rs.e), x: +rs.x.toFixed(1), z: +rs.z.toFixed(1), deck: +roadY.toFixed(2), terrain: +tMeshY.toFixed(2), err: +over.toFixed(3) });
      }
    } else {
      if (roadY === null) {
        M.roadNoSurface++;
        pushEx('roadNoSurface', { key, e: rs.e, name: net.roadName(rs.e), x: +rs.x.toFixed(1), z: +rs.z.toFixed(1), bridge: false, err: 1 });
      } else {
        // Track centreline for bumps
        let L = edgeLine.get(rs.e);
        if (!L) edgeLine.set(rs.e, L = []);
        L.push([rs.s, roadY, rs.x, rs.z]);

        // Terrain poking through road
        if (tMeshY !== null) {
          const over = tMeshY - roadY;
          if (over > 0.01) {
            M.roadTerrainPoke01++;
            if (over > 0.05) M.roadTerrainPoke05++;
            if (over > 0.15) M.roadTerrainPoke15++;
            if (over > M.roadTerrainPokeMax) M.roadTerrainPokeMax = +over.toFixed(3);
            if (over > 0.05) pushEx('roadTerrainPoke', { key, e: rs.e, name: net.roadName(rs.e), x: +rs.x.toFixed(1), z: +rs.z.toFixed(1), road: +roadY.toFixed(2), terrain: +tMeshY.toFixed(2), err: +over.toFixed(3) });
          }
        }
        // Road vs network height
        const netErr = Math.abs(roadY - (rs.y + 0.045));
        if (netErr > 0.08) {
          M.roadNetMismatch08++;
          if (netErr > 0.20) M.roadNetMismatch20++;
          if (netErr > 0.35) M.roadNetMismatch35++;
          if (netErr > M.roadNetMismatchMax) M.roadNetMismatchMax = +netErr.toFixed(3);
          if (netErr > 0.20) pushEx('roadNetMismatch', { key, e: rs.e, name: net.roadName(rs.e), x: +rs.x.toFixed(1), z: +rs.z.toFixed(1), road: +roadY.toFixed(2), net: +(rs.y + 0.045).toFixed(2), err: +netErr.toFixed(3) });
        }
        // Non-decked road floating above terrain H
        if (!rs.isDecked && hRawY !== null && !sagDeck.has(rs.segJ)) {
          const fl = roadY - hRawY;
          if (fl > 0.25) {
            M.roadFloat25++;
            if (fl > 0.40) M.roadFloat40++;
            if (fl > M.roadFloatMax) M.roadFloatMax = +fl.toFixed(3);
            if (fl > 0.35) pushEx('roadFloat', { key, e: rs.e, name: net.roadName(rs.e), x: +rs.x.toFixed(1), z: +rs.z.toFixed(1), road: +roadY.toFixed(2), H: +hRawY.toFixed(2), err: +fl.toFixed(3) });
          }
        }
      }
    }

    // Pavement-to-adjacent-road kerb alignment
    if (!rs.isBridge && rs.hasPav && roadY !== null) {
      for (const [side, bit] of [[1, 1], [-1, 2]]) {
        if (!(rs.hasPav & bit)) continue;
        const px = rs.x + rs.lx * side * (rs.hw + 0.45);
        const pz = rs.z + rs.lz * side * (rs.hw + 0.45);
        const pCands = sampleTyped(mockTiles, px, pz, PAVE_TYPES);
        const paveY = pickAtLevel(pCands, roadY, 1.4, 1.4);
        if (paveY !== null) {
          M.kerbPairSamples++;
          const stepH = paveY - roadY;
          if (stepH < 0.02) {
            M.kerbTooLow++;
            const err = +(0.12 - stepH).toFixed(3);
            if (err > M.kerbStepErrMax) M.kerbStepErrMax = err;
            pushEx('kerbTooLow', { key, e: rs.e, name: net.roadName(rs.e), x: +px.toFixed(1), z: +pz.toFixed(1), road: +roadY.toFixed(2), pave: +paveY.toFixed(2), step: +stepH.toFixed(3), err });
          } else if (stepH > 0.28) {
            M.kerbTooHigh++;
            const err = +(stepH - 0.12).toFixed(3);
            if (err > M.kerbStepErrMax) M.kerbStepErrMax = err;
            pushEx('kerbTooHigh', { key, e: rs.e, name: net.roadName(rs.e), x: +px.toFixed(1), z: +pz.toFixed(1), road: +roadY.toFixed(2), pave: +paveY.toFixed(2), step: +stepH.toFixed(3), err });
          }
          // Pedestrian ground() error on this pavement
          const pedG = mockTiles.ground(px, pz, paveY + 0.3);
          if (pedG !== null) {
            M.pedChecked++;
            const perr = Math.abs(pedG - paveY);
            if (perr > 0.06) {
              M.pedFeetErr06++;
              if (perr > M.pedFeetErrMax) M.pedFeetErrMax = +perr.toFixed(3);
              pushEx('pedFeetErr', { key, x: +px.toFixed(1), z: +pz.toFixed(1), ground: +pedG.toFixed(2), pave: +paveY.toFixed(2), err: +perr.toFixed(3) });
            }
          }
        }
      }
    }

    // Vehicle wheel-contact check (every 2nd road sample so whole-map runs fast & thorough)
    if ((si & 1) === 0 && roadY !== null) {
      // Place test car in left lane (or centreline on narrow roads)
      const laneOff = rs.hw >= 2.6 ? rs.hw * 0.45 : 0;
      const vx = rs.x + rs.lx * laneOff, vz = rs.z + rs.lz * laneOff;
      const v = {
        id: 'audit', model: TEST_MODEL, def: TEST_DEF,
        x: vx, y: roadY, z: vz, heading: rs.heading,
        pitch: 0, roll: 0, sp: 10, v: 10,
      };
      const ph = { vx: rs.ux * 10, vz: rs.uz * 10, w: 0, steer: 0, hb: false, rpm: 2000, gear: 2, scrape: 0, fallV: 0, sinkV: 0, groundGrade: 0 };
      // Settle pose over 4 substeps to steady state on this road spot
      for (let it = 0; it < 4; it++) dyn.finish(v, ph, TEST_P, 0.25);

      // Compute exact rendered wheel bottoms via vehicles.js Euler(roll, -heading, pitch, 'YXZ')
      _e.set(v.roll || 0, -v.heading, v.pitch || 0, 'YXZ');
      _q.setFromEuler(_e);
      _m.compose(_p.set(v.x, v.y, v.z), _q, _s);
      M.carPoses++;

      for (const [wName, wx, wz] of [
        ['FL', WHEEL_A + WHEEL_O, -WHEEL_W],
        ['FR', WHEEL_A + WHEEL_O, WHEEL_W],
        ['RL', -WHEEL_A + WHEEL_O, -WHEEL_W],
        ['RR', -WHEEL_A + WHEEL_O, WHEEL_W],
      ]) {
        _wp.set(wx, 0, wz).applyMatrix4(_m); // exact bottom of tyre in world coords!
        const tW = mockTiles.tileAt(_wp.x, _wp.z);
        if (!tW) continue;
        const surfCands = sampleTyped(mockTiles, _wp.x, _wp.z, ALL_DRIVABLE_TYPES);
        const surfY = pickAtLevel(surfCands, v.y, 1.5, 1.5);
        const terrY = terrainMeshHeight(tW.data.terrain, _wp.x - tW.data.ox, _wp.z - tW.data.oz);
        const visibleY = surfY !== null
          ? (terrY !== null && Math.abs(terrY - surfY) <= 0.65 ? Math.max(surfY, terrY) : surfY)
          : terrY;
        if (visibleY === null) continue;
        M.wheelsChecked++;

        // Detect fallback trap into -0.25 m sunk terrain under hard landcover
        const lcW = mockTiles.landcover(_wp.x, _wp.z);
        if (surfY === null && (lcW === 1 || lcW === 2 || lcW === 8 || lcW === 10 || lcW === 12)) {
          const rawH = mockTiles.terrain(_wp.x, _wp.z);
          if (rawH !== null && terrY !== null && rawH - terrY > 0.14) {
            M.wheelFallbackTrap++;
            pushEx('wheelFallbackTrap', { key, e: rs.e, name: net.roadName(rs.e), wName, x: +_wp.x.toFixed(1), z: +_wp.z.toFixed(1), terrY: +terrY.toFixed(2), rawH: +rawH.toFixed(2), err: +(rawH - terrY).toFixed(3) });
          }
        }

        const diff = _wp.y - visibleY; // < 0 means tyre SINKING into ground; > 0 means tyre FLOATING
        if (diff < -0.04) {
          const sink = -diff;
          M.tyreSink04++;
          if (sink > 0.10) M.tyreSink10++;
          if (sink > M.tyreSinkMax) M.tyreSinkMax = +sink.toFixed(3);
          if (sink > 0.08) pushEx('tyreSink', { key, e: rs.e, name: net.roadName(rs.e), wName, x: +_wp.x.toFixed(1), z: +_wp.z.toFixed(1), tyreY: +_wp.y.toFixed(2), visY: +visibleY.toFixed(2), roll: +(v.roll * 57.3).toFixed(1), pitch: +(v.pitch * 57.3).toFixed(1), err: +sink.toFixed(3) });
        } else if (diff > 0.05) {
          M.tyreFloat05++;
          if (diff > 0.12) M.tyreFloat12++;
          if (diff > M.tyreFloatMax) M.tyreFloatMax = +diff.toFixed(3);
          if (diff > 0.09) pushEx('tyreFloat', { key, e: rs.e, name: net.roadName(rs.e), wName, x: +_wp.x.toFixed(1), z: +_wp.z.toFixed(1), tyreY: +_wp.y.toFixed(2), visY: +visibleY.toFixed(2), roll: +(v.roll * 57.3).toFixed(1), pitch: +(v.pitch * 57.3).toFixed(1), err: +diff.toFixed(3) });
        }
      }

      // NPC traffic tyre check (traffic.js uses ty = net.pts + 0.05, roll = 0, pitch = grade*0.8)
      const npcY = rs.y + 0.05;
      M.npcChecked++;
      const npcErr = Math.abs(npcY - roadY);
      if (npcErr > 0.06) {
        M.npcTyreErr06++;
        if (npcErr > M.npcTyreErrMax) M.npcTyreErrMax = +npcErr.toFixed(3);
      }
    }
  }

  // Road longitudinal bumps along centreline
  for (const [e, L] of edgeLine) {
    L.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i + 1 < L.length; i++) {
      const [s0, y0] = L[i - 1], [s1, y1, x1, z1] = L[i], [s2, y2] = L[i + 1];
      if (s2 - s0 > 10 || s2 - s0 < 1) continue;
      const off = Math.abs(y1 - (y0 + (y2 - y0) * (s1 - s0) / (s2 - s0)));
      if (off > 0.06) {
        M.roadBump06++;
        if (off > 0.12) M.roadBump12++;
        if (off > M.roadBumpMax) M.roadBumpMax = +off.toFixed(3);
        if (off > 0.12) pushEx('roadBump', { key, e, name: net.roadName(e), x: +x1.toFixed(1), z: +z1.toFixed(1), err: +off.toFixed(3) });
      }
    }
  }

  // ---------------- B. BRIDGE END TRANSITIONS ----------------
  for (const be of bridgeEndSamplesByTile.get(key) || []) {
    M.bridgeEndChecked++;
    // Sample 0.6 m into bridge deck and 0.6 m out onto approach road
    const bx = be.x + be.ux * 0.6, bz = be.z + be.uz * 0.6;
    const ax = be.x - be.ux * 0.6, az = be.z - be.uz * 0.6;
    const bY = pickAtLevel(sampleTyped(mockTiles, bx, bz, ROAD_TYPES), be.y + 0.045, 1.5, 1.5);
    const aY = pickAtLevel(sampleTyped(mockTiles, ax, az, ROAD_TYPES), be.y + 0.045, 1.5, 1.5);
    const mY = pickAtLevel(sampleTyped(mockTiles, be.x, be.z, ROAD_TYPES), be.y + 0.045, 1.5, 1.5);
    if (bY === null || aY === null || mY === null) {
      M.bridgeEndGap++;
      pushEx('bridgeEndGap', { key, e: be.e, name: be.name, x: +be.x.toFixed(1), z: +be.z.toFixed(1), bY, mY, aY, err: 1 });
    } else {
      // Expected slope across 1.2 m is small; measure step at seam
      const b0 = pickAtLevel(sampleTyped(mockTiles, be.x + be.ux * 0.15, be.z + be.uz * 0.15, ROAD_TYPES), be.y + 0.045, 1.5, 1.5);
      const a0 = pickAtLevel(sampleTyped(mockTiles, be.x - be.ux * 0.15, be.z - be.uz * 0.15, ROAD_TYPES), be.y + 0.045, 1.5, 1.5);
      if (b0 !== null && a0 !== null) {
        const step = Math.abs(b0 - a0);
        if (step > 0.04) {
          M.bridgeEndStep04++;
          if (step > 0.12) M.bridgeEndStep12++;
          if (step > M.bridgeEndStepMax) M.bridgeEndStepMax = +step.toFixed(3);
          if (step > 0.08) pushEx('bridgeEndStep', { key, e: be.e, name: be.name, x: +be.x.toFixed(1), z: +be.z.toFixed(1), deck: +b0.toFixed(2), app: +a0.toFixed(2), err: +step.toFixed(3) });
        }
      }
    }
  }

  // ---------------- C. SIDE PAVEMENTS, PATHS, PLAZAS & KERBS ----------------
  const GP = out.ground?.position, GX = out.ground?.extra, GN = out.ground?.normal;
  if (GP && GX) {
    const nTri = Math.floor(GP.length / 9);
    const stepTri = nTri > 1200 ? 2 : 1; // check every triangle (or every 2nd on massive dense urban tiles)
    for (let tIdx = 0; tIdx < nTri; tIdx += stepTri) {
      const v0 = tIdx * 3;
      const sf = GX[v0];
      if (sf !== 1 && sf !== 3 && sf !== 4) continue;
      if (GN && GN[v0 * 3 + 1] < 0.85) continue;
      const ax = GP[v0 * 3], ay = GP[v0 * 3 + 1], az = GP[v0 * 3 + 2];
      const bx = GP[v0 * 3 + 3], by = GP[v0 * 3 + 4], bz = GP[v0 * 3 + 5];
      const cx = GP[v0 * 3 + 6], cy = GP[v0 * 3 + 7], cz = GP[v0 * 3 + 8];
      const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, mz = (az + bz + cz) / 3;
      if (mx < 0.5 || mx > TILE - 0.5 || mz < 0.5 || mz > TILE - 0.5) continue;
      M.paveTriSamples++;
      const tMeshY = terrainMeshHeight(out.terrain, mx, mz);
      const hRaw = mockTiles.terrain(mx + ox, mz + oz);
      if (tMeshY !== null) {
        const poke = tMeshY - my;
        if (poke > 0.01) {
          M.paveTerrainPoke01++;
          if (poke > 0.05) M.paveTerrainPoke05++;
          if (poke > M.paveTerrainPokeMax) M.paveTerrainPokeMax = +poke.toFixed(3);
          if (poke > 0.05) pushEx('paveTerrainPoke', { key, sf, x: +(mx + ox).toFixed(1), z: +(mz + oz).toFixed(1), surf: +my.toFixed(2), terrain: +tMeshY.toFixed(2), err: +poke.toFixed(3) });
        }
      }
      if (hRaw !== null) {
        const lift = sf === 1 ? 0.17 : sf === 4 ? 0.09 : 0.07;
        const diff = my - (hRaw + lift);
        if (diff > 0.20) {
          M.paveFloatTerrain20++;
          pushEx('paveFloatTerrain', { key, sf, x: +(mx + ox).toFixed(1), z: +(mz + oz).toFixed(1), surf: +my.toFixed(2), target: +(hRaw + lift).toFixed(2), err: +diff.toFixed(3) });
        } else if (diff < -0.08) {
          M.paveSinkTerrain08++;
        }
      }
    }
  }

  // ---------------- D. TILE-BOUNDARY SEAM CHECK (EAST & SOUTH EDGES) ----------------
  for (const [dx, dz, axis] of [[1, 0, 'x'], [0, 1, 'z']]) {
    const nb = mockTiles.byNum.get((ix + dx) * 100003 + (iz + dz));
    if (!nb) continue;
    for (let u = 2; u < TILE - 2; u += 4) {
      const wxA = axis === 'x' ? ox + TILE - 0.12 : ox + u;
      const wzA = axis === 'x' ? oz + u : oz + TILE - 0.12;
      const wxB = axis === 'x' ? ox + TILE + 0.12 : ox + u;
      const wzB = axis === 'x' ? oz + u : oz + TILE + 0.12;
      const rA = sampleTyped(mockTiles, wxA, wzA, ROAD_TYPES);
      const rB = sampleTyped(mockTiles, wxB, wzB, ROAD_TYPES);
      if (rA.length && rB.length) {
        const yA = rA[0].y, yB = pickAtLevel(rB, yA, 1.5, 1.5);
        if (yB !== null) {
          M.roadTileSeamSamples++;
          const step = Math.abs(yA - yB);
          if (step > 0.03) {
            M.roadTileSeam03++;
            if (step > 0.10) M.roadTileSeam10++;
            if (step > M.roadTileSeamMax) M.roadTileSeamMax = +step.toFixed(3);
            if (step > 0.08) pushEx('roadTileSeam', { key, nb: nb.key, x: +wxA.toFixed(1), z: +wzA.toFixed(1), yA: +yA.toFixed(2), yB: +yB.toFixed(2), err: +step.toFixed(3) });
          }
        }
      }
      const pA = sampleTyped(mockTiles, wxA, wzA, PAVE_TYPES);
      const pB = sampleTyped(mockTiles, wxB, wzB, PAVE_TYPES);
      if (pA.length && pB.length) {
        const yA = pA[0].y, yB = pickAtLevel(pB, yA, 1.5, 1.5);
        if (yB !== null) {
          M.paveTileSeamSamples++;
          const step = Math.abs(yA - yB);
          if (step > 0.03) {
            M.paveTileSeam03++;
            if (step > 0.10) M.paveTileSeam10++;
            if (step > M.paveTileSeamMax) M.paveTileSeamMax = +step.toFixed(3);
            if (step > 0.08) pushEx('paveTileSeam', { key, nb: nb.key, x: +wxA.toFixed(1), z: +wzA.toFixed(1), yA: +yA.toFixed(2), yB: +yB.toFixed(2), err: +step.toFixed(3) });
          }
        }
      }
    }
  }

  // ---------------- E. PARKED CARS ON SLOPES ----------------
  if (out.slots && out.slots.length) {
    const S = out.slots;
    for (let k = 0; k < S.length; k += 16) { // sample 1 in 4 slots for speed
      const x = S[k] + ox, z = S[k + 2] + oz, hd = S[k + 3];
      const pv = { x, y: S[k + 1], z, heading: hd, def: TEST_DEF, pitch: 0, roll: 0 };
      if (!seatVehiclePose(mockTiles, pv, TEST_DEF)) {
        const yG = mockTiles.ground(x, z);
        if (yG === null) continue;
        pv.y = yG;
      }
      _e.set(pv.roll || 0, -pv.heading, pv.pitch || 0, 'YXZ');
      _q.setFromEuler(_e);
      _m.compose(_p.set(pv.x, pv.y, pv.z), _q, _s);
      let worst = 0;
      for (const [wx, wz] of [
        [WHEEL_A + WHEEL_O, -WHEEL_W], [WHEEL_A + WHEEL_O, WHEEL_W],
        [-WHEEL_A + WHEEL_O, -WHEEL_W], [-WHEEL_A + WHEEL_O, WHEEL_W],
      ]) {
        _wp.set(wx, 0, wz).applyMatrix4(_m);
        const sc = sampleTyped(mockTiles, _wp.x, _wp.z, ALL_DRIVABLE_TYPES);
        const sy = pickAtLevel(sc, pv.y, 1.2, 1.2);
        const tW = mockTiles.tileAt(_wp.x, _wp.z);
        const ty = sy ?? (tW ? terrainMeshHeight(tW.data.terrain, _wp.x - tW.data.ox, _wp.z - tW.data.oz) : null);
        if (ty !== null) worst = Math.max(worst, Math.abs(_wp.y - ty));
      }
      M.parkedChecked++;
      if (worst > 0.06) {
        M.parkedTyreErr06++;
        if (worst > M.parkedTyreErrMax) M.parkedTyreErrMax = +worst.toFixed(3);
        if (worst > 0.12) pushEx('parkedTyreErr', { key, x: +x.toFixed(1), z: +z.toFixed(1), yG: +pv.y.toFixed(2), err: +worst.toFixed(3) });
      }
    }
  }

  if ((ti + 1) % 250 === 0 || ti + 1 === sortedKeys.length) {
    const dtS = ((Date.now() - tStart) / 1000).toFixed(1);
    console.log(`[${ti + 1}/${sortedKeys.length} @ ${dtS}s] roadPoke05=${M.roadTerrainPoke05} roadNoSurf=${M.roadNoSurface} kerbLow=${M.kerbTooLow} kerbHigh=${M.kerbTooHigh} brEndGap=${M.bridgeEndGap} brStep04=${M.bridgeEndStep04} tyreSink04=${M.tyreSink04} tyreFloat05=${M.tyreFloat05} trap=${M.wheelFallbackTrap} parkErr=${M.parkedTyreErr06} pedErr=${M.pedFeetErr06}`);
  }
}

const report = { totals: M, examples };
console.log('\n=== FULL ROAD / PAVEMENT / BRIDGE / WHEEL AUDIT TOTALS ===');
console.log(JSON.stringify(M, null, 2));
const outPath = arg('out');
if (outPath) {
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log('Saved report to', outPath);
}
