// Rebuilds www/world/overview/<i>_<j>.png (4 m/px, 7168 x 3840) across the entire Green County Island
// with ZERO darkened/blanked-out coverage shroud:
//  - All 3,730 mapped tiles rendered at full Road Atlas brightness from their 2 m landcover + buildings
//  - Full 360° IslandModel coastline rendered outside mapped tiles: crystal sea, turquoise surf,
//    bright golden sandy beaches, rugged stony cliffs, and coastal resort promenades.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decode, inflate } from '../../src/data.js';
import { IslandModel, COASTAL_SITES } from '../../src/island.js';

const W = new URL('../../www/world/', import.meta.url).pathname;
const man = JSON.parse(fs.readFileSync(W + 'manifest.json', 'utf8'));
const ce = JSON.parse(fs.readFileSync(W + 'coast_edges.json', 'utf8'));
const island = new IslandModel(man, ce);

// (v0.87) the island's headlands run up to ~3.5 km beyond the mapped land: the overview covers the whole coast
// and its shallows (33 x 20 tiles of 1024 m), and the manifest is updated to match
man.overview = { x0: -18432, z0: -11264, mpx: 4, w: 8448, h: 5120, tile: 256 };
{ const txt = fs.readFileSync(W + 'manifest.json', 'utf8');   // (only the overview entry changes)
  fs.writeFileSync(W + 'manifest.json', txt.replace(/"overview":\{[^}]*\}/, '"overview":' + JSON.stringify(man.overview))); }
const OV = man.overview;
const OW = OV.w, OH = OV.h, MPX = OV.mpx;
const rgb = new Uint8Array(OW * OH * 3);

// Road Atlas light palette matching src/mapView.js LAND & AT
const PAL = [
  [214, 232, 196], // 0 grass
  [242, 242, 238], // 1 road
  [241, 239, 233], // 2 pavement
  [196, 184, 172], // 3 building
  [141, 207, 226], // 4 water (#8dcfe2)
  [164, 206, 144], // 5 wood
  [236, 234, 204], // 6 farm
  [190, 226, 168], // 7 park
  [230, 227, 222], // 8 parking
  [212, 206, 212], // 9 rail
  [233, 229, 218], // 10 path
  [226, 236, 214], // 11 garden
  [245, 240, 231], // 12 plaza
  [178, 222, 160], // 13 pitch
  [210, 226, 184], // 14 allotment
  [192, 216, 168], // 15 scrub
  [198, 222, 188], // 16 cemetery
  [232, 226, 230], // 17 hard
  [190, 181, 166], // 18 brownfield / rocky cliff
  [250, 220, 146], // 19 golden sand
];

const SEA_DEEP = [141, 207, 226];   // #8dcfe2 (matches AT.bg)
const SEA_SURF = [180, 232, 242];   // shallow turquoise surf
const SEA_EDGE = [79, 159, 181];    // #4f9fb5 shoreline contour

console.log('1/3 Painting 360° island ocean, surf, sandy beaches & cliffs...');
const seaY = island.seaY;
for (let py = 0; py < OH; py++) {
  const wz = OV.z0 + (py + 0.5) * MPX;
  const tz = Math.floor(wz / 256);
  for (let px = 0; px < OW; px++) {
    const wx = OV.x0 + (px + 0.5) * MPX;
    const tx = Math.floor(wx / 256);
    const o = (py * OW + px) * 3;
    if (island.hasLand(tx, tz)) {
      rgb[o] = 214; rgb[o + 1] = 232; rgb[o + 2] = 196;
      continue;
    }
    const tk = `${tx}_${tz}`;
    if (!island.isCoastTile(tk)) {
      rgb[o] = SEA_DEEP[0]; rgb[o + 1] = SEA_DEEP[1]; rgb[o + 2] = SEA_DEEP[2];
      continue;
    }
    const nearSites = island.sitesByTile.get(tk);
    const s = island.sampleCoast(wx, wz, nearSites);
    let c;
    if (s.y < seaY - 1.8) {
      c = SEA_DEEP;
    } else if (s.y < seaY - 0.35) {
      const t = Math.max(0, Math.min(1, (s.y - (seaY - 1.8)) / 1.45));
      c = [
        Math.round(SEA_DEEP[0] + (SEA_SURF[0] - SEA_DEEP[0]) * t),
        Math.round(SEA_DEEP[1] + (SEA_SURF[1] - SEA_DEEP[1]) * t),
        Math.round(SEA_DEEP[2] + (SEA_SURF[2] - SEA_DEEP[2]) * t),
      ];
    } else if (s.y < seaY + 0.25) {
      c = SEA_EDGE;
    } else if (s.lc === 12) {
      c = PAL[12];
    } else if (s.lc === 5 || s.lc === 6 || s.lc === 15) {
      c = PAL[s.lc];   // headland woods, fields and gorse scrub
    } else if (s.lc === 19 && s.sandy >= 0.45) {
      // Bright warm golden sandy beach with subtle contour band near the upper dune edge
      c = s.y > seaY + 6.5 ? [238, 206, 132] : [252, 223, 148];
    } else if (s.lc === 19) {
      c = [214, 205, 178];   // shingle cove
    } else if (s.lc === 18) {
      // Rugged stony coastal cliffs with contour bands
      const band = Math.floor(s.y / 5) % 2 === 0;
      c = band ? [184, 175, 160] : [162, 153, 139];
    } else {
      c = [208, 230, 188];
    }
    rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2];
  }
}

