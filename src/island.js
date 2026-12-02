// Organic 360° island shoreline, sparkling coastal ocean, sandy beaches, rugged stony cliffs,
// and seamless procedural coastal ring tiles wrapping around the mapped Berkshire landmass.
import * as THREE from 'three/webgpu';
import {
  Fn, float, vec2, vec3, vec4, positionLocal, positionWorld, cameraPosition, texture,
  mix, smoothstep, clamp, max, pow, exp, sin, cos, dot, normalize, length, reflect,
} from 'three/tsl';
import { U, noiseTex, cloudShadow, skyColor } from './env.js';

export const SEA_Y = 12.0;
const TILE = 256, NT = 65, STEP = 4;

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

// Named sandy beaches & coastal coves around the 360° island for the Road Atlas, Minimap & Sat-Nav.
export const COASTAL_BEACHES = [
  { id: 'beach-sonning', kind: 'beach', name: 'Sonning Golden Sands', district: 'Sonning Bay Riviera', biome: 'sandy', x: -4285, z: -6075 },
  { id: 'beach-palmpoint', kind: 'beach', name: 'Palm Point Beach', district: 'Holyport Marina', biome: 'sandy', x: 10495, z: -8680 },
  { id: 'beach-sunset', kind: 'beach', name: 'Sunset Cove Beach', district: 'Theale Sunset Cove', biome: 'sandy', x: -15705, z: -1075 },
  { id: 'beach-coral', kind: 'beach', name: 'Coral Bay Sands', district: 'Shinfield Coral Bay', biome: 'sandy', x: -5024, z: 5600 },
  { id: 'beach-twyford', kind: 'beach', name: 'Twyford North Beach', district: 'Twyford Bay', biome: 'sandy', x: -120, z: -6080 },
  { id: 'beach-shurlock', kind: 'beach', name: 'Shurlock Bay Sands', district: 'North Bay', biome: 'sandy', x: 2100, z: -6080 },
  { id: 'beach-arborfield', kind: 'beach', name: 'Arborfield South Sands', district: 'Arborfield Bay', biome: 'sandy', x: -2680, z: 5640 },
  { id: 'beach-caversham', kind: 'beach', name: 'Caversham Shingle Cove', district: 'Caversham Crags', biome: 'rocky', x: -6860, z: -6130 },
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

const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (a, b, x) => { const t = clampN((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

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

    // Build a 3-tile-deep (768 m) coastal ring around the entire outer boundary so tall hills slope gracefully to sea level
    this.perimeter = [];
    for (const k of this.exists) {
      const [tx, tz] = k.split('_').map(Number);
      let isPerim = false;
      for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
        if (!dx && !dz) continue;
        const nk = `${tx + dx}_${tz + dz}`;
        if (!this.exists.has(nk)) {
          this.coastTiles.add(nk);
          if (Math.abs(dx) + Math.abs(dz) === 1) isPerim = true;
        }
      }
      if (isPerim) this.perimeter.push([tx, tz, k]);
    }
    // Index coastal sites by tile so coastal tiles build level resort pads cleanly
    this.sitesByTile = new Map();
    for (const s of COASTAL_SITES) {
      const tx0 = Math.floor((s.cx - s.padR - 40) / TILE), tx1 = Math.floor((s.cx + s.padR + 40) / TILE);
      const tz0 = Math.floor((s.cz - s.padR - 40) / TILE), tz1 = Math.floor((s.cz + s.padR + 40) / TILE);
      for (let tx = tx0; tx <= tx1; tx++) for (let tz = tz0; tz <= tz1; tz++) {
        const k = `${tx}_${tz}`;
        let list = this.sitesByTile.get(k); if (!list) this.sitesByTile.set(k, list = []);
        list.push(s);
      }
    }
    // Index coastal river mouths (from coast_edges.json) so rivers flow smoothly into the sea instead of stopping abruptly
    this.riverMouths = coastEdges?.riverMouths || [];
    this.mouthsByTile = new Map();
    for (const m of this.riverMouths) {
      const reach = 420;
      const x0 = Math.min(m.x, m.x + m.nx * reach) - m.hw - 80;
      const x1 = Math.max(m.x, m.x + m.nx * reach) + m.hw + 80;
      const z0 = Math.min(m.z, m.z + m.nz * reach) - m.hw - 80;
      const z1 = Math.max(m.z, m.z + m.nz * reach) + m.hw + 80;
      for (let tx = Math.floor(x0 / TILE); tx <= Math.floor(x1 / TILE); tx++)
        for (let tz = Math.floor(z0 / TILE); tz <= Math.floor(z1 / TILE); tz++) {
          const k = `${tx}_${tz}`;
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

  // Exact distance (in metres) from world (x, z) to the nearest mapped land tile boundary,
  // plus the closest boundary point's interpolated elevation from coast_edges.json.
  sampleBoundary(x, z) {
    const tx0 = Math.floor(x / TILE), tz0 = Math.floor(z / TILE);
    if (this.hasLand(tx0, tz0)) return { dist: 0, edgeY: this.seaY + 25, nx: 0, nz: 0 };
    let bestD2 = 1e18, bestY = 42, bestNx = 0, bestNz = 0;
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
      const tx = tx0 + dx, tz = tz0 + dz;
      if (!this.hasLand(tx, tz)) continue;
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

  // Classify a coastal point: organic shoreline width + rocky vs sandy beach biome + river estuaries.
  // Returns { y, lc, sandy, rocky, shoreDist, resortBlend, padY, riverWaterY, riverCh }
  sampleCoast(x, z, nearSites = null, nearMouths = null) {
    const b = this.sampleBoundary(x, z);
    const d = b.dist;
    const n = coastFbm(x, z);
    const fine = vnoise2(x * 0.018 + 31, z * 0.018 - 17);
    const crag = 1 - Math.abs(vnoise2(x * 0.011 - 9.4, z * 0.011 + 21.7) * 2 - 1); // ridged craggy headland noise

    // Wide organic coastline (230 m .. 460 m, expanding further on tall inland hills so there are ZERO sudden drop-offs!)
    const hillExtra = Math.max(0, b.edgeY - 35) * 2.6;
    let width = 230 + hillExtra + n * 190 + (fine - 0.5) * 32;
    // Check if near one of our coastal resorts — push shoreline gently outward so there's a gorgeous beach/terrace
    let resortBlend = 0, padY = b.edgeY, forcedBiome = null;
    const sites = nearSites || COASTAL_SITES;
    for (let i = 0; i < sites.length; i++) {
      const s = sites[i];
      const sd = Math.hypot(x - s.cx, z - s.cz);
      if (sd < s.padR + 90) {
        const w = 1 - smooth(s.padR * 0.72, s.padR + 42, sd);
        if (w > resortBlend) {
          resortBlend = w;
          // Anchor the resort pad at the road-side boundary height (clamped comfortably above sea level)
          if (s._padY == null) s._padY = Math.max(this.seaY + 6.5, this.sampleBoundary(s.cx, s.cz).edgeY - 1.5);
          padY = s._padY;
          forcedBiome = s.biome;
        }
        width = Math.max(width, 285 + n * 85);
      }
    }

    // Rugged rocky coastline on tall headlands (> 44 m) and rocky noise zones; wide golden sandy beaches elsewhere
    const elevRocky = smooth(42, 64, b.edgeY);
    const noiseRocky = smooth(0.38, 0.65, vnoise2(x * 0.00055 + 7.2, z * 0.00055 - 3.9));
    let rocky = clampN(elevRocky * 0.75 + noiseRocky * 0.52, 0, 1);
    if (forcedBiome === 'sandy') rocky *= (1 - resortBlend * 0.92);
    else if (forcedBiome === 'rocky') rocky = Math.max(rocky, resortBlend * 0.92);
    const sandy = 1 - rocky;

    // Normalized progress from mapped tile edge (0) to waterline (1) and offshore seabed (> 1)
    const u = d / Math.max(120, width);
    let y;
    if (u <= 0) {
      y = b.edgeY;
    } else if (u < 1.0) {
      // C1-smooth S-curve from u=0 (strictly ZERO vertical drop-off at the mapped road/land border!):
      // Sandy coasts roll gently down into a wide flat golden beach; rocky coasts form dramatic terraced craggy headlands.
      const sandyDrop = smooth(0.0, 0.84, u) * 0.88 + smooth(0.75, 1.0, u) * 0.12;
      const cliffDrop = smooth(0.18, 0.94, u);
      const drop = sandyDrop * sandy + cliffDrop * rocky;
      // Rugged terraced limestone cliff strata & crags on rocky coasts; soft wind-sculpted dunes on sandy beaches
      const strata = rocky * (Math.sin(u * 22 + fine * 4.5) * 1.15 + (crag - 0.5) * 4.8) * smooth(0.14, 0.36, u) * (1 - smooth(0.84, 1.0, u));
      const dunes = sandy * (fine - 0.5) * 1.3 * smooth(0.18, 0.45, u) * (1 - smooth(0.74, 0.98, u));
      y = b.edgeY + (this.seaY - b.edgeY) * drop + strata + dunes;
      // Guarantee dry beach/headland never dips below sea level inland of the shoreline (zero water-above-beach lines)
      y = Math.max(y, this.seaY + (1 - u) * 0.65 + 0.16);
    } else {
      // Offshore seabed sloping smoothly into deep turquoise/sapphire water (always strictly below SEA_Y)
      const off = u - 1.0;
      const bedDepth = (2.4 + rocky * 3.8) * Math.min(2.0, off * 2.2) + (fine - 0.5) * 0.6;
      y = Math.min(this.seaY - bedDepth, this.seaY - 0.18 - off * 2.0);
    }

    // Blend level coastal promenade pad around resort hotels & restaurants (leaving exact edge d < 6 m stitched!)
    if (resortBlend > 0.001 && d > 0) {
      const edgeSafe = smooth(0, 14, d);
      const k = resortBlend * edgeSafe;
      y = y + (padY - y) * k;
    }

    // River-mouth estuaries: carve a smooth channel from any cut-off river edge down to the sea
    let riverCh = 0, riverWaterY = null;
    const mouths = nearMouths || this.mouthsByTile.get(`${Math.floor(x / TILE)}_${Math.floor(z / TILE)}`);
    if (mouths && mouths.length && resortBlend < 0.35) {
      for (let i = 0; i < mouths.length; i++) {
        const m = mouths[i];
        const dx = x - m.x, dz = z - m.z;
        const along = dx * m.nx + dz * m.nz;
        if (along < -6 || along > width + 80) continue;
        const across = Math.abs(-dx * m.nz + dz * m.nx);
        const ehw = m.hw + Math.max(0, along) * 0.14;
        if (across > ehw + 20) continue;
        const ch = (1 - smooth(ehw * 0.72, ehw + 14, across)) * (1 - smooth(width + 20, width + 80, along));
        if (ch <= 0.001) continue;
        const bankCap = Math.max(this.seaY, y - 0.06);
        const wy = Math.min(bankCap, m.wy + (this.seaY - m.wy) * smooth(0, 0.92, clampN(u, 0, 1)));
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
    // 0 grass, 4 water, 12 plaza (coastal promenade), 18 brown/rock cliff, 19 golden sand
    let lc = 0;
    if (y < this.seaY - 0.15 || riverCh > 0.42) lc = 4;
    else if (riverCh > 0.15) lc = 19; // sandy/shingle river estuary bank
    else if (resortBlend > 0.55 && y > this.seaY + 2.0) lc = 12; // limestone resort promenade!
    else if (rocky > 0.52) {
      lc = y < this.seaY + 2.2 ? 19 : (u > 0.28 ? 18 : 0); // stony shingle cove & rugged rocky headland
    } else {
      // Wide golden sandy beach below +10 m above sea or past u > 0.36
      lc = (u > 0.34 || y < this.seaY + 8.5) ? 19 : 0;
    }
    return { y, lc, sandy, rocky, shoreDist: (1 - u) * width, resortBlend, padY, edgeY: b.edgeY, u, riverWaterY, riverCh };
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
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
      const wx = ox + i * 2 + 1, wz = oz + j * 2 + 1;
      lc[j * 128 + i] = this.sampleCoast(wx, wz, nearSites, nearMouths).lc;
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

      // Scatter organic boulders & sea stacks on rocky coasts, umbrellas & palms on sandy beaches
      for (let gz = 16; gz < TILE - 12; gz += 24) for (let gx = 16; gx < TILE - 12; gx += 24) {
        const r1 = h2(ix * 31 + gx, iz * 47 + gz);
        const r2 = h2(ix * 73 + gx + 5, iz * 19 + gz + 11);
        const lx = gx + (r1 - 0.5) * 14, lz = gz + (r2 - 0.5) * 14;
        const wx = ox + lx, wz = oz + lz;
        const s = this.sampleCoast(wx, wz, nearSites, nearMouths);
        // Keep resort building footprints and river estuary channels clean
        if (s.resortBlend > 0.58 || s.riverCh > 0.15) continue;

        if (s.rocky > 0.5) {
          // Rugged coastal boulders along cliffs & sea stacks just offshore!
          if (s.y > this.seaY - 2.6 && s.y < this.seaY + 26 && r1 < 0.62) {
            const bw = 2.4 + r2 * 5.2, bh = (s.y < this.seaY ? 3.5 : 1.4) + r1 * 4.2, bd = 2.0 + h2(gx, gz) * 4.5;
            addBox(lx, s.y + bh * 0.32, lz, bw, bh, bd, r2 * Math.PI, 0); // weathered limestone rock
            if (r2 > 0.55) addBox(lx + bw * 0.35, s.y + bh * 0.18, lz - bd * 0.25, bw * 0.65, bh * 0.6, bd * 0.7, r1 * Math.PI, 0);
          }
        } else {
          // Golden sandy beach: colorful sun umbrellas & loungers on flat beach strip
          if (s.y > this.seaY + 0.8 && s.y < this.seaY + 4.8 && r1 < 0.32) {
            const colId = r2 < 0.33 ? 11 : r2 < 0.66 ? 13 : 20; // coastal blue / coral red / sun yellow
            addBox(lx, s.y + 1.15, lz, 0.1, 2.3, 0.1, 0, 16); // timber pole
            addBox(lx, s.y + 2.32, lz, 2.4, 0.16, 2.4, r2 * 1.5, colId); // sun canopy
            addBox(lx + 1.1, s.y + 0.28, lz + 0.3, 0.75, 0.24, 1.9, r2 * 0.4, 21); // white sun lounger
          }
          // Coastal pines & palms along the grassy/dune edge behind the beach
          if (s.y > this.seaY + 3.0 && s.y < this.seaY + 22 && r1 > 0.62 && s.resortBlend < 0.4) {
            trees.push(lx, s.y, lz, 3 + 90); // tall coastal pine/palm silhouette
          }
        }
      }
    }

    return {
      key, lod, ix, iz, ox, oz, hmin,
      heights: H,
      lc,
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
    const p = positionWorld, t = U.t;
    const wd = normalize(U.wind.add(vec2(0.45, 0.28)));

    // 3 directional rolling ocean swell trains for real 3D vertex wave motion (attenuated smoothly at distance)
    const camD = length(p.xz.sub(cameraPosition.xz));
    const waveFade = float(1).sub(smoothstep(420, 2600, camD));
    const swellAmp = float(0.42).add(U.rain.mul(0.28)).mul(waveFade);
    const ph1 = dot(p.xz, vec2(0.085, 0.052)).add(t.mul(1.65));
    const ph2 = dot(p.xz, vec2(-0.048, 0.105)).add(t.mul(2.15));
    const ph3 = dot(p.xz, vec2(0.16, -0.11)).add(t.mul(2.85));
    const w1 = sin(ph1).mul(0.55);
    const w2 = sin(ph2).mul(0.30);
    const w3 = sin(ph3).mul(0.15);
    const waveY = w1.add(w2).add(w3).mul(swellAmp);
    m.positionNode = vec3(positionLocal.x, positionLocal.y.add(waveY), positionLocal.z);

    // Analytic wave slope + high-frequency wind-ripple normal perturbation for crisp ocean reflections & foam crests
    const nz = (q, sc) => texture(noiseTex, q.mul(sc));
    const hf = Fn(([q]) => {
      const a = nz(q.add(wd.mul(t.mul(0.95))), 1 / 26).r;
      const b = nz(q.add(vec2(t.mul(-0.52), t.mul(0.70))), 1 / 10).r;
      const c = nz(q.add(wd.mul(t.mul(1.85))), 1 / 3.4).r;
      return a.mul(0.50).add(b.mul(0.32)).add(c.mul(0.18));
    });
    const e = 0.75, h0 = hf(p.xz), hx = hf(p.xz.add(vec2(e, 0))), hz = hf(p.xz.add(vec2(0, e)));
    const amp = float(1.10).add(U.rain.mul(0.40));
    const sdx = cos(ph1).mul(0.085 * 0.55).add(cos(ph2).mul(-0.048 * 0.30)).add(cos(ph3).mul(0.16 * 0.15)).mul(swellAmp).mul(2.6);
    const sdz = cos(ph1).mul(0.052 * 0.55).add(cos(ph2).mul(0.105 * 0.30)).add(cos(ph3).mul(-0.11 * 0.15)).mul(swellAmp).mul(2.6);
    const gx = hx.sub(h0).div(e).mul(amp).add(sdx), gz = hz.sub(h0).div(e).mul(amp).add(sdz);
    const n = normalize(vec3(gx.negate(), 1, gz.negate()));
    const v = normalize(cameraPosition.sub(p));
    const fres = pow(float(1).sub(max(dot(n, v), 0)), 4.2).mul(0.88).add(0.06);

    // Distance from island centre (~-1800, -1400): bright turquoise coastal shallows transitioning to deep rich azure offshore
    const rad = length(p.xz.sub(vec2(-1800, -1400)));
    const offshore = smoothstep(5200, 12800, rad);
    const shallowCol = vec3(0.05, 0.38, 0.46);
    const deepCol = vec3(0.012, 0.10, 0.24);
    const body = mix(shallowCol, deepCol, offshore);

    // Animated foam whitecaps on wave crests + fine chop shimmer
    const swellCrest = smoothstep(0.32, 0.85, w1.add(w2)).mul(waveFade).mul(0.32);
    const foamNoise = smoothstep(0.62, 0.84, h0).mul(0.36);
    const crest = clamp(swellCrest.add(foamNoise), 0, 0.55);
    const day = float(1).sub(U.night.mul(0.85));
    const lit = vec3(U.sunCol).mul(max(U.sunDir.y, 0).mul(0.95)).mul(float(1).sub(U.cover.mul(0.5))).add(skyColor(vec3(0, 1, 0)).mul(0.65)).mul(day).add(0.03);
    const bodyLit = mix(body, vec3(0.88, 0.94, 0.98), crest).mul(lit).mul(cloudShadow(p));

    const r = reflect(v.negate(), n);
    const sky = skyColor(r).mul(float(1).sub(U.night.mul(0.75)));
    const glint = pow(max(dot(r, U.sunDir), 0), 420).mul(18).add(pow(max(dot(r, U.sunDir), 0), 58).mul(0.52))
      .mul(vec3(U.sunCol)).mul(float(1).sub(U.night)).mul(float(1).sub(U.cover.mul(0.8)));

    // Smooth atmospheric blend into the horizon sky
    const fogK = float(1).sub(exp(camD.mul(U.fogDensity.add(0.00014)).negate()));
    const waterCol = bodyLit.mul(float(1).sub(fres)).add(sky.mul(fres)).add(glint);
    const finalCol = mix(waterCol, U.horizon, clamp(fogK, 0, 0.90));
    m.colorNode = vec4(finalCol, float(0.97));

    // Radially-warped 112x112 grid: dense (~3.5 m) near camera for real 3D wave geometry, expanding to ±34 km at edges
    const SEG = 112, HALF = 34000;
    const geo = new THREE.PlaneGeometry(2, 2, SEG, SEG);
    geo.rotateX(-Math.PI / 2);
    const posAttr = geo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const ux = posAttr.getX(i), uz = posAttr.getZ(i);
      const sx = Math.sign(ux) * Math.pow(Math.abs(ux), 2.35) * HALF;
      const sz = Math.sign(uz) * Math.pow(Math.abs(uz), 2.35) * HALF;
      posAttr.setXYZ(i, sx, 0, sz);
    }
    geo.computeBoundingSphere();

    this.mesh = new THREE.Mesh(geo, m);
    this.mesh.position.set(-1800, SEA_Y, -1400);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 0;
    G.scene.add(this.mesh);
  }

  // Keep the high-resolution wave center snapped near the camera/drone (16 m steps avoid vertex swimming)
  update(camPos) {
    if (!camPos) return;
    const sx = Math.round(camPos.x / 16) * 16;
    const sz = Math.round(camPos.z / 16) * 16;
    if (this.mesh.position.x !== sx || this.mesh.position.z !== sz) {
      this.mesh.position.set(sx, SEA_Y, sz);
    }
  }
}
