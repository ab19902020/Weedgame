// Story sites (v0.60): the enterable buildings the Chapter 1 opening needs that tools/interiors/pick.mjs doesn't pick:
// the pub by Shepherd's Hill (Dez's work). Same frame and door logic as pick.mjs (copied), written to
// www/data/story/sites.json, which interiors.js loads after interiors.json.
// node tools/interiors/scan.mjs > /tmp/b.json && node tools/story/sites.mjs /tmp/b.json
import fs from 'node:fs';
import { parodySite } from '../../src/brandParody.js';
import { inflate, decode } from '../../src/data.js';
import { Network } from '../../src/network.js';
const W = new URL('../../www/world/', import.meta.url).pathname;
const B = JSON.parse(fs.readFileSync(process.argv[2]));
const man = JSON.parse(fs.readFileSync(W + 'manifest.json'));
const net = new Network(decode(await inflate(fs.readFileSync(W + 'network.bin'))));

// ------------------------------------------------------------------ roads near a point (drive roads, 64 m grid)
const grid = new Map(), G = 64;
for (let e = 0; e < net.nEdges; e++) {
  if (net.walkCls.has(net.cls[e]) || /service|track|busway/.test(net.classes[net.cls[e]])) continue;
  const s = net.pstart[e], n = net.pcount[e];
  for (let i = 0; i + 1 < n; i++) {
    const ax = net.pts[(s + i) * 3], az = net.pts[(s + i) * 3 + 2], bx = net.pts[(s + i + 1) * 3], bz = net.pts[(s + i + 1) * 3 + 2];
    for (let cx = Math.floor(Math.min(ax, bx) / G); cx <= Math.floor(Math.max(ax, bx) / G); cx++) for (let cz = Math.floor(Math.min(az, bz) / G); cz <= Math.floor(Math.max(az, bz) / G); cz++) {
      const k = cx * 65536 + cz; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push([e, ax, az, bx, bz]);
    }
  }
}
function nearestRoad(x, z, r = 60) {
  let best = null;
  for (let cx = Math.floor((x - r) / G); cx <= Math.floor((x + r) / G); cx++) for (let cz = Math.floor((z - r) / G); cz <= Math.floor((z + r) / G); cz++) for (const [e, ax, az, bx, bz] of grid.get(cx * 65536 + cz) || []) {
    const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1; let t = ((x - ax) * vx + (z - az) * vz) / L2; t = Math.max(0, Math.min(1, t));
    const px = ax + vx * t, pz = az + vz * t, d = Math.hypot(px - x, pz - z);
    if (!best || d < best.d) best = { d, e, px, pz, cls: net.classes[net.cls[e]], name: net.names[net.name[e]] || net.names[net.ref[e]] || '' };
  }
  return best;
}
const inRing = (R, x, z) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [xi, zi] = R[i], [xj, zj] = R[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const centroid = b => [b.ring.reduce((a, p) => a + p[0], 0) / b.ring.length, b.ring.reduce((a, p) => a + p[1], 0) / b.ring.length];
const district = (x, z) => { let b = null, bd = 1e9; for (const d of man.districts) { const dd = Math.hypot(d.x - x, d.z - z) / (d.kind === 'district' ? 1.6 : d.kind === 'suburb' ? 1.2 : 1); if (dd < bd) { bd = dd; b = d; } } return b; };
// neighbours sharing a wall: other footprints within 0.6 m of this one's edges (terraces and semis)
const bgrid = new Map();
for (const b of B) { const [x, z] = centroid(b); const k = Math.floor(x / 32) * 65536 + Math.floor(z / 32); let l = bgrid.get(k); if (!l) bgrid.set(k, l = []); l.push(b); b.c = [x, z]; }
function neighbours(b, gap = 0.6) {
  let n = 0; const [x, z] = b.c;
  for (let cx = Math.floor(x / 32) - 1; cx <= Math.floor(x / 32) + 1; cx++) for (let cz = Math.floor(z / 32) - 1; cz <= Math.floor(z / 32) + 1; cz++) for (const o of bgrid.get(cx * 65536 + cz) || []) {
    if (o === b || o.cls > 2) continue;
    if (o.ring.some(([px, pz]) => { for (let i = 0, j = b.ring.length - 1; i < b.ring.length; j = i++) { const [ax, az] = b.ring[j], [bx, bz] = b.ring[i]; const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1; let t = ((px - ax) * vx + (pz - az) * vz) / L2; t = Math.max(0, Math.min(1, t)); if (Math.hypot(ax + vx * t - px, az + vz * t - pz) < gap) return true; } return false; })) n++;
  }
  return n;
}

// ------------------------------------------------------------------ the interior frame: front wall to the street
function frame(b, inset = 0.3) {
  if (!b.ins) return null;
  const c = Math.cos(b.ang), s = Math.sin(b.ang);
  let [u0, u1, v0, v1] = b.ins; u0 += inset; u1 -= inset; v0 += inset; v1 -= inset;
  const toW = (u, v) => [u * c - v * s, u * s + v * c];
  const [cx, cz] = toW((u0 + u1) / 2, (v0 + v1) / 2);
  const road = nearestRoad(cx, cz, 90); if (!road) return null;
  // which side faces the road: compare the road direction in the local frame
  const dx = road.px - cx, dz = road.pz - cz, lu = dx * c + dz * s, lv = -dx * s + dz * c;
  const side = Math.abs(lu) > Math.abs(lv) ? (lu > 0 ? 'u1' : 'u0') : (lv > 0 ? 'v1' : 'v0');
  // corners in world coords; origin = front-left as seen from the street looking in; ax along the front, ay inward
  let o, ax, ay, Wd, D;
  const U = [c, s], V = [-s, c];
  if (side === 'v0') { o = toW(u1, v0); ax = [-U[0], -U[1]]; ay = V; Wd = u1 - u0; D = v1 - v0; }
  else if (side === 'v1') { o = toW(u0, v1); ax = U; ay = [-V[0], -V[1]]; Wd = u1 - u0; D = v1 - v0; }
  else if (side === 'u0') { o = toW(u0, v0); ax = V; ay = U; Wd = v1 - v0; D = u1 - u0; }
  else { o = toW(u1, v1); ax = [-V[0], -V[1]]; ay = [-U[0], -U[1]]; Wd = v1 - v0; D = u1 - u0; }
  // keep the frame right-handed (x along the front, up, y inwards) so the interior isn't drawn inside out
  if (ax[0] * ay[1] - ax[1] * ay[0] < 0) { o = [o[0] + ax[0] * Wd, o[1] + ax[1] * Wd]; ax = [-ax[0], -ax[1]]; }
  return { o, ax, ay, W: Wd, D, road };
}
// the front door outside: from the middle of the front wall (or at doorX) out through the footprint's edge
function doorOutside(b, f, doorX) {
  const px = f.o[0] + f.ax[0] * doorX, pz = f.o[1] + f.ax[1] * doorX;
  let d = 0; while (d < 12 && inRing(b.ring, px - f.ay[0] * d, pz - f.ay[1] * d)) d += 0.1;
  return { x: +(px - f.ay[0] * (d + 0.7)).toFixed(2), z: +(pz - f.ay[1] * (d + 0.7)).toFixed(2), wall: +d.toFixed(2), heading: +Math.atan2(f.ay[1], f.ay[0]).toFixed(4) };
}
const sites = [];
function add(kind, b, f, extra = {}) {
  const d = district(...b.c); 
  const lv = kind === 'bungalow' || ['warehouse', 'shop', 'pub', 'church', 'mall'].includes(kind) ? 1 : kind === 'office' ? Math.min(2, b.lv) : 2;
  const floorH = lv === 1 ? Math.max(2.6, Math.min(kind === 'warehouse' ? 10 : kind === 'church' ? 9 : kind === 'mall' ? 9 : 4.2, b.wall - 0.3)) : Math.max(2.55, Math.min(3.1, b.wall / Math.max(2, b.lv)));
  // the door: houses on the stair side of the front, the rest in the middle
  // (two-storey houses: the hall's passage beside the stairs, 1.375 m in on narrow houses, central on wide ones)
  const house2 = ['terrace', 'semi', 'trap', 'detached', 'cottage', 'nice'].includes(kind);
  const doorX = extra.doorX ?? (house2 && f.W < 8.5 ? 1.375 : f.W / 2);
  const door = doorOutside(b, f, doorX);
  sites.push({ id: extra.id, kind, name: extra.name || '', street: f.road.name, district: d.name, bkey: b.key, bi: b.bi,
    base: b.base, wall: b.wall, lv, lvT: b.lv, floorH: +floorH.toFixed(2), o: f.o.map(v => +v.toFixed(2)), ax: f.ax.map(v => +v.toFixed(5)), ay: f.ay.map(v => +v.toFixed(5)),
    W: +f.W.toFixed(2), D: +f.D.toFixed(2), doorX: +doorX.toFixed(2), door, seed: (b.bi * 7919 + parseInt(b.key.replace(/[^0-9]/g, '')) * 104729) % 2147483647 });
}
// 1. the trap house on Drovers Way, Woodley: a two-storey semi facing the street (ex-council)
// the pub by Shepherd's Hill: the building mapped as The Shepherds House, on the A4 London Road by the bridge over
// Sonning Cutting (renamed for the game: The Shepherd's Crook)
const pubB = B.find(b => b.name === 'The Shepherds House');
if (!pubB) throw Error('no Shepherds House building');
const pf = frame(pubB); if (!pf) throw Error('no frame for the pub');
pf.W = Math.min(pf.W, 16); pf.D = Math.min(pf.D, 16);
add('pub', pubB, pf, { id: 1001, name: "The Shepherd's Crook", doorX: pf.W / 2 });
for (const s of sites) s.story = true;
fs.mkdirSync(new URL('../../www/data/story/', import.meta.url).pathname, { recursive: true });
fs.writeFileSync(new URL('../../www/data/story/sites.json', import.meta.url).pathname, JSON.stringify({ version: 1, sites }, null, 1));
console.log(JSON.stringify(sites));
