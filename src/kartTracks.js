// The karting circuits (v0.98): three indoor halls and one outdoor track, each laid out the way the UK's karting
// centres are. Indoors (TeamSport's Leeds, Birmingham and Crawley halls and the like) a 7 m-wide ribbon of polished
// concrete winds back over itself between tyre walls, climbing onto steel decks to cross over its own lower level.
// Outdoors (Buckmore Park, PF International) a 9 m strip of tarmac rolls over the land with kerbs at every apex.
//
// This module is pure data and geometry: a closed centripetal Catmull-Rom spline through each layout's control
// points, sampled every metre (x, z, the deck height y, half-width, heading), and the checks that keep a layout
// drivable: no two parts of the track closer than their widths unless one passes at least 3.2 m over the other,
// ramps no steeper than 1 in 7, and no corner tighter than a kart can take. karting.js builds the halls, decks,
// barriers and races from it. Coordinates are metres in the venue's own frame (+x along the hall, +z across it).
export const DECK_CLEAR = 3.2;      // the least headroom between a deck and the track below it (m)
export const MAX_GRADE = 0.145;     // the steepest ramp (rise over run)
export const MIN_RADIUS = 3.3;      // the tightest corner on the centreline (m): an indoor hairpin

// Layout notes: each point is [x, z, y?, halfWidth?]; y is the deck height above the hall floor (0 on the floor),
// straight-line between points along the track, then eased (a ramp climbs steadily and rounds over at each end). The start line is at
// point `start`, the karts gridded behind it in pairs.
export const KART_TRACKS = {
  // TeamSport Leeds-style: a figure of eight whose two loops are tied together by a flyover, the climb wrapped round
  // the back of the west loop and the drop sweeping into the east loop, with a hairpin in each.
  flyover: {
    name: 'The Flyover', short: 'Flyover', kind: 'indoor', hall: { W: 100, D: 58, H: 10 }, hw: 3.5, laps: 6, start: 2,
    floor: 0x2b2f36, accent: 0x19e3ff, accent2: 0xff2bd6,
    pts: [
      [10, -23], [22, -23], [33, -23], [41, -18], [43, -10], [39, -4], [30, -5], [22, -7], [15, -2], [19, 5], [30, 5],
      [40, 9], [41, 17], [32, 23, 0.8], [18, 23, 2.1], [8, 17, 3.4], [0, 6, 3.7], [-7, -3, 3.7], [-15, -12, 3.5], [-27, -21, 2.0],
      [-39, -20, 0.9], [-44, -10], [-44, 6], [-40, 17], [-31, 21], [-25, 14], [-26, 3], [-19, -5], [-12, 2], [-12, 12],
      [-10, 19.5], [-4, 21], [-0.5, 14], [1, 6], [3, -4], [6, -15],
    ],
    // the hairpin inside the west loop ([-22,4] .. [-20,-6]) and the drop off the bridge into the east loop
  },
  // TeamSport Birmingham-style: a big multi-level hall. Up a long ramp onto a mezzanine that runs the length of the
  // north side, a sweeping turn up there over the lower level, and down a curling ramp to a fast lower section.
  skyline: {
    name: 'Skyline', short: 'Skyline', kind: 'indoor', hall: { W: 112, D: 64, H: 12 }, hw: 3.5, laps: 5, start: 1,
    floor: 0x24262c, accent: 0xffb800, accent2: 0x7cff3a,
    pts: [
      [-30, -26], [0, -26], [30, -26], [46, -22], [49, -13], [42, -8], [24, -10], [12, -13], [0, -9], [-12, -12],
      [-24, -14], [-32, -7], [-25, 1], [-8, 2], [10, 0], [26, 1], [38, 3], [46, 9, 0.8], [48, 18, 2.0], [41, 25, 3.2],
      [28, 26.5, 4.2], [14, 26, 4.2], [4, 18, 4.2], [2, 7, 4.2], [-8, 0, 4.2], [-18, 6, 4.2], [-22, 18, 4.2], [-30, 25.5, 4.0],
      [-42, 25.5, 3.2], [-50, 20, 2.2], [-50, 10, 1.2], [-50, 0, 0.4], [-49, -12], [-44, -23],
    ],
  },
  // TeamSport Crawley-style: a tight, technical hall: hairpins, a chicane, a long sweeper, and one bridge carrying the
  // back section over the start straight.
  warehouse: {
    name: 'The Warehouse', short: 'Warehouse', kind: 'indoor', hall: { W: 80, D: 48, H: 10 }, hw: 3.4, laps: 7, start: 1,
    floor: 0x30302f, accent: 0xff3b2b, accent2: 0xfff14a,
    pts: [
      [-24, -5], [-6, -5], [10, -5], [17, -9], [19, -15], [25, -18.5], [31, -14], [32, -4], [32, 6], [28, 14],
      [18, 17], [8, 14], [0, 17], [-10, 15], [-20, 17], [-27, 16.5], [-33, 11], [-29, 5.5], [-18, 5.5, 0.4], [-6, 6, 1.6],
      [2, 7, 2.9], [8, 1, 4.0], [8, -9, 4.0], [4, -14, 3.2], [-4, -17, 2.0], [-14, -17.5, 0.8], [-24, -17.5], [-31, -14], [-30, -8],
    ],
  },
  // Buckmore Park-style outdoors: about 1.1 km over rolling ground, twelve turns, a hairpin at the far end, esses
  // through the middle and a long run back to the line. The land sets its heights (karting.js drapes it).
  downs: {
    name: 'Downs Park', short: 'Downs', kind: 'outdoor', area: { W: 300, D: 190 }, hw: 4.4, laps: 4, start: 1,
    floor: 0x34373b, accent: 0xe8202a, accent2: 0xffffff,
    pts: [
      [-90, -72], [-30, -76], [30, -78], [80, -74], [118, -56], [126, -26], [104, -8], [70, -14], [44, -30],
      [20, -26], [6, -4], [18, 22], [50, 28], [92, 22], [124, 34], [132, 62], [112, 78], [70, 74], [30, 62],
      [-6, 70], [-40, 78], [-78, 72], [-104, 50], [-96, 22], [-66, 14], [-50, -6], [-74, -22], [-112, -26],
      [-130, -48], [-118, -68],
    ],
  },
};

