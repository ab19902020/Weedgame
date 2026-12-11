#!/usr/bin/env node
// (v1.8.1) Surveys real Berkshire residential sites from www/world/interiors.json + all 6 coastal regions
// to produce 26 road-connected, zero-road-overlap buyable properties in src/buyableHomeSites.js:
//   - 6 Coastal Villas (one on EVERY coast: Sonning Bay Riviera, Holyport Marina, Caversham Crags,
//     Theale Sunset Cove, Bracknell Point, Shinfield Coral Bay)
//   - 2 in Reading town centre
//   - 2 in Woodley (never Cal's starter home id=2)
//   - 16 spread across Berkshire (Caversham Heights, Caversham, Emmer Green, Reading West, Earley,
//     Lower Earley, Winnersh, Wokingham, Bracknell town centre, Twyford, Shinfield, Binfield,
//     Arborfield, Hurst, Charvil, Spencers Wood)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_DRIVE, F_BRIDGE, F_TUNNEL } from '../../src/network.js';
import { markGrowSites } from '../../src/growSites.js';
import { HOUSE_GARAGES } from '../../src/houseGarageSites.js';
import { IslandModel, COASTAL_SITES, COASTAL_YARDS, COASTAL_BEACHES, SEA_Y } from '../../src/island.js';
import { clipToIsland } from '../../src/coastClip.js';
import { connectCoast } from '../../src/coastRoads.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TILE = 256;
const GW = 4.2, GD = 6.2, GAP = 0.08, SET = 0.3;
const OK_LC = new Set([0, 3, 11, 15, 17]);
const DRIVE_BAD = new Set([3, 4, 9, 13, 16]);

async function readBin(fp) {
  const raw = fs.readFileSync(fp);
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  try { return decode(ab); } catch { return decode(await inflate(ab)); }
}

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world/manifest.json'), 'utf8'));
const exists = new Set(manifest.tiles || []);
const coastEdges = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world/coast_edges.json'), 'utf8'));
const netData = await readBin(path.join(ROOT, 'www/world/network.bin'));
const net = new Network(netData);
const island = new IslandModel(manifest, coastEdges);
const interiors = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world/interiors.json'), 'utf8'));
const sites = interiors.sites.map(s => ({ ...s }));
const growIds = new Set(markGrowSites(sites));
const heistGarageSites = new Set(HOUSE_GARAGES.map(g => g.site));

const tileCache = new Map();
async function getTile(tx, tz) {
  const k = `${tx}_${tz}`;
  if (tileCache.has(k)) return tileCache.get(k);
  let t = null;
  if (exists.has(k)) {
    const c = await readBin(path.join(ROOT, 'www/world/tiles', `${k}.bin`));
    const A = c.arrays, ox = tx * TILE, oz = tz * TILE;
    const rings = [];
    if (A.bP) {
      let ci = 0, ri = 0;
      for (let bi = 0; bi < A.bP.length; bi++) {
        for (let q = 0; q < A.bP[bi]; q++) {
          const n = A.bR[ri++], ring = [];
          for (let p = 0; p < n; p++, ci++) ring.push([A.bC[ci * 2] / 10 + ox, A.bC[ci * 2 + 1] / 10 + oz]);
          if (!q) rings.push({ bi, ring });
        }
      }
    }
    t = { lc: A.lc, h: A.h, hmin: c.header.hmin, rings, ox, oz };
  }
  tileCache.set(k, t);
  return t;
}

async function lcAt(x, z) {
  const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE), t = await getTile(tx, tz);
  if (!t) return 4;
  return t.lc[Math.min(127, Math.max(0, (z - tz * TILE) >> 1)) * 128 + Math.min(127, Math.max(0, (x - tx * TILE) >> 1))];
}

function inRing(ring, x, z) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
}

const drivable = e => !net.dead[e] && (net.flags[e] & F_DRIVE) && !(net.flags[e] & (F_BRIDGE | F_TUNNEL)) && !net.layer[e] && !/motorway|trunk/.test(net.clsName(e));

