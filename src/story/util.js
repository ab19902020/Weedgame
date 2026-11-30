// Small helpers the story code shares (v0.60): snapping a point to a named road, the kerb beside it, routes as
// point lists, and a polyline that can be followed.
import { makeRoute } from '../navigation.js';

const F_DRIVE = 16;
// the nearest point on the named road (any driveable road when no name, or none of that name within reach)
export function snapRoad(net, x, z, name = '', reach = 160) {
  const named = name ? net.nearest(x, z, reach, e => (net.flags[e] & F_DRIVE) && net.roadName(e) === name) : null;
  const n = named || net.nearest(x, z, reach, e => (net.flags[e] & F_DRIVE) && !/motorway|trunk/.test(net.classes[net.cls[e]]));
  if (!n) return { x, z, heading: 0, e: -1, road: name };
  return { x: n.x, z: n.z, heading: Math.atan2(n.dz, n.dx), e: n.e, road: net.roadName(n.e), dx: n.dx, dz: n.dz, width: net.width[n.e] };
}
// beside the kerb on the left of the direction of travel, facing along the road (UK: drive on the left)
export function kerbOf(net, p, heading = p.heading, inset = 1.1) {
  if (p.e < 0) return { x: p.x, z: p.z, heading };
  let dx = p.dx, dz = p.dz; if (Math.cos(Math.atan2(dz, dx) - heading) < 0) { dx = -dx; dz = -dz; }
  const off = Math.max(1, net.width[p.e] / 2 - inset);
  return { x: p.x + dz * off, z: p.z - dx * off, heading: Math.atan2(dz, dx) };
}
// a drive route between two points as [{x, z, d}] (navigation.js), or a straight line when there's none
export function routePoints(net, a, b) {
  const r = makeRoute(net, a, { x: b.x, z: b.z, name: '' }, false);
  return r ? r.pts : [{ x: a.x, z: a.z, d: 0 }, { x: b.x, z: b.z, d: Math.hypot(b.x - a.x, b.z - a.z) }];
}
// a line moved over to the left-hand side of the road (UK: keep left), d metres from the middle
export function keepLeft(pts, d = 1.8) {
  const out = [];
  for (let k = 0; k < pts.length; k++) {
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)];
    let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    out.push({ ...pts[k], x: pts[k].x + dz * d, z: pts[k].z - dx * d });
  }
  return out;
}
export const routeLength = (net, a, b) => { const r = makeRoute(net, a, { x: b.x, z: b.z, name: '' }, false); return r ? r.length : Infinity; };

// a polyline that grows (the trail behind you, a route): points at least `step` apart, with distance along it
export class Path {
  constructor(step = 2.5) { this.step = step; this.x = []; this.z = []; this.s = []; }
  get n() { return this.x.length; }
  get length() { return this.n ? this.s[this.n - 1] : 0; }
  push(x, z, force = false) {
    const n = this.n;
    if (n) { const d = Math.hypot(x - this.x[n - 1], z - this.z[n - 1]); if (d < this.step && !force) return false; this.s.push(this.s[n - 1] + d); }
    else this.s.push(0);
    this.x.push(x); this.z.push(z); return true;
  }
  static from(pts, step = 2.5) { const p = new Path(step); for (const q of pts) p.push(q.x, q.z); const L = pts[pts.length - 1]; if (L) p.push(L.x, L.z, true); return p; }
  // the nearest point index to (x, z), searching from i (back a little, forward up to `ahead` points)
  locate(i, x, z, ahead = 60, back = 6) {
    let best = Math.max(0, Math.min(this.n - 1, i)), bd = Infinity;
    for (let k = Math.max(0, i - back); k < Math.min(this.n, i + ahead); k++) { const d = (this.x[k] - x) ** 2 + (this.z[k] - z) ** 2; if (d < bd) { bd = d; best = k; } }
    return { i: best, d: Math.sqrt(bd) };
  }
  nearestAll(x, z, from = 0) { let best = from, bd = Infinity; for (let k = from; k < this.n; k++) { const d = (this.x[k] - x) ** 2 + (this.z[k] - z) ** 2; if (d < bd) { bd = d; best = k; } } return { i: best, d: Math.sqrt(bd) }; }
  // the index a distance on from index i
  ahead(i, dist) { const want = this.s[i] + dist; let k = i; while (k < this.n - 1 && this.s[k] < want) k++; return k; }
  // turning radius of the stretch from i to dist ahead (from the change of direction along it)
  radius(i, dist) {
    const a = Math.max(0, i), b = this.ahead(a, dist * 0.5), c = this.ahead(b, dist * 0.5);
    if (c - a < 2) return 1e4;
    const h1 = Math.atan2(this.z[b] - this.z[a], this.x[b] - this.x[a]), h2 = Math.atan2(this.z[c] - this.z[b], this.x[c] - this.x[b]);
    const dh = Math.abs(Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1))), L = this.s[c] - this.s[a];
    return dh < 1e-3 ? 1e4 : L / dh;
  }
}
