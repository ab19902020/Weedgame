// (v1.3.4) Finds a plot on the real map for every car dealership (dealers.js) and writes src/dealerSites.js.
//
// Each dealer (dealerData.js DEALER_SEEDS) has a seed point and the districts it serves. Around the seed this walks
// every ordinary drivable road (no motorway, trunk road, slip road, bridge or tunnel) and tries a plot on each side
// every 14 m, fronting on to the road. A plot is the dealer's whole lot (its kind's size, dealerData.js DEALER_TIERS:
// x along the road, d front to back) and must be:
//   - in one of the dealer's districts, and outside the town cores' middles;
//   - entirely clear of buildings, roads, rail, water, parking bays and mapped trees (2 m landcover + tile data);
//     the front strip may cross the verge or the pavement, the rest must be grass, scrub, a car park, hard standing
//     or brownfield, never a park, garden, wood, pitch or cemetery;
//   - flat enough for a forecourt (about a metre's fall at most across the lot: dealers.js raises the low side);
//   - clear of the other venues (customisation garages, karting, the motorbike venues, the skatepark, the spawn) and
//     well away from the other dealers.
// The best plot scores for the right kind of road (prestige showrooms on the A-roads, approved used on the main
// roads, the back-street lots on unclassified roads and service roads), for an industrial estate round it (sheds),
// for hard standing, and for being near the seed. Deterministic: re-run after a world rebuild with
// `node tools/world/place_dealers.mjs`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_DRIVE, F_BRIDGE, F_TUNNEL } from '../../src/network.js';
import { TOWN_CORES } from '../../src/streetDressing.js';
import { GARAGE_PLOTS } from '../../src/garageSites.js';
import { onKartPlot } from '../../src/kartSites.js';
import { onMotoPlot } from '../../src/motoPlots.js';
import { START } from '../../src/spawn.js';
import { DEALER_TIERS, DEALER_SEEDS } from '../../src/dealerData.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TILE = 256;
const KERB_GAP = 1.6;                       // pavement kept clear between the carriageway's edge and the lot
const FRONT = 3.2;                          // the lot's front strip, which may cross the verge or the pavement
const OK_LC = new Set([0, 8, 15, 17, 18]);  // grass, parking, scrub, hard standing, brownfield
const FRONT_LC = new Set([1, 2, 10, 7, 11, 0, 8, 15, 17, 18]);   // + road, pavement, path, verge/park, garden edge
const SOFT_LC = new Set([0, 15]);           // allowed, but a yard is better
const ROAD_OK = new Set(['primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'service']);
const SKATEPARK = { x: -4420, z: -6106 };   // (skatepark.js PARK: not importable in Node, it builds meshes)
const SPACING = 650;                        // between dealers
const ROAD_BONUS = {
  prestige: { primary: 1.0, secondary: 1.0, tertiary: 0.7, unclassified: 0.4, service: 0.2, residential: 0 },
  motors: { primary: 0.9, secondary: 1.0, tertiary: 0.9, unclassified: 0.6, service: 0.3, residential: 0.1 },
  lot: { primary: 0, secondary: 0.3, tertiary: 0.6, unclassified: 1.0, service: 0.9, residential: 0.5 },
};
const MAX_FALL = { prestige: 1.1, motors: 1.1, lot: 1.3 };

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
    const sheds = [];   // industrial sheds (build_world.py cls 8: industrial / warehouse) of a fair size
    if (A.bM) for (let i = 0; i + 15 < A.bM.length; i += 16) {
      const m = A.bM.subarray(i, i + 16);
      if (m[10] === 8 && m[8] * m[9] >= 150) sheds.push(m[5] + tx * TILE, m[6] + tz * TILE);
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
const coreOf = (x, z, pad) => TOWN_CORES.find(c => Math.hypot(x - c.x, z - c.z) < c.r * 0.75 + pad);
const roadOK = e => !net.dead[e] && (net.flags[e] & F_DRIVE) && !(net.flags[e] & (F_BRIDGE | F_TUNNEL)) && ROAD_OK.has(net.clsName(e)) && !net.layer[e];
const anyRoad = e => !net.dead[e] && (net.flags[e] & F_DRIVE);
const districtOf = (x, z) => {
  let best = null, bk = 1e9;
  for (const d of manifest.districts) { const k = Math.hypot(d.x - x, d.z - z) / d.r; if (k < bk) { bk = k; best = d; } }
  return bk <= 1.05 ? best.name : null;
};

async function industry(x, z) {
  let n = 0;
  for (let tx = Math.floor((x - 260) / TILE); tx <= Math.floor((x + 260) / TILE); tx++)
    for (let tz = Math.floor((z - 260) / TILE); tz <= Math.floor((z + 260) / TILE); tz++) {
      const t = await tile(tx, tz); if (!t) continue;
      for (let k = 0; k < t.sheds.length; k += 2) if (Math.hypot(t.sheds[k] - x, t.sheds[k + 1] - z) < 260) n++;
    }
  return n;
}

const REJ = {};
const rej = k => { REJ[k] = (REJ[k] || 0) + 1; return null; };

// one plot: the road point (rx, rz) going (dx, dz), the lot on the side of (nx, nz), the lot hx either side along the
// road and d deep; e the road, hw its half width
async function plot(T, rx, rz, dx, dz, nx, nz, hw, e) {
  const HX = T.hx, D = T.d, off = hw + KERB_GAP + D / 2;
  const cx = rx + nx * off, cz = rz + nz * off;
  const at = (lx, lz) => [cx + dx * lx + nx * lz, cz + dz * lx + nz * lz];
  if (coreOf(cx, cz, 0)) return rej('core');
  if (Math.hypot(cx - START.x, cz - START.z) < 90 || Math.hypot(cx - SKATEPARK.x, cz - SKATEPARK.z) < 140) return rej('venue');
  if (Object.values(GARAGE_PLOTS).some(g => Math.hypot(g.x - cx, g.z - cz) < 110)) return rej('garage');
  // corners and middle first (the cheap rejections)
  const probe = [[0, 0], [-HX, -D / 2 + FRONT], [HX, -D / 2 + FRONT], [-HX, D / 2], [HX, D / 2], [0, D / 2], [-HX, 0], [HX, 0]];
  for (const [lx, lz] of probe) {
    const [x, z] = at(lx, lz);
    if (!OK_LC.has(await lcAt(x, z))) return rej('lc');
    if (onKartPlot(x, z, 6) || onMotoPlot(x, z, 6)) return rej('venue');
  }
  let soft = 0, n = 0, ylo = 1e9, yhi = -1e9, yfront = 0, nf = 0;
  for (let lz = -D / 2; lz <= D / 2 + 0.01; lz += 1.6) for (let lx = -HX; lx <= HX + 0.01; lx += 1.6) {
    const [x, z] = at(lx, lz), c = await lcAt(x, z), front = lz < -D / 2 + FRONT;
    if (front ? !FRONT_LC.has(c) : !OK_LC.has(c)) return rej('lc');
    if (SOFT_LC.has(c)) soft++; n++;
    const y = await hAt(x, z); if (y == null) return rej('edge');
    if (front) { yfront += y; nf++; } else { ylo = Math.min(ylo, y); yhi = Math.max(yhi, y); }
  }
  if (yhi - ylo > MAX_FALL[T.key]) return rej('slope');
  yfront /= nf || 1;
  if (Math.abs(yfront - yhi) > MAX_FALL[T.key] + 0.4) return rej('slope');
  // no other road through the lot (a service road into the yard behind, a parallel street)
  for (let lz = -D / 2 + FRONT + 2; lz <= D / 2 + 2; lz += 5) for (let lx = -HX - 2; lx <= HX + 2; lx += 5) {
    const [x, z] = at(lx, lz), q = net.nearest(x, z, 14, ee => ee !== e && anyRoad(ee));
    if (q && q.d < (net.width[q.e] || 7) * 0.5 + 1.5) return rej('road');
  }
  // no parking bays and no trees on it
  const R = Math.hypot(HX, D / 2) + 2;
  for (let tx = Math.floor((cx - R) / TILE); tx <= Math.floor((cx + R) / TILE); tx++)
    for (let tz = Math.floor((cz - R) / TILE); tz <= Math.floor((cz + R) / TILE); tz++) {
      const t = await tile(tx, tz); if (!t) continue;
      for (const arr of [t.pk, t.tr]) for (let k = 0; k < arr.length; k += 4) {
        const vx = arr[k] + tx * TILE - cx, vz = arr[k + 1] + tz * TILE - cz, a = vx * dx + vz * dz, b = vx * nx + vz * nz;
        if (Math.abs(a) < HX + 1.2 && b > -D / 2 - KERB_GAP && b < D / 2 + 1.2) return rej('obj');
      }
    }
  return { cx, cz, off, soft: soft / n, ylo, yhi, yfront };
}

const chosen = [], lines = [], report = [];
for (const g of DEALER_SEEDS) {
  const T = { ...DEALER_TIERS[g.tier], key: g.tier }, ax = g.x, az = g.z;
  const edges = new Set(), Rs = 2600;
  for (let cx = Math.floor((ax - Rs) / 50); cx <= Math.floor((ax + Rs) / 50); cx++)
    for (let cz = Math.floor((az - Rs) / 50); cz <= Math.floor((az + Rs) / 50); cz++) {
      const l = net.grid.get(cx * 65536 + cz); if (!l) continue;
      for (let k = 0; k < l.length; k += 2) if (roadOK(l[k])) edges.add(l[k]);
    }
  const P = net.pts, best = [];
  for (const e of edges) {
    const s0 = net.pstart[e], n = net.pcount[e], len = net.len[e], hw = (net.width[e] || 7) * 0.5;
    if (len < T.hx * 2 + 24) continue;
    let seg = 0;
    // every 14 m along the road, the lot's ends kept 12 m clear of each junction
    for (let s = T.hx + 12; s < len - T.hx - 12; s += 14) {
      while (seg < n - 2 && net.cum[s0 + seg + 1] < s) seg++;
      const a = (s0 + seg) * 3, L = net.cum[s0 + seg + 1] - net.cum[s0 + seg] || 1, t = (s - net.cum[s0 + seg]) / L;
      const dx = (P[a + 3] - P[a]) / L, dz = (P[a + 5] - P[a + 2]) / L;
      const rx = P[a] + (P[a + 3] - P[a]) * t, rz = P[a + 2] + (P[a + 5] - P[a + 2]) * t;
      const dA = Math.hypot(rx - ax, rz - az);
      if (dA > Rs) continue;
      // (a lot along a bend: the road's direction at either end of the lot must agree with the middle's)
      const bend = (ss) => { let k = 0; while (k < n - 2 && net.cum[s0 + k + 1] < ss) k++; const b = (s0 + k) * 3, l = net.cum[s0 + k + 1] - net.cum[s0 + k] || 1; return ((P[b + 3] - P[b]) / l) * dx + ((P[b + 5] - P[b + 2]) / l) * dz; };
      if (bend(s - T.hx) < 0.97 || bend(s + T.hx) < 0.97) { rej('bend'); continue; }
      for (const side of [1, -1]) {
        const nx = -dz * side, nz = dx * side;
        const p = await plot(T, rx, rz, dx * side, dz * side, nx, nz, hw, e);
        if (!p) continue;
        if (chosen.some(c => Math.hypot(c.x - p.cx, c.z - p.cz) < SPACING)) { rej('spacing'); continue; }
        const dist = districtOf(p.cx, p.cz);
        if (!g.home.includes(dist)) { rej('district'); continue; }
        const ind = await industry(p.cx, p.cz), cls = net.clsName(e);
        const rb = ROAD_BONUS[g.tier][cls] ?? 0;
        const indW = g.tier === 'prestige' ? 0.5 : g.tier === 'motors' ? 1.0 : 1.5;
        const score = Math.min(ind, 20) * indW + (1 - p.soft) * 4 + rb * 6 - (p.yhi - p.ylo) * 2 - dA / 350;
        best.push({ score, ind, cls, e, dist, rx, rz, dx: dx * side, dz: dz * side, ...p, dA, name: net.roadName(e) });
      }
    }
  }
  best.sort((a, b) => b.score - a.score);
  const b = best[0];
  if (!b) { lines.push(`  // ${g.id}: no plot found`); console.warn('no plot for', g.id, JSON.stringify(REJ)); continue; }
  chosen.push({ x: b.cx, z: b.cz });
  const ang = Math.atan2(b.dz, b.dx);
  const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
  lines.push(`  '${g.id}': { tier: '${g.tier}', x: ${r1(b.cx)}, z: ${r1(b.cz)}, ylo: ${r2(b.ylo)}, yhi: ${r2(b.yhi)}, yfront: ${r2(b.yfront)}, ang: ${r3(ang)}, off: ${r1(b.off)}, hx: ${T.hx}, d: ${T.d}, roadX: ${r1(b.rx)}, roadZ: ${r1(b.rz)}, street: ${JSON.stringify(b.name || '')}, area: ${JSON.stringify(b.dist || '')}, estate: ${b.ind} },`);
  report.push(`${g.id.padEnd(20)} ${String(Math.round(b.dA)).padStart(5)} m from seed, ${b.cls.padEnd(12)} ${JSON.stringify(b.name).padEnd(28)} ${String(b.ind).padStart(2)} sheds, yard ${String((100 - b.soft * 100) | 0).padStart(3)}%, fall ${(b.yhi - b.ylo).toFixed(2)} m, in ${b.dist} (${best.length} plots)`);
  console.log(report[report.length - 1]);
}
console.log('rejections', JSON.stringify(REJ));

const out = `// GENERATED by tools/world/place_dealers.mjs: do not edit by hand; re-run the tool after a world rebuild.
// Plots for the car dealerships (dealers.js, dealerData.js): beside a real road in the district each one serves,
// clear of buildings, roads, bays and trees, near flat, on an industrial estate or a main road as its kind suits.
// x/z: the lot's centre; ang: the road's direction (the lot's +x); the lot's +z points away from the road; off: road
// centre -> lot centre (m); hx: half the lot's width along the road; d: its depth; ylo/yhi: the ground under the lot
// behind its front strip, yfront: the ground along that strip (the pavement's side).
export const DEALER_PLOTS = {
${lines.join('\n')}
};
export const DEALER_KERB = ${KERB_GAP};
const PLOTS = Object.entries(DEALER_PLOTS).map(([id, p]) => ({ id, ...p, dx: Math.cos(p.ang), dz: Math.sin(p.ang), nx: -Math.sin(p.ang), nz: Math.cos(p.ang) }));
// world (x, z) -> the lot's frame [along the road, away from it] (metres from its centre)
export const dealerLocal = (p, x, z) => { const vx = x - p.x, vz = z - p.z; return [vx * p.dx + vz * p.dz, vx * p.nx + vz * p.nz]; };
// is world point (x, z), padded by r, on a dealer's lot (the forecourt, the showroom and the strip to the road)?
// Nothing is planted, parked or built there, and no grass grows through the forecourt.
export function onDealerPlot(x, z, r = 0) {
  for (const p of PLOTS) {
    const vx = x - p.x, vz = z - p.z;
    if (Math.abs(vx) > 48 || Math.abs(vz) > 48) continue;
    const a = vx * p.dx + vz * p.dz, b = vx * p.nx + vz * p.nz;
    if (Math.abs(a) < p.hx + r && b > -p.d / 2 - r && b < p.d / 2 + r) return true;
  }
  return false;
}
`;
fs.writeFileSync(path.join(ROOT, 'src/dealerSites.js'), out);
console.log('wrote src/dealerSites.js');
