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

// ---------------------------------------------------------------- the jumps
// (v1.3.5) Built to be flown (mxTricks.js): a take-off face that steepens all the way to its lip (y = h (t/up)^1.7, flat
// at its foot), so a bike leaves at the lip's angle; a landing with a steep front, a rounded knuckle, a straight run down
// at its own angle and an easy transition at its foot. Each jump says the speed it's built for (v, m/s at the lip) and its
// gap (a tabletop's top, a step-up's gap) is sized from that: a bike at that speed with no pop comes down a fifth of the
// way down the landing's straight. Slower, it's short (cased, or on the table); faster or popped, it lands deeper. The
// race's riders hold that speed into it (racing.js), and the HUD shows you the window as you come up to it (mxFx.js).
import { MX_G, MX_TAKEOFF_K, mxAssistVy } from './mxTricks.js';
export const MX_AIR_G = MX_G;
export { MX_TAKEOFF_K };
const JUMPS = new Set(['table', 'double', 'step']);
const FACE_P = 1.7, BACK = 1.15, FRONT = 1.25, LIPTOP = 0.4, LANDTOP = 0.8, AIM = 0.22;
const REAR = 1.0;   // (a landing's first good metre: far enough on that the back wheel's over it too, not the gap)
// a landing ramp h2 high at angle ang: its knuckle (k1), straight (Lm) and transition (k2), and the drop t m into it
function ramp(h2, ang) {
  const m = Math.tan(ang), run = h2 / m, k1 = Math.min(2.4, run * 0.32), k2 = Math.min(3, run * 0.4);
  return { m, k1, k2, Lm: run - (k1 + k2) / 2, len: k1 + run - (k1 + k2) / 2 + k2 };
}
function rampDrop(r, t) {
  const { m, k1, k2, Lm } = r;
  if (t < k1) return m * t * t / (2 * k1);
  if (t < k1 + Lm) return m * (t - k1 / 2);
  const u = Math.min(k2, t - k1 - Lm); return m * (k1 / 2 + Lm + u - u * u / (2 * k2));
}
// how far beyond the lip (m) a bike leaving it at v m/s comes down to height y (above the jump's foot), with `pop` m/s
// more upwards (its centre is behind the lip and below it as the front wheel leaves)
export function flightTo(f, v, y, pop = 0) {
  const tl = Math.tan(f.lip ?? 0.44), vy = MX_TAKEOFF_K * v * tl + pop, y0 = f.h - 0.8 * tl, d = vy * vy + 2 * MX_AIR_G * (y0 - y);
  return d < 0 ? null : -0.8 + v * (vy + Math.sqrt(d)) / MX_AIR_G;
}
// a jump's parts, worked out once from its numbers: the face (up), the gap or top for its speed, the landing ramp (r),
// where its lip is (lipT, into it), where it's meant to be landed (aimT, aimY), the good landing's first metre and its
// last (loT, loY; hiT, hiY: a tabletop's top and a step-up's plateau count; a double's gap and faces don't), its length
const PARTS = new WeakMap();
export function jumpParts(f) {
  let p = PARTS.get(f); if (p) return p;
  const lip = f.lip ?? 0.44, h = f.h, h2 = f.h2 ?? h, up = FACE_P * h / Math.tan(lip);
  p = { lip, h, h2, up, lipT: up, top: 0, gap: 0 };
  const g = { h, lip };
  let rampT = 0;
  if (f.type === 'table') {
    p.r = ramp(h, f.land ?? 0.38);
    const into = p.r.k1 + p.r.Lm * AIM; p.aimY = h - rampDrop(p.r, into);
    p.top = f.top ?? Math.max(4, flightTo(g, f.v, p.aimY) - into);
    p.aimT = up + p.top + into; p.len = up + p.top + p.r.len; rampT = up + p.top;
    p.loT = up + Math.max(2, p.top * 0.45); p.loY = h;
  } else if (f.type === 'double') {
    p.r = ramp(h2, f.land ?? 0.38);
    const into = p.r.k1 + p.r.Lm * AIM, pre = LIPTOP + h / BACK, post = h2 / FRONT + LANDTOP + into; p.aimY = h2 - rampDrop(p.r, into);
    p.gap = f.gap ?? Math.max(2, flightTo(g, f.v, p.aimY) - pre - post);
    p.aimT = up + pre + p.gap + post; p.len = up + pre + p.gap + h2 / FRONT + LANDTOP + p.r.len; rampT = p.len - p.r.len;
    p.loT = up + pre + p.gap + h2 / FRONT + REAR; p.loY = h2;
  } else if (f.type === 'step') {
    p.r = ramp(h2, f.land ?? 0.42); p.top = f.top ?? 7;
    const pre = LIPTOP + h / BACK, post = h2 / FRONT + 2.5; p.aimY = h2;
    p.gap = f.gap ?? Math.max(1.5, flightTo(g, f.v, h2) - pre - post);
    p.aimT = up + pre + p.gap + post; p.len = up + pre + p.gap + h2 / FRONT + p.top + p.r.len; rampT = p.len - p.r.len;
    p.loT = up + pre + p.gap + h2 / FRONT + REAR; p.loY = h2;
  }
  const into = p.r.k1 + p.r.Lm + p.r.k2 * 0.4;
  p.hiT = rampT + into; p.hiY = p.h2 - rampDrop(p.r, into);
  PARTS.set(f, p); return p;
}
// the speeds (m/s at the lip) a jump's landing is made at: slower it's cased, faster it's flown to the flat, with the
// take-off assist's share (mxAssistVy) helping. Worked out once for each share asked: [lo, hi]
const WIN = new WeakMap();
export function jumpWindow(f, share = 0) {
  let c = WIN.get(f); if (!c) WIN.set(f, c = {});
  const key = share.toFixed(2); if (c[key]) return c[key];
  const p = jumpParts(f), tl = Math.tan(p.lip), x0 = p.up - 0.8, y0 = p.h - 0.8 * tl;
  const lands = v => {
    const win = { lo: [p.loT - x0, p.loY - y0], hi: [p.hiT - x0, p.hiY - y0] };
    let vy = mxAssistVy(MX_TAKEOFF_K * v * tl, v, win, share), x = x0, y = y0;
    for (let t = 0; t < 4; t += 0.01) {
      x += v * 0.01; vy -= MX_AIR_G * 0.01; y += vy * 0.01;
      if (t > 0.1 && y <= featureH(f, f.s + x)) return x >= p.loT - 0.3 && x <= p.hiT + 0.3;
    }
    return false;
  };
  let lo = f.v, hi = f.v;
  if (lands(f.v)) { while (lo > f.v * 0.5 && lands(lo - 0.1)) lo -= 0.1; while (hi < f.v * 1.8 && lands(hi + 0.1)) hi += 0.1; }
  return (c[key] = [Math.round(lo * 10) / 10, Math.round(hi * 10) / 10]);
}
const face = (p, t) => p.h * (t / p.up) ** FACE_P;

