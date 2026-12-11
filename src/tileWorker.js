// Tile worker: fetches world tiles and turns them into GPU-ready typed arrays.
// Everything here is plain math so the main thread never stalls on geometry.
import { BIN } from './binMesh.js';
import { planDressing, coreLevel, planTownInfill, INFILL_NAMES, findRoundabouts } from './streetDressing.js';
import { makePlan } from './interiorPlan.js';
import earcut from '../node_modules/three/src/extras/lib/earcut.js';
import { inflate, decode } from './data.js';
import { fasciaBrand, siteBrand, signBox, normName } from './brands.js';
import { parody, parodyList } from './brandParody.js';
import { frontageScore, buildingStyle, nearestFrontage } from './buildingFidelity.js';
import { sampleBuildingGround, seatBuilding } from './buildingSeat.js';
import { onGaragePlot } from './garageSites.js';
import { onMotoPlot } from './motoPlots.js';
import { onAirfield } from './airfieldSite.js';
import { onKartPlot } from './kartSites.js';
import { onDealerPlot } from './dealerSites.js';
import { onHouseGarage } from './houseGarageSites.js';
import { onGnome } from './secretSites.js';   // (v1.7.14: no garden shrub on a gnome: secrets.js)

const TILE = 256, NT = 65, STEP = 4;
let NET = null;

// the enterable shops, takeaways, pubs and TechZones (world/interiors.json), by tile and building: their buildings get a shopfront
// and a fascia, the front on the wall their door is in, even where the map doesn't tag the building itself a shop
// (a petrol station's shop or a drive-through was a blank box with a door)
let SITES = null, TILE_SITES = null;
async function loadSites(url) {
  try {
    const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json(), M = new Map();
    for (const s of d.sites || []) {
      if (!s.bkey || s.bi == null) continue;
      let t = M.get(s.bkey); if (!t) M.set(s.bkey, t = new Map());
      t.set(s.bi, { ...s, name: parody(s.name || '') });   // (the whole site, for its doors and fascia; its name as the parody)
    }
    return M;
  } catch { return new Map(); }
}
self.onmessage = async ev => {
  const m = ev.data;
  if (m.type === 'init') { initNet(m); return; }
  if (m.type === 'tile') {
    try {
      SITES ??= await loadSites(m.url.replace(/tiles\/[^/]*$/, 'interiors.json'));
      const r = await fetch(m.url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const { header, arrays } = decode(await inflate(await r.arrayBuffer()));
      // every chain's name becomes its parody before anything reads it (brandParody.js)
      if (header.bn) header.bn = parodyList(header.bn);
      if (header.sn) header.sn = parodyList(header.sn);
      // (set just before the build, which runs straight through: other tiles' messages are handled during the awaits
      // above, and set it for theirs, so a tile could be built with its neighbour's shops and lose its own shopfronts)
      TILE_SITES = SITES.get(m.key) || null;
      const out = build(header, arrays, m.lod);
      out.key = m.key; out.lod = m.lod;
      self.postMessage(out, collectTransfer(out));
    } catch (err) {
      self.postMessage({ key: m.key, lod: m.lod, error: String(err && err.stack || err) });
    }
  }
};

function collectTransfer(o, list = []) {
  for (const v of Object.values(o)) {
    if (ArrayBuffer.isView(v)) list.push(v.buffer);
    else if (v && typeof v === 'object' && !Array.isArray(v)) collectTransfer(v, list);
  }
  return [...new Set(list)];
}

function initNet(m) {
  NET = m;
  const nP = m.pts.length / 3;
  NET.cum = new Float32Array(nP);
  for (let e = 0; e < m.pstart.length; e++) {
    const s = m.pstart[e], n = m.pcount[e];
    let acc = 0;
    for (let i = 1; i < n; i++) {
      const a = (s + i - 1) * 3, b = (s + i) * 3;
      acc += Math.hypot(m.pts[b] - m.pts[a], m.pts[b + 2] - m.pts[a + 2]);
      NET.cum[s + i] = acc;
    }
  }
  NET.cross = new Map();
  for (const c of m.crossings) { if (!NET.cross.has(c[0])) NET.cross.set(c[0], []); NET.cross.get(c[0]).push(c); }
  NET.stops = new Map();
  for (const [e, d, stop] of m.approaches) { if (!NET.stops.has(e)) NET.stops.set(e, []); NET.stops.get(e).push([d, stop]); }
  NET.driveCls = new Set(m.driveCls);
  NET.added = m.addedBridges || [];
  NET.slabs = []; for (let i = 0; i + 2 < (m.slabs || []).length; i += 3) NET.slabs.push([m.slabs[i], m.slabs[i + 1], m.slabs[i + 2]]);
  // links between the spans of a bridge mapped in pieces ride at deck height: they are deck too
  if (m.connector) for (let e = 0; e < m.connector.length; e++) if (m.connector[e] && NET.driveCls.has(m.cls[e])) NET.slabs.push([e, 0, Infinity]);
  NET.slabOf = new Map(); for (const [e, lo, hi] of NET.slabs) { if (!NET.slabOf.has(e)) NET.slabOf.set(e, []); NET.slabOf.get(e).push([lo, hi]); }
  NET.shoulder = m.shoulder || null; NET.strip = m.strip || null;
  // nodes where a slip road joins or leaves a motorway (edge lines there are broken)
  NET.linkNode = new Set();
  if (m.ea) {
    const mw = m.classes.indexOf('motorway'), ml = m.classes.indexOf('motorway_link'), onMw = new Set();
    for (let e = 0; e < m.cls.length; e++) if (m.cls[e] === mw) { onMw.add(m.ea[e]); onMw.add(m.eb[e]); }
    for (let e = 0; e < m.cls.length; e++) if (m.cls[e] === ml) for (const n of [m.ea[e], m.eb[e]]) if (onMw.has(n)) NET.linkNode.add(n);
  }
  initEmbankments(m);
  initCuttings(m);
  initProfile(m);
  initPlatforms(m.platforms || []);
  initRailLines(m.railLines || []);
  initSupportRoads(m);
  initBarriers(m.barriers);
  initMerged(m.merged);
  const bays = m.bays || [];   // (NET is this message: read the flat list before replacing it with the map)
  NET.bays = new Map();
  for (let i = 0; i + 4 < bays.length; i += 5) { const e = bays[i]; if (!NET.bays.has(e)) NET.bays.set(e, []); NET.bays.get(e).push([bays[i + 1], bays[i + 2], bays[i + 3], bays[i + 4]]); }
  NET.roundabouts = findRoundabouts(m);
  NET.rbByTile = new Map();
  for (const rb of NET.roundabouts) {
    const k = `${Math.floor(rb.cx / TILE)}_${Math.floor(rb.cz / TILE)}`;
    let list = NET.rbByTile.get(k); if (!list) NET.rbByTile.set(k, list = []);
    list.push(rb);
  }
}

// All driving levels, including lower flyovers and covered roads, are protected from supports.
// Unlike the terrain-cut index this must not exclude bridge or tunnel flags.
function initSupportRoads(m) {
  const seg = [], grid = new Map(), P = m.pts;
  for (let e = 0; e < m.flags.length; e++) {
    if (!(m.flags[e] & 16)) continue;
    const s = m.pstart[e], n = m.pcount[e], hw = m.width[e] / 2;
    for (let k = 0; k + 1 < n; k++) {
      const a = (s + k) * 3, b = a + 3, id = seg.length / 7, r = hw + 1;
      seg.push(P[a], P[a+1], P[a+2], P[b], P[b+1], P[b+2], hw);
      for (let cx = Math.floor((Math.min(P[a], P[b]) - r) / 32); cx <= Math.floor((Math.max(P[a], P[b]) + r) / 32); cx++)
        for (let cz = Math.floor((Math.min(P[a+2], P[b+2]) - r) / 32); cz <= Math.floor((Math.max(P[a+2], P[b+2]) + r) / 32); cz++) {
          const key = cx * 65536 + cz; let ids = grid.get(key); if (!ids) grid.set(key, ids = []); ids.push(id);
        }
    }
  }
  NET.supportRoads = { seg: new Float32Array(seg), grid };
}

// Conservative swept carriageway vs oriented support rectangle, with vertical separation.
// Expanding the rectangle by the road half-width may reject a marginal support, but cannot
// leave a corner protruding into traffic. A deck ABOVE the support is not an obstruction.
export function supportIntersects(seg, o, x, z, ux, uz, along, across, bottom, top, pad = 0.15, clearance = 4.8) {
  const ax = seg[o] - x, az = seg[o+2] - z, bx = seg[o+3] - x, bz = seg[o+5] - z;
  const r = seg[o+6] + pad;
  let lo = 0, hi = 1;
  for (const [a, b, half] of [[ax*ux+az*uz, bx*ux+bz*uz, along+r], [-ax*uz+az*ux, -bx*uz+bz*ux, across+r]]) {
    const d = b-a;
    if (Math.abs(d) < 1e-8) { if (Math.abs(a) > half) return false; continue; }
    const t0 = (-half-a)/d, t1 = (half-a)/d;
    lo = Math.max(lo, Math.min(t0,t1)); hi = Math.min(hi, Math.max(t0,t1));
    if (lo > hi) return false;
  }
  const y0 = seg[o+1], dy = seg[o+4]-y0, yl = y0+lo*dy, yh = y0+hi*dy;
  return Math.min(yl,yh) < top + 0.05 && Math.max(yl,yh) + clearance > bottom;
}
function supportClear(x, z, ux, uz, along, across, bottom, top) {
  const r = Math.hypot(along, across) + 1;
  const clear = (index, rec, pad, clearance) => {
    if (!index) return true;
    const ids = new Set();
    for (let cx = Math.floor((x-r)/32); cx <= Math.floor((x+r)/32); cx++)
      for (let cz = Math.floor((z-r)/32); cz <= Math.floor((z+r)/32); cz++)
        for (const id of index.grid.get(cx*65536+cz) || []) ids.add(id);
    for (const id of ids) if (supportIntersects(index.seg, id*rec, x,z,ux,uz,along,across,bottom,top,pad,clearance)) return false;
    return true;
  };
  return clear(NET?.supportRoads, 7, 0.2, 4.8) && clear(NET?.rail, RAIL_REC, 0.8, 5.4);
}

// ------------------------------------------------------------------ split decks merged (roadProfile.mergeSplitBridges)
// A two-lane road the map split onto two one-lane decks is driven as one road: its two carriageways now run
// side by side over one deck, and the roads leading onto it moved with them. The tiles still hold the surfaces
// drawn along the old lines, so: the old corridors are cut out of the road surface (wherever no other road
// still runs), the moved roads are laid as their own ribbons, the pavements give way to them, and the pair is
// drawn as a single deck along their shared centre line.
function initMerged(list) {
  NET.mergedA = new Map(); NET.mergedB = new Set(); NET.moved = new Set();
  const erase = [], eraseP = [], lay = [];
  for (const m of list || []) {
    NET.mergedA.set(m.a, m); NET.mergedB.add(m.b);
    for (const e of m.moved) NET.moved.add(e);
    for (const o of m.old) for (let k = 0; k + 3 < o.pts.length; k += 2) {
      erase.push(corridorQuad(o.pts[k], o.pts[k + 1], o.pts[k + 2], o.pts[k + 3], o.hw + 0.6, o.hw * 0.6 + 0.6));
      eraseP.push(corridorQuad(o.pts[k], o.pts[k + 1], o.pts[k + 2], o.pts[k + 3], o.hw + 3.5, o.hw * 0.6 + 1));   // its footways
    }
  }
  for (const e of NET.moved) {
    if (!(NET.flags[e] & 16)) continue;
    const s = NET.pstart[e], n = NET.pcount[e], P = NET.pts, hw = NET.width[e] / 2;
    for (let k = 0; k + 1 < n; k++) lay.push(corridorQuad(P[(s + k) * 3], P[(s + k) * 3 + 2], P[(s + k + 1) * 3], P[(s + k + 1) * 3 + 2], hw + 0.3, 0.3));
  }
  NET.eraseQ = erase; NET.erasePQ = eraseP; NET.layQ = lay;
  // roads that were not moved, near the cut corridors: their carriageways keep their surface
  const keep = [];
  if (erase.length) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const q of erase) { x0 = Math.min(x0, q.x0); x1 = Math.max(x1, q.x1); z0 = Math.min(z0, q.z0); z1 = Math.max(z1, q.z1); }
    const P = NET.pts;
    for (let e = 0; e < NET.flags.length; e++) {
      if (NET.moved.has(e) || !(NET.flags[e] & 16)) continue;
      const s = NET.pstart[e], n = NET.pcount[e];
      for (let k = 0; k + 1 < n; k++) { const a = (s + k) * 3, b = a + 3; if (Math.max(P[a], P[b]) < x0 - 20 || Math.min(P[a], P[b]) > x1 + 20 || Math.max(P[a + 2], P[b + 2]) < z0 - 20 || Math.min(P[a + 2], P[b + 2]) > z1 + 20) continue; keep.push([P[a], P[a + 2], P[b], P[b + 2], NET.width[e] / 2 + 0.3]); }
    }
  }
  NET.keepSeg = keep;
}
// a segment's corridor as a convex quad (world x, z), its ends carried on by `ext`, with its bounding box
function corridorQuad(ax, az, bx, bz, hw, ext) {
  const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, nx = -uz * hw, nz = ux * hw;
  const a0 = [ax - ux * ext, az - uz * ext], b0 = [bx + ux * ext, bz + uz * ext];
  const pts = [[a0[0] + nx, a0[1] + nz], [b0[0] + nx, b0[1] + nz], [b0[0] - nx, b0[1] - nz], [a0[0] - nx, a0[1] - nz]];
  return { pts, x0: Math.min(...pts.map(p => p[0])), x1: Math.max(...pts.map(p => p[0])), z0: Math.min(...pts.map(p => p[1])), z1: Math.max(...pts.map(p => p[1])) };
}
// keep a*x + b*z + c >= 0 of a convex polygon
function clipPoly(poly, a, b, c) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], dp = a * p[0] + b * p[1] + c, dq = a * q[0] + b * q[1] + c;
    if (dp >= 0) out.push(p);
    if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}
const polyArea = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
// the pieces of a convex polygon (tile coordinates) outside the given quads (world coordinates), keeping a
// piece inside one where keep(x, z) says so; null when no quad touches it
function cutOut(poly, quads, ox, oz, keep = null) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of poly) { x0 = Math.min(x0, p[0] + ox); x1 = Math.max(x1, p[0] + ox); z0 = Math.min(z0, p[1] + oz); z1 = Math.max(z1, p[1] + oz); }
  let pieces = null;
  for (const q of quads) {
    if (q.x1 < x0 || q.x0 > x1 || q.z1 < z0 || q.z0 > z1) continue;
    if (!pieces) pieces = [poly];
    const Q = q.pts.map(p => [p[0] - ox, p[1] - oz]), gx = (Q[0][0] + Q[2][0]) / 2, gz = (Q[0][1] + Q[2][1]) / 2, next = [];
    for (const piece of pieces) {
      let rest = piece;
      for (let i = 0; i < 4 && rest.length > 2; i++) {
        const A0 = Q[i], B0 = Q[(i + 1) % 4];
        let a = -(B0[1] - A0[1]), b = B0[0] - A0[0];
        if (a * (gx - A0[0]) + b * (gz - A0[1]) < 0) { a = -a; b = -b; }   // inward
        const c = -(a * A0[0] + b * A0[1]);
        const outside = clipPoly(rest, -a, -b, -c);
        if (outside.length > 2 && polyArea(outside) > 1e-4) next.push(outside);
        rest = clipPoly(rest, a, b, c);
      }
      if (rest.length > 2 && keep) { const cx = rest.reduce((s, p) => s + p[0], 0) / rest.length, cz = rest.reduce((s, p) => s + p[1], 0) / rest.length; if (keep(cx + ox, cz + oz)) next.push(rest); }
    }
    pieces = next;
  }
  return pieces;
}
const keepRoad = (x, z) => { for (const [ax, az, bx, bz, r] of NET.keepSeg || []) { const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1e-6, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)); if (Math.hypot(ax + vx * t - x, az + vz * t - z) < r) return true; } return false; };
// ...and their footways
const keepPave = (x, z) => { for (const [ax, az, bx, bz, r] of NET.keepSeg || []) { const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1e-6, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)); if (Math.hypot(ax + vx * t - x, az + vz * t - z) < r + 3.2) return true; } return false; };
const inQuads = (quads, x, z) => quads.some(q => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 && insideRing(q.pts, x, z));

// ------------------------------------------------------------------ carriageways (network): nothing stands in one
// The tile's road polygons are the pipeline's buffer of each way; the network's centrelines and widths are the
// carriageway traffic and the player actually drive (and where roadProfile.js moved a road, the only one). A lamp
// post, tree, bin, bench, wall, fence, hedge or parked car is kept out of both, at the road's level (what stands on
// the ground under a flyover is not in its way).
// The carriageway a circle of radius r at (x, z) (world, height y or null for any level) reaches into by more than
// `margin` past its kerb line: { px, pz, d, hw, vx, vz } (nearest centreline point, distance, half width,
// direction), or null.
function carriagewayHit(x, z, y, r = 0, margin = 0.15) {
  const R = NET && NET.supportRoads; if (!R) return null;
  const k = Math.floor(x / 32) * 65536 + Math.floor(z / 32), C = R.seg;
  let best = null;
  for (const id of R.grid.get(k) || []) {
    const o = id * 7, ax = C[o], az = C[o + 2], vx = C[o + 3] - ax, vz = C[o + 5] - az, L2 = vx * vx + vz * vz || 1e-6;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2));
    const px = ax + vx * t, pz = az + vz * t, d = Math.hypot(px - x, pz - z), hw = C[o + 6];
    if (d - r >= hw - margin) continue;
    if (y != null && Math.abs(C[o + 1] + (C[o + 4] - C[o + 1]) * t - y) > 2.5) continue;
    if (!best || d - hw < best.d - best.hw) best = { px, pz, d, hw, vx, vz };
  }
  return best;
}
const inCarriageway = (x, z, y, r = 0, margin = 0.15) => !!carriagewayHit(x, z, y, r, margin);
// the nearest spot just behind the kerb of every carriageway a circle at (x, z) reaches into (world), or null when
// pushing it out of one road pushes it into another
function outOfCarriageway(x, z, y, r = 0, margin = 0.15, gap = 0.3) {
  for (let it = 0; it < 4; it++) {
    const q = carriagewayHit(x, z, y, r, margin); if (!q) return [x, z];
    let ux = x - q.px, uz = z - q.pz, l = Math.hypot(ux, uz);
    if (l < 1e-3) { const L = Math.hypot(q.vx, q.vz) || 1; ux = q.vz / L; uz = -q.vx / L; l = 1; }
    const D = q.hw - margin + r + gap;
    x = q.px + ux / l * D; z = q.pz + uz / l * D;
  }
  return carriagewayHit(x, z, y, r, margin) ? null : [x, z];
}

// ------------------------------------------------------------------ barriers (roadDetail.js)
// kind 0: concrete step barrier on a motorway's central reservation; 2: double-sided steel fence on a dual
// carriageway's; 1: steel fence along a verge on a high embankment. Segments are drawn by the tile that
// holds their midpoint.
function initBarriers(flat) {
  NET.bar = null;
  if (!flat || !flat.length) return;
  const seg = [], grid = new Map();
  for (let i = 0; i < flat.length;) {
    const n = flat[i], kind = flat[i + 1]; i += 2;
    for (let k = 0; k + 1 < n; k++) {
      const a = i + k * 3, b = a + 3, id = seg.length / 7;
      seg.push(flat[a], flat[a + 1], flat[a + 2], flat[b], flat[b + 1], flat[b + 2], kind);
      const key = Math.floor((flat[a] + flat[b]) / 2 / TILE) * 65536 + Math.floor((flat[a + 2] + flat[b + 2]) / 2 / TILE);
      let l = grid.get(key); if (!l) grid.set(key, l = []); l.push(id);
    }
    i += n * 3;
  }
  NET.bar = { seg: new Float32Array(seg), grid };
}
function buildBarriers(S, ix, iz, ox, oz) {
  const B = NET && NET.bar; if (!B) return;
  const ids = B.grid.get(ix * 65536 + iz); if (!ids) return;
  const g = B.seg;
  for (const id of ids) {
    const o = id * 7, kind = g[o + 6];
    const a = [g[o] - ox, g[o + 1], g[o + 2] - oz], b = [g[o + 3] - ox, g[o + 4], g[o + 5] - oz];
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); if (l < 0.05) continue;
    const nx = -dz / l, nz = dx / l;
    const at = (p, off, h) => [p[0] + nx * off, p[1] + h, p[2] + nz * off];
    if (kind === 0) {
      // concrete step barrier: 0.9 m, a 60 mm step then a sloped face, both sides (struct 0 = concrete)
      const prof = [[0.3, -0.3], [0.3, 0.06], [0.24, 0.16], [0.1, 0.9]];
      for (const sd of [1, -1]) for (let q = 0; q + 1 < prof.length; q++) {
        const [w0, h0] = prof[q], [w1, h1] = prof[q + 1];
        quad(S, at(a, sd * w0, h0), at(b, sd * w0, h0), at(b, sd * w1, h1), at(a, sd * w1, h1), [nx * sd, (w0 - w1) * 2, nz * sd], [[0, h0], [l, h0], [l, h1], [0, h1]], [0]);
      }
      quad(S, at(a, 0.1, 0.9), at(b, 0.1, 0.9), at(b, -0.1, 0.9), at(a, -0.1, 0.9), [0, 1, 0], null, [0]);
    } else {
      // tensioned corrugated steel beam on Z posts every 3.2 m (struct 6 = galvanised steel)
      const faces = kind === 2 ? [1, -1] : [1, -1];
      for (const sd of faces) {
        quad(S, at(a, sd * 0.09, 0.45), at(b, sd * 0.09, 0.45), at(b, sd * 0.09, 0.76), at(a, sd * 0.09, 0.76), [nx * sd, 0, nz * sd], [[0, 0], [l, 0], [l, 0.31], [0, 0.31]], [6]);
        quad(S, at(a, sd * 0.09, 0.6), at(b, sd * 0.09, 0.6), at(b, sd * 0.13, 0.6), at(a, sd * 0.13, 0.6), [0, 1, 0], null, [6]);
      }
      quad(S, at(a, 0.09, 0.76), at(b, 0.09, 0.76), at(b, -0.09, 0.76), at(a, -0.09, 0.76), [0, 1, 0], null, [6]);
      const ang = Math.atan2(dz, dx);
      for (let sv = 1.6; sv < l; sv += 3.2) { const t = sv / l; box(S, a[0] + dx * t, a[1] + (b[1] - a[1]) * t - 0.4, a[2] + dz * t, ang, 0.06, 0.56, 0.05, 6); }
    }
  }
}

// ------------------------------------------------------------------ embankments
// Roads that climb to a bridge (net.rise, from roadProfile.js) get the ground built up under them: level
// with the road across the carriageway and pavements, then falling away at 1:1.7. The fill stops dead at
// a bridge end (the abutment) and never covers another road, pavement, railway, water or a building.
const EMB_CELL = 64, EMB_SLOPE = 0.52, EMB_REC = 11;
function initEmbankments(m) {
  NET.emb = null;
  const rise = m.rise, ea = m.ea, eb = m.eb;
  if (!rise || !ea) return;
  const brNode = new Set();
  for (let e = 0; e < m.flags.length; e++) if (m.flags[e] & 4) { brNode.add(ea[e]); brNode.add(eb[e]); }
  const seg = [], grid = new Map(), P = m.pts;
  for (let e = 0; e < m.flags.length; e++) {
    if (m.flags[e] & 12) continue;   // decks and tunnels
    const s = m.pstart[e], c = m.pcount[e];
    const cn = m.classes[m.cls[e]], walk = !NET.driveCls.has(m.cls[e]);
    const pw = m.pav[e] ? (/primary|secondary|trunk/.test(cn) ? 2.8 : 2.2) : 0.6;
    const hw = m.width[e] / 2 + (walk ? 0.65 : pw + 0.7);
    for (let k = 0; k + 1 < c; k++) {
      // next to a bridge the ground falls away under the deck, whatever the road was lifted by: always fill
      const capA = k === 0 && brNode.has(ea[e]), capB = k + 2 === c && brNode.has(eb[e]);
      const r = Math.max(rise[s + k], rise[s + k + 1], capA || capB ? 4 : 0);
      if (r < 0.06) continue;
      const a = (s + k) * 3, b = a + 3, id = seg.length / EMB_REC;
      seg.push(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], hw, capA ? 1 : 0, capB ? 1 : 0, r, walk ? 0 : m.width[e]);
      const R = hw + r / EMB_SLOPE + 1;
      for (let cx = Math.floor((Math.min(P[a], P[b]) - R) / EMB_CELL); cx <= Math.floor((Math.max(P[a], P[b]) + R) / EMB_CELL); cx++)
        for (let cz = Math.floor((Math.min(P[a + 2], P[b + 2]) - R) / EMB_CELL); cz <= Math.floor((Math.max(P[a + 2], P[b + 2]) + R) / EMB_CELL); cz++) {
          const key = cx * 65536 + cz; let l = grid.get(key); if (!l) grid.set(key, l = []); l.push(id);
        }
    }
  }
  if (seg.length) NET.emb = { seg: new Float32Array(seg), grid };
}
function embank(H, ox, oz, lcAt, edges = []) {
  const E = NET && NET.emb; if (!E) return;
  // carriageways of roads that are not raised (the road under a bridge, a slip road beside a ramp): a fill
  // that would bury one is left out there
  const low = [];
  for (const e of edges) {
    if (!NET.driveCls.has(NET.cls[e]) || (NET.flags[e] & 12)) continue;
    const s = NET.pstart[e], c = NET.pcount[e], P = NET.pts;
    for (let k = 0; k + 1 < c; k++) {
      if (Math.max(NET.rise[s + k], NET.rise[s + k + 1]) >= 0.06) continue;
      // (one grid step beyond its edge: the ground between grid points is interpolated)
      low.push(P[(s + k) * 3] - ox, P[(s + k) * 3 + 2] - oz, P[(s + k + 1) * 3] - ox, P[(s + k + 1) * 3 + 2] - oz, NET.width[e] / 2 + STEP, Math.max(P[(s + k) * 3 + 1], P[(s + k + 1) * 3 + 1]));
    }
  }
  const underLowRoad = (x, z, target) => {
    for (let q = 0; q < low.length; q += 6) {
      if (low[q + 5] + 0.15 > target) continue;
      const ax = low[q], az = low[q + 1], vx = low[q + 2] - ax, vz = low[q + 3] - az, L2 = vx * vx + vz * vz || 1e-6;
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2));
      if (Math.hypot(ax + vx * t - x, az + vz * t - z) < low[q + 4]) return true;
    }
    return false;
  };
  const ids = new Set();
  for (let cx = Math.floor(ox / EMB_CELL); cx <= Math.floor((ox + TILE) / EMB_CELL); cx++)
    for (let cz = Math.floor(oz / EMB_CELL); cz <= Math.floor((oz + TILE) / EMB_CELL); cz++)
      for (const id of E.grid.get(cx * 65536 + cz) || []) ids.add(id);
  const S = E.seg;
  for (const id of ids) {
    const o = id * EMB_REC;
    const ax = S[o] - ox, ay = S[o + 1], az = S[o + 2] - oz, bx = S[o + 3] - ox, by = S[o + 4], bz = S[o + 5] - oz;
    const hw = S[o + 6], capA = S[o + 7], capB = S[o + 8], R = hw + S[o + 9] / EMB_SLOPE + 1;
    const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1e-6;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R) / STEP)), i1 = Math.min(NT - 1, Math.ceil((Math.max(ax, bx) + R) / STEP));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - R) / STEP)), j1 = Math.min(NT - 1, Math.ceil((Math.max(az, bz) + R) / STEP));
    const segL = Math.sqrt(L2);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * STEP, z = j * STEP;
      let t = ((x - ax) * vx + (z - az) * vz) / L2, beyond = 0;
      // at an abutment the fill runs on under the deck for one grid step as a smooth spill slope, so the
      // road surface doesn't sag into the gap before the deck (never over a road, railway or water)
      if (t < 0) { if (capA) { beyond = -t * segL; if (beyond > STEP + 0.8) continue; } t = 0; }
      else if (t > 1) { if (capB) { beyond = (t - 1) * segL; if (beyond > STEP + 0.8) continue; } t = 1; }
      const d = Math.hypot(x - ax - vx * t, z - az - vz * t);
      if (d > R) continue;
      const target = ay + (by - ay) * t - 0.05 - Math.max(0, d - hw) * EMB_SLOPE - beyond * 0.45, k = j * NT + i;
      if (target <= H[k]) continue;
      if (beyond > 0) { const cc = lcAt(x, z); if (cc === 1 || cc === 3 || cc === 4 || cc === 9) continue; }
      // (grid points on the tile edge are shared with the neighbour, which can't see this land cover: both
      // tiles must agree on them, so the land-cover test is left out there)
      const edge = i === 0 || j === 0 || i === NT - 1 || j === NT - 1, c = edge ? 0 : lcAt(x, z);
      if (c === 3 || (d > hw && (c === 1 || c === 2 || c === 4 || c === 8 || c === 9 || c === 10 || c === 12))) continue;
      if (underLowRoad(x, z, target)) continue;
      H[k] = target;
    }
  }
}

// ------------------------------------------------------------------ cuttings
// Where the ground stands above a road that runs on it (a road in a cutting narrower than the 4 m terrain
// grid can hold, the dip under a bridge, the island between two spans of a bridge), the carriageway and a
// metre and a half either side are cut down to the road, with 1:1 side slopes beyond, so the drawn road, its
// markings and the traffic on it agree. A road beside a higher one (a slip road climbing out of a cutting)
// never cuts into the ground that carries the higher road, nor into the ground under a railway line. Built
// from every road in the network, so the two tiles that share an edge cut it alike.
const CUT_REC = 9, CUT_FULL = 1.5, CUT_SLOPE = 1, CUT_BAND = 6, CUT_CELL = 32;
function initCuttings(m) {
  NET.cut = null;
  const seg = [], grid = new Map(), P = m.pts;
  for (let e = 0; e < m.flags.length; e++) {
    if ((m.flags[e] & 12) || !NET.driveCls.has(m.cls[e])) continue;   // decks and tunnels
    const s = m.pstart[e], c = m.pcount[e], hw = m.width[e] / 2;
    for (let k = 0; k + 1 < c; k++) {
      const a = (s + k) * 3, b = a + 3, id = seg.length / CUT_REC, R = hw + CUT_BAND;
      seg.push(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], hw, e, s + k);
      for (let cx = Math.floor((Math.min(P[a], P[b]) - R) / CUT_CELL); cx <= Math.floor((Math.max(P[a], P[b]) + R) / CUT_CELL); cx++)
        for (let cz = Math.floor((Math.min(P[a + 2], P[b + 2]) - R) / CUT_CELL); cz <= Math.floor((Math.max(P[a + 2], P[b + 2]) + R) / CUT_CELL); cz++) {
          const key = cx * 65536 + cz; let l = grid.get(key); if (!l) grid.set(key, l = []); l.push(id);
        }
    }
  }
  if (seg.length) NET.cut = { seg: new Float32Array(seg), grid };
  // road decks: the ground under one never rises through it (an abutment's fill running on under the first
  // span, a LiDAR hump left under a low bridge)
  NET.deckCut = null;
  const dseg = [], dgrid = new Map();
  for (let e = 0; e < m.flags.length; e++) {
    if ((m.flags[e] & 12) !== 4 || !NET.driveCls.has(m.cls[e])) continue;
    const s = m.pstart[e], c = m.pcount[e], hw = m.width[e] / 2;
    for (let k = 0; k + 1 < c; k++) {
      const a = (s + k) * 3, b = a + 3, id = dseg.length / 8, R = hw + 2;
      dseg.push(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], hw, (k === 0 ? 1 : 0) | (k + 2 === c ? 2 : 0));
      for (let cx = Math.floor((Math.min(P[a], P[b]) - R) / CUT_CELL); cx <= Math.floor((Math.max(P[a], P[b]) + R) / CUT_CELL); cx++)
        for (let cz = Math.floor((Math.min(P[a + 2], P[b + 2]) - R) / CUT_CELL); cz <= Math.floor((Math.max(P[a + 2], P[b + 2]) + R) / CUT_CELL); cz++) {
          const key = cx * 65536 + cz; let l = dgrid.get(key); if (!l) dgrid.set(key, l = []); l.push(id);
        }
    }
  }
  if (dseg.length) NET.deckCut = { seg: new Float32Array(dseg), grid: dgrid };
}
const DECK_CLEAR = 0.35;
// Every driveable centreline, bridges included, so the drawn carriageway can follow the road profile
// instead of the 4 m terrain grid (that grid is what put a diagonal crease across the lanes).
function initProfile(m) {
  const seg = [], grid = new Map(), P = m.pts, CELL = 32;
  for (let e = 0; e < m.flags.length; e++) {
    if ((m.flags[e] & 8) || !NET.driveCls.has(m.cls[e])) continue;
    const s = m.pstart[e], c = m.pcount[e], hw = m.width[e] / 2;
    for (let k = 0; k + 1 < c; k++) {
      const a = (s + k) * 3, b = a + 3, id = seg.length / 8, R = hw + 6;
      seg.push(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], hw, m.flags[e]);
      for (let cx = Math.floor((Math.min(P[a], P[b]) - R) / CELL); cx <= Math.floor((Math.max(P[a], P[b]) + R) / CELL); cx++)
        for (let cz = Math.floor((Math.min(P[a + 2], P[b + 2]) - R) / CELL); cz <= Math.floor((Math.max(P[a + 2], P[b + 2]) + R) / CELL); cz++) {
          const key = cx * 65536 + cz; let l = grid.get(key); if (!l) grid.set(key, l = []); l.push(id);
        }
    }
  }
  NET.profile = seg.length ? { seg: new Float32Array(seg), grid } : null;
  // (v1.2) the mapped footpaths, pedestrian streets, cycleways and steps on the ground (not bridges or tunnels): a
  // path's paving lies level across its width at the line's height, rather than on the lumpy 4 m terrain grid
  const wseg = [], wgrid = new Map(), walkRe = /^(footway|path|pedestrian|steps|cycleway|bridleway|corridor)$/;
  for (let e = 0; e < m.flags.length; e++) {
    if ((m.flags[e] & 12) || NET.driveCls.has(m.cls[e]) || !walkRe.test(m.classes[m.cls[e]])) continue;
    const s = m.pstart[e], c = m.pcount[e], hw = Math.min(2.5, m.width[e] / 2);
    // Replace isolated survey spikes on short runs. Keep stairs, junction
    // endpoints and sustained hill grades at their mapped elevations.
    const heights = new Float32Array(c);
    for (let k = 0; k < c; k++) {
      const i = (s + k) * 3, y = P[i + 1];
      heights[k] = y;
      if (!k || k + 1 === c || m.classes[m.cls[e]] === 'steps') continue;
      const before = Math.hypot(P[i] - P[i-3], P[i+2] - P[i-1]);
      const after = Math.hypot(P[i+3] - P[i], P[i+5] - P[i+2]);
      const left = P[i-2], right = P[i+4], span = before + after;
      if (span > 16 || span < 0.1 || Math.abs(right-left) > 0.25*span) continue;
      if ((y-left)*(y-right) > 0 && Math.min(Math.abs(y-left), Math.abs(y-right)) > 0.25)
        heights[k] = left + (right-left) * before/span;
    }
    for (let k = 0; k + 1 < c; k++) {
      const a = (s + k) * 3, b = a + 3, id = wseg.length / 8;
      wseg.push(P[a], heights[k], P[a + 2], P[b], heights[k + 1], P[b + 2], hw, 0);
      for (let cx = Math.floor((Math.min(P[a], P[b]) - 6) / CELL); cx <= Math.floor((Math.max(P[a], P[b]) + 6) / CELL); cx++)
        for (let cz = Math.floor((Math.min(P[a + 2], P[b + 2]) - 6) / CELL); cz <= Math.floor((Math.max(P[a + 2], P[b + 2]) + 6) / CELL); cz++) {
          const key = cx * 65536 + cz; let l = wgrid.get(key); if (!l) wgrid.set(key, l = []); l.push(id);
        }
    }
  }
  NET.walkLines = wseg.length ? { seg: new Float32Array(wseg), grid: wgrid } : null;
}
// Nearest ground carriageway and nearest bridge, kept apart. A road under a span keeps the ground
// line; the bridge's own polygon is left out and the deck ribbon draws the span.
// Ranked by kerb clearance (d - hw) rather than centreline distance so wide carriageways win over
// narrow side tracks, with multi-level refY disambiguation and smooth same-level junction blending.
const _pY = new Float64Array(64), _pS = new Float64Array(64);
function profileAt(wx, wz, refY = null) {
  const R = NET && NET.profile; if (!R) return null;
  const S = R.seg, cx = Math.floor(wx / 32), cz = Math.floor(wz / 32);
  let gScore = 1e9, gY = 0, gD = 0, gHw = 0, gEdgeD = 0, gN = 0;
  let bScore = 1e9, bY = 0, bD = 0, bHw = 0, bEdgeD = 0;
  for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iz = cz - 1; iz <= cz + 1; iz++) {
    const ids = R.grid.get(ix * 65536 + iz); if (!ids) continue;
    for (let n = 0; n < ids.length; n++) {
      const o = ids[n] * 8, ax = S[o], az = S[o + 2], vx = S[o + 3] - ax, vz = S[o + 5] - az;
      const L2 = vx * vx + vz * vz || 1e-6;
      let t = ((wx - ax) * vx + (wz - az) * vz) / L2; if (t < -0.08 || t > 1.08) continue;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const dx = ax + vx * t - wx, dz = az + vz * t - wz;
      const hw = S[o + 6], maxR = hw + 4.5;
      const d2 = dx * dx + dz * dz;
      if (d2 > maxR * maxR) continue;
      const d = Math.sqrt(d2), edgeD = d - hw;
      const y = S[o + 1] + (S[o + 4] - S[o + 1]) * t;
      let score = edgeD;
      if (refY !== null && edgeD > 0.25 && Math.abs(y - refY) > 1.8) score += 4.0;
      if (S[o + 7] & 4) {
        if (score < bScore) { bScore = score; bY = y; bD = d; bHw = hw; bEdgeD = edgeD; }
      } else {
        if (gN < 64) { _pY[gN] = y; _pS[gN] = score; gN++; }
        if (score < gScore) { gScore = score; gY = y; gD = d; gHw = hw; gEdgeD = edgeD; }
      }
    }
  }
  let ground = null;
  if (gScore < 1e9) {
    let outY = gY;
    if (gN > 1) {
      // Smoothly blend intersecting/adjacent roads on the same elevation level at junctions and corners
      let wy = 0, ws = 0;
      for (let i = 0; i < gN; i++) {
        const rs = _pS[i], ry = _pY[i];
        if (rs > gScore + 0.9 || Math.abs(ry - gY) > 1.2) continue;
        const w = 1 / (Math.max(0, rs - gScore) + 0.25);
        wy += ry * w; ws += w;
      }
      if (ws > 0) outY = wy / ws;
    }
    ground = { y: outY, d: gD, hw: gHw, edgeD: gEdgeD };
  }
  const bridge = bScore < 1e9 ? { y: bY, d: bD, hw: bHw, edgeD: bEdgeD } : null;
  return ground || bridge ? { ground, bridge } : null;
}
// Deterministic off-road height for pavements, kerbs, paths, street furniture, and tactile crossings.
// (v1.2) Every ground carriageway within 12 m has a say, weighted by how near its kerb is, so where two roads at different heights share a pavement it slopes evenly between them
// instead of stepping at the half-way line. The pavement keeps the kerb's height for its first 2.6 m (a pavement's
// width) and then eases back to the ground at 1 in 4 or gentler. The old rule followed the road only while it was
// within 1.65 m of the ground under the pavement and dropped to the ground beyond: on a cross-slope (Alpine
// Street, King's Road, Forbury Road) a pavement flipped between the two every metre or two, in ledges up to 1.5 m.
// A pavement well clear of a road more than 3.5-5 m above or below it is its own level (under a ramp's wall).
const _fStamp0 = { a: null, n: 0 }, _fStamp1 = { a: null, n: 0 };
function walkProfile(wx, wz, reach = 12, R = NET && NET.profile, _wStamp = _fStamp0) {
  if (!R) return null;
  const S = R.seg, nseg = S.length / 8;
  if (!_wStamp.a || _wStamp.a.length < nseg) _wStamp.a = new Uint32Array(nseg);
  const st = _wStamp.a, stamp = ++_wStamp.n; if (stamp === 0xffffffff) { st.fill(0); _wStamp.n = 1; }
  const cx = Math.floor(wx / 32), cz = Math.floor(wz / 32);
  let n = 0, minEd = Infinity;
  for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iz = cz - 1; iz <= cz + 1; iz++) {
    const ids = R.grid.get(ix * 65536 + iz); if (!ids) continue;
    for (let q = 0; q < ids.length; q++) {
      const id = ids[q]; if (st[id] === stamp) continue; st[id] = stamp;
      const o = id * 8; if (S[o + 7] & 4) continue;            // bridge decks are their own level
      const ax = S[o], az = S[o + 2], vx = S[o + 3] - ax, vz = S[o + 5] - az, L2 = vx * vx + vz * vz || 1e-6;
      const t = Math.max(0, Math.min(1, ((wx - ax) * vx + (wz - az) * vz) / L2));
      const ed = Math.hypot(ax + vx * t - wx, az + vz * t - wz) - S[o + 6];
      if (ed > reach || n >= 64) continue;
      _pY[n] = S[o + 1] + (S[o + 4] - S[o + 1]) * t; _pS[n] = ed; n++;
      if (ed < minEd) minEd = ed;
    }
  }
  if (!n) return null;
  let wy = 0, ws = 0;
  // inverse-cube of the kerb distance: the kerb beside you all but decides it (14 cm of a 3 m difference at a
  // pavement's back edge with the other road 8 m off), and between two roads the change is spread over the gap
  for (let i = 0; i < n; i++) { const d = Math.max(0, _pS[i]) + 0.4, w = 1 / (d * d * d); wy += _pY[i] * w; ws += w; }
  return { y: wy / ws, ed: Math.max(0, minEd) };
}
const smooth01 = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function paveHeight(x, z, ox, oz, hAt, lift = 0.17, checkRail = true) {
  let base = hAt(x, z) + lift;
  // a mapped footpath's own level stands in for the ground over its width and a little beyond (3 m easing out)
  const f = walkProfile(x + ox, z + oz, 6, NET && NET.walkLines, _fStamp1);
  if (f) base += (f.y + lift - base) * (1 - smooth01(0.4, 3.4, f.ed)) * (1 - smooth01(3.5, 6, Math.abs(f.y + lift - base)));
  const w = walkProfile(x + ox, z + oz);
  if (!w) return base;
  let target = w.y + lift;
  // Never pull a pavement down beneath an adjacent railway embankment that carveUnderRoads preserves (the ground
  // within 5.2 m of the line stays up): within 6 m of the line it eases to the bank's own height instead (v1.2: it
  // used to jump there, a 1-2 m ledge along Caversham Road)
  let railHold = 0;
  if (checkRail && target < base) {
    const ry = railY(x + ox, z + oz, 8.0);
    if (ry != null && ry > target + 1.2) railHold = 1 - smooth01(5.5, 8, railY.d);
  }
  const ad = Math.abs(target - base), FLAT = 2.6, blend = Math.min(9.4, Math.max(2.4, ad * 4));
  let keep = (1 - railHold) * (1 - smooth01(FLAT, FLAT + blend, w.ed)) * (1 - smooth01(3.5, 5, ad) * smooth01(0.3, 1, w.ed));
  // (v1.2.2) on a mapped path of its own, clear of the kerb, at a level of its own (a cycleway under a raised trunk
  // road): the path keeps its line's level across its width rather than being pulled up the road's bank and tilted
  if (f && w.ed > 2.5) keep *= 1 - (1 - smooth01(0.6, 2.0, f.ed)) * smooth01(0.8, 1.6, Math.abs(f.y - w.y)) * smooth01(2.5, 4.5, w.ed);
  return base + (target - base) * keep;
}
function cut(H, ox, oz, lcAt, A) {
  const C = NET && NET.cut; if (!C) return { floor: null, low: null, near: null };
  const H0 = H.slice();
  const ids = new Set();
  for (let cx = Math.floor(ox / CUT_CELL); cx <= Math.floor((ox + TILE) / CUT_CELL); cx++)
    for (let cz = Math.floor(oz / CUT_CELL); cz <= Math.floor((oz + TILE) / CUT_CELL); cz++)
      for (const id of C.grid.get(cx * 65536 + cz) || []) ids.add(id);
  // per grid point: the lowest the roads around it want the ground (low); the highest road whose drawn
  // surface it holds up, being within a grid step of its carriageway (floor); and whether it lies on a
  // carriageway at all (on)
  const low = new Float32Array(NT * NT).fill(Infinity), floor = new Float32Array(NT * NT).fill(-Infinity), on = new Uint8Array(NT * NT);
  const near = new Float32Array(NT * NT).fill(Infinity);   // the lowest road within a grid step of its carriageway
  const onY = new Float32Array(NT * NT).fill(Infinity);    // the lowest road whose carriageway it lies on
  // (v0.59) how far beyond its kerb the floor road is, and the nearest kerb of a road well below that floor
  const floorD = new Float32Array(NT * NT).fill(Infinity), lowD = new Float32Array(NT * NT).fill(Infinity), lowY = new Float32Array(NT * NT).fill(Infinity);
  const S = C.seg;
  // a point on a road's carriageway or within a step of it, where the railway passes well above that road (a bridge)
  const underRail = k => { const y = on[k] ? onY[k] : floor[k]; if (y === -Infinity) return false; const ry = railY((k % NT) * STEP + ox, Math.floor(k / NT) * STEP + oz, 8); return ry != null && ry > y + 3; };
  for (const id of ids) {
    const o = id * CUT_REC, ax = S[o] - ox, ay = S[o + 1], az = S[o + 2] - oz, bx = S[o + 3] - ox, by = S[o + 4], bz = S[o + 5] - oz, hw = S[o + 6];
    const R = hw + CUT_BAND, vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1e-6;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R) / STEP)), i1 = Math.min(NT - 1, Math.ceil((Math.max(ax, bx) + R) / STEP));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - R) / STEP)), j1 = Math.min(NT - 1, Math.ceil((Math.max(az, bz) + R) / STEP));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * STEP, z = j * STEP, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2));
      const d = Math.hypot(x - ax - vx * t, z - az - vz * t); if (d > R) continue;
      const y = ay + (by - ay) * t - 0.06, k = j * NT + i;
      const want = y + Math.max(0, d - hw - CUT_FULL) * CUT_SLOPE;
      if (want < low[k]) low[k] = want;
      if (d <= hw + STEP && y > floor[k]) { floor[k] = y; floorD[k] = d - hw; }
      if (d <= hw + STEP && d - hw < lowD[k]) { lowD[k] = d - hw; lowY[k] = y; }
      if (d <= hw + STEP && y < near[k]) near[k] = y;
      if (d <= hw) { on[k] = 1; if (y < onY[k]) onY[k] = y; }
    }
  }
  for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
    // a point on a carriageway is held no higher than that road, though a higher one passes within a step of it
    // (v0.59) off the carriageways, between a road in a cutting and one at street level beside it (the Inner
    // Distribution Road, a retaining wall between them), the nearer kerb wins: the lower road's verge is no longer
    // held up to the upper road's level, which buried its edge
    const k = j * NT + i, lowerNearer = !on[k] && lowY[k] < floor[k] - 0.8 && (lowD[k] < floorD[k] - 0.5 || (lowD[k] <= 2.2 && lowD[k] < floorD[k]));
    const want = on[k] ? Math.min(Math.max(low[k], floor[k]), onY[k]) : lowerNearer ? Math.max(low[k], lowY[k]) : Math.max(low[k], floor[k]);
    if (!(want < H[k])) continue;
    // off the carriageway the cut stops at buildings, water and the railway (land cover is left out on the
    // tile edge, which the neighbour shares but can't see)
    const edge = i === 0 || j === 0 || i === NT - 1 || j === NT - 1;
    // (a building's edge within a grid step of the kerb gives way: the road's own ground is drawn from it)
    // (v0.59: a road's verge under a railway bridge is cut although its land cover is the railway's)
    if (!on[k]) { const c = edge ? 0 : lcAt(i * STEP, j * STEP); if ((c === 3 && floor[k] === -Infinity) || c === 4 || (c === 9 && !underRail(k))) continue; }
    H[k] = want;
  }
  // under a road deck the ground stays a little below it (DECK_CLEAR), within its width and a metre either side
  const D = NET.deckCut;
  if (D) {
    const dids = new Set();
    for (let cx = Math.floor(ox / CUT_CELL); cx <= Math.floor((ox + TILE) / CUT_CELL); cx++)
      for (let cz = Math.floor(oz / CUT_CELL); cz <= Math.floor((oz + TILE) / CUT_CELL); cz++)
        for (const id of D.grid.get(cx * 65536 + cz) || []) dids.add(id);
    const Q = D.seg;
    for (const id of dids) {
      const o = id * 8, ax = Q[o] - ox, ay = Q[o + 1], az = Q[o + 2] - oz, bx = Q[o + 3] - ox, by = Q[o + 4], bz = Q[o + 5] - oz, hw = Q[o + 6], ends = Q[o + 7];
      const R = hw + 1, vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1e-6;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R) / STEP)), i1 = Math.min(NT - 1, Math.ceil((Math.max(ax, bx) + R) / STEP));
      const j0 = Math.max(0, Math.floor((Math.min(az, bz) - R) / STEP)), j1 = Math.min(NT - 1, Math.ceil((Math.max(az, bz) + R) / STEP));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = i * STEP, z = j * STEP, tu = ((x - ax) * vx + (z - az) * vz) / L2;
        // past the deck's own ends by at most a grid step (the one the ground between them is drawn from), and
        // there only just under the road coming off it
        const L = Math.sqrt(L2), past = tu < 0 && (ends & 1) ? -tu * L : tu > 1 && (ends & 2) ? (tu - 1) * L : 0;
        if (past > STEP) continue;
        const t = Math.max(0, Math.min(1, tu)), d = Math.hypot(x - ax - vx * t, z - az - vz * t); if (d > R) continue;
        const y = ay + (by - ay) * t - (past > 0 ? 0.08 : DECK_CLEAR), k = j * NT + i;
        if (H[k] > y) H[k] = y;
      }
    }
  }
  // the tile's railway lines lie on the ground: every terrain cell a line runs through keeps its ground
  const RC = A.railC; let ci = 0;
  for (const n of A.railN) {
    for (let q = 0; q + 1 < n; q++) {
      const ax = RC[(ci + q) * 2] / 10, az = RC[(ci + q) * 2 + 1] / 10, bx = RC[(ci + q + 1) * 2] / 10, bz = RC[(ci + q + 1) * 2 + 1] / 10;
      const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 1) + 1;
      for (let u = 0; u <= steps; u++) {
        const x = ax + (bx - ax) * u / steps, z = az + (bz - az) * u / steps;
        const i = Math.max(0, Math.min(NT - 2, Math.floor(x / STEP))), j = Math.max(0, Math.min(NT - 2, Math.floor(z / STEP)));
        // (v0.59: not on a carriageway passing under the line, the railway well above it on a bridge)
        for (const k of [j * NT + i, j * NT + i + 1, (j + 1) * NT + i, (j + 1) * NT + i + 1]) {
          if (underRail(k)) continue;
          H[k] = H0[k];
        }
      }
    }
    ci += n;
  }
  return { floor, low, near };
}

// ------------------------------------------------------------------ railway lines the trains run on
// (rail.json): each segment with the reach of its trains either side of the line, the running tracks' offsets
// (trains.js) plus a car's half width and a clearance; nothing a bridge stands on may come within it
const RAIL_REC = 7;
function initRailLines(lines) {
  NET.rail = null;
  const seg = [], grid = new Map();
  for (const L of lines) {
    const p = L.p, n = p.length / 3, off = L.off;
    const reach = v => { if (!off || !off.f) return 2.5; const k = Math.max(0, Math.min(off.f.length - 1, Math.round(v / (off.ds || 20)))); return Math.max(Math.abs(off.f[k] || 0), Math.abs(off.b?.[k] || 0)); };
    let sv = 0;
    for (let i = 0; i + 1 < n; i++) {
      const a = i * 3, b = a + 3, len = Math.hypot(p[b] - p[a], p[b + 2] - p[a + 2]), hw = Math.max(reach(sv), reach(sv + len)) + 2.0, R = hw;
      const id = seg.length / RAIL_REC; seg.push(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], hw);
      for (let cx = Math.floor((Math.min(p[a], p[b]) - R) / CUT_CELL); cx <= Math.floor((Math.max(p[a], p[b]) + R) / CUT_CELL); cx++)
        for (let cz = Math.floor((Math.min(p[a + 2], p[b + 2]) - R) / CUT_CELL); cz <= Math.floor((Math.max(p[a + 2], p[b + 2]) + R) / CUT_CELL); cz++) {
          const key = cx * 65536 + cz; let l = grid.get(key); if (!l) grid.set(key, l = []); l.push(id);
        }
      sv += len;
    }
  }
  if (seg.length) NET.rail = { seg: new Float32Array(seg), grid };
}

// height of the trains' rails (rail.json) at a world point within reach m of a line's centre, or null
function railY(gx, gz, reach) {
  const R = NET && NET.rail; if (!R) return null;
  let best = null, bd = reach; const seen = new Set();
  for (let cx = Math.floor((gx - reach) / CUT_CELL); cx <= Math.floor((gx + reach) / CUT_CELL); cx++) for (let cz = Math.floor((gz - reach) / CUT_CELL); cz <= Math.floor((gz + reach) / CUT_CELL); cz++) for (const id of R.grid.get(cx * 65536 + cz) || []) {
    if (seen.has(id)) continue; seen.add(id);
    const o = id * RAIL_REC, C = R.seg, ax = C[o], az = C[o + 2], vx = C[o + 3] - ax, vz = C[o + 5] - az, L2 = vx * vx + vz * vz || 1e-6;
    const t = Math.max(0, Math.min(1, ((gx - ax) * vx + (gz - az) * vz) / L2)), d = Math.hypot(ax + vx * t - gx, az + vz * t - gz);
    if (d < bd) { bd = d; best = C[o + 1] + (C[o + 4] - C[o + 1]) * t; }
  }
  railY.d = bd;
  return best;
}
// The ground along the lines the trains run (rail.json) is brought to their track bed (the rails 0.32 m above
// it): cut down where it stands over the trains (an embankment the terrain model kept across a cutting), built
// up where they would hang above it, across the trains' reach and with 1:1 slopes beyond. It is never built
// over a road passing under the railway, in water or under a railway bridge's deck, and never cut into the
// ground a road beside the line stands on.
function railBed(H, ox, oz, lcAt, roads, A) {
  const R = NET && NET.rail; if (!R) return;
  const BAND = 8, decks = [];
  { const bm = A.brM, bp = A.brP; let off = 0;
    for (let k = 0; k < bm.length; k += 4) { const n = bm[k], w = bm[k + 1], kind = bm[k + 2]; if (kind === 2) for (let q = 0; q + 1 < n; q++) decks.push(bp[(off + q) * 3], bp[(off + q) * 3 + 2], bp[(off + q + 1) * 3], bp[(off + q + 1) * 3 + 2], w / 2 + 2); off += n; } }
  const underDeck = (x, z) => { for (let q = 0; q < decks.length; q += 5) { const ax = decks[q], az = decks[q + 1], vx = decks[q + 2] - ax, vz = decks[q + 3] - az, L2 = vx * vx + vz * vz || 1e-6, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)); if (Math.hypot(ax + vx * t - x, az + vz * t - z) < decks[q + 4]) return true; } return false; };
  const ids = new Set();
  for (let cx = Math.floor(ox / CUT_CELL); cx <= Math.floor((ox + TILE) / CUT_CELL); cx++)
    for (let cz = Math.floor(oz / CUT_CELL); cz <= Math.floor((oz + TILE) / CUT_CELL); cz++) for (const id of R.grid.get(cx * 65536 + cz) || []) ids.add(id);
  if (!ids.size) return;
  const top = new Float32Array(NT * NT).fill(Infinity), bot = new Float32Array(NT * NT).fill(-Infinity), on = new Uint8Array(NT * NT), C = R.seg;
  const nearY = new Float32Array(NT * NT), nearD = new Float32Array(NT * NT).fill(Infinity);   // the nearest line's bed
  for (const id of ids) {
    const o = id * RAIL_REC, ax = C[o] - ox, ay = C[o + 1] - 0.32, az = C[o + 2] - oz, bx = C[o + 3] - ox, by = C[o + 4] - 0.32, bz = C[o + 5] - oz, hw = Math.max(C[o + 6] - 0.6, 4);   // (v0.59: a bed at least 8 m wide where the trains run on the line itself)
    const Rr = hw + BAND, vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1e-6;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - Rr) / STEP)), i1 = Math.min(NT - 1, Math.ceil((Math.max(ax, bx) + Rr) / STEP));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - Rr) / STEP)), j1 = Math.min(NT - 1, Math.ceil((Math.max(az, bz) + Rr) / STEP));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * STEP, z = j * STEP, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)), d = Math.hypot(x - ax - vx * t, z - az - vz * t);
      if (d > Rr) continue;
      const y = ay + (by - ay) * t, k = j * NT + i, beyond = Math.max(0, d - hw);
      top[k] = Math.min(top[k], y + beyond);
      bot[k] = Math.max(bot[k], y - beyond);
      if (d <= hw) on[k] = 1;
      if (d < nearD[k]) { nearD[k] = d; nearY[k] = y; }
    }
  }
  // (v1.2) a platform, forecourt, pavement or path the map draws as paving, with no track bed within 2 m: it keeps
  // its own level (the platform edge, a wall with a railing) rather than sliding down to the rails at 1:1 (Reading)
  const paved = (x, z) => { const c = lcAt(x, z); if (c !== 2 && c !== 10 && c !== 12) return false; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2], [2, -2], [-2, 2]]) if (lcAt(x + a, z + b) === 9) return false; return true; };
  for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
    const k = j * NT + i, edge = i === 0 || j === 0 || i === NT - 1 || j === NT - 1, x = i * STEP, z = j * STEP;
    if (!edge && paved(x, z)) continue;
    // two lines at different levels within reach of each other (Reading's high-level and low-level lines side by
    // side): on the track the ground is the bed of the line it lies under (a retaining wall between them),
    // rather than always the lower one, which left the upper line hanging in the air
    if (on[k] && bot[k] > top[k] + 0.2 && nearD[k] <= 2.5) {
      const c = edge ? 0 : lcAt(x, z);
      if (c !== 4 && !underDeck(x, z) && !(roads.near && roads.near[k] < nearY[k] - 0.1)) { H[k] = nearY[k]; continue; }
    }
    if (H[k] > top[k] + 0.1) {
      const c = edge || on[k] ? 0 : lcAt(x, z); if (c === 3) continue;
      // (a road well above the line where the trains run crosses it on a bridge, even where the map stops the
      // bridge short of the track: the trains win, and the road is carried on a deck over the gap)
      const f = roads.floor ? roads.floor[k] : -Infinity, v = on[k] && f > top[k] + 1.5 ? top[k] : Math.max(top[k], f);
      if (v < H[k]) H[k] = v;
    } else if (H[k] < bot[k] - 0.1) {
      const c = edge ? 0 : lcAt(x, z);
      if (c === 4 || (!on[k] && c === 3)) continue;
      // a road passes under the railway here, or runs below it within a grid step (its drawn surface rests
      // on this ground): the embankment never builds up over it
      // (v0.59: only a road whose carriageway is within a grid step counts; one a few metres off the line, below
      // it, used to stop the whole embankment through its cut band and left the track hanging)
      if ((roads.near && roads.near[k] < bot[k] - 0.1) || (roads.low && on[k] === 0 && roads.low[k] < bot[k] - 0.1)) continue;
      if (underDeck(x, z)) continue;                          // the trains cross on a bridge
      H[k] = bot[k];
    }
  }
}

// ------------------------------------------------------------------ station platforms
// Stations in a cutting: the ground under each platform and its track (stations.js footprints), and a grid
// step around them, is cut down to the rails, rising beyond at 1:1, so the platform isn't buried in the side
// of the cutting (the 4 m terrain grid would tilt the ground up through its back).
function initPlatforms(flat) {
  NET.plat = [];
  for (let i = 0; i < flat.length;) {
    const n = flat[i++], q = [];
    for (let k = 0; k < n; k++, i += 5) q.push(flat.slice(i, i + 5));
    for (let k = 0; k + 1 < n; k++) {
      const [ax, az, bx, bz, ra] = q[k], [cx, cz, dx, dz, rb] = q[k + 1];
      NET.plat.push({ ring: [[ax, az], [bx, bz], [dx, dz], [cx, cz]], ra, rb, x0: Math.min(ax, bx, cx, dx), x1: Math.max(ax, bx, cx, dx), z0: Math.min(az, bz, cz, dz), z1: Math.max(az, bz, cz, dz) });
    }
  }
}
function cutPlatforms(H, ox, oz, lcAt, floor) {
  const BAND = 10;
  for (const P of NET && NET.plat || []) {
    if (P.x1 + BAND < ox || P.x0 - BAND > ox + TILE || P.z1 + BAND < oz || P.z0 - BAND > oz + TILE) continue;
    const R = P.ring.map(([x, z]) => [x - ox, z - oz]);
    // along the platform: from the a-c side (k) to the b-d side (k + 1) for the rail height
    const mx0 = (R[0][0] + R[1][0]) / 2, mz0 = (R[0][1] + R[1][1]) / 2, mx1 = (R[3][0] + R[2][0]) / 2, mz1 = (R[3][1] + R[2][1]) / 2;
    const ux = mx1 - mx0, uz = mz1 - mz0, L2 = ux * ux + uz * uz || 1e-6;
    const i0 = Math.max(0, Math.floor((P.x0 - ox - BAND) / STEP)), i1 = Math.min(NT - 1, Math.ceil((P.x1 - ox + BAND) / STEP));
    const j0 = Math.max(0, Math.floor((P.z0 - oz - BAND) / STEP)), j1 = Math.min(NT - 1, Math.ceil((P.z1 - oz + BAND) / STEP));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * STEP, z = j * STEP;
      let d = Infinity;
      if (!insideRing(R, x, z)) for (let q = 0; q < 4; q++) {
        const [ax, az] = R[q], [bx, bz] = R[(q + 1) % 4], vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1e-6;
        const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2));
        d = Math.min(d, Math.hypot(ax + vx * t - x, az + vz * t - z));
      } else d = 0;
      if (d > BAND) continue;
      const t = Math.max(0, Math.min(1, ((x - mx0) * ux + (z - mz0) * uz) / L2)), k = j * NT + i;
      // (under the platform and a grid step around it the platform wins: the terrain grid would otherwise
      // tilt the ground up through its back; further out it never cuts into the ground a road stands on,
      // nor under buildings or into water)
      const base = P.ra + (P.rb - P.ra) * t - 0.12 + Math.max(0, d - STEP), want = d > STEP ? Math.max(base, floor ? floor[k] : -Infinity) : base;
      if (!(want < H[k])) continue;
      // (v1.2: nor a paved forecourt, pavement or path: it keeps its level behind a wall and a railing instead of
      // sliding down the side of the cutting at 1:1, as the plaza at Reading station did)
      if (d > STEP) { const edge = i === 0 || j === 0 || i === NT - 1 || j === NT - 1, c = edge ? 0 : lcAt(x, z); if (c === 3 || c === 4 || c === 2 || c === 10 || c === 12) continue; }
      H[k] = want;
    }
  }
}

// ------------------------------------------------------------------ the ground under the roads
// The roads are laid at the network's smoothed heights, on long flat triangles between their polygon's corners; the
// terrain under them was only sunk 25 cm, where the 2 m landcover calls the ground hard. Wherever the surveyed ground
// stood higher than the road between those corners (a dip or a cutting, a bank, a hump the profile smooths over) it
// came up through the tarmac: lumps of grass in the carriageway, roads not drawn full width (v0.61.4: 3,800 points
// over 800 roads, up to 5 m on the Reading IDR). Here every terrain vertex under a road (surfaces 0, road, and 5, deck
// and car park tarmac) is put 25 cm below it, and every vertex within one grid step outside it no higher than the
// road, rising back to its own height across that step, so the verge meets the road as a shoulder instead of a step
// (nor is there a drop to fall off the edge). Ground that is already lower is left; so is the ground over a covered
// road (coveredFrom..coveredTo, in a tunnel or under an overpass). The tile's edge vertices take only the roads
// running over them, which the tile beyond has too, so the seams still meet. H (the heights the main thread reads)
// is lowered by the same amounts.
function carveUnderRoads(G, tp, tn, tstep, coveredFrom, coveredTo, ox, oz) {
  const S = STEP * tstep, P = G.p, X = G.x, nV = P.length / 3, last = tn - 1;
  const want = new Float32Array(tn * tn).fill(Infinity);
  const roadFloor = new Float32Array(tn * tn).fill(-Infinity);
  const roadWant = new Float32Array(tn * tn).fill(Infinity);
  for (let v = 0; v + 2 < nV; v += 3) {
    if (v >= coveredFrom && v < coveredTo) continue;
    const id = X[v];
    const isRoad = id === 0 || id === 5;
    const isWalk = id === 1 || id === 3 || id === 4;
    if (!isRoad && !isWalk) continue;
    const ax = P[v * 3], ay = P[v * 3 + 1], az = P[v * 3 + 2], bx = P[v * 3 + 3], by = P[v * 3 + 4], bz = P[v * 3 + 5], cx = P[v * 3 + 6], cy = P[v * 3 + 7], cz = P[v * 3 + 8];
    const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(det) < 1e-8) continue;
    const triMinY = Math.min(ay, by, cy) - 0.26;
    const pad = S;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - pad) / S)), i1 = Math.min(last, Math.floor((Math.max(ax, bx, cx) + pad) / S));
    const j0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - pad) / S)), j1 = Math.min(last, Math.floor((Math.max(az, bz, cz) + pad) / S));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * tn + i;
      if (!isRoad && tp[k * 3 + 1] <= triMinY) continue;
      const x = i * S, z = j * S;
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det, l3 = 1 - l1 - l2;
      let d, y;
      if (l1 >= -1e-6 && l2 >= -1e-6 && l3 >= -1e-6) { d = 0; y = l1 * ay + l2 * by + l3 * cy; }
      else {
        if (i === 0 || j === 0 || i === last || j === last) continue;   // (edge vertices: only surfaces directly over them)
        if (tp[k * 3 + 1] <= triMinY) continue;
        d = Infinity;
        for (const [px, py, pz, qx, qy, qz] of [[ax, ay, az, bx, by, bz], [bx, by, bz, cx, cy, cz], [cx, cy, cz, ax, ay, az]]) {
          const ex = qx - px, ez = qz - pz, t = Math.max(0, Math.min(1, ((x - px) * ex + (z - pz) * ez) / (ex * ex + ez * ez || 1)));
          const dd = Math.hypot(x - px - ex * t, z - pz - ez * t); if (dd < d) { d = dd; y = py + (qy - py) * t; }
        }
        if (d > pad) continue;
      }
      if (isRoad) {
        if (d === 0 && y > roadFloor[k]) roadFloor[k] = y;
        const wv = y - 0.25 * (1 - d / S);
        if (wv < roadWant[k]) roadWant[k] = wv;
      } else {
        const wv = d === 0 ? (y - 0.14) : (y - 0.14 * (1 - d / pad));
        if (wv < want[k]) want[k] = wv;
      }
    }
  }
  let changed = false;
  for (let k = 0; k < want.length; k++) {
    const y = tp[k * 3 + 1];
    let target = roadWant[k];
    if (want[k] < target) {
      // Never let a lower off-road footpath/pavement punch a pit through an embanked carriageway
      const clampedWalk = roadFloor[k] > -Infinity ? Math.max(want[k], roadFloor[k] - 0.35) : want[k];
      if (clampedWalk < target) target = clampedWalk;
    }
    if (!(target < y)) continue;
    // (never into a railway's embankment over a road the map gives no deck: the track would hang in the air)
    const ry = railY(tp[k * 3] + ox, tp[k * 3 + 2] + oz, 5.2); if (ry != null && ry > target + 1.5) continue;
    tp[k * 3 + 1] = target; changed = true;
  }
  return changed;
}

// (v0.68) the drawn ground round a building on a slope: where it stands above the building's floor just outside a
// wall (its uphill side, burying the ground floor and the door), it's cut down to 10 cm over the floor within a
// metre of the wall and banks back up at 1:1 beyond, as a house on a hillside is dug in; at most 1.2 m. Inside the
// footprint the ground comes down to the floor too (it's hidden by the walls, but not poking through a doorway).
// Only the drawn terrain: tile-edge vertices are left alone, so neighbouring tiles still meet.
function carveRoundBuildings(tp, tn, tstep, B, ox, oz) {
  const col = B?.col, P = B?.colPts; if (!col || !P) return false;
  const S = STEP * tstep, last = tn - 1; let changed = false;
  for (let k = 0; k < col.length; k += 4) {
    const s0 = col[k], n = col[k + 1], top = col[k + 2], base = col[k + 3]; if (n < 3 || top - base < 1.5) continue;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) { const x = P[(s0 + i) * 2] - ox, z = P[(s0 + i) * 2 + 1] - oz; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const R = 2.6, i0 = Math.max(1, Math.floor((x0 - R) / S)), i1 = Math.min(last - 1, Math.ceil((x1 + R) / S)), j0 = Math.max(1, Math.floor((z0 - R) / S)), j1 = Math.min(last - 1, Math.ceil((z1 + R) / S));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const vi = (j * tn + i) * 3, x = tp[vi], z = tp[vi + 2], y = tp[vi + 1];
      if (y <= base + 0.1) continue;
      let d = 1e9, ins = false;
      for (let a = 0, b = n - 1; a < n; b = a++) {
        const ax = P[(s0 + b) * 2] - ox, az = P[(s0 + b) * 2 + 1] - oz, bx = P[(s0 + a) * 2] - ox, bz = P[(s0 + a) * 2 + 1] - oz;
        if ((bz > z) !== (az > z) && x < (ax - bx) * (z - bz) / (az - bz) + bx) ins = !ins;
        const vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1)));
        d = Math.min(d, Math.hypot(ax + vx * t - x, az + vz * t - z));
      }
      const want = ins ? base + 0.02 : base + 0.1 + Math.max(0, d - 1);
      if (want < y) { tp[vi + 1] = Math.max(want, y - 1.2); changed = true; }
    }
  }
  return changed;
}
// the terrain's normals again from its (carved) heights, as the build first worked them out from H
function terrainNormals(tp, tnor, tn, S) {
  const last = tn - 1, y = (i, j) => tp[(j * tn + i) * 3 + 1];
  for (let j = 0; j < tn; j++) for (let i = 0; i < tn; i++) {
    const il = Math.max(0, i - 1), ir = Math.min(last, i + 1), ju = Math.max(0, j - 1), jd = Math.min(last, j + 1);
    const dx = (y(ir, j) - y(il, j)) / ((ir - il) * S), dz = (y(i, jd) - y(i, ju)) / ((jd - ju) * S), l = Math.hypot(dx, 1, dz), k = (j * tn + i) * 3;
    tnor[k] = -dx / l; tnor[k + 1] = 1 / l; tnor[k + 2] = -dz / l;
  }
}

// ------------------------------------------------------------------ growable buffers
const BR = 14;   // floats per breakable record (see build: brkRec)
class Buf {
  constructor(extra = 0) { this.p = []; this.n = []; this.x = []; this.extra = extra; this.uv = []; }
  v(x, y, z, nx, ny, nz, u, w, ...ex) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, w); for (let i = 0; i < this.extra; i++) this.x.push(ex[i] ?? 0); }
  pack() {
    return { position: new Float32Array(this.p), normal: new Float32Array(this.n), uv: new Float32Array(this.uv),
      extra: this.extra ? new Float32Array(this.x) : null, count: this.p.length / 3 };
  }
}
function triN(ax, ay, az, bx, by, bz, cx, cy, cz) {
  const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz) || 1; return [nx / l, ny / l, nz / l];
}
// quad a-b-c-d (ccw seen from the side the normal faces); want normal hint w
function quad(B, a, b, c, d, hint, uvs, ex) {
  let n = triN(...a, ...b, ...c);
  if (hint && n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { [b, d] = [d, b]; uvs = uvs && [uvs[0], uvs[3], uvs[2], uvs[1]]; n = n.map(v => -v); }
  const U = uvs || [[0, 0], [1, 0], [1, 1], [0, 1]];
  B.v(...a, ...n, ...U[0], ...ex); B.v(...b, ...n, ...U[1], ...ex); B.v(...c, ...n, ...U[2], ...ex);
  B.v(...a, ...n, ...U[0], ...ex); B.v(...c, ...n, ...U[2], ...ex); B.v(...d, ...n, ...U[3], ...ex);
}
function tri(B, a, b, c, hint, uvs, ex) {
  let n = triN(...a, ...b, ...c);
  if (hint && n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { [b, c] = [c, b]; uvs = uvs && [uvs[0], uvs[2], uvs[1]]; n = n.map(v => -v); }
  const U = uvs || [[0, 0], [1, 0], [0, 1]];
  B.v(...a, ...n, ...U[0], ...ex); B.v(...b, ...n, ...U[1], ...ex); B.v(...c, ...n, ...U[2], ...ex);
}

// ------------------------------------------------------------------ build
function build(header, A, lod) {
  const ox = header.ix * TILE, oz = header.iz * TILE, hmin = header.hmin;
  DECK_COL = lod ? null : []; DECK_O = [ox, oz];
  // (v0.69.2) a town centre's tiles (streetDressing.js TOWN_CORES): the pipeline never wrote header.core, so the
  // high-street bins and benches and the double yellow lines below were never built
  if (header.core == null) header.core = coreLevel(ox + TILE / 2, oz + TILE / 2, TILE * 0.6);
  const H = new Float32Array(NT * NT);
  for (let i = 0; i < H.length; i++) H[i] = hmin + A.h[i] / 100;
  const lc = A.lc;  // 128x128 at 2 m
  const lcAt = (x, z) => lc[Math.min(127, Math.max(0, z >> 1)) * 128 + Math.min(127, Math.max(0, x >> 1))];
  embank(H, ox, oz, lcAt, header.edges);
  const roads = cut(H, ox, oz, lcAt, A);
  railBed(H, ox, oz, lcAt, roads, A);
  cutPlatforms(H, ox, oz, lcAt, roads.floor);
  // (v1.7.9) the water level grid set right before the terrain is built from H: the water never over its own bed
  // (waterOverBed), then each narrow river kept down in its banks with its bed cut under it (riverBanks)
  let HB = null;
  if (A.wl && A.wtP && A.wtP.length) { A.wl = waterOverBed(A.wl, H, lcAt); HB = riverBanks(H, A.wl, lcAt); }
  // terrain surface height (matches triangle split of the terrain mesh)
  const gridAt = G => (x, z) => {
    const gx = Math.max(0, Math.min(NT - 1.0001, x / STEP)), gz = Math.max(0, Math.min(NT - 1.0001, z / STEP));
    const i = Math.floor(gx), j = Math.floor(gz), fu = gx - i, fv = gz - j;
    const h00 = G[j * NT + i], h10 = G[j * NT + i + 1], h01 = G[(j + 1) * NT + i], h11 = G[(j + 1) * NT + i + 1];
    return fu >= fv ? h00 + fu * (h10 - h00) + fv * (h11 - h10) : h00 + fv * (h01 - h00) + fu * (h11 - h01);
  };
  const hAt = gridAt(H);
  // (v1.7.9) the paving's ground: the terrain, but held at the level of the bank over a river's cut bed (riverBanks),
  // so a riverside walk runs level out to the water's edge instead of tipping down into the channel
  const hAtP = HB ? gridAt(HB) : hAt;
  const out = { ix: header.ix, iz: header.iz, ox, oz, hmin, heights: H, lc: new Uint8Array(lc) };
  // exact carriageway test (the tile's road polygons): no lamp post, tree or street furniture stands in a road
  const inRoad = roadIndex(A);
  const inPath = roadIndex(A, 'path'), inPavement = roadIndex(A, 'pave');
  const onWalk = (x, z, radius) => {
    if (inPath(x, z, radius) || inPavement(x, z, radius)) return true;
    const route = NET?.walkLines && walkProfile(x + ox, z + oz, radius, NET.walkLines, _fStamp1);
    return !!route && Math.abs(route.y - hAt(x, z)) < 1.7;
  };
  // ...nor on a railway or in water (2 m landcover)
  // (and nothing in a carriageway as the network has it: inCarriageway)
  // (v0.87) nothing is planted or built on a car customisation garage's plot (garageSites.js): the workshop stands there
  const blocked = (x, z, r = 0.5) => inRoad(x, z, r) || onWalk(x, z, r) || onGaragePlot(x + ox, z + oz, r) || onKartPlot(x + ox, z + oz, r) || onMotoPlot(x + ox, z + oz, r) || onAirfield(x + ox, z + oz, r) || onDealerPlot(x + ox, z + oz, r) || onHouseGarage(x + ox, z + oz, r) || inCarriageway(x + ox, z + oz, hAt(x, z), r) || [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => { const c = lcAt(x + a, z + b); return c === 9 || c === 4; });
  // a wall, fence or hedge line (tile coordinates) as the runs of it that keep out of the carriageways: an OSM
  // barrier drawn across a road (a gate line, a field fence the road was later built through, a garden edge a
  // little off) is not built where traffic drives
  const pedestrianSpace = (x, z, radius) => {
    const cover = lcAt(x, z);
    if (cover === 2 || cover === 10 || cover === 12) return true;
    const path = walkProfile(x + ox, z + oz, radius, NET?.walkLines, _fStamp1);
    return !!path && Math.abs(path.y - hAt(x, z)) < 1.7;
  };
  const clearRuns = (pts, half, keepPath = false) => {
    // (v0.87: nor across a car customisation garage's plot, which keeps its forecourt open to the road)
    const ok = (x, z) => (!keepPath || !pedestrianSpace(x, z, half + 0.65)) && !onWalk(x, z, half + 0.4) && !inRoad(x, z, half + 0.4) && !inCarriageway(x + ox, z + oz, hAt(x, z), half) && !onGaragePlot(x + ox, z + oz, half + 0.3) && !onKartPlot(x + ox, z + oz, half + 0.3) && !onMotoPlot(x + ox, z + oz, half + 0.3) && !onAirfield(x + ox, z + oz, half + 0.3) && !onDealerPlot(x + ox, z + oz, half + 0.3) && !onHouseGarage(x + ox, z + oz, half + 0.3);
    const runs = []; let cur = null;
    const push = p => { if (!cur) cur = []; const l = cur[cur.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 0.01) cur.push(p); };
    const close = () => { if (cur && cur.length > 1) runs.push(cur); cur = null; };
    for (let q = 0; q + 1 < pts.length; q++) {
      const [ax, az] = pts[q], [bx, bz] = pts[q + 1], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.8));
      const at = i => [ax + (bx - ax) * i / m, az + (bz - az) * i / m];
      let okHere = ok(...at(0));
      for (let i = 0; i <= m; i++) {
        const p = at(i), okNext = i < m ? ok(...at(i + 1)) : true;
        // a run keeps the line's own corners and the last point clear on either side of a carriageway
        if (okHere) { if (!cur || i === 0 || i === m || !okNext) push(p); } else close();
        okHere = okNext;
      }
    }
    close();
    return runs;
  };

  function onTransportDeck(x, z, radius) {
    const bridge = profileAt(x + ox, z + oz)?.bridge;
    return (bridge && bridge.d <= bridge.hw + radius) || railY(x + ox, z + oz, 2 + radius) !== null;
  }
  // ---------------- terrain
  const tstep = lod ? 4 : 1; // grid stride in samples
  const tn = (NT - 1) / tstep + 1;
  const tp = new Float32Array(tn * tn * 3), tnor = new Float32Array(tn * tn * 3);
  for (let j = 0; j < tn; j++) for (let i = 0; i < tn; i++) {
    const gi = i * tstep, gj = j * tstep, k = (j * tn + i) * 3;
    let y = H[gj * NT + gi];
    if (!lod) { // sink terrain under hard surfaces so draped surfaces never clip
      const c = lcAt(gi * STEP, gj * STEP);
      if (c === 1 || c === 2 || c === 3 || c === 8 || c === 12 || c === 10) y -= 0.25;
    }
    tp[k] = gi * STEP; tp[k + 1] = y; tp[k + 2] = gj * STEP;
    const hl = H[gj * NT + Math.max(0, gi - 1)], hr = H[gj * NT + Math.min(NT - 1, gi + 1)];
    const hu = H[Math.max(0, gj - 1) * NT + gi], hd = H[Math.min(NT - 1, gj + 1) * NT + gi];
    const dx = (hr - hl) / ((Math.min(NT - 1, gi + 1) - Math.max(0, gi - 1)) * STEP), dz = (hd - hu) / ((Math.min(NT - 1, gj + 1) - Math.max(0, gj - 1)) * STEP);
    const l = Math.hypot(dx, 1, dz); tnor[k] = -dx / l; tnor[k + 1] = 1 / l; tnor[k + 2] = -dz / l;
  }
  const tidx = new Uint32Array((tn - 1) * (tn - 1) * 6); let ti = 0;
  for (let j = 0; j < tn - 1; j++) for (let i = 0; i < tn - 1; i++) {
    const a = j * tn + i, b = a + 1, c = a + tn, d = c + 1;
    tidx[ti++] = a; tidx[ti++] = d; tidx[ti++] = b; tidx[ti++] = a; tidx[ti++] = c; tidx[ti++] = d;
  }
  out.terrain = { position: tp, normal: tnor, index: tidx };

  // ---------------- urban infill buildings (v0.74): fill empty tarmac/hard/brownfield pockets (0 extra draw calls)
  let infillProps = [];
  const alleys = [];
  let bHeader = header, bA = A;
  if (NET && A.bP && A.bM) {
    const pk = A.pk;
    const nearPk = (x, z) => {
      if (!pk) return false;
      for (let k = 0; k < pk.length; k += 4) if (pk[k + 3] === 1 && Math.hypot(pk[k] - x, pk[k + 1] - z) < 15) return true;
      return false;
    };
    const infillBlocked = (x, z, r) => {
      if (blocked(x, z, r) || onTransportDeck(x, z, r) || nearPk(x, z)) return true;
      if (inRoad(x, z, r * 0.55)) return true;
      const y0 = hAt(x, z), y1 = hAt(x + r * 0.5, z), y2 = hAt(x - r * 0.5, z), y3 = hAt(x, z + r * 0.5), y4 = hAt(x, z - r * 0.5);
      return Math.max(y0, y1, y2, y3, y4) - Math.min(y0, y1, y2, y3, y4) > 1.4;
    };
    const plan = planTownInfill(lc, ox, oz, infillBlocked);
    infillProps = plan.props;
    if (plan.buildings.length) {
      const nb = plan.buildings.length, NM = 16;
      const bP = new A.bP.constructor(A.bP.length + nb); bP.set(A.bP);
      const bR = new A.bR.constructor(A.bR.length + nb); bR.set(A.bR);
      const bC = new A.bC.constructor(A.bC.length + nb * 8); bC.set(A.bC);
      const bM = new Float32Array(A.bM.length + nb * NM); bM.set(A.bM);
      const bn = header.bn ? [...header.bn] : new Array(A.bP.length).fill('');
      let pi = A.bP.length, ri = A.bR.length, ci = A.bC.length, mi = A.bM.length;
      for (const b of plan.buildings) {
        if (b.alley) alleys.push(b.alley);
        const ca = Math.cos(b.ang), sa = Math.sin(b.ang), hw = b.w * 0.5, hd = b.d * 0.5;
        const pts = [
          [b.x - hw * ca + hd * sa, b.z - hw * sa - hd * ca],
          [b.x + hw * ca + hd * sa, b.z + hw * sa - hd * ca],
          [b.x + hw * ca - hd * sa, b.z + hw * sa + hd * ca],
          [b.x - hw * ca - hd * sa, b.z - hw * sa + hd * ca],
        ];
        const ys = pts.map(p => hAt(p[0], p[1]));
        const yMin = Math.min(...ys), yMax = Math.max(...ys);
        bP[pi++] = 1;
        bR[ri++] = 4;
        for (const p of pts) { bC[ci++] = Math.round(p[0] * 10); bC[ci++] = Math.round(p[1] * 10); }
        const wallH = b.lv * 3.1 + (b.shop ? 0.65 : 0.25);
        const roof = b.paired || b.shop && b.lv >= 3 ? 0 : 1 + ((b.seed >>> 27) & 1);
        const rh = roof ? (2.0 + ((b.seed >>> 28) & 3) * 0.25) : 0;
        bM[mi++] = yMax - header.hmin;
        bM[mi++] = yMin - header.hmin;
        bM[mi++] = wallH;
        bM[mi++] = roof;
        bM[mi++] = rh;
        bM[mi++] = b.x;
        bM[mi++] = b.z;
        bM[mi++] = b.ang;
        bM[mi++] = b.w;
        bM[mi++] = b.d;
        bM[mi++] = b.shop ? 6 : 1;
        bM[mi++] = b.lv;
        bM[mi++] = b.shop;
        bM[mi++] = (b.seed & 1023) + 1;
        bM[mi++] = 0;
        bM[mi++] = 0;
        bn.push(b.name || '');
      }
      bHeader = { ...header, bn };
      bA = { ...A, bP, bR, bC, bM };
    }
  }
  // ---------------- buildings (both LODs)
  out.buildings = buildBuildings(bHeader, bA, lod, hAt, ox, oz, lcAt);
  // ---------------- open water (both LODs): surfaces over the carved beds, and the level grid for swimming
  if (A.wl && A.wtP && A.wtP.length) { out.water = buildWater(A, hAt); out.wl = new Int16Array(A.wl); }
  let tileHasRail = false;
  if (NET && NET.rail) {
    const g = NET.rail.grid;
    for (let cx = Math.floor((ox - 10) / CUT_CELL); cx <= Math.floor((ox + TILE + 10) / CUT_CELL) && !tileHasRail; cx++)
      for (let cz = Math.floor((oz - 10) / CUT_CELL); cz <= Math.floor((oz + TILE + 10) / CUT_CELL) && !tileHasRail; cz++)
        if (g.has(cx * 65536 + cz)) tileHasRail = true;
  }
  const paveGrid = new Float32Array(NT * NT).fill(NaN);
  // Every clipped path triangle and every adjoining polygon samples the same
  // continuous surface. Interpolating on the terrain's diagonals avoids
  // metre-high steps where a long polygon edge meets a finely divided one.
  const rawPaveGrid = (i, j) => {
    const k = j * NT + i;
    if (Number.isNaN(paveGrid[k]))
      paveGrid[k] = paveHeight(i * STEP, j * STEP, ox, oz, hAtP, 0, tileHasRail);
    return paveGrid[k];
  };
  const gradedGrid = new Float32Array(NT * NT).fill(NaN);
  const paveAtGrid = (i,j) => {
    const k = j*NT+i;
    if (!Number.isNaN(gradedGrid[k])) return gradedGrid[k];
    const y = rawPaveGrid(i,j);
    if (i === 0 || j === 0 || i === NT-1 || j === NT-1) return y;
    // A symmetric stencil leaves a steady uphill path alone. Limit corrections
    // around kerbs so paving keeps its junction with the carriageway.
    const mean = (rawPaveGrid(i-1,j) + rawPaveGrid(i+1,j) +
      rawPaveGrid(i,j-1) + rawPaveGrid(i,j+1)) * 0.25;
    const road = profileAt(ox+i*STEP,oz+j*STEP,y)?.ground;
    const limit = road && road.edgeD < 1.5 ? 0.06 : 0.45;
    return gradedGrid[k] = y + Math.max(-limit,Math.min(limit,(mean-y)*0.65));
  };
  const gridPaving = (x, z) => {
    const gx = Math.max(0, Math.min(NT - 1, x / STEP));
    const gz = Math.max(0, Math.min(NT - 1, z / STEP));
    const i = Math.min(NT - 2, Math.floor(gx)), j = Math.min(NT - 2, Math.floor(gz));
    const u = gx - i, v = gz - j;
    const a = paveAtGrid(i,j), d = paveAtGrid(i+1,j+1);
    if (u >= v) return a*(1-u) + paveAtGrid(i+1,j)*(u-v) + d*v;
    return a*(1-v) + paveAtGrid(i,j+1)*(v-u) + d*u;
  };
  const pavingSamples = new Map();
  const paveBase = (x,z) => {
    const ix=Math.round(x*16), iz=Math.round(z*16), key=ix*8192+iz;
    if (pavingSamples.has(key)) return pavingSamples.get(key);
    x=ix/16; z=iz/16;
    const grade=gridPaving(x,z);
    // Sample the actual kerb in its own coordinates. On a diagonal bank a
    // coarse grid alone can put a pavement a metre above the adjacent road.
    const road=profileAt(x+ox,z+oz,grade)?.ground;
    const influence=road ? 1-smooth01(1.8,4.3,road.edgeD) : 0;
    const y=influence ? grade+(paveHeight(x,z,ox,oz,hAtP,0,tileHasRail)-grade)*influence : grade;
    pavingSamples.set(key,y);
    return y;
  };
  const paveY = (x, z, lift = 0.17) => paveBase(x, z) + lift;
  // street lamps: one standing in a carriageway (an OSM position a little off, or an inferred one at a junction
  // mouth or on the far carriageway) is moved just behind the nearest kerb, or dropped if there's no room there
  const lp = A.lp, lampL = [];
  for (let k = 0; k < lp.length; k += 4) {
    let x = lp[k], z = lp[k + 1], a = lp[k + 2];
    if (inRoad(x, z, 0.35)) {
      const q = inRoad.outside(x, z, 0.75);
      if (!q || inRoad(q[0], q[1], 0.35) || lcAt(q[0], q[1]) === 3 || lcAt(q[0], q[1]) === 9) continue;
      a = Math.atan2(z - q[1], x - q[0]);          // the arm still reaches out over the road
      x = q[0]; z = q[1];
    }
    // ...and likewise out of a carriageway the network has where the tile's polygons don't (a moved or merged road)
    if (inCarriageway(x + ox, z + oz, hAt(x, z), 0.35)) {
      const q = outOfCarriageway(x + ox, z + oz, hAt(x, z), 0.35); if (!q) continue;
      const nx = q[0] - ox, nz = q[1] - oz; if (nx < 0 || nz < 0 || nx >= 256 || nz >= 256) continue;
      a = Math.atan2(z - nz, x - nx); x = nx; z = nz;
    }
    if (onWalk(x, z, 0.35)) {
      // Search towards the verge first. Keep the footing on this tile and at street level.
      const baseY = hAt(x, z);
      let footing;
      for (let distance = 0.75; distance <= 5.25 && !footing; distance += 0.75) {
        for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
          const angle = a + Math.PI + turn * Math.PI / 4;
          const nx = x + distance * Math.cos(angle), nz = z + distance * Math.sin(angle);
          if (nx < 0.35 || nz < 0.35 || nx >= TILE - 0.35 || nz >= TILE - 0.35) continue;
          if (lcAt(nx, nz) === 3 || blocked(nx, nz, 0.35) || onTransportDeck(nx, nz, 0.35) || Math.abs(hAt(nx, nz) - baseY) > 0.65) continue;
          footing = [nx, nz];
          break;
        }
      }
      if (!footing) continue;
      a = Math.atan2(z + 4 * Math.sin(a) - footing[1], x + 4 * Math.cos(a) - footing[0]);
      [x, z] = footing;
    }
    if (blocked(x, z, 0.35) || onTransportDeck(x, z, 0.35)) continue;
    lampL.push(x, paveY(x, z, 0.17), z, a);
  }
  const lamps = new Float32Array(lampL);
  out.lamps = lamps;


  // ---------------- surfaces
  const G = new Buf(1);
  // the terrain mesh's own height (sunk under hard ground) and what to do when it rises through or drops away
  // from a draped surface: a pavement, path or plaza polygon is flat between its corners, often tens of metres
  // apart, while the ground and adjacent road profiles bend across every 4 m grid cell. Any polygon where the
  // terrain pokes within 3 cm OR where the target surface deviates by > 4.5 cm from the flat plane is cut
  // along the terrain grid and subdivided along curved kerbs so every piece sits cleanly without floating or sinking.
  const Hm = lod ? H : (() => { const a = new Float32Array(NT * NT); for (let i = 0; i < a.length; i++) a[i] = tp[i * 3 + 1]; return a; })();
  const meshAt = (x, z) => {
    const gx = Math.max(0, Math.min(NT - 1.0001, x / STEP)), gz = Math.max(0, Math.min(NT - 1.0001, z / STEP));
    const i = Math.floor(gx), j = Math.floor(gz), fu = gx - i, fv = gz - j;
    const h00 = Hm[j * NT + i], h10 = Hm[j * NT + i + 1], h01 = Hm[(j + 1) * NT + i], h11 = Hm[(j + 1) * NT + i + 1];
    return fu >= fv ? h00 + fu * (h10 - h00) + fv * (h11 - h10) : h00 + fv * (h01 - h00) + fu * (h11 - h01);
  };
  // where a segment crosses the grid's lines and diagonals, as parameters 0..1 along it
  const crossings = (x0, z0, x1, z1) => {
    const ts = [], dx = x1 - x0, dz = z1 - z0;
    const lines = (a, d) => { if (Math.abs(d) < 1e-9) return; const lo = Math.ceil(Math.min(a, a + d) / STEP), hi = Math.floor(Math.max(a, a + d) / STEP);
      for (let k = lo; k <= hi && k - lo < 200; k++) { const t = (k * STEP - a) / d; if (t > 1e-4 && t < 1 - 1e-4) ts.push(t); } };
    lines(x0, dx); lines(z0, dz); lines(x0 - z0, dx - dz);
    return ts.sort((a, b) => a - b);
  };
  const clipHalf = (poly, a, b, c) => { // keep a*x + b*z + c >= 0
    const out = [];
    for (let k = 0; k < poly.length; k++) {
      const P = poly[k], Q = poly[(k + 1) % poly.length];
      const dp = a * P[0] + b * P[1] + c, dq = a * Q[0] + b * Q[1] + c;
      if (dp >= 0) out.push(P);
      if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
    }
    return out;
  };
  const needsDrape = (T, lift) => { // does terrain poke within 3 cm or does paveBase deviate > 4.5 cm from flat triangle T?
    const [[ax, az], [bx, bz], [cx, cz]] = T, ya = paveBase(ax, az), yb = paveBase(bx, bz), yc = paveBase(cx, cz);
    const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(det) < 1e-9) return false;
    const plane = (x, z) => { const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
      return [l1 * ya + l2 * yb + (1 - l1 - l2) * yc, Math.min(l1, l2, 1 - l1 - l2)]; };
    const i0 = Math.ceil(Math.min(ax, bx, cx) / STEP), i1 = Math.floor(Math.max(ax, bx, cx) / STEP);
    const j0 = Math.ceil(Math.min(az, bz, cz) / STEP), j1 = Math.floor(Math.max(az, bz, cz) / STEP);
    for (let j = Math.max(0, j0); j <= Math.min(NT - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(NT - 1, i1); i++) {
      const [y, inside] = plane(i * STEP, j * STEP);
      if (inside >= -1e-6 && (Hm[j * NT + i] > y + lift - 0.03 || Math.abs(paveBase(i*STEP, j*STEP) - y) > 0.045)) return true;
    }
    for (const [[x0, z0, y0], [x1, z1, y1]] of [[[ax, az, ya], [bx, bz, yb]], [[bx, bz, yb], [cx, cz, yc]], [[cx, cz, yc], [ax, az, ya]]]) {
      if ((x1 - x0) * (x1 - x0) + (z1 - z0) * (z1 - z0) > 20.25) {
        if (Math.abs(paveBase((x0 + x1) * 0.5, (z0 + z1) * 0.5) - (y0 + y1) * 0.5) > 0.045) return true;
      }
      for (const t of crossings(x0, z0, x1, z1)) {
        const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t, py = y0 + (y1 - y0) * t;
        if (meshAt(px, pz) > py + lift - 0.03 || Math.abs(paveBase(px, pz) - py) > 0.045) return true;
      }
    }
    return false;
  };
  const emitOffRoad = (a, b, c, lift, id, depth) => {
    if (depth < 1) {
      let split = false;
      const pts = [a, b, c];
      for (let e = 0; e < 3; e++) {
        const u = pts[e], v = pts[(e + 1) % 3];
        const dx = u[0] - v[0], dz = u[2] - v[2];
        if (dx * dx + dz * dz > 20.25) {
          if (Math.abs(paveBase((u[0] + v[0]) * 0.5, (u[2] + v[2]) * 0.5) + lift - (u[1] + v[1]) * 0.5) > 0.04) { split = true; break; }
        }
      }
      if (split) {
        const mid = (u, v) => { const mx = (u[0] + v[0]) * 0.5, mz = (u[2] + v[2]) * 0.5; return [mx, paveBase(mx, mz) + lift, mz]; };
        const m0 = mid(a, b), m1 = mid(b, c), m2 = mid(c, a);
        emitOffRoad(a, m0, m2, lift, id, depth + 1);
        emitOffRoad(m0, b, m1, lift, id, depth + 1);
        emitOffRoad(m2, m1, c, lift, id, depth + 1);
        emitOffRoad(m0, m1, m2, lift, id, depth + 1);
        return;
      }
    }
    tri(G, a, b, c, [0, 1, 0], null, [id]);
  };
  const drape = (T, lift, id) => { // T cut into terrain-grid pieces, each conforming to paveBase + lift
    const xs = T.map(v => v[0]), zs = T.map(v => v[1]);
    const i0 = Math.floor(Math.min(...xs) / STEP), i1 = Math.floor(Math.max(...xs) / STEP), j0 = Math.floor(Math.min(...zs) / STEP), j1 = Math.floor(Math.max(...zs) / STEP);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      let poly = clipHalf(T, 1, 0, -i * STEP);
      if (poly.length > 2) poly = clipHalf(poly, -1, 0, (i + 1) * STEP);
      if (poly.length > 2) poly = clipHalf(poly, 0, 1, -j * STEP);
      if (poly.length > 2) poly = clipHalf(poly, 0, -1, (j + 1) * STEP);
      if (poly.length < 3) continue;
      for (const sg of [1, -1]) {
        const pc = clipHalf(poly, sg, -sg, sg * (j - i) * STEP);
        if (pc.length < 3) continue;
        const py = pc.map(v => paveBase(v[0], v[1]) + lift);
        const a = pc[0], ya = py[0];
        for (let k = 1; k + 1 < pc.length; k++) {
          const b = pc[k], c = pc[k + 1];
          if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-5) continue;
          tri(G, [a[0], ya, a[1]], [b[0], py[k], b[1]], [c[0], py[k + 1], c[1]], [0, 1, 0], null, [id]);
        }
      }
    }
  };
  // car parks come through as paved squares (the pipeline's plaza polygons include amenity=parking); one with
  // parked-car slots in it is laid as tarmac (surface 5, drawn as asphalt) with painted bays, not block paving
  const pkC = [];
  if (A.pk) for (let k = 0; k < A.pk.length; k += 4) if (A.pk[k + 3] === 1) pkC.push([A.pk[k], A.pk[k + 1], A.pk[k + 2]]);
  const inRing = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const inPoly = (rings, x, z) => inRing(rings[0], x, z) && !rings.slice(1).some(h => inRing(h, x, z));
  const carParks = [];
  const surf = (pre, id0, lift, kerb) => {
    const C = A[pre + 'C'], R = A[pre + 'R'], P = A[pre + 'P'];
    const surfY = (x, z) => paveBase(x, z) + lift;
    let ci = 0, ri = 0;
    for (let pi = 0; pi < P.length; pi++) {
      let id = id0;
      const flat = [], holes = [], rings = [];
      for (let k = 0; k < P[pi]; k++) {
        const n = R[ri++];
        if (k) holes.push(flat.length / 2);
        const ring = [];
        for (let q = 0; q < n; q++) { const x = C[(ci + q) * 2] / 10, z = C[(ci + q) * 2 + 1] / 10; flat.push(x, z); ring.push([x, z]); }
        ci += n; rings.push(ring);
      }
      const t = earcut(flat, holes.length ? holes : null);
      const slot = id0 === 4 ? pkC.find(([x, z]) => inPoly(rings, x, z)) : null;
      if (slot) { id = 5; carParks.push({ rings, lattice: slot }); }
      // the triangles as points; where a split deck was merged (initMerged) the old carriageways are cut out of
      // the road surface and the moved roads out of the pavements
      let T3 = [];
      for (let q = 0; q < t.length; q += 3) T3.push([t[q], t[q + 1], t[q + 2]].map(i => [flat[i * 2], flat[i * 2 + 1]]));
      const cutQ = id0 === 0 ? NET?.eraseQ : id0 === 1 || id0 === 3 || id0 === 4 ? NET?.layQ : null;
      if (cutQ && cutQ.length) {
        const kept = [];
        for (const tr of T3) { const pc = cutOut(tr, cutQ, ox, oz, id0 === 0 ? keepRoad : null); if (!pc) { kept.push(tr); continue; } for (const pg of pc) for (let k = 1; k + 1 < pg.length; k++) kept.push([pg[0], pg[k], pg[k + 1]]); }
        T3 = kept;
      }
      // the footways of the old carriageways go with them, unless a road still there keeps them
      if (id0 === 1 && NET?.erasePQ?.length) {
        const kept = [];
        for (const tr of T3) { const pc = cutOut(tr, NET.erasePQ, ox, oz, keepPave); if (!pc) { kept.push(tr); continue; } for (const pg of pc) for (let k = 1; k + 1 < pg.length; k++) kept.push([pg[0], pg[k], pg[k + 1]]); }
        T3 = kept;
      }
      // off-road surfaces the ground would poke through or deviate from are cut to the terrain grid (with their kerb faces);
      // a car park always is, so its painted bays can lie on it
      let draped = !!slot;
      if (id0 !== 0) for (let q = 0; q < T3.length && !draped; q++) draped = needsDrape(T3[q], lift);
      if (draped) for (const tr of T3) drape(tr, lift, id);
      else if (id0 !== 0) for (const tr of T3) {
        emitOffRoad(
          [tr[0][0], surfY(tr[0][0], tr[0][1]), tr[0][1]],
          [tr[1][0], surfY(tr[1][0], tr[1][1]), tr[1][1]],
          [tr[2][0], surfY(tr[2][0], tr[2][1]), tr[2][1]],
          lift, id, 0,
        );
      } else for (const tr of T3) {
        const level = (x, z) => {
          const base = hAt(x, z) + lift;
          const pr = profileAt(x + ox, z + oz, base);
          // Smoothly carry road profile height across wide junction flares / laybys (edgeD <= 1.8 .. 4.2) so edges never step or dip
          const gr = pr && pr.ground ? pr.ground : null;
          const g = gr && gr.edgeD <= 4.2 ? gr : null;
          const br = pr && pr.bridge && pr.bridge.edgeD <= 0.45 ? pr.bridge : null;
          const onGround = !!g;
          let y = base;
          if (onGround) {
            const ry = g.y + 0.045;
            if (g.edgeD <= 1.8) y = ry;
            else {
              const u = (g.edgeD - 1.8) / 2.4;
              const s = u * u * (3 - 2 * u);
              y = ry + (y - ry) * s;
            }
          }
          return { onGround, g, br, y };
        };
        const corner = (x, z) => {
          const { onGround, br, y } = level(x, z);
          return { x, z, y, bridge: !!(br && !onGround), by: br && !onGround ? br.y + 0.045 : null, gy: onGround ? y : null };
        };
        // Split road triangles that span a grade break, curve over a crest/dip, or bridge two levels
        const steep = P => {
          let maxLen = 0;
          for (let a = 0; a < 3; a++) {
            const u = P[a], v = P[(a + 1) % 3], len = Math.hypot(u.x - v.x, u.z - v.z);
            if (len > maxLen) maxLen = len;
            if (Math.abs(u.y - v.y) > 0.34 + 0.15 * len) return true;
            if (len > 4.2) {
              const my = level((u.x + v.x) * 0.5, (u.z + v.z) * 0.5).y;
              if (Math.abs((u.y + v.y) * 0.5 - my) > 0.04) return true;
            }
          }
          if (maxLen > 5.5) {
            const cy = level((P[0].x + P[1].x + P[2].x) / 3, (P[0].z + P[1].z + P[2].z) / 3).y;
            if (Math.abs((P[0].y + P[1].y + P[2].y) / 3 - cy) > 0.045) return true;
          }
          return false;
        };
        const emit = (P3, depth) => {
          if (steep(P3)) {
            if (depth < 3) {
              const m = [0, 1, 2].map(a => corner((P3[a].x + P3[(a + 1) % 3].x) / 2, (P3[a].z + P3[(a + 1) % 3].z) / 2));
              emit([P3[0], m[0], m[2]], depth + 1); emit([m[0], P3[1], m[1]], depth + 1); emit([m[2], m[1], P3[2]], depth + 1); emit([m[0], m[1], m[2]], depth + 1);
              return;
            }
            const c = level((P3[0].x + P3[1].x + P3[2].x) / 3, (P3[0].z + P3[1].z + P3[2].z) / 3);
            const cy = c.onGround ? c.y : c.br ? c.br.y + 0.045 : null;
            if (cy != null && P3.some(v => Math.abs(v.y - cy) <= 0.6)) P3 = P3.map(v => Math.abs(v.y - cy) > 0.6 ? { ...v, y: cy, bridge: false, by: null, gy: cy } : v);
          }
          P3 = P3.map(v => v.by != null && P3.some(u => u.gy != null && Math.abs(u.gy - v.by) < 2.5) ? { ...v, y: v.by, bridge: false } : v);
          if (P3.filter(v => v.bridge).length >= 2) return;
          tri(G, [P3[0].x, P3[0].y, P3[0].z], [P3[1].x, P3[1].y, P3[1].z], [P3[2].x, P3[2].y, P3[2].z], [0, 1, 0], null, [id]);
        };
        emit(tr.map(([x, z]) => corner(x, z)), 0);
      }
      if (kerb) for (const ring of rings) for (let q = 0; q < ring.length; q++) {
        const [x0, z0] = ring[q], [x1, z1] = ring[(q + 1) % ring.length];
        if ((Math.abs(x0 - x1) < 1e-3 && Math.abs(x0 / 32 - Math.round(x0 / 32)) < 1e-4) || (Math.abs(z0 - z1) < 1e-3 && Math.abs(z0 / 32 - Math.round(z0 / 32)) < 1e-4)) continue;
        if (cutQ && cutQ.length && inQuads(cutQ, (x0 + x1) / 2 + ox, (z0 + z1) / 2 + oz)) continue;   // (the pavement gave way to a moved road)
        if (id0 === 1 && NET?.erasePQ?.length) { const mx = (x0 + x1) / 2 + ox, mz = (z0 + z1) / 2 + oz; if (inQuads(NET.erasePQ, mx, mz) && !keepPave(mx, mz)) continue; }
        const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nrm = [-dz / l, 0, dx / l];
        // the kerb top matches surfY and its face reaches well down past the sunk gutter beside it (no slot of sky)
        let ts = [0, 1];
        if (draped || l > 3.5) {
          const raw = [0, 1, ...crossings(x0, z0, x1, z1)];
          if (l > 3.5) { const steps = Math.ceil(l / 3.5); for (let s = 1; s < steps; s++) raw.push(s / steps); }
          raw.sort((a, b) => a - b);
          ts = [raw[0]];
          for (let i = 1; i < raw.length; i++) if (raw[i] - ts[ts.length - 1] > 1e-3) ts.push(raw[i]);
        }
        for (let k = 0; k + 1 < ts.length; k++) {
          const xa = x0 + dx * ts[k], za = z0 + dz * ts[k], xb = x0 + dx * ts[k + 1], zb = z0 + dz * ts[k + 1];
          const topA = surfY(xa, za), topB = surfY(xb, zb);
          const botA = Math.min(topA - 0.36, hAt(xa, za) - 0.42), botB = Math.min(topB - 0.36, hAt(xb, zb) - 0.42);
          quad(G, [xa, botA, za], [xb, botB, zb], [xb, topB, zb], [xa, topA, za], nrm, null, [2]);
        }
      }
    }
  };
  if (!lod) {
  surf('road', 0, 0.05, false);
  surf('plaza', 4, 0.09, false);
  surf('path', 3, 0.07, false);
  surf('pave', 1, 0.17, true);
  out.roofAlleys = alleys.length;
  for (const {x,z,d,ang} of alleys) {
    const ux=Math.cos(ang), uz=Math.sin(ang);
    const corners=[[-0.90,-d/2],[0.90,-d/2],[0.90,d/2],[-0.90,d/2]]
      .map(([w,l])=>[x+ux*w-uz*l,z+uz*w+ux*l]);
    drape([corners[0],corners[1],corners[2]],0.07,3);
    drape([corners[0],corners[2],corners[3]],0.07,3);
  }
  // the roads a merged split deck moved (initMerged), laid along their new line just above the old surfaces
  if (NET && NET.moved) for (const e of NET.moved) {
    if (!(NET.flags[e] & 16) || (NET.flags[e] & 12) || !NET.driveCls.has(NET.cls[e])) continue;   // (decks are drawn as decks)
    const s0 = NET.pstart[e], c0 = NET.pcount[e], Pn = NET.pts, hw = NET.width[e] / 2;
    const nrm = q => { const a = s0 + Math.max(0, q - 1), b = s0 + Math.min(c0 - 1, q + 1), dx = Pn[b * 3] - Pn[a * 3], dz = Pn[b * 3 + 2] - Pn[a * 3 + 2], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
    for (let q = 0; q + 1 < c0; q++) {
      const a = (s0 + q) * 3, b = a + 3, mx = (Pn[a] + Pn[b]) / 2 - ox, mz = (Pn[a + 2] + Pn[b + 2]) / 2 - oz;
      if (mx < 0 || mz < 0 || mx >= TILE || mz >= TILE) continue;
      const na = nrm(q), nb = nrm(q + 1), L = Math.hypot(Pn[b] - Pn[a], Pn[b + 2] - Pn[a + 2]), m = Math.max(1, Math.ceil(L / 3));
      const at = t => { const x = Pn[a] + (Pn[b] - Pn[a]) * t - ox, z = Pn[a + 2] + (Pn[b + 2] - Pn[a + 2]) * t - oz, y = Pn[a + 1] + (Pn[b + 1] - Pn[a + 1]) * t + 0.055;
        let nx = na[0] + (nb[0] - na[0]) * t, nz = na[1] + (nb[1] - na[1]) * t; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
        return [[x + nx * hw, y, z + nz * hw], [x - nx * hw, y, z - nz * hw]]; };
      for (let i = 0; i < m; i++) { const [l0, r0] = at(i / m), [l1, r1] = at((i + 1) / m); quad(G, l0, l1, r1, r0, [0, 1, 0], null, [0]); }
    }
  }
  }

  // ---------------- bridges (decks in ground mesh, structure in struct mesh)
  const S = new Buf(1);
  // what stands under a deck, which its piers and end walls keep clear of: the land cover at a spot (roads,
  // pavements, paths, plazas, water, railway) and the roads and railway lines passing under a line beneath it,
  // as [arc length along the line, half width along it, kind (1 road, 2 railway), its direction, sin of the angle]
  const segX = (ax, az, bx, bz, cx, cz, dx, dz) => {
    const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) return null;
    const qx = cx - ax, qz = cz - az, t = (qx * sz - qz * sx) / den, u = (qx * rz - qz * rx) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [t, u] : null;
  };
  const railSegs = []; { let ci = 0; for (const n of A.railN) { for (let q = 0; q + 1 < n; q++) railSegs.push(A.railC[(ci + q) * 2] / 10, A.railC[(ci + q) * 2 + 1] / 10, A.railC[(ci + q + 1) * 2] / 10, A.railC[(ci + q + 1) * 2 + 1] / 10); ci += n; } }
  const clearOf = c => c === 1 || c === 2 || c === 4 || c === 9 || c === 10 || c === 12;
  const site = {
    abuts: [],   // (v0.96) every abutment wall drawn: x, z, the span's direction, half width, its foot, the deck's underside (out.abuts)
    piers: [],   // every pier drawn: x, z, its axis, half length along it and half width across, foot and top (out.piers)
    ok: (x, z) => {
      for (const [dx, dz] of [[0, 0], [0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9]]) { const px = x + dx, pz = z + dz; if (px < 0 || pz < 0 || px >= TILE || pz >= TILE) continue; if (clearOf(lcAt(px, pz)) || onWalk(px, pz, 0.5) || inRoad(px, pz, 0.5)) return false; }
      for (const P of NET && NET.plat || []) if (x + ox > P.x0 - 1.5 && x + ox < P.x1 + 1.5 && z + oz > P.z0 - 1.5 && z + oz < P.z1 + 1.5) return false;   // nor on a station platform
      return true;
    },
    // a spot clear of the trains' lines (their reach, rail.json) and of the carriageways (with a verge) that
    // pass below a deck at height top, whichever way they run
    clear: (x, z, top, roads = true) => {
      const gx = x + ox, gz = z + oz, k = Math.floor(gx / CUT_CELL) * 65536 + Math.floor(gz / CUT_CELL);
      const near = (C, rec, ids, pad) => { for (const id of ids || []) {
        const o = id * rec, ax = C[o], az = C[o + 2], vx = C[o + 3] - ax, vz = C[o + 5] - az, L2 = vx * vx + vz * vz || 1e-6, t = Math.max(0, Math.min(1, ((gx - ax) * vx + (gz - az) * vz) / L2));
        if (C[o + 1] + (C[o + 4] - C[o + 1]) * t > top - 2) continue;   // up on the deck, not below it
        if (Math.hypot(ax + vx * t - gx, az + vz * t - gz) < C[o + 6] + pad) return true;
      } return false; };
      if (NET && NET.rail && near(NET.rail.seg, RAIL_REC, NET.rail.grid.get(k), 0.8)) return false;
      if (roads && NET && NET.cut && near(NET.cut.seg, CUT_REC, NET.cut.grid.get(k), 2.0)) return false;
      return true;
    },
    supportOk: (x,z,ux,uz,along,across,bottom,top) => {
      if (!supportClear(x+ox,z+oz,ux,uz,along,across,bottom,top)) return false;
      // Cover the whole rotated footing, including the ends of wide abutments.
      const nu = Math.max(1, Math.ceil(2 * along)), nv = Math.max(1, Math.ceil(2 * across));
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
        const u = along * (2 * i / nu - 1), v = across * (2 * j / nv - 1);
        const px = x + ux * u - uz * v, pz = z + uz * u + ux * v;
        if (onWalk(px, pz, 0.72)) return false;   // (the carriageways: supportClear; a pier in a central reservation is right)
      }
      return true;
    },
    wallOk: (ax, az, bx, bz) => { for (let q = 0; q <= 8; q++) { const px = ax + (bx - ax) * q / 8, pz = az + (bz - az) * q / 8; if (px < 0 || pz < 0 || px >= TILE || pz >= TILE) continue; const c = lcAt(px, pz); if (c === 1 || c === 9 || onWalk(px, pz, 0.5) || inRoad(px, pz, 0.5)) return false; } return true; },
    under: (line, cum) => {
      const out = [];
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const p of line) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
      const add = (i, t, ux, uz, half, kind) => {
        const a = line[i], b = line[i + 1], lx = b[0] - a[0], lz = b[2] - a[2], ll = Math.hypot(lx, lz) || 1, ul = Math.hypot(ux, uz) || 1;
        const sin = Math.max(0.3, Math.abs(lx * uz - lz * ux) / (ll * ul));
        out.push([cum[i] + (cum[i + 1] - cum[i]) * t, half / sin, kind, ux / ul, uz / ul, sin]);
      };
      const deckY = (i, t) => line[i][1] + (line[i + 1][1] - line[i][1]) * t;
      if (NET && NET.cut) {
        const C = NET.cut.seg, ids = new Set();
        for (let cx = Math.floor((x0 + ox) / CUT_CELL); cx <= Math.floor((x1 + ox) / CUT_CELL); cx++)
          for (let cz = Math.floor((z0 + oz) / CUT_CELL); cz <= Math.floor((z1 + oz) / CUT_CELL); cz++) for (const id of NET.cut.grid.get(cx * 65536 + cz) || []) ids.add(id);
        for (const id of ids) {
          const o = id * CUT_REC, ax = C[o] - ox, ay = C[o + 1], az = C[o + 2] - oz, bx = C[o + 3] - ox, by = C[o + 4], bz = C[o + 5] - oz;
          for (let i = 0; i + 1 < line.length; i++) {
            const X = segX(line[i][0], line[i][2], line[i + 1][0], line[i + 1][2], ax, az, bx, bz); if (!X) continue;
            if (deckY(i, X[0]) - (ay + (by - ay) * X[1]) < 3) continue;   // not beneath: it joins the deck or runs over it
            add(i, X[0], bx - ax, bz - az, C[o + 6], 1);
          }
        }
      }
      if (NET && NET.rail) {
        const C = NET.rail.seg, ids = new Set();
        for (let cx = Math.floor((x0 + ox) / CUT_CELL); cx <= Math.floor((x1 + ox) / CUT_CELL); cx++)
          for (let cz = Math.floor((z0 + oz) / CUT_CELL); cz <= Math.floor((z1 + oz) / CUT_CELL); cz++) for (const id of NET.rail.grid.get(cx * 65536 + cz) || []) ids.add(id);
        for (const id of ids) {
          const o = id * RAIL_REC, ax = C[o] - ox, ay = C[o + 1], az = C[o + 2] - oz, bx = C[o + 3] - ox, by = C[o + 4], bz = C[o + 5] - oz;
          for (let i = 0; i + 1 < line.length; i++) {
            const X = segX(line[i][0], line[i][2], line[i + 1][0], line[i + 1][2], ax, az, bx, bz); if (!X) continue;
            if (deckY(i, X[0]) - (ay + (by - ay) * X[1]) < 3) continue;   // the line runs on this deck, not under it
            add(i, X[0], bx - ax, bz - az, C[o + 6], 2);
          }
        }
      }
      for (let q = 0; q < railSegs.length; q += 4) {
        const ax = railSegs[q], az = railSegs[q + 1], bx = railSegs[q + 2], bz = railSegs[q + 3];
        for (let i = 0; i + 1 < line.length; i++) {
          const X = segX(line[i][0], line[i][2], line[i + 1][0], line[i + 1][2], ax, az, bx, bz); if (!X) continue;
          if (deckY(i, X[0]) - (hAt(ax + (bx - ax) * X[1], az + (bz - az) * X[1]) + 0.12) < 3) continue;
          add(i, X[0], bx - ax, bz - az, 1.7, 2);
        }
      }
      // one entry per crossing (a polyline meets the line twice where it crosses at one of its vertices)
      out.sort((p, q) => p[0] - q[0]);
      return out.filter((p, k) => !k || Math.abs(p[0] - out[k - 1][0]) > 0.05 || p[2] !== out[k - 1][2]);
    },
  };
  // Covered drivable edges are deliberately omitted from the baked asphalt polygons.
  // Use their network elevation so the lower carriageway stays separate from its overpass.
  // (the ground over them is not carved down to them: carveUnderRoads skips these triangles)
  const coveredFrom = G.p.length / 3;
  if (NET) for (const e of header.edges) {
    if ((NET.flags[e] & 24) !== 24 || (NET.flags[e] & 4)) continue;
    const first = NET.pstart[e], count = NET.pcount[e];
    if (count < 2) continue;
    const centre = (first + Math.floor(count / 2)) * 3;
    if (Math.floor(NET.pts[centre] / TILE) !== header.ix || Math.floor(NET.pts[centre + 2] / TILE) !== header.iz) continue;
    const pts = [];
    for (let q = 0; q < count; q++) {
      const j = (first + q) * 3;
      pts.push([NET.pts[j] - ox, NET.pts[j + 1], NET.pts[j + 2] - oz]);
    }
    ribbonDeck(G, null, pts, NET.width[e], 0, hAt);
  }
  const coveredTo = G.p.length / 3;
  const bm = A.brM, bp = A.brP, deckLines = [];   // every bridge deck as drawn: n, kind, width, then its points (out.deckLines)
  let off = 0;
  for (let k = 0; k < bm.length; k += 4) {
    let n = bm[k], w = bm[k + 1];
    const kind = bm[k + 2], e = bm[k + 3];
    // deck heights come from the network (roadProfile.js aligns decks with their approaches)
    const live = NET && e >= 0 && NET.pcount[e] === n ? NET.pstart[e] : -1;
    let pts = []; for (let q = 0; q < n; q++) pts.push([bp[(off + q) * 3], live >= 0 ? NET.pts[(live + q) * 3 + 1] : bp[(off + q) * 3 + 1], bp[(off + q) * 3 + 2]]);
    off += n;
    // a two-lane road the map split onto two one-lane decks (roadProfile.mergeSplitBridges): one deck, both
    // lanes, on their shared centre line (a's lane is left of it going a's way); the other half draws nothing
    if (NET && NET.mergedB && NET.mergedB.has(e)) continue;
    if (NET && NET.mergedA && NET.mergedA.has(e)) {
      const M = NET.mergedA.get(e), s0 = NET.pstart[e], c0 = NET.pcount[e], Pn = NET.pts, hwA = NET.width[e] / 2;
      pts = [];
      for (let q = 0; q < c0; q++) {
        const a = s0 + Math.max(0, q - 1), b = s0 + Math.min(c0 - 1, q + 1);
        const dx = Pn[b * 3] - Pn[a * 3], dz = Pn[b * 3 + 2] - Pn[a * 3 + 2], l = Math.hypot(dx, dz) || 1;
        // (right of a's travel: -left)
        pts.push([Pn[(s0 + q) * 3] - dz / l * hwA - ox, Pn[(s0 + q) * 3 + 1], Pn[(s0 + q) * 3 + 2] + dx / l * hwA - oz]);
      }
      n = pts.length; w = M.width;
    }
    if (kind === 2 && live < 0) {
      // a railway bridge carries its line at the trains' height (rail.json, 0.2 m below their rails): where the
      // tile's deck sits lower or higher than the line, the deck follows the line. The bridges of the tracks
      // beside a line (sidings, the other pair, junction tracks) are brought up to its level where they sit
      // well below it (the pipeline's deck heights can lie on the road beneath)
      const on = pts.map(p => railY(p[0] + ox, p[2] + oz, 4.5) != null);
      const ys = pts.map(p => { const at = railY(p[0] + ox, p[2] + oz, 4.5); if (at != null) return at; const by = railY(p[0] + ox, p[2] + oz, 40); return by != null && by - 0.2 - p[1] > 1 ? by : null; });
      const cm = [0];
      for (let q = 1; q < n; q++) cm.push(cm[q - 1] + Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][2] - pts[q - 1][2]));
      const got = ys.map((v, q) => v == null ? -1 : q).filter(q => q >= 0);
      // (between the points that found a line the deck runs straight; past the last it holds that level)
      if (got.length) for (let q = 0; q < n; q++) {
        if (ys[q] != null) { pts[q][1] = ys[q] - 0.2; continue; }
        const a = got.filter(g => g < q).pop(), b = got.find(g => g > q);
        pts[q][1] = a != null && b != null ? ys[a] - 0.2 + (ys[b] - ys[a]) * (cm[q] - cm[a]) / (cm[b] - cm[a] || 1) : ys[a ?? b] - 0.2;
      }
      // where no train runs (a chord, a branch, sidings) a railway bridge still clears the roads beneath it:
      // 4.8 m under a 1.2 m deck, its deck rising to that at 1 in 50 from the trains' line or its ends (the
      // trains' own lines climb to clear the roads they cross: build_rail.mjs)
      if (on.some(v => !v) && NET && NET.cut) {
        const C = NET.cut.seg, ids = new Set(), need = [];
        const bx0 = Math.min(...pts.map(p => p[0])) + ox, bx1 = Math.max(...pts.map(p => p[0])) + ox, bz0 = Math.min(...pts.map(p => p[2])) + oz, bz1 = Math.max(...pts.map(p => p[2])) + oz;
        for (let cx = Math.floor(bx0 / CUT_CELL); cx <= Math.floor(bx1 / CUT_CELL); cx++) for (let cz = Math.floor(bz0 / CUT_CELL); cz <= Math.floor(bz1 / CUT_CELL); cz++) for (const id of NET.cut.grid.get(cx * 65536 + cz) || []) ids.add(id);
        for (const id of ids) {
          const o = id * CUT_REC, ax = C[o] - ox, ay = C[o + 1], az = C[o + 2] - oz, bx = C[o + 3] - ox, by = C[o + 4], bz = C[o + 5] - oz;
          for (let q = 0; q + 1 < n; q++) {
            const X = segX(pts[q][0], pts[q][2], pts[q + 1][0], pts[q + 1][2], ax, az, bx, bz); if (!X) continue;
            const deck = pts[q][1] + (pts[q + 1][1] - pts[q][1]) * X[0], road = ay + (by - ay) * X[1];
            // (a road beneath, not one joining the bridge, and not where the trains cross on it)
            if (deck - road > 0.5 && road + 6 > deck && !(on[q] && on[q + 1])) need.push([cm[q] + (cm[q + 1] - cm[q]) * X[0], road + 6]);
          }
        }
        for (const [sv, req] of need) for (let q = 0; q < n; q++) if (!on[q]) pts[q][1] = Math.max(pts[q][1], req - Math.abs(cm[q] - sv) / 50);
      }
    }
    ribbonDeck(G, S, pts, w, kind, hAt, true, 3, site);
    deckLines.push(n, kind, w); for (const p of pts) deckLines.push(p[0], p[1], p[2]);
    if(kind===2) permanentWay(S,pts);
  }
  // spans the pipeline dropped (the M4 over the River Loddon), drawn in the tile holding their middle
  const addedHere = [];
  for (const e of NET ? NET.added : []) {
    const st = NET.pstart[e], n = NET.pcount[e], P = NET.pts;
    let inside = false;
    for (let q = 0; q < n; q++) { const x = P[(st + q) * 3] - ox, z = P[(st + q) * 3 + 2] - oz; if (x > -20 && x < TILE + 20 && z > -20 && z < TILE + 20) inside = true; }
    if (!inside) continue;
    addedHere.push(e);
    const m = Math.floor(n / 2), mx = P[(st + m) * 3] - ox, mz = P[(st + m) * 3 + 2] - oz;
    if (mx < 0 || mx >= TILE || mz < 0 || mz >= TILE) continue;
    const pts = []; for (let q = 0; q < n; q++) pts.push([P[(st + q) * 3] - ox, P[(st + q) * 3 + 1], P[(st + q) * 3 + 2] - oz]);
    ribbonDeck(G, S, pts, NET.width[e], 0, hAt, true, 3, site);
    deckLines.push(n, 0, NET.width[e]); for (const p of pts) deckLines.push(p[0], p[1], p[2]);
  }
  // (v1.2) footbridges the map leaves out: a footpath, cycleway or bridleway on the ground that crosses open water
  // (water on both sides of it, a crossing of 2 to 45 m, not a towpath lying along a bank) is carried over on a
  // timber-and-steel foot deck with parapets, level with the path where it leaves the banks; drawn by the tile
  // holding the crossing's middle
  if (!lod && NET) for (const e of header.edges || []) {
    if ((NET.flags[e] & 12) || NET.driveCls.has(NET.cls[e]) || !/^(footway|path|cycleway|bridleway|pedestrian)$/.test(NET.classes[NET.cls[e]])) continue;
    const st = NET.pstart[e], n = NET.pcount[e], P = NET.pts, line = [];
    for (let q = 0; q < n; q++) line.push([P[(st + q) * 3] - ox, P[(st + q) * 3 + 1], P[(st + q) * 3 + 2] - oz]);
    // the line sampled every metre: position, height, direction, water under it
    const smp = [];
    for (let q = 0; q + 1 < n; q++) {
      const [ax, ay, az] = line[q], [bx, by, bz] = line[q + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
      const m = Math.ceil(L);
      for (let i = 0; i < m; i++) { const t = i / m, x = ax + (bx - ax) * t, z = az + (bz - az) * t; smp.push([x, ay + (by - ay) * t, z, (bx - ax) / L, (bz - az) / L]); }
    }
    if (n) smp.push([...line[n - 1], ...(smp.length ? smp[smp.length - 1].slice(3) : [1, 0])]);
    const wet = ([x, , z]) => x > -60 && z > -60 && x < TILE + 60 && z < TILE + 60 && x >= 0 && z >= 0 && x < TILE && z < TILE && lcAt(x, z) === 4;
    for (let i = 0; i < smp.length;) {
      if (!wet(smp[i])) { i++; continue; }
      let j = i; while (j + 1 < smp.length && wet(smp[j + 1])) j++;
      const a = Math.max(0, i - 2), b = Math.min(smp.length - 1, j + 2), len = b - a, mid = smp[(i + j) >> 1];
      i = j + 1;
      if (len < 3 || len > 47 || a === 0 && i - 1 === 0) continue;
      if (mid[0] < 0 || mid[2] < 0 || mid[0] >= TILE || mid[2] >= TILE) continue;
      const side = [1, -1].every(sg => { for (const d of [2.5, 4]) { const x = mid[0] - mid[4] * d * sg, z = mid[2] + mid[3] * d * sg; if (x < 0 || z < 0 || x >= TILE || z >= TILE || lcAt(x, z) !== 4) return false; } return true; });
      if (!side) continue;
      // level with the banks, never lower than the path's own ends, and clear of the water by 60 cm
      const yA = paveY(smp[a][0], smp[a][2], 0.07), yB = paveY(smp[b][0], smp[b][2], 0.07);
      let top = Math.max(yA, yB);
      for (let k = a; k <= b; k++) {
        const [x,,z] = smp[k], ix = Math.round(x / STEP), iz = Math.round(z / STEP);
        const water = ix >= 0 && iz >= 0 && ix < NT && iz < NT ? A.wl?.[iz * NT + ix] : null;
        const surface = water != null && water !== 32767 ? water / 100 : hAt(x,z);
        top = Math.max(top, surface + 0.6);
      }
      const pts = [];
      for (let k = a; k <= b; k++) { const f = (k - a) / (len || 1), arch = Math.sin(f * Math.PI) * Math.min(0.5, len * 0.02); pts.push([smp[k][0], yA + (top - yA) * Math.min(1, f * 4) + (yB - top) * Math.max(0, f * 4 - 3) + arch, smp[k][2]]); }
      ribbonDeck(G, S, pts, 2.2, 1, hAt, true, 0, site);
      deckLines.push(pts.length, 1, 2.2); for (const p of pts) deckLines.push(p[0], p[1], p[2]);
      (out.footbridges ||= []).push(mid[0] + ox, mid[2] + oz, len);
    }
  }
  // approach slabs: the deck carried on along roads leaving a bridge while they stand above the ground
  // (roadProfile.js net.slabRange); drawn by the tile holding their middle, without parapets
  for (let [e, lo, hi] of NET ? NET.slabs : []) {
    const st = NET.pstart[e], n = NET.pcount[e], P = NET.pts, cum = NET.cum, at = sv => {
      let i = 1; while (i < n - 1 && cum[st + i] < sv) i++;
      const a = st + i - 1, b = st + i, t = Math.max(0, Math.min(1, (sv - cum[a]) / ((cum[b] - cum[a]) || 1)));
      return [P[a * 3] + (P[b * 3] - P[a * 3]) * t - ox, P[a * 3 + 1] + (P[b * 3 + 1] - P[a * 3 + 1]) * t, P[a * 3 + 2] + (P[b * 3 + 2] - P[a * 3 + 2]) * t - oz];
    };
    hi = Math.min(hi, cum[st + n - 1]);
    const m = at((lo + hi) / 2); if (m[0] < 0 || m[0] >= TILE || m[2] < 0 || m[2] >= TILE) continue;
    const pts = [at(lo)]; for (let q = 0; q < n; q++) { const sv = cum[st + q]; if (sv > lo + 0.3 && sv < hi - 0.3) pts.push(at(sv)); } pts.push(at(hi));
    ribbonDeck(G, S, pts, NET.width[e], 0, hAt, false, 3, site);
    deckLines.push(pts.length, 0, NET.width[e]); for (const p of pts) deckLines.push(...p);
  }
  if (lod) {
    { const a = carveUnderRoads(G, tp, tn, tstep, coveredFrom, coveredTo, ox, oz), b = carveRoundBuildings(tp, tn, tstep, out.buildings, ox, oz); if (a || b) terrainNormals(tp, tnor, tn, STEP * tstep); }
    out.ground = G.pack();
    out.struct = S.pack();
    // (v1.7.11) the map's trees for a far tile too, the same ones (and thinned the same way) as it has in full detail,
    // so they stand there before you get near instead of springing up as the full-detail ring reaches them
    const trF = A.tr, trFL = [];
    for (let k = 0; k < trF.length; k += 4) {
      const tx = trF[k], tz = trF[k + 1];
      if (blocked(tx, tz, 0.9) || onTransportDeck(tx, tz, 0.9)) continue;
      // (thinned the same way, and woodland to half, a phone's share of a forest; the ones kept are among those the full
      // tile has, so nothing standing goes as it comes in, the rest of the wood just fills in)
      { const h = (Math.imul(Math.round(tx + ox), 374761393) ^ Math.imul(Math.round(tz + oz), 668265263)) >>> 0; if ((h % 100) >= (lcAt(tx, tz) === 5 ? 50 : 46)) continue; }
      trFL.push(tx, hAt(tx, tz), tz, trF[k + 2] + (trF[k + 3] || 0) * 10);
    }
    out.trees = new Float32Array(trFL);
    return out;
  }
  // a road standing clear of the ground drawn under it (a raised road the ground couldn't be built up under,
  // a slip road climbing beside a cutting the terrain grid can't hold) rides on a deck instead of hanging over
  // the ground. Each tile decks the part of a road inside it and tells the main thread which segments ride on
  // a deck (tiles.js); markings on a decked piece follow the deck (deckOf)
  const deckOf = new Map(), deckSegs = [];
  const addPiece = (e, a, b, hw) => { let l = deckOf.get(e); if (!l) deckOf.set(e, l = []); l.push([a[0], a[1], a[2], b[0], b[1], b[2], hw]); };
  for (let [e, lo, hi] of NET ? NET.slabs : []) {   // approach slabs and links between spans (drawn above)
    const st = NET.pstart[e], n = NET.pcount[e], P = NET.pts, cum = NET.cum;
    for (let q = 0; q + 1 < n; q++) {
      const c0 = cum[st + q], c1 = cum[st + q + 1]; if (c1 < lo || c0 > hi || c1 - c0 < 1e-3) continue;
      const at = sv => { const t = Math.max(0, Math.min(1, (sv - c0) / (c1 - c0))), i = (st + q) * 3; return [P[i] + (P[i + 3] - P[i]) * t - ox, P[i + 1] + (P[i + 4] - P[i + 1]) * t, P[i + 2] + (P[i + 5] - P[i + 2]) * t - oz]; };
      const a = at(Math.max(lo, c0)), b = at(Math.min(hi, c1));
      if (Math.max(a[0], b[0]) < -10 || Math.min(a[0], b[0]) > TILE + 10 || Math.max(a[2], b[2]) < -10 || Math.min(a[2], b[2]) > TILE + 10) continue;
      addPiece(e, a, b, NET.width[e] / 2);
    }
  }
  if (NET && NET.cut) {
    const C = NET.cut.seg, ids = new Set(), runs = new Map();
    for (let cx = Math.floor(ox / CUT_CELL); cx <= Math.floor((ox + TILE) / CUT_CELL); cx++)
      for (let cz = Math.floor(oz / CUT_CELL); cz <= Math.floor((oz + TILE) / CUT_CELL); cz++) for (const id of NET.cut.grid.get(cx * 65536 + cz) || []) ids.add(id);
    for (const id of ids) {
      const o = id * CUT_REC, e = C[o + 7], j = C[o + 8], hw = C[o + 6];
      const sl = NET.slabOf.get(e); if (sl && sl.some(([lo, hi]) => NET.cum[j + 1] >= lo && NET.cum[j] <= hi)) continue;
      // the part of the segment inside this tile
      const ax = C[o] - ox, ay = C[o + 1], az = C[o + 2] - oz, vx = C[o + 3] - ox - ax, vy = C[o + 4] - ay, vz = C[o + 5] - oz - az;
      let t0 = 0, t1 = 1;
      for (const [p0, d] of [[ax, vx], [az, vz]]) {
        if (Math.abs(d) < 1e-9) { if (p0 < 0 || p0 >= TILE) t1 = -1; continue; }
        const ta = (0 - p0) / d, tb = (TILE - p0) / d;
        t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
      }
      if (t1 - t0 < 1e-4) continue;
      let sag = 0;
      for (let q = 0; q <= 4; q++) { const t = t0 + (t1 - t0) * q / 4; sag = Math.max(sag, ay + vy * t - (hAt(Math.min(TILE - 1e-3, ax + vx * t), Math.min(TILE - 1e-3, az + vz * t)) + 0.05)); }
      if (sag <= 0.25) continue;
      const at = t => [ax + vx * t, ay + vy * t, az + vz * t];
      if (!runs.has(e)) runs.set(e, []);
      runs.get(e).push({ j, t0, t1, a: at(t0), b: at(t1), hw });
    }
    for (const [e, list] of runs) {
      // consecutive pieces of a road make one deck; where a piece stops at the tile edge the deck goes on in
      // the neighbour, so no end wall there
      list.sort((p, q) => p.j - q.j);
      let cur = null;
      const flush = () => { if (cur) { ribbonDeck(G, S, cur.pts, cur.hw * 2, 0, hAt, false, (cur.c0 ? 0 : 1) | (cur.c1 ? 0 : 2), site); deckLines.push(cur.pts.length, 0, cur.hw*2); for (const p of cur.pts) deckLines.push(...p); } cur = null; };
      for (const p of list) {
        if (cur && p.j === cur.j + 1 && cur.t1 === 1 && p.t0 === 0) { cur.pts.push(p.b); cur.j = p.j; cur.t1 = p.t1; cur.c1 = p.t1 < 1; }
        else { flush(); cur = { pts: [p.a, p.b], hw: p.hw, c0: p.t0 > 0, c1: p.t1 < 1, j: p.j, t1: p.t1 }; }
        deckSegs.push(p.j); addPiece(e, p.a, p.b, p.hw);
      }
      flush();
    }
  }
  out.decks = new Int32Array(deckSegs);
  out.deckLines = new Float32Array(deckLines);
  out.piers = new Float32Array(site.piers);
  out.abuts = new Float32Array(site.abuts);
  buildBarriers(S, header.ix, header.iz, ox, oz);
  // ---------------- rails
  {
    const C = A.railC; let ci = 0;
    for (const n of A.railN) {
      const pts = []; for (let q = 0; q < n; q++) pts.push([C[(ci + q) * 2] / 10, C[(ci + q) * 2 + 1] / 10]);
      ci += n;
      permanentWay(S,pts.map(([x,z])=>[x,hAt(x,z)+.12,z]));
      strip(G, pts, 0, 3.2, p => hAt(p[0], p[1]) + 0.12, 9);
    }
  }
  // ---------------- walls / fences / hedges
  const wallCol = [], hedgeSegs = [];
  // breakables (main thread: breakables.js). Each record is BR floats: kind, first vertex and vertex count in
  // the struct mesh, x0 z0 x1 z1 (a point prop keeps its heading in x1), thickness or radius, height,
  // attached-wire range, next-span range, ground y. Kinds: 1 telegraph pole, 2 wheelie bin, 3 litter bin,
  // 4 bench, 5 pillar box, 7 hedge section, 8 fence panel, 9 low garden wall section, 10 garden shrub
  const brk = [], vtx = () => S.p.length / 3;
  const brkRec = (kind, v0, x0, z0, x1, z1, th, h) => { brk.push(kind, v0, vtx() - v0, x0, z0, x1, z1, th, h, 0, 0, 0, 0, hAt(x0, z0)); return brk.length / BR - 1; };
  // hedges, fences and low walls are built in short sections, each its own breakable (not a static collider)
  const breakWall = (pts, th, h, id, kind, piece) => {
    for (let q = 0; q < pts.length - 1; q++) {
      const [ax, az] = pts[q], [bx, bz] = pts[q + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.05) continue;
      const n = Math.max(1, Math.round(L / piece));
      for (let i = 0; i < n; i++) {
        const A0 = [ax + (bx - ax) * i / n, az + (bz - az) * i / n], B0 = [ax + (bx - ax) * (i + 1) / n, az + (bz - az) * (i + 1) / n];
        const v0 = vtx();
        // a hedge's solid core sits inside its leafy bushes (plantings), which give it its shape
        if (id === 3) hedgeCore(S, A0, B0, th * 0.62, h * 0.9, hAt, id); else wall(S, [A0, B0], th, h, hAt, id);
        brkRec(kind, v0, A0[0], A0[1], B0[0], B0[1], th, h);
      }
    }
  };
  {
    const C = A.wlC, M = A.wlM; let ci = 0;
    for (let k = 0; k < M.length; k += 3) {
      const n = M[k], kind = M[k + 1], h = M[k + 2];
      const pts = []; for (let q = 0; q < n; q++) pts.push([C[(ci + q) * 2] / 10, C[(ci + q) * 2 + 1] / 10]);
      ci += n;
      if (kind === 6) continue; // tree rows handled as trees by the pipeline
      const th = kind === 2 ? 0.8 : kind === 1 ? 0.06 : kind === 5 ? 0.1 : 0.25;
      const id = kind === 2 ? 3 : kind === 1 ? 2 : kind === 5 ? 4 : 1;
      for (const run of clearRuns(pts, th / 2, kind === 1 || kind === 2)) {
        if (id === 3) for (let q = 0; q < run.length - 1; q++) hedgeSegs.push(run[q][0], run[q][1], run[q + 1][0], run[q + 1][1], h, th);
        // hedges, fences and low walls give way to a car; walls, retaining walls and guard rails don't
        const bk = lod ? 0 : kind === 2 ? 7 : kind === 1 && h <= 2.2 ? 8 : kind === 0 && h <= 1.1 ? 9 : 0;
        if (bk) { breakWall(run, th, h, id, bk, bk === 7 ? 1.6 : bk === 8 ? 1.9 : 1.2); continue; }
        wall(S, run, th, h, hAt, id);
        if (id === 3) wall(S, run, th * 0.62, h * 0.36, (x, z) => hAt(x, z) + h * 0.72, id);
        for (let q = 0; q < run.length - 1; q++) wallCol.push(run[q][0], run[q][1], run[q + 1][0], run[q + 1][1], h);
      }
    }
  }
  for (const [a, b] of out.buildings.rearFences || []) {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
    let clear = true;
    for (let i = 0; i <= steps && clear; i++) {
      const x = a[0] + (b[0] - a[0]) * i / steps, z = a[1] + (b[1] - a[1]) * i / steps;
      clear = x > 1 && z > 1 && x < TILE - 1 && z < TILE - 1 &&
        lcAt(x, z) === 11 && !blocked(x, z, 0.7) && !pedestrianSpace(x, z, 1);
    }
    if (clear) {
      breakWall([a, b], 0.10, 1.18, 2, 8, 1.8);
      out.buildings.rearFencesPlaced = (out.buildings.rearFencesPlaced || 0) + 1;
    }
  }
  // ---------------- front gardens: boundary hedge / low wall with a driveway or path gap (inferred)
  for (const [x0, z0, x1, z1, nx, nz, t, seed, cls] of out.buildings.gardens || []) {
    const r = (seed * 7919) % 100 / 100, style = r < 0.4 ? 'hedge' : r < 0.82 ? 'wall' : 'open';
    const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l;
    const drive = t > 4.5 && l > 6 && seed % 2 === 0;
    const gw = drive ? 3.0 : 1.1;
    const gs = drive ? (seed % 3 === 0 ? 0.3 : l - gw - 0.3) : (seed % 4 < 2 ? l * 0.3 : l * 0.62);
    const P = (s_, o) => [x0 + ux * s_ + nx * o, z0 + uz * s_ + nz * o];
    if (style !== 'open') {
      const h = style === 'hedge' ? 0.95 + r * 0.5 : 0.62, th = style === 'hedge' ? 0.6 : 0.24, id = style === 'hedge' ? 3 : 1;
      for (const [a, b] of [[-0.2, gs], [gs + gw, l + 0.2]]) if (b - a > 0.4) for (const [A0, B0] of clearRuns([P(a, t), P(b, t)], th / 2, true).map(r => [r[0], r[r.length - 1]])) {
        if (id === 3) hedgeSegs.push(A0[0], A0[1], B0[0], B0[1], h, th);
        if (!lod) { breakWall([A0, B0], th, h, id, id === 3 ? 7 : 9, id === 3 ? 1.6 : 1.2); continue; }
        wall(S, [A0, B0], th, h, hAt, id); if (id === 3) wall(S, [A0, B0], th * 0.62, h * 0.36, (x, z) => hAt(x, z) + h * 0.72, id);
        wallCol.push(A0[0], A0[1], B0[0], B0[1], h);
      }
    }
    // driveway (block paving or tarmac) or front path (flags) from the gap to the house
    const surfId = drive ? (seed % 5 < 3 ? 4 : 0) : 1, lift = drive ? 0.08 : 0.09;
    // Follow the terrain from the door to the pavement. Blend into its actual
    // kerb height at the street end, including on sloping front gardens.
    const rows = Math.max(1, Math.ceil(t / 1.5));
    const sidePoint = (along, f) => {
      const [x, z] = P(along, 0.05 + f * (t + 0.25));
      const door = hAt(x, z) + lift;
      const blend = smooth01(0.4, 1, f);
      return [x, door + (paveY(x, z) - door) * blend, z];
    };
    let left = sidePoint(gs, 0), right = sidePoint(gs + gw, 0);
    for (let j = 1; j <= rows; j++) {
      const nextLeft = sidePoint(gs, j / rows), nextRight = sidePoint(gs + gw, j / rows);
      quad(G, left, right, nextRight, nextLeft, [0, 1, 0], null, [surfId]);
      left = nextLeft; right = nextRight;
    }
    // wheelie bins by the house, away from the path (general waste black/grey, recycling blue or green)
    if (!lod && seed % 7 !== 0 && l > 3.5) {
      const sb = gs > l / 2 ? 0.45 : l - 1.35, ang = Math.atan2(uz, ux);
      for (let k = 0; k < (seed % 3 ? 2 : 1); k++) {
        const [bx, bz] = P(sb + k * 0.68, 0.55), y = hAt(bx, bz), v0 = vtx();
        if (blocked(bx, bz, 0.45)) continue;   // a garden drawn over the carriageway: no bin in the road
        wheelieBin(S, bx, y, bz, ang, k ? [11, 12][seed % 2] : (seed % 4 ? 10 : 17));
        if (!lod) brkRec(2, v0, bx, bz, ang, 0, 0.36, 1.1);
      }
    }
    // shrubs and a flower bed in the front garden, kept off the driveway
    if (!lod && style !== 'open') {
      const spots = [];
      if (gs > 1.3) spots.push(Math.max(0.4, gs * 0.45));
      if (l - (gs + gw) > 1.3) spots.push(Math.min(l - 0.4, gs + gw + (l - gs - gw) * 0.55));
      spots.forEach((sv, i) => {
        const [sx, sz] = P(sv, Math.min(Math.max(t * 0.42, 0.8), 2.2)), sv0 = vtx(), ss = 0.46 + ((seed + i) % 4) * 0.07;
        if (blocked(sx, sz, ss * 0.45)) return;   // (a garden drawn over a carriageway)
        shrub(S, sx, hAt(sx, sz), sz, ss);
        if (!lod) brkRec(10, sv0, sx, sz, 0, 0, ss * 0.45, ss);
      });
      if (seed % 4 !== 0) {
        const sv = Math.min(l - 0.35, Math.max(0.35, drive ? gs + gw + 0.55 : l * 0.5));
        const [sx, sz] = P(sv, 0.45);
        if (!blocked(sx, sz, 1.2)) bloom(S, sx, hAt(sx, sz), sz, Math.atan2(uz, ux), drive ? 0.75 : 1.2, [19, 20, 21][seed % 3]);
      }
    }
  }
  // ---------------- street life (inferred): telegraph poles and wires along residential roads, the odd
  // pillar box, litter bins and benches along pedestrian ways
  if (!lod && NET) {
    const inTile = (x, z) => x >= 0 && x < TILE && z >= 0 && z < TILE;
    // eave anchor of each house front (for telegraph drop wires): mid front wall, just under the eaves
    const drops = (out.buildings.gardens || []).map(([x0, z0, x1, z1, nx, nz, , , , eave]) => [(x0 + x1) / 2 + nx * 0.15, (z0 + z1) / 2 + nz * 0.15, eave, 0]);
    const h32i = v => { v = Math.imul(v ^ (v >>> 16), 0x45d9f3b); v = Math.imul(v ^ (v >>> 16), 0x45d9f3b); return (v ^ (v >>> 16)) >>> 0; };
    for (const e of header.edges) {
      const cn = NET.classes[NET.cls[e]], st = NET.pstart[e], n = NET.pcount[e], w = NET.width[e];
      const pts = []; let cum = 0;
      for (let i = 0; i < n; i++) { const x = NET.pts[(st + i) * 3] - ox, z = NET.pts[(st + i) * 3 + 2] - oz; if (i) cum += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]); pts.push([x, z, cum]); }
      if (cum < 10) continue;
      const at = (sv, off) => {
        let i = 1; while (i < pts.length - 1 && pts[i][2] < sv) i++;
        const a = pts[i - 1], b = pts[i], L = Math.max(1e-3, b[2] - a[2]), t = Math.min(1, Math.max(0, (sv - a[2]) / L));
        const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
        return [a[0] + (b[0] - a[0]) * t - dz * off, a[1] + (b[1] - a[1]) * t + dx * off, Math.atan2(dz, dx)];
      };
      const hh = h32i(e + 7);
      if (/^(residential|unclassified|living_street)$/.test(cn) && hh % 5 < 3) {
        const side = hh & 1 ? 1 : -1, off = side * (w / 2 + 0.9), sp = 32, s0 = 4 + (hh % 14);
        let prev = null;
        for (let sv = s0; sv < cum - 4; sv += sp) {
          const [x, z] = at(sv, off); if (!inTile(x, z) || blocked(x, z, 0.6)) { prev = null; continue; }
          const y = hAt(x, z), top = y + 8.4, p0 = vtx();
          box(S, x, y, z, 0, 0.13, 4.2, 0.13, 15);
          const [, , ang] = at(sv, off);
          box(S, x, top - 0.35, z, ang + Math.PI / 2, 0.55, 0.05, 0.06, 15);
          const rec = brkRec(1, p0, x, z, ang, 0, 0.15, 8.4), w0 = vtx();
          // service drops: the fan of thin cables from the pole to the eaves of the nearest houses
          let nd = 0;
          for (const g of drops) {
            if (nd >= 5) break;
            const ddx = g[0] - x, ddz = g[1] - z, dd = ddx * ddx + ddz * ddz;
            if (dd > 26 * 26 || dd < 9 || g[3]) continue;
            g[3] = 1; nd++;
            sagWire(S, [x, top - 0.55, z], [g[0], g[2] - 0.25, g[1]], 0.25 + Math.sqrt(dd) * 0.012, 3);
          }
          if (prev) {
            const s0 = vtx();
            for (const o of [-0.4, 0, 0.4]) sagWire(S, [prev[0] + Math.cos(prev[2] + Math.PI / 2) * o, prev[1] - 0.3, prev[3] + Math.sin(prev[2] + Math.PI / 2) * o], [x + Math.cos(ang + Math.PI / 2) * o, top - 0.3, z + Math.sin(ang + Math.PI / 2) * o], 0.45);
            // the span hangs between two poles, so either one falling takes it down: it is the tail of this
            // pole's wire range and the earlier pole's 'next span'
            brk[prev[4] * BR + 11] = s0; brk[prev[4] * BR + 12] = vtx() - s0;
          }
          brk[rec * BR + 9] = w0; brk[rec * BR + 10] = vtx() - w0;                 // drop wires + span back
          prev = [x, top, ang, z, rec];
        }
        if (hh % 23 === 0) { const [x, z, ang] = at(Math.min(8, cum / 2), -side * (w / 2 + 0.7)); if (inTile(x, z) && !blocked(x, z, 0.5)) { const v0 = vtx(); pillarBox(S, x, hAt(x, z), z, ang); brkRec(5, v0, x, z, ang, 0, 0.27, 1.56); } }
      }
      if (header.core && /^(primary|secondary|tertiary)$/.test(cn)) {
        // high-street furniture on the pavement edge: litter bins, the odd bench
        for (let sv = 10 + (hh % 25); sv < cum - 6; sv += 42) {
          const sd = (Math.round(sv) & 1) ? 1 : -1, [x, z, ang] = at(sv, sd * (w / 2 + 0.55)); if (!inTile(x, z) || blocked(x, z, 1.2)) continue;
          const y = paveY(x, z, 0.17) - 0.01, v0 = vtx();
          if ((h32i(e * 17 + Math.round(sv)) % 5) === 0) { bench(S, x, y, z, ang + (sd > 0 ? 0 : Math.PI)); brkRec(4, v0, x - Math.cos(ang) * 0.9, z - Math.sin(ang) * 0.9, x + Math.cos(ang) * 0.9, z + Math.sin(ang) * 0.9, 0.5, 0.75); }
          else { litterBin(S, x, y, z); brkRec(3, v0, x, z, 0.3, 0, 0.29, 1.05); }
        }
      }
      if (/^(pedestrian|footway)$/.test(cn) && (header.core || /pedestrian/.test(cn))) {
        for (let sv = 8 + (hh % 20); sv < cum - 3; sv += 32) {
          const [x, z, ang] = at(sv, (hh & 2 ? 1 : -1) * (w / 2 + 0.5)); if (!inTile(x, z) || blocked(x, z, 1.2)) continue;
          const y = paveY(x, z, 0.10), v0 = vtx();
          if ((h32i(e * 31 + Math.round(sv)) & 3) === 0) { bench(S, x, y, z, ang); brkRec(4, v0, x - Math.cos(ang) * 0.9, z - Math.sin(ang) * 0.9, x + Math.cos(ang) * 0.9, z + Math.sin(ang) * 0.9, 0.5, 0.75); }
          else { litterBin(S, x, y, z); brkRec(3, v0, x, z, 0.3, 0, 0.29, 1.05); }
        }
      }
    }
    // shop planters on the pavement in front of a retail frontage
    for (const [x0, z0, x1, z1, nx, nz, len, seed] of out.buildings.planters || []) {
      const ux = (x1 - x0) / len, uz = (z1 - z0) / len, ang = Math.atan2(uz, ux);
      for (const f of [0.22, 0.78]) {
        const x = x0 + ux * len * f + nx * 0.45, z = z0 + uz * len * f + nz * 0.45;
        if (x < 0 || z < 0 || x >= TILE || z >= TILE) continue;
        bloom(S, x, hAt(x, z), z, ang, 0.85, [19, 21, 20][seed % 3]);
      }
    }
  }
  // ---------------- town-centre dressing (v0.69.2, streetDressing.js): planters, benches, street trees, bins, cycle
  // stands, little lawns, pillar boxes, telephone boxes and bollards in the pedestrian precincts and squares
  const dressTrees = [];
  if (!lod && NET) {
    const ring = (x, z, ang, L, W, h) => { const ca = Math.cos(ang), sa = Math.sin(ang), P = (u, w) => [x + u * ca - w * sa, z + u * sa + w * ca]; const c = [P(-L / 2, -W / 2), P(L / 2, -W / 2), P(L / 2, W / 2), P(-L / 2, W / 2)]; for (let q = 0; q < 4; q++) wallCol.push(c[q][0], c[q][1], c[(q + 1) % 4][0], c[(q + 1) % 4][1], h); };
    const benchAt = (x, y, z, ang) => { const v0 = vtx(); bench(S, x, y, z, ang); brkRec(4, v0, x - Math.cos(ang) * 0.9, z - Math.sin(ang) * 0.9, x + Math.cos(ang) * 0.9, z + Math.sin(ang) * 0.9, 0.5, 0.75); };
    const binAt = (x, y, z) => { const v0 = vtx(); litterBin(S, x, y, z); brkRec(3, v0, x, z, 0.3, 0, 0.29, 1.05); };
    const tree = (x, y, z, h) => { if (!blocked(x, z, 0.6)) dressTrees.push(x, y, z, 2 + 10 * h); };
    const L = (x, z, ang, u, w) => [x + u * Math.cos(ang) - w * Math.sin(ang), z + u * Math.sin(ang) + w * Math.cos(ang)];
    // (and never in a car park: the pipeline's plaza polygons include amenity=parking, laid as tarmac with bays)
    const inPark = (x, z, r) => carParks.some(p => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]].some(([a, b]) => inPoly(p.rings, x + a, z + b)));
    const dBlocked = (x, z, r = 0.5) => blocked(x, z, r) || inPark(x, z, Math.max(r, 2.5));
    for (const it of planDressing(lc, ox, oz, dBlocked)) {
      if (dBlocked(it.x, it.z, 3.8)) continue;
      const { x, z, ang, seed } = it, y = hAt(x, z) + 0.08;
      if (it.kind === 'planterBenches' || it.kind === 'planterBin') {
        const Lp = 2.8 + (seed & 3) * 0.3, Wp = 1.3;
        raisedPlanter(S, x, y, z, ang, Lp, Wp, seed); ring(x, z, ang, Lp, Wp, 0.55);
        if (it.kind === 'planterBenches') for (const sd of [-1, 1]) { const [bx, bz] = L(x, z, ang, 0, sd * (Wp / 2 + 0.75)); benchAt(bx, hAt(bx, bz) + 0.08, bz, sd > 0 ? ang : ang + Math.PI); }
        else { const [bx, bz] = L(x, z, ang, Lp / 2 + 0.6, 0); binAt(bx, hAt(bx, bz) + 0.08, bz); }
      } else if (it.kind === 'treeSeat') {
        treeSeat(S, x, y, z, ang); ring(x, z, ang, 1.9, 1.9, 0.45); tree(x, y, z, 6 + (seed & 3));
      } else if (it.kind === 'treeStands') {
        boxL(S, x, z, ang, 0, 0, y - 0.04, 0.6, 0.03, 0.6, 10); tree(x, y, z, 6 + (seed & 3));
        { const [bx, bz] = L(x, z, ang, -1.3, 0); binAt(bx, hAt(bx, bz) + 0.08, bz); }
        for (const u of [1.4, 2.4]) { const [sx, sz] = L(x, z, ang, u, 0), v0 = vtx(); sheffield(S, sx, hAt(sx, sz) + 0.08, sz, ang + Math.PI / 2); brkRec(3, v0, sx, sz, 0.3, 0, 0.4, 0.8); }
      } else if (it.kind === 'green') {
        // a little raised lawn: a stone kerb round grass, shrubs at the corners, a tree, a bench facing it
        const Lg = 5.5, Wg = 3.4;
        for (const sd of [-1, 1]) { boxL(S, x, z, ang, 0, sd * (Wg / 2 - 0.08), y, Lg / 2, 0.12, 0.08, 0); boxL(S, x, z, ang, sd * (Lg / 2 - 0.08), 0, y, 0.08, 0.12, Wg / 2 - 0.16, 0); }
        boxL(S, x, z, ang, 0, 0, y, Lg / 2 - 0.16, 0.1, Wg / 2 - 0.16, 3);
        for (const [u, w] of [[-1.9, -1], [1.9, 1], [-1.9, 1]]) { const [sx, sz] = L(x, z, ang, u, w); shrub(S, sx, y + 0.2, sz, 0.8); }
        for (const u of [-0.6, 0.2, 1.0]) { const [fx, fz] = L(x, z, ang, u, -1.1); bloom(S, fx, y + 0.18, fz, ang, 0.6, [19, 20, 21][(seed >>> 4) % 3]); }
        tree(...L(x, z, ang, 1.4, -0.3).flatMap((v, i) => i ? [y, v] : [v]), 7 + (seed & 1));
        ring(x, z, ang, Lg, Wg, 0.25);
        const [bx, bz] = L(x, z, ang, 0, Wg / 2 + 0.9); benchAt(bx, hAt(bx, bz) + 0.08, bz, ang + Math.PI);
      } else if (it.kind === 'pillarBox') {
        const v0 = vtx(); pillarBox(S, x, y, z, ang); brkRec(5, v0, x, z, ang, 0, 0.27, 1.56);
      } else if (it.kind === 'phoneBox') {
        phoneBox(S, x, y, z, ang); ring(x, z, ang, 1.06, 1.06, 2.5);
      } else if (it.kind === 'bollard') {
        const v0 = vtx(); bollard(S, x, y, z); brkRec(5, v0, x, z, 0, 0, 0.1, 1.0);
      }
    }
    // Pocket planters, benches & little lawns in empty urban tarmac/plaza spaces (v0.74)
    for (const it of infillProps) {
      if (dBlocked(it.x, it.z, 3.8)) continue;
      const { x, z, ang, seed } = it, y = hAt(x, z) + 0.08;
      if (it.kind === 'planterBenches') {
        const Lp = 2.8 + (seed & 3) * 0.3, Wp = 1.3;
        raisedPlanter(S, x, y, z, ang, Lp, Wp, seed); ring(x, z, ang, Lp, Wp, 0.55);
        for (const sd of [-1, 1]) { const [bx, bz] = L(x, z, ang, 0, sd * (Wp / 2 + 0.75)); benchAt(bx, hAt(bx, bz) + 0.08, bz, sd > 0 ? ang : ang + Math.PI); }
      } else if (it.kind === 'treeSeat') {
        treeSeat(S, x, y, z, ang); ring(x, z, ang, 1.9, 1.9, 0.45); tree(x, y, z, 6 + (seed & 3));
      } else if (it.kind === 'green') {
        const Lg = 5.2, Wg = 3.2;
        for (const sd of [-1, 1]) { boxL(S, x, z, ang, 0, sd * (Wg / 2 - 0.08), y, Lg / 2, 0.12, 0.08, 0); boxL(S, x, z, ang, sd * (Lg / 2 - 0.08), 0, y, 0.08, 0.12, Wg / 2 - 0.16, 0); }
        boxL(S, x, z, ang, 0, 0, y, Lg / 2 - 0.16, 0.1, Wg / 2 - 0.16, 3);
        for (const [u, w] of [[-1.7, -0.9], [1.7, 0.9], [-1.7, 0.9]]) { const [sx, sz] = L(x, z, ang, u, w); shrub(S, sx, y + 0.2, sz, 0.8); }
        for (const u of [-0.6, 0.2, 1.0]) { const [fx, fz] = L(x, z, ang, u, -1.0); bloom(S, fx, y + 0.18, fz, ang, 0.65, [19, 20, 21][(seed >>> 4) % 3]); }
        tree(...L(x, z, ang, 1.3, -0.2).flatMap((v, i) => i ? [y, v] : [v]), 7 + (seed & 1));
        ring(x, z, ang, Lg, Wg, 0.25);
        const [bx, bz] = L(x, z, ang, 0, Wg / 2 + 0.85); benchAt(bx, hAt(bx, bz) + 0.08, bz, ang + Math.PI);
      }
    }
    // Landscaped roundabout islands (v0.74): stone kerb, lush turf, vibrant flowerbeds, shrubs & trees
    const rbs = NET.rbByTile?.get(header.key);
    if (rbs) for (const rb of rbs) {
      const lx = rb.cx - ox, lz = rb.cz - oz;
      if (lx < 4 || lz < 4 || lx > TILE - 4 || lz > TILE - 4) continue;
      const r = Math.min(rb.rIn, 18);
      if (r < 2.2) continue;
      const y = hAt(lx, lz) + 0.08;
      const seed = (Math.round(rb.cx) * 73856093 ^ Math.round(rb.cz) * 19349663) >>> 0;
      // Low stone kerb + raised turf bed (two rotated squares form an octagonal island with 0 extra draw calls)
      const turfR = Math.max(1.4, r * 0.72);
      for (const ang of [0, Math.PI / 4]) {
        boxL(S, lx, lz, ang, 0, 0, y, turfR, 0.18, turfR, 0);
        boxL(S, lx, lz, ang, 0, 0, y + 0.12, turfR - 0.22, 0.14, turfR - 0.22, 3);
      }
      // Colourful outer flowerbed ring
      const nF = Math.min(16, Math.max(6, Math.round(r * 1.6)));
      const fr = Math.max(1.1, r * 0.54);
      for (let i = 0; i < nF; i++) {
        const a = (i / nF) * Math.PI * 2;
        const fx = lx + Math.cos(a) * fr, fz = lz + Math.sin(a) * fr;
        bloom(S, fx, y + 0.22, fz, a + Math.PI / 2, 0.75, [19, 20, 21][(seed + i) % 3]);
      }
      // Ring of evergreen shrubs
      const nS = Math.min(10, Math.max(4, Math.round(r * 0.85)));
      const sr = Math.max(0.9, r * 0.34);
      for (let i = 0; i < nS; i++) {
        const a = (i / nS) * Math.PI * 2 + 0.35;
        const sx = lx + Math.cos(a) * sr, sz = lz + Math.sin(a) * sr;
        shrub(S, sx, y + 0.24, sz, 0.85 + ((seed + i) & 3) * 0.14);
      }
      // Central ornamental tree (or trio on big roundabouts)
      if (r >= 4.2) tree(lx, y + 0.16, lz, 7 + (seed & 3));
      if (r >= 10.5) {
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + (seed & 7) * 0.3;
          tree(lx + Math.cos(a) * r * 0.42, y + 0.16, lz + Math.sin(a) * r * 0.42, 6 + ((seed + i) & 3));
        }
      }
    }
  }
  // ---------------- (v1.2) railings and retaining walls along the paving's drops
  // Every edge of a pavement, path or plaza is walked in pieces of a metre or less; where the ground just beyond it
  // (whatever is drawn there, a road, a deck, another paving, or the terrain) is more than a metre below the paving
  // just inside, the edge gets a retaining wall face down to the lower ground and a steel railing on top, which the
  // walker can't pass (a collision line from the bottom of the wall to the top of the rail). Edges along the 32 m
  // clipping grid, against a building, or where the ground beyond runs off the tile are left alone.
  const railCol = DECK_COL || []; DECK_COL = null;
  if (!lod) {
    const GP = G.p, GX = G.x, gi = new Map(), RC = 4;
    const indexG = v0 => { for (let v = v0; v + 2 < GP.length / 3; v += 3) {
      const id = GX[v]; if (id > 6) continue;
      const x0 = Math.min(GP[v * 3], GP[v * 3 + 3], GP[v * 3 + 6]), x1 = Math.max(GP[v * 3], GP[v * 3 + 3], GP[v * 3 + 6]);
      const z0 = Math.min(GP[v * 3 + 2], GP[v * 3 + 5], GP[v * 3 + 8]), z1 = Math.max(GP[v * 3 + 2], GP[v * 3 + 5], GP[v * 3 + 8]);
      if (x1 - x0 > 80 || z1 - z0 > 80) continue;
      for (let cx = Math.floor(x0 / RC); cx <= Math.floor(x1 / RC); cx++) for (let cz = Math.floor(z0 / RC); cz <= Math.floor(z1 / RC); cz++) { const k = cx * 4096 + cz; let l = gi.get(k); if (!l) gi.set(k, l = []); l.push(v); }
    } };
    indexG(0);
    const drawnAt = (x, z, out) => {
      out.length = 0;
      for (const v of gi.get(Math.floor(x / RC) * 4096 + Math.floor(z / RC)) || []) {
        const ax = GP[v * 3], az = GP[v * 3 + 2], bx = GP[v * 3 + 3], bz = GP[v * 3 + 5], cx = GP[v * 3 + 6], cz = GP[v * 3 + 8];
        const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(det) < 1e-9) continue;
        const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det, l3 = 1 - l1 - l2;
        if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
        out.push(l1 * GP[v * 3 + 1] + l2 * GP[v * 3 + 4] + l3 * GP[v * 3 + 7]);
      }
      return out;
    };
    const tmp = [], onGrid = (a, b) => (Math.abs(a[0] - b[0]) < 1e-3 && Math.abs(a[0] / 32 - Math.round(a[0] / 32)) < 1e-4) || (Math.abs(a[1] - b[1]) < 1e-3 && Math.abs(a[1] / 32 - Math.round(a[1] / 32)) < 1e-4);
    // a sloped bar between two points: four faces of a box hw wide and hh high
    const bar = (a, b, hw, hh, id) => {
      const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * hw, nz = dx / l * hw;
      const A0 = [a[0] + nx, a[1], a[2] + nz], A1 = [a[0] - nx, a[1], a[2] - nz], B0 = [b[0] + nx, b[1], b[2] + nz], B1 = [b[0] - nx, b[1], b[2] - nz];
      const up = (P, h) => [P[0], P[1] + h, P[2]];
      quad(S, A0, B0, up(B0, hh), up(A0, hh), [nx, 0, nz], null, [17]);
      quad(S, B1, A1, up(A1, hh), up(B1, hh), [-nx, 0, -nz], null, [17]);
      quad(S, up(A0, hh), up(B0, hh), up(B1, hh), up(A1, hh), [0, 1, 0], null, [17]);
      quad(S, A1, B1, B0, A0, [0, -1, 0], null, [17]);
    };
    // (v1.7.9) quaysides: along a narrow river where the bank stands well above the water (a town's river runs
    // between walls) the bank is laid level out to the waterline as block paving (the terrain's 4 m grid can only
    // slope down to the cut bed: the ragged grey banks there were), at the height of the highest ground or paving
    // within 5 m behind it (smoothed along the quay), with a brick wall from there down under the water, a stone
    // coping and a railing (a collision line, as along a paving's retaining wall). Built before the pavings'
    // retaining walls, which then find the quay beside them, not the drop it covers.
    if (HB?.narrow && A.wtP?.length) {
      const NW = HB.narrow, WC = A.wtC, WR = A.wtR, WP = A.wtP, g0 = GP.length / 3;
      const wlAt = (x, z) => { const i0 = Math.round(x / STEP), j0 = Math.round(z / STEP); let v = 32767;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const i = i0 + a, j = j0 + b; if (i < 0 || j < 0 || i >= NT || j >= NT) continue; const q = j * NT + i; if (NW[q] && A.wl[q] < v) v = A.wl[q]; }
        return v === 32767 ? null : v / 100; };
      const LIFT = { 2: 0.17, 12: 0.09, 10: 0.07 };
      // a public bank (hard ground, grass, a park, scrub, waste ground, a car park) or a paving: not a garden, a field,
      // woods or a building's plot
      const QOK = new Set([0, 2, 7, 8, 10, 12, 15, 17, 18]);
      const inT = (x, z) => x > 0.5 && z > 0.5 && x < TILE - 0.5 && z < TILE - 0.5;
      const wetAt = (x, z) => lcAt(x, z) === 4;
      // the quay's level at a point on the waterline: the highest ground behind it until paving (met at its own
      // surface), a building, a road, a railway or 5 m; and how far back it lays paving
      const quayAt = (x, z, nx, nz) => {
        let y = -Infinity, d = 0;
        for (let s = 0.5; s <= 5.01; s += 0.5) {
          const px = x + nx * s, pz = z + nz * s; if (!inT(px, pz)) break;
          const c = lcAt(px, pz);
          if (c === 4) { if (s > 0.5) break; continue; }   // (the 2 m raster's ragged edge)
          if (LIFT[c] != null) { y = Math.max(y, paveBase(px, pz) + LIFT[c]); break; }
          if (!QOK.has(c)) break;
          y = Math.max(y, hAt(px, pz) + 0.06); d = s;
        }
        return { y, d };
      };
      // each mapped edge in pieces of a metre or less, as runs of quay
      const qruns = []; let qr = [];
      const qcut = () => { if (qr.length) qruns.push(qr); qr = []; };
      let ci = 0, ri = 0;
      for (let pi = 0; pi < WP.length; pi++) for (let k = 0; k < WP[pi]; k++) {
        const n = WR[ri++], ring = []; for (let q = 0; q < n; q++) ring.push([WC[(ci + q) * 2] / 10, WC[(ci + q) * 2 + 1] / 10]); ci += n;
        for (let q = 0; q < ring.length; q++) {
          const a = ring[q], b = ring[(q + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) continue;
          const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, m = Math.ceil(L / 1.0);
          for (let i = 0; i < m; i++) {
            const x0 = a[0] + (b[0] - a[0]) * i / m, z0 = a[1] + (b[1] - a[1]) * i / m, x1 = a[0] + (b[0] - a[0]) * (i + 1) / m, z1 = a[1] + (b[1] - a[1]) * (i + 1) / m;
            const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
            if (mx < 1.5 || mz < 1.5 || mx > TILE - 1.5 || mz > TILE - 1.5) { qcut(); continue; }
            // the land side: the mapped water (2 m landcover) nearer one way than the other
            const wetDist = (sx, sz) => { for (let s = 0.25; s <= 6; s += 0.5) if (wetAt(mx + sx * s, mz + sz * s)) return s; return 99; };
            let nx = -uz, nz = ux;
            const da = wetDist(nx, nz), db = wetDist(-nx, -nz);
            if (Math.min(da, db) > 6 || Math.abs(da - db) < 1.5) { qcut(); continue; }
            if (da < db) { nx = -nx; nz = -nz; }
            // (the bank stays on one side of a run: where it swaps, at a confluence or an island's tip, the run ends)
            const side = Math.sign(ux * nz - uz * nx);
            if (qr.length && qr[qr.length - 1].side !== side) qcut();
            // the waterline: where the water's landcover starts (the surface polygons are padded under the banks,
            // build_world.py), smoothed along the run below; a building, a garden or a road at the edge has no quay
            const cl = lcAt(mx + nx * 0.6, mz + nz * 0.6);
            if (!QOK.has(cl)) { qcut(); continue; }
            const e = Math.max(0, Math.min(da, db) - 0.25);
            if (LIFT[cl] != null && e < 0.75) { qcut(); continue; }   // (a paving at the water's edge: its own retaining wall)
            qr.push({ x0, z0, x1, z1, nx, nz, e, side });
          }
        }
        qcut();   // (a run goes on round a ring's corners)
      }
      // where quay paving is laid (0.5 m cells: level, run): a run's paving never laps over another's at another
      // level (corners, islands, two edges of one bank), it keeps to its wall and railing there
      const laid = new Map(), cellK = (x, z) => Math.floor(x * 2) * 65536 + Math.floor(z * 2);
      const quadCells = (P, f) => { for (let u = 0; u <= 4; u++) for (let v = 0; v <= 8; v++) { const a = u / 4, b = v / 8;
        const x = (P[0][0] * (1 - a) + P[1][0] * a) * (1 - b) + (P[3][0] * (1 - a) + P[2][0] * a) * b, z = (P[0][2] * (1 - a) + P[1][2] * a) * (1 - b) + (P[3][2] * (1 - a) + P[2][2] * a) * b;
        if (f(cellK(x, z), (P[0][1] * (1 - a) + P[1][1] * a)) === false) return false; } return true; };
      // each run's waterline smoothed along it (the 2 m raster's steps: the median of 7), then the quay's level found along it; where
      // there's no narrow water, or the bank is barely above it, the run is broken
      const runs2 = [];
      for (const run of qruns) {
        const es = run.map((_, i) => { const w = []; for (let j = Math.max(0, i - 3); j <= Math.min(run.length - 1, i + 3); j++) w.push(run[j].e); w.sort((a, b) => a - b); return w[w.length >> 1]; });
        let cur = [];
        const cut = () => { if (cur.length) runs2.push(cur); cur = []; };
        run.forEach((p, i) => {
          const { x0, z0, x1, z1, nx, nz } = p, e0 = i ? (es[i - 1] + es[i]) / 2 : es[i], e1 = i < run.length - 1 ? (es[i] + es[i + 1]) / 2 : es[i];
          const X0 = x0 - nx * e0, Z0 = z0 - nz * e0, X1 = x1 - nx * e1, Z1 = z1 - nz * e1, mx = (X0 + X1) / 2, mz = (Z0 + Z1) / 2;
          if (!wetAt(mx - nx * 1.0, mz - nz * 1.0) || wetAt(mx + nx * 0.5, mz + nz * 0.5) || !inT(X0, Z0) || !inT(X1, Z1)) return cut();
          const wl = wlAt(mx, mz); if (wl == null) return cut();
          const A0 = quayAt(X0, Z0, nx, nz), A1 = quayAt(X1, Z1, nx, nz);
          if (!(A0.y > -Infinity && A1.y > -Infinity) || Math.min(A0.y, A1.y) - wl < 0.45) return cut();
          cur.push({ X0, Z0, X1, Z1, nx, nz, wl, y0: A0.y, y1: A1.y, d0: A0.d, d1: A1.d });
        });
        cut();
      }
      runs2.forEach((run, rid) => {
        // (a scrap of quay, a few metres between a building and a road, is left to the bank)
        if (run.reduce((m, p) => m + Math.hypot(p.X1 - p.X0, p.Z1 - p.Z0), 0) < 3) return;
        // the level smoothed along the run (the ground behind it varies; the quay doesn't)
        const raw = [run[0].y0, ...run.map(p => p.y1)], ys = raw.map((_, k) => { let s = 0, n = 0; for (let j = Math.max(0, k - 4); j <= Math.min(raw.length - 1, k + 4); j++) { s += raw[j]; n++; } return Math.max(s / n, raw[k] - 0.25); });
        let along = 0, nextPost = 0, built = -1;
        run.forEach((p, i) => {
          const { X0, Z0, X1, Z1, nx, nz, wl } = p, t0 = ys[i], t1 = ys[i + 1], lo = wl - 0.9, len = Math.hypot(X1 - X0, Z1 - Z0);
          // (a second edge along a bank another run has already walled: left to that one)
          let taken = false; for (let f = 0; f <= 1.001 && !taken; f += 0.25) { const o = laid.get(cellK(X0 + (X1 - X0) * f + nx * 0.3, Z0 + (Z1 - Z0) * f + nz * 0.3)); if (o && o[1] !== rid) taken = true; }
          if (taken) { along = 0; nextPost = 0; return; }
          const d0 = Math.max(p.d0, 0.5) + 0.3, d1 = Math.max(p.d1, 0.5) + 0.3;
          if (i > 0 && built === i - 1) {   // round a corner: the wall closed across the gap between the two pieces
            const q = run[i - 1], gl = Math.hypot(X0 - q.X1, Z0 - q.Z1);
            if (gl > 0.03 && gl < 4) { const jx = (q.nx + nx) / 2, jz = (q.nz + nz) / 2;
              quad(S, [q.X1, t0 + 0.02, q.Z1], [X0, t0 + 0.02, Z0], [X0, lo, Z0], [q.X1, lo, q.Z1], [-jx, 0, -jz], [[0, 0], [gl, 0], [gl, t0 - lo], [0, t0 - lo]], [0]);
              tri(G, [q.X1, t0, q.Z1], [X0, t0, Z0], [(q.X1 + X0) / 2 + jx * 1.2, t0, (q.Z1 + Z0) / 2 + jz * 1.2], [0, 1, 0], null, [4]); }
          }
          built = i;
          const QP = [[X0, t0, Z0], [X1, t1, Z1], [X1 + nx * d1, t1, Z1 + nz * d1], [X0 + nx * d0, t0, Z0 + nz * d0]];
          if (quadCells(QP, (c, y) => { const o = laid.get(c); return !o || Math.abs(o[0] - y) < (o[1] === rid ? 0.2 : 0.08); })) {
            quad(G, QP[0], QP[1], QP[2], QP[3], [0, 1, 0], null, [4]);
            quadCells(QP, (c, y) => { if (!laid.has(c)) laid.set(c, [y, rid]); });
          }
          quad(S, [X0, t0 + 0.02, Z0], [X1, t1 + 0.02, Z1], [X1, lo, Z1], [X0, lo, Z0], [-nx, 0, -nz], [[0, 0], [len, 0], [len, t1 - lo], [0, t0 - lo]], [0]);
          box(S, (X0 + X1) / 2 - nx * 0.05, (t0 + t1) / 2 - 0.02, (Z0 + Z1) / 2 - nz * 0.05, Math.atan2(Z1 - Z0, X1 - X0), len / 2 + 0.02, 0.05, 0.16, 0);
          // the railing just back from the coping
          const r0 = [X0 + nx * 0.12, Z0 + nz * 0.12], r1 = [X1 + nx * 0.12, Z1 + nz * 0.12];
          bar([r0[0], t0 + 0.98, r0[1]], [r1[0], t1 + 0.98, r1[1]], 0.03, 0.05, 17);
          bar([r0[0], t0 + 0.5, r0[1]], [r1[0], t1 + 0.5, r1[1]], 0.015, 0.03, 17);
          while (nextPost <= along + len + 1e-6) { const f = (nextPost - along) / (len || 1); box(S, r0[0] + (r1[0] - r0[0]) * f, t0 + (t1 - t0) * f - 0.05, r0[1] + (r1[1] - r0[1]) * f, Math.atan2(Z1 - Z0, X1 - X0), 0.03, 0.54, 0.03, 17); nextPost += 1.9; }
          along += len;
          railCol.push(r0[0], r0[1], r1[0], r1[1], Math.max(t0, t1) + 1.05, lo);
          // where the quay stops, a railing across its end if the bank falls away beside it
          for (const [end, sx, sz, X, Z, t, d] of [[i === 0, X0 - X1, Z0 - Z1, X0, Z0, t0, d0], [i === run.length - 1, X1 - X0, Z1 - Z0, X1, Z1, t1, d1]]) {
            if (!end) continue;
            const sl = Math.hypot(sx, sz) || 1, bx = X + sx / sl * 0.8 + nx * d * 0.5, bz = Z + sz / sl * 0.8 + nz * d * 0.5;
            if (!inT(bx, bz) || hAt(bx, bz) > t - 1.0) continue;
            const e0 = [X + nx * 0.12, Z + nz * 0.12], e1 = [X + nx * (d - 0.1), Z + nz * (d - 0.1)];
            bar([e0[0], t + 0.98, e0[1]], [e1[0], t + 0.98, e1[1]], 0.03, 0.05, 17);
            bar([e0[0], t + 0.5, e0[1]], [e1[0], t + 0.5, e1[1]], 0.015, 0.03, 17);
            box(S, e1[0], t - 0.05, e1[1], Math.atan2(nz, nx), 0.03, 0.54, 0.03, 17);
            railCol.push(e0[0], e0[1], e1[0], e1[1], t + 1.05, hAt(bx, bz));
          }
        });
      });
      indexG(g0);
    }
    const runs = [];
    for (const [pre, lift] of [['pave', 0.17], ['path', 0.07], ['plaza', 0.09]]) {
      const C = A[pre + 'C'], R = A[pre + 'R'], P = A[pre + 'P']; if (!C || !P) continue;
      let ci = 0, ri = 0;
      for (let pi = 0; pi < P.length; pi++) {
        const rings = [];
        for (let k = 0; k < P[pi]; k++) { const n = R[ri++], ring = []; for (let q = 0; q < n; q++) ring.push([C[(ci + q) * 2] / 10, C[(ci + q) * 2 + 1] / 10]); ci += n; rings.push(ring); }
        for (const ring of rings) for (let q = 0; q < ring.length; q++) {
          const a = ring[q], b = ring[(q + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (L < 0.3 || onGrid(a, b)) { runs.push(null); continue; }
          const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, m = Math.ceil(L / 1.0);
          // which side is outside (test the middle of the edge)
          const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, sgn = inPoly(rings, mx - uz * 0.25, mz + ux * 0.25) ? -1 : 1;
          const nx = -uz * sgn, nz = ux * sgn;   // outward
          for (let i = 0; i < m; i++) {
            const t0 = i / m, t1 = (i + 1) / m, px = a[0] + (b[0] - a[0]) * (t0 + t1) / 2, pz = a[1] + (b[1] - a[1]) * (t0 + t1) / 2;
            const ox_ = px + nx * 0.7, oz_ = pz + nz * 0.7;
            let ok = ox_ > 0.5 && oz_ > 0.5 && ox_ < TILE - 0.5 && oz_ < TILE - 0.5 && lcAt(ox_, oz_) !== 3 && !inPoly(rings, ox_, oz_);
            let yi = 0, yo = 0;
            if (ok) {
              yi = paveBase(px - nx * 0.2, pz - nz * 0.2) + lift;
              const below = (qx, qz) => { let best = -Infinity; for (const y of drawnAt(qx, qz, tmp)) if (y <= yi + 0.5 && y > best) best = y; return best > -Infinity ? Math.max(best, Math.min(hAt(qx, qz), yi)) : hAt(qx, qz); };
              yo = below(ox_, oz_);
              // (v1.2.2) and a little further out: a strip of something drawn at the edge (a kerb's apron, a verge's lip)
              // with the drop just beyond it
              // (v1.2.3 and to 2 m: a steep grass bank straight off the edge, a trench beside Forbury Road between the
              // pavement and the square below it, 1.5 m down)
              for (const reach of [1.4, 2.0]) {
                const fx = px + nx * reach, fz = pz + nz * reach;
                if (yi - yo <= 1.0 && fx > 0.5 && fz > 0.5 && fx < TILE - 0.5 && fz < TILE - 0.5 && lcAt(fx, fz) !== 3 && !inPoly(rings, fx, fz)) yo = Math.min(yo, below(fx, fz));
              }
              ok = yi - yo > 1.0;
              // (v1.7.4) never at the edge of a carriageway at the paving's height: a pavement beside a road on a deck
              // that another tile draws found only the ground far below past its kerb, and railed the kerb off, a
              // collision line standing in the road
              if (ok && (inCarriageway(px + ox, pz + oz, yi, 0.12) || inCarriageway(ox_ + ox, oz_ + oz, yi, 0))) ok = false;
            }
            if (!ok) { runs.push(null); continue; }
            const ex0 = a[0] + (b[0] - a[0]) * t0, ez0 = a[1] + (b[1] - a[1]) * t0, ex1 = a[0] + (b[0] - a[0]) * t1, ez1 = a[1] + (b[1] - a[1]) * t1;
            runs.push([ex0 - nx * 0.06, ez0 - nz * 0.06, ex1 - nx * 0.06, ez1 - nz * 0.06, nx, nz, lift, yo]);
          }
          runs.push(null);
        }
      }
    }
    // join the pieces into runs and build them: a wall face, posts every 2 m or so, a top rail and a mid rail
    let cur = [];
    const flush = () => {
      if (cur.length) {
        const lift = cur[0][6], yAt = (x, z) => paveBase(x, z) + lift;
        const pts = [[cur[0][0], cur[0][1]], ...cur.map(c => [c[2], c[3]])];
        const ys = pts.map(([x, z]) => yAt(x, z));
        let along = 0, nextPost = 0;
        for (let i = 0; i + 1 < pts.length; i++) {
          const c = cur[i], [x0, z0] = pts[i], [x1, z1] = pts[i + 1], y0 = ys[i], y1 = ys[i + 1], lo = c[7] - 0.4, len = Math.hypot(x1 - x0, z1 - z0);
          // the retaining wall's face, just outside the paving's edge, down past the ground below
          quad(S, [x0 + c[4] * 0.08, y0 + 0.02, z0 + c[5] * 0.08], [x1 + c[4] * 0.08, y1 + 0.02, z1 + c[5] * 0.08], [x1 + c[4] * 0.08, lo, z1 + c[5] * 0.08], [x0 + c[4] * 0.08, lo, z0 + c[5] * 0.08], [c[4], 0, c[5]], [[0, 0], [len, 0], [len, y1 - lo], [0, y0 - lo]], [0]);
          bar([x0, y0 + 0.98, z0], [x1, y1 + 0.98, z1], 0.03, 0.05, 17);
          bar([x0, y0 + 0.5, z0], [x1, y1 + 0.5, z1], 0.015, 0.03, 17);
          while (nextPost <= along + len + 1e-6) { const f = (nextPost - along) / (len || 1), px = x0 + (x1 - x0) * f, pz = z0 + (z1 - z0) * f; box(S, px, y0 + (y1 - y0) * f - 0.05, pz, Math.atan2(z1 - z0, x1 - x0), 0.03, 0.54, 0.03, 17); nextPost += 1.9; }
          along += len;
          railCol.push(x0, z0, x1, z1, Math.max(y0, y1) + 1.05, c[7]);
        }
      }
      cur = [];
    };
    for (const r of runs) { if (!r) { flush(); continue; } const last = cur[cur.length - 1]; if (last && Math.hypot(last[2] - r[0], last[3] - r[1]) > 0.05) flush(); cur.push(r); }
    flush();
    out.rails = new Float32Array(railCol);   // x0 z0 x1 z1 top bottom (tile coordinates), for the audits
  }
  // (v1.7.4) the last word on a static collision line: whatever built it, no piece of one stands in a carriageway at the
  // height a car drives there (a line is cut into pieces of 1.5 m or less, and only those clear of every road are kept),
  // so nothing invisible is left to crash into in the road (roadObstacles.mjs audits the map for it)
  const clearCol = (x0, z0, x1, z1, y, push) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.5)), c = f => !inCarriageway(x0 + (x1 - x0) * f + ox, z0 + (z1 - z0) * f + oz, y, 0.15, 0.3);
    let r0 = -1;
    for (let q = 0; q < n; q++) { const fa = q / n, fb = (q + 1) / n, good = c(fa) && c(fb) && c((fa + fb) / 2); if (good && r0 < 0) r0 = fa; else if (!good && r0 >= 0) { push(r0, fa); r0 = -1; } }
    if (r0 >= 0) push(r0, 1);
  };
  if (wallCol.length) {
    const B = out.buildings, col = Array.from(B.col), pts = Array.from(B.colPts);
    for (let k = 0; k < wallCol.length; k += 5) {
      const x0 = wallCol[k], z0 = wallCol[k + 1], x1 = wallCol[k + 2], z1 = wallCol[k + 3], base = Math.min(hAt(x0, z0), hAt(x1, z1));
      clearCol(x0, z0, x1, z1, base, (fa, fb) => { col.push(pts.length / 2, 2, base + wallCol[k + 4], base); pts.push(x0 + (x1 - x0) * fa + ox, z0 + (z1 - z0) * fa + oz, x0 + (x1 - x0) * fb + ox, z0 + (z1 - z0) * fb + oz); });
    }
    B.col = new Float32Array(col); B.colPts = new Float32Array(pts);
  }
  if (railCol.length) {
    const B = out.buildings, col = Array.from(B.col), pts = Array.from(B.colPts);
    for (let k = 0; k < railCol.length; k += 6) {
      const x0 = railCol[k], z0 = railCol[k + 1], x1 = railCol[k + 2], z1 = railCol[k + 3], top = railCol[k + 4], bot = railCol[k + 5] - 0.3;
      // (the line's walking level: a parapet's deck or a railing's paving, 1.1 m below its top)
      clearCol(x0, z0, x1, z1, top - 1.1, (fa, fb) => { col.push(pts.length / 2, 2, top, bot); pts.push(x0 + (x1 - x0) * fa + ox, z0 + (z1 - z0) * fa + oz, x0 + (x1 - x0) * fb + ox, z0 + (z1 - z0) * fb + oz); });
    }
    B.col = new Float32Array(col); B.colPts = new Float32Array(pts);
  }
  { const a = carveUnderRoads(G, tp, tn, tstep, coveredFrom, coveredTo, ox, oz), b = carveRoundBuildings(tp, tn, tstep, out.buildings, ox, oz); if (a || b) terrainNormals(tp, tnor, tn, STEP * tstep); }
  out.ground = G.pack();
  out.struct = S.pack();
  out.brk = new Float32Array(brk);
  out.markings = buildMarkings(addedHere.length ? { ...header, edges: [...header.edges, ...addedHere] } : header, ox, oz, hAt, deckOf,
    lod ? null : B => parkingBays(B, carParks, inPoly, (x, z) => paveY(x, z, 0.09) + 0.012, inRoad));

  // ---------------- instances: trees, lamps, slots
  // Keep forests (lc === 5) dense, thin excess scattered non-forest trees to ~46% so towns feel crisp & readable
  const tr = A.tr, trL = [];
  for (let k = 0; k < tr.length; k += 4) {
    const tx = tr[k], tz = tr[k + 1];
    if (blocked(tx, tz, 0.9) || onTransportDeck(tx, tz, 0.9)) continue;     // never a trunk in the road (or on the line)
    if (lcAt(tx, tz) !== 5) {
      const h = (Math.imul(Math.round(tx + ox), 374761393) ^ Math.imul(Math.round(tz + oz), 668265263)) >>> 0;
      if ((h % 100) >= 46) continue;
    }
    trL.push(tx, hAt(tx, tz), tz, tr[k + 2] + (tr[k + 3] || 0) * 10);
  }
  for (let k = 0; k < dressTrees.length; k += 4) if(!onMotoPlot(dressTrees[k]+ox,dressTrees[k+2]+oz,1)&&!onAirfield(dressTrees[k]+ox,dressTrees[k+2]+oz,2)&&!onDealerPlot(dressTrees[k]+ox,dressTrees[k+2]+oz,1.5)&&!onHouseGarage(dressTrees[k]+ox,dressTrees[k+2]+oz,1.5)&&!onGnome(dressTrees[k]+ox,dressTrees[k+2]+oz,0.6))trL.push(dressTrees[k], dressTrees[k + 1], dressTrees[k + 2], dressTrees[k + 3]);
  const trees = new Float32Array(trL);
  out.trees = trees;
  // ---------------- planting (inferred): leafy hedges, shrubs and extra trees in open green space
  if (!lod) {
    const plantBlocked = (x,z,r) => blocked(x,z,r) || onTransportDeck(x,z,r);
    const P = plantings(header, lcAt, hAt, trees, hedgeSegs, plantBlocked);
    out.bushes = P.bushes;
    if (P.trees.length) { const t2 = new Float32Array(trees.length + P.trees.length); t2.set(trees); t2.set(P.trees, trees.length); out.trees = t2; }
  }
  // parked-car places: none in a carriageway (a bay lattice laid over a car park's aisle, a kerbside place on a
  // road narrower than the map's polygon), a car's half width allowed to reach a little over the kerb line
  const pkL = [], kindL = [];
  for (let k = 0; k < A.pk.length; k += 4) {
    const x = A.pk[k], z = A.pk[k + 1], hd = A.pk[k + 2], y = hAt(x, z);
    // Reject slots hanging over a steep retaining wall or bank where tyres would dangle in mid-air
    const fx = Math.cos(hd), fz = Math.sin(hd);
    if (inCarriageway(x + ox, z + oz, y, 0.9, 0.5)) continue;
    // Overlapping discs along the car, bumper to bumper: none of it over a footway or the pavement. (v1.4.6: not the
    // road polygons as well: a kerbside bay is beside the road by definition, and that took two parked cars in three)
    if ([-1.6, -0.8, 0, 0.8, 1.6].some(offset => {
      const px = x + fx * offset, pz = z + fz * offset;
      return px < 1.1 || pz < 1.1 || px >= TILE - 1.1 || pz >= TILE - 1.1 || onWalk(px, pz, 0.6);
    })) continue;
    if (Math.abs(hAt(x + fx * 1.4, z + fz * 1.4) - hAt(x - fx * 1.4, z - fz * 1.4)) > 1.1 ||
        Math.abs(hAt(x - fz * 0.85, z + fx * 0.85) - hAt(x + fz * 0.85, z - fx * 0.85)) > 0.85) continue;
    const pr = profileAt(x + ox, z + oz, y + 0.05), g = pr && pr.ground;
    const py = g && g.edgeD <= 1.2 ? g.y + 0.045 : A.pk[k + 3] === 1 ? paveY(x, z, 0.09) : y + 0.05;
    pkL.push(x, py, z, hd); kindL.push(A.pk[k + 3]);
  }
  const slots = new Float32Array(pkL);
  out.slots = slots; out.slotKind = new Float32Array(kindL);
  out.signs = mergeSigns(header, A, out.buildings.fascias || []);
  delete out.buildings.fascias;
  return out;
}

// ---- street props (struct mesh; surf ids 10.. map to colours in materials.structMaterial)
// (v0.68) a garden shrub as a rounded, lumpy bush (an eight-sided dome, each rim point pushed in or out a little)
// rather than two boxes, and a smaller one tucked against it
function shrub(B, x, y, z, s) {
  blob(B, x, y, z, s * 0.5, s * 0.72, 0.4 + x * 0.7);
  blob(B, x + s * 0.32, y, z + s * 0.12, s * 0.32, s * 0.48, 1.3 + z * 0.3);
}
function blob(B, x, y, z, r, h, seed) {
  const N = 8, jit = k => 0.82 + 0.36 * ((Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
  const ring = (rr, yy) => Array.from({ length: N }, (_, k) => { const a = k / N * Math.PI * 2 + seed, j = jit(k); return [x + Math.cos(a) * rr * j, yy, z + Math.sin(a) * rr * j]; });
  const R0 = ring(r * 0.78, y - 0.05), R1 = ring(r, y + h * 0.42), R2 = ring(r * 0.62, y + h * 0.82), top = [x, y + h, z];
  for (let k = 0; k < N; k++) {
    const k2 = (k + 1) % N, out = [Math.cos(k / N * Math.PI * 2 + seed), 0.2, Math.sin(k / N * Math.PI * 2 + seed)];
    quad(B, R0[k], R0[k2], R1[k2], R1[k], out, null, [18]);
    quad(B, R1[k], R1[k2], R2[k2], R2[k], [out[0], 0.7, out[2]], null, [18]);
    tri(B, R2[k], R2[k2], top, [out[0] * 0.3, 1, out[2] * 0.3], null, [18]);
  }
}
function bloom(B, x, y, z, ang, len, id) {
  box(B, x, y, z, ang, len * 0.5, 0.06, 0.18, 18);
  box(B, x, y + 0.1, z, ang, len * 0.42, 0.06, 0.14, id);
}
function box(B, x, y, z, ang, hx, hy, hz, id) {
  const ca = Math.cos(ang), sa = Math.sin(ang), P = (u, v, w) => [x + u * ca - w * sa, y + v, z + u * sa + w * ca];
  const c = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
  for (let k = 0; k < 4; k++) {
    const [u0, w0] = c[k], [u1, w1] = c[(k + 1) % 4], mu = (u0 + u1) / 2, mw = (w0 + w1) / 2;
    quad(B, P(u0, 0, w0), P(u1, 0, w1), P(u1, 2 * hy, w1), P(u0, 2 * hy, w0), [mu * ca - mw * sa, 0, mu * sa + mw * ca], [[0, 0], [1, 0], [1, 1], [0, 1]], [id]);
  }
  quad(B, P(-hx, 2 * hy, -hz), P(hx, 2 * hy, -hz), P(hx, 2 * hy, hz), P(-hx, 2 * hy, hz), [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [id]);
}
// (v0.65: the supplied wheelie bin, src/binMesh.js, about 100 triangles: a tapered body with its rim and handle, a
// lidded top and two wheels, in place of three boxes; each face turned outwards from the bin's middle)
function wheelieBin(B, x, y, z, ang, lidId) {
  const ca = Math.cos(ang), sa = Math.sin(ang), P = (u, v, w) => [x + u * ca - w * sa, y + v, z + u * sa + w * ca];
  const part = (T, id) => {
    for (let k = 0; k + 8 < T.length; k += 9) {
      const a = P(T[k], T[k + 1], T[k + 2]), b = P(T[k + 3], T[k + 4], T[k + 5]), c = P(T[k + 6], T[k + 7], T[k + 8]);
      const mu = (T[k] + T[k + 3] + T[k + 6]) / 3, mv = (T[k + 1] + T[k + 4] + T[k + 7]) / 3 - 0.55, mw = (T[k + 2] + T[k + 5] + T[k + 8]) / 3;
      tri(B, a, b, c, [mu * ca - mw * sa, mv, mu * sa + mw * ca], null, [id]);
    }
  };
  part(BIN.body, lidId === 17 ? 17 : 10); part(BIN.lid, lidId); part(BIN.wheels, 17);
}
// (v0.69.2) street furniture as it looks in a British town: the round-shouldered red pillar box on its black plinth,
// a black litter bin with its gold band, a park bench of timber slats on black cast ends with arms
// a box at (u, w) in the frame of (x, z, ang) (u along ang, w to its left), its foot at height yb
function boxL(B, x, z, ang, u, w, yb, hx, hy, hz, id, rot = 0) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  box(B, x + u * ca - w * sa, yb, z + u * sa + w * ca, ang + rot, hx, hy, hz, id);
}
// an eight-sided post (two boxes a quarter turn apart)
function post8(B, x, y, z, r, h, id, ang = 0) { const s = r * 0.83; box(B, x, y, z, ang, s, h / 2, s, id); box(B, x, y, z, ang + Math.PI / 4, s, h / 2, s, id); }
function pillarBox(B, x, y, z, ang) {
  post8(B, x, y, z, 0.27, 0.1, 10, ang);              // black plinth
  post8(B, x, y + 0.1, z, 0.25, 1.24, 13, ang);       // the red body
  post8(B, x, y + 1.34, z, 0.28, 0.06, 13, ang);      // the cap's lip
  post8(B, x, y + 1.4, z, 0.2, 0.12, 13, ang);        // and its crown
  boxL(B, x, z, ang, 0.24, 0, y + 1.12, 0.02, 0.018, 0.11, 10);   // the posting slot
  boxL(B, x, z, ang, 0.245, 0, y + 0.82, 0.012, 0.09, 0.08, 21);  // collection plate
}
function litterBin(B, x, y, z) {
  post8(B, x, y, z, 0.27, 0.92, 10, 0.3);
  post8(B, x, y + 0.7, z, 0.285, 0.05, 20, 0.3);      // gold band
  post8(B, x, y + 0.92, z, 0.3, 0.06, 10, 0.3);       // lid
}
function bench(B, x, y, z, ang) {
  for (const w of [-0.15, 0, 0.15]) boxL(B, x, z, ang, 0, w - 0.02, y + 0.42, 0.9, 0.018, 0.06, 16);   // seat slats
  for (const yy of [0.56, 0.71]) boxL(B, x, z, ang, 0, -0.25, y + yy, 0.9, 0.05, 0.018, 16);           // back slats
  for (const sd of [-0.84, 0.84]) {
    boxL(B, x, z, ang, sd, 0, y, 0.035, 0.21, 0.24, 10);                // cast end and legs
    boxL(B, x, z, ang, sd, -0.26, y + 0.42, 0.03, 0.2, 0.03, 10);       // back upright
    boxL(B, x, z, ang, sd, -0.02, y + 0.62, 0.035, 0.02, 0.24, 10);     // arm
    boxL(B, x, z, ang, sd, 0.2, y + 0.42, 0.03, 0.1, 0.03, 10);         // arm post
  }
}
// Sheffield cycle stand: an inverted U of galvanised tube
function sheffield(B, x, y, z, ang) {
  for (const sd of [-0.35, 0.35]) boxL(B, x, z, ang, sd, 0, y, 0.025, 0.4, 0.025, 17);
  boxL(B, x, z, ang, 0, 0, y + 0.78, 0.375, 0.025, 0.025, 17);
}
function bollard(B, x, y, z) { post8(B, x, y, z, 0.09, 0.95, 10); post8(B, x, y + 0.78, z, 0.1, 0.04, 20); post8(B, x, y + 0.95, z, 0.07, 0.04, 10); }
// a raised brick planter with a stone coping, shrubs and flowers (L along ang)
function raisedPlanter(B, x, y, z, ang, L, W, seed) {
  const h = 0.5;
  for (const sd of [-1, 1]) { boxL(B, x, z, ang, 0, sd * (W / 2 - 0.11), y, L / 2, h / 2, 0.11, 1); boxL(B, x, z, ang, sd * (L / 2 - 0.11), 0, y, 0.11, h / 2, W / 2 - 0.22, 1); }
  for (const sd of [-1, 1]) { boxL(B, x, z, ang, 0, sd * (W / 2 - 0.11), y + h, L / 2 + 0.03, 0.03, 0.14, 0); boxL(B, x, z, ang, sd * (L / 2 - 0.11), 0, y + h, 0.14, 0.03, W / 2 - 0.25, 0); }
  boxL(B, x, z, ang, 0, 0, y, L / 2 - 0.2, h / 2 - 0.04, W / 2 - 0.2, 18);   // the bed
  const ca = Math.cos(ang), sa = Math.sin(ang), n = Math.max(2, Math.round(L / 1.1));
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n * (L - 0.6) - (L - 0.6) / 2, k = (seed >>> (i * 3)) & 7;
    if (k < 4) shrub(B, x + u * ca, y + h - 0.1, z + u * sa, 0.7 + k * 0.08);
    else bloom(B, x + u * ca, y + h - 0.12, z + u * sa, ang, 0.7, [19, 20, 21][k % 3]);
  }
}
// a timber seat built square round a street tree, on black cast legs
function treeSeat(B, x, y, z, ang) {
  for (let q = 0; q < 4; q++) {
    const a = ang + q * Math.PI / 2;
    boxL(B, x, z, a, 0, -0.85, y + 0.42, 1.05, 0.025, 0.24, 16);
    boxL(B, x, z, a, 0.85, -0.85, y, 0.04, 0.21, 0.04, 10);
  }
  boxL(B, x, z, ang, 0, 0, y - 0.04, 0.6, 0.03, 0.6, 10);   // the iron grate
}
// the K6 telephone kiosk: red cast iron, glazed on three sides, the crown with its TELEPHONE panels
function phoneBox(B, x, y, z, ang) {
  boxL(B, x, z, ang, 0, 0, y, 0.52, 0.05, 0.52, 13);             // plinth
  for (let q = 0; q < 4; q++) {
    const a = ang + q * Math.PI / 2;
    boxL(B, x, z, a, 0.44, 0, y + 0.1, 0.05, 1.12, 0.44, 13);    // frame side
    boxL(B, x, z, a, 0.47, 0, y + 0.3, 0.02, 0.85, 0.34, q === 2 ? 13 : 14);   // glazing (the back panel solid)
    boxL(B, x, z, a, 0.47, 0, y + 2.08, 0.025, 0.07, 0.3, 21);   // TELEPHONE panel
  }
  boxL(B, x, z, ang, 0, 0, y + 2.34, 0.53, 0.05, 0.53, 13);      // the crown
  boxL(B, x, z, ang, 0, 0, y + 2.44, 0.42, 0.06, 0.42, 13);
}
// sagging cable between two points (catenary approximated by 4 straight spans)
function sagWire(B, a, b, sag, N = 4) {
  let p0 = a;
  for (let i = 1; i <= N; i++) {
    const t = i / N, y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t);
    const p1 = [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t];
    const dx = p1[0] - p0[0], dz = p1[2] - p0[2], L = Math.hypot(dx, dz) || 1, px = -dz / L * 0.02, pz = dx / L * 0.02;
    quad(B, [p0[0] - px, p0[1], p0[2] - pz], [p1[0] - px, p1[1], p1[2] - pz], [p1[0] + px, p1[1] + 0.03, p1[2] + pz], [p0[0] + px, p0[1] + 0.03, p0[2] + pz], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [14]);
    quad(B, [p0[0] - px, p0[1], p0[2] - pz], [p1[0] - px, p1[1], p1[2] - pz], [p1[0] + px, p1[1] + 0.03, p1[2] + pz], [p0[0] + px, p0[1] + 0.03, p0[2] + pz], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [14]);
    p0 = p1;
  }
}

// polyline strip (flat quads along a 2D polyline at lateral offset)
function strip(B, pts, offset, width, yfn, id, dashOn = 0, dashOff = 0) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < 0.05) continue;
    const nx = -dz / l, nz = dx / l;
    const a = [x0 + nx * (offset - width / 2), 0, z0 + nz * (offset - width / 2)], b = [x1 + nx * (offset - width / 2), 0, z1 + nz * (offset - width / 2)];
    const c = [x1 + nx * (offset + width / 2), 0, z1 + nz * (offset + width / 2)], d = [x0 + nx * (offset + width / 2), 0, z0 + nz * (offset + width / 2)];
    for (const p of [a, b, c, d]) p[1] = yfn([p[0], p[2]]);
    quad(B, a, b, c, d, [0, 1, 0], null, [id]);
  }
}

// Planting for open ground (inferred). Bushes: [x, y, z, sx, sy, sz, yaw, tint] per instance, drawn by tiles.js
// with the tree-crown leaf material. Hedges become rows of overlapping leafy bushes over their box core;
// grass, parks, gardens, scrub, woods, cemeteries and allotments get shrubs and a few extra trees, never
// within 2.5 m of a road, pavement, path, car park, building, pitch or water.
const PLANT = { 0: [0.011, 0.0005], 5: [0.036, 0.0018], 6: [0.0015, 0.0001], 7: [0.022, 0.001], 11: [0.024, 0.0003], 14: [0.012, 0], 15: [0.05, 0.0004], 16: [0.012, 0.0006], 18: [0.010, 0] };
const HARD = new Set([1, 2, 3, 4, 8, 9, 10, 12, 13, 17]);
function plantings(header, lcAt, hAt, trees, hedgeSegs, plantBlocked) {
  let seed = (header.ix * 73856093 ^ header.iz * 19349663) >>> 0;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const bushes = [], extra = [];
  // hedges: elongated leafy bushes every ~1.5 m along each segment, a little taller and wider than the core
  for (let k = 0; k < hedgeSegs.length; k += 6) {
    const x0 = hedgeSegs[k], z0 = hedgeSegs[k + 1], x1 = hedgeSegs[k + 2], z1 = hedgeSegs[k + 3], h = hedgeSegs[k + 4], th = hedgeSegs[k + 5];
    const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.3) continue;
    const n = Math.max(1, Math.round(L / 1.5)), yaw = Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
      if (x < 0 || x >= 256 || z < 0 || z >= 256) continue;
      if (plantBlocked(x, z, th * 0.65 + 0.15)) continue;   // never a hedge bush across a carriageway
      const hh = h * (1.02 + rnd() * 0.12);
      bushes.push(x, hAt(x, z) + hh * 0.5, z, L / n * 0.95 + 0.35, hh * 0.6, th * 1.3 + 0.3, yaw, 2);
    }
  }
  // open ground: jittered grid at 3 m, density by landcover class
  const clear = (x, z, r) => {
    for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]) {
      const xx = x + dx, zz = z + dz; if (xx < 0 || zz < 0 || xx >= 256 || zz >= 256) continue;
      if (HARD.has(lcAt(xx, zz))) return false;
    }
    return true;
  };
  const nearTree = (x, z, r) => { for (let k = 0; k < trees.length; k += 4) { const dx = trees[k] - x, dz = trees[k + 2] - z; if (dx * dx + dz * dz < r * r) return true; } return false; };
  for (let gz = 1.5; gz < 256; gz += 3) for (let gx = 1.5; gx < 256; gx += 3) {
    const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6, c = lcAt(x, z), d0 = PLANT[c];
    if (!d0) continue;
    // planting gathers along edges (4-10 m from paths, roads, buildings); mown open middles stay mostly clear
    const edge = !clear(x, z, 9) ? 2.5 : c === 15 || c === 5 ? 0.8 : 0.12, d = [d0[0] * edge, d0[1] * (edge > 1 ? 1.6 : 0.8)];
    const r = rnd();
    if (r < d[0] * 9) {
      if (!clear(x, z, 2.5) || nearTree(x, z, 2.2)) continue;
      // shrubs in loose clumps of one to four, one species per clump; widths are full widths, the
      // height is a half-height (tiles.js halves x and z), and each sits a little sunk so no base shows
      const n = rnd() < 0.55 ? 2 + Math.floor(rnd() * 3) : 1, big = c === 15 || c === 5 ? 1.3 : 1;
      const tint = c === 16 ? 2 : c === 15 && rnd() < 0.3 ? 4 : rnd() < 0.1 ? 5 : rnd() < 0.12 ? 3 : Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        const bx = x + (rnd() - 0.5) * 2.6 * (n > 1), bz = z + (rnd() - 0.5) * 2.6 * (n > 1);
        if (n > 1 && !clear(bx, bz, 2)) continue;
        const w = big * (1.3 + rnd() * 1.5), hy = w * (0.3 + rnd() * 0.16);
        if (plantBlocked(bx, bz, w * 0.5)) continue;   // land cover can miss a road the network has

        bushes.push(bx, hAt(bx, bz) + hy * 0.72, bz, w * (0.85 + rnd() * 0.3), hy, w * (0.85 + rnd() * 0.3), rnd() * 6.28, tint);
      }
    } else if (r < d[0] * 9 + d[1] * 9) {
      if (!clear(x, z, 4.5) || plantBlocked(x,z,1.5) || nearTree(x, z, 7)) continue;
      // tree code as in the pipeline: kind (0 broadleaf, 1 tall, 2 small/ornamental, 3 conifer) + 10 x height tag
      const kind = c === 16 ? 3 : c === 11 ? 2 : rnd() < 0.2 ? 1 : rnd() < 0.35 ? 2 : 0;
      extra.push(x, hAt(x, z), z, kind);
      trees = Float32Array.from([...trees, x, 0, z, 0]);   // keep spacing between new trees too
    }
  }
  return { bushes: new Float32Array(bushes), trees: new Float32Array(extra) };
}

// (v0.68) a hedge section: sides that lean in a little, the top bevelled on both edges and its height wandering a
// few centimetres along the run, so it reads as clipped privet rather than a green box
function hedgeCore(B, a, b, th, h, hAt, id) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.05) return;
  const ux = dx / l, uz = dz / l, nx = -uz, nz = ux, m = Math.max(1, Math.round(l / 0.9));
  const wob = t => 0.06 * Math.sin((a[0] + dx * t) * 2.1 + (a[1] + dz * t) * 1.7);
  for (let q = 0; q < m; q++) {
    const t0 = q / m, t1 = (q + 1) / m, P0 = [a[0] + dx * t0, a[1] + dz * t0], P1 = [a[0] + dx * t1, a[1] + dz * t1];
    const g0 = hAt(P0[0], P0[1]) - 0.15, g1 = hAt(P1[0], P1[1]) - 0.15, h0 = g0 + 0.15 + h + wob(t0), h1 = g1 + 0.15 + h + wob(t1);
    const w = th / 2, wt = th * 0.36, sh = Math.min(0.18, h * 0.18);
    // the cross-section: ground (half width), shoulder (just under the top, nearly full width), top (narrower)
    const sec = (P, g, top, sd) => [[P[0] + nx * w * sd, g, P[1] + nz * w * sd], [P[0] + nx * w * 1.04 * sd, top - sh, P[1] + nz * w * 1.04 * sd], [P[0] + nx * wt * sd, top, P[1] + nz * wt * sd]];
    for (const sd of [1, -1]) {
      const A0 = sec(P0, g0, h0, sd), A1 = sec(P1, g1, h1, sd);
      quad(B, A0[0], A1[0], A1[1], A0[1], [nx * sd, 0, nz * sd], [[0, 0], [l / m, 0], [l / m, h], [0, h]], [id]);
      quad(B, A0[1], A1[1], A1[2], A0[2], [nx * sd, 0.8, nz * sd], null, [id]);
    }
    quad(B, [P0[0] + nx * wt, h0, P0[1] + nz * wt], [P1[0] + nx * wt, h1, P1[1] + nz * wt], [P1[0] - nx * wt, h1, P1[1] - nz * wt], [P0[0] - nx * wt, h0, P0[1] - nz * wt], [0, 1, 0], null, [id]);
  }
}
function wall(B, pts, th, h, hAt, id) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < 0.05) continue;
    const nx = -dz / l * th / 2, nz = dx / l * th / 2;
    const y0 = hAt(x0, z0) - 0.2, y1 = hAt(x1, z1) - 0.2, t0 = y0 + 0.2 + h, t1 = y1 + 0.2 + h;
    const L = [[x0 + nx, z0 + nz], [x1 + nx, z1 + nz]], R = [[x0 - nx, z0 - nz], [x1 - nx, z1 - nz]];
    quad(B, [L[0][0], y0, L[0][1]], [L[1][0], y1, L[1][1]], [L[1][0], t1, L[1][1]], [L[0][0], t0, L[0][1]], [nx, 0, nz], [[0, 0], [l, 0], [l, h], [0, h]], [id]);
    quad(B, [R[0][0], y0, R[0][1]], [R[1][0], y1, R[1][1]], [R[1][0], t1, R[1][1]], [R[0][0], t0, R[0][1]], [-nx, 0, -nz], [[0, 0], [l, 0], [l, h], [0, h]], [id]);
    quad(B, [L[0][0], t0, L[0][1]], [L[1][0], t1, L[1][1]], [R[1][0], t1, R[1][1]], [R[0][0], t0, R[0][1]], [0, 1, 0], null, [id]);
    if (i === 0) quad(B, [L[0][0], y0, L[0][1]], [R[0][0], y0, R[0][1]], [R[0][0], t0, R[0][1]], [L[0][0], t0, L[0][1]], [-dx, 0, -dz], null, [id]);
    if (i === pts.length - 2) quad(B, [L[1][0], y1, L[1][1]], [R[1][0], y1, R[1][1]], [R[1][0], t1, R[1][1]], [L[1][0], t1, L[1][1]], [dx, 0, dz], null, [id]);
  }
}

// Batched top faces follow the same elevation profile as each mapped track section.
function permanentWay(buf,pts){
  let nextSleeper=.3;
  for(let i=1;i<pts.length;i++){
    const [x,y,z]=pts[i-1],[ex,ey,ez]=pts[i],len=Math.hypot(ex-x,ez-z);
    if(len<.01)continue;
    const dx=(ex-x)/len,dz=(ez-z)/len;
    function panel(start,end,left,right,lift,id){
      const vertex=(a,b)=>[x+a*dx-b*dz,y+(ey-y)*a/len+lift,z+a*dz+b*dx];
      quad(buf,vertex(start,left),vertex(start,right),vertex(end,right),vertex(end,left),[0,1,0],null,[id]);
    }
    for(;nextSleeper<len;nextSleeper+=.68){
      panel(nextSleeper,Math.min(len,nextSleeper+.22),-1.22,1.22,.055,0);
    }
    nextSleeper-=len;
    for(const gauge of [-.7175,.7175]){
      panel(0,len,gauge-.07,gauge+.07,.08,2);
      panel(0,len,gauge-.034,gauge+.034,.15,6);
    }
  }
}
let DECK_COL = null;   // (v1.2) parapet collision lines while a tile is built
let DECK_O = [0, 0];   // (the tile's origin, for the road test below)
// (a parapet point standing in the carriageway of a road off the deck at its height: where the deck meets a road
// that bends or widens at its end)
const deckEndInRoad = (x, y, z) => { const w = walkProfile(x + DECK_O[0], z + DECK_O[1], 4); return !!w && w.ed < 0.3 && Math.abs(w.y - y) < 1.5; };
function ribbonDeck(G, S, pts, w, kind, hAt, parapets = true, ends = 3, site = null, split = false) {
  // deck surface (ground mesh, surf 5 road / 6 foot / 7 rail deck) + sides, parapets, piers (struct)
  // edges are mitred so a curved span meets itself instead of leaving a triangular gap at every bend
  const surfId = kind === 0 ? 5 : kind === 1 ? 6 : 7;
  const hw = w / 2, e = hw + (S ? 0.4 : 0), lift = kind === 0 ? 0.045 : 0.02;
  const normals = pts.slice(1).map((p, i) => {
    const dx = p[0] - pts[i][0], dz = p[2] - pts[i][2];
    const len = Math.hypot(dx, dz);
    return len > 0.001 ? [-dz / len, dx / len] : null;
  });
  const left = pts.map((_, i) => {
    const a = normals[i - 1] || normals[i] || [0, 1], b = normals[i] || a;
    const x = a[0] + b[0], z = a[1] + b[1], len = Math.hypot(x, z);
    if (len < 0.001) return a;
    const scale = Math.min(2.2, 2 / len) / len;
    return [x * scale, z * scale];
  });
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0, z0] = pts[i], [x1, y1, z1] = pts[i + 1];
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < 0.05) continue;
    const e0 = e, e1 = e;
    const a = [x0 + left[i][0] * e0, y0 + lift, z0 + left[i][1] * e0], b = [x1 + left[i + 1][0] * e1, y1 + lift, z1 + left[i + 1][1] * e1];
    const c = [x1 - left[i + 1][0] * e1, y1 + lift, z1 - left[i + 1][1] * e1], d = [x0 - left[i][0] * e0, y0 + lift, z0 - left[i][1] * e0];
    quad(G, a, b, c, d, [0, 1, 0], null, [surfId]);
    // Seamless approach transition apron at exposed bridge ends so tyres never see a step or seam onto/off a deck
    const ux = dx / l, uz = dz / l;
    if (i === 0 && (ends & 1)) {
      const a2 = [a[0] - ux * 0.65, a[1] - 0.01, a[2] - uz * 0.65], d2 = [d[0] - ux * 0.65, d[1] - 0.01, d[2] - uz * 0.65];
      quad(G, a2, a, d, d2, [0, 1, 0], null, [surfId]);
    }
    if (i === pts.length - 2 && (ends & 2)) {
      const b2 = [b[0] + ux * 0.65, b[1] - 0.01, b[2] + uz * 0.65], c2 = [c[0] + ux * 0.65, c[1] - 0.01, c[2] + uz * 0.65];
      quad(G, b, b2, c2, c, [0, 1, 0], null, [surfId]);
    }
    if (!S) continue;
    // a low concrete reservation down a two-way deck, so the two directions stay on their own sides
    if (split && kind === 0) {
      const bw = 0.16, bh = 0.82;
      const L0 = [x0 + left[i][0] * bw, y0 + lift, z0 + left[i][1] * bw];
      const L1 = [x1 + left[i + 1][0] * bw, y1 + lift, z1 + left[i + 1][1] * bw];
      const R0 = [x0 - left[i][0] * bw, y0 + lift, z0 - left[i][1] * bw];
      const R1 = [x1 - left[i + 1][0] * bw, y1 + lift, z1 - left[i + 1][1] * bw];
      quad(S, L0, L1, [L1[0], L1[1] + bh, L1[2]], [L0[0], L0[1] + bh, L0[2]], [left[i][0], 0, left[i][1]], null, [0]);
      quad(S, R1, R0, [R0[0], R0[1] + bh, R0[2]], [R1[0], R1[1] + bh, R1[2]], [-left[i][0], 0, -left[i][1]], null, [0]);
      quad(S, [L0[0], L0[1] + bh, L0[2]], [L1[0], L1[1] + bh, L1[2]], [R1[0], R1[1] + bh, R1[2]], [R0[0], R0[1] + bh, R0[2]], [0, 1, 0], null, [0]);
    }
    for (const s of [1, -1]) {
      const xA = x0 + left[i][0] * e0 * s, zA = z0 + left[i][1] * e0 * s, xB = x1 + left[i + 1][0] * e1 * s, zB = z1 + left[i + 1][1] * e1 * s;
      quad(S, [xA, y0 - 1.2, zA], [xB, y1 - 1.2, zB], [xB, y1, zB], [xA, y0, zA], [left[i][0] * s, 0, left[i][1] * s], null, [0]);
      if (!parapets) continue;
      // (v1.2) the parapet stops people walking off the deck (it used to be drawn only): a collision line from the
      // soffit to its top, which the tile adds to its building outlines (build: railCol)
      // (only where the deck stands clear of the ground beside it: at its ends, where it meets the road it carries
      // at grade, a parapet line would stand across the junction's carriageway)
      // (v1.2.2 in pieces of 1.5 m or less: a long span that comes down to a road at one end, or to the ground, used to go
      // without a parapet line for its whole length; now only its pieces at grade do)
      // (v1.7.4) nor across another road's carriageway: where a road joins at the deck (a junction on a bridge, a slip
      // that leaves its side, a deck that meets another at an angle) the parapet line of one ran straight across the
      // other's lanes, a wall in the road (drawn or, where only the collision line stood, invisible). The parapet and
      // its collision line are built only in the pieces of it clear of every carriageway at its height.
      const np = Math.max(1, Math.ceil(Math.hypot(xB - xA, zB - zA) / 1.5));
      const clearAt = f => { const x = xA + (xB - xA) * f, z = zA + (zB - zA) * f, y = y0 + (y1 - y0) * f; return !inCarriageway(x + DECK_O[0], z + DECK_O[1], y, 0.3); };
      if (DECK_COL) {
        let on = false, run0 = 0;
        const ok = f => { const x = xA + (xB - xA) * f, z = zA + (zB - zA) * f, y = y0 + (y1 - y0) * f; return y - hAt(x, z) > 0.9 && !deckEndInRoad(x, y, z) && clearAt(f); };
        const emit = (fa, fb) => { const ya = y0 + (y1 - y0) * fa, yb = y0 + (y1 - y0) * fb; DECK_COL.push(xA + (xB - xA) * fa, zA + (zB - zA) * fa, xA + (xB - xA) * fb, zA + (zB - zA) * fb, Math.max(ya, yb) + 1.1, Math.min(ya, yb) - 1.2); };
        for (let q = 0; q < np; q++) {
          const fa = q / np, fb = (q + 1) / np, good = ok(fa) && ok(fb) && ok((fa + fb) / 2);
          if (good && !on) { on = true; run0 = fa; } else if (!good && on) { on = false; emit(run0, fa); }
        }
        if (on) emit(run0, 1);
      }
      const p0 = e - 0.3, p1 = p0;
      const iA = x0 + left[i][0] * p0 * s, izA = z0 + left[i][1] * p0 * s, iB = x1 + left[i + 1][0] * p1 * s, izB = z1 + left[i + 1][1] * p1 * s;
      const piece = (fa, fb) => {
        const L = (u, v, f) => u + (v - u) * f, ya = L(y0, y1, fa), yb = L(y0, y1, fb);
        const oA = [L(xA, xB, fa), ya, L(zA, zB, fa)], oB = [L(xA, xB, fb), yb, L(zA, zB, fb)], nA = [L(iA, iB, fa), ya, L(izA, izB, fa)], nB = [L(iA, iB, fb), yb, L(izA, izB, fb)];
        const up = P => [P[0], P[1] + 1.1, P[2]];
        quad(S, oA, oB, up(oB), up(oA), [left[i][0] * s, 0, left[i][1] * s], null, [0]);
        quad(S, nA, nB, up(nB), up(nA), [-left[i][0] * s, 0, -left[i][1] * s], null, [0]);
        quad(S, up(nA), up(nB), up(oB), up(oA), [0, 1, 0], null, [0]);
      };
      let r0 = -1;
      for (let q = 0; q < np; q++) {
        const fa = q / np, fb = (q + 1) / np, good = clearAt(fa) && clearAt(fb) && clearAt((fa + fb) / 2);
        if (good && r0 < 0) r0 = fa; else if (!good && r0 >= 0) { piece(r0, fa); r0 = -1; }
      }
      if (r0 >= 0) piece(r0, 1);
    }
    quad(S, [a[0], y0 - 1.2, a[2]], [b[0], y1 - 1.2, b[2]], [c[0], y1 - 1.2, c[2]], [d[0], y0 - 1.2, d[2]], [0, -1, 0], null, [0]);
  }
  if (!S) return;
  // abutments: a concrete wall across each end of a deck that stands clear of the ground, facing the span
  // (the embankment behind it stops at the bridge end)
  for (const [i, j, bit] of [[0, 1, 1], [pts.length - 1, pts.length - 2, 2]]) {
    if (j < 0 || j >= pts.length || !(ends & bit)) continue;
    const [x0, y0, z0] = pts[i], [x1, , z1] = pts[j];
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < 0.05) continue;
    const ux = dx / l, uz = dz / l, nx = -uz, nz = ux, e = hw + 0.4;
    const inner = hAt(x0 + ux * Math.min(3, l), z0 + uz * Math.min(3, l));
    if (y0 - inner < 1.5) continue;
    if (site && !site.wallOk(x0 + nx * e, z0 + nz * e, x0 - nx * e, z0 - nz * e)) continue;   // never across a road or the railway
    const g = Math.min(inner, hAt(x0 + nx * e, z0 + nz * e), hAt(x0 - nx * e, z0 - nz * e)) - 1.1;
    if (site && !site.supportOk(x0,z0,nx,nz,e,0.15,g,y0-1.2)) continue;
    if (site && site.abuts) site.abuts.push(x0, z0, ux, uz, e, inner, y0 - 1.2);
    const a = [x0 + nx * e, y0 - 1.2, z0 + nz * e], b = [x0 - nx * e, y0 - 1.2, z0 - nz * e];
    quad(S, [a[0], g, a[2]], [b[0], g, b[2]], b, a, [ux, 0, uz], null, [0]);
    quad(S, b, a, [a[0], g, a[2]], [b[0], g, b[2]], [-ux, 0, -uz], null, [0]);
  }
  piers(S, pts, w, hAt, site);
}
// Piers where a deck stands well above the ground: one in the central reservation of each dual carriageway it
// passes over, and every ~22 m elsewhere, always clear of the carriageways, railway lines, paths and water
// beneath (site.under: what passes under a line; site.ok: the land cover at a spot)
// (v0.96) Reading's landmarks modelled by hand (readingLandmarks.js): the map's footprint is handed over, its collision kept
const HAND_BUILT = /^(Reading Gaol|Abbey Ruins|The Abbey Gateway|Thames Tower|The Blade|Verto|Forbury Place)$/;
const HAND_BY_INDEX = { '-30_-11:1': 'Station Hill One', '-30_-11:2': 'Station Hill Tower' };
function piers(S, pts, w, hAt, site) {
  const hw = w / 2;
  for (const o of (w > 8 ? [-hw * 0.6, hw * 0.6] : [0])) {
    // this column's line under the deck
    const line = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1;
      return [p[0] - dz / l * o, p[1], p[2] + dx / l * o];
    });
    const cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][2] - line[i - 1][2]));
    const total = cum[cum.length - 1];
    const at = sv => {
      let i = 0; while (i < line.length - 2 && cum[i + 1] < sv) i++;
      const t = Math.max(0, Math.min(1, (sv - cum[i]) / ((cum[i + 1] - cum[i]) || 1))), a = line[i], b = line[i + 1];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    };
    const obs = site ? site.under(line, cum) : [];   // [s, half width along the line, kind (1 road, 2 railway), road dx, dz]
    const spots = [];
    for (let k = 0; k + 1 < obs.length; k++) {   // between two carriageways side by side
      const A = obs[k], B = obs[k + 1]; if (A[2] !== 1 || B[2] !== 1) continue;
      const gap = (B[0] - B[1]) - (A[0] + A[1]); if (gap < 0.4 || gap > 14) continue;
      // a column standing along the reservation, as wide as it allows
      const sin = A[5], across = Math.min(0.55, (gap * sin) / 2 - 0.05), sv = (A[0] + A[1] + B[0] - B[1]) / 2;
      if (across >= 0.25 && !obs.some(([c, h, kind]) => kind === 2 && Math.abs(sv - c) < h + 1)) spots.push({ s: sv, ux: A[3], uz: A[4], across, along: 0.9 });
    }
    for (let sv = 11; sv < total - 2; sv += 22)
      if (!obs.some(([c, h, kind]) => Math.abs(sv - c) < h + (kind === 2 ? 1.5 : 1.2) + 0.8)) spots.push({ s: sv, ux: 1, uz: 0, across: 0.55, along: 0.55, free: true });
    for (const sp of spots) {
      const [x, y, z] = at(sp.s), g = hAt(x, z);
      if (y - g <= 3) continue;
      if (site && ((sp.free && !site.ok(x, z)) || !site.clear(x, z, y - 1.2, !!sp.free))) continue;
      const ux = sp.ux, uz = sp.uz, vx = -uz, vz = ux;
      if (site && !site.supportOk(x,z,ux,uz,sp.along,sp.across,g-1.1,y-1.2)) continue;
      if (site && site.piers) site.piers.push(x, z, ux, uz, sp.along, sp.across, g - 1.1, y - 1.2);
      const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + ux * a * sp.along + vx * b * sp.across, z + uz * a * sp.along + vz * b * sp.across]);
      for (let q = 0; q < 4; q++) {
        const [ax, az] = P[q], [bx, bz] = P[(q + 1) % 4];
        quad(S, [ax, g - 1.1, az], [bx, g - 1.1, bz], [bx, y - 1.2, bz], [ax, y - 1.2, az], [(ax + bx) / 2 - x, 0, (az + bz) / 2 - z], null, [0]);
      }
    }
  }
}

// ------------------------------------------------------------------ buildings
function floorHOf(M, bi) {
  if (!M || bi < 0 || (bi + 1) * 16 > M.length) return 3.2;
  const wall = M[bi * 16 + 2], lv = M[bi * 16 + 11];
  if (!(wall > 0)) return 3.2;
  return Math.max(2.5, Math.min(5.4, wall / Math.max(1, lv || 1)));
}
function mergeSigns(header, A, fascias) {
  const data = [], text = [];
  const sg = A.sg && A.sg.length ? A.sg : new Float32Array(0);
  const sn = header.sn || [];
  const nSign = Math.min(sn.length, Math.floor(sg.length / 7));
  const closeToFascia = (x0, z0, x1, z1) => {
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (const f of fascias) {
      const fx = (f.x0 + f.x1) / 2, fz = (f.z0 + f.z1) / 2;
      const half = Math.hypot(f.x1 - f.x0, f.z1 - f.z0) * 0.5 + 1.6;
      if (Math.hypot(mx - fx, mz - fz) < half) return true;
    }
    return false;
  };
  for (let i = 0; i < nSign; i++) {
    const name = sn[i] || '';
    if (!name) continue;
    const bi = sg[i * 7 + 5] | 0;
    const key = normName(name);
    if (fascias.some(f => f.bi === bi && normName(f.name) === key)) continue;
    let x0 = sg[i * 7], z0 = sg[i * 7 + 1], x1 = sg[i * 7 + 2], z1 = sg[i * 7 + 3];
    if (closeToFascia(x0, z0, x1, z1)) continue;
    const ring = outerRing(A, bi);
    if (ring) [x0, z0, x1, z1] = faceOut(ring, x0, z0, x1, z1);
    const brand = fasciaBrand(name, true);
    const box = signBox(brand, floorHOf(A.bM, bi));
    data.push(x0, z0, x1, z1, sg[i * 7 + 4], box.dy, box.h);
    text.push(name);
  }
  for (const f of fascias) {
    data.push(f.x0, f.z0, f.x1, f.z1, f.base, f.dy, f.h);
    text.push(f.bid != null ? f.name + '\u0000' + f.bid : f.name);   // (its brand by id: the board's colours match the fascia's)
  }
  return { data: new Float32Array(data), text };
}
function outerRing(A, bi) {
  const P = A.bP, R = A.bR, C = A.bC;
  if (!P || bi < 0 || bi >= P.length) return null;
  let ri = 0, ci = 0;
  for (let i = 0; i < bi; i++) for (let k = 0; k < P[i]; k++) ci += R[ri++];
  if (ri >= R.length) return null;
  const n = R[ri], ring = [];
  for (let q = 0; q < n; q++) ring.push([C[(ci + q) * 2] / 10, C[(ci + q) * 2 + 1] / 10]);
  return ring.length > 2 ? ring : null;
}
function insideRing(ring, x, z) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) c = !c;
  }
  return c;
}
// Street side of an edge. Returns the segment ordered so (dz, -dx) points out of the footprint.
function faceOut(ring, x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1;
  const nx = dz / L, nz = -dx / L, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  if (insideRing(ring, mx + nx * 0.7, mz + nz * 0.7)) return [x1, z1, x0, z0];
  return [x0, z0, x1, z1];
}
function edgeFrame(ring, q) {
  const [x0, z0] = ring[q], [x1, z1] = ring[(q + 1) % ring.length];
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz);
  if (L < 2.2) return null;
  let nx = dz / L, nz = -dx / L;
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  if (insideRing(ring, mx + nx * 0.6, mz + nz * 0.6)) { nx = -nx; nz = -nz; }
  return { q, L, nx, nz, mx, mz, x0, z0, x1, z1 };
}
// what a shopfront the map leaves unnamed says over its window: the usual kinds of high-street unit, never a
// chain's name (fasciaBrand gives them independents' colours)
const UNNAMED_SHOPS = [...INFILL_NAMES, 'Convenience Store', 'Barbers', 'Nails & Beauty', 'Phone Repairs', 'Cafe', 'Off Licence', 'Dry Cleaners', 'Charity Shop',
  'Hair Salon', 'Takeaway', 'Florist', 'Vape Shop', 'Estate Agents', 'Bakery', 'Mini Market', 'Newsagents', 'Tattoo Studio', 'Launderette',
  'Bookmakers', 'Opticians', 'Kebab & Pizza', 'Hardware', 'Pet Shop', 'Cards & Gifts', 'Fish Bar', 'Chinese Takeaway', 'Beauty Salon',
  'Turkish Barbers', 'Coffee House', 'Polish Deli', 'Sandwich Bar', 'Mobile Accessories', 'Mill Lane Pharmacy', 'Hatch Coffee'];
// Name board on the street face, just proud of the fascia. No canopy — that was hiding the lettering.
function placeFascia(fascias, ring, edge, baseRel, floorH, brand, bi, entryT) {
  const e = edgeFrame(ring, edge);
  if (!e || e.L < 2.3) return null;
  const [ax, az, bx, bz] = faceOut(ring, e.x0, e.z0, e.x1, e.z1);
  const dx = bx - ax, dz = bz - az, fl = Math.hypot(dx, dz) || 1;
  const tx = dx / fl, tz = dz / fl, nx = dz / fl, nz = -dx / fl;
  const box = signBox(brand, floorH);
  const wide = !!(brand.canopy && fl >= 14);
  let w = Math.min(fl - 0.3, wide ? Math.min(16, Math.max(9, fl * 0.42)) : fl - 0.2);
  if (w < 2.1) return null;
  const c0 = (fl - w) / 2, out = 0.06;
  let uF = 0;
  for (let q = 0; q < edge; q++) {
    const [px, pz] = ring[q], [qx, qz] = ring[(q + 1) % ring.length];
    const l = Math.hypot(qx - px, qz - pz); if (l >= 0.02) uF += l;
  }
  const doorT = entryT ?? (brand.canopy ? 0.5 : 0.72);
  fascias.push({
    x0: ax + tx * c0 + nx * out, z0: az + tz * c0 + nz * out,
    x1: ax + tx * (c0 + w) + nx * out, z1: az + tz * (c0 + w) + nz * out,
    base: baseRel, dy: box.dy, h: box.h, name: brand.label, bid: brand.id, bi,
  });
  return { fl, box, doorU: uF + e.L * doorT };
}
function buildBuildings(header, A, lod, hAt, ox, oz, lcAt) {
  const B = new Buf(4);
  const C = A.bC, R = A.bR, P = A.bP, M = A.bM, hmin = header.hmin;
  const NM = 16;
  // nearby drive-edge segments for frontage detection
  const segs = [];
  const walkSegs = [];
  if (NET) for (const e of header.edges) {
    if (NET.dead?.[e]) continue;
    const drive = NET.driveCls.has(NET.cls[e]);
    const cn = NET.classes[NET.cls[e]];
    if (NET.flags[e] & 12) continue; // a tunnel or flyover is not the frontage of a house
    if (!drive && !/pedestrian|footway/.test(cn)) continue;
    const s = NET.pstart[e], n = NET.pcount[e], dst = drive ? segs : walkSegs;
    for (let i = 0; i < n - 1; i++) { const a = (s + i) * 3, b = a + 3; dst.push(NET.pts[a] - ox, NET.pts[a + 2] - oz, NET.pts[b] - ox, NET.pts[b + 2] - oz, NET.width[e] / 2); }
  }
  // distance to the nearest centreline (edge=false) or carriageway edge (edge=true)
  const segDist = (x, z, list = segs, edge = false) => {
    let best = 1e9;
    for (let k = 0; k < list.length; k += 5) {
      const ax = list[k], az = list[k + 1], vx = list[k + 2] - ax, vz = list[k + 3] - az, L2 = vx * vx + vz * vz || 1;
      let t = ((x - ax) * vx + (z - az) * vz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      let d = Math.hypot(ax + vx * t - x, az + vz * t - z); if (edge) d -= list[k + 4];
      if (d < best) best = d;
    }
    return best;
  };
  const col = []; // collision: per building [ringStart, ringLen, top, base]
  const colLow = []; // plinth bottom y aligned with col (for floating-corner audits)
  const landmarks = [], destinations = [];
  const gardens = [], rearFences = [];
  const planters = [];
  const fascias = [];
  const dressings = [];   // [first fascia index, brand, storey height, supermarket?] for the building being built
  const colPts = [];
  const colMeta = [];   // (v1.2) per collision ring: class code, storey height, front door x z (world), its outward normal, seed, front wall index, wall height to the eaves (9 a building)
  const colRoof = [];   // (v1.8.3) per collision ring: roof type (0 flat, 1 gable, 2 hip, 3 pyramid, 4 skillion), world cx, cz, angle, length, width, ridge height (7 a building)
  const poiOn = new Set();
  if (!lod && A.sg && header.sn) {
    const nSign = Math.min(header.sn.length, Math.floor(A.sg.length / 7));
    for (let i = 0; i < nSign; i++) if (header.sn[i]) poiOn.add(A.sg[i * 7 + 5] | 0);
  }
  let ci = 0, ri = 0;
  const neighbours = new Map();
  const cellKey = (x, z) => Math.floor(x / 16) + ',' + Math.floor(z / 16);
  const footprints = Array.from(P, (count, bi) => {
    const rings = [];
    for (let k = 0; k < count; k++) {
      const ring = [], n = R[ri++];
      for (let q = 0; q < n; q++, ci++) ring.push([C[ci * 2] / 10, C[ci * 2 + 1] / 10]);
      rings.push(ring);
    }
    if (rings[0]?.length && M[bi * NM + 10] !== 13) {
      const xs = rings[0].map(p => p[0]), zs = rings[0].map(p => p[1]);
      const xmax = Math.floor(Math.max(...xs) / 16), zmax = Math.floor(Math.max(...zs) / 16);
      for (let x = Math.floor(Math.min(...xs) / 16); x <= xmax; x++) {
        for (let z = Math.floor(Math.min(...zs) / 16); z <= zmax; z++) {
          const key = x + ',' + z;
          if (!neighbours.has(key)) neighbours.set(key, []);
          neighbours.get(key).push(bi);
        }
      }
    }
    return rings;
  });
  const inNeighbour = (bi, x, z) => (neighbours.get(cellKey(x, z)) || []).some(other =>
    other !== bi && insideRing(footprints[other][0], x, z) &&
    !footprints[other].some((ring, k) => k > 0 && insideRing(ring, x, z)));
  // (v1.7.5) a drivable road that runs into or through a footprint (an arch, a passage under a building, a lane the
  // map draws against a wall) is not blocked by it: such a footprint's solid collision is hollowed (its top dropped
  // far under the ground, so nothing gathers it as a block) and its outline is laid down as wall lines instead, cut into
  // pieces of 1.5 m or less with every piece in a carriageway left out, so a car drives through where the road goes
  // and still meets every other wall (the walls are added after the footprints so col/colLow/colMeta stay aligned)
  const passWalls = [];
  // (at the footprint's base or up to about 5 m above or below it: a sloping street meets a seated plinth off level)
  const roadIn = (x, z, y) => inCarriageway(x + ox, z + oz, y, 0.15, 0.3) || inCarriageway(x + ox, z + oz, y - 2.4, 0.15, 0.3) || inCarriageway(x + ox, z + oz, y + 2.4, 0.15, 0.3);
  const passage = (ring, y) => {
    for (let q = 0; q < ring.length; q++) {
      const [ax, az] = ring[q], [bx, bz] = ring[(q + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
      for (let k = 0; k <= n; k++) if (roadIn(ax + (bx - ax) * k / n, az + (bz - az) * k / n, y)) return true;
    }
    return false;
  };
  // (v1.7.10: stored as -10000 - top, still far under everything, so the camera can read the real roof of a passage)
  const hollow = (ring, top, base) => { passWalls.push(ring, top, base); return -10000 - Math.max(0, top); };
  for (let bi = 0; bi < P.length; bi++) {
    const m = M.subarray(bi * NM, bi * NM + NM), firstAttribute = B.x.length;
    let base = m[0] + hmin, low = m[1] + hmin - 1.5;
    const wallH = m[2], roof = m[3], rh = m[4];
    // (v0.68/v0.69) Seat every building on the drawn ground using perimeter + centroid elevation samples
    // (minGroundY, maxGroundY, medianGroundY): uphill entrances/windows stay above ground (<= 0.25 m step)
    // and a matching brick/stone plinth skirt extends well below minGroundY so downhill corners never float.
    {
      const samples = sampleBuildingGround(footprints[bi][0], hAt, TILE);
      if (samples) {
        const seated = seatBuilding(base, low, samples);
        base = seated.base;
        low = seated.low;
      }
    }
    const rcx = m[5], rcz = m[6], rang = m[7], rL = m[8], rW = m[9], cls = m[10], lv = m[11], seed = m[13];
    const site = !lod && TILE_SITES ? TILE_SITES.get(bi) || null : null;
    if (site && !site.wallEntry) {
      const plan = makePlan({ ...site, brothersHome: site.id === 2 && site.district === 'Woodley' });
      const offset = site.door.wall || 0;
      site.wallEntry = { x: site.o[0] + site.ax[0] * plan.exit.x - site.ay[0] * offset,
        z: site.o[1] + site.ax[1] * plan.exit.x - site.ay[1] * offset };
    }
    const store = site && /^(shop|food|pub|gadget)$/.test(site.kind);
    const bname = (header.bn && header.bn[bi]) || (store && site.name) || '';
    const retail = m[12] > 0 || cls === 6 || cls === 7 || !!store;
    // (an enterable one's kind decides: a pub or a takeaway whose name doesn't say so still looks it, inside as out)
    let brand = (!lod && (store ? siteBrand(bname, site.kind, site.food) : fasciaBrand(bname, retail))) || null;
    // named commercial / retail units are shops even when only the name is tagged (e.g. amenity=pharmacy)
    const shop = m[12] || ((cls === 6 || cls === 7) && bname) || brand || poiOn.has(bi) || store ? 1 : 0;
    // a shop the map gives no name still has a board over the window: what kind of shop it is (or To Let)
    // (one whose name wasn't taken as a shop's, because the building isn't tagged retail, gets its own name)
    if (!lod && !brand && shop && cls !== 13 && cls !== 8) brand = (bname && fasciaBrand(bname, true)) || fasciaBrand(UNNAMED_SHOPS[Math.abs(Math.floor(seed * 7 + bi)) % UNNAMED_SHOPS.length], true);

    if (cls === 13) continue; // canopies are drawn by landmarks.js
    // a supermarket is one tall retail front, not two floors of brick with a garage door
    const retailBox = !!(brand && brand.canopy);
    const floorH = retailBox
      ? Math.max(3.4, Math.min(9.2, wallH))
      : Math.max(2.4, Math.min(5, wallH / Math.max(1, lv || 1)));
    const rings = footprints[bi];
    const outer = rings[0];
    if(cls<=3 || shop || [6,7,8,10].includes(cls))destinations.push({x:ox+outer.reduce((sum,v)=>sum+v[0],0)/outer.length,z:oz+outer.reduce((sum,v)=>sum+v[1],0)/outer.length,kind:shop||cls===7?'shop':cls<=3?'home':'work',name:header.ix === -31 && header.iz === -5 && header.bn[bi] === 'Grosvenor Casino' ? 'Kiln & Crown Casino' : header.bn[bi]||''});
    const casino = header.ix === -31 && header.iz === -5 && header.bn[bi] === 'Grosvenor Casino';
    const handName = casino ? 'Kiln & Crown Casino' : HAND_BUILT.test(bname) ? bname : HAND_BY_INDEX[header.ix + '_' + header.iz + ':' + bi];
    if (m[14] > 0.5 || handName) { // hand-authored landmark: hand the footprint over, keep collision
      landmarks.push({ name: handName || header.bn[bi], ring: outer.map(([x, z]) => [x + ox, z + oz]), base, wall: wallH });
      const lmTop = header.bn[bi] === 'Cemetery Arch' ? base - 1 : base + wallH + 4;
      col.push(colPts.length / 2, outer.length, lmTop > base && passage(outer, base) ? hollow(outer, lmTop, base) : lmTop, base);
      colLow.push(low); colMeta.push(0, 0, 0, 0, 0, 0, 0, -1, 0); colRoof.push(0, 0, 0, 0, 0, 0, 0);
      for (const [x, z] of outer) colPts.push(x + ox, z + oz);
      continue;
    }
    const fit = roof > 0 && rL > 0 && rW > 0 ? roofFit(rings, rcx, rcz, rang, rL, rW) : 0;
    const pitched = fit * rW > 0.5;
    const top = base + wallH;
    const parapet = !pitched && !lod && (cls === 3 || cls === 6 || cls === 7 || cls === 11) ? 0.6 : 0;
    // public faces. Sample landcover OUTSIDE the footprint (rings are not always CCW).
    let front = -1;
    const street = [];
    let streetPoint = null;
    if (outer && outer.length > 2) {
      const scored = [];
      for (let q = 0; q < outer.length; q++) {
        const fr = edgeFrame(outer, q);
        if (!fr || fr.L < 2.4) continue;
        const px = fr.mx + fr.nx * 2.4, pz = fr.mz + fr.nz * 2.4;
        const c = lcAt(Math.floor(px), Math.floor(pz));
        const near=nearestFrontage(fr.mx,fr.mz,fr.nx,fr.nz,segs);
        const walk=shop?nearestFrontage(fr.mx,fr.mz,fr.nx,fr.nz,walkSegs):null;
        const target=walk&&(!near||walk.d<near.d+6)?walk:near;
        const blocked = inNeighbour(bi, px, pz);
        const d=frontageScore(target?.d??36,target?.alignment??0,fr.L,blocked,shop&&(c===12||c===2||c===17||c===8));
        scored.push({q,d,L:fr.L,c,target,blocked});
      }
      if (scored.length) {
        const net = segs.length || walkSegs.length;
        if (!net) scored.sort((a, b) => b.L - a.L);
        else scored.sort((a, b) => a.d - b.d);
        const best = scored[0];
        if (!net || best.d < 42 || ((cls === 1 || cls === 2) && !best.blocked)) { front = best.q; streetPoint=best.target; }
        if (shop && front >= 0) {
          const primary = edgeFrame(outer, front);
          const pool = scored.filter(s => s.c !== 3 && s.L >= 3.4 && (!net || s.d < Math.min(24, best.d + 8)));
          pool.sort((a, b) => b.L - a.L);
          street.push(front);
          for (const s of pool) {
            if (s.q === front || !primary) continue;
            const fr = edgeFrame(outer, s.q);
            if (!fr) continue;
            const dot = primary.nx * fr.nx + primary.nz * fr.nz;
            if (Math.abs(dot) > 0.5) continue;
            street.push(s.q);
            break;
          }
        }
      }
    }
    // an enterable site's shopfront is the wall its door is in
    let entryT = null;
    if (site?.door && outer && outer.length > 2) {
      const dx = site.wallEntry.x - ox, dz = site.wallEntry.z - oz; let bd = 1e9, bq = -1;
      let bestT = 0;
      for (let q = 0; q < outer.length; q++) {
        const fr = edgeFrame(outer, q);
        if (!fr || fr.L < 2.4) continue;
        const vx = fr.x1 - fr.x0, vz = fr.z1 - fr.z0;
        const t = Math.max(0, Math.min(1, ((dx - fr.x0) * vx + (dz - fr.z0) * vz) / (fr.L * fr.L)));
        const distance = Math.hypot(dx - fr.x0 - t * vx, dz - fr.z0 - t * vz);
        if (distance < bd) { bd = distance; bq = q; bestT = t; }
      }
      if (bq >= 0 && bd < 8) {
        front = bq;
        entryT = bestT;
        if (!street.includes(bq)) street.unshift(bq);
      }
    }
    if (!lod && (shop || brand) && front < 0 && outer) {
      let bl = 0, bq = -1;
      for (let q = 0; q < outer.length; q++) {
        const [ax, az] = outer[q], [bx, bz] = outer[(q + 1) % outer.length];
        const l = Math.hypot(bx - ax, bz - az);
        if (l > bl) { bl = l; bq = q; }
      }
      if (bl >= 2.4) { front = bq; if (shop && !street.length) street.push(bq); }
    }
    const style=buildingStyle({cls,wallH,roof,seed,streetX:ox+(streetPoint?.x??outer[0][0]),streetZ:oz+(streetPoint?.z??outer[0][1]),tagged:A.bStyle?.[bi]||0});
    const clsCode = cls + (shop ? 32 : 0) + (brand ? brand.id * 64 : 0);
    // front door and bay window positions are chosen here (so the door hood and bay line up with the
    // painted door); the door's u coordinate along the wall rides in the seed attribute
    let seedEnc = seed, frontInfo = null;
    if (!lod && front >= 0 && (cls === 1 || cls === 2) && !shop) {
      let uF = 0;
      for (let q = 0; q < front; q++) { const [ax, az] = outer[q], [bx, bz] = outer[(q + 1) % outer.length]; const l = Math.hypot(bx - ax, bz - az); if (l >= 0.02) uF += l; }
      const [ox0, oz0] = outer[front], [ox1, oz1] = outer[(front + 1) % outer.length], fl = Math.hypot(ox1 - ox0, oz1 - oz0);
      if (fl >= 2.2) {
        const dT0 = entryT ?? (fl < 4.7 ? 0.5 : (seed % 2 ? 0.27 : 0.73));
        const doorU = uF + fl * dT0;
        seedEnc = seed + 1000 * Math.round(doorU * 4);
        const [x0, z0, x1, z1] = faceOut(outer, ox0, oz0, ox1, oz1);
        const flipped = x0 !== ox0 || z0 !== oz0;
        frontInfo = { x0, z0, x1, z1, fl, dT: flipped ? 1 - dT0 : dT0 };
      }
    }
    if (front >= 0 && (cls === 1 || cls === 2) && !shop) {
      const fr = edgeFrame(outer, front);
      if (fr && fr.L >= 4) {
        if (!lod && seed % 4 === 0) {
          // Use the opposing wall of the house to locate its back garden.
          const rear = outer.map((_, q) => edgeFrame(outer, q))
            .filter(w => w && w.L >= 4 && w.nx * fr.nx + w.nz * fr.nz < -0.85)
            .sort((a, b) => b.L - a.L)[0];
          if (rear) {
            const depth = 4 + seed % 5;
            const cx = rear.mx + rear.nx * depth, cz = rear.mz + rear.nz * depth;
            const ux = (rear.x1 - rear.x0) / rear.L, uz = (rear.z1 - rear.z0) / rear.L;
            const half = Math.min(4, rear.L / 2 - 0.9);
            rearFences.push([[cx - ux * half, cz - uz * half], [cx + ux * half, cz + uz * half]]);
          }
        }
        const ce = segDist(fr.mx, fr.mz, segs, true);
        const t = ce - 2.1;
        if (t >= 1.6 && t <= 14) gardens.push([fr.x0, fr.z0, fr.x1, fr.z1, fr.nx, fr.nz, t, seed, cls, base + wallH]);
      }
    }
    if (front >= 0 && shop && !retailBox) {
      const fr = edgeFrame(outer, front);
      if (fr && fr.L >= 4 && fr.L <= 22) planters.push([fr.x0, fr.z0, fr.x1, fr.z1, fr.nx, fr.nz, fr.L, seed]);
    }
    if (!lod && brand && street.length) {
      let doorU = 0;
      const nF = fascias.length;
      dressings.push([nF, brand, floorH, retailBox]);
      for (const q of street) {
        const placed = placeFascia(fascias, outer, q, base - hmin, floorH, brand, bi, q === front ? entryT : null);
        if (placed && (q === front || !doorU)) doorU = placed.doorU;
      }
      if (doorU > 0.4) seedEnc = seed + 1000 * Math.round(doorU * 4);
    } else if (!lod && shop && front >= 0) {
      let uF = 0;
      for (let q = 0; q < front; q++) { const [ax, az] = outer[q], [bx, bz] = outer[(q + 1) % outer.length]; const l = Math.hypot(bx - ax, bz - az); if (l >= 0.02) uF += l; }
      const [x0, z0] = outer[front], [x1, z1] = outer[(front + 1) % outer.length], fl = Math.hypot(x1 - x0, z1 - z0);
      if (fl >= 2.2) seedEnc = seed + 1000 * Math.round((uF + fl * (entryT ?? 0.72)) * 4);
    }
    const streetSet = new Set(street);
    // walls
    rings.forEach((ring, k) => {
      let u = 0;
      for (let q = 0; q < ring.length; q++) {
        const [x0, z0] = ring[q], [x1, z1] = ring[(q + 1) % ring.length];
        const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < 0.02) continue;
        let nx = dz / l, nz = -dx / l;
        if (k === 0) {
          const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
          if (insideRing(ring, mx + nx * 0.55, mz + nz * 0.55)) { nx = -nx; nz = -nz; }
        }
        const nrm = [nx, 0, nz];
        const part = k === 0 && (q === front || streetSet.has(q)) ? 1 : 0;
        // No windows on party walls: confirm a long portion of the outward face is inside another footprint.
        let shared=0;
        if(k===0 && !part) for(const t of [0.2,0.5,0.8]) {
          const px=x0+dx*t+nx*0.22,pz=z0+dz*t+nz*0.22;
          if(inNeighbour(bi,px,pz))shared++;
        }
        const faceStyle=style.code+(shared===3?256:0);
        const t = top + parapet;
        quad(B, [x0, low, z0], [x1, low, z1], [x1, t, z1], [x0, t, z0], nrm, [[u, low - base], [u + l, low - base], [u + l, t - base], [u, t - base]], [floorH, seedEnc, clsCode, part + faceStyle*32]);
        if (parapet) quad(B, [x0, top, z0], [x1, top, z1], [x1, t, z1], [x0, t, z0], nrm.map(v => -v), [[u, 0], [u + l, 0], [u + l, 1], [u, 1]], [floorH, seedEnc, clsCode, 6]);
        if (parapet && !lod && l > 1) {
          beam(B, [x0,t,z0], [x1,t,z1], 0.24, 0.11, [floorH,seedEnc,clsCode,7]);
        }
        u += l;
      }
    });
    // flat roof over full footprint (also under pitched roofs where the footprint isn't rectangular)
    {
      const flat = [], holes = [];
      rings.forEach((ring, k) => { if (k) holes.push(flat.length / 2); for (const [x, z] of ring) flat.push(x, z); });
      const t = earcut(flat, holes.length ? holes : null);
      for (let q = 0; q < t.length; q += 3) {
        const v = [t[q], t[q + 1], t[q + 2]].map(i => [flat[i * 2], top + (pitched ? -0.02 : 0), flat[i * 2 + 1]]);
        tri(B, v[0], v[1], v[2], [0, 1, 0], v.map(p => [p[0], p[2]]), [floorH, seedEnc, clsCode, 3]);
      }
    }
    if (pitched) {
      // which roof ends are free to oversail: not where the next footprint (a terrace or semi neighbour) starts
      const hl = rL * fit / 2, c = Math.cos(rang), sn = Math.sin(rang);
      const open = [-1, 1].map(sd => { const px = rcx + c * sd * (hl + 0.9), pz = rcz + sn * sd * (hl + 0.9);
        return !(px >= 0 && px < 256 && pz >= 0 && pz < 256 && lcAt(Math.floor(px), Math.floor(pz)) === 3 && !insideRing(outer, px, pz)); });
      addRoof(B, rcx, rcz, rang, rL * fit, rW * fit, base + wallH, rh, roof, [floorH, seedEnc, clsCode], cls, seed, base, !!lod, open);
    }
    while (dressings.length) { const [nF, br, fH, box] = dressings.pop(); if (!box) for (const f of fascias.slice(nF)) addShopDressing(B, f, base, fH, br, seed, wallH, [floorH, seedEnc, clsCode]); }
    if (frontInfo && (style.bay || style.hood)) addFrontage(B, frontInfo, base, low, wallH, floorH, [floorH, seedEnc, clsCode], seed,style);
    // Keep the same material on the gables, roof and added geometry. Walls already carry party-wall flags.
    for(let i=firstAttribute+3;i<B.x.length;i+=4) if(B.x[i]<32) B.x[i]+=style.code*32;
    // collision ring (world coords)
    const bTop = base + wallH + (roof ? rh : 0);
    col.push(colPts.length / 2, outer.length, passage(outer, base) ? hollow(outer, bTop, base) : bTop, base);
    colLow.push(low);
    // (for a crash through the wall, buildingDamage.js: what the building is, and where its front door is)
    if (frontInfo) {
      const { x0, z0, x1, z1, fl, dT } = frontInfo, dx = x0 + (x1 - x0) * dT, dz = z0 + (z1 - z0) * dT;
      let nx = (z1 - z0) / fl, nz = -(x1 - x0) / fl; if (insideRing(outer, dx + nx * 0.5, dz + nz * 0.5)) { nx = -nx; nz = -nz; }
      colMeta.push(clsCode, floorH, dx + ox, dz + oz, nx, nz, seed, front, wallH);
    } else colMeta.push(clsCode, floorH, 0, 0, 0, 0, seed, front, wallH);
    if (pitched && rh > 0.05) colRoof.push(roof, rcx + ox, rcz + oz, rang, rL * fit, rW * fit, rh);
    else colRoof.push(0, 0, 0, 0, 0, 0, 0);
    for (const [x, z] of outer) colPts.push(x + ox, z + oz);
  }
  for (let w = 0; w < passWalls.length; w += 3) {
    const ring = passWalls[w], top = passWalls[w + 1], base = passWalls[w + 2];
    for (let q = 0; q < ring.length; q++) {
      const [x0, z0] = ring[q], [x1, z1] = ring[(q + 1) % ring.length];
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.5)), c = f => !roadIn(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, base);
      const push = (fa, fb) => { col.push(colPts.length / 2, 2, top, base); colPts.push(x0 + (x1 - x0) * fa + ox, z0 + (z1 - z0) * fa + oz, x0 + (x1 - x0) * fb + ox, z0 + (z1 - z0) * fb + oz); };
      let r0 = -1;
      for (let k = 0; k < n; k++) { const fa = k / n, fb = (k + 1) / n, good = c(fa) && c(fb) && c((fa + fb) / 2); if (good && r0 < 0) r0 = fa; else if (!good && r0 >= 0) { push(r0, fa); r0 = -1; } }
      if (r0 >= 0) push(r0, 1);
    }
  }
  const g = B.pack();
  g.col = new Float32Array(col); g.colLow = new Float32Array(colLow); g.colMeta = new Float32Array(colMeta); g.colRoof = new Float32Array(colRoof); g.colPts = new Float32Array(colPts); g.destinations = destinations; g.landmarks = landmarks; g.gardens = gardens; g.rearFences = rearFences; g.planters = planters; g.fascias = fascias;
  return g;
}

// box between two points (a beam): width across, height up; parts 7 trim, 8 gutter, 9 ridge, 10 pot
function beam(B, a, b, wid, hgt, ex, up = [0, 1, 0]) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); if (L < 0.01) return;
  const t = d.map(v => v / L);
  let s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; const sl = Math.hypot(...s) || 1; s = s.map(v => v / sl);
  const u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
  const off = (p, i, j) => [p[0] + s[0] * i * wid / 2 + u[0] * j * hgt / 2, p[1] + s[1] * i * wid / 2 + u[1] * j * hgt / 2, p[2] + s[2] * i * wid / 2 + u[2] * j * hgt / 2];
  const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let k = 0; k < 4; k++) {
    const [i0, j0] = C[k], [i1, j1] = C[(k + 1) % 4];
    const nm = [s[0] * (i0 + i1) + u[0] * (j0 + j1), s[1] * (i0 + i1) + u[1] * (j0 + j1), s[2] * (i0 + i1) + u[2] * (j0 + j1)];
    quad(B, off(a, i0, j0), off(b, i0, j0), off(b, i1, j1), off(a, i1, j1), nm, [[0, 0], [L, 0], [L, 1], [0, 1]], ex);
  }
}
// Fit the pitch to the measured outline. A boundary entering the open rectangle
// catches concave extensions and courtyard holes as well as neighbouring terraces.
function roofFit(rings, cx, cz, angle, length, width) {
  if (!insideRing(rings[0], cx, cz) || rings.slice(1).some(r => insideRing(r,cx,cz))) return 0;
  const c = Math.cos(angle), s = Math.sin(angle);
  const local = rings.map(r => r.map(([x,z]) => [
    ((x-cx)*c + (z-cz)*s) / (length/2), ((z-cz)*c - (x-cx)*s) / (width/2)
  ]));
  const fits = scale => local.every(r => r.every(([x,z],i) => {
    const [u,v] = r[(i+1)%r.length];
    let lo=0, hi=1;
    for (const [a,b] of [[x,u],[z,v]]) {
      if (Math.abs(b-a)<1e-9) { if (Math.abs(a)>=scale) return true; continue; }
      const t=(-scale-a)/(b-a), k=(scale-a)/(b-a);
      lo=Math.max(lo,Math.min(t,k)); hi=Math.min(hi,Math.max(t,k));
    }
    return lo>=hi;
  }));
  if (fits(1)) return 1;
  let lo=0, hi=1;
  for (let i=0;i<9;i++) { const mid=(lo+hi)/2; if (fits(mid)) lo=mid; else hi=mid; }
  return lo;
}
// the drawn ground just outside a building's outer ring (0.6 m out from every corner and every 2 m along each wall,
// inside the tile): its lowest and highest
function groundRound(ring, hAt) {
  if (!ring || ring.length < 3) return null;
  let cx = 0, cz = 0; for (const [x, z] of ring) { cx += x; cz += z; } cx /= ring.length; cz /= ring.length;
  let min = Infinity, max = -Infinity; const ys = [];
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(L / 2));
    for (let q = 0; q < m; q++) {
      const px = ax + (bx - ax) * q / m, pz = az + (bz - az) * q / m, dx = px - cx, dz = pz - cz, dl = Math.hypot(dx, dz) || 1;
      const x = px + dx / dl * 0.6, z = pz + dz / dl * 0.6;
      if (x < 0 || z < 0 || x > TILE || z > TILE) continue;
      const y = hAt(x, z); if (!(y > -1e4)) continue;
      if (y < min) min = y; if (y > max) max = y; ys.push(y);
    }
  }
  ys.sort((a, b) => a - b);
  return min < Infinity ? { min, max, mid: ys[Math.floor(ys.length / 2)] } : null;
}

function addRoof(B, cx, cz, ang, L, W, eave, rh, type, ex, cls, seed, base = 0, coarse = false, open = [true, true]) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const part = k => [...ex.slice(0, 3), k];
  const P = (u, v, y) => [cx + u * ca - v * sa, y, cz + u * sa + v * ca];
  const l = L / 2, w = W / 2, slope = rh / w;
  // Overhangs (building-visuals pass): UK roofs oversail the walls. Eaves project ~30 cm on houses; the gable
  // verge ~15 cm, but only at an end that isn't against a neighbour (open[0] the -u end, open[1] the +u end),
  // so terraces and semis don't push their roofs into the house next door.
  const house = cls === 1 || cls === 2;
  const o = W < 2.4 ? 0 : house ? 0.3 : 0.18;
  const ov = (s) => (open[s < 0 ? 0 : 1] ? (type === 1 ? (house ? 0.16 : 0.1) : o) : 0);
  const oA = ov(-1), oB = ov(1);
  const ye = eave - o * slope; // eave lowered by overhang
  const R = [...ex, 2], Gw = [...ex, 4];
  if (type === 4) { // skillion
    quad(B, P(-l, -w - o, ye), P(l, -w - o, ye), P(l, w, eave + rh), P(-l, w, eave + rh), [0, 1, 0], [[0, 0], [L, 0], [L, W], [0, W]], R);
    tri(B, P(-l, -w, eave), P(-l, w, eave), P(-l, w, eave + rh), [-ca, 0, -sa], null, Gw);
    tri(B, P(l, -w, eave), P(l, w, eave), P(l, w, eave + rh), [ca, 0, sa], null, Gw);
    quad(B, P(-l, w, eave), P(l, w, eave), P(l, w, eave + rh), P(-l, w, eave + rh), [-sa, 0, ca], null, Gw);
    return;
  }
  const ridge = type === 1 ? 0 : type === 3 ? 0 : Math.max(0, l - w);
  const top = eave + rh;
  const sl = Math.hypot(w + o, rh + o * slope);
  // (normal hints scaled by the pitch, as on visual/aerial-buildings-kestrel, so steep roofs keep the right winding)
  if (type === 1) { // gabled
    const LL = L + oA + oB;
    for (const s of [-1, 1]) quad(B, P(-l - oA, s * (w + o), ye), P(l + oB, s * (w + o), ye), P(l + oB, 0, top), P(-l - oA, 0, top), [-sa * s * slope, 1, ca * s * slope], [[0, 0], [LL, 0], [LL, sl], [0, sl]], R);
    for (const s of [-1, 1]) tri(B, P(s * l, -w, eave), P(s * l, w, eave), P(s * l, 0, top), [ca * s, 0, sa * s], [[-w, 0], [w, 0], [0, rh]], Gw);
    // the underside of an open verge (otherwise you'd see up into the roof from the street)
    if (!coarse) for (const s of [-1, 1]) { const ovr = s < 0 ? oA : oB; if (ovr < 0.02) continue;
      for (const v of [-1, 1]) quad(B, P(s * l, v * (w + o), ye - 0.02), P(s * (l + ovr), v * (w + o), ye - 0.02), P(s * (l + ovr), 0, top - 0.02), P(s * l, 0, top - 0.02), [0, -1, 0], null, part(11)); }
  } else { // hipped / pyramidal
    const rA = Math.min(ridge, l), eA = l + oA, eB = l + oB;
    for (const s of [-1, 1]) quad(B, P(-eA, s * (w + o), ye), P(eB, s * (w + o), ye), P(rA, 0, top), P(-rA, 0, top), [-sa * s * slope, 1, ca * s * slope], [[0, 0], [L, 0], [L - 1, sl], [1, sl]], R);
    for (const s of [-1, 1]) { const e = s < 0 ? eA : eB, k = rh / Math.max(0.3, l - ridge);
      tri(B, P(s * e, -w - o, ye), P(s * e, w + o, ye), P(s * ridge, 0, top), [ca * s * k, 1, sa * s * k], [[0, 0], [W + 2 * o, 0], [W / 2 + o, sl]], R); }
  }
  // A modest pitched dormer on some long residential slopes (the same rule and shape as the dormers on
  // visual/aerial-buildings-kestrel, so the two branches agree), on the roof's +v slope (which can be the
  // street side or the back, depending on the fitted rectangle's orientation). Its cheeks follow the main slope and stay inside the fitted rectangle.
  if (!coarse && (type === 1 || (type === 2 && ridge > l * 0.55)) && house && L > 7 && W > 4 && rh > 1.4 && seed % 4 === 1) {
    const u = (seed % 7 - 3) * L * 0.065, v = w * 0.77, back = w * 0.30;
    const half = Math.min(1.05, L * 0.11), bottom = top - slope * v;
    const sill = top - slope * back, peak = sill + Math.min(0.52, rh * 0.22);
    const face = [P(u - half, v, bottom), P(u + half, v, bottom), P(u + half, v, sill), P(u - half, v, sill)];
    quad(B, ...face, [-sa, 0, ca], [[0, 0.5], [2, 0.5], [2, 2.2], [0, 2.2]], part(12));
    tri(B, face[3], face[2], P(u, v, peak), [-sa, 0, ca], null, Gw);
    for (const side of [-1, 1]) {
      const edge = u + side * half;
      tri(B, P(edge, v, bottom), P(edge, back, sill), P(edge, v, sill), [ca * side, 0, sa * side], null, Gw);
      quad(B, P(edge + side * 0.12, v + 0.12, sill), P(edge + side * 0.12, back, sill), P(u, back, peak + 0.02), P(u, v + 0.12, peak + 0.02),
        [ca * side * (peak - sill) / half, 1, sa * side * (peak - sill) / half], [[0, 0], [v - back, 0], [v - back, half], [0, half]], R);
    }
    beam(B, P(u, back, peak + 0.05), P(u, v + 0.12, peak + 0.05), 0.16, 0.08, part(9));
    beam(B, [face[0][0] - sa * 0.05, bottom - 0.04, face[0][2] + ca * 0.05], [face[1][0] - sa * 0.05, bottom - 0.04, face[1][2] + ca * 0.05], 0.12, 0.06, part(7));
  }
  if (coarse) return; // retain the measured silhouette at distance without detail geometry
  // eaves: fascia boards, white soffits under the overhang, gutters with downpipes at the corners
  {
    const fh = 0.2, edges = type === 1 ? [[-1, 1], [1, 1]] : [[-1, 1], [1, 1], [-1, 0], [1, 0]];
    for (const [sd, along] of edges) {
      const eS = sd < 0 ? oA : oB, a = along ? P(-l - oA, sd * (w + o), ye) : P(sd * (l + eS), -w - o, ye), b = along ? P(l + oB, sd * (w + o), ye) : P(sd * (l + eS), w + o, ye);
      const nOut = along ? [-sa * sd, 0, ca * sd] : [ca * sd, 0, sa * sd];
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      quad(B, [a[0], ye - fh, a[2]], [b[0], ye - fh, b[2]], [b[0], ye, b[2]], [a[0], ye, a[2]], nOut, [[0, 0], [len, 0], [len, fh], [0, fh]], part(7));
      const ai = along ? P(-l - oA, sd * w, ye) : P(sd * l, -w - o, ye), bi = along ? P(l + oB, sd * w, ye) : P(sd * l, w + o, ye);
      quad(B, [ai[0], ye - fh, ai[2]], [bi[0], ye - fh, bi[2]], [b[0], ye - fh, b[2]], [a[0], ye - fh, a[2]], [0, -1, 0], null, part(11));
      const g = 0.07, gx = nOut[0] * g, gz = nOut[2] * g;
      beam(B, [a[0] + gx, ye - 0.1, a[2] + gz], [b[0] + gx, ye - 0.1, b[2] + gz], 0.11, 0.09, part(8));
      if (along && sd === -1) for (const e of [a, b]) beam(B, [e[0] + gx * 1.2, ye - 0.12, e[2] + gz * 1.2], [e[0] + gx * 1.2, base - 0.2, e[2] + gz * 1.2], 0.07, 0.07, part(8), [ca, 0, sa]);
    }
  }
  if (type === 1) {
    // bargeboards on the gable rakes and ridge tiles along the ridge
    for (const s of [-1, 1]) for (const v of [-1, 1]) {
      const ovr = s < 0 ? oA : oB, a = P(s * (l + ovr + 0.03), v * (w + o), ye), b = P(s * (l + ovr + 0.03), 0, top + 0.02);
      beam(B, [a[0], a[1] - 0.09, a[2]], [b[0], b[1] - 0.09, b[2]], 0.05, 0.2, part(7), [0, 1, 0]);
    }
    beam(B, P(-l - oA, 0, top + 0.04), P(l + oB, 0, top + 0.04), 0.22, 0.12, part(9));
  } else if (type !== 4) {
    if (ridge > 0.05) beam(B, P(-ridge, 0, top + 0.04), P(ridge, 0, top + 0.04), 0.22, 0.12, part(9));
    for (const s of [-1, 1]) for (const v of [-1, 1]) beam(B, P(s * ridge, 0, top + 0.03), P(s * (l + (s < 0 ? oA : oB)), v * (w + o), ye + 0.03), 0.2, 0.1, part(9));
  }
  // television aerial on some pitched roofs (lived-in streets, not every house)
  if ((cls === 1 || cls === 2) && seed % 5 === 2) {
    const u = (seed % 2 ? 0.4 : -0.4) * Math.max(0.4, l * 0.5);
    const yA = type === 1 ? top - rh * 0.45 : eave + 0.15;
    const c = P(u, w * 0.2, yA);
    beam(B, c, [c[0], c[1] + 1.05, c[2]], 0.025, 0.025, part(8), [0, 1, 0]);
    beam(B, [c[0] - ca * 0.42, c[1] + 0.9, c[2] - sa * 0.42], [c[0] + ca * 0.42, c[1] + 0.9, c[2] + sa * 0.42], 0.015, 0.015, part(8));
    beam(B, [c[0] - sa * 0.26, c[1] + 0.72, c[2] + ca * 0.26], [c[0] + sa * 0.26, c[1] + 0.72, c[2] - ca * 0.26], 0.015, 0.015, part(8));
  }
  // chimney on houses
  if ((cls === 1 || cls === 2) && seed % 3 !== 0) {
    const u = (seed % 2 ? 1 : -1) * Math.max(0, (type === 1 ? l : ridge) - 0.7), v = 0.2;
    const c = P(u, v, 0), h0 = top - 1.0, h1 = top + 0.9, r = 0.35;
    const pts = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => [c[0] + a * ca - b * sa, c[2] + a * sa + b * ca]);
    const Cx = [...ex.slice(0, 3), 5];
    for (let q = 0; q < 4; q++) {
      const [ax, az] = pts[q], [bx, bz] = pts[(q + 1) % 4];
      quad(B, [ax, h0, az], [bx, h0, bz], [bx, h1, bz], [ax, h1, az], [(ax + bx) / 2 - c[0], 0, (az + bz) / 2 - c[2]], [[0, 0], [.7, 0], [.7, 1.9], [0, 1.9]], Cx);
    }
    quad(B, [pts[0][0], h1, pts[0][1]], [pts[1][0], h1, pts[1][1]], [pts[2][0], h1, pts[2][1]], [pts[3][0], h1, pts[3][1]], [0, 1, 0], null, Cx);
    // oversailing cap course and clay pots
    beam(B, [c[0] - ca * (r + 0.05), h1 - 0.06, c[2] - sa * (r + 0.05)], [c[0] + ca * (r + 0.05), h1 - 0.06, c[2] + sa * (r + 0.05)], 2 * r + 0.1, 0.12, Cx, [0, 1, 0]);
    for (const k of seed % 2 ? [-0.15, 0.15] : [0]) beam(B, [c[0] + ca * k, h1, c[2] + sa * k], [c[0] + ca * k, h1 + 0.42, c[2] + sa * k], 0.17, 0.17, part(10), [ca, 0, sa]);
  }
}

// Shopfront dressing (building-visuals pass), in the building's own batch so it costs no draw calls: pilasters
// and console brackets framing the fascia with a cornice over it; a canvas awning on some independents and cafes;
// on pubs a hanging sign on an iron bracket and hanging baskets. parts: 7 trim, 14 pub sign board, 15 black
// ironwork, 16 awning canvas, 17 hanging basket, 18 shopfront joinery (pilasters, consoles, cornice)
function addShopDressing(B, f, base, floorH, brand, seed, wallH, ex) {
  const part = k => [...ex.slice(0, 3), k];
  const dx = f.x1 - f.x0, dz = f.z1 - f.z0, len = Math.hypot(dx, dz); if (len < 2) return;
  const tx = dx / len, tz = dz / len, nx = tz, nz = -tx;
  const wx = f.x0 - nx * 0.06, wz = f.z0 - nz * 0.06;          // fascia start on the wall face
  const at = (t, d, y) => [wx + tx * t + nx * d, y, wz + tz * t + nz * d];
  const y0 = base + f.dy, y1 = base + f.dy + f.h;                // fascia band
  const pub = !!brand.pub, indie = (brand.id >= 128 && brand.id <= 143) || (brand.id >= 160 && brand.id <= 167);
  // cornice along the top of the fascia, pilasters at its ends with console brackets
  beam(B, at(-0.08, 0.09, y1 + 0.07), at(len + 0.08, 0.09, y1 + 0.07), 0.18, 0.12, part(18));
  for (const t of [0.12, len - 0.12]) {
    beam(B, at(t, 0.05, base - 0.1), at(t, 0.05, y0 - 0.02), 0.1, 0.22, part(18), [tx, 0, tz]);
    beam(B, at(t, 0.1, y0 - 0.34), at(t, 0.1, y1 + 0.02), 0.2, 0.26, part(18), [tx, 0, tz]);
  }
  const garden = /florist|flowers|grocer|garden/i.test(brand.label);
  const canvas = !pub && (garden || (indie && seed%3!==0) || (brand.eat && seed%4===0)) && len>3.4 && f.dy>2.48;
  if (canvas) {
    // a retractable canvas awning under the fascia: sloped cover, a valance along the front, cheeks at the ends
    const a0 = 0.32, a1 = len - 0.32, yt = y0 - 0.04, out = .74 + (seed%5)*.12, yo = yt - Math.min(.39, f.dy-2.36), vh = 0.19, L = a1 - a0;
    quad(B, at(a0, 0.02, yt), at(a1, 0.02, yt), at(a1, out, yo), at(a0, out, yo), [0, 1, 0], [[0, 0], [L, 0], [L, 1.3], [0, 1.3]], part(16));
    quad(B, at(a0, 0.02, yt - 0.01), at(a1, 0.02, yt - 0.01), at(a1, out, yo - 0.01), at(a0, out, yo - 0.01), [0, -1, 0], [[0, 0], [L, 0], [L, 1.3], [0, 1.3]], part(16));
    for (const sg of [1, -1]) quad(B, at(a0, out + sg * 0.004, yo), at(a1, out + sg * 0.004, yo), at(a1, out + sg * 0.004, yo - vh), at(a0, out + sg * 0.004, yo - vh), [nx * sg, 0, nz * sg], [[0, -0.01], [L, -0.01], [L, -vh], [0, -vh]], part(16));
    for (const [t, sg] of [[a0, -1], [a1, 1]]) for (const k of [1, -1]) tri(B, at(t, 0.02, yt), at(t, out, yo), at(t, out, yo - vh * 0.6), [tx * sg * k, 0, tz * sg * k], [[0, 0], [1.3, 0], [1.3, -0.1]], part(16));
    for (const t of [a0 + 0.15, a1 - 0.15]) beam(B, at(t, 0.03, yt - 0.85), at(t, out - 0.05, yo - 0.02), 0.04, 0.04, part(15));
  }
  // Slim brass trim and individual overhead picture lamps, batched into the wall mesh.
  if (len>3.2 && !canvas && !brand.canopy && f.dy>2.28) {
    beam(B,at(.23,.11,y0-.045),at(len-.23,.11,y0-.045),.045,.05,part(15));
    if ((pub || seed%3===1) && base+wallH>y1+.38) {
      const lamps=Math.min(4,Math.ceil(len/3.9));
      for(let i=0;i<lamps;i++){
        const t=len*(i+.5)/lamps;
        beam(B,at(t,.02,y1+.28),at(t,.43,y1+.19),.042,.04,part(15));
        beam(B,at(t-.15,.43,y1+.17),at(t+.15,.43,y1+.17),.12,.09,part(15));
      }
    }
  }
  if (pub) {
    // the hanging sign: on a two-storey pub an iron bracket out from the first floor with a braced arm and the
    // painted board hanging square to the street; on a single-storey pub (no wall above the fascia) a sign post
    // out on the forecourt with the board facing the road
    const t = len - 0.45, bH = 0.95;
    if (base + wallH - y1 > 1.3) {
      const yb = y1 + 1.05, arm = 1.25, bTop = yb - 0.1, mid = 0.72;
      beam(B, at(t, 0, yb), at(t, arm, yb), 0.05, 0.06, part(15), [0, 1, 0]);
      beam(B, at(t, 0, yb - 0.55), at(t, arm * 0.6, yb - 0.02), 0.035, 0.035, part(15), [0, 1, 0]);
      beam(B, at(t, 0.04, yb - 0.6), at(t, 0.04, yb + 0.12), 0.06, 0.12, part(15), [tx, 0, tz]);
      for (const d of [mid - 0.36, mid + 0.36]) beam(B, at(t, d, yb), at(t, d, bTop), 0.02, 0.02, part(15), [tx, 0, tz]);
      beam(B, at(t, mid, bTop), at(t, mid, bTop - bH), 0.07, 0.78, part(14), [nx, 0, nz]);
    } else {
      const d = 2.4, yt = base + 4.1;
      beam(B, at(t, d, base - 0.2), at(t, d, yt), 0.14, 0.14, part(15), [tx, 0, tz]);
      beam(B, at(t + 0.07, d, yt - 0.1), at(t - 1.15, d, yt - 0.1), 0.06, 0.06, part(15), [0, 1, 0]);
      for (const k of [-0.15, -1.0]) beam(B, at(t + k, d, yt - 0.1), at(t + k, d, yt - 0.22), 0.02, 0.02, part(15), [tx, 0, tz]);
      beam(B, at(t - 0.575, d, yt - 0.22), at(t - 0.575, d, yt - 0.22 - bH), 0.07, 0.9, part(14), [tx, 0, tz]);
    }
  }
  if ((pub || garden || (brand.eat==='cafe' && seed%2===0)) && len>4 && f.dy>2.45) {
    const t=pub?len-.45:-2;
    // hanging baskets either end of the fascia
    for (const tb of [0.45, len - 0.45]) {
      if (Math.abs(tb - t) < 0.9) continue;
      const c = at(tb, .55, canvas ? y1+.39 : y0-.32), r = .25;
      beam(B, at(tb, 0, c[1]+.19), at(tb, .6, c[1]+.19), 0.03, 0.03, part(15), [0, 1, 0]);
      const V = [[r, 0, 0], [-r, 0, 0], [0, r * 0.8, 0], [0, -r * 0.9, 0], [0, 0, r], [0, 0, -r]].map(([a, b, cc]) => [c[0] + a, c[1] + b, c[2] + cc]);
      for (const [i, j] of [[0, 4], [4, 1], [1, 5], [5, 0]]) for (const k of [2, 3]) tri(B, V[i], V[j], V[k], [V[i][0] + V[j][0] + V[k][0] - 3 * c[0], V[i][1] + V[j][1] + V[k][1] - 3 * c[1], V[i][2] + V[j][2] + V[k][2] - 3 * c[2]], [[0, 0], [1, 0], [0.5, 1]], part(17));
    }
  }
}

// canted bay window (ground floor, or both floors on some houses) and a hood over the front door
function addFrontage(B, F, base, low, wallH, floorH, ex, seed, style) {
  const part = k => [...ex.slice(0, 3), k];
  const tx = (F.x1 - F.x0) / F.fl, tz = (F.z1 - F.z0) / F.fl, nx = tz, nz = -tx;          // along the wall, outward
  const at = (t, d) => [F.x0 + tx * t + nx * d, F.z0 + tz * t + nz * d];
  if (F.fl >= 4.7 && style.bay) {
    const bt = (F.dT < 0.5 ? 0.7 : 0.3) * F.fl, back = 1.15, frontW = 0.72, dep = 0.62;
    const twoStorey = wallH > 4.6 && seed % 3 === 0;
    const yTop = base + (twoStorey ? Math.min(wallH - 0.25, floorH * 2 - 0.1) : Math.min(floorH - 0.1, 2.62));
    const C = [at(bt - back, 0), at(bt - frontW, dep), at(bt + frontW, dep), at(bt + back, 0)];
    // three glazed faces: u runs 0..1 across each side face and 0..2 across the front (two lights)
    const faces = [[C[0], C[1], 1], [C[1], C[2], 2], [C[2], C[3], 1]];
    for (const [a, b, n] of faces) {
      const nm = [(b[1] - a[1]), 0, -(b[0] - a[0])];
      quad(B, [a[0], low, a[1]], [b[0], low, b[1]], [b[0], yTop, b[1]], [a[0], yTop, a[1]], nm, [[0, low - base], [n, low - base], [n, yTop - base], [0, yTop - base]], part(12));
    }
    // lean-to roof over the bay
    const rT = yTop + 0.42, rF = yTop + 0.08, o = 0.08;
    const R = [at(bt - back - o, 0), at(bt - frontW - o, dep + o), at(bt + frontW + o, dep + o), at(bt + back + o, 0)];
    quad(B, [R[0][0], rT, R[0][1]], [R[1][0], rF, R[1][1]], [R[2][0], rF, R[2][1]], [R[3][0], rT, R[3][1]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], part(13));
    quad(B, [R[1][0], rF - 0.16, R[1][1]], [R[2][0], rF - 0.16, R[2][1]], [R[2][0], rF, R[2][1]], [R[1][0], rF, R[1][1]], [nx, 0, nz], null, part(7));
    quad(B, [C[1][0], yTop, C[1][1]], [C[2][0], yTop, C[2][1]], [R[2][0], rF - 0.16, R[2][1]], [R[1][0], rF - 0.16, R[1][1]], [0, -1, 0], null, part(11));
  }
  if (!style.hood) return;
  // door hood on brackets
  const dt = F.dT * F.fl, hw = 0.78, dep = 0.75, y = base + 2.38;
  const A0 = at(dt - hw, 0), A1 = at(dt + hw, 0), B0 = at(dt - hw, dep), B1 = at(dt + hw, dep);
  quad(B, [A0[0], y + 0.32, A0[1]], [A1[0], y + 0.32, A1[1]], [B1[0], y + 0.06, B1[1]], [B0[0], y + 0.06, B0[1]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], part(13));
  quad(B, [B0[0], y - 0.04, B0[1]], [B1[0], y - 0.04, B1[1]], [B1[0], y + 0.06, B1[1]], [B0[0], y + 0.06, B0[1]], [nx, 0, nz], null, part(7));
  quad(B, [A0[0], y - 0.04, A0[1]], [A1[0], y - 0.04, A1[1]], [B1[0], y - 0.04, B1[1]], [B0[0], y - 0.04, B0[1]], [0, -1, 0], null, part(11));
  for (const e of [-hw + 0.06, hw - 0.06]) { const p = at(dt + e, 0.02), q = at(dt + e, dep - 0.05); beam(B, [p[0], y - 0.35, p[1]], [q[0], y - 0.04, q[1]], 0.06, 0.1, part(7), [0, 1, 0]); }
}

// ------------------------------------------------------------------ car park bays
// White bay lines over each car park, on the lattice its parked cars stand on (the pipeline lays those out
// 2.6 m apart in rows 7.5 m apart, square to the car park's minimum rotated rectangle): car parks were bare
// planes of block paving with cars standing at angles nothing on the ground explained. A bay is painted where its
// whole 2.6 x 4.8 m footprint lies in the car park and clear of the roads through it, with side lines and a
// line at its head.
function parkingBays(B, parks, inPoly, yAt, inRoad) {
  const W = 0.1, line = (ax, az, bx, bz) => {   // a painted line in ~1.2 m pieces, each just above the surface
    const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / 1.2)), nx = -(bz - az) / l * W / 2, nz = (bx - ax) / l * W / 2;
    for (let i = 0; i < n; i++) {
      const x0 = ax + (bx - ax) * i / n, z0 = az + (bz - az) * i / n, x1 = ax + (bx - ax) * (i + 1) / n, z1 = az + (bz - az) * (i + 1) / n;
      const y0 = yAt(x0, z0), y1 = yAt(x1, z1);
      quad(B, [x0 - nx, y0, z0 - nz], [x1 - nx, y1, z1 - nz], [x1 + nx, y1, z1 + nz], [x0 + nx, y0, z0 + nz], [0, 1, 0], null, [0]);
    }
  };
  for (const { rings, lattice: [sx, sz, heading] } of parks) {
    const ang = heading - Math.PI / 2, ux = Math.cos(ang), uz = Math.sin(ang), vx = -uz, vz = ux;
    const P = (u, v) => [u * ux + v * vx, u * uz + v * vz];
    const u0 = sx * ux + sz * uz, v0 = sx * vx + sz * vz;
    let i0 = 1e9, i1 = -1e9, j0 = 1e9, j1 = -1e9;
    for (const [x, z] of rings[0]) {
      const u = x * ux + z * uz - u0, v = x * vx + z * vz - v0;
      i0 = Math.min(i0, Math.floor(u / 2.6)); i1 = Math.max(i1, Math.ceil(u / 2.6)); j0 = Math.min(j0, Math.floor(v / 7.5)); j1 = Math.max(j1, Math.ceil(v / 7.5));
    }
    if ((i1 - i0) * (j1 - j0) > 40000) continue;
    const ok = (u, v) => { const [x, z] = P(u, v); return x >= 0 && z >= 0 && x <= TILE && z <= TILE && inPoly(rings, x, z) && !inRoad(x, z, 0.3); };
    const memo = new Map(), bay = (i, j) => { const k = i * 100003 + j; if (!memo.has(k)) { const u = u0 + i * 2.6, v = v0 + j * 7.5;
      memo.set(k, ok(u, v) && ok(u - 1.2, v - 2.3) && ok(u + 1.2, v - 2.3) && ok(u - 1.2, v + 2.3) && ok(u + 1.2, v + 2.3)); } return memo.get(k); };
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (!bay(i, j)) continue;
      const u = u0 + i * 2.6, v = v0 + j * 7.5;
      const seg = (ua, va, ub, vb) => { const [ax, az] = P(ua, va), [bx, bz] = P(ub, vb); line(ax, az, bx, bz); };
      seg(u - 1.3, v - 2.4, u - 1.3, v + 2.4);                       // left side line
      if (!bay(i + 1, j)) seg(u + 1.3, v - 2.4, u + 1.3, v + 2.4);    // the row's last right-hand line
      seg(u - 1.3, v + 2.4, u + 1.3, v + 2.4);                       // head of the bay
    }
  }
}

// ------------------------------------------------------------------ road markings
function buildMarkings(header, ox, oz, hAt0, deckOf = new Map(), more = null) {
  const B = new Buf(1);
  if (more) more(B);
  if (!NET) return B.pack();
  const P = NET.pts, cum = NET.cum;
  for (const e of header.edges) {
    if (NET.dead?.[e]) continue;
    const c = NET.cls[e];
    if (!NET.driveCls.has(c)) continue;
    const name = NET.classes[c];
    const minor = name === 'service' || name === 'track';
    const f = NET.flags[e];
    if (f & 8) continue;
    const bridge = !!(f & 4);
    // where a deck carries a piece of this road (approach slab, sagging ground) its markings lie on the deck
    const dk = deckOf.get(e);
    // markings sit just above the flat carriageway (or the deck), not in the terrain triangles
    const hAt = (x, z) => {
      if (dk) for (const [ax, ay, az, bx, by, bz, hw] of dk) {
        const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1e-6, t = ((x - ax) * vx + (z - az) * vz) / L2;
        if (t < -0.02 || t > 1.02) continue;
        const tc = Math.max(0, Math.min(1, t));
        if (Math.hypot(ax + vx * tc - x, az + vz * tc - z) <= hw + 0.45) return ay + (by - ay) * tc - 0.005;
      }
      if (!bridge) {
        const pr = profileAt(x + ox, z + oz), g = pr && pr.ground;
        if (g && g.d <= g.hw + 0.45) return g.y - 0.01;
      }
      return hAt0(x, z);
    };
    const st = NET.pstart[e], n = NET.pcount[e];
    const L = cum[st + n - 1];
    const pts = []; for (let i = 0; i < n; i++) pts.push([P[(st + i) * 3] - ox, P[(st + i) * 3 + 1], P[(st + i) * 3 + 2] - oz, cum[st + i]]);
    const yAt = bridge ? (p, s) => sampleY(pts, s) + 0.065 : (p) => hAt(p[0], p[2]) + 0.07;
    const w = NET.width[e], lf = NET.lanesF[e], lb = NET.lanesB[e], oneway = f & 1;
    const s0 = NET.cutA[e], s1 = L - NET.cutB[e];
    const inTile = p => p[0] >= 0 && p[0] < TILE && p[2] >= 0 && p[2] < TILE;
    const line = (offset, width, from, to, dash, gap, id) => {
      for (let s = from; s < to; s += dash + gap) {
        const a = s, b = Math.min(to, s + dash);
        if (b - a < 0.2) continue;

        const segs = Math.max(1, Math.ceil((b - a) / 3));
        for (let k = 0; k < segs; k++) {
          const ta = a + (b - a) * k / segs, tb = a + (b - a) * (k + 1) / segs;
          if (!inTile(posAt(pts,(ta+tb)/2))) continue;
          const A1 = posAt(pts, ta), B1 = posAt(pts, tb);
          const q = [[A1, -1], [B1, -1], [B1, 1], [A1, 1]].map(([p, sd]) => {
            const x = p[0] + p[3] * (offset + sd * width / 2), z = p[2] + p[4] * (offset + sd * width / 2);
            return [x, 0, z];
          });
          q[0][1] = yAt(q[0], ta); q[1][1] = yAt(q[1], tb); q[2][1] = yAt(q[2], tb); q[3][1] = yAt(q[3], ta);
          quad(B, q[0], q[1], q[2], q[3], [0, 1, 0], null, [id]);
        }
      }
    };
    const total = Math.max(1, lf + lb), lw = w / total;
    const hs = NET.shoulder ? NET.shoulder[e] : 0, hst = NET.strip ? NET.strip[e] : 0;
    // road studs (cat's eyes) every 18 m at a lateral offset: surf 4 red, 5 amber, 6 white
    const studs = (offset, id, phase = 0) => {
      for (let sv = s0 + 4 + phase; sv < s1 - 2; sv += 18) {
        const p = posAt(pts, sv); if (!inTile(p)) continue;
        const ax = -p[4], az = p[3], cx = p[0] + p[3] * offset, cz = p[2] + p[4] * offset;
        const y = bridge ? sampleY(pts, sv) + 0.08 : hAt(cx, cz) + 0.09;
        const q = [[-0.09, -0.06], [0.09, -0.06], [0.09, 0.06], [-0.09, 0.06]].map(([a, l]) => [cx + ax * a + p[3] * l, y, cz + az * a + p[4] * l]);
        quad(B, q[0], q[1], q[2], q[3], [0, 1, 0], null, [id]);
      }
    };
    const fast = /^(motorway|trunk)/.test(name) || name === 'primary_link';
    if (!minor && L > 4 && s1 - s0 > 2 && w >= 4.5 && hs > 0) {
      // motorway (TSRGD 1012.1 / 1005): edge line between the hard shoulder and lane 1, offside edge line
      // beside the hard strip, 2 m lane lines with 7 m gaps; nothing on the hard shoulder itself
      const lwm = (w - hs - hst) / Math.max(1, lf);
      // the nearside edge line breaks (1.5 m marks) for 150 m where a slip road joins or leaves
      const zA = NET.linkNode.has(NET.ea[e]) ? Math.min(s1, s0 + 150) : s0, zB = NET.linkNode.has(NET.eb[e]) ? Math.max(zA, s1 - 150) : s1;
      if (zA > s0) line(w / 2 - hs, 0.2, s0, zA, 1.5, 1.5, 0);
      if (zB > zA) line(w / 2 - hs, 0.2, zA, zB, 1e4, 0, 0);
      if (s1 > zB) line(w / 2 - hs, 0.2, zB, s1, 1.5, 1.5, 0);
      line(-(w / 2 - hst), 0.2, s0, s1, 1e4, 0, 0);
      for (let k = 1; k < lf; k++) line(w / 2 - hs - k * lwm, 0.15, s0, s1, 2, 7, 0);
      studs(w / 2 - hs - 0.3, 4); studs(-(w / 2 - hst) + 0.3, 5);
      for (let k = 1; k < lf; k++) studs(w / 2 - hs - k * lwm, 6, 4.5);
    } else if (!minor && L > 4 && s1 - s0 > 2 && w >= 4.5) {
      if (!oneway && lf && lb && name !== 'living_street') {
        // centre line (TSRGD 1008), turning into a hazard warning line (1004) on the last 30 m before a
        // junction on the main roads
        const co = w / 2 - lf * lw, res = name === 'residential' || name === 'unclassified' || name === 'service';
        const mk = res ? 2.5 : 4, gp = res ? 4 : 5, major = /^(primary|secondary|tertiary|trunk)/.test(name);
        const hzA = major && NET.cutA[e] > 0 ? Math.min(s1, s0 + 30) : s0, hzB = major && NET.cutB[e] > 0 ? Math.max(hzA, s1 - 30) : s1;
        if (hzA > s0) line(co, 0.1, s0, hzA, 4, 2, 0);
        if (hzB > hzA) line(co, 0.1, hzA, hzB, mk, gp, 0);
        if (hzB < s1) line(co, 0.1, hzB, s1, 4, 2, 0);
      }
      // lane lines (forward lanes are left of centre: offset positive = left): 2 m / 7 m on fast roads,
      // 1 m / 5 m in town (TSRGD 1005)
      const [ld, lg] = fast ? [2, 7] : [1, 5];
      for (let k = 1; k < lf; k++) line(w / 2 - k * lw, 0.1, s0, s1, ld, lg, 0);
      for (let k = 1; k < lb; k++) line(-(w / 2 - k * lw), 0.1, s0, s1, ld, lg, 0);
      if (/motorway|trunk|primary/.test(name)) {
        line(w / 2 - 0.25, 0.15, s0, s1, 1e4, 0, 0);
        // a slip road's offside edge, where it runs alongside the motorway lane it leaves or joins: broken
        const lA = name === 'motorway_link' && NET.linkNode.has(NET.ea[e]) ? Math.min(s1, s0 + 80) : s0, lB = name === 'motorway_link' && NET.linkNode.has(NET.eb[e]) ? Math.max(lA, s1 - 80) : s1;
        if (lA > s0) line(-(w / 2 - 0.25), 0.15, s0, lA, 1.5, 1.5, 0);
        if (lB > lA) line(-(w / 2 - 0.25), 0.15, lA, lB, 1e4, 0, 0);
        if (s1 > lB) line(-(w / 2 - 0.25), 0.15, lB, s1, 1.5, 1.5, 0);
      }
      // dual carriageways and slip roads at speed: red studs on the nearside edge, amber offside, white between lanes
      if (oneway && fast && /motorway|trunk/.test(name)) { studs(w / 2 - 0.45, 4); studs(-(w / 2 - 0.45), 5); for (let k = 1; k < lf; k++) studs(w / 2 - k * lw, 6, 4.5); }
      if (header.core && /primary|secondary|tertiary/.test(name)) { for (const s of [1, -1]) { line(s * (w / 2 - 0.25), 0.08, s0, s1, 1e4, 0, 1); line(s * (w / 2 - 0.42), 0.08, s0, s1, 1e4, 0, 1); } }
    }
    // street ironwork: gully grates in the channel by each kerb every 20-30 m, and an inspection cover in a lane
    // now and then (marking surf 8 cover, 9 gully; uv across the casting for its pattern)
    if (!minor && !bridge && L > 8 && w >= 4.5 && !/^motorway/.test(name) && s1 - s0 > 6) {
      const sd = (e * 2654435761) >>> 0, rr = k => ((Math.imul(sd ^ Math.imul(k + 1, 40503), 2246822519) >>> 0) % 10007) / 10007;
      const casting = (sv, off, al, ac, id, lift) => {
        const p = posAt(pts, sv); if (!inTile(p)) return;
        const dx = -p[4], dz = p[3], cx = p[0] + p[3] * off, cz = p[2] + p[4] * off, y = hAt(cx, cz) + lift;
        const q = [[-al, -ac], [al, -ac], [al, ac], [-al, ac]].map(([a, c]) => [cx + dx * a + p[3] * c, y, cz + dz * a + p[4] * c]);
        quad(B, q[0], q[1], q[2], q[3], [0, 1, 0], null, [id]);
      };
      const gap = 20 + rr(1) * 10;
      for (const side of [1, -1]) for (let sv = s0 + 3 + rr(side + 3) * gap; sv < s1 - 3; sv += gap) casting(sv, side * (w / 2 - 0.19), 0.24, 0.16, 9, 0.078);
      const lanes = Math.max(1, lf + lb), lwc = w / lanes;
      for (let k = 0, sv = s0 + 6 + rr(7) * 30; sv < s1 - 6 && k < 40; k++, sv += 35 + rr(k + 11) * 60) {
        const lane = Math.floor(rr(k + 31) * lanes), off = w / 2 - (lane + 0.5) * lwc + (rr(k + 51) - 0.5) * Math.min(0.8, lwc * 0.3);
        const big = rr(k + 71) < 0.5;
        casting(sv, off, big ? 0.32 : 0.3, big ? 0.32 : 0.23, 8, 0.076);
      }
    }
    // stop / give-way lines at ends
    const endLine = (atEnd, code, stopDist) => {
      const dirLeft = atEnd ? 1 : -1; // forward traffic arrives at B on the left half
      const s = atEnd ? (stopDist != null ? stopDist : L - Math.max(1.5, NET.cutB[e] - 0.5)) : (stopDist != null ? L - stopDist : Math.max(1.5, NET.cutA[e] - 0.5));
      if (s <= 0.3 || s >= L - 0.3) return;
      const p = posAt(pts, s); if (!inTile(p)) return;
      const halfFrom = oneway ? -w / 2 + 0.3 : 0.1, halfTo = w / 2 - 0.3;
      const tx = p[3], tz = p[4]; // left normal (p[3],p[4]) is lateral unit
      const sgn = oneway ? 1 : dirLeft;
      const mk = (o0, o1, thick, alongOff, id) => {
        const dx = -p[4] * (atEnd ? 1 : -1), dz = p[3] * (atEnd ? 1 : -1); // along travel
        const base = [p[0] + dx * alongOff, p[2] + dz * alongOff];
        const a = [base[0] + tx * o0 * sgn, 0, base[1] + tz * o0 * sgn], b = [base[0] + tx * o1 * sgn, 0, base[1] + tz * o1 * sgn];
        const c = [b[0] + dx * thick, 0, b[2] + dz * thick], d = [a[0] + dx * thick, 0, a[2] + dz * thick];
        for (const v of [a, b, c, d]) v[1] = bridge ? p[1] + 0.065 : hAt(v[0], v[2]) + 0.075;
        quad(B, a, b, c, d, [0, 1, 0], null, [id]);
      };
      if (code === 3 || code === 2) mk(halfFrom, halfTo, code === 2 ? 0.4 : 0.3, 0, 0);
      else if (code === 1) {   // give way: double broken line (TSRGD 1003)
        for (let o = halfFrom; o < halfTo; o += 0.9) { mk(o, Math.min(halfTo, o + 0.6), 0.2, 0, 0); mk(o, Math.min(halfTo, o + 0.6), 0.2, 0.4, 0); }
      } else if (code === 4) { // roundabout entry: single broken line (TSRGD 1003.1)
        for (let o = halfFrom; o < halfTo; o += 0.9) mk(o, Math.min(halfTo, o + 0.6), 0.2, 0, 0);
      }
    };
    const stops = NET.stops.get(e) || [];
    for (const [d, stop] of stops) { if (d === 1) endLine(true, 3, stop); else endLine(false, 3, stop); }
    if (NET.ctrlB[e] && NET.ctrlB[e] !== 3) endLine(true, NET.ctrlB[e]);
    if (NET.ctrlA[e] && NET.ctrlA[e] !== 3 && !oneway) endLine(false, NET.ctrlA[e]);
    // give-way triangle (TSRGD 1023) 15 m before a give-way line on a road wide enough for one: an outline,
    // point towards the driver, in the approaching lane
    if (!minor && w >= 4.5) for (const [atEnd, code] of [[true, NET.ctrlB[e]], [false, oneway ? 0 : NET.ctrlA[e]]]) {
      if (code !== 1) continue;
      const dir = atEnd ? 1 : -1, line0 = atEnd ? L - Math.max(1.5, NET.cutB[e] - 0.5) : Math.max(1.5, NET.cutA[e] - 0.5);
      const tip = line0 - dir * 18.75, base = tip + dir * 3.75;
      if (Math.min(tip, base) < 2 || Math.max(tip, base) > L - 2) continue;
      const lane = oneway ? 0 : dir * w / 4, half = Math.min(0.62, w / 8);
      const A = posAt(pts, tip); if (!inTile(A)) continue;
      const corner = (sv, o) => { const p = posAt(pts, sv), x = p[0] + p[3] * o, z = p[2] + p[4] * o; return [x, bridge ? p[1] + 0.065 : hAt(x, z) + 0.075, z]; };
      const T = corner(tip, lane), B1 = corner(base, lane - half), B2 = corner(base, lane + half);
      for (const [u, v] of [[T, B1], [T, B2], [B1, B2]]) {
        const dx = v[0] - u[0], dz = v[2] - u[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.08, nz = dx / l * 0.08;
        quad(B, [u[0] - nx, u[1], u[2] - nz], [v[0] - nx, v[1], v[2] - nz], [v[0] + nx, v[1], v[2] + nz], [u[0] + nx, u[1], u[2] + nz], [0, 1, 0], null, [0]);
      }
    }
    // crossings
    for (const cr of NET.cross.get(e) || []) {
      const idx = cr[1], kind = cr[2];
      const s = cum[st + idx];
      const p = posAt(pts, s); if (!inTile(p)) continue;
      const along = [-p[4], p[3]]; // travel dir
      const lat = [p[3], p[4]];
      const put = (o0, o1, a0, a1, id) => {
        const v = [[o0, a0], [o1, a0], [o1, a1], [o0, a1]].map(([o, a]) => {
          const x = p[0] + lat[0] * o + along[0] * a * -1, z = p[2] + lat[1] * o + along[1] * a * -1;
          return [x, bridge ? p[1] + 0.065 : hAt(x, z) + 0.076, z];
        });
        quad(B, v[0], v[1], v[2], v[3], [0, 1, 0], null, [id]);
      };
      // Tactile landings are inferred only on mapped/inferred pavement sides.
      // (v0.59: none on a road moved onto a merged bridge pair (Shepherd's Hill): its kerbs no longer meet the
      // drawn pavement, and the landings stood as buff patches on the old carriageway)
      for (const [side,bit] of [[1,1],[-1,2]]) if ((NET.pav?.[e] & bit) && !NET.moved?.has(e)) {
        const o0=side*(w/2+.12), o1=side*(w/2+1.05);
        const landing=[[o0,-.9],[o1,-.9],[o1,.9],[o0,.9]].map(([o,a])=>{
          const x=p[0]+lat[0]*o+along[0]*a,z=p[2]+lat[1]*o+along[1]*a;
          return [x,bridge?p[1]+.185:paveHeight(x,z,ox,oz,hAt0,.185),z];
        });
        quad(B,...landing,[0,1,0],null,[kind==='uncontrolled'?3:2]);
      }
      if (kind === 'zebra') {
        for (let o = -w / 2 + 0.2; o < w / 2 - 0.4; o += 1.0) put(o, o + 0.5, -1.4, 1.4, 0);
        zigzags(B, pts, s, w, bridge, hAt, inTile, s0, s1);
      } else if (kind === 'signal') {
        for (let o = -w / 2; o < w / 2; o += 0.6) { put(o, o + 0.3, -1.6, -1.45, 0); put(o, o + 0.3, 1.45, 1.6, 0); }
        // zig-zags belong to stand-alone crossings, not to the crossings at a signalled junction
        const nearJunction = (NET.cutA[e] > 0 && s - s0 < 25) || (NET.cutB[e] > 0 && s1 - s < 25);
        if (!nearJunction) zigzags(B, pts, s, w, bridge, hAt, inTile, s0, s1);
      }
    }
    // bus stop box (TSRGD 1025.1) in the kerbside lane: a broken yellow line with tapered ends from 23 m
    // before the flag to 3 m past it, and BUS STOP in elongated letters read by the approaching driver
    for (const [sb, side, laneW, served] of NET.bays.get(e) || []) {
      if (!served || bridge) continue;
      const dir = side > 0 ? 1 : -1;                         // +1: buses run a->b with the stop on their left
      const k0 = w / 2 - 0.2, k1 = Math.max(0.35, w / 2 - laneW + 0.3);
      const lo = Math.max(1, Math.min(sb - dir * 23, sb + dir * 3)), hi = Math.min(L - 1, Math.max(sb - dir * 23, sb + dir * 3));
      if (hi - lo < 10 || k0 - k1 < 1.8) continue;
      if (!inTile(posAt(pts, (lo + hi) / 2))) continue;
      const P4 = (s, o) => { const p = posAt(pts, s), x = p[0] + p[3] * o, z = p[2] + p[4] * o; return [x, hAt(x, z) + 0.078, z]; };
      const rect = (sa, oa, sb2, ob) => quad(B, P4(sa, oa), P4(sb2, oa), P4(sb2, ob), P4(sa, ob), [0, 1, 0], null, [1]);
      line(side * k1, 0.1, lo + 2, hi - 2, 0.9, 0.6, 1);
      for (const [sA, sB] of [[lo, lo + 2], [hi, hi - 2]]) for (let q = 0; q < 3; q++) {   // tapers, kerb to the broken line
        const t0 = q / 3, t1 = (q + 0.6) / 3, oA = side * (k0 + (k1 - k0) * t0), oB = side * (k0 + (k1 - k0) * t1);
        const a = P4(sA + (sB - sA) * t0, oA), b = P4(sA + (sB - sA) * t1, oB);
        const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.05, nz = dx / l * 0.05;
        quad(B, [a[0] - nx, a[1], a[2] - nz], [b[0] - nx, b[1], b[2] - nz], [b[0] + nx, b[1], b[2] + nz], [a[0] + nx, a[1], a[2] + nz], [0, 1, 0], null, [1]);
      }
      // letters: u across from the driver's left (the kerb), v along the road away from the driver
      const word = (text, tFrom) => {
        const lw = 0.55, gap = 0.12, wide = text.length * lw + (text.length - 1) * gap, q0 = (k0 - k1 - wide) / 2;
        [...text].forEach((ch, i) => {
          for (const [u0, v0, u1, v1] of GLYPHS[ch] || []) {
            const qa = q0 + i * (lw + gap) + u0 * lw, qb = q0 + i * (lw + gap) + u1 * lw;
            const sa = sb + dir * (tFrom + v0 * 1.6), sb2 = sb + dir * (tFrom + v1 * 1.6);
            rect(sa, side * (k0 - qa), sb2, side * (k0 - qb));
          }
        });
      };
      word('BUS', -14); word('STOP', -10.5);
    }
  }
  return B.pack();
}
// block capitals for road text: [u0, v0, u1, v1] in a unit cell (u across from the reader's left, v away)
const GLYPHS = {
  B: [[0, 0, 0.22, 1], [0, 0.86, 0.8, 1], [0, 0.43, 0.8, 0.57], [0, 0, 0.8, 0.14], [0.78, 0.57, 1, 0.86], [0.78, 0.14, 1, 0.43]],
  U: [[0, 0.14, 0.22, 1], [0.78, 0.14, 1, 1], [0.1, 0, 0.9, 0.14]],
  S: [[0.1, 0.86, 1, 1], [0, 0.57, 0.22, 0.9], [0.1, 0.43, 0.9, 0.57], [0.78, 0.1, 1, 0.43], [0, 0, 0.9, 0.14]],
  T: [[0, 0.86, 1, 1], [0.39, 0, 0.61, 0.86]],
  O: [[0, 0.1, 0.22, 0.9], [0.78, 0.1, 1, 0.9], [0.1, 0.86, 0.9, 1], [0.1, 0, 0.9, 0.14]],
  P: [[0, 0, 0.22, 1], [0, 0.86, 0.9, 1], [0, 0.43, 0.9, 0.57], [0.78, 0.57, 1, 0.86]],
};
// zig-zags (TSRGD 1001.3) along both kerbs either side of a crossing, kept to this road: they stop where it
// meets a junction instead of piling up across it
function zigzags(B, pts, s, w, bridge, hAt, inTile, lo = 0, hi = Infinity) {
  for (const dir of [-1, 1]) for (const lat of [w / 2 - 0.3, -(w / 2 - 0.3)]) {
    for (let k = 0; k < 8; k++) {
      const a = s + dir * (3 + k * 2), b = s + dir * (3 + (k + 1) * 2);
      if (Math.min(a, b) < lo || Math.max(a, b) > hi) continue;
      const pa = posAt(pts, a), pb = posAt(pts, b);
      if (!pa || !pb || !inTile(pa)) continue;
      const oa = lat + (k % 2 ? 0.3 : -0.3) * Math.sign(lat), ob = lat + (k % 2 ? -0.3 : 0.3) * Math.sign(lat);
      const A1 = [pa[0] + pa[3] * oa, 0, pa[2] + pa[4] * oa], B1 = [pb[0] + pb[3] * ob, 0, pb[2] + pb[4] * ob];
      const dx = B1[0] - A1[0], dz = B1[2] - A1[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.05, nz = dx / l * 0.05;
      const q = [[A1[0] - nx, A1[2] - nz], [B1[0] - nx, B1[2] - nz], [B1[0] + nx, B1[2] + nz], [A1[0] + nx, A1[2] + nz]].map(([x, z]) => [x, bridge ? pa[1] + 0.065 : hAt(x, z) + 0.077, z]);
      quad(B, q[0], q[1], q[2], q[3], [0, 1, 0], null, [0]);
    }
  }
}
// pts entries: [x, y, z, cum]; returns [x, y, z, leftx, leftz]
function posAt(pts, s) {
  const L = pts[pts.length - 1][3];
  s = Math.max(0, Math.min(L, s));
  let i = 1; while (i < pts.length - 1 && pts[i][3] < s) i++;
  const a = pts[i - 1], b = pts[i], seg = (b[3] - a[3]) || 1, t = (s - a[3]) / seg;
  const dx = (b[0] - a[0]) / seg, dz = (b[2] - a[2]) / seg;
  // left of travel direction (dx,dz) is (dz,-dx)
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, dz, -dx];
}
function sampleY(pts, s) { return posAt(pts, s)[1]; }

// (v1.7.4) The level grid's water never lies buried under its own bed. The pipeline gave some rivers the level of
// the river they run into (the Kennet through Reading at the Thames's 35.4 m, its bed at 39.5 m), so their water was
// drawn under the ground: no river to see, swim or take a boat down; others lay a few centimetres over their bed.
// Every node of the grid in the water (as tiles.js waterLevel finds it: water landcover within 2 m) stands at least
// MIN_DEPTH over the carved bed there, and a node on the bank beside it is brought up to the raised water beside it,
// so the surface meets the bank instead of sloping down under it.
const MIN_DEPTH = 70;   // cm
// (a node is raised by no more than the middle of the channel beside it needs, the water node within 12 m furthest
// from the bank: a river buried right across, like the Kennet, comes up; a shallow margin beside a deep channel, the
// Thames's edges, doesn't, which would stand a hump up in a flat river)
function waterOverBed(WL0, H, lcAt) {
  const N = NT * NT, need = new Int32Array(N).fill(-1);
  let any = false;
  for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
    const k = j * NT + i, v = WL0[k]; if (v === 32767) continue;
    const x = Math.min(i * STEP, TILE - 1), z = Math.min(j * STEP, TILE - 1);
    if (![[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => lcAt(Math.max(0, x + a), Math.max(0, z + b)) === 4)) continue;
    need[k] = Math.max(0, Math.round(H[k] * 100) + MIN_DEPTH - v); if (need[k] > 0) any = true;
  }
  if (!any) return WL0;
  // each water node's distance from the bank (in nodes, through water; the tile's edge isn't a bank)
  const dist = new Int16Array(N).fill(-1), Q = [];
  for (let k = 0; k < N; k++) if (need[k] < 0) { dist[k] = 0; Q.push(k); }
  for (let h = 0; h < Q.length; h++) {
    const k = Q[h], i = k % NT, j = (k - i) / NT;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= NT || jj >= NT) continue; const q = jj * NT + ii; if (dist[q] < 0) { dist[q] = dist[k] + 1; Q.push(q); } }
  }
  const WL = new Int16Array(WL0), raised = new Uint8Array(N);
  for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
    const k = j * NT + i; if (need[k] <= 0) continue;
    // the channel's middle near it: the water node within 12 m furthest from the bank (the least needy of those)
    let cd = -1, cn = need[k];
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) {
      const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= NT || jj >= NT) continue;
      const q = jj * NT + ii; if (need[q] < 0) continue;
      const dq = dist[q] < 0 ? 99 : dist[q];
      if (dq > cd || (dq === cd && need[q] < cn)) { cd = dq; cn = need[q]; }
    }
    const m = Math.min(need[k], cn);
    if (m > 0 && WL[k] + m < 32767) { WL[k] += m; raised[k] = 1; }
  }
  const out = new Int16Array(WL);
  for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
    const k = j * NT + i; if (raised[k] || WL[k] === 32767) continue;
    let m = -32768;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= NT || jj >= NT) continue; const q = jj * NT + ii; if (raised[q] && WL[q] > m) m = WL[q]; }
    if (m > out[k] && need[k] < 0) out[k] = m;   // (a bank node: up to the raised water beside it)
  }
  return out;
}

// (v1.7.9) Rivers in their banks. The level grid's water could stand above the ground beside it: a narrow river
// whose bed the pipeline never cut (the Kennet past The Oracle, its bed at the level of the paving either side, so
// waterOverBed brought the water up over the paving), or the bank on one side lower than the bed. The water spread
// over the riverside walks, with a ragged edge where the paving rose through it. And where the bed was cut the bank
// sloped all the way down from the paving to the bed inside the mapped water, so the walks along the top tipped
// down into it.
// Now, for a river or canal up to ~30 m across (a wet node with no node more than 3 from the bank within 4 of it),
// the water stands RB_FREE under the lowest of the banks beside it (the ground within 2 nodes, paving at its
// surface), a level shared across the channel, and the bed is cut under it: RB_EDGE deep at the edge, RB_DEEP
// further in. Every node of the mapped water is cut, so the bank drops at the water's mapped edge (the paving's edge
// gets its retaining wall and railing there: the "railings and retaining walls" pass) rather than sloping in under
// the walks. A wide river (the Thames) keeps its level, which the rest of it shares; only a grass bank lower than its
// water is raised clear of it. Nothing is lowered by more than RB_MAX (a lock, an underpass beside the water).
const RB_FREE = 0.75, RB_EDGE = 0.7, RB_DEEP = 1.4, RB_MAX = 2.5;
function riverBanks(H, WL, lcAt) {
  const N = NT * NT, wet = new Uint8Array(N);
  let any = false;
  for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
    const k = j * NT + i; if (WL[k] === 32767) continue;
    const x = Math.min(i * STEP, TILE - 1), z = Math.min(j * STEP, TILE - 1);
    if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => lcAt(Math.max(0, x + a), Math.max(0, z + b)) === 4)) { wet[k] = 1; any = true; }
  }
  if (!any) return null;
  const lcN = k => { const i = k % NT, j = (k - i) / NT; return lcAt(Math.min(i * STEP, TILE - 1), Math.min(j * STEP, TILE - 1)); };
  // what a walker or a car is on at a land node: the ground, or the paving laid over it
  const surf = k => { const c = lcN(k); return H[k] + (c === 2 || c === 12 ? 0.17 : c === 10 ? 0.07 : c === 1 ? 0.05 : 0); };
  // each wet node's distance from the bank (in nodes, through water; the tile's edge isn't a bank)
  const dist = new Int16Array(N).fill(-1), Q = [];
  for (let k = 0; k < N; k++) if (!wet[k]) { dist[k] = 0; Q.push(k); }
  for (let h = 0; h < Q.length; h++) {
    const k = Q[h], i = k % NT, j = (k - i) / NT;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= NT || jj >= NT) continue; const q = jj * NT + ii; if (dist[q] < 0) { dist[q] = dist[k] + 1; Q.push(q); } }
  }
  const around = (i, j, r, f) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii < NT && jj < NT) f(jj * NT + ii, a, b); } };
  // narrow: no node more than 3 from the bank within 4 nodes (an open tile edge counts as far from a bank)
  const narrow = new Uint8Array(N), want = new Int32Array(N).fill(32767);
  for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
    const k = j * NT + i; if (!wet[k]) continue;
    let far = 0; around(i, j, 4, q => { if (wet[q]) far = Math.max(far, dist[q] < 0 ? 99 : dist[q]); });
    if (far > 3) continue;
    narrow[k] = 1;
    // the lowest bank within 2 nodes (land, not a hole more than RB_MAX under the water)
    let bank = Infinity; around(i, j, 2, q => { if (wet[q]) return; const y = surf(q); if (y > WL[k] / 100 - RB_MAX && y < bank) bank = y; });
    if (bank < Infinity) want[k] = Math.min(WL[k], Math.round((bank - RB_FREE) * 100));
  }
  // one level across the channel: each narrow node takes the lowest wanted within 3 nodes (and never more than
  // RB_MAX under where it was)
  const out = new Int16Array(WL);
  for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
    const k = j * NT + i; if (!narrow[k]) continue;
    let m = want[k]; around(i, j, 3, q => { if (narrow[q] && want[q] < m) m = want[q]; });
    if (m < WL[k]) out[k] = Math.max(m, WL[k] - RB_MAX * 100);
  }
  // the grid's level reaches a node or two under the banks beside a narrow river (buildWater samples it there):
  // those come down with the water beside them
  for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
    const k = j * NT + i; if (wet[k] || WL[k] === 32767) continue;
    let m = 32767; around(i, j, 1, q => { if (narrow[q] && out[q] < m) m = out[q]; });
    if (m < out[k]) out[k] = m;
  }
  WL.set(out);
  // the paving's ground (build: hAtP): over a narrow river's water, the banks' own level
  const HB = new Float32Array(H);
  for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
    const k = j * NT + i; if (!narrow[k]) continue;
    let s = 0, n = 0; around(i, j, 2, q => { if (!wet[q] && H[q] > WL[k] / 100) { s += H[q]; n++; } });
    if (n) HB[k] = Math.max(H[k], s / n);
  }
  // the bed cut under it, and a wide river's low grass banks raised clear of its water
  for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
    const k = j * NT + i, w = WL[k] / 100;
    if (wet[k]) {
      if (!narrow[k]) continue;
      const bed = w - (dist[k] <= 1 ? RB_EDGE : RB_DEEP);
      if (H[k] > bed) H[k] = bed;
    } else if (dist[k] === 0) {
      const c = lcN(k); if (c === 1 || c === 2 || c === 10 || c === 12 || c === 9 || c === 3) continue;   // (paved, rail, built: theirs)
      let lv = -Infinity; around(i, j, 1, q => { if (wet[q] && !narrow[q] && WL[q] / 100 > lv) lv = WL[q] / 100; });
      if (lv > -Infinity && H[k] < lv + 0.25 && H[k] > lv - 1.5) H[k] = HB[k] = lv + 0.25;
    }
  }
  HB.narrow = narrow;
  return HB;
}

// Water surfaces: the pipeline's water polygons (tile-local, padded under the banks) at the water level on the
// tile's 4 m grid (A.wl, cm, 32767 = none). wDepth = level minus the carved bed, for the water shader.
function buildWater(A, hAt) {
  const WL = A.wl, C = A.wtC, R = A.wtR, P = A.wtP;
  const lv = (x, z) => {
    const gx = Math.max(0, Math.min(NT - 1.0001, x / STEP)), gz = Math.max(0, Math.min(NT - 1.0001, z / STEP));
    const i = Math.floor(gx), j = Math.floor(gz), fu = gx - i, fv = gz - j;
    let s = 0, w = 0;
    for (const [a, b, k] of [[0, 0, (1 - fu) * (1 - fv)], [1, 0, fu * (1 - fv)], [0, 1, (1 - fu) * fv], [1, 1, fu * fv]]) {
      const v = WL[(j + b) * NT + i + a]; if (v !== 32767) { s += v * (k + 1e-4); w += k + 1e-4; }
    }
    if (w) return s / w / 100;
    // outside the grid's water cells: the nearest level within 3 cells
    let best = null, bd = 1e9;
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) {
      const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= NT || jj >= NT) continue;
      const v = WL[jj * NT + ii]; if (v === 32767) continue;
      const d = a * a + b * b; if (d < bd) { bd = d; best = v / 100; }
    }
    return best;
  };
  const pos = [], dep = [], idx = [];
  let ci = 0, ri = 0;
  for (let pi = 0; pi < P.length; pi++) {
    const flat = [], holes = [];
    for (let k = 0; k < P[pi]; k++) {
      const n = R[ri++];
      if (k) holes.push(flat.length / 2);
      for (let q = 0; q < n; q++) flat.push(C[(ci + q) * 2] / 10, C[(ci + q) * 2 + 1] / 10);
      ci += n;
    }
    const base = pos.length / 3, nv = flat.length / 2, ys = [];
    let ok = true;
    for (let q = 0; q < nv; q++) { const y = lv(flat[q * 2], flat[q * 2 + 1]); if (y == null) { ok = false; break; } ys.push(y); }
    if (!ok) continue;
    for (let q = 0; q < nv; q++) {
      const x = flat[q * 2], z = flat[q * 2 + 1];
      pos.push(x, ys[q], z); dep.push(Math.max(0, ys[q] - hAt(x, z)));
    }
    const t = earcut(flat, holes.length ? holes : null);
    for (let q = 0; q < t.length; q += 3) idx.push(base + t[q], base + t[q + 2], base + t[q + 1]);
  }
  if (!idx.length) return null;
  return { position: new Float32Array(pos), depth: new Float32Array(dep), index: new Uint32Array(idx) };
}

// Exact point-in-carriageway test from the tile's road polygons (pipeline: roadC/roadR/roadP, grid-clipped to 32 m
// cells, so a point only needs the polygons of its own cell and the neighbours). inRoad(x, z, margin) is true
// inside a carriageway or within `margin` of one; inRoad.outside(x, z, gap) gives the nearest point `gap` metres
// beyond the kerb.
function roadIndex(A, layer = 'road') {
  const C = A[layer + 'C'], R = A[layer + 'R'], P = A[layer + 'P'], cells = new Map(), rings = [];
  if (C && P) {
    let ci = 0, ri = 0;
    for (let pi = 0; pi < P.length; pi++) {
      const poly = [];
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (let k = 0; k < P[pi]; k++) {
        const n = R[ri++], ring = new Float32Array(n * 2);
        for (let q = 0; q < n; q++) { const x = C[(ci + q) * 2] / 10, z = C[(ci + q) * 2 + 1] / 10; ring[q * 2] = x; ring[q * 2 + 1] = z; if (!k) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }
        ci += n; poly.push(ring);
      }
      const id = rings.length; rings.push(poly);
      for (let cx = Math.floor(x0 / 32); cx <= Math.floor(x1 / 32); cx++) for (let cz = Math.floor(z0 / 32); cz <= Math.floor(z1 / 32); cz++) {
        const key = cx * 64 + cz; let l = cells.get(key); if (!l) cells.set(key, l = []); l.push(id);
      }
    }
  }
  const near = (x, z, m) => {
    const out = new Set();
    for (let cx = Math.floor((x - m) / 32); cx <= Math.floor((x + m) / 32); cx++) for (let cz = Math.floor((z - m) / 32); cz <= Math.floor((z + m) / 32); cz++) for (const id of cells.get(cx * 64 + cz) || []) out.add(id);
    return out;
  };
  const inside = (poly, x, z) => {
    let c = false;
    for (const ring of poly) for (let i = 0, j = ring.length / 2 - 1; i < ring.length / 2; j = i++) {
      const xi = ring[i * 2], zi = ring[i * 2 + 1], xj = ring[j * 2], zj = ring[j * 2 + 1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  // nearest point on a polygon's boundary, ignoring edges along the 32 m clipping grid (they are not kerbs)
  const nearestEdge = (poly, x, z) => {
    let best = null;
    for (const ring of poly) for (let i = 0, j = ring.length / 2 - 1; i < ring.length / 2; j = i++) {
      const ax = ring[j * 2], az = ring[j * 2 + 1], bx = ring[i * 2], bz = ring[i * 2 + 1];
      if ((Math.abs(ax - bx) < 1e-3 && Math.abs(ax / 32 - Math.round(ax / 32)) < 1e-4) || (Math.abs(az - bz) < 1e-3 && Math.abs(az / 32 - Math.round(az / 32)) < 1e-4)) continue;
      const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
      let t = ((x - ax) * ex + (z - az) * ez) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz);
      if (!best || d < best[2]) best = [px, pz, d];
    }
    return best;
  };
  const f = (x, z, m = 0) => {
    for (const id of near(x, z, m)) {
      const poly = rings[id];
      if (inside(poly, x, z)) return true;
      if (m > 0) { const e = nearestEdge(poly, x, z); if (e && e[2] < m) return true; }
    }
    return false;
  };
  f.outside = (x, z, gap) => {
    let best = null;
    for (const id of near(x, z, 12)) {
      const poly = rings[id]; if (!inside(poly, x, z)) continue;
      const e = nearestEdge(poly, x, z); if (!e) continue;
      const d = e[2] || 1e-3, ux = (e[0] - x) / d, uz = (e[1] - z) / d;
      const q = [e[0] + ux * gap, e[1] + uz * gap];
      if (!best || e[2] < best[2]) best = [q[0], q[1], e[2]];
    }
    return best && [best[0], best[1]];
  };
  return f;
}
