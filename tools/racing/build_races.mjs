// The race venues (src/racing.js): six street races on the real roads, built from the road network into
// www/world/races.json. Usage: node tools/racing/build_races.mjs
//
// A circuit is found by search: rings of four waypoints round the venue's centre (several radii and rotations, both
// ways round), each snapped to the nearest main road, routed between by the game's own router (the fastest way, so
// main roads), spurs out and straight back removed; the loop that reuses the fewest roads (no head-on stretches)
// and has the fewest about-turns wins. A sprint is routed from its start to its finish, the start and finish
// snapped to roads running the right way (a motorway's eastbound carriageway, not the westbound).
// Each venue: the racing line every 4 m (the middle of the left-hand half of a two-way road, as you'd race it in
// traffic; the middle of a one-way road or a motorway carriageway), its road width, checkpoints about every 250 m,
// and an 8-car grid behind the start line.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../src/data.js';
import { Network, F_ONEWAY } from '../../src/network.js';
import { repairGaps } from '../../src/roadProfile.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const raw = fs.readFileSync(path.join(root, 'www/world/network.bin'));
const c = decode(await inflate(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)));
repairGaps(c);
const net = new Network(c);
const MAIN = /^(motorway|trunk|primary|secondary|tertiary)(_link)?$/;

export const VENUES = [
  { id: 'woodley', name: 'Woodley Streets', kind: 'circuit', laps: 2, centre: [-2620, -2000], radii: [450, 600, 750], prize: 1500 },
  { id: 'reading', name: 'Reading IDR Night Run', kind: 'circuit', laps: 2, centre: [-7600, -2360], radii: [380, 480, 560], prize: 2500 },
  { id: 'm4', name: 'M4 Sprint: Junction 10 to 8/9', kind: 'sprint', from: [454, 383], to: [8502, -6734], dir: [1, -0.8], prize: 4000 },
  { id: 'twyford', name: 'Hurst to Twyford Lanes', kind: 'sprint', from: [704, -2692], to: [-70, -5151], prize: 2000 },
  { id: 'bracknell', name: 'Bracknell Roundabouts', kind: 'circuit', laps: 2, centre: [7800, 1950], radii: [450, 600, 750], prize: 3000 },
  { id: 'wokingham', name: 'Wokingham to Bracknell Dash', kind: 'sprint', from: [2051, 2361], to: [7990, 1707], prize: 3000 },
];

