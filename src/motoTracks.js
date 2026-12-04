// (v1.3.1) The three motorbike venues: each one's track laid out in its own frame (metres; x along the venue, z
// across it, -z towards the road it's reached from), and what's built on it. No three.js: tools/racing/
// build_moto_tracks.mjs samples these over the real ground (www/world/moto/<id>.json) and Blender builds the venue from
// that (tools/racing/moto_blender.py -> www/props/moto/<id>.glb); the tile worker keeps trees and fences off the track
// (onMotoPlot); motocross.js rides on the same rows.
//
//  - Hollow Wood Scramble: a woodland enduro loop through the trees east of Wokingham, the ground rising and falling
//    with the wood's own, with tabletops, a double, a step-up, a log crossing, whoops and berms in the corners.
//  - Winnersh Supercross: a stadium-style track packed into a field: four lanes joined by banked hairpins, a triple,
//    a rhythm section, a whoops lane and a step-up, tuff blocks between the lanes, a grandstand and floodlights.
//  - Smallmead Speedway: an oval of shale in south Reading (the Racers rode at Smallmead), four riders, four laps
//    anticlockwise, a white board fence and an air fence round the bends, the start tapes on the home straight.

// a feature's height (m) a distance s into it (all across the track's width)
export function featureH(f, s) {
  const t = s - f.s;
  if (t < 0 || t > f.len) return 0;
  switch (f.type) {
    case 'table': {   // a tabletop: up a steep face, along the top, down a long landing
      const { up, top, h } = f, down = f.len - up - top;
      if (t < up) return h * smooth(t / up, 0.65);
      if (t < up + top) return h;
      return h * (1 - smooth((t - up - top) / down, 0.45));
    }
    case 'double': {  // a take-off, a gap, a landing: up, a short back face, the gap, the landing's front face and its ramp down
      const { up, h, gap, h2 = h } = f, back = 1.6, front = 1.4, down = f.len - up - back - gap - front;
      if (t < up) return h * smooth(t / up, 0.65);
      if (t < up + back) return h * (1 - (t - up) / back);
      if (t < up + back + gap) return 0;
      const t2 = t - up - back - gap;
      if (t2 < front) return h2 * t2 / front;
      return h2 * (1 - smooth((t2 - front) / down, 0.45));
    }
    case 'step': {    // a step-up: a take-off, onto a higher plateau, down its back
      const { up, h, gap, h2, top } = f, down = f.len - up - 1.2 - gap - 1.6 - top;
      if (t < up) return h * smooth(t / up, 0.65);
      if (t < up + 1.2) return h * (1 - (t - up) / 1.2);
      if (t < up + 1.2 + gap) return 0;
      const t2 = t - up - 1.2 - gap;
      if (t2 < 1.6) return h2 * t2 / 1.6;
      if (t2 < 1.6 + top) return h2;
      return h2 * (1 - smooth((t2 - 1.6 - top) / down, 0.5));
    }
    case 'whoops': case 'rollers': {   // a run of bumps: sharp whoops, broad rollers
      const n = f.n, p = f.len / n, u = (t % p) / p;
      const b = f.type === 'whoops' ? Math.pow(Math.sin(Math.PI * u), 1.6) : 0.5 - 0.5 * Math.cos(2 * Math.PI * u);
      return f.h * b;
    }
    case 'log': { const u = t / f.len; return f.h * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)); }   // a log's round top
    case 'mound': return f.h * (0.5 - 0.5 * Math.cos(2 * Math.PI * t / f.len));
    default: return 0;
  }
}
// eases: k < 0.5 eases in hard (a kicky take-off face)
function smooth(u, k) { u = Math.max(0, Math.min(1, u)); const e = u * u * (3 - 2 * u); return e * (1 - k) + Math.sin(u * Math.PI / 2) * k; }

