// Organic 360° island shoreline, sparkling coastal ocean, sandy beaches, rugged stony cliffs,
// and seamless procedural coastal ring tiles wrapping around the mapped Berkshire landmass.
import * as THREE from 'three/webgpu';
import {
  Fn, float, vec2, vec3, vec4, positionLocal, positionWorld, modelPosition, cameraPosition, texture,
  mix, smoothstep, clamp, max, pow, exp, sin, cos, dot, normalize, length, reflect, uniform, step, fract, floor,
} from 'three/tsl';
import { swashSize, swashFront, swashPhase, swashRun } from './seaSwash.js';
import { SeaSpray } from './seaSpray.js';
import { WAKE, WAKE_N, WAKE_SIZE } from './wakeMap.js';
import { U, noiseTex, cloudShadow, skyColor } from './env.js';
import { coastSection } from './coastProfile.js';
import { CoastDepthGrid, DEPTH_N, DEPTH_SIZE } from './coastDepth.js';

export const SEA_Y = 12.0;
const TILE = 256, NT = 65, STEP = 4;
// how rocky a stretch of coast must be to be cliffs (rock face, shingle, boulders) rather than a sandy beach
const CLIFF = 0.62;
// furthest a headland runs out beyond the plain coastal ring (m)
const HEAD_MAX = 3400;

// Handcrafted coastal resort & beach destinations placed right off real coastal road tiles.
// Each gets a level, drivable promenade pad, bespoke architecture (coastalResorts.js), and a
// full walk-in multi-floor hotel or seaside fine-dining restaurant interior (interiorPlan.js).
export const COASTAL_SITES = [
  {
    id: 901, kind: 'hotel', name: 'The Grand Azure Hotel', district: 'Sonning Bay Riviera',
    street: 'Azure Promenade', biome: 'sandy',
    cx: -4310, cz: -5936, roadX: -4337, roadZ: -5820,
    W: 24, D: 14, lv: 3, floorH: 3.4, wall: 10.6,
    ax: [1, 0], ay: [0, -1], doorX: 12, padR: 48,
    accent: 0x1c7ea8, stucco: 0xf7f4ec, roof: 0x3b6e8c, seed: 9011,
  },
  {
    id: 902, kind: 'restaurant', food: 'seaside', name: 'La Mer Seafood & Grill', district: 'Sonning Bay Riviera',
    street: 'Azure Promenade', biome: 'sandy',
    cx: -4262, cz: -5942, roadX: -4280, roadZ: -5820,
    W: 16, D: 11, lv: 1, floorH: 3.5, wall: 4.0,
    ax: [1, 0], ay: [0, -1], doorX: 8, padR: 38,
    accent: 0xd96b43, stucco: 0xfbf7ef, roof: 0xb85236, seed: 9022,
  },
  {
    id: 903, kind: 'hotel', name: 'Sovereign Sands Resort', district: 'Holyport Marina',
    street: 'Palm Point Esplanade', biome: 'sandy',
    cx: 10470, cz: -8494, roadX: 10490, roadZ: -8350,
    W: 26, D: 14, lv: 3, floorH: 3.4, wall: 10.6,
    ax: [1, 0], ay: [0, -1], doorX: 13, padR: 52,
    accent: 0x1b8a7a, stucco: 0xf8f3e6, roof: 0x2c6e6a, seed: 9033,
  },
  {
    id: 904, kind: 'restaurant', food: 'seaside', name: 'The Pierhouse Brasserie', district: 'Holyport Marina',
    street: 'Palm Point Esplanade', biome: 'sandy',
    cx: 10518, cz: -8500, roadX: 10490, roadZ: -8350,
    W: 16, D: 11, lv: 1, floorH: 3.5, wall: 4.0,
    ax: [1, 0], ay: [0, -1], doorX: 8, padR: 40,
    accent: 0x256b9e, stucco: 0xf4f6f8, roof: 0x385772, seed: 9044,
  },
  {
    id: 905, kind: 'hotel', name: 'The Cliffs Pavilion Hotel', district: 'Caversham Crags',
    street: 'Headland Drive', biome: 'rocky',
    cx: -6640, cz: -5934, roadX: -6652, roadZ: -5850,
    W: 22, D: 14, lv: 3, floorH: 3.3, wall: 10.4,
    ax: [1, 0], ay: [0, -1], doorX: 11, padR: 46,
    accent: 0x5c7388, stucco: 0xede7db, roof: 0x3b444f, seed: 9055,
  },
  {
    id: 906, kind: 'hotel', name: 'Sunset Cove Hotel', district: 'Theale Sunset Cove',
    street: 'West Bay Terrace', biome: 'sandy',
    cx: -15408, cz: -1200, roadX: -15240, roadZ: -1197,
    W: 22, D: 14, lv: 3, floorH: 3.4, wall: 10.6,
    ax: [0, 1], ay: [-1, 0], doorX: 11, padR: 48,
    accent: 0xd4832f, stucco: 0xfaf2e4, roof: 0xa64e2e, seed: 9066,
  },
  {
    id: 907, kind: 'restaurant', food: 'seaside', name: 'Driftwood Cliff Restaurant', district: 'Bracknell Point',
    street: 'Beacon Cliff Road', biome: 'rocky',
    cx: 6456, cz: 5422, roadX: 6448, roadZ: 5300,
    W: 18, D: 12, lv: 1, floorH: 3.6, wall: 4.1,
    ax: [-1, 0], ay: [0, 1], doorX: 9, padR: 44,
    accent: 0x2d6a64, stucco: 0xf3eee4, roof: 0x454f57, seed: 9077,
  },
  {
    id: 908, kind: 'restaurant', food: 'seaside', name: 'Coral Bay Terrace', district: 'Shinfield Coral Bay',
    street: 'Coral Sands Parade', biome: 'sandy',
    cx: -4804, cz: 5422, roadX: -4810, roadZ: 5300,
    W: 16, D: 11, lv: 1, floorH: 3.5, wall: 4.0,
    ax: [-1, 0], ay: [0, 1], doorX: 8, padR: 42,
    accent: 0xe06b58, stucco: 0xfcf6ec, roof: 0xc25b3e, seed: 9088,
  },
];

// (v1.5.2) Working harbours: a level concrete quay at a set height right on the waterline, with a dredged berth in
// front for a ship to lie alongside. Unlike the resorts they don't bend the coastline (no bay is cut for them):
// the site is chosen where the plain ring's beach already runs close to the road network. Built by port.js.
export const COASTAL_YARDS = [
  {
    id: 951, kind: 'docks', name: 'North Bay Container Port', district: 'North Bay',
    street: 'Quayside Road', biome: 'sandy',
    cx: 3120, cz: -6214, W: 112, D: 72,
    ax: [1, 0], ay: [0, -1], padR: 90, padY: SEA_Y + 3.4, berth: 40, seed: 9511, layout: 0,
  },
  // (v1.7.15) four more round the island, each on a beach with the sea in front and no cliff behind
  // (tools/world/place_yards.mjs), each with its own take on the yard's layout (port.js LAYOUTS)
  {
    id: 952, kind: 'docks', name: 'Eastmere Container Terminal', district: 'Eastmere',
    street: 'Terminal Road', biome: 'sandy',
    cx: 11681, cz: 5928, W: 112, D: 72,
    ax: [-0.3593, 0.9332], ay: [0.9332, 0.3593], padR: 90, padY: SEA_Y + 3.4, berth: 40, seed: 9522, layout: 1,
  },
  {
    id: 953, kind: 'docks', name: 'South Bay Freight Docks', district: 'South Bay',
    street: 'Dock Lane', biome: 'sandy',
    cx: 268, cz: 5983, W: 112, D: 72,
    ax: [-0.7071, 0.7071], ay: [0.7071, 0.7071], padR: 90, padY: SEA_Y + 3.4, berth: 40, seed: 9533, layout: 2,
  },
  {
    id: 954, kind: 'docks', name: 'Westhaven Container Port', district: 'Westhaven',
    street: 'Harbour Way', biome: 'sandy',
    cx: -11788, cz: 2573, W: 112, D: 72,
    ax: [-1, 0], ay: [0, 1], padR: 90, padY: SEA_Y + 3.4, berth: 40, seed: 9544, layout: 3,
  },
  {
    id: 955, kind: 'docks', name: 'Kestrel Point Docks', district: 'Kestrel Point',
    street: 'Wharf Road', biome: 'sandy',
    cx: -11040, cz: -4897, W: 112, D: 72,
    ax: [0.4577, -0.8891], ay: [-0.8891, -0.4577], padR: 90, padY: SEA_Y + 3.4, berth: 40, seed: 9555, layout: 4,
  },
];
// every site that levels the ground: the resorts' pads, the harbours' quays, and the 6 buyable coastal villas
import { COASTAL_HOME_PADS } from './buyableHomeSites.js';
export const PAD_SITES = [...COASTAL_SITES, ...COASTAL_YARDS, ...COASTAL_HOME_PADS];

