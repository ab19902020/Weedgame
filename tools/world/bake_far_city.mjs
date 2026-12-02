// Bakes the drone's 3D far city (www/world/far/city.bin) from the world tiles: every building as an oriented block
// with its real footprint, ground level, wall height, roof shape and colours, and one tree in five as a crown at its
// real height. droneSky.js draws them, GPU-instanced, beyond the streamed tiles when the drone is up high, so from
// the air the whole map stands up in 3D instead of lying flat as a painted texture. ~3 MB.
//   node tools/world/bake_far_city.mjs
//
// Layout (little-endian): u32 magic 'GCFC', u32 version, u32 nb, u32 nt, then struct-of-arrays, each padded to 4 bytes:
//  buildings: i16 x, i16 z (m) | u16 ang (2pi/65536) | u16 L, u16 W (dm) | i16 y0 (dm, foot), u16 wall (dm, foot to
//             eaves) | u8 roofH (dm/2) | u8 roof (0 flat, 1 gable, 2 hip) | u8 cls | u8 pad | u8 wall rgb x3 | u8 roof rgb x3
//  trees:     i16 x, i16 z (m) | i16 y (dm) | u8 height (m) | u8 kind (1 broadleaf, 2 shrub, 3 conifer)
import fs from 'node:fs';
import { decode, inflate } from '../../src/data.js';

const W = new URL('../../www/world/', import.meta.url).pathname;
const man = JSON.parse(fs.readFileSync(W + 'manifest.json', 'utf8'));
const TILE = 256;
const hash = n => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const pick = (r, list) => list[Math.min(list.length - 1, Math.floor(r * list.length))];
// colours as seen from the air (sRGB): roofs dominate
const HOUSE_ROOF = [[118, 72, 58], [134, 84, 64], [96, 88, 84], [78, 76, 80], [148, 98, 74], [104, 64, 52], [88, 84, 90]];
const HOUSE_WALL = [[162, 98, 72], [178, 120, 88], [196, 172, 140], [212, 204, 186], [150, 92, 70], [186, 150, 112]];
const FLAT_ROOF = [[98, 100, 104], [120, 122, 124], [84, 86, 90], [140, 140, 136]];
const SHOP_WALL = [[176, 168, 156], [198, 190, 176], [150, 140, 130], [170, 120, 96]];
const SHED_ROOF = [[156, 164, 170], [136, 148, 156], [176, 178, 176], [120, 136, 148]];
const SHED_WALL = [[150, 160, 168], [176, 178, 174], [120, 134, 146], [190, 186, 176]];
const OFFICE_WALL = [[132, 150, 166], [170, 176, 180], [104, 120, 138]];

const B = [], T = [];
let tileN = 0;
for (const k of man.tiles) {
  const r = fs.readFileSync(W + 'tiles/' + k + '.bin');
  const ab = r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength);
  let c; try { c = decode(ab); } catch { c = decode(await inflate(ab)); }
  const A = c.arrays, hmin = c.header.hmin, ox = c.header.ix * TILE, oz = c.header.iz * TILE;
  const M = A.bM;
  for (let i = 0; i + 15 < M.length; i += 16) {
    const m = M.subarray(i, i + 16);
    const L = m[8], Wd = m[9], cls = m[10];
    if (!(L > 1.5 && Wd > 1.5) || cls === 13 || m[5] < -40 || m[5] > TILE + 40 || m[6] < -40 || m[6] > TILE + 40) continue;
    const x = ox + m[5], z = oz + m[6], seed = (m[13] | 0) * 7919 + Math.round(x) * 31 + Math.round(z);
    const r1 = hash(seed), r2 = hash(seed + 17);
    let roof = m[3] | 0, rh = m[4];
    if (roof && !(rh > 0.3)) roof = 0;
    let wall, top;
    if (cls === 1 || cls === 2 || cls === 4 || cls === 5) { wall = pick(r1, HOUSE_WALL); top = roof ? pick(r2, HOUSE_ROOF) : pick(r2, FLAT_ROOF); }
    else if (cls === 8) { wall = pick(r1, SHED_WALL); top = pick(r2, SHED_ROOF); }
    else if (cls === 6 && L * Wd > 900) { wall = pick(r1, OFFICE_WALL); top = pick(r2, FLAT_ROOF); }
    else if (cls === 9) { wall = [188, 180, 160]; top = [92, 96, 100]; }
    else { wall = pick(r1, SHOP_WALL); top = roof ? pick(r2, HOUSE_ROOF) : pick(r2, FLAT_ROOF); }
    B.push({ x, z, ang: m[7], L, W: Wd, y0: m[1] + hmin - 0.6, top0: m[0] + hmin, wall: m[2], rh: roof ? rh : 0, roof, cls, wc: wall, rc: top });
  }
  // trees: one in five, at the ground height under them
  const tr = A.tr, H = A.h;
  const hAt = (lx, lz) => { const i = Math.min(64, Math.max(0, Math.round(lx / 4))), j = Math.min(64, Math.max(0, Math.round(lz / 4))); return hmin + H[j * 65 + i] / 100; };
  for (let q = 0; q < tr.length; q += 4) {
    const lx = tr[q], lz = tr[q + 1];
    if (hash(Math.round((lx + ox) * 3) * 73856093 ^ Math.round((lz + oz) * 3) * 19349663) > 0.2) continue;
    const code = tr[q + 2] + (tr[q + 3] || 0) * 10, kind = Math.floor(code % 10) || 1, hTag = Math.floor(code / 10);
    const h = hTag > 2 ? hTag : kind === 1 ? 14 : kind === 2 ? 6 : kind === 3 ? 12 : 10;
    T.push([ox + lx, oz + lz, hAt(lx, lz), h, kind]);
  }
  tileN++;
}

