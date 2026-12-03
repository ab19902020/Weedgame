// (v0.96) Reading's landmark buildings from the map data: name, footprint (world x, z), ground level and wall height.
// Writes tools/prison/landmarks.json for src/readingLandmarks.js; tall unnamed buildings in the centre are listed too.
import fs from 'node:fs';
import { decode, inflate } from '../../src/data.js';
const W = new URL('../../www/world/', import.meta.url).pathname;
const NAMES = /^(Reading Gaol|Abbey Ruins|The Abbey Gateway|Abbey Gate|Thames Tower|The Blade|Verto|Forbury Place|Reading Town Hall)$/;
const out = [];
for (let ix = -31; ix <= -26; ix++) for (let iz = -12; iz <= -8; iz++) {
  const key = ix + '_' + iz, f = W + 'tiles/' + key + '.bin'; if (!fs.existsSync(f)) continue;
  const raw = fs.readFileSync(f), ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  let c; try { c = decode(ab); } catch { c = decode(await inflate(ab)); }
  const H = c.header, A = c.arrays, P = A.bP, R = A.bR, C = A.bC, M = A.bM, NM = 16; if (!P) continue;
  let ri = 0, ci = 0;
  for (let bi = 0; bi < P.length; bi++) {
    const rings = [];
    for (let k = 0; k < P[bi]; k++) { const n = R[ri++], ring = []; for (let q = 0; q < n; q++) ring.push([+(ix * 256 + C[(ci + q) * 2] / 10).toFixed(2), +(iz * 256 + C[(ci + q) * 2 + 1] / 10).toFixed(2)]); ci += n; rings.push(ring); }
    const name = H.bn?.[bi] || '', wallH = M[bi * NM + 2], ground = H.hmin + M[bi * NM + 1];
    if (NAMES.test(name) || wallH > 30) out.push({ key, bi, name, wallH: +wallH.toFixed(1), ground: +ground.toFixed(2), roof: M[bi * NM + 3], ring: rings[0], holes: rings.length - 1 });
  }
}
fs.writeFileSync(new URL('./landmarks.json', import.meta.url), JSON.stringify(out));
for (const b of out) { const xs = b.ring.map(p => p[0]), zs = b.ring.map(p => p[1]); console.log(b.key, b.bi, (b.name || '(unnamed)').padEnd(20), 'h', b.wallH, 'pts', b.ring.length, 'x', Math.min(...xs).toFixed(0), Math.max(...xs).toFixed(0), 'z', Math.min(...zs).toFixed(0), Math.max(...zs).toFixed(0)); }
