// Finds houses with room for a proper garage on the side (houseGarages.js) and writes src/houseGarageSites.js.
//
// A garage is built against one side wall of a house you can walk into (a detached house, a cottage, a bungalow, the
// free end of a semi), flush with the front, its up-and-over door facing the street the same way the front door does,
// with a driveway in front of it out to the road. A plot must be:
//   - garden, grass or scrub under the whole garage (no building, road, path, car park, water or yard),
//   - clear of every other building, mapped tree, parking bay and wall, fence or hedge line,
//   - flat enough for a garage floor (< 0.7 m fall across it),
//   - a straight run of no building, water or rail from its door to a drivable road within 18 m.
// The best are kept, spread out across the map (no two within 170 m), nicer houses and districts first.
// Re-run after a world rebuild: `node tools/world/place_house_garages.mjs`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_DRIVE, F_BRIDGE, F_TUNNEL } from '../../src/network.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TILE = 256, WANT = 14, SPREAD = 170;
// the garage, in the house's frame (x along the front, y back from the front wall): outer width and depth, the gap to
// the house wall, and how far back from the front wall its door is
export const GW = 4.2, GD = 6.6, GAP = 0.06, SET = 0.35;
// grass, garden, scrub, hard standing (a side drive), and 'building': the 2 m landcover grid smears the house's own
// walls a cell or two over its side (other buildings are ruled out against their real outlines below)
const OK_LC = new Set([0, 3, 11, 15, 17]);
const DRIVE_BAD = new Set([3, 4, 9, 13, 16]);             // building, water, rail, pitch, cemetery
const KIND_SCORE = { detached: 3, cottage: 2.4, bungalow: 1.6, semi: 1, terrace: 0.6 };   // (a terrace: its end house)
const NICE = /Sonning|Caversham Heights|Wokingham|Twyford|Charvil|Wargrave|Emmer Green|Arborfield|Finchampstead|Crowthorne|Binfield|Hurst|Ruscombe|Shinfield|Spencers Wood|Lower Earley|Woodley|Winnersh/;

const raw = fs.readFileSync(path.join(ROOT, 'www/world/network.bin'));
const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
let nc; try { nc = decode(ab); } catch { nc = decode(await inflate(ab)); }
const net = new Network(nc);
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world/manifest.json'), 'utf8'));
const exists = new Set(manifest.tiles);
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
    // building outlines (world), first ring of each
    const rings = [];
    if (A.bP) { let ci = 0, ri = 0; for (let bi = 0; bi < A.bP.length; bi++) for (let q = 0; q < A.bP[bi]; q++) { const n = A.bR[ri++], ring = []; for (let p = 0; p < n; p++, ci++) ring.push([A.bC[ci * 2] / 10 + ox, A.bC[ci * 2 + 1] / 10 + oz]); if (!q) rings.push({ bi, ring }); } }
    // wall, fence and hedge lines (world)
    const lines = [];
    if (A.wlM) { let ci = 0; for (let k = 0; k < A.wlM.length; k += 3) { const n = A.wlM[k], pts = []; for (let q = 0; q < n; q++) pts.push([A.wlC[(ci + q) * 2] / 10 + ox, A.wlC[(ci + q) * 2 + 1] / 10 + oz]); ci += n; if (A.wlM[k + 1] !== 6) lines.push(pts); } }
    t = { lc: A.lc, h: A.h, hmin: c.header.hmin, pk: A.pk || [], tr: A.tr || [], rings, lines, ox, oz };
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
  const fx = (x - tx * TILE) / 4, fz = (z - tz * TILE) / 4, i = Math.min(63, Math.floor(fx)), j = Math.min(63, Math.floor(fz)), u = fx - i, v = fz - j;
  const H = (a, b) => t.hmin + t.h[b * 65 + a] / 100;
  return (H(i, j) * (1 - u) + H(i + 1, j) * u) * (1 - v) + (H(i, j + 1) * (1 - u) + H(i + 1, j + 1) * u) * v;
};
const inRing = (ring, x, z) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, az] = ring[i], [bx, bz] = ring[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
const segX = (p, q, r, s) => { const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]); if (Math.abs(d) < 1e-9) return false; const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d, u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d; return t >= 0 && t <= 1 && u >= 0 && u <= 1; };
const tilesAround = async (x, z, R) => { const out = []; for (let tx = Math.floor((x - R) / TILE); tx <= Math.floor((x + R) / TILE); tx++) for (let tz = Math.floor((z - R) / TILE); tz <= Math.floor((z + R) / TILE); tz++) { const t = await tile(tx, tz); if (t) out.push(t); } return out; };
const drivable = e => !net.dead[e] && (net.flags[e] & F_DRIVE) && !(net.flags[e] & (F_BRIDGE | F_TUNNEL)) && !net.layer[e] && !/motorway|trunk/.test(net.clsName(e));