// the stadium shape (a speedway oval): straights of length L, bends of radius R, anticlockwise (left-handers) from the
// start: the home straight along -z (the road side) heading -x, the infield on the riders' left
function oval(L, R, step = 2) {
  const pts = [];
  const n1 = Math.round(L / step), n2 = Math.round(Math.PI * R / step);
  for (let i = 0; i < n1; i++) pts.push([L / 2 - i * L / n1, -R]);                                    // home straight, -x
  for (let i = 0; i < n2; i++) { const a = -Math.PI / 2 - i * Math.PI / n2; pts.push([-L / 2 + R * Math.cos(a), R * Math.sin(a)]); }  // bends 1-2
  for (let i = 0; i < n1; i++) pts.push([-L / 2 + i * L / n1, R]);                                    // back straight, +x
  for (let i = 0; i < n2; i++) { const a = Math.PI / 2 - i * Math.PI / n2; pts.push([L / 2 + R * Math.cos(a), R * Math.sin(a)]); }   // bends 3-4
  return pts;
}

export const MOTO_TRACKS = {
  hollowwood: {
    id: 'hollowwood', name: 'Hollow Wood Scramble', short: 'Hollow Wood', kind: 'enduro', surface: 'loam',
    hw: 2.9, laps: 3, riders: 6, prize: 1500, area: { W: 240, D: 190 },
    // through the trees, clockwise: out along the road side, a loop of the eastern wood, back through the middle,
    // the northern ridge, down the west side
    pts: [[-62, -72], [-20, -74], [30, -73], [72, -64], [96, -40], [86, -16], [56, -20], [28, -36], [4, -22], [6, 8], [30, 22],
      [62, 14], [94, 26], [100, 56], [78, 78], [42, 80], [18, 62], [-8, 48], [-30, 70], [-62, 80], [-96, 66], [-100, 36],
      [-76, 22], [-44, 30], [-24, 8], [-40, -14], [-74, -22], [-100, -40], [-96, -66]],
    // (all on the straights: a jump in a bend throws you off the side; the start straight's first 40 m kept for the grid)
    start: 34, grid: 'rows',
    features: [
      { type: 'rollers', s: 46, len: 22, n: 4, h: 0.45 },
      { type: 'table', s: 74, len: 24, up: 6, top: 7, h: 1.5 },
      { type: 'double', s: 104, len: 26, up: 6, h: 1.6, gap: 6 },
      { type: 'whoops', s: 133, len: 24, n: 8, h: 0.4 },
      { type: 'log', s: 214, len: 0.9, h: 0.38, prop: 'log' },
      { type: 'step', s: 224, len: 25, up: 5, h: 1.2, gap: 4, h2: 1.9, top: 5 },
      { type: 'table', s: 362, len: 24, up: 6, top: 6, h: 1.7 },
      { type: 'double', s: 487, len: 26, up: 6, h: 1.8, gap: 7 },
      { type: 'log', s: 532, len: 0.9, h: 0.38, prop: 'log' },
      { type: 'rollers', s: 540, len: 25, n: 5, h: 0.55 },
      { type: 'table', s: 613, len: 22, up: 5, top: 6, h: 1.4 },
      { type: 'whoops', s: 646, len: 25, n: 8, h: 0.45 },
      { type: 'mound', s: 751, len: 13, h: 0.9 },
      { type: 'double', s: 844, len: 26, up: 6, h: 1.7, gap: 6 },
    ],
    berm: 0.9,
  },
  winnersh: {
    id: 'winnersh', name: 'Winnersh Supercross', short: 'Winnersh SX', kind: 'supercross', surface: 'clay',
    hw: 3.4, laps: 4, riders: 6, prize: 1800, area: { W: 150, D: 104 },
    // the start straight along the grandstand (south), then the lanes up the field, back down the west side
    pts: [[-48, -40], [0, -40], [44, -40], [58, -34], [62, -24], [56, -16], [40, -14], [0, -14], [-38, -14], [-50, -8], [-52, 2],
      [-46, 9], [-34, 11], [0, 11], [36, 11], [48, 16], [50, 26], [44, 34], [30, 36], [0, 36], [-46, 36], [-62, 30], [-68, 18],
      [-68, -4], [-68, -24], [-64, -36]],
    // (all on the lanes, none in the hairpins; the six go off the gate side by side)
    start: 9, grid: 'gate',
    features: [
      { type: 'table', s: 28, len: 18, up: 5, top: 5, h: 1.3 },
      { type: 'double', s: 60, len: 26, up: 5, h: 1.5, gap: 6, h2: 1.6 },
      { type: 'whoops', s: 140, len: 40, n: 12, h: 0.55 },
      { type: 'rollers', s: 185, len: 30, n: 5, h: 0.75 },
      { type: 'double', s: 268, len: 34, up: 6, h: 2.0, gap: 11, h2: 2.0 },   // (the triple: all three in one)
      { type: 'step', s: 309, len: 28, up: 5, h: 1.3, gap: 3.5, h2: 2.1, top: 5 },
      { type: 'rollers', s: 385, len: 24, n: 4, h: 0.7 },
      { type: 'table', s: 418, len: 20, up: 5, top: 6, h: 1.2 },
      { type: 'double', s: 444, len: 23, up: 5, h: 1.5, gap: 5 },
      { type: 'table', s: 508, len: 22, up: 5, top: 7, h: 1.4 },
    ],
    berm: 1.25,
  },
  smallmead: {
    id: 'smallmead', name: 'Smallmead Speedway', short: 'Smallmead', kind: 'speedway', surface: 'shale',
    hw: 5.5, laps: 4, riders: 4, prize: 1200, area: { W: 150, D: 95 },
    pts: oval(64, 26), dense: true,
    start: 22, grid: 'tapes',
    features: [],
    bank: 0.045,   // the bends' gentle banking (rise per metre across)
  },
};