// Named sandy beaches & coastal coves around the 360° island for the Road Atlas, Minimap & Sat-Nav.
export const COASTAL_BEACHES = [
  { id: 'beach-sonning', kind: 'beach', name: 'Sonning Golden Sands', district: 'Sonning Bay Riviera', biome: 'sandy', x: -4285, z: -6075 },
  { id: 'beach-palmpoint', kind: 'beach', name: 'Palm Point Beach', district: 'Holyport Marina', biome: 'sandy', x: 10495, z: -8680 },
  { id: 'beach-sunset', kind: 'beach', name: 'Sunset Cove Beach', district: 'Theale Sunset Cove', biome: 'sandy', x: -15705, z: -1075 },
  { id: 'beach-coral', kind: 'beach', name: 'Coral Bay Sands', district: 'Shinfield Coral Bay', biome: 'sandy', x: -5024, z: 5600 },
  { id: 'beach-twyford', kind: 'beach', name: 'Twyford North Beach', district: 'Twyford Bay', biome: 'sandy', x: -120, z: -6080 },
  { id: 'beach-shurlock', kind: 'beach', name: 'Shurlock Bay Sands', district: 'North Bay', biome: 'sandy', x: 2100, z: -6080 },
  { id: 'beach-arborfield', kind: 'beach', name: 'Arborfield South Sands', district: 'Arborfield Bay', biome: 'sandy', x: -2680, z: 5640 },
  { id: 'beach-caversham', kind: 'beach', name: 'Caversham Shingle Cove', district: 'Caversham Crags', biome: 'rocky', x: -6860, z: -6160 },   // (v1.3.9: 30 m nearer the sea, on the shingle under the new cliffs)
];


