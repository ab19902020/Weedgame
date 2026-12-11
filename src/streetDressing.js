// Town-centre street dressing (v0.69.2): where the static furniture goes in the pedestrian precincts and squares of
// the four town centres, planned per tile from its 2 m landcover raster (tileWorker.js builds it into the tile's
// merged prop mesh, so it costs triangles, not draw calls).
//
// A British precinct, not a scatter of props: the furniture stands in islands down the middle of the open paving,
// well clear of the shop fronts (and so of their doors) and of the roads, each island one of a few familiar
// arrangements: a raised brick planter with benches either side, a street tree in its grate with a timber seat round
// it, a tree with a litter bin and a pair of Sheffield cycle stands, a little raised lawn with shrubs and a tree.
// Along the edges, one at a time: a red pillar box, the odd K6 telephone box, black bollards where the paving meets a
// road. Nothing within reach of the player's first spawn.
//
// The town centres themselves (the pipeline's CORES, build_world.py, which never reached the tiles: header.core was
// never written, so the high-street bins and benches in tileWorker.js weren't built either), in world metres.
export const TOWN_CORES = [
  { name: 'Reading', x: -7425, z: -2449, r: 700, lv: 4 },
  { name: 'Bracknell', x: 7990, z: 1707, r: 480, lv: 3 },
  { name: 'Wokingham', x: 2051, z: 2361, r: 320, lv: 3 },
  // (the CORES disc sits 220 m east of the shopping precinct; this one takes in both)
  { name: 'Woodley', x: -2770, z: -2200, r: 260, lv: 2 },
  // Berkshire suburban / village high-street cores (v0.74)
  { name: 'Earley', x: -3950, z: -380, r: 240, lv: 2 },
  { name: 'Winnersh', x: -1150, z: 420, r: 210, lv: 2 },
  { name: 'Caversham', x: -7580, z: -3920, r: 260, lv: 2 },
  { name: 'Whitley', x: -7350, z: -480, r: 220, lv: 2 },
  { name: 'Shinfield', x: -5320, z: 2680, r: 200, lv: 1 },
  { name: 'Sonning', x: -3480, z: -4250, r: 190, lv: 1 },
  { name: 'Twyford', x: -560, z: -4180, r: 220, lv: 2 },
  { name: 'Tilehurst', x: -11850, z: -2150, r: 250, lv: 2 },
];
// the player's first spawn (spawn.js START): kept clear
import { START } from './spawn.js';
export const SPAWN_CLEAR = [{ x: START.x, z: START.z, r: 9 }];

export function coreLevel(x, z, pad = 0) {
  for (const c of TOWN_CORES) if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + pad) ** 2) return c.lv;
  return 0;
}

// landcover classes (build_world.py LC)
const ROAD = 1, PAVE = 2, BUILDING = 3, WATER = 4, RAIL = 9, PATH = 10, PLAZA = 12, HARD = 17;
const N = 128, RAS = 2;
const h32 = v => { v = Math.imul(v ^ (v >>> 16), 0x45d9f3b); v = Math.imul(v ^ (v >>> 16), 0x45d9f3b); return (v ^ (v >>> 16)) >>> 0; };

// distance (m) from every cell to the nearest cell of a class in `set` (two-pass chamfer; far = 99)
export function distanceTo(lc, set) {
  const D = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) D[i] = set.has(lc[i]) ? 0 : 99;
  const a = RAS, b = RAS * Math.SQRT2;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i; let d = D[k];
    if (i > 0) d = Math.min(d, D[k - 1] + a);
    if (j > 0) { d = Math.min(d, D[k - N] + a); if (i > 0) d = Math.min(d, D[k - N - 1] + b); if (i < N - 1) d = Math.min(d, D[k - N + 1] + b); }
    D[k] = d;
  }
  for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) {
    const k = j * N + i; let d = D[k];
    if (i < N - 1) d = Math.min(d, D[k + 1] + a);
    if (j < N - 1) { d = Math.min(d, D[k + N] + a); if (i < N - 1) d = Math.min(d, D[k + N + 1] + b); if (i > 0) d = Math.min(d, D[k + N - 1] + b); }
    D[k] = d;
  }
  return D;
}