const nb = B.length, nt = T.length;
const pad4 = n => (n + 3) & ~3;
const sizes = [nb * 2, nb * 2, nb * 2, nb * 2, nb * 2, nb * 2, nb * 2, nb, nb, nb, nb, nb * 3, nb * 3, nt * 2, nt * 2, nt * 2, nt, nt];
let bytes = 16; for (const s of sizes) bytes += pad4(s);
const buf = new ArrayBuffer(bytes), dv = new DataView(buf);
dv.setUint32(0, 0x43464347, true); dv.setUint32(4, 1, true); dv.setUint32(8, nb, true); dv.setUint32(12, nt, true);
let off = 16;
const take = (Ctor, n, per = 1) => { const a = new Ctor(buf, off, n * per); off += pad4(n * per * Ctor.BYTES_PER_ELEMENT); return a; };
const bx = take(Int16Array, nb), bz = take(Int16Array, nb), ba = take(Uint16Array, nb), bl = take(Uint16Array, nb), bw = take(Uint16Array, nb);
const by = take(Int16Array, nb), bh = take(Uint16Array, nb), brh = take(Uint8Array, nb), brf = take(Uint8Array, nb), bc = take(Uint8Array, nb);
take(Uint8Array, nb);
const bwc = take(Uint8Array, nb, 3), brc = take(Uint8Array, nb, 3);
const tx = take(Int16Array, nt), tz = take(Int16Array, nt), ty = take(Int16Array, nt), th = take(Uint8Array, nt), tk = take(Uint8Array, nt);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
B.forEach((b, i) => {
  bx[i] = Math.round(b.x); bz[i] = Math.round(b.z);
  ba[i] = Math.round((((b.ang % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * 65535);
  bl[i] = clamp(Math.round(b.L * 10), 0, 65535); bw[i] = clamp(Math.round(b.W * 10), 0, 65535);
  by[i] = clamp(Math.round(b.y0 * 10), -32768, 32767);
  bh[i] = clamp(Math.round((b.top0 - b.y0 + b.wall) * 10), 0, 65535);
  brh[i] = clamp(Math.round(b.rh * 5), 0, 255); brf[i] = b.roof; bc[i] = b.cls;
  bwc.set(b.wc, i * 3); brc.set(b.rc, i * 3);
});
T.forEach((t, i) => { tx[i] = Math.round(t[0]); tz[i] = Math.round(t[1]); ty[i] = clamp(Math.round(t[2] * 10), -32768, 32767); th[i] = clamp(Math.round(t[3]), 1, 255); tk[i] = t[4]; });
fs.writeFileSync(W + 'far/city.bin', Buffer.from(buf));
console.log(`far city: ${nb} buildings, ${nt} trees from ${tileN} tiles, ${(bytes / 1e6).toFixed(2)} MB`);