// ---------------------------------------------------------------- the centreline
// Catmull-Rom through the control points (closed), resampled every `step` m: [{x, z, h (heading), s}], length
export function centreline(T, step = 1) {
  const P = T.pts, n = P.length, raw = [];
  if (T.dense) for (const p of P) raw.push(p);
  else for (let j = 0; j < n; j++) {
    const a = P[(j - 1 + n) % n], b = P[j], c = P[(j + 1) % n], d = P[(j + 2) % n];
    for (let i = 0; i < 24; i++) {
      const t = i / 24, u = t * t, w = u * t;
      raw.push([0, 1].map(k => 0.5 * (2 * b[k] + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * w)));
    }
  }
  const cum = [0];
  for (let i = 0; i < raw.length; i++) { const a = raw[i], b = raw[(i + 1) % raw.length]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = cum[raw.length], N = Math.round(L / step), out = [];
  let k = 0;
  for (let i = 0; i < N; i++) {
    const s = i * L / N;
    while (cum[k + 1] < s) k++;
    const a = raw[k], b = raw[(k + 1) % raw.length], f = (s - cum[k]) / (cum[k + 1] - cum[k] || 1);
    out.push({ x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, s });
  }
  for (let i = 0; i < N; i++) { const a = out[(i - 1 + N) % N], b = out[(i + 1) % N]; out[i].h = Math.atan2(b.z - a.z, b.x - a.x); }
  return { rows: out, L };
}
// how hard the track turns at row i (rad/m, + to the right: the heading's atan2(z, x) grows turning right), from the headings 5 m either side
export function curvature(rows, i, span = 5) {
  const n = rows.length, a = rows[(i - span + n) % n].h, b = rows[(i + span) % n].h;
  return Math.atan2(Math.sin(b - a), Math.cos(b - a)) / (2 * span);
}
// the sum of the features' heights at s
export function featuresAt(T, s) { let y = 0; for (const f of T.features) y += featureH(f, s); return y; }
// the offsets across the track the surface is sampled at (m from the centreline, + to the right of the direction of travel: (-sin h, cos h)):
// the track, and a skirt each side that runs down to the ground
export function offsets(T) {
  const hw = T.hw, k = [-1, -0.82, -0.62, -0.4, -0.2, 0, 0.2, 0.4, 0.62, 0.82, 1].map(u => u * hw);
  return [-hw - 1.8, -hw - 0.7, ...k, hw + 0.7, hw + 1.8];
}
