// (v1.3.5) Motocross in the air: the pop off a lip, the scrub, the bike's pitch and whip under the rider, tricks,
// flips, and how a landing is judged. No three.js, no DOM: mxMotion.js calls these on the bike's state (v._mx) each
// frame; mxFx.js shows, sounds and rumbles what they return. Angles in radians (pitch + nose up), metres, seconds.
//
// The controls (a pad; the keyboard has the same): R2 throttle, L2 brake, the left stick steers and leans the rider.
//  - On a jump's face: pull the stick back to load the suspension and let it go (or push it forward) as the bike
//    leaves the lip, and it pops higher. Leant forward and steering on the lip, it scrubs: low and fast.
//  - In the air the stick pitches the bike (back, nose up; forward, nose down), the throttle lifts the nose (the rear
//    wheel spinning up) and the brake drops it. Held sideways, the bike whips. Square, Circle, Cross, R1 and L1 are
//    tricks, held as long as the button: a superman, a heel clicker, a can-can, a nac-nac and a no-hander. Pulled all
//    the way round on a big jump: a backflip (or a front flip).
//  - Land with the bike parallel to the ground (the rear wheel a touch first), the whip and every trick brought back
//    in: a perfect landing keeps all the speed and pushes on with more. Badly, it wobbles and loses it, or you're off.
//    Short, on the face of the landing, it's cased: a jolt that costs most of the speed.
//  - Each of a venue's jumps is built for a speed (motoTracks.js; the HUD's meter shows it coming up). With the assists
//    on (Easy handling) the take-off is nudged towards the landing when you're a little slow or fast; on Realistic the
//    lip throws you as it will.

export const MX_G = 9.81 * 0.9;          // gravity in the air: a touch floaty, the hang time a motocross game has
export const MX_VY_MAX = 13;             // the most a lip can throw the bike upwards (m/s)
export const JUMP_ASSIST = 0.85;         // (the take-off assist's share with the assists on: Easy handling, and every rival)
export const MX_TAKEOFF_K = 0.92;        // (off a venue's jump: the share of v·tan(lip) it's thrown up at, the wheels' average)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2;
export const wrapPi = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

// the tricks: the button that holds each, its name, the points for pulling it and for each second held fully out,
// how long it takes to throw out and to pull back in, and which part of the rider it uses (legs, hands or both)
export const TRICKS = {
  superman: { key: 'SQ', name: 'Superman', base: 300, rate: 420, in: 0.3, out: 0.32, uses: 'legs' },
  heel: { key: 'O', name: 'Heel Clicker', base: 250, rate: 360, in: 0.26, out: 0.26, uses: 'legs' },
  cancan: { key: 'X', name: 'Can-Can', base: 220, rate: 320, in: 0.24, out: 0.24, uses: 'legs' },
  nacnac: { key: 'R1', name: 'Nac-Nac', base: 240, rate: 340, in: 0.26, out: 0.28, uses: 'legs' },
  nohander: { key: 'L1', name: 'No-Hander', base: 320, rate: 450, in: 0.22, out: 0.24, uses: 'hands' },
};
export const TRICK_LIST = Object.keys(TRICKS);
export const TRICK_BIT = Object.fromEntries(TRICK_LIST.map((k, i) => [k, 1 << i]));

// the landing judged: how far the bike's pitch may be from the ground's (nose high is forgiven a little more than
// nose low: the rear wheel first is how it's done), how hard it may come down on its springs (the speed into the
// ground), and how far it may still be whipped
export const LAND = {
  perfect: { pitch: 0.15, vn: 7.6, whip: 0.2 },
  good: { pitch: 0.31, vn: 9.8, whip: 0.36 },
  sketchy: { pitch: 0.62, vn: 12.8, whip: 0.78 },
  ideal: 0.05,              // (a touch nose up: the rear wheel down first)
  bias: 0.24,               // (where the assist brings it: nose high enough to be safe, not square enough to be perfect)
  noseHigh: 1.25,           // (nose high: this much more allowed)
};

// a fresh air state on the bike's own (v._mx)
function airReset(m) {
  m.pw = 0; m.rot = 0; m.airT = 0; m.whip = 0; m.whipMax = 0; m.yaw = 0; m.tr = {}; m.done = []; m.trickPts = 0; m.hi = 0; m.y0 = 0;
  m.pop = 0; m.scrub = false; m.hint = 0;
}

