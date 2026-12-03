// Finds a plot for each karting venue (karting.js, kartTracks.js) and writes src/kartSites.js.
//
// The three indoor centres are big sheds (up to 120 x 72 m with their walls), set back from a real road behind a
// car park, the way TeamSport's are: on an industrial estate wherever the town has one. The plot must be clear of
// buildings, roads, rail and water (2 m landcover), and flat enough that the hall's floor sits within a few metres
// of the ground all round. The outdoor circuit goes out in the country: every metre of its track (and a run-off
// either side) on fields, rough grass or brownfield, off any road, path or building, with the paddock by a lane.
// Deterministic; re-run after a world rebuild with `node tools/world/place_karting.mjs`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_DRIVE, F_BRIDGE, F_TUNNEL } from '../../src/network.js';
import { TOWN_CORES } from '../../src/streetDressing.js';
import { KART_TRACKS, sampleTrack } from '../../src/kartTracks.js';
import { GARAGE_PLOTS } from '../../src/garageSites.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TILE = 256;
const raw = fs.readFileSync(path.join(ROOT, 'www/world/network.bin'));
const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
let nc; try { nc = decode(ab); } catch { nc = decode(await inflate(ab)); }
const net = new Network(nc);
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world/manifest.json'), 'utf8'));
const exists = new Set(manifest.tiles);
const cache = new Map();
async function tile(tx, tz) {
  const k = `${tx}_${tz}`; if (cache.has(k)) return cache.get(k);
  let t = null;
  if (exists.has(k)) {
    const r = fs.readFileSync(path.join(ROOT, 'www/world/tiles', k + '.bin'));
    const b = r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength);
    let c; try { c = decode(b); } catch { c = decode(await inflate(b)); }
    const A = c.arrays, sheds = [];
    if (A.bM) for (let i = 0; i + 15 < A.bM.length; i += 16) { const m = A.bM.subarray(i, i + 16); if (m[10] === 8 && m[8] * m[9] >= 150) sheds.push(m[5] + tx * TILE, m[6] + tz * TILE); }
    t = { lc: A.lc, h: A.h, hmin: c.header.hmin, pk: A.pk || [], sheds };
  }
  cache.set(k, t); return t;
}
const lcAt = async (x, z) => {
  const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE), t = await tile(tx, tz); if (!t) return 4;
  return t.lc[Math.min(127, (z - tz * TILE) >> 1) * 128 + Math.min(127, (x - tx * TILE) >> 1)];
};
const hAt = async (x, z) => {
  const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE), t = await tile(tx, tz); if (!t) return null;
  const i = Math.min(64, Math.round((x - tx * TILE) / 4)), j = Math.min(64, Math.round((z - tz * TILE) / 4));
  return t.hmin + t.h[j * 65 + i] / 100;
};
const coreOf = (x, z, pad) => TOWN_CORES.find(c => Math.hypot(x - c.x, z - c.z) < c.r + pad);
const ROAD_OK = new Set(['secondary', 'tertiary', 'unclassified', 'residential', 'service', 'primary']);
const roadOK = e => !net.dead[e] && (net.flags[e] & F_DRIVE) && !(net.flags[e] & (F_BRIDGE | F_TUNNEL)) && ROAD_OK.has(net.clsName(e)) && !net.layer[e];
const anyRoad = e => !net.dead[e] && (net.flags[e] & F_DRIVE);
async function industry(x, z) {
  let n = 0;
  for (let tx = Math.floor((x - 300) / TILE); tx <= Math.floor((x + 300) / TILE); tx++) for (let tz = Math.floor((z - 300) / TILE); tz <= Math.floor((z + 300) / TILE); tz++) {
    const t = await tile(tx, tz); if (!t) continue;
    for (let k = 0; k < t.sheds.length; k += 2) if (Math.hypot(t.sheds[k] - x, t.sheds[k + 1] - z) < 300) n++;
  }
  return n;
}
// where each venue goes looking (the town it serves)
const VENUES = [
  { id: 'flyover', town: 'Reading', ax: -8300, az: -1600, R: 2600 },
  { id: 'skyline', town: 'Bracknell', ax: 7300, az: 1500, R: 2600 },
  { id: 'warehouse', town: 'Woodley', ax: -2700, az: -1200, R: 2600 },
  { id: 'downs', town: 'Hurst', ax: -600, az: 2600, R: 5200 },
];
const HALL_LC = new Set([0, 8, 15, 17, 18]);               // grass, parking, scrub, hard standing, brownfield
const FIELD_LC = new Set([0, 6, 15, 17, 18]);              // + farmland (the outdoor track)
const FRONT_LC = new Set([1, 2, 10, 7, 11, 0, 8, 15, 17, 18]);   // the car park's mouth onto the road
const APRON = 18, KERB = 2;

