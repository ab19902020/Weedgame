// Places the secrets (secrets.js) and writes src/secretSites.js:
//   GNOMES: twelve garden gnomes, each in the back garden of a house you can go into, spread across the map (no two
//           within 900 m), on garden or grass clear of buildings and trees
//   CROP:   a flat open field near Barkham Wood (ufo.js WOOD) for the crop circle: 70 m of grass with under 1.5 m of
//           fall, nothing built on it, no trees, a road within reach
//   HILL:   the high open ground where the stranger waits (the highest grass near a road on the map)
//   RIVER:  a wide stretch of open water for the thing in the river (all water for 30 m round)
// Re-run after a world rebuild: `node tools/world/place_secrets.mjs`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_DRIVE } from '../../src/network.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TILE = 256;
const WOOD = { x: -1540, z: 3420 }, ESTATE = { x: -3105, z: -4990 };
const raw = fs.readFileSync(path.join(ROOT, 'www/world/network.bin'));
const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
let nc; try { nc = decode(ab); } catch { nc = decode(await inflate(ab)); }
const net = new Network(nc);
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world/manifest.json'), 'utf8'));
const tilesList = manifest.tiles, exists = new Set(tilesList);
const sites = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world/interiors.json'), 'utf8')).sites;

const cache = new Map();
async function tile(tx, tz) {
  const k = `${tx}_${tz}`;
  if (cache.has(k)) return cache.get(k);
  let t = null;
  if (exists.has(k)) {
    const r = fs.readFileSync(path.join(ROOT, 'www/world/tiles', k + '.bin'));
    const b = r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength);
    let c; try { c = decode(b); } catch { c = decode(await inflate(b)); }
    const A = c.arrays, ox = tx * TILE, oz = tz * TILE;
    const rings = [];
    if (A.bP) { let ci = 0, ri = 0; for (let bi = 0; bi < A.bP.length; bi++) for (let q = 0; q < A.bP[bi]; q++) { const n = A.bR[ri++], ring = []; for (let p = 0; p < n; p++, ci++) ring.push([A.bC[ci * 2] / 10 + ox, A.bC[ci * 2 + 1] / 10 + oz]); if (!q) rings.push(ring); } }
    const trees = []; const tr = A.tr || []; for (let i = 0; i + 1 < tr.length; i += 4) trees.push([tr[i] + ox, tr[i + 1] + oz]);
    t = { lc: A.lc, h: A.h, hmin: c.header.hmin, rings, trees, ox, oz };
  }
  cache.set(k, t);
  return t;
}
const lcAt = async (x, z) => { const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE), t = await tile(tx, tz); if (!t) return 4; const lx = x - tx * TILE, lz = z - tz * TILE; return t.lc[Math.min(127, lz >> 1) * 128 + Math.min(127, lx >> 1)]; };
const hAt = async (x, z) => {
  const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE), t = await tile(tx, tz); if (!t) return null;
  const fx = (x - tx * TILE) / 4, fz = (z - tz * TILE) / 4, i = Math.min(63, Math.floor(fx)), j = Math.min(63, Math.floor(fz)), u = fx - i, v = fz - j;
  const H = (a, b) => t.hmin + t.h[b * 65 + a] / 100;
  return (H(i, j) * (1 - u) + H(i + 1, j) * u) * (1 - v) + (H(i, j + 1) * (1 - u) + H(i + 1, j + 1) * u) * v;
};
const inRing = (ring, x, z) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, az] = ring[i], [bx, bz] = ring[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
const near = async (x, z, R) => { const out = []; for (let tx = Math.floor((x - R) / TILE); tx <= Math.floor((x + R) / TILE); tx++) for (let tz = Math.floor((z - R) / TILE); tz <= Math.floor((z + R) / TILE); tz++) { const t = await tile(tx, tz); if (t) out.push(t); } return out; };
const clearAt = async (x, z, r, okLc) => {
  for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (!okLc.has(await lcAt(x + dx, z + dz))) return false;
  for (const t of await near(x, z, r + 30)) { for (const ring of t.rings) if (inRing(ring, x, z)) return false; for (const [tx, tz] of t.trees) if (Math.hypot(tx - x, tz - z) < r + 1.2) return false; }
  return true;
};
const r1 = v => Math.round(v * 10) / 10;
const roadNear = (x, z, R) => net.nearest(x, z, R, e => !net.dead[e] && (net.flags[e] & F_DRIVE) && !net.layer[e]);

// ---- gnomes
const GARDEN = new Set([11, 0]);
const houses = sites.filter(s => /detached|semi|terrace|cottage|bungalow/.test(s.kind)).sort((a, b) => (a.id * 7919 % 1009) - (b.id * 7919 % 1009));
const gnomes = [];
for (const S of houses) {
  if (gnomes.length >= 12) break;
  const [ox, oz] = S.o, at = (lx, ly) => [ox + S.ax[0] * lx + S.ay[0] * ly, oz + S.ax[1] * lx + S.ay[1] * ly];
  let got = null;
  for (const [fx, back] of [[0.25, 4], [0.75, 4], [0.5, 6], [0.2, 7], [0.8, 7], [0.5, 3]]) {
    const [x, z] = at(S.W * fx, S.D + back);
    if (gnomes.some(g => Math.hypot(g.x - x, g.z - z) < 900)) break;
    if (await clearAt(x, z, 1.0, GARDEN)) { got = { x, z }; break; }
  }
  if (!got) continue;
  const y = await hAt(got.x, got.z);
  const face = Math.atan2(-S.ay[1], -S.ay[0]);   // looking back at the house
  gnomes.push({ x: r1(got.x), z: r1(got.z), y: r1(y), face: Math.round(face * 100) / 100, site: S.id, street: S.street || '', area: S.district || '' });
}
console.log('gnomes', gnomes.length, gnomes.map(g => g.area).join(', '));

// ---- the crop circle: a flat open field near the wood
const FIELD = new Set([0, 15]);
let crop = null; const CR = {};
for (let r = 380; r < 2600 && !crop; r += 40) for (let a = 0; a < Math.PI * 2 && !crop; a += 0.12) {
  const x = WOOD.x + Math.cos(a) * r, z = WOOD.z + Math.sin(a) * r;
  let ok = true, lo = 1e9, hi = -1e9;
  for (let dx = -36; dx <= 36 && ok; dx += 6) for (let dz = -36; dz <= 36 && ok; dz += 6) {
    if (!FIELD.has(await lcAt(x + dx, z + dz))) ok = false;
    const h = await hAt(x + dx, z + dz); if (h == null) ok = false; else { lo = Math.min(lo, h); hi = Math.max(hi, h); }
  }
  if (!ok) { CR.lc = (CR.lc || 0) + 1; continue; }
  if (hi - lo > 1.5) { CR.fall = (CR.fall || 0) + 1; continue; }
  if (!(await clearAt(x, z, 19, FIELD))) { CR.clear = (CR.clear || 0) + 1; continue; }
  const n = roadNear(x, z, 260); if (!n) { CR.road = (CR.road || 0) + 1; continue; }
  crop = { x: r1(x), z: r1(z), y: r1((lo + hi) / 2), road: net.roadName(n.e) || '', fall: r1(hi - lo) };
}
console.log('crop', crop, CR);

// ---- the hill: the highest open ground near a road (sampled every 48 m over every tile)
let hill = null;
for (const k of tilesList) {
  const [tx, tz] = k.split('_').map(Number);
  for (let i = 24; i < TILE; i += 48) for (let j = 24; j < TILE; j += 48) {
    const x = tx * TILE + i, z = tz * TILE + j, h = await hAt(x, z);
    if (h == null || (hill && h <= hill.y)) continue;
    if (!FIELD.has(await lcAt(x, z))) continue;
    const n = roadNear(x, z, 120); if (!n) continue;
    if (!(await clearAt(x, z, 3, FIELD))) continue;
    hill = { x: r1(x), z: r1(z), y: r1(h), road: net.roadName(n.e) || '' };
  }
}
console.log('hill', hill);

// ---- the river: open water all round for 30 m, the nearest such to Sonning
let river = null;
for (let r = 0; r < 6000 && !river; r += 30) for (let a = 0; a < Math.PI * 2 && !river; a += Math.max(0.02, 30 / Math.max(30, r))) {
  const x = ESTATE.x + Math.cos(a) * r, z = ESTATE.z + Math.sin(a) * r;
  if (await lcAt(x, z) !== 4) continue;
  let ok = true; for (let q = 0; q < 16 && ok; q++) { const b = q / 16 * Math.PI * 2; for (const d of [15, 30]) if (await lcAt(x + Math.cos(b) * d, z + Math.sin(b) * d) !== 4) ok = false; }
  if (ok) river = { x: r1(x), z: r1(z) };
}
console.log('river', river);

const out = `// (v1.7.14) where the secrets are (secrets.js): written by tools/world/place_secrets.mjs, don't edit by hand.
// GNOMES: twelve garden gnomes in back gardens (x, z, y ground, face: the way it looks); CROP: the crop circle's
// field near Barkham Wood; HILL: the high ground where the stranger waits; RIVER: open water for the thing in it
export const GNOMES = ${JSON.stringify(gnomes, null, 0).replace(/\},\{/g, '},\n  {').replace('[{', '[\n  {').replace('}]', '},\n]')};
export const CROP = ${JSON.stringify(crop)};
export const HILL = ${JSON.stringify(hill)};
export const RIVER = ${JSON.stringify(river)};
// a gnome's spot: no garden tree or shrub is dressed onto it (tileWorker.js)
export function onGnome(x, z, r = 0) { for (const g of GNOMES) if (Math.abs(g.x - x) < 1.4 + r && Math.abs(g.z - z) < 1.4 + r) return true; return false; }
`;
fs.writeFileSync(path.join(ROOT, 'src/secretSites.js'), out);
console.log('wrote src/secretSites.js');