// The plan for one tile: [{ kind, x, z, ang, ... }] in tile coordinates. ox, oz the tile's origin; blocked(x, z, r) the
// tile worker's own test (roads, carriageways, rail, water).
// kinds: 'planterBenches', 'treeSeat', 'treeStands', 'green', 'planterBin', 'pillarBox', 'phoneBox', 'bollard'
export function planDressing(lc, ox, oz, blocked = () => false) {
  const items = [];
  if (!coreLevel(ox + 128, oz + 128, 190)) return items;
  const inCore = (x, z) => coreLevel(x + ox, z + oz) > 0;
  const nearSpawn = (x, z, r) => SPAWN_CLEAR.some(s => Math.hypot(x + ox - s.x, z + oz - s.z) < s.r + r);
  const dB = distanceTo(lc, new Set([BUILDING]));
  const dR = distanceTo(lc, new Set([ROAD, RAIL, WATER]));
  const open = new Set([PLAZA, PAVE, PATH, HARD]);
  const dSoft = distanceTo(lc, new Set([...Array(20).keys()].filter(c => !open.has(c))));   // the paving's edge
  const cell = (x, z) => Math.min(N - 1, Math.max(0, z >> 1)) * N + Math.min(N - 1, Math.max(0, x >> 1));
  // the paving runs along the gradient's normal (shop fronts either side): islands line up with it
  const along = (x, z) => {
    const g = (dx, dz) => dB[cell(x + dx, z + dz)];
    const gx = g(4, 0) - g(-4, 0), gz = g(0, 4) - g(0, -4);
    return Math.hypot(gx, gz) < 0.5 ? 0 : Math.atan2(gx, -gz);
  };
  const placed = [];
  const free = (x, z, r) => placed.every(p => Math.hypot(p[0] - x, p[1] - z) > r + p[2]);
  // islands: a jittered 13 m lattice over the paving, each point where the paving is wide enough
  const S = 13;
  for (let gz = S / 2; gz < 256; gz += S) for (let gx = S / 2; gx < 256; gx += S) {
    const hh = h32(Math.round(gx + ox) * 73856093 ^ Math.round(gz + oz) * 19349663);
    const x = gx + ((hh & 255) / 255 - 0.5) * 5, z = gz + (((hh >> 8) & 255) / 255 - 0.5) * 5;
    if (x < 3 || z < 3 || x > 253 || z > 253) continue;
    const k = cell(x, z);
    if (lc[k] !== PLAZA && lc[k] !== PATH && lc[k] !== HARD) continue;
    if (!inCore(x, z)) continue;
    const b = dB[k], r = dR[k], e = dSoft[k];
    // shop fronts and their doors 4 m clear past the island's own reach, the roads 4 m, inside the paving
    if (b < 6.5 || r < 5 || e < 3.2) continue;
    if (nearSpawn(x, z, 3) || blocked(x, z, 2.6) || !free(x, z, 3.2)) continue;
    const ang = along(x, z), pick = (hh >>> 16) % 6;
    const roomy = b >= 9 && e >= 5;
    const kind = pick === 3 && roomy ? 'green' : ['planterBenches', 'treeSeat', 'treeStands', 'planterBenches', 'planterBin', 'treeSeat'][pick];
    items.push({ kind, x, z, ang, seed: hh });
    placed.push([x, z, kind === 'green' ? 4.2 : 3.2]);
  }
  // edges: a pillar box and a telephone box per tile at most, bollards where the paving meets a road
  let pillar = 0, phone = (h32(ox * 31 + oz * 17) & 1) ? 0 : 1, lastB = [];
  for (let j = 2; j < N - 2; j += 2) for (let i = 2; i < N - 2; i += 2) {
    const k = j * N + i, c = lc[k];
    if (c !== PLAZA && c !== PATH) continue;
    const x = i * RAS + 1, z = j * RAS + 1; if (!inCore(x, z)) continue;
    const hh = h32((i + ox) * 9176 ^ (j + oz) * 30011);
    const b = dB[k], r = dR[k];
    if (!pillar && b >= 3.5 && b <= 5 && r >= 4 && hh % 7 === 0 && !nearSpawn(x, z, 2) && !blocked(x, z, 1) && free(x, z, 2)) {
      pillar = 1; items.push({ kind: 'pillarBox', x, z, ang: along(x, z), seed: hh }); placed.push([x, z, 1.2]);
    } else if (!phone && b >= 4.5 && b <= 6.5 && r >= 4 && hh % 11 === 0 && !nearSpawn(x, z, 3) && !blocked(x, z, 1.4) && free(x, z, 3)) {
      phone = 1; items.push({ kind: 'phoneBox', x, z, ang: along(x, z), seed: hh }); placed.push([x, z, 1.6]);
    } else if (c === PLAZA && lastB.length < 12 && r >= 1.2 && r <= 2.6 && b >= 6 && !blocked(x, z, 0.4) && !nearSpawn(x, z, 1) && lastB.every(p => Math.hypot(p[0] - x, p[1] - z) > 6) && free(x, z, 1)) {
      lastB.push([x, z]); items.push({ kind: 'bollard', x, z, ang: 0, seed: hh }); placed.push([x, z, 0.5]);
    }
  }
  return items;
}