// a hall: centre (cx, cz), x along the road (dx, dz), z away from it (nx, nz)
async function hallPlot(T, rx, rz, dx, dz, nx, nz, hw, e) {
  const W = T.hall.W + 4, D = T.hall.D + 4, off = hw + KERB + APRON + D / 2;
  const cx = rx + nx * off, cz = rz + nz * off;
  if (coreOf(cx, cz, 150)) return null;
  if (Object.values(GARAGE_PLOTS).some(g => Math.hypot(g.x - cx, g.z - cz) < 120)) return null;
  const at = (lx, lz) => [cx + dx * lx + nx * lz, cz + dz * lx + nz * lz];
  // corners and middle first (cheap rejection)
  for (const [lx, lz] of [[0, 0], [-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]]) if (!HALL_LC.has(await lcAt(...at(lx, lz)))) return null;
  let soft = 0, n = 0, ylo = 1e9, yhi = -1e9;
  for (let lz = -D / 2 - APRON; lz <= D / 2 + 3; lz += 2) for (let lx = -W / 2 - 3; lx <= W / 2 + 3; lx += 2) {
    const [x, z] = at(lx, lz), c = await lcAt(x, z), inHall = lz >= -D / 2;
    if (inHall ? !HALL_LC.has(c) : !FRONT_LC.has(c)) return null;
    if (c === 0 || c === 15) soft++; n++;
    if (inHall) { const y = await hAt(x, z); if (y == null) return null; ylo = Math.min(ylo, y); yhi = Math.max(yhi, y); }
  }
  if (yhi - ylo > 3.2) return null;
  // no other road through the plot
  if (net.nearest(cx, cz, Math.hypot(W, D) / 2 + 2, ee => ee !== e && anyRoad(ee))) return null;
  return { cx, cz, off, soft: soft / n, ylo, yhi };
}
// the outdoor circuit: every track sample (and 6 m either side) on fields; the paddock (60 x 30) between it and the road
async function fieldPlot(T, L, rx, rz, dx, dz, nx, nz, hw, e) {
  const D = T.area.D, off = hw + KERB + 34 + D / 2;
  const cx = rx + nx * off, cz = rz + nz * off;
  if (coreOf(cx, cz, 500)) return null;
  const at = (lx, lz) => [cx + dx * lx + nx * lz, cz + dz * lx + nz * lz];
  if (!FIELD_LC.has(await lcAt(cx, cz))) return null;
  let ylo = 1e9, yhi = -1e9, farm = 0, n = 0;
  for (let j = 0; j < L.n; j += 3) {
    const h = L.H[j], ux = -Math.sin(h), uz = Math.cos(h);
    for (let o = -L.HW[j] - 6; o <= L.HW[j] + 6; o += 3) {
      // (track z is "north", away from the road)
      const [x, z] = at(L.X[j] + ux * o, L.Z[j] + uz * o), c = await lcAt(x, z);
      if (!FIELD_LC.has(c)) return null;
      if (c === 6) farm++; n++;
    }
    if (j % 9 === 0) { const y = await hAt(...at(L.X[j], L.Z[j])); if (y == null) return null; ylo = Math.min(ylo, y); yhi = Math.max(yhi, y); }
  }
  for (let lz = -D / 2 - 30; lz <= -D / 2 + 2; lz += 3) for (let lx = -40; lx <= 40; lx += 3) if (!FRONT_LC.has(await lcAt(...at(lx, lz)))) return null;
  if (yhi - ylo > 16) return null;
  for (let j = 0; j < L.n; j += 6) { const [x, z] = at(L.X[j], L.Z[j]); if (net.nearest(x, z, L.HW[j] + 8, anyRoad)) return null; }
  return { cx, cz, off, farm: farm / n, ylo, yhi };
}

