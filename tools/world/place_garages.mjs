// Finds a proper plot for every car customisation garage (garage.js) and writes src/garageSites.js.
//
// Until v0.86 each garage was a hand-typed point in the middle of its town core (streetDressing.js TOWN_CORES),
// snapped to the nearest road: the 15 x 14 m workshop landed on shops, pavements and junctions in the high street.
// This searches the real map instead. A plot must be:
//   - outside every town core (plus a margin), within reach of the district it serves;
//   - beside an ordinary drivable road (no motorway, trunk road, slip road, bridge or tunnel), front on to it;
//   - entirely clear of buildings, roads, rail, water, parking bays and mapped trees (2 m landcover + tile data);
//   - on hard standing / brownfield / car park / rough grass, never a park, garden, wood, pitch or cemetery;
//   - flat enough to sit a workshop on (< 1.3 m fall across the plot);
//   - preferably in an industrial estate (big single-storey sheds nearby), which is where body shops really are.
// The result is deterministic: re-run it after a world rebuild with `node tools/world/place_garages.mjs`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_DRIVE, F_BRIDGE, F_TUNNEL } from '../../src/network.js';
import { TOWN_CORES } from '../../src/streetDressing.js';
import { GARAGE_SEEDS } from '../../src/garage.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TILE = 256;
// plot in the garage's local frame (garage.js _buildBayMesh): x along the road, z away from it (+z = back wall)
const HALF_X = 8.6, BACK_Z = 8.4;           // building + eaves + a little working room
const APRON_Z = 4.6;                        // forecourt between pavement and shutter
const KERB_GAP = 1.6;                       // pavement margin kept clear between carriageway edge and forecourt
const OK_LC = new Set([0, 8, 15, 17, 18]);  // grass, parking, scrub, hard standing, brownfield
const FRONT_LC = new Set([1, 2, 10, 7, 11]);       // road, pavement, path, verge/park, garden edge
const REJ = {};
const SOFT_LC = new Set([0, 15]);           // allowed, but a yard is preferred
const ROAD_OK = new Set(['secondary', 'tertiary', 'unclassified', 'residential', 'service', 'primary']);

const raw = fs.readFileSync(path.join(ROOT, 'www/world/network.bin'));
const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
let nc; try { nc = decode(ab); } catch { nc = decode(await inflate(ab)); }
const net = new Network(nc);
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world/manifest.json'), 'utf8'));
const exists = new Set(manifest.tiles);

const cache = new Map();
async function tile(tx, tz) {
  const k = `${tx}_${tz}`;
  if (cache.has(k)) return cache.get(k);
  let t = null;
  if (exists.has(k)) {
    const r = fs.readFileSync(path.join(ROOT, 'www/world/tiles', k + '.bin'));
    const b = r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength);
    let c; try { c = decode(b); } catch { c = decode(await inflate(b)); }
    const A = c.arrays, hmin = c.header.hmin;
    // industrial sheds: one storey, tall walls, big footprint (build_world.py kind 'industrial'/'warehouse')
    const sheds = [];
    if (A.bM) for (let i = 0; i + 15 < A.bM.length; i += 16) {
      const m = A.bM.subarray(i, i + 16);
      if (m[10] === 8 && m[8] * m[9] >= 150) sheds.push(m[5] + tx * TILE, m[6] + tz * TILE);   // build_world.py cls 8: industrial / warehouse
    }
    t = { lc: A.lc, h: A.h, hmin, pk: A.pk || [], tr: A.tr || [], sheds };
  }
  cache.set(k, t);
  return t;
}
const lcAt = async (x, z) => {
  const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE), t = await tile(tx, tz);
  if (!t) return 4;
  const lx = x - tx * TILE, lz = z - tz * TILE;
  return t.lc[Math.min(127, lz >> 1) * 128 + Math.min(127, lx >> 1)];
};
const hAt = async (x, z) => {
  const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE), t = await tile(tx, tz);
  if (!t) return null;
  const i = Math.min(64, Math.round((x - tx * TILE) / 4)), j = Math.min(64, Math.round((z - tz * TILE) / 4));
  return t.hmin + t.h[j * 65 + i] / 100;
};
const coreOf = (x, z, pad) => TOWN_CORES.find(c => Math.hypot(x - c.x, z - c.z) < c.r + pad);
const roadOK = e => !net.dead[e] && (net.flags[e] & F_DRIVE) && !(net.flags[e] & (F_BRIDGE | F_TUNNEL)) && ROAD_OK.has(net.clsName(e)) && !net.layer[e];
const anyRoad = e => !net.dead[e] && (net.flags[e] & F_DRIVE);

async function industry(x, z) {
  let n = 0;
  for (let tx = Math.floor((x - 260) / TILE); tx <= Math.floor((x + 260) / TILE); tx++)
    for (let tz = Math.floor((z - 260) / TILE); tz <= Math.floor((z + 260) / TILE); tz++) {
      const t = await tile(tx, tz); if (!t) continue;
      for (let k = 0; k < t.sheds.length; k += 2) if (Math.hypot(t.sheds[k] - x, t.sheds[k + 1] - z) < 260) n++;
    }
  return n;
}

