// (v0.96) Reading's named buildings in the map data: their tile, index and footprint, for landmarks.js.
//   node tools/prison/find_buildings.mjs "Prison|Gaol|Abbey|Thames Tower|Blade|Station Hill|Forbury"
import fs from 'node:fs';
import { decode, inflate } from '../../src/data.js';
const re = new RegExp(process.argv[2] || 'Prison|Gaol|Abbey', 'i');
const W = new URL('../../www/world/', import.meta.url).pathname, man = JSON.parse(fs.readFileSync(W + 'manifest.json'));
for (const key of man.tiles) {
  const raw = fs.readFileSync(W + 'tiles/' + key + '.bin'), ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  let c; try { c = decode(ab); } catch { c = decode(await inflate(ab)); }
  const H = c.header, A = c.arrays, bn = H.bn || [];
  bn.forEach((n, i) => { if (!n || !re.test(n)) return;
    // footprint: bR (ring starts), bP (point counts?), bC (coords, int16 decimetres from the tile corner?), bM (heights)
    console.log(JSON.stringify({ key, i, name: n, ix: H.ix, iz: H.iz }));
  });
}