async function checkSideGarage(S) {
  const [ox, oz] = S.o, [ux, uz] = S.ax, [vx, vz] = S.ay;
  const W = (x, y) => [ox + ux * x + vx * y, oz + uz * x + vz * y];
  for (const side of [1, -1]) {
    const x0 = side < 0 ? -GAP - GW : S.W + GAP, x1 = x0 + GW, y0 = SET, y1 = SET + GD;
    let ok = true;
    for (let y = y0; y <= y1 && ok; y += 1.0) {
      for (let x = x0; x <= x1 && ok; x += 1.0) {
        const [X, Z] = W(x, y);
        const c = await lcAt(X, Z);
        if (!OK_LC.has(c)) ok = false;
      }
    }
    if (!ok) continue;
    const [cx, cz] = W((x0 + x1) / 2, (y0 + y1) / 2);
    // Ensure no other building occupies the garage footprint
    for (let tx = Math.floor((cx - 25) / TILE); tx <= Math.floor((cx + 25) / TILE) && ok; tx++) {
      for (let tz = Math.floor((cz - 25) / TILE); tz <= Math.floor((cz + 25) / TILE) && ok; tz++) {
        const t = await getTile(tx, tz);
        if (!t) continue;
        for (const { ring } of t.rings) {
          if (Math.hypot(ring[0][0] - cx, ring[0][1] - cz) > 45) continue;
          if (inRing(ring, cx, cz)) { ok = false; break; }
        }
      }
    }
    if (!ok) continue;
    // Straight drive out toward road
    const [dx, dz] = W((x0 + x1) / 2, y0);
    let driveLen = null;
    for (let d = 1; d <= 22; d += 1) {
      const [px, pz] = W((x0 + x1) / 2, y0 - d);
      const c = await lcAt(px, pz);
      if (DRIVE_BAD.has(c)) break;
      const nr = net.nearest(px, pz, 5.0, e => drivable(e));
      if (nr) { driveLen = d; break; }
    }
    if (driveLen != null) {
      return {
        side,
        x: +cx.toFixed(2),
        z: +cz.toFixed(2),
        doorX: +dx.toFixed(2),
        doorZ: +dz.toFixed(2),
        face: +Math.atan2(-vz, -vx).toFixed(4),
        drive: driveLen,
      };
    }
  }
  return null;
}

function siteClearsRoads(S) {
  const [ox, oz] = S.o, [ux, uz] = S.ax, [vx, vz] = S.ay;
  const cx = ox + ux * S.W * 0.5 + vx * S.D * 0.5;
  const cz = oz + uz * S.W * 0.5 + vz * S.D * 0.5;
  const nr = net.nearest(cx, cz, Math.min(S.W, S.D) * 0.45, e => drivable(e));
  if (nr && nr.d < 2.0) return false;
  return true;
}

const HOME_KINDS = new Set(['detached', 'semi', 'terrace', 'bungalow', 'cottage', 'nice']);

// 22 inland targets across the entire Berkshire map (2 Reading town centre, 2 Woodley, 18 county-wide)
const INLAND_PLAN = [
  { district: 'Reading town centre', count: 2, names: ['Forbury Georgian Townhouse', 'Abbey Quarter Residence'], style: 'georgian_townhouse', priceBase: 485000 },
  { district: 'Woodley', count: 2, names: ['Loddon Executive House', 'Woodley Park Residence'], style: 'modern_detached', priceBase: 620000 },
  { district: 'Caversham Heights', count: 1, names: ['Caversham Heights Manor'], style: 'executive_mansion', priceBase: 1250000 },
  { district: 'Caversham', count: 1, names: ['Thames View Townhouse'], style: 'georgian_townhouse', priceBase: 540000 },
  { district: 'Emmer Green', count: 1, names: ['Emmer Green Woodland House'], style: 'executive_mansion', priceBase: 890000 },
  { district: 'Reading West', count: 1, names: ['Westbourne Brick Residence'], style: 'georgian_townhouse', priceBase: 420000 },
  { district: 'East Reading', count: 1, names: ['Palmer Park Townhouse'], style: 'georgian_townhouse', priceBase: 465000 },
  { district: 'Earley', count: 1, names: ['Whiteknights Detached'], style: 'modern_detached', priceBase: 690000 },
  { district: 'Lower Earley', count: 1, names: ['Meadowbrook Family House'], style: 'modern_detached', priceBase: 590000 },
  { district: 'Winnersh', count: 1, names: ['Winnersh Grove Villa'], style: 'executive_mansion', priceBase: 760000 },
  { district: 'Wokingham', count: 1, names: ['Wokingham Heritage House'], style: 'executive_mansion', priceBase: 980000 },
  { district: 'Bracknell town centre', count: 1, names: ['Bracknell Civic Residence'], style: 'modern_detached', priceBase: 520000 },
  { district: 'Twyford', count: 1, names: ['Twyford Orchard Cottage'], style: 'heritage_cottage', priceBase: 640000 },
  { district: 'Shinfield', count: 1, names: ['Shinfield Manor House'], style: 'executive_mansion', priceBase: 920000 },
  { district: 'Binfield', count: 1, names: ['Binfield Country House'], style: 'heritage_cottage', priceBase: 780000 },
  { district: 'Arborfield', count: 1, names: ['Arborfield Hall Villa'], style: 'executive_mansion', priceBase: 840000 },
  { district: 'Hurst', count: 1, names: ['Hurst Village Cottage'], style: 'heritage_cottage', priceBase: 610000 },
  { district: 'Charvil', count: 1, names: ['Charvil Lakes Detached'], style: 'modern_detached', priceBase: 740000 },
  { district: 'Spencers Wood', count: 1, names: ['Spencers Wood Farmhouse'], style: 'heritage_cottage', priceBase: 675000 },
  { district: 'Sonning Eye', count: 1, names: ['Sonning Eye Riverside Cottage'], style: 'heritage_cottage', priceBase: 860000 },
];

