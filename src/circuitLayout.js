// (v1.7.16) The circuit's line: a Silverstone-style Grand Prix track (the owner's maps of it: Abbey, Farm, Village, The
// Loop, Aintree, the Wellington Straight, Brooklands, Luffield, Woodcote, the National Pit Straight, Copse, Maggotts,
// Becketts, Chapel, the Hangar Straight, Stowe, Vale, Club and the Hamilton Straight to the line), drawn as a turtle
// would: straights and arcs, each corner its radius and its turn (degrees, + right: the lap runs clockwise), at the
// real circuit's scale near enough (5.9 km), then shrunk to SCALE. The last straight closes the lap: the two longest
// straights are stretched (by least squares, the smallest change) so the line comes back to the start.
export const SCALE = 0.62;
// [kind, length or radius (m), turn (deg), name]
export const SEGMENTS = [
  ['S', 300, 0, 'Hamilton Straight'],
  ['A', 150, 70, 'Abbey'],
  ['S', 100, 0],
  ['A', 250, -20, 'Farm Curve'],
  ['S', 120, 0],
  ['A', 40, 90, 'Village'],
  ['S', 60, 0],
  ['A', 22, -160, 'The Loop'],
  ['S', 50, 0],
  ['A', 90, -50, 'Aintree'],
  ['S', 650, 0, 'Wellington Straight'],
  ['A', 45, -80, 'Brooklands'],
  ['S', 40, 0],
  ['A', 60, 200, 'Luffield'],
  ['S', 80, 0],
  ['A', 200, 35, 'Woodcote'],
  ['S', 500, 0, 'National Pit Straight'],
  ['A', 130, 95, 'Copse'],
  ['S', 260, 0],
  ['A', 200, -25, 'Maggotts'],
  ['A', 80, 75, 'Becketts'],
  ['A', 70, -60, 'Becketts'],
  ['A', 85, 65, 'Becketts'],
  ['A', 200, -15, 'Chapel'],
  ['S', 900, 0, 'Hangar Straight'],
  ['A', 120, 100, 'Stowe'],
  ['S', 150, 0],
  ['A', 50, -50, 'Vale'],
  ['A', 60, 90, 'Club'],
  ['S', 150, 0, 'Hamilton Straight'],
];
const STRETCH = ['Wellington Straight', 'Hangar Straight', 'National Pit Straight'];

// the turtle: from (0, 0) heading 0 (x east, z south; heading measured clockwise from north, as a compass), every
// `step` metres; returns { pts: [[x, z]], names: [[from index, name]], len }
export function trace(segs, step = 4, scale = SCALE) {
  const pts = [[0, 0]], names = [];
  let x = 0, z = 0, h = -Math.PI / 2;   // (heading west first: the Hamilton Straight runs west to Abbey)
  for (const [k, a, turn, name] of segs) {
    if (name) names.push([pts.length - 1, name]);
    if (k === 'S') {
      const L = a * scale, n = Math.max(1, Math.round(L / step));
      for (let i = 1; i <= n; i++) pts.push([x + Math.sin(h) * L * i / n, z - Math.cos(h) * L * i / n]);
      x += Math.sin(h) * L; z -= Math.cos(h) * L;
    } else {
      const R = a * scale, t = turn * Math.PI / 180, L = Math.abs(t) * R, n = Math.max(2, Math.round(L / step));
      for (let i = 1; i <= n; i++) {
        const hh = h + t * i / n, h0 = h, s = Math.sign(t);
        // the centre of the arc: R to the right of the way (turning right) or left
        const cx = x + Math.cos(h0) * R * s, cz = z + Math.sin(h0) * R * s;
        pts.push([cx - Math.cos(hh) * R * s, cz - Math.sin(hh) * R * s]);
      }
      const hh = h + t, s = Math.sign(t), cx = x + Math.cos(h) * R * s, cz = z + Math.sin(h) * R * s;
      x = cx - Math.cos(hh) * R * s; z = cz - Math.sin(hh) * R * s; h = hh;
    }
  }
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return { pts, names, len, end: [x, z], heading: h };
}

// the straights stretched so the lap closes (and the heading's left as it is: the turns add up to a full circle)
export function closed(scale = SCALE) {
  const segs = SEGMENTS.map(s => s.slice());
  const idx = STRETCH.map(n => segs.findIndex(s => s[3] === n));
  for (let it = 0; it < 6; it++) {
    const { end } = trace(segs, 4, scale);
    // each straight's direction (unit, scaled): its contribution to the end per metre of the source's length
    const J = idx.map(i => { const a = trace(segs.slice(0, i), 4, scale).heading; return [Math.sin(a) * scale, -Math.cos(a) * scale]; });
    // least squares, smallest change: d = J^T (J J^T)^-1 (-end)
    const A = [[0, 0], [0, 0]]; for (const [jx, jz] of J) { A[0][0] += jx * jx; A[0][1] += jx * jz; A[1][0] += jz * jx; A[1][1] += jz * jz; }
    const det = A[0][0] * A[1][1] - A[0][1] * A[1][0]; if (Math.abs(det) < 1e-9) break;
    const bx = -end[0], bz = -end[1], ux = (A[1][1] * bx - A[0][1] * bz) / det, uz = (-A[1][0] * bx + A[0][0] * bz) / det;
    idx.forEach((i, k) => { segs[i][1] += J[k][0] * ux + J[k][1] * uz; });
  }
  const T = trace(segs, 4, scale);
  T.pts.pop();   // (the last point is the first again)
  return { ...T, segs };
}
