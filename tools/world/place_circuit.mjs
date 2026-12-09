// (v1.7.16) Finds the circuit's site (circuit.js): the whole Silverstone-style lap (circuitLayout.js) and a margin
// round it on the island's own open land outside the mapped county (no houses, no streets to cross), off the sea,
// out of the woods, the ground gentle under it, well away from the resorts, the ports and the beaches, and as near as
// can be to a drivable road for its access road. Prints the best few: `node tools/world/place_circuit.mjs`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_DRIVE, F_BRIDGE, F_TUNNEL } from '../../src/network.js';
import { IslandModel, COASTAL_YARDS, COASTAL_SITES, COASTAL_BEACHES, SEA_Y } from '../../src/island.js';
import { closed } from '../../src/circuitLayout.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world', p), 'utf8'));
const raw = fs.readFileSync(path.join(ROOT, 'www/world/network.bin'));
const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
let nc; try { nc = decode(ab); } catch { nc = decode(await inflate(ab)); }
const net = new Network(nc);
const I = new IslandModel(read('manifest.json'), read('coast_edges.json'));
const drive = e => (net.flags[e] & F_DRIVE) && !(net.flags[e] & (F_BRIDGE | F_TUNNEL));
const L = closed(), P = L.pts.filter((_, i) => i % 3 === 0);
let mx = 0, mz = 0; for (const [x, z] of L.pts) { mx += x; mz += z; } mx /= L.pts.length; mz /= L.pts.length;
const others = [...COASTAL_YARDS.map(s => [s.cx, s.cz, 900]), ...COASTAL_SITES.map(s => [s.cx, s.cz, 900]), ...COASTAL_BEACHES.map(b => [b.x, b.z, 600])];
const tiles = read('manifest.json').tiles.map(k => k.split('_').map(Number));
let tx0 = 1e9, tz0 = 1e9, tx1 = -1e9, tz1 = -1e9; for (const [a, b] of tiles) { tx0 = Math.min(tx0, a); tx1 = Math.max(tx1, a); tz0 = Math.min(tz0, b); tz1 = Math.max(tz1, b); }
const out = [], STEP = +process.env.STEP || 250;
const ok = (x, z) => { const tx = Math.floor(x / 256), tz = Math.floor(z / 256); if (I.hasLand(tx, tz)) return null; const s = I.sampleCoast(x, z); if (s.y < SEA_Y + 2 || s.lc === 5 || (s.riverCh ?? 0) > 0.05) return null; return s.y; };
for (let cx = (tx0 - 12) * 256; cx <= (tx1 + 12) * 256; cx += STEP) for (let cz = (tz0 - 12) * 256; cz <= (tz1 + 12) * 256; cz += STEP) {
  if (others.some(([ox, oz, R]) => Math.hypot(ox - cx, oz - cz) < R + 600)) continue;
  if (ok(cx, cz) == null) continue;
  for (let a = 0; a < 360; a += 30) {
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
    const W = ([x, z]) => [cx + (x - mx) * c - (z - mz) * s, cz + (x - mx) * s + (z - mz) * c];
    let lo = 1e9, hi = -1e9, bad = false;
    for (const p of P) {
      const [x, z] = W(p);
      for (const [dx, dz] of [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]]) { const y = ok(x + dx, z + dz); if (y == null) { bad = true; break; } lo = Math.min(lo, y); hi = Math.max(hi, y); }
      if (bad) break;
    }
    if (bad || hi - lo > (+process.env.RANGE || 25)) continue;
    // the nearest drivable road to any point of the lap (every 12th)
    let best = null;
    for (let i = 0; i < L.pts.length; i += 12) { const [x, z] = W(L.pts[i]); const n = net.nearest(x, z, 3000, drive); if (n && (!best || n.d < best.d)) best = { d: n.d, i, e: n.e, x: n.x, z: n.z }; }
    if (!best || best.d < 45) continue;   // (a road through the lap, or on its edge)
    // and no road inside the lap: any road's point in the loop
    const poly = L.pts.filter((_, i) => i % 6 === 0).map(W);
    const inside = (x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    let through = false;
    for (let gx = cx - 700; gx <= cx + 700 && !through; gx += 40) for (let gz = cz - 700; gz <= cz + 700; gz += 40) { if (!inside(gx, gz)) continue; const n = net.nearest(gx, gz, 30, drive); if (n) { through = true; break; } }
    if (through) continue;
    out.push({ cx, cz, a, range: +(hi - lo).toFixed(1), road: Math.round(best.d), at: best.i, name: net.roadName(best.e), rx: Math.round(best.x), rz: Math.round(best.z) });
  }
}
out.sort((p, q) => p.road + p.range * 20 - (q.road + q.range * 20));
console.log('candidates', out.length);
for (const c of out.slice(0, 25)) console.log(JSON.stringify(c));