// test one plot: road point (rx, rz) with direction (dx, dz); building on the side of normal (nx, nz)
async function plot(rx, rz, dx, dz, nx, nz, hw, e) {
  const off = hw + KERB_GAP + APRON_Z + 6.4;          // carriageway centre -> building centre
  const cx = rx + nx * off, cz = rz + nz * off;
  if (coreOf(cx, cz, 160)) { REJ.core = (REJ.core || 0) + 1; return null; }
  let soft = 0, n = 0, ylo = 1e9, yhi = -1e9;
  for (let lz = -(off - hw - KERB_GAP); lz <= BACK_Z; lz += 1.6) for (let lx = -HALF_X; lx <= HALF_X; lx += 1.6) {
    const x = cx + dx * lx + nx * lz, z = cz + dz * lx + nz * lz, c = await lcAt(x, z);
    // the forecourt mouth may cross the verge, pavement or the edge of the carriageway's polygon; the building may not
    if (!OK_LC.has(c) && !(lz < -6.6 && FRONT_LC.has(c))) { REJ.lc = (REJ.lc || 0) + 1; return null; }
    if (SOFT_LC.has(c)) soft++; n++;
    if (lz > -6.5) { const y = await hAt(x, z); if (y == null) return null; ylo = Math.min(ylo, y); yhi = Math.max(yhi, y); }
  }
  if (yhi - ylo > 1.3) { REJ.slope = (REJ.slope || 0) + 1; return null; }
  // no other road crossing the plot (service roads into the yard behind, a parallel street), no bays, no trees
  const other = net.nearest(cx, cz, 13, ee => ee !== e && anyRoad(ee));
  if (other) { REJ.road = (REJ.road || 0) + 1; return null; }
  const R = Math.hypot(HALF_X, BACK_Z) + 1;
  for (let tx = Math.floor((cx - R) / TILE); tx <= Math.floor((cx + R) / TILE); tx++)
    for (let tz = Math.floor((cz - R) / TILE); tz <= Math.floor((cz + R) / TILE); tz++) {
      const t = await tile(tx, tz); if (!t) continue;
      for (const [arr, step] of [[t.pk, 4], [t.tr, 4]]) for (let k = 0; k < arr.length; k += step) {
        const vx = arr[k] + tx * TILE - cx, vz = arr[k + 1] + tz * TILE - cz;
        if (Math.abs(vx * dx + vz * dz) < HALF_X + 1.2 && (vx * nx + vz * nz) > -(off - hw) && (vx * nx + vz * nz) < BACK_Z + 1.2) { REJ.obj = (REJ.obj || 0) + 1; return null; }
      }
    }
  return { cx, cz, off, soft: soft / n, y: (ylo + yhi) / 2 };
}