// every frame on the ground (the dirt bike): the suspension loaded by pulling back, for the pop off the next lip
export function mxGround(m, inp, dt) {
  const lean = inp?.lean || 0;
  m.relT = (m.relT ?? 9) + dt;
  if (lean < -0.45) { m.load = Math.min(1, (m.load || 0) + dt / 0.3); m.held = true; }
  else {
    if (m.held && lean > -0.25) { m.relLoad = m.load || 0; m.relT = 0; m.held = false; }
    if (!m.held) m.load = Math.max(0, (m.load || 0) - dt * 2.2);
  }
  m.whip = (m.whip || 0) * Math.exp(-dt * 10); m.yaw = (m.yaw || 0) * Math.exp(-dt * 10);
}

// the take-off assist: the vertical speed a bike leaves a jump with, nudged into the window that comes down on the
// jump's landing. win: { lo, hi } each [d, dy], the distance ahead (m) and the height (m, from the bike's) of the
// landing's first good metre (its knuckle) and its last (the foot of its ramp); share 0..1 of the way there (vy already
// in the window, or no jump: as it is). A pop or a little too much speed still carries it deeper down the ramp; casing
// it or flying the lot, the assist saves some of it (all of it, a rival's)
export function mxAssistVy(vy, vx, win, share) {
  if (!win || !(share > 0) || vx < 3) return vy;
  const need = ([d, dy]) => { const t = Math.max(0.2, d / vx); return (dy + MX_G * t * t / 2) / t; };
  const lo = need(win.lo) + 0.2, hi = need(win.hi) - 0.3;
  if (hi <= lo) return vy + share * ((lo + hi) / 2 - vy);
  return vy < lo ? vy + share * (lo - vy) : vy > hi ? vy + share * (hi - vy) : vy;
}

// the moment it leaves the ground: how hard it's thrown up (vy, m/s, from the face it rode up), and what the rider did
// on the lip (win: the jump's landing, for the assist: mxAssistVy). Returns the vertical speed it flies with and what to
// show ({ pop: 0..1, scrub, assist: m/s the assist gave or took })
export function mxTakeoff(m, vy, sp, pitch, inp, win) {
  airReset(m);
  const lean = inp?.lean || 0, steer = inp?.steer || 0;
  let q = 0;
  if (vy > 1.8) {
    // the pop: the load let go just before the lip (best 0-0.1 s before, nothing after 0.35 s), or a little of it if
    // still held down on the springs as it leaves
    if (m.relT < 0.35 && m.relLoad > 0.15) q = m.relLoad * clamp(1 - Math.max(0, m.relT - 0.1) / 0.25, 0, 1);
    else if (m.held) q = (m.load || 0) * 0.3;
  }
  let scrub = false;
  // (v1.4.8: the rider's weight thrown sideways at the lip scrubs it as well as the bars: the right stick up and over)
  const side = Math.abs(inp?.body || 0) > Math.abs(steer) ? inp.body : steer;
  if (vy > 2.2 && q < 0.2 && lean > 0.4 && Math.abs(side) > 0.3) { scrub = true; vy *= 0.62; m.whip = Math.sign(side) * 0.55; }
  if (q > 0) vy = vy * (1 + 0.1 * q) + 0.6 * q;
  // (the assist: the rider's own judgement of the lip, as much as the assists are on; a pop's height mostly kept)
  const v0 = vy, share = clamp(inp?.jump ?? inp?.assist ?? 0.7, 0, 1) * JUMP_ASSIST;
  vy = mxAssistVy(vy, sp, win, share);
  m.load = 0; m.relLoad = 0; m.relT = 9; m.held = false;
  m.pitch = pitch; m.vy0 = vy; m.pop = q; m.scrub = scrub; m.thrF = inp?.throttle || 0; m.spin = 1;
  // (off the throttle on the face, the front drops: a nose-heavy bike)
  m.pw = (inp?.throttle || 0) < 0.25 ? -0.35 : 0;
  return { vy: Math.min(MX_VY_MAX + 1.5, vy), pop: q, scrub, assist: vy - v0 };
}