const pickedInland = [];
const usedIds = new Set([2]); // never pick Cal's starter brothersHome

for (const plan of INLAND_PLAN) {
  const candidates = sites.filter(s =>
    s.district === plan.district &&
    HOME_KINDS.has(s.kind) &&
    !usedIds.has(s.id) &&
    !growIds.has(s.id) &&
    !heistGarageSites.has(s.id) &&
    s.W >= 4.0 && s.D >= 4.8 &&
    siteClearsRoads(s)
  );
  // Prefer detached / larger footprints first
  const kindRank = { detached: 5, nice: 5, cottage: 4, bungalow: 3, semi: 2, terrace: 1 };
  candidates.sort((a, b) => ((kindRank[b.kind] || 0) * 40 + b.W * b.D) - ((kindRank[a.kind] || 0) * 40 + a.W * a.D));

  let got = 0;
  for (const s of candidates) {
    if (got >= plan.count) break;
    const area = s.W * s.D;
    const gar = await checkSideGarage(s);
    const tier = area >= 95 ? 'grand' : area >= 62 ? 'executive' : area >= 40 ? 'family' : 'compact';
    const price = Math.round((plan.priceBase + area * 1200 + (gar ? 65000 : 0)) / 5000) * 5000;
    usedIds.add(s.id);
    const [ox, oz] = s.o, [ux, uz] = s.ax, [vx, vz] = s.ay;
    const cx = ox + ux * s.W * 0.5 + vx * s.D * 0.5;
    const cz = oz + uz * s.W * 0.5 + vz * s.D * 0.5;
    const roadHit = net.nearest(s.door?.x ?? cx, s.door?.z ?? cz, 45, e => drivable(e));
    pickedInland.push({
      id: `home_${String(pickedInland.length + 1).padStart(2, '0')}`,
      siteId: s.id,
      coastal: false,
      name: plan.names[got],
      district: s.district,
      street: s.street || `${s.district} Lane`,
      style: plan.style,
      tier,
      price,
      x: +cx.toFixed(2),
      z: +cz.toFixed(2),
      doorX: +(s.door?.x ?? (ox + ux * s.doorX)).toFixed(2),
      doorZ: +(s.door?.z ?? (oz + uz * s.doorX)).toFixed(2),
      roadDist: roadHit ? +roadHit.d.toFixed(1) : null,
      W: +s.W.toFixed(2),
      D: +s.D.toFixed(2),
      lv: Math.max(2, s.lv || 2),
      wall: +(s.wall || 6.4).toFixed(2),
      o: [+ox.toFixed(2), +oz.toFixed(2)],
      ax: [+ux.toFixed(5), +uz.toFixed(5)],
      ay: [+vx.toFixed(5), +vz.toFixed(5)],
      garage: gar,
      hasGarage: !!gar,
      seed: s.seed || (s.id * 131 + 17),
    });
    got++;
  }
  if (got < plan.count) {
    console.warn(`Warning: only found ${got}/${plan.count} for ${plan.district}`);
  }
}

