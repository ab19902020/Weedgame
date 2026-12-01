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
