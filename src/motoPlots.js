// (v1.3.1) The motorbike venues' ground (motoTracks.js, motoSites.js): nothing is planted, fenced or built there, and
// no grass grows through the dirt. The supercross and the speedway take their whole arena (and the stand, vans and
// floodlights round it); the woodland scramble only its track and run-off through the trees, its paddock by the start
// and the lane in to it from the road, so the wood stands right up to the tape.
import { MOTO_TRACKS, centreline, jumpParts } from './motoTracks.js';
import { MOTO_SITES } from './motoSites.js';

const CELL = 8;
const V = [];
for (const [id, s] of Object.entries(MOTO_SITES)) {
  const T = MOTO_TRACKS[id]; if (!T) continue;
  const dx = Math.cos(s.ang), dz = Math.sin(s.ang), nx = -dz, nz = dx, W = T.area.W, D = T.area.D;
  const v = { id, kind: T.kind, x: s.x, z: s.z, dx, dz, nx, nz, W, D, hw: T.hw, R: Math.hypot(W, D) / 2 + 160 };
  if (T.kind === 'enduro') {
    const { rows } = centreline(T, 2), grid = new Map();
    v.rows = rows;
    rows.forEach((r, i) => { const k = Math.floor(r.x / CELL) + ',' + Math.floor(r.z / CELL); (grid.get(k) || grid.set(k, []).get(k)).push(i); });
    v.grid = grid;
    // the paddock: beside the start, on the road side (its -z), 44 x 18 m
    const st = rows[Math.round(T.start / 2) % rows.length], ux = -Math.sin(st.h), uz = Math.cos(st.h);
    v.pad = { x: st.x - ux * (T.hw + 11), z: st.z - uz * (T.hw + 11), h: st.h };
    // the lane from the road to it
    const rx = s.road[0] - s.x, rz = s.road[1] - s.z;
    v.lane = [v.pad.x, v.pad.z, rx * dx + rz * dz, rx * nx + rz * nz];
  }
  V.push(v);
}
export const MOTO_PLOTS = V;
// world (x, z) -> the venue's frame
export const motoLocal = (v, x, z) => { const ax = x - v.x, az = z - v.z; return [ax * v.dx + az * v.dz, ax * v.nx + az * v.nz]; };
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
// is world point (x, z), padded by r, on a venue's ground?
export function onMotoPlot(x, z, r = 0) {
  for (const v of V) {
    if (Math.abs(x - v.x) > v.R || Math.abs(z - v.z) > v.R) continue;
    const [a, b] = motoLocal(v, x, z);
    if (v.kind !== 'enduro') {
      if (Math.abs(a) < v.W / 2 + 8 + r && b > -v.D / 2 - 26 - r && b < v.D / 2 + 8 + r) return true;
      continue;
    }
    // the paddock, the lane in
    const p = v.pad, ca = Math.cos(p.h), sa = Math.sin(p.h), pa = (a - p.x) * ca + (b - p.z) * sa, pb = -(a - p.x) * sa + (b - p.z) * ca;
    if (Math.abs(pa) < 22 + r && Math.abs(pb) < 9 + r) return true;
    if (segDist(a, b, v.lane[0], v.lane[1], v.lane[2], v.lane[3]) < 2.6 + r) return true;
    // the track and its run-off (the skirt, the stakes and tape, the hay bales on the bends)
    const ci = Math.floor(a / CELL), cj = Math.floor(b / CELL), lim = v.hw + 3.6 + r;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const l = v.grid.get((ci + di) + ',' + (cj + dj)); if (!l) continue;
      for (const i of l) {
        const p0 = v.rows[i], p1 = v.rows[(i + 1) % v.rows.length];
        if (segDist(a, b, p0.x, p0.z, p1.x, p1.z) < lim) return true;
      }
    }
  }
  return false;
}

// ---------------------------------------------------------------- the race venues
// The track's rows in the world (the same rows as www/world/moto/<id>.json, a metre apart: [x, z, heading, s]); the
// JSON adds only their heights, so a venue's line and grid are known before it's loaded (the map, the Races app)
export function motoWorldRows(id) {
  const T = MOTO_TRACKS[id], s = MOTO_SITES[id]; if (!T || !s) return null;
  const dx = Math.cos(s.ang), dz = Math.sin(s.ang), nx = -dz, nz = dx, W = (a, b) => [s.x + dx * a + nx * b, s.z + dz * a + nz * b];
  return centreline(T, 1).rows.map(r => {
    const [x, z] = W(r.x, r.z), [ax, az] = W(r.x + Math.cos(r.h), r.z + Math.sin(r.h));
    return [x, z, Math.atan2(az - z, ax - x), r.s];
  });
}
const KIND_LABEL = { enduro: 'ENDURO SCRAMBLE', supercross: 'SUPERCROSS', speedway: 'SPEEDWAY' };
// The racing venue (racing.js prepare() takes it): the line every 2 m from the start line round, the grid behind or on
// it (an enduro's rows of two, a supercross's starting gate, the speedway's four at the tapes), the checkpoints.
// yc(i): the track's height at row i (the site's base height until the venue's loaded)
export function motoVenue(id, yc) {
  const T = MOTO_TRACKS[id], site = MOTO_SITES[id], R = motoWorldRows(id); if (!R) return null;
  const n = R.length, st = Math.round(T.start) % n, N = Math.floor(n / 2), y = yc || (() => site.y0);
  const row = k => (st + 2 * k) % n;
  const line = Array.from({ length: N }, (_, k) => { const r = R[row(k)]; return [r[0], y(row(k)), r[1], T.hw]; });
  // a slot `back` m behind the line, `side` m to the left
  const slot = (back, side) => {
    const j = (N - Math.round(back / 2)) % N, r = R[row(j)], u = [-Math.sin(r[2]), Math.cos(r[2])];
    return [r[0] + u[0] * side, r[1] + u[1] * side, r[2], j];
  };
  const riders = T.riders, grid = [];
  if (T.grid === 'gate') for (let i = 0; i < riders; i++) grid.push(slot(2, (i - (riders - 1) / 2) * 1.15));
  else if (T.grid === 'tapes') for (let i = 0; i < riders; i++) grid.push(slot(1.5, (i - (riders - 1) / 2) * 2.2));
  else for (let i = 0; i < riders; i++) grid.push(slot(4 + Math.floor(i / 2) * 5, (i % 2 ? 1 : -1) * 1.3));
  // (v1.3.5) the jumps: the line point at each one's lip and the speed it's built for (racing.js holds rivals to it)
  const jumps = T.features.filter(f => f.v).map(f => {
    const s = f.s + jumpParts(f).lipT; let i = 0, bd = 1e9;
    for (let k = 0; k < n; k++) { const d = Math.abs(R[k][3] - s); if (d < bd) { bd = d; i = k; } }
    return [Math.floor(((i - st + n) % n) / 2) % N, f.v * 0.99];
  });
  return { id: 'moto-' + id, moto: id, name: T.name, label: KIND_LABEL[T.kind], mxKind: T.kind, kind: 'circuit', type: 'circuit', mx: true,
    laps: T.laps, prize: T.prize, riders, start: 0, roads: [], line, grid, jumps,
    checkpoints: [0.19, 0.38, 0.57, 0.76, 0.9].map(f => Math.floor(N * f)).concat(0) };
}