const drive = e => !!(net.flags[e] & 16);
// the node at the near end of the nearest road edge matching `ok` (and running towards `dir`, if given)
function snap(x, z, ok, dir) {
  const n = net.nearest(x, z, 400, e => drive(e) && ok(e) && (!dir || (() => {
    const t = net.at(e * 2, 0, [0, 0, 0, 0, 0]), d = t[3] * dir[0] + t[4] * dir[1];
    return (net.flags[e] & F_ONEWAY) ? d > 0.3 : true;
  })()));
  if (!n) return null;
  const a = net.ea[n.e], b = net.eb[n.e], N = net.nodes;
  if (dir && (net.flags[n.e] & F_ONEWAY)) return a;            // (the start of a one-way edge going the right way)
  return Math.hypot(N[a * 3] - x, N[a * 3 + 2] - z) < Math.hypot(N[b * 3] - x, N[b * 3 + 2] - z) ? a : b;
}
function routeThrough(nodes, loop) {
  const seq = loop ? [...nodes, nodes[0]] : nodes, route = [];
  for (let i = 0; i + 1 < seq.length; i++) {
    if (seq[i] === seq[i + 1]) continue;
    const r = net.route(seq[i], seq[i + 1], {}); if (!r || !r.length) return null; route.push(...r);
  }
  for (let again = true; again;) { again = false; for (let i = 0; i + 1 < route.length; i++) if ((route[i] >> 1) === (route[i + 1] >> 1)) { route.splice(i, 2); again = true; break; } }
  if (loop) while (route.length > 2 && (route[0] >> 1) === (route.at(-1) >> 1)) { route.shift(); route.pop(); }
  return route;
}
// the racing line: points every 4 m, each with the road's half width and the line's offset into the left half
function line(route) {
  const out = [], t = [0, 0, 0, 0, 0];
  for (const h of route) {
    const e = h >> 1, L = net.len[e], w = net.width[e], one = !!(net.flags[e] & F_ONEWAY);
    const off = one ? 0 : w / 4;                               // left of the centre line (UK: the nearside half)
    for (let s = 0; s < L; s += 4) {
      net.at(h, s, t);
      const last = out.at(-1); if (last && Math.hypot(last[0] - t[0], last[2] - t[2]) < 2) continue;
      out.push([+(t[0] + t[4] * off).toFixed(2), +t[1].toFixed(2), +(t[2] - t[3] * off).toFixed(2), +((one ? w : w / 2) / 2).toFixed(2)]);
    }
  }
  // kinks at the junctions (the offset line stepping between roads): points that double back are dropped, then the
  // line is eased (each point a little towards its neighbours), so a racer's line flows round a corner
  for (let again = true; again;) {
    again = false;
    for (let i = 1; i + 1 < out.length; i++) {
      const ax = out[i][0] - out[i - 1][0], az = out[i][2] - out[i - 1][2], bx = out[i + 1][0] - out[i][0], bz = out[i + 1][2] - out[i][2];
      if (ax * bx + az * bz < -0.2 * Math.hypot(ax, az) * Math.hypot(bx, bz)) { out.splice(i, 1); again = true; break; }
    }
  }
  for (let pass = 0; pass < 2; pass++) for (let i = 1; i + 1 < out.length; i++) for (const k of [0, 2]) out[i][k] = +(out[i][k] * 0.5 + (out[i - 1][k] + out[i + 1][k]) * 0.25).toFixed(2);
  return out;
}
function stats(route, P) {
  let len = 0, rev = 0;
  for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]);
  for (let i = 2; i < P.length; i++) {
    const a = Math.atan2(P[i - 1][2] - P[i - 2][2], P[i - 1][0] - P[i - 2][0]), b = Math.atan2(P[i][2] - P[i - 1][2], P[i][0] - P[i - 1][0]);
    let d = Math.abs(b - a); if (d > Math.PI) d = 2 * Math.PI - d; if (d > 2.2) rev++;
  }
  const used = new Map(); for (const h of route) used.set(h >> 1, (used.get(h >> 1) || 0) + 1);
  let reused = 0; for (const v of used.values()) if (v > 1) reused++;
  let main = 0; for (const h of route) if (MAIN.test(net.clsName(h >> 1))) main += net.len[h >> 1];
  return { len, rev, reused, main: main / Math.max(1, route.reduce((a, h) => a + net.len[h >> 1], 0)) };
}
function bestCircuit(v) {
  let best = null;
  for (const r of v.radii) for (let a0 = 0; a0 < 90; a0 += 15) for (const dirn of [1, -1]) {
    const nodes = [];
    for (let k = 0; k < 4; k++) {
      const a = (a0 + dirn * k * 90) * Math.PI / 180;
      const n = snap(v.centre[0] + Math.cos(a) * r, v.centre[1] + Math.sin(a) * r, e => MAIN.test(net.clsName(e)) && !/motorway/.test(net.clsName(e)));
      if (n == null) break; nodes.push(n);
    }
    if (nodes.length < 4 || new Set(nodes).size < 4) continue;
    const route = routeThrough(nodes, true); if (!route) continue;
    const P = line(route), S = stats(route, P);
    if (S.len < 1800 || S.len > 9000) continue;
    const score = S.reused * 40 + S.rev * 60 + Math.abs(S.len - 4200) / 100 - S.main * 30;
    if (!best || score < best.score) best = { score, route, P, S, r, a0, dirn };
  }
  return best;
}
function sprint(v) {
  const dir = v.dir || [v.to[0] - v.from[0], v.to[1] - v.from[1]], l = Math.hypot(...dir), d = [dir[0] / l, dir[1] / l];
  const a = snap(v.from[0], v.from[1], e => MAIN.test(net.clsName(e)) || /residential|unclassified/.test(net.clsName(e)), d);
  const b = snap(v.to[0], v.to[1], e => MAIN.test(net.clsName(e)) || /residential|unclassified/.test(net.clsName(e)), d);
  const route = routeThrough([a, b], false); if (!route) return null;
  const P = line(route); return { route, P, S: stats(route, P) };
}
// checkpoints about every 250 m (the last one the finish line, or for a circuit the start line again)
function checkpoints(P, loop, start) {
  const cp = []; let acc = 0;
  for (let i = start + 1; i < P.length; i++) { acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]); if (acc >= 250 && P.length - i > 20) { cp.push(i); acc = 0; } }
  cp.push(loop ? 0 : P.length - 1);
  return cp;
}
// the grid: eight places in pairs 8 m apart behind the start line (line index `start`), 1.7 m either side of the
// line; each [x, z, heading, its line index]
function grid(P, loop, start) {
  const n = P.length, out = [];
  for (let k = 0; k < 8; k++) {
    const back = 6 + Math.floor(k / 2) * 8;
    const j = loop ? ((start - Math.round(back / 4)) % n + n) % n : Math.max(0, start - Math.round(back / 4));
    const a = P[j], b = P[(j + 1) % n], hd = Math.atan2(b[2] - a[2], b[0] - a[0]);
    const side = (k % 2 ? -1 : 1) * Math.min(1.7, Math.max(0.9, a[3] - 1.1));
    out.push([+(a[0] - Math.sin(hd) * side).toFixed(2), +(a[2] + Math.cos(hd) * side).toFixed(2), +hd.toFixed(3), j]);
  }
  return out;
}

const out = { built: new Date().toISOString().slice(0, 10), venues: [] };
for (const v of VENUES) {
  const r = v.kind === 'circuit' ? bestCircuit(v) : sprint(v);
  if (!r) { console.error('no route for', v.id); process.exitCode = 1; continue; }
  const loop = v.kind === 'circuit', P = r.P;
  const roads = []; for (const h of r.route) { const nm = net.roadName(h >> 1); if (nm && roads.at(-1) !== nm && !roads.includes(nm)) roads.push(nm); }
  const start = loop ? 0 : 8;
  const venue = { id: v.id, name: v.name, kind: v.kind, laps: v.laps || 1, prize: v.prize, length: Math.round(r.S.len), roads: roads.slice(0, 8), start, line: P, checkpoints: checkpoints(P, loop, start), grid: grid(P, loop, start) };
  out.venues.push(venue);
  console.log(`${v.id.padEnd(10)} ${v.kind.padEnd(8)} ${String(venue.length).padStart(6)} m  ${venue.checkpoints.length} checkpoints  reused ${r.S.reused}  about-turns ${r.S.rev}  main ${(r.S.main * 100).toFixed(0)}%  ${roads.slice(0, 6).join(', ')}`);
}
fs.writeFileSync(path.join(root, 'www/world/races.json'), JSON.stringify(out));
console.log('wrote www/world/races.json', (fs.statSync(path.join(root, 'www/world/races.json')).size / 1024).toFixed(0), 'KB');
