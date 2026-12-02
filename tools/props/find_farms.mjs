// (v0.93) Where the farms' fields go (farms.js FARMS): for each town, the nearest big patch of farmland (land cover
// 6, 90% farm for 40 m round) with a road (class 1) within 90 m to drive the backhoe out on. Reads the world tiles.
//   node tools/props/find_farms.mjs
import fs from 'node:fs';
import { decode, inflate } from '../../src/data.js';
const W = new URL('../../www/world/', import.meta.url).pathname, man = JSON.parse(fs.readFileSync(W + 'manifest.json'));
const lcAt = new Map();
for (const key of man.tiles) {
  const raw = fs.readFileSync(W + 'tiles/' + key + '.bin'), ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  let c; try { c = decode(ab); } catch { c = decode(await inflate(ab)); }
  if (c.arrays.lc) lcAt.set(c.header.ix + ',' + c.header.iz, c.arrays.lc);
}
const lc = (x, z) => { const ix = Math.floor(x / 256), iz = Math.floor(z / 256), a = lcAt.get(ix + ',' + iz); if (!a) return -1; const lx = Math.floor((x - ix * 256) / 2), lz = Math.floor((z - iz * 256) / 2); return a[lz * 128 + lx]; };
const towns = man.districts.filter(d => /^(Woodley|Winnersh|Earley|Lower Earley|Wokingham|Emmbrook|Whitley Wood|Bracknell town centre|Shinfield|Arborfield|Twyford|Hurst|Sonning)/.test(d.name));
const out = [];
for (const t of towns) {
  let best = null;
  for (let r = 100; r < 3000 && !best; r += 25) for (let a = 0; a < 6.283; a += 12 / r) {
    const x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; if (lc(x, z) !== 6) continue;
    let farm = 0, n = 0; for (let u = -40; u <= 40; u += 10) for (let w = -40; w <= 40; w += 10) { n++; if (lc(x + u, z + w) === 6) farm++; }
    if (farm / n < 0.9) continue;
    let road = null; for (let d = 20; d <= 90 && !road; d += 4) for (let b = 0; b < 6.283; b += 0.25) if (lc(x + Math.cos(b) * d, z + Math.sin(b) * d) === 1) { road = { d, x: Math.round(x + Math.cos(b) * d), z: Math.round(z + Math.sin(b) * d) }; break; }
    if (!road) continue;
    best = { town: t.name, x: Math.round(x), z: Math.round(z), road, from: Math.round(r) }; break;
  }
  if (best && !out.some(o => Math.hypot(o.x - best.x, o.z - best.z) < 400)) out.push(best);
}
console.log(JSON.stringify(out));
