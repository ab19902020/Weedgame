// (v1.3.1) The motorbike venues over the real ground (motoTracks.js): for each one, its plot (checked: every metre of the
// track and its run-off on wood or open ground, no road, building, rail or water), which way it faces (the start towards
// the road it's reached from), the track's surface sampled every metre (the ground smoothed along it, with its jumps,
// berms and banking), and what's built round it. Writes:
//   src/motoSites.js                  the plots (the tile worker keeps trees and fences off them)
//   www/world/moto/<id>.json          the rows the bikes ride on (motocross.js) and the race line
//   <scratch>/moto_<id>_blender.json  everything Blender needs to build the venue (tools/racing/moto_blender.py)
// node tools/racing/build_moto_tracks.mjs [blender-json-dir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_DRIVE } from '../../src/network.js';
import { MOTO_TRACKS, centreline, curvature, featuresAt, featureH, offsets } from '../../src/motoTracks.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUTB = process.argv[2] || path.join(ROOT, 'tools/racing/out');
fs.mkdirSync(OUTB, { recursive: true }); fs.mkdirSync(path.join(ROOT, 'www/world/moto'), { recursive: true });
const TILE = 256, NT = 65;
const raw = fs.readFileSync(path.join(ROOT, 'www/world/network.bin'));
let nc; { const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength); try { nc = decode(ab); } catch { nc = decode(await inflate(ab)); } }
const net = new Network(nc);
const cache = new Map();
async function tile(tx, tz) {
  const k = `${tx}_${tz}`; if (cache.has(k)) return cache.get(k);
  let t = null; const f = path.join(ROOT, 'www/world/tiles', k + '.bin');
  if (fs.existsSync(f)) {
    const r = fs.readFileSync(f), b = r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength);
    let c; try { c = decode(b); } catch { c = decode(await inflate(b)); }
    t = { lc: c.arrays.lc, h: c.arrays.h, hmin: c.header.hmin };
  }
  cache.set(k, t); return t;
}
// the ground as the game has it (tiles.js terrain: the LOD0 triangles)
async function T(x, z) {
  const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE), t = await tile(tx, tz); if (!t) return null;
  const H = (i, j) => t.hmin + t.h[j * NT + i] / 100;
  const gx = Math.max(0, Math.min(NT - 1.0001, (x - tx * TILE) / 4)), gz = Math.max(0, Math.min(NT - 1.0001, (z - tz * TILE) / 4));
  const i = Math.floor(gx), j = Math.floor(gz), fu = gx - i, fv = gz - j;
  const h00 = H(i, j), h10 = H(i + 1, j), h01 = H(i, j + 1), h11 = H(i + 1, j + 1);
  return fu >= fv ? h00 + fu * (h10 - h00) + fv * (h11 - h10) : h00 + fv * (h01 - h00) + fu * (h11 - h01);
}
async function LC(x, z) { const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE), t = await tile(tx, tz); if (!t) return 4; return t.lc[Math.min(127, Math.floor((z - tz * TILE) / 2)) * 128 + Math.min(127, Math.floor((x - tx * TILE) / 2))]; }
const anyRoad = e => !net.dead[e] && (net.flags[e] & F_DRIVE);
const OK_LC = new Set([0, 5, 6, 7, 10, 13, 15, 17, 18]);

// the plots tools/world/find_mx_sites.mjs found (the best of each), the first that passes the checks below wins
const CANDIDATES = {
  docklands: [[2800, -10096, 0], [1744, -10096, 0], [-6736, -9600, 1.0472]],
  cottonmill: [[-816, -16896, 1.0472], [-1888, -13536, 0], [-5776, -15040, -1.5708]],
  merseysands: [[-12288, -13744, -1.0472]],
  thedowns: [[-14480, -6608, -1.0472], [-14256, -6624, -1.0472], [-15136, -2448, 0]],
  hollowwood: [[4664, 2847], [3064, -753], [3064, -2881], [9784, 4015], [1960, -4001]],
  winnersh: [[-2058, 402], [-714, -3582], [358, -3534], [-2410, 898]],
  smallmead: [[-7930, -478], [-8458, -3678], [-709, -3584]],
};
const r2 = v => Math.round(v * 100) / 100;

