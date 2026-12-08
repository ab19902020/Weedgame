// (v1.5.4) Looks for the airfield's ground (airfield.js): a long flat open field with no road, building, water or rail
// in it, by a road, for a 760 m runway with its aprons, either way round (east-west or north-south). The same scan
// as find_mx_sites.mjs (2 m landcover on an 8 m grid, summed-area tables). node tools/world/find_airfield.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_DRIVE } from '../../src/network.js';
import { TOWN_CORES } from '../../src/streetDressing.js';
import { KART_SITES } from '../../src/kartSites.js';
import { GARAGE_PLOTS } from '../../src/garageSites.js';
import * as MV from '../../src/motoPlots.js';
const MX = Object.values(MV).flatMap(v => Array.isArray(v) ? v : typeof v === 'object' && v ? Object.values(v) : []).filter(v => v && typeof v.x === 'number');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TILE = 256, C = 8, PER = TILE / C;
const raw = fs.readFileSync(path.join(ROOT, 'www/world/network.bin'));
const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
let nc; try { nc = decode(ab); } catch { nc = decode(await inflate(ab)); }
const net = new Network(nc);
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world/manifest.json'), 'utf8'));
const keys = manifest.tiles.map(k => k.split('_').map(Number));
const TX0 = Math.min(...keys.map(k => k[0])), TX1 = Math.max(...keys.map(k => k[0])), TZ0 = Math.min(...keys.map(k => k[1])), TZ1 = Math.max(...keys.map(k => k[1]));
const NX = (TX1 - TX0 + 1) * PER, NZ = (TZ1 - TZ0 + 1) * PER;
// per 8 m cell: share of wood, share of open ground, any forbidden class, the height (m)
const WOOD = new Float32Array(NX * NZ), OPEN = new Float32Array(NX * NZ), BAD = new Uint8Array(NX * NZ).fill(1), H = new Float32Array(NX * NZ).fill(NaN);
const OPEN_LC = new Set([0, 6, 15, 17, 18]);
const BAD_LC = new Set([1, 2, 3, 4, 8, 9, 10, 11, 12, 13, 14, 16, 19]);
let done = 0;
for (const [tx, tz] of keys) {
  const r = fs.readFileSync(path.join(ROOT, 'www/world/tiles', `${tx}_${tz}.bin`));
  const b = r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength);
  let c; try { c = decode(b); } catch { c = decode(await inflate(b)); }
  const lc = c.arrays.lc, h = c.arrays.h, hmin = c.header.hmin;
  if (!lc) continue;
  for (let j = 0; j < PER; j++) for (let i = 0; i < PER; i++) {
    let w = 0, o = 0, bad = 0;
    for (let b2 = 0; b2 < 4; b2++) for (let a = 0; a < 4; a++) {
      const v = lc[(j * 4 + b2) * 128 + i * 4 + a];
      if (v === 5) w++; else if (OPEN_LC.has(v)) o++; else if (BAD_LC.has(v)) bad++;
    }
    const gx = (tx - TX0) * PER + i, gz = (tz - TZ0) * PER + j, k = gz * NX + gx;
    WOOD[k] = w / 16; OPEN[k] = o / 16; BAD[k] = bad > 0 ? 1 : 0;
    H[k] = hmin + h[Math.min(64, Math.round(j * C / 4)) * 65 + Math.min(64, Math.round(i * C / 4))] / 100;
  }
  if (++done % 500 === 0) console.error('tiles', done);
}
// summed-area tables
function sat(A) { const S = new Float64Array((NX + 1) * (NZ + 1)); for (let j = 0; j < NZ; j++) { let row = 0; for (let i = 0; i < NX; i++) { row += A[j * NX + i]; S[(j + 1) * (NX + 1) + i + 1] = S[j * (NX + 1) + i + 1] + row; } } return S; }
const SW = sat(WOOD), SO = sat(OPEN), SB = sat(BAD);
const sum = (S, i, j, w, d) => S[(j + d) * (NX + 1) + i + w] - S[j * (NX + 1) + i + w] - S[(j + d) * (NX + 1) + i] + S[j * (NX + 1) + i];
const wx = i => (i + TX0 * PER) * C, wz = j => (j + TZ0 * PER) * C;
const anyRoad = e => !net.dead[e] && (net.flags[e] & F_DRIVE);
function search(name, W, D, test, score, n = 6) {
  const w = Math.round(W / C), d = Math.round(D / C), out = [];
  for (let j = 0; j + d < NZ; j += 2) for (let i = 0; i + w < NX; i += 2) {
    if (sum(SB, i, j, w, d) > 0) continue;
    const area = w * d, f = { wood: sum(SW, i, j, w, d) / area, open: sum(SO, i, j, w, d) / area };
    if (!test(f)) continue;
    const cx = wx(i) + W / 2, cz = wz(j) + D / 2;
    if (TOWN_CORES.some(c => Math.hypot(cx - c.x, cz - c.z) < c.r + 150)) continue;
    if (MX.some(s => Math.hypot(s.x - cx, s.z - cz) < 700)) continue;
    if (Object.values(KART_SITES).some(s => Math.hypot(s.x - cx, s.z - cz) < 400) || Object.values(GARAGE_PLOTS).some(g => Math.hypot(g.x - cx, g.z - cz) < 250)) continue;
    let lo = 1e9, hi = -1e9, nan = false;
    for (let b = 0; b <= d; b += 2) for (let a = 0; a <= w; a += 2) { const y = H[Math.min(NZ - 1, j + b) * NX + Math.min(NX - 1, i + a)]; if (isNaN(y)) nan = true; lo = Math.min(lo, y); hi = Math.max(hi, y); }
    if (nan) continue;
    if (net.nearest(cx, cz, Math.hypot(W, D) / 2 + 4, anyRoad)) continue;     // no road through it
    const road = net.nearest(cx, cz, Math.hypot(W, D) / 2 + 140, anyRoad);
    if (!road) continue;
    out.push({ cx: Math.round(cx), cz: Math.round(cz), ...f, range: +(hi - lo).toFixed(1), road: Math.round(Math.hypot(road.x - cx, road.z - cz)), s: score(f, hi - lo, cx, cz) });
  }
  out.sort((a, b) => b.s - a.s);
  const pick = [];
  for (const o of out) { if (pick.every(p => Math.hypot(p.cx - o.cx, p.cz - o.cz) > 600)) pick.push(o); if (pick.length >= n) break; }
  console.log('==', name, out.length, 'candidates');
  for (const p of pick) console.log(JSON.stringify({ ...p, wood: +p.wood.toFixed(2), open: +p.open.toFixed(2), s: +p.s.toFixed(2), town: TOWN_CORES.reduce((b, c) => Math.hypot(p.cx - c.x, p.cz - c.z) < Math.hypot(p.cx - b.x, p.cz - b.z) ? c : b).name }));
}
const nearTown = (x, z) => Math.min(...TOWN_CORES.filter(c => c.lv >= 2).map(c => Math.hypot(x - c.x, z - c.z)));
search('runway east-west', 840, 130, f => f.open > 0.95, (f, r, x, z) => -r * 0.6 + f.open * 4 - Math.abs(nearTown(x, z) - 2500) / 2000);
search('runway north-south', 130, 840, f => f.open > 0.95, (f, r, x, z) => -r * 0.6 + f.open * 4 - Math.abs(nearTown(x, z) - 2500) / 2000);