// every frame in the air. inp: { lean -1 (back) .. 1 (forward), steer, throttle, brake, tricks (bits), assist 0..1 }.
// aim: the pitch the bike should land at (the ground's where it will come down, from mxPredict), toLand: the seconds
// until it does (Infinity if it can't tell)
export function mxAir(m, inp, dt, aim, toLand) {
  const lean = clamp(inp?.lean || 0, -1, 1), steer = clamp(inp?.steer || 0, -1, 1), thr = inp?.throttle || 0, brk = inp?.brake || 0;
  m.airT = (m.airT || 0) + dt;
  // the pitch: the stick sets the rate the rider wants it turning at (harder over, faster, for the flips). The rear
  // wheel: blip the throttle and it spins up and lifts the nose, dab the brake and it stops and drops it. What counts
  // is the change: a throttle held pinned through the air doesn't loop it, and a wheel already stopped drops nothing
  // (v1.4.0: a full stick turns it at 7.5 rad/s, a flip in about a second: at 5.2 a venue jump's 1.3 s of air never
  // got it all the way round. A touch of stick still pitches it gently: the cube keeps the fast end for the flips)
  const want = -lean * (2.3 + 5.2 * Math.abs(lean) ** 3);
  const blip = thr - (m.thrF ?? thr); m.thrF = (m.thrF ?? thr) + blip * Math.min(1, dt * 2.5);
  const spin = m.spin ?? 1; m.spin = clamp(spin - brk * dt * 2.5 + thr * dt * 0.8, 0, 1);
  let acc = 6 * (want - m.pw) * (Math.abs(lean) > 0.12 ? 1 : 0.35) + Math.max(0, blip) * 5 - (spin > 0 ? brk * 2.6 : 0);
  // the assist (with the stick let go): the rider brings the bike round to land with the ground, a little nose high
  // (bias: safe, a good landing; a perfect one is yours to line up. The rivals' riders aim truer, by their skill)
  const as = clamp(inp?.assist ?? 0.7, 0, 1); m.as = as;
  // (v1.4.0) a flip: past half way round (and the stick let go, or the ground coming), the rider finishes it, round to
  // the landing's pitch at the moment it touches (the nearest whole turn on, the way it's going), at the rate that gets
  // there in the time left: let go of the stick on the far side of a backflip and it comes round to land
  const turned = Math.abs(m.rot || 0), flipping = as > 0 && turned > Math.PI * 0.6 && Number.isFinite(aim) && Number.isFinite(toLand);
  if (flipping && (Math.abs(lean) < 0.2 || toLand < 0.4)) {
    // (aimed square at the landing, not nose high: coming out of a flip the rider is still turning, the bias' safety margin
    // is the turn itself)
    const dir = Math.sign(m.rot), aimP = clamp(aim, -0.8, 0.12) + LAND.ideal, d = (m.pitch - aimP) * dir;
    const tgt = aimP + dir * TAU * Math.max(1, Math.round(d / TAU)), need = clamp((tgt - m.pitch) / Math.max(0.06, toLand), -8, 8);
    acc += clamp(as / 0.75, 0, 1) * 26 * (need - m.pw);
  } else if (Math.abs(lean) < 0.2 && as > 0 && Number.isFinite(aim)) {
    // (never nose up to meet the face of a jump it's going to case: level, and take the knock)
    const e = wrapPi(clamp(aim, -0.8, 0.12) + LAND.ideal + (inp?.bias ?? LAND.bias) - m.pitch), urgency = Number.isFinite(toLand) ? clamp(1.8 - toLand, 0.8, 1.6) : 0.8;
    acc += as * (e * 10 * urgency - m.pw * 2.8);
  }
  m.pw = clamp(m.pw + acc * dt, -8, 8);
  m.pitch += m.pw * dt; m.rot = (m.rot || 0) + m.pw * dt;
  // the whip: the bike laid over sideways under him, its front swung out
  // (the assist: held on into the landing, the whip is brought back straight over its last moments, by about the time
  // it touches; Realistic leaves that to you, and a whip still out lands sideways)
  // (v1.4.8: thrown with the rider's weight, the right stick sideways, or the bars)
  let wt = m.airT > 0.12 ? clamp(steer + clamp(inp?.body || 0, -1, 1), -1, 1) * 1.05 : m.whip;
  if (as > 0 && Number.isFinite(toLand) && toLand < 0.42) wt *= 1 - clamp(as / 0.75, 0, 1) * clamp((0.42 - toLand) / 0.2, 0, 1);
  m.whip += (wt - m.whip) * Math.min(1, dt * (Math.abs(wt) > Math.abs(m.whip) ? 4.5 : 6));
  m.yaw = m.whip * 0.45;
  m.whipMax = Math.max(m.whipMax || 0, Math.abs(m.whip));
  // the tricks: thrown out while the button's held (not in the last moment before it lands), pulled back in after
  const bits = inp?.tricks | 0, late = Number.isFinite(toLand) && toLand < 0.3;
  for (const k of TRICK_LIST) {
    const T = TRICKS[k], s = m.tr[k], held = !!(bits & TRICK_BIT[k]);
    if (held && !s && !late && m.airT > 0.1) {
      // (one legs trick at a time: a new one takes over from the one already out)
      if (T.uses === 'legs') for (const o of TRICK_LIST) if (o !== k && TRICKS[o].uses === 'legs' && m.tr[o]) m.tr[o].on = false;
      m.tr[k] = { p: 0, on: true, full: 0, t: 0 };
    } else if (s) {
      // (v1.4.0: with the assists on the rider pulls it in by himself in time for the ground)
      const auto = as > 0 && Number.isFinite(toLand) && toLand < T.out + 0.1;
      s.on = s.on && held && !auto; s.t += dt;
      s.p = clamp(s.p + (s.on ? dt / T.in : -dt / T.out), 0, 1);
      if (s.p > 0.95) s.full += dt;
      if (!s.on && s.p <= 0) { if (s.p <= 0 && s.full > 0.05) { m.done.push(k); m.trickPts += T.base + T.rate * s.full; } delete m.tr[k]; }
    }
  }
  return m;
}