// Deterministic 2D value noise for organic bays, coves, headlands and rocky strata
function h2(ix, iz) {
  let n = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function vnoise2(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const ux = x - ix, uz = z - iz;
  const sx = ux * ux * (3 - 2 * ux), sz = uz * uz * (3 - 2 * uz);
  const a = h2(ix, iz), b = h2(ix + 1, iz), c = h2(ix, iz + 1), d = h2(ix + 1, iz + 1);
  return (a + (b - a) * sx) * (1 - sz) + (c + (d - c) * sx) * sz;
}
export function coastFbm(x, z) {
  return vnoise2(x * 0.0011, z * 0.0011) * 0.55
    + vnoise2(x * 0.0029 + 19.3, z * 0.0029 - 7.1) * 0.30
    + vnoise2(x * 0.0075 - 4.7, z * 0.0075 + 13.9) * 0.15;
}

// Headland interior land cover: a patchwork of field parcels (irregular, a little rotated, like the county's own)
// with hedged pasture between, ancient woodland in soft-edged blocks, and gorse scrub in the last stretch before a
// cliff. `inl`: metres inland of the coastal band.
function headlandCover(x, z, inl) {
  // woods: two-octave, domain-warped noise so the edges wander
  const wx = x + (vnoise2(x * 0.002 + 9, z * 0.002 - 4) - 0.5) * 260, wz = z + (vnoise2(x * 0.002 - 7, z * 0.002 + 3) - 0.5) * 260;
  const wood = vnoise2(wx * 0.0012 + 2.4, wz * 0.0012 - 6.6) * 0.7 + vnoise2(wx * 0.0041 - 1.1, wz * 0.0041 + 8.2) * 0.3;
  if (wood > 0.63) return 5;
  if (inl < 70 && vnoise2(x * 0.01 + 3, z * 0.01 - 5) > 0.45) return 15;
  // field parcels: a jittered grid turned 0.35 rad, 150-260 m a side; about half are arable
  const r = fieldParcel(x, z);
  return r < 0.45 ? 6 : r > 0.93 ? 15 : 0;
}
// the field parcel a point is in, as a stable 0..1 hash (which crop, which shade of pasture)
export function fieldParcel(x, z) {
  const c = Math.cos(0.35), sn = Math.sin(0.35), u = x * c + z * sn, v = -x * sn + z * c;
  const iu = Math.floor(u / 205 + (vnoise2(v * 0.004, 1.7) - 0.5) * 0.6), iv = Math.floor(v / 175 + (vnoise2(u * 0.004, 5.3) - 0.5) * 0.6);
  return ((Math.imul(iu, 73856093) ^ Math.imul(iv, 19349663)) >>> 0) / 4294967296;
}

const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (a, b, x) => { const t = clampN((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// a river's channel half-width `along` metres out from where it leaves the mapped land, with the shore `width` m
// out: it widens gently for the first 500 m, then keeps its width across a headland and flares at the sea
const mouthHalfWidth = (m, along, width) => m.hw + Math.min(Math.max(0, along), 400) * 0.06 + smooth(width - 160, width + 30, along) * 30;

export class IslandModel {
  constructor(manifest, coastEdges = null) {
    this.exists = new Set(manifest.tiles || []);
    this.seaY = coastEdges?.seaY ?? SEA_Y;
    this.edges = coastEdges?.edges || {};
    this.stepM = coastEdges?.stepM ?? 32;
    this.coastTiles = new Set();

    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const k of this.exists) {
      const [tx, tz] = k.split('_').map(Number);
      if (tx < minX) minX = tx; if (tx > maxX) maxX = tx;
      if (tz < minZ) minZ = tz; if (tz > maxZ) maxZ = tz;
    }
    this.minX = minX - 3; this.maxX = maxX + 3;
    this.minZ = minZ - 3; this.maxZ = maxZ + 3;
    this.gw = this.maxX - this.minX + 1;
    this.gh = this.maxZ - this.minZ + 1;
    this.landGrid = new Uint8Array(this.gw * this.gh);
    for (const k of this.exists) {
      const [tx, tz] = k.split('_').map(Number);
      this.landGrid[(tz - this.minZ) * this.gw + (tx - this.minX)] = 1;
    }

    // Every mapped tile with an exposed side is a perimeter tile: the shoreline is measured from them.
    this.perimeter = [];
    for (const k of this.exists) {
      const [tx, tz] = k.split('_').map(Number);
      if (!this.exists.has(`${tx + 1}_${tz}`) || !this.exists.has(`${tx - 1}_${tz}`) ||
          !this.exists.has(`${tx}_${tz + 1}`) || !this.exists.has(`${tx}_${tz - 1}`)) this.perimeter.push([tx, tz, k]);
    }

    // (v0.87) An organic island outline. Until v0.86 the shore sat a fixed 230-460 m off the mapped tiles, so from
    // the air and on the map the island was the tile grid's rectangle with rounded corners. Now big headlands and
    // peninsulas run out to sea (up to HEAD_MAX m beyond the old shore) between coves and bays, so the outline
    // reads as a real island. No mapped land is touched: the coast only ever grows outward from it. The named
    // beaches and resorts keep their short, sandy coves. Headland size scales with the island (a one-tile test
    // island keeps the plain ring).
    this.headAmp = HEAD_MAX * clampN((this.exists.size - 40) / 800, 0, 1);
    let sx = 0, sz = 0;
    for (const k of this.exists) { const [tx, tz] = k.split('_').map(Number); sx += (tx + 0.5) * TILE; sz += (tz + 0.5) * TILE; }
    this.cx = sx / Math.max(1, this.exists.size); this.cz = sz / Math.max(1, this.exists.size);
    this.anchors = [...COASTAL_SITES.map(s => [s.cx, s.cz]), ...COASTAL_BEACHES.map(b => [b.x, b.z])];
    this.anchorBiome = [...COASTAL_SITES.map(s => s.biome), ...COASTAL_BEACHES.map(b => b.biome)];
    this.anchorPolar = this.anchors.map(([ax, az]) => [(Math.atan2(az - this.cz, ax - this.cx) + 2 * Math.PI) % (2 * Math.PI), Math.hypot(ax - this.cx, az - this.cz)]);
    if (this.headAmp > 0) this._buildHeadRing();
    const reach = 230 + 190 + 120 + this.headAmp + 380;   // furthest any shore (plus its surf and seabed) can sit
    const M = Math.ceil(reach / TILE) + 1;
    this.bMinX = minX - M; this.bMinZ = minZ - M;
    this.bw = maxX - minX + 1 + 2 * M; this.bh = maxZ - minZ + 1 + 2 * M;
    // Per sea tile, the perimeter tiles that can be nearest to any point in it (exact distance, no grid error):
    // those within (nearest tile-to-tile gap + one tile diagonal).
    const PR = this.perimeter.map(([tx, tz]) => [tx * TILE, tz * TILE]);
    this.cand = new Array(this.bw * this.bh);
    this.coastTiles = new Set();
    const diag = TILE * Math.SQRT2 + 1;
    for (let j = 0; j < this.bh; j++) for (let i = 0; i < this.bw; i++) {
      const tx = this.bMinX + i, tz = this.bMinZ + j;
      if (this.hasLand(tx, tz)) continue;
      const x0 = tx * TILE, z0 = tz * TILE;
      let dmin = 1e9;
      const gaps = new Float64Array(PR.length);
      for (let p = 0; p < PR.length; p++) {
        const gx = Math.max(0, PR[p][0] - (x0 + TILE), x0 - (PR[p][0] + TILE));
        const gz = Math.max(0, PR[p][1] - (z0 + TILE), z0 - (PR[p][1] + TILE));
        const g = Math.hypot(gx, gz);
        gaps[p] = g; if (g < dmin) dmin = g;
      }
      if (dmin > reach) continue;
      const list = [];
      for (let p = 0; p < PR.length; p++) if (gaps[p] <= dmin + diag) list.push(p);
      this.cand[j * this.bw + i] = list;
    }
    // Coastal tiles: the old 3-tile ring, plus every sea tile the new shore, surf or shelving seabed reaches
    for (const [tx, tz] of this.perimeter) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
      if (!this.hasLand(tx + dx, tz + dz)) this.coastTiles.add(`${tx + dx}_${tz + dz}`);
    }
    for (let j = 0; j < this.bh; j++) for (let i = 0; i < this.bw; i++) {
      if (!this.cand[j * this.bw + i]) continue;
      const tx = this.bMinX + i, tz = this.bMinZ + j, k = `${tx}_${tz}`;
      if (this.coastTiles.has(k)) continue;
      let near = false;
      for (let b = 0; b <= 4 && !near; b++) for (let a = 0; a <= 4 && !near; a++) {
        const x = tx * TILE + a * TILE / 4, z = tz * TILE + b * TILE / 4;
        const s = this.sampleBoundary(x, z);
        if (s.dist - this.shoreWidth(x, z, s.edgeY) < 300) near = true;
      }
      if (near) this.coastTiles.add(k);
    }
    // Index coastal sites by tile so coastal tiles build level resort pads cleanly
    this.sitesByTile = new Map(); this.padHeights=new Map();
    for (const s of PAD_SITES) {
      const tx0 = Math.floor((s.cx - s.padR - 90) / TILE), tx1 = Math.floor((s.cx + s.padR + 90) / TILE);
      const tz0 = Math.floor((s.cz - s.padR - 90) / TILE), tz1 = Math.floor((s.cz + s.padR + 90) / TILE);
      for (let tx = tx0; tx <= tx1; tx++) for (let tz = tz0; tz <= tz1; tz++) {
        const k = `${tx}_${tz}`;
        let list = this.sitesByTile.get(k); if (!list) this.sitesByTile.set(k, list = []);
        list.push(s);
      }
    }
    // Index coastal river mouths (from coast_edges.json) so rivers flow smoothly into the sea instead of stopping abruptly
    this.riverMouths = coastEdges?.riverMouths || [];
    this.mouthsByTile = new Map();
    // (v0.87) Where a headland now stands in front of a river, the river ends in a rounded lake at about the old
    // shoreline distance (islands' rivers do); elsewhere it runs out to sea through its estuary as before.
    for (const m of this.riverMouths) {
      const px = m.x + m.nx * 40, pz = m.z + m.nz * 40, sb = this.sampleBoundary(px, pz);
      const base = this.shoreWidth(px, pz, sb.edgeY, undefined, undefined, true);
      // walk out along the river's line to where it actually meets the sea (a headland may bulge across its path)
      let W = this.shoreWidth(px, pz, sb.edgeY);
      for (let a = 40; a < 4400; a += 40) {
        const qx = m.x + m.nx * a, qz = m.z + m.nz * a, qb = this.sampleBoundary(qx, qz);
        if (qb.dist > this.shoreWidth(qx, qz, qb.edgeY)) { W = a; break; }
      }
      m.lake = W > base + 260;
      m.L = Math.max(140, base * 0.7);                      // the lake's centre, metres out from the land
      m.lakeR = Math.min(300, m.hw * 2.1 + 60);
      const reach = m.lake ? m.L + m.lakeR + 40 : W + 160;
      const tiles = new Set();
      for (let a = -20; a <= reach; a += 32) {
        const r = (m.lake ? Math.max(m.lakeR, mouthHalfWidth(m, a, 1e9)) : mouthHalfWidth(m, a, W)) + 90;
        const qx = m.x + m.nx * a, qz = m.z + m.nz * a;
        for (let tx = Math.floor((qx - r) / TILE); tx <= Math.floor((qx + r) / TILE); tx++)
          for (let tz = Math.floor((qz - r) / TILE); tz <= Math.floor((qz + r) / TILE); tz++) tiles.add(`${tx}_${tz}`);
      }
      for (const k of tiles) {
        let list = this.mouthsByTile.get(k); if (!list) this.mouthsByTile.set(k, list = []);
        list.push(m);
      }
    }
  }

  hasLand(tx, tz) {
    if (tx < this.minX || tx > this.maxX || tz < this.minZ || tz > this.maxZ) return false;
    return this.landGrid[(tz - this.minZ) * this.gw + (tx - this.minX)] === 1;
  }

  isCoastTile(key) {
    return this.coastTiles.has(key);
  }

  // Is world point (x, z) open sea (not mapped land, not the coast's beaches, cliffs or headlands)?
  isSea(x, z) {
    const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE);
    if (this.hasLand(tx, tz)) return false;
    if (!this.coastTiles.has(`${tx}_${tz}`)) return true;
    const s = this.sampleCoast(x, z);
    // (a headland lake or river reach stands above sea level: fresh water, not sea)
    return s.y < this.seaY - 0.3 && !(s.riverWaterY != null && s.riverCh > 0.15 && s.riverWaterY > this.seaY + 0.08);
  }

  // Exact distance (in metres) from world (x, z) to the nearest mapped land tile boundary,
  // plus the closest boundary point's interpolated elevation from coast_edges.json.
  sampleBoundary(x, z) {
    const tx0 = Math.floor(x / TILE), tz0 = Math.floor(z / TILE);
    if (this.hasLand(tx0,tz0)) {
      const lx=x-tx0*TILE,lz=z-tz0*TILE,rec=this.edges[`${tx0}_${tz0}`];
      if(rec&&((lx<1e-6&&rec.w)||(lz<1e-6&&rec.n)))return {dist:0,edgeY:this._edgeElev(tx0,tz0,lx,lz),nx:lx<1e-6&&rec.w?-1:0,nz:lz<1e-6&&rec.n?-1:0};
      return {dist:0,edgeY:this.seaY+25,nx:0,nz:0};
    }
    const i = tx0 - this.bMinX, j = tz0 - this.bMinZ;
    const list = i >= 0 && j >= 0 && i < this.bw && j < this.bh ? this.cand[j * this.bw + i] : null;
    if (!list) return { dist: 1e5, edgeY: 42, nx: 0, nz: 0 };
    let bestD2 = 1e18, bestY = 42, bestNx = 0, bestNz = 0;
    for (let q = 0; q < list.length; q++) {
      const [tx, tz] = this.perimeter[list[q]];
      const rx0 = tx * TILE, rz0 = tz * TILE, rx1 = rx0 + TILE, rz1 = rz0 + TILE;
      const cx = clampN(x, rx0, rx1), cz = clampN(z, rz0, rz1);
      const vx = x - cx, vz = z - cz, d2 = vx * vx + vz * vz;
      if (d2 >= bestD2) continue;
      bestD2 = d2;
      const d = Math.sqrt(d2) || 1;
      bestNx = vx / d; bestNz = vz / d;
      bestY = this._edgeElev(tx, tz, cx - rx0, cz - rz0);
    }
    return { dist: Math.sqrt(bestD2), edgeY: bestY, nx: bestNx, nz: bestNz };
  }

  // How far out from the mapped land the shoreline sits here (m). The v0.72 ring (230-460 m, wider below tall
  // inland hills so there is never a sudden drop) plus the headlands: a smooth, very low-frequency field, so the
  // shore is a single clean line (its slope across the map stays under ~0.6) that swells into peninsulas and
  // falls back into bays. Kept to the plain ring within ~0.5-1.7 km of a named beach or resort.
  shoreWidth(x, z, edgeY, n = coastFbm(x, z), fine = vnoise2(x * 0.018 + 31, z * 0.018 - 17), baseOnly = false) {
    const base = 230 + Math.max(0, edgeY - 35) * 2.6 + n * 190 + (fine - 0.5) * 32;
    if (this.headAmp <= 0 || baseOnly) return base;
    let th = Math.atan2(z - this.cz, x - this.cx);
    if (th < 0) th += 2 * Math.PI;
    const N = this.headRing.length, f = th / (2 * Math.PI) * N, i = Math.floor(f) % N, t = f - Math.floor(f);
    return base + this.headRing[i] + (this.headRing[(i + 1) % N] - this.headRing[i]) * t;
  }

  // The headland profile round the island, by bearing from its centre: a few long lobes (three harmonics with
  // fixed phases) roughened by bearing noise so no two are alike, cut back to a bay wherever a named beach or
  // resort is (the bay opens straight out to sea), then blurred round the loop so every headland is rounded and
  // every bay a smooth U. Being a function of bearing only, the width hardly changes moving straight out to sea,
  // so the shoreline is always one clean line.
  _buildHeadRing() {
    const N = 1440, raw = new Float64Array(N), ring = new Float32Array(N);
    const n1 = th => { const u = th / (2 * Math.PI) * 23; return vnoise2(u % 23, 4.7) * (1 - (u % 23) / 23) + vnoise2(u % 23 - 23, 4.7) * ((u % 23) / 23); };
    const n2 = th => { const u = th / (2 * Math.PI) * 17; return vnoise2(u % 17, 9.1) * (1 - (u % 17) / 17) + vnoise2(u % 17 - 17, 9.1) * ((u % 17) / 17); };
    for (let k = 0; k < N; k++) {
      const th = (k / N) * 2 * Math.PI;
      const P = 0.5 + 0.5 * (0.5 * Math.sin(3 * th + 1.3) + 0.32 * Math.sin(5 * th + 4.1) + 0.18 * Math.sin(8 * th + 0.7));
      const F = P * 0.7 + n1(th) * 0.3, len = 0.55 + 0.45 * n2(th);
      let keep = 0;
      for (const [ath, ar] of this.anchorPolar) {
        let dt = Math.abs(th - ath); if (dt > Math.PI) dt = 2 * Math.PI - dt;
        keep = Math.max(keep, 1 - smooth(340, 1200, dt * ar));
      }
      raw[k] = this.headAmp * smooth(0.30, 0.64, F) * len * (1 - keep);
    }
    // circular Gaussian blur, sigma ~ 0.07 rad (~500 m of coast at a typical 7 km radius), then the bays cut back in
    // at full depth (the blur would have half-filled them) and a light second blur to round the bays' shoulders
    const blur = (src, sigRad) => {
      const out = new Float64Array(N), sig = sigRad / (2 * Math.PI) * N, R = Math.ceil(sig * 3), w = [];
      let ws = 0; for (let j = -R; j <= R; j++) { const v = Math.exp(-(j * j) / (2 * sig * sig)); w.push(v); ws += v; }
      for (let k = 0; k < N; k++) { let a = 0; for (let j = -R; j <= R; j++) a += src[(k + j + N) % N] * w[j + R]; out[k] = a / ws; }
      return out;
    };
    const soft = blur(raw, 0.07);
    for (let k = 0; k < N; k++) {
      const th = (k / N) * 2 * Math.PI;
      let keep = 0;
      for (const [ath, ar] of this.anchorPolar) {
        let dt = Math.abs(th - ath); if (dt > Math.PI) dt = 2 * Math.PI - dt;
        keep = Math.max(keep, 1 - smooth(300, 1050, dt * ar));
      }
      soft[k] *= 1 - keep;
    }
    const fin = blur(soft, 0.018);
    for (let k = 0; k < N; k++) ring[k] = fin[k];
    this.headRing = ring;
  }

  _edgeElev(tx, tz, lx, lz) {
    const rec = this.edges[`${tx}_${tz}`];
    if (!rec) return 42;
    const sampleArr = (arr, u) => {
      const f = clampN(u / this.stepM, 0, arr.length - 1);
      const i = Math.floor(f), t = f - i;
      return arr[i] + ((arr[Math.min(arr.length - 1, i + 1)] ?? arr[i]) - arr[i]) * t;
    };
    // Pick the exposed edge closest to (lx, lz)
    let bestD = 1e9, val = 42;
    if (rec.n && lz < bestD) { bestD = lz; val = sampleArr(rec.n, lx); }
    if (rec.s && (TILE - lz) < bestD) { bestD = TILE - lz; val = sampleArr(rec.s, lx); }
    if (rec.w && lx < bestD) { bestD = lx; val = sampleArr(rec.w, lz); }
    if (rec.e && (TILE - lx) < bestD) { bestD = TILE - lx; val = sampleArr(rec.e, lz); }
    return val;
  }

  // Classify a coastal point: organic shoreline + rocky vs sandy biome + headland hinterland + river estuaries.
  // Returns { y, lc, sandy, rocky, shoreDist, resortBlend, padY, edgeY, u, riverWaterY, riverCh }
  // (u: 0 at the mapped land's edge, 1 at the waterline, > 1 offshore; shoreDist: metres inland of the waterline)
  sampleCoast(x, z, nearSites = null, nearMouths = null) {
    const b = this.sampleBoundary(x, z);
    const d = b.dist;
    const n = coastFbm(x, z);
    const fine = vnoise2(x * 0.018 + 31, z * 0.018 - 17);
    const crag = 1 - Math.abs(vnoise2(x * 0.011 - 9.4, z * 0.011 + 21.7) * 2 - 1); // ridged craggy headland noise

    let width = this.shoreWidth(x, z, b.edgeY, n, fine);
    const base = 230 + Math.max(0, b.edgeY - 35) * 2.6 + n * 190 + (fine - 0.5) * 32;   // the plain ring's width
    // Coastal resorts: keep a gorgeous beach/terrace in front of them
    let resortBlend = 0, padY = b.edgeY, forcedBiome = null, berth = 0, paved = true;
    const sites = nearSites || PAD_SITES;
    for (let i = 0; i < sites.length; i++) {
      const s = sites[i];
      if (s.kind === 'docks') {
        // a harbour: a rectangle of quay, a gentle apron up to it from the beach behind and to the sides, a sheer
        // quay face to seaward (falling away inside the line, so the quay wall hides it), then the berth
        const dx = x - s.cx, dz = z - s.cz, lx = Math.abs(dx * s.ax[0] + dz * s.ax[1]), ly = dx * s.ay[0] + dz * s.ay[1];
        const ex = Math.max(0, lx - s.W / 2), sea = ly - s.D / 2;
        if (ex > 120 || sea > s.berth + 60 || -sea > s.D + 120) continue;
        const w = (1 - smooth(0, 30, Math.hypot(ex, Math.max(0, -ly - s.D / 2)))) * (1 - smooth(-3, 1, sea));
        // (only the quay itself is paved: the apron round it is the beach brought up to its level)
        if (w > resortBlend) { resortBlend = w; padY = s.padY; forcedBiome = s.biome; paved = ex < 0.5 && -ly - s.D / 2 < 0.5; }
        berth = Math.max(berth, (1 - smooth(s.W / 2, s.W / 2 + 30, lx)) * smooth(0.5, 5, sea) * (1 - smooth(s.berth, s.berth + 40, sea)));
        continue;
      }
      const sd = Math.hypot(x - s.cx, z - s.cz);
      if (sd < s.padR + 90) {
        const w = 1 - smooth(s.padR * 0.72, s.padR + 42, sd);
        if (w > resortBlend) {
          resortBlend = w; paved = true;
          // Anchor the resort pad at the road-side boundary height (clamped comfortably above sea level)
          if (!this.padHeights.has(s.id))this.padHeights.set(s.id,Math.max(this.seaY+6.5,this.sampleBoundary(s.cx,s.cz).edgeY-1.5));
          padY=this.padHeights.get(s.id);
          forcedBiome = s.biome;
        }
        width = Math.max(width, 285 + n * 85);
      }
    }
    let shore = width - d;              // metres inland of the waterline (negative: offshore)
    // Where two coasts face each other across a gap the headlands have filled in, the 'shore' measured from the
    // nearer one runs down the middle of dry land: look out past it, and if it's still land there, this is inland
    // (no beach or cliff stripe across a headland's neck).
    if (shore > 0 && shore < 520 && this.headAmp > 0 && d > 0) {
      const px = x + b.nx * (shore + 150), pz = z + b.nz * (shore + 150), pb = this.sampleBoundary(px, pz);
      const beyond = this.shoreWidth(px, pz, pb.edgeY) - pb.dist;
      if (beyond > 90) shore += (beyond + 150) * smooth(90, 160, beyond);
    }
    const u = d / Math.max(120, width);

    // Hinterland: from the mapped edge's own height (zero drop-off at the border) to rolling headland downs,
    // woods and fields. On the plain ring this is the same gentle fall the coast always had.
    const k = smooth(0, Math.min(420, width * 0.55), d);
    const hills = vnoise2(x * 0.0021 + 5.3, z * 0.0021 - 3.1) * 0.55 + vnoise2(x * 0.0007 - 2.2, z * 0.0007 + 9.4) * 0.45;
    // (on the plain ring, where no headland runs out, the land falls straight to the beach as it always did)
    const headFrac = smooth(40, 420, width - base);
    const plateau=this.seaY+Math.max(8,(b.edgeY-this.seaY)*.76)*(1-headFrac)+(8+hills*34)*headFrac;
    const inland=b.edgeY+(plateau-b.edgeY)*k;

    // Rugged rocky coastline on tall ground (> 44 m) and rocky noise zones; wide golden sandy beaches elsewhere
    // (judged for the stretch of coast, the same all the way down to the sea: the height of the land meeting the
    // coast on the plain ring, the headland's own downs out on a headland)
    const elevRocky = smooth(42, 64, b.edgeY * (1 - headFrac) + (this.seaY + 4 + hills * 30) * headFrac);
    const noiseRocky = smooth(0.38, 0.65, vnoise2(x * 0.00055 + 7.2, z * 0.00055 - 3.9));
    let rocky = clampN(elevRocky * 0.75 + noiseRocky * 0.52, 0, 1);
    let cove = 0;   // in a named rocky cove: a shingle beach between the crags
    // each named beach and resort keeps its own stretch of coast's character (sands sandy, crags rocky), by
    // bearing so it holds from the clifftop right down to the water
    if (this.anchorPolar && this.headAmp > 0) {
      let th = Math.atan2(z - this.cz, x - this.cx); if (th < 0) th += 2 * Math.PI;
      for (let i = 0; i < this.anchorPolar.length; i++) {
        const [ath, ar] = this.anchorPolar[i];
        let dt = Math.abs(th - ath); if (dt > Math.PI) dt = 2 * Math.PI - dt;
        const w = 1 - smooth(500, 900, dt * ar);
        if (w > 0) rocky = rocky + ((this.anchorBiome[i] === 'rocky' ? 0.9 : 0.1) - rocky) * w;
        if (i >= COASTAL_SITES.length && this.anchorBiome[i] === 'rocky') cove = Math.max(cove, w);
      }
    }
    if (forcedBiome === 'sandy') rocky *= (1 - resortBlend * 0.92);
    else if (forcedBiome === 'rocky') rocky = Math.max(rocky, resortBlend * 0.92);
    const sandy = 1 - rocky;

    // The coastal band (sandy: a long gently shelving beach and dunes; rocky: a short steep cliff)
    const section=coastSection({sea:this.seaY,shore,width,base,inland,rocky,fine,crag,cove});
    const {bandS,bandR,band}=section;
    let y=d<=0?b.edgeY:section.y;
    if(d>0&&shore>0)y=b.edgeY+(y-b.edgeY)*smooth(0,24,d);

    // Blend level coastal promenade pad around resort hotels & restaurants (leaving exact edge d < 6 m stitched!)
    if (resortBlend > 0.001 && d > 0) {
      const edgeSafe = smooth(0, 14, d);
      const kk = resortBlend * edgeSafe;
      y = y + (padY - y) * kk;
    }
    // a harbour's berth: dredged to 9 m below the sea so a ship's hull lies clear of the bottom
    if (berth > 0.001) y += (Math.min(y, this.seaY - 9) - y) * berth;

    // River-mouth estuaries: carve a smooth channel from any cut-off river edge down to the sea (across a
    // headland, the river runs on through it in its own valley)
    let riverCh = 0, riverWaterY = null;
    const mouths = nearMouths || this.mouthsByTile.get(`${Math.floor(x / TILE)}_${Math.floor(z / TILE)}`);
    if (mouths && mouths.length && resortBlend < 0.35) {
      for (let i = 0; i < mouths.length; i++) {
        const m = mouths[i];
        const dx = x - m.x, dz = z - m.z;
        const along = dx * m.nx + dz * m.nz;
        if (along < -6 || along > width + 80) continue;
        const across = Math.abs(-dx * m.nz + dz * m.nx);
        let ch;
        if (m.lake) {
          if (along > m.L + m.lakeR + 20) continue;
          // the river's channel up to the lake, then the lake itself (a soft-edged round basin)
          const ehw = mouthHalfWidth(m, Math.min(along, m.L), 1e9);
          const chRiver = along <= m.L ? 1 - smooth(ehw * 0.72, ehw + 14, across) : 0;
          // (an irregular, slightly elongated lake, not a disc)
          const rr = Math.hypot((along - m.L) * 0.82, across * 1.12) * (0.82 + vnoise2(x * 0.012 + m.x * 0.001, z * 0.012 - m.z * 0.001) * 0.36);
          ch = Math.max(chRiver, 1 - smooth(m.lakeR * 0.72, m.lakeR + 14, rr));
          // the lake's level: just under the ground at its centre (the river steps down to it); a low rim of
          // bank all round so the water never stands above the shore
          if (m.lw == null) m.lw = Math.min(m.wy - 0.3, this.sampleCoast(m.x + m.nx * m.L, m.z + m.nz * m.L, null, []).y - 0.9);
          const rim = Math.max(1 - smooth(m.lakeR + 10, m.lakeR + 80, rr), along <= m.L ? 1 - smooth(ehw + 10, ehw + 60, across) : 0);
          y += Math.max(0, m.lw + 0.45 - y) * rim;
        } else {
          const ehw = mouthHalfWidth(m, along, width);
          if (across > ehw + 20) continue;
          ch = (1 - smooth(ehw * 0.72, ehw + 14, across)) * (1 - smooth(width + 20, width + 80, along));
        }
        if (ch <= 0.001) continue;
        const bankCap = Math.max(this.seaY, y - 0.06);
        const wy = Math.min(bankCap, m.lake ? m.wy + (m.lw - m.wy) * smooth(0, m.L, along) : m.wy + (this.seaY - m.wy) * smooth(0, 0.92, clampN(u, 0, 1)));
        const bedY = wy - (1.8 + 0.9 * ch);
        const edgeSafe = along <= 0 ? 0.35 : smooth(0, 10, along) * 0.65 + 0.35;
        y = y + (bedY - y) * ch * edgeSafe;
        if (ch > riverCh) {
          riverCh = ch;
          riverWaterY = wy;
        }
      }
    }

    // Choose landcover class (matches materials.js PAL & LAYER_OF):
    // 0 grass, 4 water, 5 wood, 6 farm, 12 plaza (coastal promenade), 15 scrub, 18 brown/rock cliff, 19 golden sand
    let lc = 0;
    // (the plain ring's wide sands as before; out on a headland a 70-120 m beach backed by dunes and downland)
    const sandBand = Math.min(width * 0.66, Math.max(90, base * 0.66) * (1 - headFrac) + (70 + n * 50) * headFrac);
    if (y < this.seaY - 0.15 || riverCh > 0.42) lc = 4;
    else if (riverCh > 0.15) lc = 19; // sandy/shingle river estuary bank
    else if (resortBlend > 0.55 && y > this.seaY + 2.0 && paved) lc = 12; // limestone resort promenade!
    else if (rocky >= CLIFF && ((y < this.seaY + 2.2 && shore < bandR) || (cove > 0.5 && shore < sandBand))) lc = 19; // shingle at the cliff foot / in a cove
    else if (rocky >= CLIFF && shore < bandR * 1.04 && d > 6) lc = 18;       // the rock face
    // (the sand's inland edge follows the shore at a gently wandering distance, so dune hummocks never speckle it
    // with patches of grass)
    else if (rocky < CLIFF && (shore < sandBand * (0.88 + vnoise2(x * 0.006 + 4.4, z * 0.006 - 2.2) * 0.24) || y < this.seaY + 1.0)) {
      lc = 19; // wide golden sandy beach and dunes, one clean sweep of sand to where the cliffs begin
    } else if (d > 6 && shore > band + 60) {
      lc = headlandCover(x, z, shore - band);
    }
    return { y, lc, sandy, rocky, shoreDist: shore, resortBlend, padY, edgeY: b.edgeY, u, riverWaterY, riverCh };
  }

  // Generate a complete tile data object for a procedural coastal ring tile (ix, iz)
  buildTileData(ix, iz, lod = 0) {
    const ox = ix * TILE, oz = iz * TILE;
    const key = `${ix}_${iz}`;
    const nearSites = this.sitesByTile.get(key) || [];
    const nearMouths = this.mouthsByTile.get(key) || [];
    const H = new Float32Array(NT * NT);
    const wl = new Int16Array(NT * NT).fill(32767);
    const estY = nearMouths.length ? new Float32Array(NT * NT).fill(-1e9) : null;
    const seaCm = Math.round(this.seaY * 100);
    let hmin = 1e9;
    let hasSubmerged = false;
    let hasEstuary = false;

    for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
      const wx = ox + i * STEP, wz = oz + j * STEP;
      const s = this.sampleCoast(wx, wz, nearSites, nearMouths);
      H[j * NT + i] = s.y;
      if (s.y < hmin) hmin = s.y;
      if (s.riverWaterY != null && s.riverCh > 0.32 && s.y < s.riverWaterY - 0.12) {
        const wy = Math.max(this.seaY, s.riverWaterY);
        wl[j * NT + i] = Math.round(wy * 100);
        hasSubmerged = true;
        if (estY && wy > this.seaY + 0.08) { estY[j * NT + i] = wy; hasEstuary = true; }
      } else if (s.y < this.seaY + 0.6) {
        wl[j * NT + i] = seaCm; hasSubmerged = true;
      }
    }

    const lc = new Uint8Array(128 * 128);
    let shoreCover = null;
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
      const wx = ox + i * 2 + 1, wz = oz + j * 2 + 1;
      const cell = this.sampleCoast(wx, wz, nearSites, nearMouths), k = j * 128 + i;
      lc[k] = cell.lc;
      if (cell.lc === 18 || (cell.lc === 19 && cell.rocky >= CLIFF)) {
        shoreCover ??= new Uint8Array(lc.length);
        shoreCover[k] = cell.lc === 18 ? 21 : 20;
      }
    }

    const tstep = lod ? 4 : 1;
    const tn = (NT - 1) / tstep + 1;
    const tp = new Float32Array(tn * tn * 3), tnor = new Float32Array(tn * tn * 3);
    for (let j = 0; j < tn; j++) for (let i = 0; i < tn; i++) {
      const gi = i * tstep, gj = j * tstep, k = (j * tn + i) * 3;
      tp[k] = gi * STEP; tp[k + 1] = H[gj * NT + gi]; tp[k + 2] = gj * STEP;
      const hl = H[gj * NT + Math.max(0, gi - 1)], hr = H[gj * NT + Math.min(NT - 1, gi + 1)];
      const hu = H[Math.max(0, gj - 1) * NT + gi], hd = H[Math.min(NT - 1, gj + 1) * NT + gi];
      const dx = (hr - hl) / ((Math.min(NT - 1, gi + 1) - Math.max(0, gi - 1)) * STEP);
      const dz = (hd - hu) / ((Math.min(NT - 1, gj + 1) - Math.max(0, gj - 1)) * STEP);
      const l = Math.hypot(dx, 1, dz) || 1;
      tnor[k] = -dx / l; tnor[k + 1] = 1 / l; tnor[k + 2] = -dz / l;
    }
    const tidx = new Uint32Array((tn - 1) * (tn - 1) * 6);
    let ti = 0;
    for (let j = 0; j < tn - 1; j++) for (let i = 0; i < tn - 1; i++) {
      const a = j * tn + i, b = a + 1, c = a + tn, d = c + 1;
      tidx[ti++] = a; tidx[ti++] = d; tidx[ti++] = b;
      tidx[ti++] = a; tidx[ti++] = c; tidx[ti++] = d;
    }

    // Sloping estuary water surface connecting river mouths seamlessly down into the ocean
    let water = null;
    if (hasEstuary) {
      const wpos = [], wdep = [], widx = [];
      const vmap = new Int32Array(tn * tn).fill(-1);
      const emitV = (i, j) => {
        const vi = j * tn + i;
        if (vmap[vi] >= 0) return vmap[vi];
        const gi = i * tstep, gj = j * tstep;
        let wy = estY[gj * NT + gi];
        const hy = H[gj * NT + gi];
        if (wy < -1e8) wy = Math.min(this.seaY, hy - 0.08);
        const id = wpos.length / 3;
        wpos.push(gi * STEP, wy, gj * STEP);
        wdep.push(Math.max(0.25, wy - hy));
        vmap[vi] = id;
        return id;
      };
      for (let j = 0; j < tn - 1; j++) for (let i = 0; i < tn - 1; i++) {
        const g00 = estY[(j * tstep) * NT + i * tstep] > -1e8;
        const g10 = estY[(j * tstep) * NT + (i + 1) * tstep] > -1e8;
        const g01 = estY[((j + 1) * tstep) * NT + i * tstep] > -1e8;
        const g11 = estY[((j + 1) * tstep) * NT + (i + 1) * tstep] > -1e8;
        if (!g00 && !g10 && !g01 && !g11) continue;
        const a = emitV(i, j), b = emitV(i + 1, j), c = emitV(i, j + 1), d = emitV(i + 1, j + 1);
        widx.push(a, d, b, a, c, d);
      }
      if (widx.length) water = { position: new Float32Array(wpos), depth: new Float32Array(wdep), index: new Uint32Array(widx) };
    }

    // Coastal props (boulders, sea stacks, beach umbrellas, sun loungers, coastal pines) on LOD0
    const sp = [], sn = [], suv = [], sx = [];
    const trees = [];
    if (!lod) {
      const addBox = (cx, cy, cz, w, h, d, ang, surfId) => {
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const hw = w / 2, hh = h / 2, hd = d / 2;
        const pt = (lx, ly, lz) => [cx + lx * ca - lz * sa, cy + ly, cz + lx * sa + lz * ca];
        const faces = [
          [[pt(-hw, -hh, hd), pt(hw, -hh, hd), pt(hw, hh, hd), pt(-hw, hh, hd)], [sa, 0, ca]],
          [[pt(hw, -hh, -hd), pt(-hw, -hh, -hd), pt(-hw, hh, -hd), pt(hw, hh, -hd)], [-sa, 0, -ca]],
          [[pt(hw, -hh, hd), pt(hw, -hh, -hd), pt(hw, hh, -hd), pt(hw, hh, hd)], [ca, 0, -sa]],
          [[pt(-hw, -hh, -hd), pt(-hw, -hh, hd), pt(-hw, hh, hd), pt(-hw, hh, -hd)], [-ca, 0, sa]],
          [[pt(-hw, hh, hd), pt(hw, hh, hd), pt(hw, hh, -hd), pt(-hw, hh, -hd)], [0, 1, 0]],
        ];
        for (const [q, n] of faces) {
          const idxs = [0, 1, 2, 0, 2, 3];
          for (const id of idxs) {
            sp.push(q[id][0], q[id][1], q[id][2]);
            sn.push(n[0], n[1], n[2]);
            suv.push(id === 1 || id === 2 ? 1 : 0, id >= 2 ? 1 : 0);
            sx.push(surfId);
          }
        }
      };

      // A natural rock: an irregular eight-faced chunk (a jittered octahedron, flattened a little, flat-shaded)
      const addRock = (cx, cy, cz, r, h, seed) => {
        const sides = 7, rings = [];
        const phase = h2(seed, 3) * Math.PI;
        const lean = (h2(seed, 21) - .5) * r * .38;
        for (const [height, radius] of [[-.26,.77],[.14,1],[.67,.80],[.94,.53]]) {
          const ring = [];
          for (let k = 0; k < sides; k++) {
            const angle = phase + (k + .2 * h2(seed + k, 9)) * 2 * Math.PI / sides;
            const span = r * radius * (.77 + .43 * h2(seed, k + 12));
            ring.push([cx + Math.cos(angle) * span + height * lean,
              cy + h * (height + .11 * (h2(seed + k, 37) - .5)),
              cz + Math.sin(angle) * span]);
          }
          rings.push(ring);
        }
        const top = [cx + lean, cy + h, cz];
        const tri = (A, B, C) => {
          const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
          nx /= l; ny /= l; nz /= l;
          for (const [P, u, v] of [[A, 0, 0], [B, 1, 0], [C, 0.5, 1]]) { sp.push(P[0], P[1], P[2]); sn.push(nx, ny, nz); suv.push(u, v); sx.push(0); }
        };
        for (let k = 0; k < sides; k++) {
          const next = (k + 1) % sides;
          for (let level = 1; level < rings.length; level++) {
            const lo = rings[level - 1], hi = rings[level];
            tri(lo[k], hi[k], hi[next]); tri(lo[k], hi[next], lo[next]);
          }
          tri(rings[3][k], top, rings[3][next]);
        }
      };
      // Rocks only where the coast is really cliffs: tumbled boulders on the rock face and at the cliff foot, and
      // the odd sea stack just off it. Sandy beaches are left as clean, open sand.
      for (let gz = 16; gz < TILE - 12; gz += 24) for (let gx = 16; gx < TILE - 12; gx += 24) {
        const r1 = h2(ix * 31 + gx, iz * 47 + gz);
        const r2 = h2(ix * 73 + gx + 5, iz * 19 + gz + 11);
        const lx = gx + (r1 - 0.5) * 14, lz = gz + (r2 - 0.5) * 14;
        const s = this.sampleCoast(ox + lx, oz + lz, nearSites, nearMouths);
        if(this.coastRoads?.clear(ox+lx,oz+lz,7))continue;
        if (s.resortBlend > 0.3 || s.riverCh > 0.1 || s.rocky < CLIFF + 0.04) continue;
        const sd = s.shoreDist, seed = ix * 7919 + iz * 104729 + gx * 31 + gz;
        if ((s.lc === 18 || (s.lc === 19 && sd > 0 && sd < 25)) && r1 < 0.5) {
          const r = 1.0 + r2 * 2.4;
          addRock(lx, s.y - 0.2, lz, r, r * (0.7 + r1 * 0.6), seed);
          if (r2 > 0.6) addRock(lx + r * 1.3, s.y - 0.2, lz - r * 0.6, r * 0.55, r * 0.5, seed + 1);
        } else if ((s.lc === 0 || s.lc === 15) && sd > 40 && sd < 360 && r1 < 0.16) {
          // weathered crags breaking through the clifftop turf
          const r = 0.8 + r2 * 1.8;
          addRock(lx, s.y - 0.3, lz, r, r * (0.5 + r1 * 2), seed);
        } else if (sd < -12 && sd > -60 && r1 < 0.1) {
          const r = 2.5 + r2 * 3;
          addRock(lx, Math.max(s.y, this.seaY - 4), lz, r, (this.seaY - Math.max(s.y, this.seaY - 4)) + 3 + r1 * 40, seed); // sea stack
        }
      }
      // Beach life only on the sand in front of the seaside hotels and restaurants: parasols and loungers in rows
      for (const site of nearSites) {
        if (site.biome !== 'sandy' || site.kind === 'docks') continue;
        const fx = site.ay[0], fz = site.ay[1], rx = site.ax[0], rz = site.ax[1];   // towards the sea, along the front
        for (let row = 0; row < 2; row++) for (let k = -4; k <= 4; k++) {
          const wx = site.cx + fx * (site.D / 2 + site.padR * 0.55 + 16 + row * 9) + rx * k * 7.5;
          const wz = site.cz + fz * (site.D / 2 + site.padR * 0.55 + 16 + row * 9) + rz * k * 7.5;
          const lx = wx - ox, lz = wz - oz;
          if (lx < 2 || lz < 2 || lx > TILE - 2 || lz > TILE - 2) continue;
          const s = this.sampleCoast(wx, wz, nearSites, nearMouths);
          if (s.lc !== 19 || s.y < this.seaY + 0.6 || s.resortBlend > 0.4 || this.coastRoads?.clear(wx,wz,3)) continue;
          const colId = ((k + 4 + row) % 3) === 0 ? 11 : ((k + 4 + row) % 3) === 1 ? 13 : 20; // blue / coral / yellow
          const ang = Math.atan2(rz, rx);
          addBox(lx, s.y + 1.15, lz, 0.1, 2.3, 0.1, 0, 16); // timber pole
          addBox(lx, s.y + 2.32, lz, 2.4, 0.16, 2.4, ang, colId); // canopy
          addBox(lx + fx * 1.2, s.y + 0.28, lz + fz * 1.2, 0.75, 0.24, 1.9, ang, 21); // lounger
        }
      }
      // Coastal pines along the grass behind the beach and on the clifftops, never on the sand, shingle or rock
      for (let gz = 16; gz < TILE - 12; gz += 24) for (let gx = 16; gx < TILE - 12; gx += 24) {
        const r1 = h2(ix * 59 + gx, iz * 83 + gz), r2 = h2(ix * 11 + gx + 3, iz * 37 + gz + 7);
        const lx = gx + (r1 - 0.5) * 14, lz = gz + (r2 - 0.5) * 14;
        const s = this.sampleCoast(ox + lx, oz + lz, nearSites, nearMouths);
        if (s.resortBlend > 0.3 || s.riverCh > 0.1 || (s.lc !== 0 && s.lc !== 15)) continue;
        if (s.shoreDist < 30 || s.shoreDist > 260 || s.y < this.seaY + 3) continue;
        // (none within a few metres of sand or rock either)
        const edge = [[6, 0], [-6, 0], [0, 6], [0, -6]].some(([a, b]) => { const c = this.sampleCoast(ox + lx + a, oz + lz + b, nearSites, nearMouths).lc; return c === 19 || c === 18 || c === 4; });
        if (!edge && r1 > 0.72) trees.push(lx, s.y, lz, s.rocky >= CLIFF ? 3 : 3 + 90);
      }
      // Headland copses and hedgerow trees (the woods' landcover from sampleCoast), thinner on open downland
      for (let gz = 8; gz < TILE - 4; gz += 14) for (let gx = 8; gx < TILE - 4; gx += 14) {
        const r1 = h2(ix * 97 + gx * 3, iz * 61 + gz * 5), r2 = h2(ix * 13 + gx + 77, iz * 29 + gz + 41);
        const lx = gx + (r1 - 0.5) * 10, lz = gz + (r2 - 0.5) * 10;
        const s = this.sampleCoast(ox + lx, oz + lz, nearSites, nearMouths);
        if (s.riverCh > 0.1 || s.resortBlend > 0.3 || s.y < this.seaY + 2.5 || s.lc === 19 || s.lc === 18 || s.lc === 4) continue;
        if (s.lc === 5 ? r1 < 0.78 : (s.lc === 0 || s.lc === 6) && s.shoreDist > 160 ? r1 < 0.05 : false) {
          trees.push(lx, s.y, lz, r2 < 0.18 ? 3 : r2 < 0.3 ? 2 : 1);
        }
      }
    }

    return {
      key, lod, ix, iz, ox, oz, hmin,
      heights: H,
      lc, shoreCover,
      wl: hasSubmerged ? wl : null,
      water,
      terrain: { position: tp, normal: tnor, index: tidx },
      buildings: { position: new Float32Array(0), normal: new Float32Array(0), uv: new Float32Array(0), extra: new Float32Array(0), count: 0, col: new Float32Array(0), colPts: new Float32Array(0), destinations: [] },
      ground: null,
      struct: sp.length ? { position: new Float32Array(sp), normal: new Float32Array(sn), uv: new Float32Array(suv), extra: new Float32Array(sx), count: sp.length / 3 } : null,
      markings: null,
      trees: new Float32Array(trees),
      bushes: new Float32Array(0),
      signs: { data: new Float32Array(0), text: [] },
      lamps: new Float32Array(0),
      decks: [],
      coastal: true,
    };
  }
}