// each garage stays in the district it is named after (or that town's own neighbourhoods): a plot belongs to
// the district whose circle it sits deepest inside (manifest districts, distance / radius)
const HOME = {
  'garage-woodley': ['Woodley'],
  'garage-reading': ['Reading town centre', 'Battle'],
  'garage-bracknell': ['Bracknell town centre', 'Temple Park', 'Amen Corner', 'Bullbrook'],
  'garage-wokingham': ['Wokingham', 'Emmbrook'],
  'garage-earley': ['Earley', 'Lower Earley'],
  'garage-caversham': ['Caversham', 'Caversham Heights', 'Emmer Green'],
  'garage-winnersh': ['Winnersh', 'Sindlesham'],
  'garage-twyford': ['Twyford', 'Ruscombe', 'Charvil'],
  'garage-westread': ['Reading West', 'Coley Park', 'Battle', 'Spring Gardens', 'Reading town centre'],
  'garage-shinfield': ['Shinfield', 'Three Mile Cross', 'Nores Hill', 'Spencers Wood'],
  'garage-riviera': ['Sonning', 'Sonning Eye', 'Playhatch'],
};
const districtOf = (x, z) => {
  let best = null, bk = 1e9;
  for (const d of manifest.districts) { const k = Math.hypot(d.x - x, d.z - z) / d.r; if (k < bk) { bk = k; best = d; } }
  return bk <= 1.05 ? best.name : null;
};
const chosen = [];
const lines = [];
for (const g of GARAGE_SEEDS) {
  const core = TOWN_CORES.find(c => Math.hypot(g.x - c.x, g.z - c.z) < c.r + 120);
  const ax = g.x, az = g.z;
  const best = [];
  const edges = new Set();
  const R = 2600;
  for (let cx = Math.floor((ax - R) / 50); cx <= Math.floor((ax + R) / 50); cx++)
    for (let cz = Math.floor((az - R) / 50); cz <= Math.floor((az + R) / 50); cz++) {
      const l = net.grid.get(cx * 65536 + cz); if (!l) continue;
      for (let k = 0; k < l.length; k += 2) if (roadOK(l[k])) edges.add(l[k]);
    }
  const P = net.pts;
  for (const e of edges) {
    const s0 = net.pstart[e], n = net.pcount[e], len = net.len[e], hw = (net.width[e] || 7) * 0.5;
    if (len < 40) continue;
    // sample every 14 m along the road, keeping 16 m clear of each junction
    let seg = 0;
    for (let s = 16; s < len - 16; s += 14) {
      while (seg < n - 2 && net.cum[s0 + seg + 1] < s) seg++;
      const a = (s0 + seg) * 3, L = net.cum[s0 + seg + 1] - net.cum[s0 + seg] || 1, t = (s - net.cum[s0 + seg]) / L;
      const dx = (P[a + 3] - P[a]) / L, dz = (P[a + 5] - P[a + 2]) / L;
      const rx = P[a] + (P[a + 3] - P[a]) * t, rz = P[a + 2] + (P[a + 5] - P[a + 2]) * t;
      const dA = Math.hypot(rx - ax, rz - az);
      if (dA > R) continue;
      for (const side of [1, -1]) {
        const nx = -dz * side, nz = dx * side;
        const p = await plot(rx, rz, dx * side, dz * side, nx, nz, hw, e);
        if (!p) continue;
        if (chosen.some(c => Math.hypot(c.x - p.cx, c.z - p.cz) < 900)) continue;
        const dist = districtOf(p.cx, p.cz);
        if (HOME[g.id] && !HOME[g.id].includes(dist)) continue;
        const ind = await industry(p.cx, p.cz);
        const cls = net.clsName(e);
        const roadBonus = { unclassified: 1.0, service: 0.7, tertiary: 0.9, secondary: 0.6, residential: 0.2, primary: 0.4 }[cls] ?? 0;
        const score = Math.min(ind, 20) * 1.5 + (1 - p.soft) * 4 + roadBonus * 2 - dA / 300;
        best.push({ score, ind, cls, e, dist, rx, rz, dx: dx * side, dz: dz * side, nx, nz, ...p, dA, name: net.roadName(e) });
      }
    }
  }
  best.sort((a, b) => b.score - a.score);
  const b = best[0];
  if (!b) { lines.push(`  // ${g.id}: no plot found, kept the old point`); console.warn('no plot for', g.id); continue; }
  chosen.push({ x: b.cx, z: b.cz });
  const ang = Math.atan2(b.dz, b.dx);
  const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
  lines.push(`  '${g.id}': { x: ${r1(b.cx)}, z: ${r1(b.cz)}, y: ${r1(b.y)}, ang: ${r3(ang)}, off: ${r1(b.off)}, roadX: ${r1(b.rx)}, roadZ: ${r1(b.rz)}, street: ${JSON.stringify(b.name || '')}, area: ${JSON.stringify(b.dist || '')}, estate: ${b.ind} },`);
  console.log(`${g.id.padEnd(18)} ${String(Math.round(b.dA)).padStart(5)} m from old point, ${b.cls.padEnd(12)} "${b.name}", ${b.ind} sheds nearby, yard ${(100 - b.soft * 100) | 0}%, in ${b.dist}`);
}

const out = `// GENERATED by tools/world/place_garages.mjs — do not edit by hand; re-run the tool after a world rebuild.
// Plots for the car customisation garages (garage.js): beside a real road, outside the town cores, clear of
// buildings, roads, bays and trees, flat, and in an industrial estate wherever the district has one.
// x/z: workshop centre; ang: road direction (the shutter faces the road); off: road centre -> workshop centre (m).
export const GARAGE_PLOTS = {
${lines.join('\n')}
};
// the footprint (garage-local frame: x along the road, z away from it) other world dressing must keep clear of
export const GARAGE_HALF_X = ${HALF_X}, GARAGE_BACK_Z = ${BACK_Z};
const PLOTS = Object.values(GARAGE_PLOTS).map(p => ({ ...p, dx: Math.cos(p.ang), dz: Math.sin(p.ang), nx: -Math.sin(p.ang), nz: Math.cos(p.ang) }));
// is world point (x, z), padded by r, on a garage plot (workshop, forecourt and the strip to the road)?
export function onGaragePlot(x, z, r = 0) {
  for (const p of PLOTS) {
    const vx = x - p.x, vz = z - p.z;
    if (Math.abs(vx) > 40 || Math.abs(vz) > 40) continue;
    const a = vx * p.dx + vz * p.dz, b = vx * p.nx + vz * p.nz;
    if (Math.abs(a) < GARAGE_HALF_X + r && b > -(p.off - 3) - r && b < GARAGE_BACK_Z + r) return true;
  }
  return false;
}
`;
fs.writeFileSync(path.join(ROOT, 'src/garageSites.js'), out);
console.log('wrote src/garageSites.js', REJ);