// where the bike will come down: steps the flight on until it meets the ground. probe(x, z) is the ground's height
// (null off the edge of what's known). Returns { t, x, z, slope } (slope: the ground's pitch along the heading there)
export function mxPredict(x, y, z, vx, vy, vz, probe, hd, step = 0.05, tMax = 3.2) {
  let t = 0, px = x, py = y, pz = z;
  for (let k = 0; t < tMax; k++) {
    t += step; const nx = x + vx * t, nz = z + vz * t, ny = y + vy * t - MX_G * t * t / 2;
    const g = probe(nx, nz);
    if (g != null && ny <= g) {
      // (back to where it crossed, between the last two steps)
      const g0 = probe(px, pz) ?? g, a = py - g0, b = ny - g, f = a - b > 1e-6 ? clamp(a / (a - b), 0, 1) : 1;
      const lx = px + (nx - px) * f, lz = pz + (nz - pz) * f, c = Math.cos(hd), s = Math.sin(hd);
      const ga = probe(lx + c * 0.9, lz + s * 0.9), gb = probe(lx - c * 0.9, lz - s * 0.9);
      const slope = ga != null && gb != null ? Math.atan2(ga - gb, 1.8) : 0;
      return { t: t - step + step * f, x: lx, z: lz, slope };
    }
    px = nx; py = ny; pz = nz;
  }
  return { t: Infinity, x: px, z: pz, slope: 0 };
}