async function place(Tr, cx, cz, ang) {
  const dx = Math.cos(ang), dz = Math.sin(ang), nx = -dz, nz = dx;
  const W = (lx, lz) => [cx + dx * lx + nx * lz, cz + dz * lx + nz * lz];
  const { rows, L } = centreline(Tr, 1), OFF = offsets(Tr), hw = Tr.hw;
  for (let i = 0; i < rows.length; i += 2) {
    const r = rows[i], ux = -Math.sin(r.h), uz = Math.cos(r.h);
    for (const o of [-hw - 3, -hw, 0, hw, hw + 3]) { const [x, z] = W(r.x + ux * o, r.z + uz * o); if (!OK_LC.has(await LC(x, z))) return null; }
    const [x, z] = W(r.x, r.z); if (net.nearest(x, z, hw + 6, anyRoad)) return null;
  }
  return { W, rows, L, OFF, dx, dz, nx, nz };
}

const sites = {};
const ONLY = process.argv[3]?.split(',');
for (const Tr of Object.values(MOTO_TRACKS)) {
  if (ONLY && !ONLY.includes(Tr.id)) continue;
  let P = null, site = null;
  for (const [cx, cz, an] of CANDIDATES[Tr.id]) {
    // facing the road: the venue's -z towards the nearest drivable road (x kept along the world's x or against it,
    // the plot the finder checked being an axis-aligned box)
    const road = net.nearest(cx, cz, 400, anyRoad); if (!road) continue;
    let ang = (road.z - cz) < 0 ? 0 : Math.PI;
    // (a city's plot is turned with its streets: the way round that has its -z towards the road)
    if (an != null) { const f = (road.x - cx) * -Math.sin(an) + (road.z - cz) * Math.cos(an); ang = f < 0 ? an : Math.atan2(Math.sin(an + Math.PI), Math.cos(an + Math.PI)); }
    P = await place(Tr, cx, cz, ang);
    if (P) { site = { x: cx, z: cz, ang, road: [Math.round(road.x), Math.round(road.z)] }; break; }
    console.log(Tr.id, 'plot', cx, cz, 'rejected');
  }
  if (!P) { console.log(Tr.id, 'NO PLOT'); continue; }
  const { W, rows, L, OFF, nx: vnx, nz: vnz } = P, hw = Tr.hw, n = rows.length;
  // ---- the ground under the centreline, smoothed along it
  const g = [];
  for (const r of rows) g.push(await T(...W(r.x, r.z)));
  const span = Tr.kind === 'enduro' ? 7 : 22;
  const C = g.map((_, i) => { let s = 0; for (let k = -span; k <= span; k++) s += g[(i + k + n) % n]; return s / (2 * span + 1); });
  // ---- the surface across each row
  const out = [], skirt = [], hmin = { v: 1e9 }, ys = [];
  for (let i = 0; i < n; i++) {
    const r = rows[i], ux = -Math.sin(r.h), uz = Math.cos(r.h);
    const [wx, wz] = W(r.x, r.z);
    const kv = curvature(rows, i, 6), feat = featuresAt(Tr, r.s);
    // the ground's own fall across the track (a woodland track keeps some of it)
    const tl = await T(...W(r.x + ux * hw, r.z + uz * hw)), tr = await T(...W(r.x - ux * hw, r.z - uz * hw));
    const cross = Tr.kind === 'enduro' ? Math.max(-0.08, Math.min(0.08, (tl - tr) / (2 * hw))) * 0.6 : 0;
    const row = [];
    for (const o of OFF) {
      const t = await T(...W(r.x + ux * o, r.z + uz * o));
      const on = Math.abs(o) <= hw + 1e-6;
      // the berm: the outside of a bend built up (a right-hander, kv > 0: the outside is the left, o < 0)
      const out = Math.max(0, -Math.sign(kv) * o / hw);
      let berm = 0;
      if (Tr.berm) berm = Tr.berm * Math.min(1, Math.abs(kv) * 14) * Math.min(1.25, out) ** 2;
      if (Tr.bank) berm = Tr.bank * Math.min(1, Math.abs(kv) * 30) * Math.max(0, -Math.sign(kv) * o + hw);
      let y = C[i] + cross * o + berm + feat * (on ? 1 : Math.max(0, 1 - (Math.abs(o) - hw) / 0.8));
      if (on) y = Math.max(y, t + (ONLY ? 0.13 : 0.05));
      else if (Math.abs(o) > hw + 1) y = Math.min(y, t - 0.06);       // (the skirt's foot tucked under the ground)
      else y = Math.max(t + 0.02, y);
      row.push(y);
    }
    // how far out the skirt runs (a tall jump's sides need more room to come down)
    skirt.push(r2(hw + 1.8 + Math.max(0, feat + Math.max(row[2], row[row.length - 3]) - C[i]) * 1.1));
    ys.push(row);
    { const [ax, az] = W(r.x + Math.cos(r.h), r.z + Math.sin(r.h)); out.push([r2(wx), r2(wz), Math.round(Math.atan2(az - wz, ax - wx) * 1e4) / 1e4, Math.round(r.s * 10) / 10]); }
    for (const y of row) hmin.v = Math.min(hmin.v, y);
  }
  // (the skirt's width smoothed along the track: the widest within 5 m, then eased, so a jump's sides flare out and back
  // without saw-teeth)
  { const w = skirt.map((_, i) => { let m = 0; for (let k = -5; k <= 5; k++) m = Math.max(m, skirt[(i + k + n) % n]); return m; });
    for (let i = 0; i < n; i++) { let a = 0; for (let k = -3; k <= 3; k++) a += w[(i + k + n) % n]; skirt[i] = r2(a / 7); } }
  const y0 = Math.floor(hmin.v);
  // the race line (every 2 m), the grid, the checkpoints
  site.y0 = y0; site.L = r2(L); sites[Tr.id] = site;
  const ci = Math.floor(OFF.length / 2);
  const J = {
    id: Tr.id, x: site.x, z: site.z, ang: site.ang, y0, L: r2(L), hw, off: OFF.map(r2), skirt,
    rows: out, y: ys.map(r => r.map(v => Math.round((v - y0) * 100))),
  };
  fs.writeFileSync(path.join(ROOT, 'www/world/moto', Tr.id + '.json'), JSON.stringify(J));
  // ---- for Blender: the same rows in the venue's own frame (local x, z; heights above y0), the ground round about,
  // and the props
  const props = [];
  const at = (s, o) => { const i = ((Math.round(s) % n) + n) % n, r = rows[i]; return [r.x - Math.sin(r.h) * o, r.z + Math.cos(r.h) * o, r.h]; };
  const yAt = (s, o) => { const i = ((Math.round(s) % n) + n) % n; let k = 0; while (k < OFF.length - 2 && o > OFF[k + 1]) k++; const f = (o - OFF[k]) / (OFF[k + 1] - OFF[k]); return ys[i][k] * (1 - f) + ys[i][k + 1] * f - y0; };
  const gy = async (lx, lz) => (await T(...W(lx, lz))) - y0;
  // start: an arch or a gate across the track at its start line
  const [sx, sz, sh] = at(Tr.start, 0);
  props.push({ t: Tr.kind === 'supercross' ? 'gate' : Tr.kind === 'speedway' ? 'tapes' : 'arch', x: sx, z: sz, y: yAt(Tr.start, 0), h: sh, w: hw * 2 + 0.6 });
  // logs where the features ask for them
  for (const f of Tr.features) if (f.prop === 'log') { const [x, z, h] = at(f.s + f.len / 2, 0); props.push({ t: 'log', x, z, y: yAt(f.s, 0), h, w: hw * 2 + 1.5 }); }
  if (Tr.kind === 'enduro') {
    // orange stakes both sides every 7 m with the tape between, hay bales on the outside of the tight bends
    for (let s = 0; s < L; s += 7) for (const sd of [-1, 1]) { const o = sd * (hw + 0.55), [x, z] = at(s, o); props.push({ t: 'stake', x, z, y: await gy(x, z) }); }
    for (let i = 0; i < n; i += 4) { const kv = curvature(rows, i, 6); if (Math.abs(kv) > 1 / 16) { const o = -Math.sign(kv) * (hw + 1.6), [x, z, h] = at(rows[i].s, o); props.push({ t: 'bale', x, z, y: await gy(x, z), h }); } }
  }
  if (Tr.kind === 'supercross') {
    // tuff blocks both sides of every lane, but not where the stands' side of the start straight is open
    for (let s = 0; s < L; s += 1.3) for (const sd of [-1, 1]) { const o = sd * (hw + 0.45), [x, z, h] = at(s, o); props.push({ t: 'tuff', x, z, y: await gy(x, z), h, k: Math.round(s / 1.3) % 9 === 0 ? 1 : 0 }); }
  }
  if (Tr.kind === 'speedway') {
    // the white line round the inside, the board fence round the outside (air fence on the bends)
    for (let i = 0; i < n; i++) {
      const kv = curvature(rows, i, 6), [x, z, h] = at(rows[i].s, -hw - 0.15), [x2, z2] = at(rows[i].s, hw + 0.5);   // (anticlockwise: the inside's the left, -)
      props.push({ t: 'kerb', x, z, y: yAt(rows[i].s, -hw), h });
      props.push({ t: Math.abs(kv) > 0.01 ? 'airfence' : 'fence', x: x2, z: z2, y: await gy(x2, z2), h });
    }
  }
  // the ground round about (2 m grid over the plot plus a margin), for the arena floor, the infield, the paddock
  const A = Tr.area, M = 24, G = 2, gnx = Math.ceil((A.W + 2 * M) / G) + 1, gnz = Math.ceil((A.D + 2 * M) / G) + 1, ground = [];
  for (let j = 0; j < gnz; j++) for (let i = 0; i < gnx; i++) ground.push(Math.round((await gy(-A.W / 2 - M + i * G, -A.D / 2 - M + j * G)) * 100) / 100);
  const B = { id: Tr.id, kind: Tr.kind, surface: Tr.surface, name: Tr.name, hw, L: r2(L), off: OFF, skirt, start: Tr.start,
    rows: rows.map(r => [r2(r.x), r2(r.z), r2(r.h), r.s]), y: ys.map(r => r.map(v => r2(v - y0))),
    ground: { x0: -A.W / 2 - M, z0: -A.D / 2 - M, step: G, nx: gnx, nz: gnz, h: ground }, area: A, props,
    road: [ (site.road[0] - site.x) * P.dx + (site.road[1] - site.z) * P.dz, (site.road[0] - site.x) * vnx + (site.road[1] - site.z) * vnz ] };
  fs.writeFileSync(path.join(OUTB, `moto_${Tr.id}_blender.json`), JSON.stringify(B));
  console.log(Tr.id, 'at', site.x, site.z, 'ang', site.ang.toFixed(2), 'y0', y0, 'L', L.toFixed(0), 'rows', n, 'props', props.length, 'ground range', Math.min(...ground).toFixed(1), Math.max(...ground).toFixed(1));
}
// the plots, for the tile worker and the game
let src = `// GENERATED by tools/racing/build_moto_tracks.mjs: do not edit by hand; re-run the tool after a world rebuild.\n`;
src += `// Where the motorbike venues (motoTracks.js) stand: x/z the venue's centre, ang the direction of its +x (its -z faces the\n// road at 'road'), y0 the base its heights are measured from, L the lap (m).\n`;
src += `export const MOTO_SITES = ${JSON.stringify(sites, null, 1).replace(/"(\w+)":/g, '$1:')};\n`;
fs.writeFileSync(path.join(OUTB, ONLY ? 'motoSites67.js' : '../src/motoSites.js'), src);
