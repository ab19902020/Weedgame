// (v0.95) Where the prison goes (src/prison.js PRISON): open land (grass, farmland, scrub; no buildings, water, wood
// or roads inside) about 190 x 150 m, nearly flat (under 3 m of fall across it), with a road within 40 m of one side,
// clear of the towns' centres and of the farms' fields (farms.js). Reads the world tiles' land cover and heights.
//   node tools/prison/find_site.mjs
import fs from 'node:fs';
import { decode, inflate } from '../../src/data.js';
const W = new URL('../../www/world/', import.meta.url).pathname, man = JSON.parse(fs.readFileSync(W + 'manifest.json'));
const T = new Map();
for (const key of man.tiles) {
  const raw = fs.readFileSync(W + 'tiles/' + key + '.bin'), ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  let c; try { c = decode(ab); } catch { c = decode(await inflate(ab)); }
  if (c.arrays.lc) T.set(c.header.ix + ',' + c.header.iz, { lc: c.arrays.lc, h: c.arrays.h, hmin: c.header.hmin, ox: c.header.ix * 256, oz: c.header.iz * 256 });
}
const tile = (x, z) => T.get(Math.floor(x / 256) + ',' + Math.floor(z / 256));
const lc = (x, z) => { const t = tile(x, z); if (!t) return -1; return t.lc[Math.floor((z - t.oz) / 2) * 128 + Math.floor((x - t.ox) / 2)]; };
const ht = (x, z) => { const t = tile(x, z); if (!t?.h) return null; const i = Math.min(64, Math.round((x - t.ox) / 4)), j = Math.min(64, Math.round((z - t.oz) / 4)); return t.hmin + t.h[j * 65 + i] / 100; };
const OPEN = new Set([0, 6, 15]);   // grass, farm, scrub
const FARMS = [[-1106, -3488], [-576, 982], [-3514, 1528], [2969, 3547], [991, -2283], [-2818, -4327], [-2880, 4339], [-6261, 2436]];
const towns = man.districts.filter(d => /town centre|Woodley|Earley|Wokingham|Winnersh|Caversham/.test(d.name));
const want = [['Winnersh', -766, 179], ['Arborfield', -2880, 4339], ['Shinfield', -5600, 2600], ['Hurst', 991, -2283], ['Lower Earley', -3473, 554], ['Bracknell', 6500, 1500]];
const L = 190, D = 150, out = [];
for (const [name, cx, cz] of want) {
  let best = null;
  for (let r = 300; r < 3500 && !best; r += 60) for (let a = 0; a < 6.283 && !best; a += 60 / r) for (const h of [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) {
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, ux = Math.cos(h), uz = Math.sin(h), vx = -uz, vz = ux;
    if (FARMS.some(([fx, fz]) => Math.hypot(fx - x, fz - z) < 350) || towns.some(d => Math.hypot(d.x - x, d.z - z) < 700)) continue;
    let ok = true, hmin = 1e9, hmax = -1e9;
    for (let u = -L / 2; u <= L / 2 && ok; u += 8) for (let w = -D / 2; w <= D / 2; w += 8) {
      const px = x + ux * u + vx * w, pz = z + uz * u + vz * w;
      if (!OPEN.has(lc(px, pz))) { ok = false; break; }
      const y = ht(px, pz); if (y == null) { ok = false; break; } hmin = Math.min(hmin, y); hmax = Math.max(hmax, y);
    }
    if (!ok || hmax - hmin > 3) continue;
    // a road within 40 m of the front (the -v side)
    let road = null;
    for (let d = D / 2 + 4; d <= D / 2 + 40 && !road; d += 3) for (let u = -30; u <= 30; u += 10) { const px = x - vx * d + ux * u, pz = z - vz * d + uz * u; if (lc(px, pz) === 1) { road = { d: Math.round(d - D / 2), x: Math.round(px), z: Math.round(pz) }; break; } }
    if (!road) continue;
    best = { near: name, x: Math.round(x), z: Math.round(z), heading: +h.toFixed(4), fall: +(hmax - hmin).toFixed(2), ground: +hmin.toFixed(2), road };
  }
  if (best) { out.push(best); console.log(JSON.stringify(best)); } else console.log(name, 'none');
}
