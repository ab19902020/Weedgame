// Island coast clip (v0.74): the road graph was imported for the whole county, but the mapped land now
// ends at the island shoreline (island.js), so some roads used to run off the land, over the new beaches
// and out to sea. Traffic, buses, parked cars and pedestrians followed them and floated above the water.
// Every edge is cut back to its longest run of points on land. An edge with no land left is removed:
// it drops out of routing, spatial lookups, rendering and the map. A cut end becomes a new dead-end
// node, so traffic turns round there (traffic.js) instead of driving into the sea.
import { F_DRIVE } from './network.js';

const TILE = 256;

// land test: a mapped tile (the island's land grid). Points within `margin` m of a coast tile count as sea,
// so a cut road stops just short of the beach rather than overhanging it.
export function landTest(island, margin = 0) {
  return (x, z) => {
    const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE);
    if (!island.hasLand(tx, tz)) return false;
    if (margin <= 0) return true;
    const lx = x - tx * TILE, lz = z - tz * TILE;
    if (lx < margin && !island.hasLand(tx - 1, tz)) return false;
    if (lx > TILE - margin && !island.hasLand(tx + 1, tz)) return false;
    if (lz < margin && !island.hasLand(tx, tz - 1)) return false;
    if (lz > TILE - margin && !island.hasLand(tx, tz + 1)) return false;
    return true;
  };
}