const chosen = [], lines = [];
for (const V of VENUES) {
  const T = KART_TRACKS[V.id], L = sampleTrack(T, 1), outdoor = T.kind === 'outdoor';
  const edges = new Set();
  for (let cx = Math.floor((V.ax - V.R) / 50); cx <= Math.floor((V.ax + V.R) / 50); cx++) for (let cz = Math.floor((V.az - V.R) / 50); cz <= Math.floor((V.az + V.R) / 50); cz++) {
    const l = net.grid.get(cx * 65536 + cz); if (!l) continue;
    for (let k = 0; k < l.length; k += 2) if (roadOK(l[k])) edges.add(l[k]);
  }
  const P = net.pts, best = [];
  for (const e of edges) {
    const s0 = net.pstart[e], n = net.pcount[e], len = net.len[e], hw = (net.width[e] || 7) * 0.5;
    if (len < 60) continue;
    let seg = 0;
    for (let s = 20; s < len - 20; s += outdoor ? 30 : 16) {
      while (seg < n - 2 && net.cum[s0 + seg + 1] < s) seg++;
      const a = (s0 + seg) * 3, Lg = net.cum[s0 + seg + 1] - net.cum[s0 + seg] || 1, t = (s - net.cum[s0 + seg]) / Lg;
      const dx = (P[a + 3] - P[a]) / Lg, dz = (P[a + 5] - P[a + 2]) / Lg, rx = P[a] + (P[a + 3] - P[a]) * t, rz = P[a + 2] + (P[a + 5] - P[a + 2]) * t;
      const dA = Math.hypot(rx - V.ax, rz - V.az); if (dA > V.R) continue;
      for (const side of [1, -1]) {
        const ddx = dx * side, ddz = dz * side, nx = -ddz, nz = ddx;
        if (chosen.some(c => Math.hypot(c.x - rx, c.z - rz) < 1500)) continue;
        const p = outdoor ? await fieldPlot(T, L, rx, rz, ddx, ddz, nx, nz, hw, e) : await hallPlot(T, rx, rz, ddx, ddz, nx, nz, hw, e);
        if (!p) continue;
        const ind = outdoor ? 0 : await industry(p.cx, p.cz), cls = net.clsName(e);
        const score = outdoor ? p.farm * 4 - (p.yhi - p.ylo) * 0.15 + (cls === 'unclassified' || cls === 'tertiary' ? 1 : 0) - dA / 2000
          : Math.min(ind, 25) * 1.2 + (1 - p.soft) * 3 - (p.yhi - p.ylo) * 0.8 + ({ unclassified: 1, service: 0.8, tertiary: 0.9, secondary: 0.6, residential: 0.1, primary: 0.4 }[cls] ?? 0) * 2 - dA / 600;
        best.push({ score, ind, cls, e, rx, rz, dx: ddx, dz: ddz, ...p, name: net.roadName(e) });
      }
    }
  }
  best.sort((a, b) => b.score - a.score);
  const b = best[0];
  if (!b) { console.warn('no plot for', V.id); lines.push(`  // ${V.id}: no plot found`); continue; }
  chosen.push({ x: b.cx, z: b.cz });
  const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
  lines.push(`  ${V.id}: { x: ${r1(b.cx)}, z: ${r1(b.cz)}, ylo: ${r1(b.ylo)}, yhi: ${r1(b.yhi)}, ang: ${r3(Math.atan2(b.dz, b.dx))}, off: ${r1(b.off)}, roadX: ${r1(b.rx)}, roadZ: ${r1(b.rz)}, street: ${JSON.stringify(b.name || '')}, town: ${JSON.stringify(V.town)}, estate: ${b.ind} },`);
  console.log(`${V.id.padEnd(10)} ${best.length} plots; best ${b.cls} "${b.name}" ${Math.round(Math.hypot(b.rx - V.ax, b.rz - V.az))} m from the anchor, ${b.ind} sheds, fall ${(b.yhi - b.ylo).toFixed(1)} m`);
}
const out = `// GENERATED by tools/world/place_karting.mjs: do not edit by hand; re-run the tool after a world rebuild.
// Plots for the karting venues (karting.js, kartTracks.js): the three indoor centres set back from a road behind
// their car parks, the outdoor circuit out on the fields. x/z: the venue's centre; ang: the road's direction (the
// venue's +x); the venue's +z points away from the road; off: road centre -> venue centre (m); ylo/yhi: the ground.
import { KART_TRACKS, sampleTrack } from './kartTracks.js';
export const KART_SITES = {
${lines.join('\n')}
};
// each venue's frame, and (outdoors) the track sampled every 3 m in world coordinates for the clearance test
const V = Object.entries(KART_SITES).map(([id, s]) => {
  const T = KART_TRACKS[id], dx = Math.cos(s.ang), dz = Math.sin(s.ang), nx = -dz, nz = dx;
  const box = T.hall || T.area, v = { id, ...s, dx, dz, nx, nz, hall: !!T.hall, W: box.W, D: box.D, R: Math.hypot(box.W, box.D) / 2 + 40 };
  if (!T.hall) { const L = sampleTrack(T, 3); v.trk = []; for (let j = 0; j < L.n; j++) v.trk.push(s.x + dx * L.X[j] + nx * L.Z[j], s.z + dz * L.X[j] + nz * L.Z[j], L.HW[j]); }
  return v;
});
// the venue's own frame: world (x, z) -> [along, across] (metres from its centre)
export const kartLocal = (v, x, z) => { const ax = x - v.x, az = z - v.z; return [ax * v.dx + az * v.dz, ax * v.nx + az * v.nz]; };
// is world point (x, z), padded by r, on a karting venue's ground (a hall and its car park; the outdoor track with its
// run-off, and its paddock)? Nothing is planted, fenced or built there, and no grass grows through the floor.
export function onKartPlot(x, z, r = 0) {
  for (const v of V) {
    if (Math.abs(x - v.x) > v.R || Math.abs(z - v.z) > v.R) continue;
    const [a, b] = kartLocal(v, x, z);
    if (v.hall) { if (Math.abs(a) < v.W / 2 + 3 + r && b > -v.D / 2 - ${APRON} - r && b < v.D / 2 + 3 + r) return true; continue; }
    if (Math.abs(a) < 45 + r && b > -v.D / 2 - 32 - r && b < -v.D / 2 + 4 + r) return true;   // the paddock and its lane
    for (let k = 0; k < v.trk.length; k += 3) { const d = Math.hypot(x - v.trk[k], z - v.trk[k + 1]); if (d < v.trk[k + 2] + 7 + r) return true; }
  }
  return false;
}
`;
fs.writeFileSync(path.join(ROOT, 'src/kartSites.js'), out);
console.log('wrote src/kartSites.js');
