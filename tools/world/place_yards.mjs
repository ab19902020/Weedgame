// Finds coastal sites for container ports (island.js COASTAL_YARDS, port.js): a 112 x 72 m quay with its seaward
// face on the waterline, the land behind it low (a beach, not a cliff top), out of the mapped county (no buildings to
// flatten), a drivable road close behind its gate, and well away from the resorts, the beaches and the other ports.
// Prints the best site in each of the compass sectors it's asked for: `node tools/world/place_yards.mjs`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_DRIVE, F_BRIDGE, F_TUNNEL } from '../../src/network.js';
import { IslandModel, COASTAL_YARDS, COASTAL_SITES, COASTAL_BEACHES, SEA_Y } from '../../src/island.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world', p), 'utf8'));
const raw = fs.readFileSync(path.join(ROOT, 'www/world/network.bin'));
const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
let nc; try { nc = decode(ab); } catch { nc = decode(await inflate(ab)); }
const net = new Network(nc);
const I = new IslandModel(read('manifest.json'), read('coast_edges.json'));
const W = 112, D = 72;
const none = [];
const y = (x, z) => I.sampleCoast(x, z, none, null).y;
const drive = e => (net.flags[e] & F_DRIVE) && !(net.flags[e] & (F_BRIDGE | F_TUNNEL));
// the island's middle, to sort sites into sectors
const tiles = read('manifest.json').tiles.map(k => k.split('_').map(Number));
const mx = tiles.reduce((s, t) => s + t[0], 0) / tiles.length * 256 + 128, mz = tiles.reduce((s, t) => s + t[1], 0) / tiles.length * 256 + 128;
const others = [...COASTAL_YARDS.map(s => [s.cx, s.cz, 900]), ...COASTAL_SITES.map(s => [s.cx, s.cz, 500]), ...COASTAL_BEACHES.map(b => [b.x, b.z, 450])];
const out = [];
// march out from the middle along each bearing to the waterline, then try the quay there facing the sea
for (let a = 0; a < 360; a += 0.5) {
  const r = a * Math.PI / 180, dx = Math.cos(r), dz = Math.sin(r);
  let shore = null;
  for (let d = 2000; d < 26000; d += 20) {
    const x = mx + dx * d, z = mz + dz * d;
    if (I.isSea(x, z) && y(x, z) < SEA_Y - 0.5) { shore = [x, z]; break; }
  }
  if (!shore) continue;
  // the seaward normal: the way the ground falls, from the heights either side
  const [sx, sz] = shore, e = 12;
  let nx = y(sx - e, sz) - y(sx + e, sz), nz = y(sx, sz - e) - y(sx, sz + e), L = Math.hypot(nx, nz);
  if (L < 1e-3) { nx = dx; nz = dz; L = 1; }
  nx /= L; nz /= L;
  // snap the quay square to the compass if it's near one (the port frame: ay seaward, ax along the quay)
  const ang = Math.atan2(nz, nx), snapped = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
  const ayx = Math.abs(ang - snapped) < 0.3 ? Math.round(Math.cos(snapped) * 1e6) / 1e6 : nx, ayz = Math.abs(ang - snapped) < 0.3 ? Math.round(Math.sin(snapped) * 1e6) / 1e6 : nz;
  const ax = [-ayz, ayx];
  // the quay's centre: its seaward face just past the waterline
  const cx = sx - ayx * (D / 2 - 4), cz = sz - ayz * (D / 2 - 4);
  const P = (u, v) => [cx + ax[0] * u - ayx * v, cz + ax[1] * u - ayz * v];   // v inland, as port.js
  let bad = '', hi = -1e9, lo = 1e9;
  for (let u = -W / 2 - 20; u <= W / 2 + 20 && !bad; u += 8) for (let v = -D / 2 + 10; v <= D / 2 + 30; v += 8) {
    const [x, z] = P(u, v), tx = Math.floor(x / 256), tz = Math.floor(z / 256);
    if (I.hasLand(tx, tz)) { bad = 'county'; break; }
    const h = y(x, z); hi = Math.max(hi, h); lo = Math.min(lo, h);
  }
  if (bad) continue;
  if (hi > SEA_Y + (+process.env.HI || 14)) continue;                    // a cliff behind it
  // the berth: open sea in front
  let sea = true; for (let u = -W / 2; u <= W / 2; u += 14) { const [x, z] = P(u, -D / 2 - 30); if (!I.isSea(x, z)) sea = false; }
  if (!sea) continue;
  if (others.some(([ox, oz, R]) => Math.hypot(ox - cx, oz - cz) < R)) continue;
  // a road behind the gate
  const [gx, gz] = P(0, D / 2 + 6), n = net.nearest(gx, gz, +process.env.RD || 260, drive);
  if (!n) continue;
  out.push({ a, cx: Math.round(cx), cz: Math.round(cz), ax: [Math.round(ax[0] * 1e4) / 1e4, Math.round(ax[1] * 1e4) / 1e4], ay: [Math.round(ayx * 1e4) / 1e4, Math.round(ayz * 1e4) / 1e4], road: Math.round(n.d), hi: +(hi - SEA_Y).toFixed(1), name: net.roadName(n.e) });
}
console.log('middle', Math.round(mx), Math.round(mz), 'candidates', out.length);
for (const c of out) console.log(JSON.stringify(c));