// Urban infill planner (v0.74): fills empty tarmac, hardstanding, plaza and brownfield pockets
// (lc 8, 12, 17, 18) inside real towns/suburbs with realistic British infill buildings (shops, cafés,
// townhouses) and smaller pocket planters/benches/lawns. Returns `{ buildings, props }` in tile coords.
// Requires nearby real buildings AND roads (dB < 55 && dR < 48), so open countryside or uniform tiles stay empty.
const INFILL_LC = new Set([8, 12, 17, 18]);
export const INFILL_NAMES = [
  'Lockside Bakery', 'Early Bird News', 'Marigold Café', 'Vale Pharmacy',
  'Orchard Grocer', 'The Station Barbers', 'Mews Florist', 'Clocktower Books',
  'Market Deli', 'Riverbend Coffee', 'Three Bells Records', 'Kennet Opticians',
  'Hare & Hound Pets', 'Loaf & Ladle', 'Oak Lane Cycles', 'Ember Pizza',
  'Brightside Laundry', 'Seven Hills Hardware', 'Pitchside Sports', 'Swift Phone Repairs',
  'Dawn Patrol Coffee', 'Indigo Ink Tattoo', 'Foxglove Flowers', 'Saffron Spice',
  'Chalk & Thread', 'Silver Street Salon', 'The Rolling Pin Bakery', 'Glasshouse Vinyl',
  'Yard No. 9 Grill', 'West End Fish Bar', 'Blue Kite Books', 'Canal Street Café',
  'Copper Key Lettings', 'Lily Nail Studio', 'Scissor Club Barbers', 'Crate & Vine Wines',
  'After Dark Noodles', 'Good Day Grocer', 'Northbank Cycles', 'Jetty Sandwich Bar',
  'Wild Thyme Deli', 'Honeycomb Bakers', 'Daybreak Mini Market', 'Poppy & Fern Florist',
  'Southbank Records', 'Fine Line Tattoo', 'Bramble Pet Shop', 'Marina Fish & Chips'
];