console.log('2/3 Painting all', man.tiles.length, 'mapped tiles at full un-blanked brightness...');
let count = 0;
for (const key of man.tiles) {
  const raw = fs.readFileSync(W + 'tiles/' + key + '.bin');
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  let c; try { c = decode(ab); } catch { c = decode(await inflate(ab)); }
  const A = c.arrays, ix = c.header.ix, iz = c.header.iz;
  const ox = ix * 256, oz = iz * 256;
  const lc = A.lc;
  if (!lc) continue;
  // Each 256 m tile is 64 x 64 overview pixels (4 m/px), averaging 2 x 2 of 2 m landcover cells
  const gx0 = Math.round((ox - OV.x0) / MPX), gz0 = Math.round((oz - OV.z0) / MPX);
  for (let pz = 0; pz < 64; pz++) {
    const py = gz0 + pz;
    if (py < 0 || py >= OH) continue;
    for (let px = 0; px < 64; px++) {
      const gx = gx0 + px;
      if (gx < 0 || gx >= OW) continue;
      const c00 = lc[(pz * 2) * 128 + (px * 2)];
      const c10 = lc[(pz * 2) * 128 + (px * 2 + 1)];
      const c01 = lc[(pz * 2 + 1) * 128 + (px * 2)];
      const c11 = lc[(pz * 2 + 1) * 128 + (px * 2 + 1)];
      // Prioritize water (4) or building (3) if majority, else blend smoothly
      const p0 = PAL[c00] || PAL[0], p1 = PAL[c10] || PAL[0], p2 = PAL[c01] || PAL[0], p3 = PAL[c11] || PAL[0];
      const o = (py * OW + gx) * 3;
      rgb[o] = (p0[0] + p1[0] + p2[0] + p3[0]) >> 2;
      rgb[o + 1] = (p0[1] + p1[1] + p2[1] + p3[1]) >> 2;
      rgb[o + 2] = (p0[2] + p1[2] + p2[2] + p3[2]) >> 2;
    }
  }
  count++;
}

// Stamp coastal resort building footprints onto the overview too
for (const s of COASTAL_SITES) {
  const ox = s.cx - s.ax[0] * (s.W / 2) - s.ay[0] * (s.D / 2);
  const oz = s.cz - s.ax[1] * (s.W / 2) - s.ay[1] * (s.D / 2);
  for (let ly = 0; ly <= s.D; ly += 2) for (let lx = 0; lx <= s.W; lx += 2) {
    const wx = ox + s.ax[0] * lx + s.ay[0] * ly;
    const wz = oz + s.ax[1] * lx + s.ay[1] * ly;
    const gx = Math.floor((wx - OV.x0) / MPX), gz = Math.floor((wz - OV.z0) / MPX);
    if (gx >= 0 && gx < OW && gz >= 0 && gz < OH) {
      const o = (gz * OW + gx) * 3;
      rgb[o] = 196; rgb[o + 1] = 178; rgb[o + 2] = 162;
    }
  }
}

const tmpRaw = '/tmp/gc_overview.rgb';
fs.writeFileSync(tmpRaw, rgb);
console.log('3/3 Slicing', OW / OV.tile, 'x', OH / OV.tile, 'PNG tiles into www/world/overview/...');
execFileSync('python3', ['-c', `
from PIL import Image
import os
OW, OH, OT = ${OW}, ${OH}, ${OV.tile}
raw = open('${tmpRaw}', 'rb').read()
im = Image.frombytes('RGB', (OW, OH), raw)
out_dir = '${W}overview'
os.makedirs(out_dir, exist_ok=True)
for f in os.listdir(out_dir):
    if f.endswith('.png'): os.remove(os.path.join(out_dir, f))
for i in range(0, OW, OT):
    for j in range(0, OH, OT):
        im.crop((i, j, i + OT, j + OT)).save(os.path.join(out_dir, f'{i // OT}_{j // OT}.png'), optimize=True)
`], { stdio: 'inherit' });
fs.unlinkSync(tmpRaw);
console.log('Done! Rebuilt overview tiles from', count, 'tiles + full 360° island beaches & cliffs.');