// a feature's height (m) a distance s into it (all across the track's width)
export function featureH(f, s) {
  const t = s - f.s;
  if (t < 0 || t > f.len) return 0;
  switch (f.type) {
    case 'table': {   // a tabletop: up the face, along the top, down the landing
      const p = jumpParts(f);
      if (t < p.up) return face(p, t);
      if (t < p.up + p.top) return p.h;
      return Math.max(0, p.h - rampDrop(p.r, t - p.up - p.top));
    }
    case 'double': case 'step': {   // a take-off, a gap, a landing (a step-up's higher, with a flat top to land on)
      const p = jumpParts(f); let u = t;
      if (u < p.up) return face(p, u); u -= p.up;
      if (u < LIPTOP) return p.h; u -= LIPTOP;
      const bk = p.h / BACK; if (u < bk) return p.h - BACK * u; u -= bk;
      if (u < p.gap) return 0; u -= p.gap;
      const fr = p.h2 / FRONT; if (u < fr) return FRONT * u; u -= fr;
      const top = f.type === 'step' ? p.top : LANDTOP; if (u < top) return p.h2; u -= top;
      return Math.max(0, p.h2 - rampDrop(p.r, u));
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
      { type: 'rollers', s: 44, len: 20, n: 4, h: 0.45 },
      { type: 'table', s: 68, h: 1.8, lip: 0.44, land: 0.36, v: 16 },
      { type: 'double', s: 106, h: 2.3, h2: 2.8, lip: 0.47, land: 0.37, v: 16.5 },
      { type: 'log', s: 214, len: 0.9, h: 0.38, prop: 'log' },
      { type: 'step', s: 218, h: 1.2, h2: 2.1, lip: 0.47, v: 14, top: 4 },
      { type: 'table', s: 358, h: 1.5, lip: 0.44, land: 0.36, v: 14 },
      { type: 'double', s: 466, h: 2.1, h2: 2.6, lip: 0.47, land: 0.37, v: 15.5 },
      { type: 'log', s: 532, len: 0.9, h: 0.38, prop: 'log' },
      { type: 'rollers', s: 540, len: 25, n: 5, h: 0.55 },
      { type: 'table', s: 610, h: 1.7, lip: 0.44, land: 0.36, v: 15.5 },
      { type: 'whoops', s: 648, len: 23, n: 7, h: 0.45 },
      { type: 'mound', s: 751, len: 13, h: 0.9 },
      { type: 'double', s: 842, h: 2.3, h2: 2.8, lip: 0.47, land: 0.37, v: 16 },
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
      { type: 'table', s: 20, h: 1.6, lip: 0.44, land: 0.36, v: 14 },               // off the gate: a tabletop
      { type: 'double', s: 56, h: 2.2, h2: 2.7, lip: 0.47, land: 0.37, v: 14 },
      // (the triple first on the back straight, with the run out of the bend to come up to its speed; the whoops after it)
      { type: 'double', s: 158, h: 2.7, h2: 3.2, lip: 0.49, land: 0.37, v: 16 },     // the triple
      { type: 'whoops', s: 204, len: 17, n: 5, h: 0.5 },
      // (a run out of the hairpin before the double: a slow rider gets up to its speed)
      { type: 'double', s: 275, h: 2.2, h2: 2.7, lip: 0.47, land: 0.37, v: 14.5 },
      { type: 'step', s: 312, h: 1.4, h2: 2.5, lip: 0.47, v: 14.5, top: 4 },
      { type: 'table', s: 386, h: 1.7, lip: 0.44, land: 0.36, v: 14.5 },
      { type: 'double', s: 424, h: 2.2, h2: 2.7, lip: 0.47, land: 0.37, v: 15 },
      { type: 'table', s: 498, h: 1.8, lip: 0.44, land: 0.36, v: 15.5 },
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

// (a jump's length from its parts)
for (const T of Object.values(MOTO_TRACKS)) for (const f of T.features) if (JUMPS.has(f.type)) f.len = Math.ceil(jumpParts(f).len * 10) / 10;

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