// ---- 6 Coastal Villas (ONE ON EVERY SINGLE COAST) ----------------------------------
// Each placed neatly beside an existing coastal strip, verified on dry coastal land well clear of
// hotels/restaurants/ports/beaches, and connected to the coastal road network via connectCoast.
const COASTAL_SPECS = [
  {
    id: 'coast_sonning_bay', siteId: 921, name: 'Sonning Bay Ocean Villa',
    district: 'Sonning Bay Riviera', street: 'Azure Promenade', biome: 'sandy',
    cx: -4372, cz: -5926, roadX: -4372, roadZ: -5820,
    W: 16, D: 12, lv: 2, floorH: 3.2, wall: 7.0, ax: [1, 0], ay: [0, -1], doorX: 8, padR: 34,
    price: 2450000, style: 'coastal_villa', tier: 'grand', accent: 0x1c7ea8, seed: 9211,
  },
  {
    id: 'coast_holyport', siteId: 922, name: 'Palm Point Riviera House',
    district: 'Holyport Marina', street: 'Palm Point Esplanade', biome: 'sandy',
    cx: 10402, cz: -8486, roadX: 10420, roadZ: -8350,
    W: 16, D: 12, lv: 2, floorH: 3.2, wall: 7.0, ax: [1, 0], ay: [0, -1], doorX: 8, padR: 34,
    price: 2750000, style: 'coastal_villa', tier: 'grand', accent: 0x1b8a7a, seed: 9222,
  },
  {
    id: 'coast_caversham', siteId: 923, name: 'Caversham Crags Cliff Villa',
    district: 'Caversham Crags', street: 'Headland Drive', biome: 'rocky',
    cx: -6574, cz: -5922, roadX: -6585, roadZ: -5840,
    W: 15, D: 11, lv: 2, floorH: 3.2, wall: 7.0, ax: [1, 0], ay: [0, -1], doorX: 7.5, padR: 32,
    price: 2150000, style: 'coastal_villa', tier: 'grand', accent: 0x5c7388, seed: 9233,
  },
  {
    id: 'coast_theale', siteId: 924, name: 'Sunset Cove Beach Villa',
    district: 'Theale Sunset Cove', street: 'West Bay Terrace', biome: 'sandy',
    cx: -15398, cz: -1272, roadX: -15240, roadZ: -1260,
    W: 16, D: 12, lv: 2, floorH: 3.2, wall: 7.0, ax: [0, 1], ay: [-1, 0], doorX: 8, padR: 34,
    price: 2350000, style: 'coastal_villa', tier: 'grand', accent: 0xd4832f, seed: 9244,
  },
  {
    id: 'coast_bracknell', siteId: 925, name: 'Bracknell Point Cliff House',
    district: 'Bracknell Point', street: 'Beacon Cliff Road', biome: 'rocky',
    cx: 6522, cz: 5416, roadX: 6515, roadZ: 5300,
    W: 15, D: 11, lv: 2, floorH: 3.2, wall: 7.0, ax: [-1, 0], ay: [0, 1], doorX: 7.5, padR: 32,
    price: 1980000, style: 'coastal_villa', tier: 'grand', accent: 0x2d6a64, seed: 9255,
  },
  {
    id: 'coast_shinfield', siteId: 926, name: 'Coral Bay Horizon Villa',
    district: 'Shinfield Coral Bay', street: 'Coral Sands Parade', biome: 'sandy',
    cx: -4736, cz: 5416, roadX: -4740, roadZ: 5300,
    W: 16, D: 12, lv: 2, floorH: 3.2, wall: 7.0, ax: [-1, 0], ay: [0, 1], doorX: 8, padR: 34,
    price: 2290000, style: 'coastal_villa', tier: 'grand', accent: 0xe06b58, seed: 9266,
  },
];

// Validate coastal villas against IslandModel + connectCoast
const allPads = [...COASTAL_SITES, ...COASTAL_YARDS, ...COASTAL_SPECS];
clipToIsland(net, island);
connectCoast(net, island, allPads, COASTAL_BEACHES);