// ------------------------------------------------------------------ the spline
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
// a point on the centripetal Catmull-Rom segment p1 -> p2 (Barry & Goldman's pyramid), in x and z
function crPoint(p0, p1, p2, p3, u) {
  const d = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), t = lerp(t1, t2, u);
  const L = (a, b, ta, tb) => [((tb - t) * a[0] + (t - ta) * b[0]) / (tb - ta), ((tb - t) * a[1] + (t - ta) * b[1]) / (tb - ta)];
  const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
  const B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
  return L(B1, B2, t1, t2);
}
// the track sampled every `step` metres round the loop: X, Z, Y (deck height), HW, heading H, distance S, and for
// each sample the control point it follows (seg)
export function sampleTrack(T, step = 1) {
  const P = T.pts, n = P.length, at = i => P[((i % n) + n) % n];
  const dense = [];   // [x, z, seg, u]
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const N = Math.max(8, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 4));
    for (let k = 0; k < N; k++) { const q = crPoint(p0, p1, p2, p3, k / N); dense.push([q[0], q[1], i, k / N]); }
  }
  // arc length along the dense polyline, and each control point's distance
  const D = new Float64Array(dense.length + 1);
  for (let k = 1; k <= dense.length; k++) { const a = dense[k - 1], b = dense[k % dense.length]; D[k] = D[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]); }
  const total = D[dense.length], segS = new Float64Array(n + 1);
  for (let k = 0, i = 0; k < dense.length; k++) if (dense[k][3] === 0) segS[dense[k][2]] = D[k];
  segS[n] = total;
  const yOf = i => at(i)[2] || 0, wOf = i => at(i)[3] || T.hw;
  const m = Math.max(16, Math.round(total / step)), ds = total / m;
  const X = new Float32Array(m), Z = new Float32Array(m), Y = new Float32Array(m), HW = new Float32Array(m), H = new Float32Array(m), S = new Float32Array(m), SEG = new Uint16Array(m);
  for (let j = 0, k = 0; j < m; j++) {
    const s = j * ds;
    while (k < dense.length - 1 && D[k + 1] < s) k++;
    const a = dense[k], b = dense[(k + 1) % dense.length], f = (s - D[k]) / Math.max(1e-6, D[k + 1] - D[k]);
    X[j] = lerp(a[0], b[0], f); Z[j] = lerp(a[1], b[1], f); S[j] = s;
    const i = a[2], u = (s - segS[i]) / Math.max(1e-6, segS[i + 1] - segS[i]);
    Y[j] = lerp(yOf(i), yOf(i + 1), Math.max(0, Math.min(1, u))); HW[j] = lerp(wOf(i), wOf(i + 1), smooth(Math.max(0, Math.min(1, u)))); SEG[j] = i;
  }
  // the heights eased: a steady climb up each ramp, rounded over at the top and bottom (two passes of a 12 m average)
  const r = Math.max(1, Math.round(6 / ds));
  for (let pass = 0; pass < 2; pass++) {
    const Y0 = Y.slice();
    for (let j = 0; j < m; j++) { let a = 0; for (let k = -r; k <= r; k++) a += Y0[((j + k) % m + m) % m]; Y[j] = a / (2 * r + 1); }
  }
  for (let j = 0; j < m; j++) if (Y[j] < 0.02) Y[j] = 0;
  for (let j = 0; j < m; j++) { const a = (j - 1 + m) % m, b = (j + 1) % m; H[j] = Math.atan2(Z[b] - Z[a], X[b] - X[a]); }
  // the start line: where the track passes control point `start`
  let start = 0, bd = 1e9; const sp = at(T.start || 0);
  for (let j = 0; j < m; j++) { const d = Math.hypot(X[j] - sp[0], Z[j] - sp[1]); if (d < bd) { bd = d; start = j; } }
  return { n: m, X, Z, Y, HW, H, S, SEG, total, ds, start };
}