export function planTownInfill(lc, ox, oz, blocked = () => false) {
  const buildings = [], props = [];
  const dB = distanceTo(lc, new Set([BUILDING]));
  const dR = distanceTo(lc, new Set([ROAD, RAIL, WATER]));
  const cell = (x, z) => Math.min(N - 1, Math.max(0, z >> 1)) * N + Math.min(N - 1, Math.max(0, x >> 1));
  const nearSpawn = (x, z, r) => SPAWN_CLEAR.some(s => Math.hypot(x + ox - s.x, z + oz - s.z) < r);
  const faceRoad = (x, z) => {
    const g = (dx, dz) => dR[cell(x + dx, z + dz)];
    const gx = g(6, 0) - g(-6, 0), gz = g(0, 6) - g(0, -6);
    return Math.hypot(gx, gz) < 0.5 ? 0 : Math.atan2(gx, -gz);
  };

  // 1) Infill buildings on roomy empty tarmac/hard/brownfield patches (max 4 per tile, >= 22 m apart)
  const STEP_B = 26;
  for (let gz = 20; gz < 236 && buildings.length < 4; gz += STEP_B) {
    for (let gx = 20; gx < 236 && buildings.length < 4; gx += STEP_B) {
      const hh = h32(Math.round(gx + ox) * 2654435761 ^ Math.round(gz + oz) * 2246822519);
      const x = gx + ((hh & 255) / 255 - 0.5) * 8;
      const z = gz + (((hh >> 8) & 255) / 255 - 0.5) * 8;
      if (x < 16 || z < 16 || x > 240 || z > 240) continue;
      const k = cell(x, z);
      if (!INFILL_LC.has(lc[k])) continue;
      const b = dB[k], r = dR[k];
      if (b <= 10.5 || b >= 55 || r <= 8.5 || r >= 48) continue;
      if (nearSpawn(x, z, 36)) continue;
      if (buildings.some(p => Math.hypot(p.x - x, p.z - z) < 22)) continue;
      const w = 8.5 + ((hh >>> 16) & 7) * 0.65;
      const d = 7.0 + ((hh >>> 19) & 7) * 0.45;
      const rad = Math.hypot(w * 0.5, d * 0.5) + 1.5;
      if (blocked(x, z, rad)) continue;
      // verify corners are also on infill/open surface and not encroaching on roads/buildings
      const ang = faceRoad(x, z);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      let ok = true;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const cx = x + (sx * w * 0.5) * ca - (sz * d * 0.5) * sa;
        const cz = z + (sx * w * 0.5) * sa + (sz * d * 0.5) * ca;
        if (cx < 4 || cz < 4 || cx > 252 || cz > 252) { ok = false; break; }
        const ck = cell(cx, cz);
        if (dB[ck] < 4 || dR[ck] < 3.5) { ok = false; break; }
      }
      if (!ok) continue;
      const isCore = coreLevel(x + ox, z + oz, 120) > 0;
      const shop = isCore || ((hh >>> 22) & 3) !== 0;
      const lv = shop ? (isCore ? 2 + ((hh >>> 24) & 1) : 1 + ((hh >>> 24) & 1)) : 2;
      const name = shop ? INFILL_NAMES[(hh >>> 25) % INFILL_NAMES.length] : '';
      const plot = { x, z, w, d, ang, lv, shop: shop ? 1 : 0, name, seed: hh };
      if (shop && w >= 12 && buildings.length <= 2 && !(hh & 1)) {
        // Divide a single cleared plot into two shops with a pedestrian alley.
        // A 1.8 m gap leaves room to walk below and land a running jump above.
        const width = (w - 1.8) / 2, offset = (width + 1.8) / 2;
        for (const side of [-1, 1]) buildings.push({ ...plot, name: side<0 ? name : INFILL_NAMES[((hh>>>25)+1+(hh>>>10)%47)%INFILL_NAMES.length], lv: Math.max(2, lv), paired: true, alley: side < 0 ? {x,z,d,ang} : null, w: width,
          x: x + side * offset * ca, z: z + side * offset * sa, seed: hh + (side > 0 ? 1 : 0) });
      } else buildings.push(plot);
    }
  }

  // 2) Pocket planters, benches & little lawns in smaller remaining tarmac/plaza spaces (max 6 per tile)
  const STEP_P = 18;
  for (let gz = 14; gz < 242 && props.length < 6; gz += STEP_P) {
    for (let gx = 14; gx < 242 && props.length < 6; gx += STEP_P) {
      const hh = h32(Math.round(gx + ox) * 1597334677 ^ Math.round(gz + oz) * 3812015801);
      const x = gx + ((hh & 255) / 255 - 0.5) * 6;
      const z = gz + (((hh >> 8) & 255) / 255 - 0.5) * 6;
      if (x < 8 || z < 8 || x > 248 || z > 248) continue;
      const k = cell(x, z);
      if (!INFILL_LC.has(lc[k])) continue;
      const b = dB[k], r = dR[k];
      if (b <= 5.5 || b >= 46 || r <= 4.5 || r >= 42) continue;
      if (nearSpawn(x, z, 18) || blocked(x, z, 2.8)) continue;
      if (buildings.some(p => Math.hypot(p.x - x, p.z - z) < 11)) continue;
      if (props.some(p => Math.hypot(p.x - x, p.z - z) < 15)) continue;
      const pick = (hh >>> 16) % 3;
      const kind = pick === 0 ? 'planterBenches' : pick === 1 ? 'green' : 'treeSeat';
      props.push({ kind, x, z, ang: faceRoad(x, z), seed: hh });
    }
  }

  return { buildings, props };
}

