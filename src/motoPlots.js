// (v1.3.1) The motorbike venues' ground (motoTracks.js, motoSites.js): nothing is planted, fenced or built there, and
// no grass grows through the dirt. The supercross and the speedway take their whole arena (and the stand, vans and
// floodlights round it); the woodland scramble only its track and run-off through the trees, its paddock by the start
// and the lane in to it from the road, so the wood stands right up to the tape.
import { MOTO_TRACKS, centreline } from './motoTracks.js';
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