export function clipToIsland(net, island, opts = {}) {
  const onLand = typeof island === 'function' ? island : landTest(island, opts.margin ?? 6);
  const P = net.pts, E = net.nEdges;
  const nodes = Array.from(net.nodes);
  const stats = { removed: 0, trimmed: 0, prunedStubs: 0, newNodes: 0 };
  const head = new Map();          // edge -> points cut from the start (for crossings / slabs / bays)
  net.coastExits = new Map();
  const cutEnd = new Map();        // edge -> { a: bool, b: bool } which ends were cut
  const zeroEnd = (e, atB) => {
    for (const k of atB ? ['ctrlB', 'sigB', 'grpB', 'cutB'] : ['ctrlA', 'sigA', 'grpA', 'cutA']) if (net[k]) net[k][e] = 0;
  };
  const newNode = (j) => { nodes.push(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]); stats.newNodes++; return nodes.length / 3 - 1; };
  for (let e = 0; e < E; e++) {
    if (net.dead[e]) continue;
    const s = net.pstart[e], n = net.pcount[e];
    let allIn = true;
    for (let i = 0; i < n; i++) if (!onLand(P[(s + i) * 3], P[(s + i) * 3 + 2])) { allIn = false; break; }
    if (allIn) continue;
    // longest run of land points
    let bi = -1, bn = 0;
    for (let i = 0; i < n;) {
      if (!onLand(P[(s + i) * 3], P[(s + i) * 3 + 2])) { i++; continue; }
      let j = i; while (j < n && onLand(P[(s + j) * 3], P[(s + j) * 3 + 2])) j++;
      if (j - i > bn) { bn = j - i; bi = i; }
      i = j;
    }
    let runLen = 0;
    if (bn >= 2) for (let i = bi + 1; i < bi + bn; i++) { const a = (s + i - 1) * 3, b = (s + i) * 3; runLen += Math.hypot(P[b] - P[a], P[b + 2] - P[a + 2]); }
    if (bn < 2 || runLen < 22) {
      net.dead[e] = 1; net.flags[e] &= ~F_DRIVE; if (net.pav) net.pav[e] = 0; net.pcount[e] = 1;
      stats.removed++; continue;
    }
    const cutA = bi > 0, cutB = bi + bn < n;
    if (cutA) { net.ea[e] = newNode(s + bi); zeroEnd(e, false); head.set(e, bi); }
    if (cutB) { net.eb[e] = newNode(s + bi + bn - 1); zeroEnd(e, true); }
    net.pstart[e] = s + bi; net.pcount[e] = bn;
    // Save the surveyed segment crossing the tile boundary. A coastal extension can
    // follow this exact alignment from the graph node to the first procedural ground.
    if (cutA) net.coastExits.set(net.ea[e], (s + bi - 1) * 3);
    if (cutB) net.coastExits.set(net.eb[e], (s + bi + bn) * 3);
    cutEnd.set(e, { a: cutA, b: cutB });
    stats.trimmed++;
  }
  // Prune short dangling coastal dead-end stubs (< 55 m) created by cutting roads at the coast
  const deg = new Int32Array(nodes.length / 3);
  for (let e = 0; e < E; e++) { if (net.dead[e]) continue; deg[net.ea[e]]++; deg[net.eb[e]]++; }
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (const [e, ce] of cutEnd) {
      if (net.dead[e]) continue;
      const deadA = ce.a && deg[net.ea[e]] <= 1, deadB = ce.b && deg[net.eb[e]] <= 1;
      if (!deadA && !deadB) continue;
      let runLen = 0; const s = net.pstart[e], n = net.pcount[e];
      for (let i = 1; i < n; i++) { const a = (s + i - 1) * 3, b = (s + i) * 3; runLen += Math.hypot(P[b] - P[a], P[b + 2] - P[a + 2]); }
      if (runLen < 55) {
        deg[net.ea[e]]--; deg[net.eb[e]]--;
        net.dead[e] = 1; net.flags[e] &= ~F_DRIVE; if (net.pav) net.pav[e] = 0; net.pcount[e] = 1;
        stats.prunedStubs++; stats.removed++; changed = true;
      }
    }
    if (!changed) break;
  }
  if (!stats.removed && !stats.trimmed) { net.coastClip = stats; return stats; }
  net.nodes = new Float32Array(nodes);
  // crossings are stored as a point index along the edge
  net.crossings = net.crossings.filter(c => {
    const e = c[0];
    if (net.dead[e]) return false;
    const k = head.get(e) || 0;
    if (k) c[1] -= k;
    return c[1] >= 0 && c[1] < net.pcount[e];
  });
  // signal approaches that ran into a cut end lose their junction
  for (const c of net.controllers) c.approaches = c.approaches.filter(a => {
    const e = a[0]; if (net.dead[e]) return false;
    const ce = cutEnd.get(e); if (!ce) return true;
    return a[1] === 1 ? !ce.b : !ce.a;
  });
  // bus routes: drop dead edges and split the route there; stop distances along trimmed routes are re-inferred
  if (net.routes) {
    const out = [];
    for (const r of net.routes) {
      let run = [], changed = false; const first = out.length;
      const flush = () => { if (run.length) out.push({ ...r, seq: run, stops: r.stops }); run = []; };
      for (const st of r.seq) {
        const e = st[0];
        if (net.dead[e]) { changed = true; flush(); continue; }
        if (cutEnd.has(e)) changed = true;
        run.push(st);
      }
      flush();
      if (changed) for (let i = first; i < out.length; i++) out[i].stops = [];
    }
    net.routes = out;
  }
  // distance-keyed per-edge data shifts with a cut start: cum (indexed by global point, not yet rebuilt)
  // still holds the old distance from the original start to the new one
  const shiftBy = new Map();
  for (const e of head.keys()) shiftBy.set(e, net.cum[net.pstart[e]]);
  if (net.slabRange) for (const [e, rs] of net.slabRange) {
    if (net.dead[e]) { net.slabRange.delete(e); continue; }
    const d = shiftBy.get(e); if (d) net.slabRange.set(e, rs.map(r => [r[0] - d, r[1] - d]));
  }
  if (net.busBays) net.busBays = net.busBays.filter(b => { if (net.dead[b.e]) return false; const d = shiftBy.get(b.e); if (d) b.s -= d; return b.s >= 0; });
  if (net.busStops) for (let i = 0; i < net.busStops.length; i++) {
    const st = net.busStops[i];
    if (st && !onLand(st[0], st[1])) st.dropped = true;
  }
  net.reindex();
  net.lookups();
  // trimmed edges must also stay within their new length
  if (net.busBays) net.busBays = net.busBays.filter(b => b.s <= net.len[b.e]);
  net.coastClip = stats;
  return stats;
}

// true when any drivable or walkable point of the graph lies off the island (for tests / dev checks)
export function seaPoints(net, island, margin = 0) {
  const onLand = landTest(island, margin), P = net.pts; let bad = 0;
  for (let e = 0; e < net.nEdges; e++) {
    if (net.dead[e]) continue;
    const s = net.pstart[e], n = net.pcount[e];
    for (let i = 0; i < n; i++) if (!onLand(P[(s + i) * 3], P[(s + i) * 3 + 2])) bad++;
  }
  return bad;
}