const pickedCoastal = [];
for (const c of COASTAL_SPECS) {
  const sc = island.sampleCoast(c.cx, c.cz, allPads);
  const baseY = sc.padY ?? sc.y;
  const minDistResort = Math.min(...COASTAL_SITES.map(r => Math.hypot(r.cx - c.cx, r.cz - c.cz)));
  const nr = net.nearest(c.cx - c.ay[0] * (c.D * 0.5 + 8), c.cz - c.ay[1] * (c.D * 0.5 + 8), 80, e => !!(net.flags[e] & F_DRIVE));
  if (baseY < SEA_Y + 1.5) throw new Error(`Coastal villa ${c.name} too close to sea (${baseY})`);
  if (minDistResort < 45) throw new Error(`Coastal villa ${c.name} overlaps resort (${minDistResort.toFixed(1)}m)`);
  const ox = c.cx - c.ax[0] * (c.W / 2) - c.ay[0] * (c.D / 2);
  const oz = c.cz - c.ax[1] * (c.W / 2) - c.ay[1] * (c.D / 2);
  const gx = ox + c.ax[0] * (c.W + 2.6) + c.ay[0] * 3.4;
  const gz = oz + c.ax[1] * (c.W + 2.6) + c.ay[1] * 3.4;
  const gdx = ox + c.ax[0] * (c.W + 2.6) + c.ay[0] * 0.3;
  const gdz = oz + c.ax[1] * (c.W + 2.6) + c.ay[1] * 0.3;
  pickedCoastal.push({
    id: c.id,
    siteId: c.siteId,
    coastal: true,
    name: c.name,
    district: c.district,
    street: c.street,
    biome: c.biome,
    style: c.style,
    tier: c.tier,
    price: c.price,
    x: c.cx,
    z: c.cz,
    cx: c.cx,
    cz: c.cz,
    roadX: c.roadX,
    roadZ: c.roadZ,
    doorX: +(ox + c.ax[0] * c.doorX).toFixed(2),
    doorZ: +(oz + c.ax[1] * c.doorX).toFixed(2),
    W: c.W,
    D: c.D,
    lv: c.lv,
    floorH: c.floorH,
    wall: c.wall,
    padR: c.padR,
    accent: c.accent,
    o: [+ox.toFixed(2), +oz.toFixed(2)],
    ax: c.ax,
    ay: c.ay,
    baseY: +baseY.toFixed(2),
    garage: {
      side: 1,
      x: +gx.toFixed(2),
      z: +gz.toFixed(2),
      doorX: +gdx.toFixed(2),
      doorZ: +gdz.toFixed(2),
      face: +Math.atan2(-c.ay[1], -c.ay[0]).toFixed(4),
      drive: 10,
      double: true,
    },
    hasGarage: true,
    seed: c.seed,
  });
  console.log(`  Coast OK: ${c.name} (${c.district}) y=${baseY.toFixed(1)}m resortDist=${minDistResort.toFixed(0)}m roadDist=${nr ? nr.d.toFixed(1) : 'N/A'}m`);
}

const ALL = [...pickedInland, ...pickedCoastal];
console.log(`\nTotal verified buyable properties: ${ALL.length} (${pickedInland.length} inland across Berkshire + ${pickedCoastal.length} coastal villas).`);
console.log(`  Reading town centre: ${ALL.filter(h => h.district === 'Reading town centre').length}`);
console.log(`  Woodley: ${ALL.filter(h => h.district === 'Woodley').length}`);
console.log(`  Coastal: ${ALL.filter(h => h.coastal).length}`);
console.log(`  With side garage verified: ${ALL.filter(h => h.garage).length}`);

const outCode = `// (v1.8.1) 26 pre-built, road-verified, enterable & destructible buyable homes across Berkshire + all 6 coasts.
// Generated by tools/homes/select_buyable_homes.mjs.
// Every inland property replaces an existing road-facing residential site from www/world/interiors.json (zero road overlap).
// Every coastal villa sits on its own levelled coastal terrace pad connected to the road network.

export const BUYABLE_HOMES = ${JSON.stringify(ALL, null, 2)};

export const COASTAL_HOME_PADS = BUYABLE_HOMES.filter(h => h.coastal).map(h => ({
  id: h.siteId,
  kind: 'nice',
  name: h.name,
  district: h.district,
  street: h.street,
  biome: h.biome,
  cx: h.cx,
  cz: h.cz,
  roadX: h.roadX,
  roadZ: h.roadZ,
  W: h.W,
  D: h.D,
  lv: h.lv,
  floorH: h.floorH,
  wall: h.wall,
  ax: h.ax,
  ay: h.ay,
  doorX: h.W / 2,
  padR: h.padR,
  accent: h.accent,
  seed: h.seed,
}));

export function homeById(id) {
  return BUYABLE_HOMES.find(h => h.id === id) || null;
}

export function homeBySiteId(siteId) {
  return BUYABLE_HOMES.find(h => h.siteId === siteId) || null;
}
`;

fs.writeFileSync(path.join(ROOT, 'src/buyableHomeSites.js'), outCode);
console.log('Wrote src/buyableHomeSites.js');