// Sparkling infinite 3D-wave ocean at SEA_Y = 12.0 m surrounding the entire island (v0.86).
// Single draw call, camera-following radially-warped grid (dense near player/drone for real 3D rolling swells,
// stretching 34 km to the horizon so flying the drone over open sea never runs out of ocean).
export class IslandOcean {
  constructor(G) {
    this.G = G;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: true, side: THREE.FrontSide });
    this.depthGrid=new CoastDepthGrid();
    this.depthTex=new THREE.DataTexture(this.depthGrid.data,DEPTH_N,DEPTH_N,THREE.RGBAFormat);
    this.depthTex.minFilter=this.depthTex.magFilter=THREE.LinearFilter;this.depthTex.generateMipmaps=false;this.depthTex.needsUpdate=true;
    this.depthOrigin=uniform(new THREE.Vector2(1e9,1e9));
    const p = positionWorld, t = U.t;
    const wd = normalize(U.wind.add(vec2(0.45, 0.28)));

    // 3 directional rolling ocean swell trains for real 3D vertex wave motion (attenuated smoothly at distance)
    const waterXZ = positionLocal.xz.add(modelPosition.xz);
    const duv=waterXZ.sub(this.depthOrigin).div(DEPTH_SIZE);
    const valid=step(0,duv.x).mul(step(duv.x,1)).mul(step(0,duv.y)).mul(step(duv.y,1));
    // (v1.4.9) filtered by hand, four texels mixed: the hardware filter wasn't always applied (on some backends the
    // depth came back in 4 m steps, and the surf and the rock's foam in squares and terraces along them)
    const tc=clamp(duv,0,1).mul(DEPTH_N).sub(.5), tc0=floor(tc), tf=fract(tc);
    const tx=o=>texture(this.depthTex,clamp(tc0.add(o).add(.5).div(DEPTH_N),0,1)).level(0);
    const bath=mix(mix(tx(vec2(0,0)),tx(vec2(1,0)),tf.x),mix(tx(vec2(0,1)),tx(vec2(1,1)),tf.x),tf.y);
    const depth=mix(float(20),bath.r.mul(255*256).add(bath.b.mul(255)).mul(22/65535).sub(2),valid);   // (coastDepth.js: 16 bits)
    const camD = length(waterXZ.sub(cameraPosition.xz));
    const waveFade = float(1).sub(smoothstep(420, 2600, camD));
    const shoal = smoothstep(.35,2.3,depth).mul(float(1).sub(smoothstep(2.8,7,depth)));
    const surfHeight = mix(float(.14),float(1),smoothstep(-.15,1.8,depth)).add(shoal.mul(.16));
    const swellAmp = float(0.52).add(U.rain.mul(0.55)).mul(waveFade).mul(surfHeight);
    const ph1 = dot(waterXZ, vec2(0.085, 0.052)).add(t.mul(1.05));
    const ph2 = dot(waterXZ, vec2(-0.048, 0.105)).add(t.mul(1.35));
    const ph3 = dot(waterXZ, vec2(0.16, -0.11)).add(t.mul(1.75));
    const w1 = sin(ph1).mul(0.55);
    const w2 = sin(ph2).mul(0.30);
    const w3 = sin(ph3).mul(0.15);
    const waveY=w1.add(w2).add(w3).add(sin(ph1.mul(2)).mul(.10)).mul(swellAmp);
    // (v1.4.9) the waves coming in (seaSwash.js): a crest that stands up as the bottom shelves, steepest just before it
    // breaks, a lower bore of white water after; at the waterline the sea runs up the sand and drains back
    const sizeV=swashSize(t,waterXZ).mul(waveFade), gV=swashFront(t,waterXZ,depth), fV=fract(swashPhase(t,waterXZ));
    // (broader in the geometry than the foam draws it, and only near, where the grid's fine enough to carry it)
    const crestV=smoothstep(0,.18,gV).mul(pow(float(1).sub(gV),1.8)).mul(float(1).sub(smoothstep(45,110,camD)));
    const standV=float(1).sub(smoothstep(2,4.5,depth)).mul(smoothstep(-.1,.9,depth)).mul(mix(float(.3),float(.62),smoothstep(.8,1.7,depth)));
    // (not over the mainland's own tiles, where the sea's masked off: there the swash would end in a straight edge)
    const rockV=bath.a.mul(valid);   // (coastDepth.js rocks: the cliffs, spread into the water: the sea surges up them)
    const runV=swashRun(fV,sizeV).mul(rockV.mul(1.6).add(1)).mul(float(1).sub(smoothstep(1.2,3.5,depth))).mul(float(1).sub(smoothstep(.02,.4,bath.g.mul(valid))));
    m.positionNode = vec3(positionLocal.x, positionLocal.y.add(waveY).add(crestV.mul(standV).mul(sizeV)).add(runV), positionLocal.z);

    // Analytic wave slope + high-frequency wind-ripple normal perturbation for crisp ocean reflections & foam crests
    const nz = (q, sc) => texture(noiseTex, q.mul(sc));
    const hf = Fn(([q]) => {
      // Two moving samples at opposing angles. Each sample carries multiple
      // frequencies, leaving the analytic chop to handle the shortest ripples.
      const swell = nz(q.add(wd.mul(t.mul(0.95))), 1 / 26);
      const crossSea = nz(q.add(vec2(t.mul(-0.52), t.mul(0.70))), 1 / 8);
      return swell.r.mul(.48).add(crossSea.r.mul(.34)).add(crossSea.g.mul(.18));
    });
    const e = 0.75, h0 = hf(p.xz), hx = hf(p.xz.add(vec2(e, 0))), hz = hf(p.xz.add(vec2(0, e)));
    const exposure = clamp(length(U.wind).mul(.085).add(U.rain.mul(.42)), 0, 1);
    const amp = mix(float(.76),float(1.48),exposure);
    const sdx = cos(ph1).mul(0.085 * 0.55).add(cos(ph2).mul(-0.048 * 0.30)).add(cos(ph3).mul(0.16 * 0.15)).mul(swellAmp).mul(2.6);
    const sdz = cos(ph1).mul(0.052 * 0.55).add(cos(ph2).mul(0.105 * 0.30)).add(cos(ph3).mul(-0.11 * 0.15)).mul(swellAmp).mul(2.6);
    // (v1.4.9) the wind's chop on top: short waves running a few ways at once (1.3 to 5 m), the glitter on real water
    // (the noise alone drew blotches and streaks); fading out with distance, where they're too fine to see
    const chopK = float(1).sub(smoothstep(30, 260, camD)).mul(float(.38).add(exposure.mul(.57))), fineK = float(1).sub(smoothstep(12, 70, camD));
    const cw = (kx, kz, sp, a) => { const ph = p.x.mul(kx).add(p.z.mul(kz)).add(t.mul(sp)); return vec2(kx * a,kz * a).mul(cos(ph)); };
    const chop = cw(1.25, .38, 3.1, .045).add(cw(-.52, 1.18, 3.4, .04)).add(cw(2.1, -1.4, 4.6, .022).add(cw(-1.7, -2.3, 5.0, .018)).add(cw(4.1, 1.9, 6.6, .009)).mul(fineK)).mul(chopK);
    const gx = hx.sub(h0).div(e).mul(amp.mul(.62)).add(sdx).add(chop.x), gz = hz.sub(h0).div(e).mul(amp.mul(.62)).add(sdz).add(chop.y);
    const n = normalize(vec3(gx.negate(), 1, gz.negate()));
    const v = normalize(cameraPosition.sub(p));
    // (v1.4.9: water's own curve, Schlick's with 2% straight down; the old 6% floor and softer curve put a sheet of
    // the bright sky over the whole sea, the colour of the water and its surf washed out under it)
    const fres = pow(float(1).sub(max(dot(n, v), 0)), 5).mul(0.9).add(0.02);

    // Breakers advance along local depth contours, including coves facing away from the main swell.

    m.maskNode=bath.g.mul(valid).lessThan(.5);
    const offshore=smoothstep(.65,12,depth);
    // (v1.4.9: the shallows lit up from the sand beneath, clear turquoise; out deeper a dark blue)
    const body=mix(mix(vec3(.18,.43,.36),vec3(.048,.257,.252),smoothstep(.3,3,depth)),vec3(.009,.055,.109),offshore);
    // (v1.4.9) the surf (seaSwash.js): the lip as it breaks, the white water rolling in behind the front, torn up by
    // the noise; up the sand the thin sheet of the swash, a lace of foam along its edge; the backwash streaked
    const size=swashSize(t,p.xz), g=swashFront(t,p.xz,depth), f=fract(swashPhase(t,p.xz));
    const tear=texture(noiseTex,p.xz.mul(1/7).add(vec2(t.mul(.05),0))).g, tear2=texture(noiseTex,p.xz.sub(wd.mul(t.mul(.09))).mul(1/2.2)).b;
    const lip=float(1).sub(smoothstep(1.6,2.8,depth)).mul(smoothstep(.5,1.2,depth)).mul(smoothstep(0,.015,g)).mul(float(1).sub(smoothstep(.03,.1,g))).mul(smoothstep(.25,.6,tear.mul(.7).add(tear2.mul(.3)).add(.12)));
    const bore=float(1).sub(smoothstep(1.0,2.0,depth)).mul(smoothstep(-.4,.05,depth)).mul(exp(g.mul(-2.3))).mul(smoothstep(.15,.5,tear.add(float(.62).sub(g.mul(1.25)))));
    // (the surf zone's churned water between the waves: patches and streaks of old foam drifting in)
    const churn=texture(noiseTex,p.xz.mul(1/11).add(vec2(t.mul(-.03),t.mul(.02)))).r;
    const churn2=texture(noiseTex,p.xz.mul(1/4.3).add(vec2(t.mul(.02),t.mul(-.035)))).g;
    const field=float(1).sub(smoothstep(.5,1.9,depth)).mul(smoothstep(-.3,.1,depth)).mul(smoothstep(.5,.72,churn.mul(.6).add(churn2.mul(.4)))).mul(.6);
    const thin=runV.add(depth);   // (how deep the swash is over the sand: thin at its edge)
    const sheet=float(1).sub(smoothstep(-.05,.2,depth)).mul(smoothstep(-.05,.02,thin));
    const lace=sheet.mul(float(1).sub(smoothstep(.0,.06,thin))).mul(smoothstep(.3,.6,tear2).mul(.6).add(.4));
    const back=sheet.mul(smoothstep(.3,.9,f)).mul(smoothstep(.55,.75,tear2)).mul(.45);
    // (v1.4.9) round the foot of a cliff: each wave bursting white against it, the water left churned and streaked
    // with foam between them, further out than on a beach
    const rock=bath.a.mul(valid), surge=rock.mul(exp(g.mul(-2.6))).mul(float(1).sub(smoothstep(1.2,3.2,depth))).mul(smoothstep(.1,.5,tear.add(float(.6).sub(g))));
    const rockChurn=rock.mul(float(1).sub(smoothstep(2,7,depth))).mul(smoothstep(.45,.7,churn.mul(.6).add(churn2.mul(.4)))).mul(.7);
    const shoreFoam=clamp(lip.add(bore).add(field).add(lace).add(back).add(sheet.mul(.18)).add(surge).add(rockChurn),0,1).mul(size.mul(.4).add(.6));
    const swash=sheet;
    // Animated foam whitecaps on wave crests + fine chop shimmer
    const swellCrest = smoothstep(.38,.77,w1.add(w2)).mul(waveFade).mul(exposure.mul(.44).add(.045)).mul(smoothstep(.45,.7,tear2));
    const foamNoise = smoothstep(.68,.88,h0).mul(exposure.mul(.32)).mul(smoothstep(.4,.75,tear2));
    // (v1.4.9) the boat's wake (wakeMap.js, boat.js): its foam, four texels mixed by hand as the depth is, torn up
    const wuv=p.xz.sub(WAKE.origin).div(WAKE_SIZE), wIn=step(0,wuv.x).mul(step(wuv.x,1)).mul(step(0,wuv.y)).mul(step(wuv.y,1));
    const wc=clamp(wuv,0,1).mul(WAKE_N).sub(.5), wc0=floor(wc), wf=fract(wc);
    const wt=o=>texture(WAKE.tex,clamp(wc0.add(o).add(.5).div(WAKE_N),0,1)).r;
    const wakeF=mix(mix(wt(vec2(0,0)),wt(vec2(1,0)),wf.x),mix(wt(vec2(0,1)),wt(vec2(1,1)),wf.x),wf.y).mul(wIn);
    const wakeFoam=wakeF.mul(smoothstep(.12,.5,tear.mul(.5).add(tear2.mul(.5)).add(wakeF.mul(.5)).sub(.1))).mul(1.1);   // (solid by the props, torn at the edges)
    const crest=clamp(swellCrest.add(foamNoise.mul(smoothstep(1,8,depth))).add(shoreFoam).add(wakeFoam),0,.92);
    const day = float(1).sub(U.night.mul(0.85));
    const lit = vec3(U.sunCol).mul(max(U.sunDir.y, 0).mul(0.95)).mul(float(1).sub(U.cover.mul(0.5))).add(skyColor(vec3(0, 1, 0)).mul(0.65)).mul(day).add(0.03);
    // (v1.4.9) the light through a wave as it stands up: the crest goes a clear green-blue, looking towards the sun most
    const toSun = max(dot(normalize(vec3(U.sunDir.x, 0, U.sunDir.z)), normalize(vec3(v.x, 0, v.z)).negate()), 0).mul(.6).add(.4);
    const glow = vec3(.075, .39, .285).mul(clamp(waveY.mul(.9).add(crestV.mul(standV).mul(sizeV).mul(2.2)), 0, 1)).mul(toSun).mul(float(1).sub(offshore.mul(.5)));
    const bodyLit = mix(body.add(glow), vec3(.89,.95,.98).mul(tear2.mul(.29).add(.83)), crest).mul(lit).mul(cloudShadow(p));

    const r = reflect(v.negate(), n);
    const sky = skyColor(r).mul(float(1).sub(U.night.mul(0.75))).mul(.85);
    const glint = pow(max(dot(r, U.sunDir), 0), 360).mul(12).add(pow(max(dot(r, U.sunDir), 0), 48).mul(0.68))
      .mul(vec3(U.sunCol)).mul(float(1).sub(U.night)).mul(float(1).sub(U.cover.mul(0.8)));

    // Smooth atmospheric blend into the horizon sky
    const fogK = float(1).sub(exp(camD.mul(U.fogDensity.add(0.00014)).negate()));
    // (v1.4.9) foam is white and rough: it doesn't mirror the sky or catch the sun's glint as the water round it does
    const fresW = fres.mul(float(1).sub(crest.mul(.92))).mul(mix(float(.55),float(1),smoothstep(.75,.97,float(1).sub(max(dot(n,v),0)))));
    const waterCol = bodyLit.mul(float(1).sub(fresW)).add(sky.mul(fresW)).add(glint.mul(float(1).sub(crest)));
    const finalCol = mix(waterCol, U.horizon, clamp(fogK, 0, 0.90));
    const opacity=mix(float(.45),float(.99),smoothstep(.05,3.4,depth));
    m.colorNode=vec4(finalCol,mix(opacity,float(.98),crest));

    // A warped 192x192 grid: 2 m squares round the camera (v1.4.9: for the waves breaking and running up the sand;
    // the 112 grid's squares were 13 m across 10 m out, 30 m at 100 m), widening out to ±34 km at the edges
    const SEG = 192, HALF = 34000;
    const geo = new THREE.PlaneGeometry(2, 2, SEG, SEG);
    geo.rotateX(-Math.PI / 2);
    const posAttr = geo.attributes.position, warp = u => Math.sign(u) * (192 * Math.abs(u) + (HALF - 192) * Math.abs(u) ** 5);
    for (let i = 0; i < posAttr.count; i++) posAttr.setXYZ(i, warp(posAttr.getX(i)), 0, warp(posAttr.getZ(i)));
    geo.computeBoundingSphere();

    this.mesh = new THREE.Mesh(geo, m);
    this.mesh.position.set(-1800,G.island?.seaY??SEA_Y,-1400);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 0;
    G.scene.add(this.mesh);
    this.spray = new SeaSpray(G, this.depthGrid);   // (v1.4.9: the waves bursting against the cliffs)
  }

  // Keep the high-resolution wave center snapped near the camera/drone (16 m steps avoid vertex swimming)
  update(camPos, dt = 0, cam = null) {
    if (!camPos) return;
    this.spray?.update(dt, cam);
    if(this.G.tiles&&this.G.island&&this.depthGrid.update(this.G.tiles,this.G.island,camPos.x,camPos.z)){this.depthTex.needsUpdate=true;this.depthOrigin.value.set(this.depthGrid.x,this.depthGrid.z);}
    const sx = Math.round(camPos.x / 16) * 16;
    const sz = Math.round(camPos.z / 16) * 16;
    if (this.mesh.position.x !== sx || this.mesh.position.z !== sz) {
      this.mesh.position.set(sx,this.G.island?.seaY??SEA_Y,sz);
    }
  }
}