// Roundabout island detector (v0.74): groups connected F_ROUNDABOUT (flag bit 2) edges that are
// neither bridges nor tunnels (flags & 12 === 0) and not coast-clipped (`dead`), and returns
// `[{ cx, cz, rIn, rMin, nEdges }]` in world metres so tileWorker can plant flowerbeds, shrubs
// and trees on every roundabout island.
export function findRoundabouts(net) {
  if (!net || !net.flags || !net.ea || !net.eb || !net.pts) return [];
  const flags = net.flags, ea = net.ea, eb = net.eb, P = net.pts, pstart = net.pstart, pcount = net.pcount, width = net.width, dead = net.dead;
  const adj = new Map();
  const rbEdges = [];
  for (let e = 0; e < flags.length; e++) {
    if (dead?.[e]) continue;
    if (!(flags[e] & 2) || (flags[e] & 12) || pcount[e] < 2) continue;
    rbEdges.push(e);
    const a = ea[e], b = eb[e];
    let la = adj.get(a); if (!la) adj.set(a, la = []); la.push(e);
    let lb = adj.get(b); if (!lb) adj.set(b, lb = []); lb.push(e);
  }
  const seen = new Set();
  const out = [];
  for (const startE of rbEdges) {
    if (seen.has(startE)) continue;
    const comp = [], q = [startE];
    seen.add(startE);
    while (q.length) {
      const e = q.pop();
      comp.push(e);
      for (const n of [ea[e], eb[e]]) {
        for (const ne of adj.get(n) || []) if (!seen.has(ne)) { seen.add(ne); q.push(ne); }
      }
    }
    // must form a closed loop (either >=2 edges or a single self-loop)
    if (comp.length === 1 && ea[comp[0]] !== eb[comp[0]]) continue;
    // length-weighted centroid of all segments in the roundabout ring
    let sx = 0, sz = 0, sL = 0, maxHW = 0;
    for (const e of comp) {
      const s = pstart[e], n = pcount[e];
      if (width[e] * 0.5 > maxHW) maxHW = width[e] * 0.5;
      for (let i = 0; i < n - 1; i++) {
        const a = (s + i) * 3, b = a + 3;
        const ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2];
        const L = Math.hypot(bx - ax, bz - az);
        sx += (ax + bx) * 0.5 * L;
        sz += (az + bz) * 0.5 * L;
        sL += L;
      }
    }
    if (sL < 18) continue;
    const cx = sx / sL, cz = sz / sL;
    let rMin = 1e9, rMax = 0;
    for (const e of comp) {
      const s = pstart[e], n = pcount[e];
      for (let i = 0; i < n; i++) {
        const a = (s + i) * 3;
        const d = Math.hypot(P[a] - cx, P[a + 2] - cz);
        if (d < rMin) rMin = d;
        if (d > rMax) rMax = d;
      }
    }
    const rIn = rMin - maxHW - 0.8;
    if (rIn >= 2.2 && rIn <= 42 && rMax / Math.max(1, rMin) < 2.2) {
      out.push({ cx, cz, rIn, rMin, nEdges: comp.length });
    }
  }
  return out;
}