const REJ = {};
const no = why => { REJ[why] = (REJ[why] || 0) + 1; return null; };
// one side (s: -1 the x = 0 end, +1 the x = W end) of one house
async function tryside(S, s) {
  const [ox, oz] = S.o, [ux, uz] = S.ax, [vx, vz] = S.ay;
  const W = (x, y) => [ox + ux * x + vx * y, oz + uz * x + vz * y];
  const x0 = s < 0 ? -GAP - GW : S.W + GAP, x1 = x0 + GW, y0 = SET, y1 = SET + GD;
  if (S.D < 5.5) return no('shallow');
  // under the garage (and a 0.6 m margin round the three free sides): garden only, and level
  let lo = 1e9, hi = -1e9;
  for (let y = y0 - 0.6; y <= y1 + 0.6; y += 0.6) for (let x = x0 - (s > 0 ? 0 : 0.6); x <= x1 + (s < 0 ? 0 : 0.6); x += 0.6) {
    const [X, Z] = W(x, y), c = await lcAt(X, Z);
    const inner = x >= x0 && x <= x1 && y >= y0 && y <= y1;
    if (inner && !OK_LC.has(c)) return no('lc');
    if (!inner && (c === 1 || c === 4 || c === 9)) return no('lcMargin');
    if (inner) { const h = await hAt(X, Z); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  }
  if (hi - lo > 0.7) return no('slope');
  const corners = [W(x0 - 0.5, y0 - 0.5), W(x1 + 0.5, y0 - 0.5), W(x1 + 0.5, y1 + 0.5), W(x0 - 0.5, y1 + 0.5)];
  const [cx, cz] = W((x0 + x1) / 2, (y0 + y1) / 2);
  const T = await tilesAround(cx, cz, 30);
  // no other building in it (its own house only touches its inner side)
  for (const t of T) for (const { ring } of t.rings) {
    if (Math.hypot(ring[0][0] - cx, ring[0][1] - cz) > 60) continue;
    for (const p of ring) { const lx = (p[0] - ox) * ux + (p[1] - oz) * uz, ly = (p[0] - ox) * vx + (p[1] - oz) * vz; if (lx > x0 + 0.25 && lx < x1 - 0.25 + (s < 0 ? 0 : 0.5) && ly > y0 - 0.4 && ly < y1 + 0.4 && (s < 0 ? lx < -0.3 : lx > S.W + 0.3)) return no('building'); }
    for (let y = y0; y <= y1; y += 0.8) for (let x = x0 + 0.3; x <= x1 - 0.3; x += 0.8) { const [X, Z] = W(x, y); if (inRing(ring, X, Z)) return no('buildingIn'); }
  }
  // no tree, bay or wall line in it or its drive
  for (const t of T) {
    for (const arr of [t.tr, t.pk]) for (let k = 0; k < arr.length; k += 4) {
      const px = arr[k] + t.ox - ox, pz = arr[k + 1] + t.oz - oz, lx = px * ux + pz * uz, ly = px * vx + pz * vz;
      const mid = (x0 + x1) / 2;
      if ((lx > x0 - 0.6 && lx < x1 + 0.6 && ly > y0 - 0.6 && ly < y1 + 0.6) || (Math.abs(lx - mid) < 2.1 && ly > -18 && ly < y0)) return no('treeBay');
    }
    for (const L of t.lines) for (let q = 0; q < L.length - 1; q++) {
      const a = L[q], b = L[q + 1];
      for (let k = 0; k < 4; k++) if (segX(a, b, corners[k], corners[(k + 1) % 4])) return no('wallLine');
      if (inRing(corners, a[0], a[1])) return no('wallLine');
    }
  }
  // the drive: straight out from the door to a drivable road
  let road = null, dl = 0, roadY = 0;
  for (let d = 0.5; d <= 18; d += 0.5) {
    const ok = [];
    for (const off of [-1.3, 0, 1.3]) { const [X, Z] = W((x0 + x1) / 2 + off, y0 - d); ok.push(await lcAt(X, Z)); }
    if (ok.some(c => DRIVE_BAD.has(c))) return no('driveBlocked');
    const [X, Z] = W((x0 + x1) / 2, y0 - d);
    const e = net.nearest(X, Z, 2.5, drivable);
    if (e && ok[1] === 1) { road = e.e; dl = d; roadY = e.y; break; }
  }
  if (road == null) return no('noRoad');
  // the drive can't climb or drop more than a gentle slope to the road (a path or pavement on a raised edge keeps the
  // road's level behind a retaining wall and a railing: tileWorker.js 'railings and retaining walls')
  const rise = Math.abs(hi + 0.06 - roadY);
  if (rise > 1.4 || rise / Math.max(dl, 1) > 0.11) return no('driveSlope');
  // and nothing along it that steps (a raised paving edge)
  { let prev = hi; for (let d = 0.5; d < dl; d += 0.5) { const [X, Z] = W((x0 + x1) / 2, y0 - d), h = await hAt(X, Z), c = await lcAt(X, Z); if ((c === 2 || c === 10 || c === 12) && Math.abs(h - roadY) > 0.45) return no('driveStep'); prev = h; } void prev; }
  // nor a wall, fence, hedge or railing across the drive
  const dmid = (x0 + x1) / 2, drv = [W(dmid - 1.6, y0), W(dmid + 1.6, y0), W(dmid + 1.6, y0 - dl), W(dmid - 1.6, y0 - dl)];
  for (const t of T) for (const L of t.lines) for (let q = 0; q < L.length - 1; q++) {
    for (let k = 0; k < 4; k++) if (segX(L[q], L[q + 1], drv[k], drv[(k + 1) % 4])) return no('driveWall');
  }
  // the drive's points must not cross anyone else's house either
  for (const t of T) for (const { ring } of t.rings) for (let d = 0.5; d < dl; d += 0.7) for (const off of [-1.4, 1.4]) { const [X, Z] = W((x0 + x1) / 2 + off, y0 - d); if (inRing(ring, X, Z)) return no('driveHouse'); }
  const r1 = v => Math.round(v * 100) / 100;
  const [fx, fz] = W((x0 + x1) / 2, y0);   // the middle of the door
  return { cx: r1(cx), cz: r1(cz), fx: r1(fx), fz: r1(fz), y: r1(hi + 0.06), drive: r1(dl), side: s, street: net.roadName(road) || S.street || '' };
}

const districtOf = (x, z) => { let best = null, bk = 1e9; for (const d of manifest.districts) { const k = Math.hypot(d.x - x, d.z - z) / d.r; if (k < bk) { bk = k; best = d; } } return bk <= 1.1 ? best.name : null; };
const found = [];
for (const S of sites) {
  if (!KIND_SCORE[S.kind] || S.brothersHome || S.prison || S.grow) continue;
  for (const s of [-1, 1]) {
    const p = await tryside(S, s);
    if (!p) continue;
    const dist = districtOf(p.cx, p.cz) || S.district || '';
    const score = KIND_SCORE[S.kind] + (NICE.test(dist) ? 1.5 : 0) + Math.min(S.W, 12) * 0.08 - p.drive * 0.04;
    found.push({ S, ...p, dist, score });
  }
}
found.sort((a, b) => b.score - a.score);
const chosen = [];
for (const f of found) {
  if (chosen.length >= WANT) break;
  if (chosen.some(c => Math.hypot(c.cx - f.cx, c.cz - f.cz) < SPREAD || c.S.id === f.S.id)) continue;
  chosen.push(f);
}
console.log(`${found.length} plots found, ${chosen.length} kept`, REJ);
const lines = chosen.map((c, i) => {
  const S = c.S, ang = Math.atan2(-S.ay[1], -S.ay[0]);   // the way the door faces (out to the street)
  console.log(`  hg-${i + 1}: site ${S.id} ${S.kind.padEnd(9)} ${c.street} / ${c.dist}  drive ${c.drive} m  score ${c.score.toFixed(2)}`);
  return `  { id: 'hg-${i + 1}', site: ${S.id}, kind: '${S.kind}', x: ${c.cx}, z: ${c.cz}, y: ${c.y}, doorX: ${c.fx}, doorZ: ${c.fz}, face: ${Math.round(ang * 1000) / 1000}, ux: ${S.ax[0]}, uz: ${S.ax[1]}, side: ${c.side}, drive: ${c.drive}, street: ${JSON.stringify(c.street)}, area: ${JSON.stringify(c.dist)} },`;
});
const out = `// GENERATED by tools/world/place_house_garages.mjs — do not edit by hand; re-run the tool after a world rebuild.
// Houses with a garage built on the side (houseGarages.js): against a side wall, flush with the front, the door facing
// the street, a drive out to the road in front of it. x/z: the garage's middle; y: its floor; doorX/doorZ: the middle of
// its door; face: the way the door faces (radians, atan2(z, x)); ux/uz: along the house front; drive: door to road (m).
export const GARAGE_W = ${GW}, GARAGE_D = ${GD};
export const HOUSE_GARAGES = [
${lines.join('\n')}
];
const G2 = HOUSE_GARAGES.map(g => ({ ...g, fx: Math.cos(g.face), fz: Math.sin(g.face) }));
// is world point (x, z), padded by r, on a house garage or its drive? (nothing is planted or built there)
export function onHouseGarage(x, z, r = 0) {
  for (const g of G2) {
    const dx = x - g.x, dz = z - g.z;
    if (dx > 30 || dx < -30 || dz > 30 || dz < -30) continue;
    const a = dx * g.ux + dz * g.uz, b = -(dx * g.fx + dz * g.fz);   // a: across, b: back from the door's side
    if (Math.abs(a) < GARAGE_W / 2 + 0.4 + r && b < GARAGE_D / 2 + 0.4 + r && b > -(GARAGE_D / 2 + g.drive) - r) return true;
  }
  return false;
}
`;
fs.writeFileSync(path.join(ROOT, 'src/houseGarageSites.js'), out);
console.log('wrote src/houseGarageSites.js');
