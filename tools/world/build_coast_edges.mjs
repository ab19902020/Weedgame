// Generates www/world/coast_edges.json from the perimeter tiles of www/world/manifest.json.
// Captures the exact boundary elevations along every exposed outer edge (sampled every 32 m,
// 9 points per 256 m edge) so procedural coastal ring tiles stitch seamlessly with zero cracks.
import fs from 'node:fs';
import { inflateSync } from 'node:zlib';
import { decode } from '../../src/data.js';

const manifest = JSON.parse(fs.readFileSync('www/world/manifest.json', 'utf8'));
const tset = new Set(manifest.tiles);
const NT = 65;
const STEP_IDX = [0, 8, 16, 24, 32, 40, 48, 56, 64];

const edges = {};
let exposedCount = 0;

for (const key of manifest.tiles) {
  const [tx, tz] = key.split('_').map(Number);
  const needN = !tset.has(`${tx}_${tz - 1}`);
  const needS = !tset.has(`${tx}_${tz + 1}`);
  const needW = !tset.has(`${tx - 1}_${tz}`);
  const needE = !tset.has(`${tx + 1}_${tz}`);
  if (!needN && !needS && !needW && !needE) continue;

  const raw = inflateSync(fs.readFileSync(`www/world/tiles/${key}.bin`));
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const c = decode(ab);
  const hmin = c.header.hmin;
  const H = c.arrays.h;
  const hAt = (i, j) => +(hmin + H[j * NT + i] / 100).toFixed(1);

  const rec = {};
  if (needN) { rec.n = STEP_IDX.map(i => hAt(i, 0)); exposedCount++; }
  if (needS) { rec.s = STEP_IDX.map(i => hAt(i, NT - 1)); exposedCount++; }
  if (needW) { rec.w = STEP_IDX.map(j => hAt(0, j)); exposedCount++; }
  if (needE) { rec.e = STEP_IDX.map(j => hAt(NT - 1, j)); exposedCount++; }
  edges[key] = rec;
}

const out = { version: 1, seaY: 12.0, stepM: 32, edges };
fs.writeFileSync('www/world/coast_edges.json', JSON.stringify(out));
console.log(`Wrote www/world/coast_edges.json (${Object.keys(edges).length} perimeter tiles, ${exposedCount} exposed edges, ${(fs.statSync('www/world/coast_edges.json').size / 1024).toFixed(1)} KB)`);