// ------------------------------------------------------------------ checks
// radius of the circle through three samples spread `k` either side of j
export function radiusAt(L, j, k = 3) {
  const n = L.n, a = (j - k + n) % n, c = (j + k) % n;
  const ax = L.X[a], az = L.Z[a], bx = L.X[j], bz = L.Z[j], cx = L.X[c], cz = L.Z[c];
  const ab = Math.hypot(bx - ax, bz - az), bc = Math.hypot(cx - bx, cz - bz), ca = Math.hypot(ax - cx, az - cz);
  const area2 = Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax));
  return area2 < 1e-9 ? 1e9 : ab * bc * ca / (2 * area2);
}
// Everything wrong with a layout: parts of the track that touch without a deck's clearance between them, ramps too
// steep, corners too tight, and (indoors) track outside the hall. Returns a list of problems (empty: it's good).
export function checkTrack(T, L = sampleTrack(T, 1)) {
  const out = [], n = L.n, gap = 1.4;   // a tyre wall between neighbouring parts
  for (let j = 0; j < n; j += 2) for (let k = j + 2; k < n; k += 2) {
    const along = Math.min(k - j, n - (k - j)) * L.ds; if (along < 30) continue;
    const d = Math.hypot(L.X[j] - L.X[k], L.Z[j] - L.Z[k]), need = L.HW[j] + L.HW[k] + gap;
    if (d < need && Math.abs(L.Y[j] - L.Y[k]) < DECK_CLEAR) { out.push({ kind: 'overlap', j, k, d: +d.toFixed(1), dy: +(L.Y[j] - L.Y[k]).toFixed(1), at: [+L.X[j].toFixed(0), +L.Z[j].toFixed(0)] }); j += 6; break; }
  }
  for (let j = 0; j < n; j++) {
    const b = (j + 1) % n, g = Math.abs(L.Y[b] - L.Y[j]) / L.ds;
    if (g > MAX_GRADE) { out.push({ kind: 'steep', j, grade: +g.toFixed(3), at: [+L.X[j].toFixed(0), +L.Z[j].toFixed(0)] }); j += 10; }
  }
  for (let j = 0; j < n; j++) { const r = radiusAt(L, j, 3); if (r < MIN_RADIUS) { out.push({ kind: 'tight', j, r: +r.toFixed(1), at: [+L.X[j].toFixed(0), +L.Z[j].toFixed(0)] }); j += 8; } }
  const box = T.hall || T.area;
  if (box) for (let j = 0; j < n; j++) {
    const m = L.HW[j] + (T.hall ? 1.6 : 4);
    if (Math.abs(L.X[j]) > box.W / 2 - m || Math.abs(L.Z[j]) > box.D / 2 - m) { out.push({ kind: 'outside', j, at: [+L.X[j].toFixed(0), +L.Z[j].toFixed(0)] }); j += 10; }
  }
  return out;
}
// the parts of a track that run on a deck (y above the floor): [from, to] sample ranges
export function deckRuns(L, min = 0.05) {
  const runs = []; let s = -1;
  for (let j = 0; j <= L.n; j++) {
    const up = j < L.n && L.Y[j] > min;
    if (up && s < 0) s = j; else if (!up && s >= 0) { runs.push([s, j - 1]); s = -1; }
  }
  // (a run through the start of the loop is one run)
  if (runs.length > 1 && runs[0][0] === 0 && runs.at(-1)[1] === L.n - 1) { const a = runs.shift(); runs[runs.length - 1][1] = a[1] + L.n; }
  return runs;
}
// the grid: two columns of karts behind the line, `count` of them, 3.6 m apart nose to tail. [x, z, heading, sample]
export function gridSlots(L, count = 8) {
  const out = [];
  for (let q = 0; q < count; q++) {
    const back = 6 + Math.floor(q / 2) * 3.6 + (q % 2) * 1.8, j = ((L.start - Math.round(back / L.ds)) % L.n + L.n) % L.n;
    const h = L.H[j], side = (q % 2 ? -1 : 1) * Math.min(1.7, L.HW[j] - 1.3);
    out.push([L.X[j] - Math.sin(h) * side, L.Z[j] + Math.cos(h) * side, h, j]);
  }
  return out;
}
