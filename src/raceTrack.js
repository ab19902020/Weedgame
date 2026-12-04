// Your own races (racing.js): waypoints you set on the Road Atlas, turned into a race on the real roads the same way
// the six built-in venues are (tools/racing/build_races.mjs): each waypoint snapped to the nearest road you can drive,
// the game's own router between them (the quickest way, so the main roads), spurs out and straight back taken out;
// the racing line every 4 m down the middle of the nearside half of a two-way road (the middle of a one-way road or a
// motorway carriageway), eased round the junctions; checkpoints about every 250 m; an eight-car grid behind the start.
// A circuit comes back round to its first waypoint and is raced for laps; a sprint ends at the last.
import { F_ONEWAY } from './network.js';

const drivable = net => e => (net.flags[e] & 16) && !/service|track|path|footway/.test(net.clsName(e));
// the node at the near end of the nearest road to (x, z) you can drive on
export function snapNode(net, x, z, maxD = 160) {
  const n = net.nearest(x, z, maxD, drivable(net)); if (!n) return null;
  const a = net.ea[n.e], b = net.eb[n.e], N = net.nodes;
  return { node: Math.hypot(N[a * 3] - x, N[a * 3 + 2] - z) < Math.hypot(N[b * 3] - x, N[b * 3 + 2] - z) ? a : b, x: n.x, z: n.z, road: net.roadName?.(n.e) || '' };
}
function routeThrough(net, nodes, loop, limit) {
  const seq = loop ? [...nodes, nodes[0]] : nodes, route = [];
  for (let i = 0; i + 1 < seq.length; i++) {
    if (seq[i] === seq[i + 1]) continue;
    const r = net.route(seq[i], seq[i + 1], { race: true, limit }) || net.route(seq[i], seq[i + 1], { limit });
    if (!r || !r.length) return null; route.push(...r);
  }
  // a spur out and straight back down the same road (a waypoint just off the route) is taken out
  for (let again = true; again;) { again = false; for (let i = 0; i + 1 < route.length; i++) if ((route[i] >> 1) === (route[i + 1] >> 1)) { route.splice(i, 2); again = true; break; } }
  if (loop) while (route.length > 2 && (route[0] >> 1) === (route.at(-1) >> 1)) { route.shift(); route.pop(); }
  return route;
}
function line(net, route) {
  const out = [], t = [0, 0, 0, 0, 0];
  for (const h of route) {
    const e = h >> 1, L = net.len[e], w = net.width[e], one = !!(net.flags[e] & F_ONEWAY);
    const off = one ? 0 : w / 4;
    for (let s = 0; s < L; s += 4) {
      net.at(h, s, t);
      const last = out.at(-1); if (last && Math.hypot(last[0] - t[0], last[2] - t[2]) < 2) continue;
      out.push([t[0] + t[4] * off, t[1], t[2] - t[3] * off, (one ? w : w / 2) / 2]);
    }
  }
  for (let again = true; again;) {
    again = false;
    for (let i = 1; i + 1 < out.length; i++) {
      const ax = out[i][0] - out[i - 1][0], az = out[i][2] - out[i - 1][2], bx = out[i + 1][0] - out[i][0], bz = out[i + 1][2] - out[i][2];
      if (ax * bx + az * bz < -0.2 * Math.hypot(ax, az) * Math.hypot(bx, bz)) { out.splice(i, 1); again = true; break; }
    }
  }
  for (let pass = 0; pass < 2; pass++) for (let i = 1; i + 1 < out.length; i++) for (const k of [0, 2]) out[i][k] = out[i][k] * 0.5 + (out[i - 1][k] + out[i + 1][k]) * 0.25;
  return out;
}
function alignLoopStart(P) {
  const n = P.length; if (n < 30) return P;
  const at = i => ((i % n) + n) % n;
  let bestI = 0, bestS = -1e9;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[at(i + 1)];
    let tx = b[0] - a[0], tz = b[2] - a[2], tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    let minDot = 1, minHW = 99;
    for (let k = -8; k <= 12; k++) {
      const p0 = P[at(i + k)], p1 = P[at(i + k + 1)];
      const dx = p1[0] - p0[0], dz = p1[2] - p0[2], dl = Math.hypot(dx, dz) || 1;
      const dot = (dx * tx + dz * tz) / dl;
      if (dot < minDot) minDot = dot;
      if (k <= 2 && p0[3] < minHW) minHW = p0[3];
    }
    const s = minDot * 12 + Math.min(3.5, minHW) * 0.5;
    if (s > bestS) { bestS = s; bestI = i; }
  }
  return bestI ? [...P.slice(bestI), ...P.slice(0, bestI)] : P;
}
function checkpoints(P, loop, start) {
  const cp = []; let acc = 0;
  for (let i = start + 1; i < P.length; i++) { acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]); if (acc >= 250 && P.length - i > 20) { cp.push(i); acc = 0; } }
  cp.push(loop ? 0 : P.length - 1);
  return cp;
}
function grid(P, loop, start) {
  const n = P.length, out = [];
  for (let k = 0; k < 8; k++) {
    const back = 6 + Math.floor(k / 2) * 8;
    const j = loop ? ((start - Math.round(back / 4)) % n + n) % n : Math.max(0, start - Math.round(back / 4));
    const a = P[j], b = P[(j + 1) % n], hd = Math.atan2(b[2] - a[2], b[0] - a[0]);
    const side = (k % 2 ? -1 : 1) * Math.min(1.7, Math.max(0.9, a[3] - 1.1));
    out.push([a[0] - Math.sin(hd) * side, a[2] + Math.cos(hd) * side, hd, j]);
  }
  return out;
}
// a race from waypoints [[x, z], ...]: { venue } ready for racing.js prepare(), or { error }
export function buildRace(net, wp, { loop = false, laps = 2, name = 'Your race', id = 'custom', maxLen = 30000, limit } = {}) {
  if (wp.length < 2) return { error: 'Set at least two points' };
  const nodes = [];
  for (const [x, z] of wp) { const s = snapNode(net, x, z); if (!s) return { error: 'A point is too far from any road' }; if (nodes.at(-1) !== s.node) nodes.push(s.node); }
  if (nodes.length < 2) return { error: 'The points are all on the same spot' };
  const route = routeThrough(net, nodes, loop && nodes.length > 2, limit); if (!route || !route.length) return { error: "There's no way through by road" };
  return fromRoute(net, route, wp, { loop: loop && nodes.length > 2, laps, name, id, maxLen });
}
// (v0.97) a race along a route already found (half-edges in order): streetRace.js walks the road ahead itself
export function fromRoute(net, route, wp, { loop = false, laps = 2, name = 'Your race', id = 'custom', maxLen = 30000 } = {}) {
  // (a sprint keeps a little road behind its start for the grid: routed on from a node back down the first road)
  const looped = loop;
  const P = looped ? alignLoopStart(line(net, route)) : line(net, route);
  let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]);
  if (len < 300) return { error: 'Too short: make it at least 300 m' };
  if (len > maxLen) return { error: `Too long: keep it under ${Math.round(maxLen / 1000)} km` };
  const start = looped ? 0 : Math.min(8, Math.floor(P.length / 6));
  const roads = []; for (const h of route) { const nm = net.roadName?.(h >> 1); if (nm && !roads.includes(nm)) roads.push(nm); }
  const venue = { id, name, kind: looped ? 'circuit' : 'sprint', laps: looped ? laps : 1, prize: 0, length: Math.round(len), roads: roads.slice(0, 8), start, line: P,
    checkpoints: checkpoints(P, looped, start), grid: grid(P, looped, start), custom: true, wp: wp.map(p => [+p[0].toFixed(1), +p[1].toFixed(1)]), loop: looped };
  return { venue };
}
// (v0.96) the nodes of the main road network: the biggest part of it where you can drive from any junction to any
// other (a beach road on its own, a bit of private road, or the far end of a one-way you can only leave, aren't on
// it): Uint8Array, 1 on the main network
export function mainNetwork(net) {
  const N = net.nNodes, reach = (s, fwd) => {
    const seen = new Uint8Array(N), stack = [s]; seen[s] = 1; let n = 0;
    while (stack.length) {
      const a = stack.pop(); n++;
      for (const h of (fwd ? net.outD.get(a) : net.inD?.get(a)) || []) { const b = fwd ? net.endNode(h) : net.startNode(h); if (!seen[b]) { seen[b] = 1; stack.push(b); } }
    }
    return { seen, n };
  };
  let best = null, bestN = 0;
  // (tried from a few well-connected junctions; the biggest strongly connected set found wins)
  for (let s = 0, tries = 0; s < N && tries < 6; s += Math.max(1, Math.floor(N / 23))) {
    if ((net.outD.get(s)?.length || 0) < 3) continue; tries++;
    const F = reach(s, true); if (F.n < bestN) continue;
    const B = reach(s, false), out = new Uint8Array(N); let n = 0;
    for (let i = 0; i < N; i++) if (F.seen[i] && B.seen[i]) { out[i] = 1; n++; }
    if (n > bestN) { bestN = n; best = out; }
  }
  return best || new Uint8Array(N).fill(1);
}
