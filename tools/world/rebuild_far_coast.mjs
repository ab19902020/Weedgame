// Widens the drone's far terrain (www/world/far: 64 m height grid + 8 m/px colour) to the whole island (v0.87).
// The island's headlands now run up to ~3.5 km past the mapped land, beyond the far grid's old edge, so from the
// air they'd have been missing. The grid is grown to the overview's bounds (manifest.overview); heights off the
// mapped land are left at 0 because droneSky.js takes them from IslandModel.sampleCoast at load. The colour off
// the mapped land is repainted from the coast model (beaches, cliffs, headland fields and woods, sea) so the
// coast seen from the air matches the coast you walk on. Run after rebuild_overview.mjs:
//   node tools/world/rebuild_far_coast.mjs
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { IslandModel, fieldParcel } from '../../src/island.js';

const W = new URL('../../www/world/', import.meta.url).pathname;
const S = W + 'far/';
const man = JSON.parse(fs.readFileSync(W + 'manifest.json', 'utf8'));
const island = new IslandModel(man, JSON.parse(fs.readFileSync(W + 'coast_edges.json', 'utf8')));
const meta = JSON.parse(fs.readFileSync(S + 'far.json', 'utf8'));
const OV = man.overview;
const PX = meta.w / 3584 || 8;   // colour metres a pixel (the original texture: 3584 px over 28672 m)

const nx0 = OV.x0, nz0 = OV.z0, nw = OV.w * OV.mpx, nh = OV.h * OV.mpx;
if (meta.x0 === nx0 && meta.z0 === nz0 && meta.w === nw && meta.h === nh) { console.log('far grid already covers the island'); }
const gx = nw / meta.step + 1, gz = nh / meta.step + 1;
const ox = Math.round((meta.x0 - nx0) / meta.step), oz = Math.round((meta.z0 - nz0) / meta.step);

// heights: the old grid copied in at its offset (only if it is still the old, smaller grid)
const old = new Int16Array(fs.readFileSync(S + meta.height).buffer.slice(0));
const H = new Int16Array(gx * gz);
if (meta.gx !== gx || meta.gz !== gz) {
  for (let j = 0; j < meta.gz; j++) for (let i = 0; i < meta.gx; i++) H[(j + oz) * gx + (i + ox)] = old[j * meta.gx + i];
} else H.set(old);

// colour: decode the old texture, paste it in, repaint everything off the mapped land from the coast model
const CW = Math.round(nw / PX), CH = Math.round(nh / PX);
const tmp = '/tmp/gc_far_old.rgb';
execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open('${S + meta.colour}').convert('RGB')
open('${tmp}', 'wb').write(im.tobytes())
print(im.size[0], im.size[1])
`]);
const oldW = Math.round(meta.w / PX), oldH = Math.round(meta.h / PX);
const oldRGB = fs.readFileSync(tmp);
const rgb = new Uint8Array(CW * CH * 3);
const SEA = [38, 86, 108];
const COL = {
  0: [104, 132, 74], 5: [56, 84, 46], 6: [164, 158, 106], 15: [112, 120, 74], 12: [188, 184, 176],
  18: [128, 122, 110], 19: [206, 190, 148], 4: SEA,
};
const opx = Math.round((meta.x0 - nx0) / PX), opz = Math.round((meta.z0 - nz0) / PX);
let sampled = 0;
for (let py = 0; py < CH; py++) {
  const wz = nz0 + (py + 0.5) * PX, tz = Math.floor(wz / 256);
  for (let px = 0; px < CW; px++) {
    const wx = nx0 + (px + 0.5) * PX, tx = Math.floor(wx / 256), o = (py * CW + px) * 3;
    let c;
    if (island.hasLand(tx, tz)) {
      const qx = px - opx, qy = py - opz;
      if (qx >= 0 && qy >= 0 && qx < oldW && qy < oldH) { const q = (qy * oldW + qx) * 3; c = [oldRGB[q], oldRGB[q + 1], oldRGB[q + 2]]; }
      else c = COL[0];
    } else {
      // (sampled everywhere off the land, not just on coast tiles, so the shelf's shading has no tile squares)
      const s = island.sampleCoast(wx, wz); sampled++;
      if (s.y < island.seaY - 0.15) {
        // shallows lighter over sand, the deep shelf darker
        const t = Math.max(0, Math.min(1, (s.y - (island.seaY - 6)) / 6));
        c = [SEA[0] + (78 - SEA[0]) * t, SEA[1] + (150 - SEA[1]) * t, SEA[2] + (158 - SEA[2]) * t];
      } else {
        c = COL[s.lc] || COL[0];
        // each field its own crop (ripe wheat, ploughed earth, green barley/rape), each pasture its own green
        if (s.lc === 6) { const r = fieldParcel(wx, wz) / 0.45; c = r < 0.4 ? [178, 166, 108] : r < 0.65 ? [138, 116, 88] : r < 0.85 ? [124, 144, 78] : [188, 178, 84]; }
        else if (s.lc === 0) { const r = fieldParcel(wx, wz); c = [c[0] * (0.9 + r * 0.2), c[1] * (0.9 + r * 0.2), c[2] * (0.92 + r * 0.16)]; }
        if (s.lc === 19 && s.rocky > 0.52) c = [170, 164, 148];   // shingle
      }
    }
    rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2];
  }
}
fs.writeFileSync(tmp, rgb);
execFileSync('python3', ['-c', `
from PIL import Image
raw = open('${tmp}', 'rb').read()
Image.frombytes('RGB', (${CW}, ${CH}), raw).save('${S + meta.colour}', quality=88, optimize=True)
`]);
fs.unlinkSync(tmp);
fs.writeFileSync(S + meta.height, Buffer.from(H.buffer));
Object.assign(meta, { x0: nx0, z0: nz0, gx, gz, w: nw, h: nh });
fs.writeFileSync(S + 'far.json', JSON.stringify(meta, null, 1) + '\n');
console.log(`far grid ${gx} x ${gz} (${nw} x ${nh} m), colour ${CW} x ${CH} px, ${sampled} coast samples`);