// the landing. slope: the ground's pitch where it came down; vy (m/s, < 0 coming down) and sp (forward, m/s) at the
// moment it touched. Returns { grade: 'hop' | 'perfect' | 'good' | 'sketchy' | 'crash', why, speed (the forward speed
// it rides away at), boost (m/s pushed on, a perfect landing's), wobble (s), points, labels }
export function mxLand(m, slope, vy, sp) {
  // cased: it came down short on the face of the landing (the ground rising under it). The bike's judged against a
  // level landing and its springs take the knock: a jolt that costs most of the speed, off only if it's huge
  // (a little hop off a bump, a whoop or a roller, never more than a bike's height off the ground and nothing pulled:
  // it bounces on, not judged)
  const small = (m.hi ?? 9) < 0.9 && !(m.done?.length) && !(m.rot && Math.abs(m.rot) > 2);
  // (v1.4.0) with the assists on (Easy handling) the good and sketchy windows are wider: landing a flip or a trick is
  // for anyone (a perfect landing's window is as it was)
  const ez = 1 + 0.45 * clamp((m.as ?? 0) / 0.75, 0, 1);
  const cased = slope > 0.1 && !small, ref = cased ? Math.min(slope, 0.12) : slope;
  const e0 = wrapPi(m.pitch - ref - LAND.ideal), e = e0 > 0 ? e0 / LAND.noseHigh : -e0;
  const c = Math.cos(slope), s = Math.sin(slope);
  const vn = Math.max(0, sp * s - vy * c), vt = Math.max(0, sp * c + vy * s);
  const whip = Math.abs(m.whip || 0), airT = m.airT || 0;
  // a trick still out: the further out the worse (most of the way out, you're off)
  let worst = 0; for (const k in m.tr || {}) worst = Math.max(worst, m.tr[k].p);
  const flips = Math.floor((Math.abs(m.rot || 0) + 0.9) / TAU), dir = (m.rot || 0) > 0 ? 'back' : 'front';
  const labels = [], P = LAND;
  let grade, why = '';
  if (worst > 0.3 * ez) { grade = 'crash'; why = 'trick'; }
  else if (e > (small ? 1 : P.sketchy.pitch * ez)) { grade = 'crash'; why = e0 > 0 ? 'looped' : 'nosed'; }
  else if (vn > P.sketchy.vn * (cased ? 1.3 : 1) * (1 + (ez - 1) * 0.5)) { grade = 'crash'; why = cased ? 'cased' : 'hard'; }
  else if (whip > P.sketchy.whip * ez) { grade = 'crash'; why = 'whip'; }
  else if ((airT < 0.32 || small) && !flips) grade = 'hop';
  else if (cased || worst > 0 || e > P.good.pitch * ez || vn > P.good.vn || whip > P.good.whip * ez) grade = 'sketchy';
  else if (e <= P.perfect.pitch && vn <= P.perfect.vn && whip <= P.perfect.whip && airT > 0.45) grade = 'perfect';   // (a perfect one still yours to line up)
  else grade = 'good';
  // the points: the tricks pulled, the flips, the whip, the scrub, the air time, then for how it was landed
  let pts = m.trickPts || 0;
  for (const k of m.done || []) labels.push(TRICKS[k].name);
  if (flips) { const f = flips > 1 ? (flips === 2 ? 'Double ' : 'Triple ') : ''; labels.push(f + (dir === 'back' ? 'Backflip' : 'Front Flip')); pts += (dir === 'back' ? 1000 : 1300) * flips * flips; }
  if ((m.whipMax || 0) > 0.5) { const w = m.whipMax; labels.push(w > 0.85 ? 'Huge Whip' : 'Whip'); pts += Math.round(200 + 700 * clamp((w - 0.5) / 0.5, 0, 1)); }
  if (m.scrub) { labels.push('Scrub'); pts += 150; }
  if (m.pop > 0.6) labels.push('Pop');
  if (airT > 0.6) pts += Math.round((airT - 0.6) * 140);
  const mult = { perfect: 1.5, good: 1, sketchy: 0.5, crash: 0, hop: 1 }[grade];
  pts = Math.round(pts * mult / 10) * 10;
  if (cased && grade !== 'crash' && grade !== 'hop') labels.push('Cased');
  const out = { grade, why, e: e0, vn, airT, flips, points: pts, labels, speed: vt, boost: 0, wobble: 0, cased };
  if (grade === 'perfect') out.boost = Math.min(3.4, 1.2 + 0.9 * airT);
  else if (grade === 'good') out.speed = vt * 0.97;
  else if (grade === 'sketchy') { out.speed = Math.min(vt, sp) * (cased ? 0.62 : 0.72); out.wobble = cased ? 0.6 : 0.9; }
  else if (grade === 'hop') out.speed = small ? sp : vt * 0.995;
  else out.speed = vt * 0.3;
  m.tr = {}; m.whip = 0; m.yaw = 0; m.pw = 0; m.rot = 0;
  m.pitch = slope;
  return out;
}

// a rival's tricks and whips: what an AI rider does in the air (pros whip; the odd one throws a trick on a big jump
// out of a race). r: its random number source, skill 0..1. Returns { steer, tricks } for mxAir
export function mxAiAir(m, skill, toLand, rnd, racing) {
  const plan = m.ai || (m.ai = { whip: 0, trick: 0 });
  if (m.airT < 0.05) {
    const big = Number.isFinite(toLand) && toLand > 0.9;
    plan.whip = big && rnd() < 0.35 + skill * 0.45 ? (rnd() < 0.5 ? -1 : 1) * (0.55 + 0.4 * rnd()) : 0;
    plan.trick = big && !racing && toLand > 1.3 && rnd() < 0.3 ? TRICK_BIT[TRICK_LIST[(rnd() * TRICK_LIST.length) | 0]] : 0;
    plan.stop = 0.45 + 0.25 * (1 - skill);
  }
  const keep = Number.isFinite(toLand) && toLand > plan.stop;
  return { steer: keep ? plan.whip : 0, tricks: keep && toLand > plan.stop + 0.3 ? plan.trick : 0 };
}
