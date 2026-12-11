// Street racing (v0.49): six races on the real roads (www/world/races.json, built by tools/racing/build_races.mjs):
// Woodley's streets, Reading's IDR at night, the M4 from junction 10 to 8/9, the lanes from Hurst to Twyford,
// Bracknell's roundabouts and a dash from Wokingham to Bracknell. Each start has a gantry with a chequered banner and
// a beam of light you can see from a long way off (and a flag on the map and in the phone's Races app); pull up under
// it in any car and Start race (the button, G, or D-pad down). Five rivals line up on the grid in cars like yours (the
// supplied sports cars when you bring something quick), the lights count down on the bite alarm's real beeps, and
// it's on: checkpoints every 250 m along the way, each a glowing gate with the sat nav routed to it, your place, lap
// and time on screen, a warning if you're going the wrong way, and Reset to put the car back on the road.
// The rivals are driven through the same car physics as yours (carPhysics.js), each by a racing driver: a line through
// the corners (pure pursuit on the racing line), the speed each corner allows and the braking to get down to it worked
// out along the whole route beforehand, a skill of their own, a little catch-up when they're well behind you and a
// lift when they're well ahead, round slower cars and traffic, out of trouble when they're stuck. Win and the prize
// is yours (second and third take a share); your best time at each race is kept with the game.
import * as THREE from 'three/webgpu';
import { MODELS, PACK } from './vehicles.js';
import { HANDLING, aeroGrip, params, steerLock, steerPrecision } from './carPhysics.js';
import { buildRace, mainNetwork } from './raceTrack.js';
import { RaceFx } from './raceFx.js';
import { RaceGate } from './raceProps.js';
import { float, vec3, uv, pow, sin } from 'three/tsl';
import { U } from './env.js';
import { rubberBand, aiPower, aiGrip, packBand, layoutScore, crossedGate, checkSweptCheckpoint, clampDt, clearAction, lineIndex, onLine, draftFactor, slingOut, SLING_T } from './raceFeel.js';
import { RaceDress, roadExtents } from './raceDress.js';
import { COASTAL_BEACHES } from './island.js';
import { confirmMissionBail, clearStaleRemand } from './missionBail.js';

const G0 = 9.81;
const NAMES = ['Ellie', 'Jas', 'Tom', 'Priya', 'Connor', 'Mia', 'Dev', 'Kayla', 'Ollie', 'Sian', 'Reece', 'Hannah', 'Kai', 'Zara', 'Lewis', 'Amira'];
// (v1.7.19) the Grand Prix's drivers: made-up names, a surname each for the timing tower's three letters
const GP_NAMES = ['Luca Marenzi', 'Theo Hartley', 'Jonas Brandt', 'Rafael Okafor', 'Kenji Sato', 'Mateo Varga', 'Oscar Lindqvist', 'Finn Calloway', 'Ade Mensah', 'Pierre Lacombe', 'Nico Vale', 'Sam Whitlock'];
export const CAR_NAMES = { f1: 'F1 car', f1b: 'F1 car', orange_super: 'Orange supercar', hyperw16: 'W16 hypercar', lux_saloon: 'Luxury saloon', lux_tourer: 'Luxury grand tourer', dirtbike:'Scrambler', audir8: 'Owdi R9', vwt1: 'VeeDub T1', kart: 'Kart', porsche911: 'Porshay 191', audittrs: 'Owdi TT-X', maseratigt: 'Masarotti GranTourer', f40: 'Ferraro F44', lambo: 'Lambordini Kontash', renegade: 'Jeap Rebel', jaguargt2: 'Jagwire XKS GT2', gclass: 'Merzedes-GMA G6',
  bmwm3: 'BMV M30', bmwx3: 'BMV X30', volvos60: 'Volva S6', mercedeseqc: 'Merzedes EQ-E', rangerover: 'Range Roamer', sport2: 'Sports coupé', coupe2: 'Coupé', hatch2: 'Hatchback',
  sedan: 'Saloon', wagon: 'Estate', compact: 'City car', suv2: 'SUV', offroad: 'Off-roader', pickup: 'Pickup', minivan: 'People carrier', sports: 'Sports car', coupe: 'Coupé', hothatch: 'Hot hatch',
  saloon: 'Saloon', hatch: 'Hatchback', estate: 'Estate', suv: 'SUV' };
const PAINTS = [0xd81e1e, 0xf2b705, 0x1b5fd6, 0x0f8a4a, 0xf2f2f2, 0x15161a, 0xff6a00, 0x7a2bbf, 0x00a6c7, 0xc9c9c9];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const fmt = s => { if (!isFinite(s)) return '--:--.-'; const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`; };

// a venue's racing line in typed arrays, with the speed each point allows on tyres gripping at mu = 1 (the corner's
// radius over three points 12 m apart; the braking for the corners ahead worked back along the line)
// (v1.7.13) rivals matched to your car. How far apart two cars are to race: top speed, power to weight and grip,
// each as a ratio (so a hatchback and a hot hatch are as far apart as a supercar and a hypercar), your garage tune
// counted in. The grid's rivals are the cars nearest yours, and any still slower than you is tuned up (engine, then
// tyres and suspension) as near your pace as its stages allow; one quicker stays as it is.
const perfOf = (model, tune) => { const P = params(model, tune && typeof tune === 'object' ? tune : null); return { v: P.vmax, pw: P.kw / Math.max(0.5, P.m / 1000), mu: P.mu }; };
export function perfGap(a, b) { return Math.abs(Math.log(a.v / b.v)) * 1.1 + Math.abs(Math.log(a.pw / b.pw)) * 0.7 + Math.abs(Math.log(a.mu / b.mu)) * 0.9; }
const behind = (a, me) => Math.log(a.v / me.v) * 1.1 + Math.log(a.pw / me.pw) * 0.7 + Math.log(a.mu / me.mu) * 0.9;   // < 0: slower than you
// (v1.7.17) the Grand Prix grid: every F1 car in its own team colours, none the same and none your cyan
export const GP_LOOPS = 60;
export const F1_PAINTS = [0xd40019, 0xff7a00, 0xc3c9cf, 0x13246b, 0x00584c, 0xf28cc0, 0xf2c200, 0xf4f4f2];
export function raceable(k) { const d = MODELS[k]; return !!d && d.wheels !== 2 && !d.retired && !d.work && !d.noTraffic && !/bus|van|police|taxi|ambulance|fire|minivan|pickup|kart|dirtbike/.test(k + (d.prof || '')) && !!(HANDLING[k] || HANDLING[d.like]); }
export function matchTune(model, me) {
  let best = null, bg = 1e9;
  for (let e = 0; e <= 5; e++) for (const ts of [0, 1, 2, 3, 5]) {
    const tune = { engine: e, exhaust: Math.min(5, e), tyres: ts, suspension: ts, brakes: ts, transmission: Math.min(4, e), turbo: 0 };
    const q = perfOf(model, tune);
    // (the least tune that gets there, and no top speed well past yours: a tuned R8 at 268 mph against a 233 mph
    // hypercar is not a match, however its power to weight compares)
    const g = Math.abs(behind(q, me)) + Math.max(0, Math.log(q.v / me.v) - 0.03) * 6 + Math.max(0, Math.log(q.pw / me.pw) - 0.1) * 3 + (e + ts) * 0.002;
    if (g < bg) { bg = g; best = tune; }
  }
  return best;
}
// n rivals for the car `model` (tuned `tune`): from the models `pool` (default: every loaded car fit to race), the
// nearest few to it with a little shuffle, each with the tune that brings it to your pace (null: none needed)
export function matchRivals(model, tune, n = 5, pool = null, rand = Math.random) {
  const me = perfOf(model, tune);
  const ks = (pool || Object.keys(MODELS).filter(k => raceable(k) && !!MODELS[k].pack && PACK.loaded.has(k)));
  const ranked = ks.map(k => { const p = perfOf(k); return { k, gap: perfGap(p, me) + rand() * 0.05, slow: behind(p, me) }; }).sort((a, b) => a.gap - b.gap);
  const near = ranked.slice(0, Math.max(n + 2, 7));
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = near.length ? near[Math.floor(rand() * near.length)] : { k: model, slow: 0 };
    out.push({ model: c.k, tune: c.slow < -0.03 ? matchTune(c.k, me) : null });
  }
  return out;
}
// (v1.3.1) your place on a motorbike grid: the third row of six, third of the four at the speedway's tapes
const mxMe = V => (V.riders || 6) >= 6 ? 4 : (V.riders || 6) - 2;
// (v1.3.6) a scramble's jumps, taken at a speed that lands them: from each lip on the line (the ground rising into
// it, falling away after: mxMotion.js mxFlight's take-off) the flight at each speed is followed down to where it
// meets the track, and the line's top speed there is the fastest whose landing (mxLanding) is well short of a spill.
// Taken flat out, Winnersh's kicker threw riders clean over its landing onto the flat beyond, 1.8 m down.
export function mxJumpSpeeds(n, X, Y, Z, S, VMAX, loop, soft = 7) {
  const at = i => loop ? ((i % n) + n) % n : clamp(i, 0, n - 1);
  const seg = i => Math.max(0.5, Math.hypot(X[at(i + 1)] - X[at(i)], Z[at(i + 1)] - Z[at(i)]));
  let flat = true; for (let i = 1; i < n && flat; i++) flat = Math.abs(Y[i] - Y[0]) < 0.05;
  if (flat) return;
  for (let i = 0; i < n; i++) {
    const g1 = (Y[i] - Y[at(i - 1)]) / seg(i - 1), g2 = (Y[at(i + 1)] - Y[i]) / seg(i);
    if (!(g1 > 0.1 && g2 < g1 - 0.1)) continue;
    // (from walking pace up: the fastest it lands soft at, and at every speed below it, so a rider held up on the way
    // in lands on the jump's far side too, not on the flat between it and the next: clearing that is no target)
    let cap = VMAX[i];
    for (let s = 5; s <= VMAX[i]; s += 0.5) {
      if (!(s > 6 && g1 * s > 1.4 && (g2 - g1) * s < -1.35 && g2 < 0.13)) continue;   // (no take-off at this speed)
      let vy = Math.min(6.5, g1 * s), y = Y[i], j = i, d = 0, hard = 99;
      for (let t = 0; t < 4; t += 0.02) {
        vy -= G0 * 0.02; y += vy * 0.02; d += s * 0.02;
        while (d > seg(j) && j - i < n) { d -= seg(j); j++; }
        const L = seg(j), gy = Y[at(j)] + (Y[at(j + 1)] - Y[at(j)]) * Math.min(1, d / L);
        if (y <= gy) { hard = Math.max(0, -vy + Math.min(0, (Y[at(j + 1)] - Y[at(j)]) / L * s) * 0.85); break; }
      }
      if (hard >= soft) { cap = s - 0.5; break; }
    }
    VMAX[i] = Math.min(VMAX[i], Math.max(cap, 6));
  }
}
// (v1.7.5) the racing line: out wide into a bend, clipping the inside at its apex, wide again on the way out, inside
// the road's width (HW to the left of the line, RX to the right, less a car's half-width). A string pulled tight down
// the road: each point eased toward the middle of its neighbours (a long reach first, then shorter), held inside the
// road. R.RL: how far left of the centreline (negative: right) it runs at each point; R.VC and R.VMAX re-planned on it.
// The centreline's corners were its kinks, a few metres of road read as a hairpin: the rivals braked (and the
// driving line went red) where the bend could be taken flat out on a proper line.
export function racingLine(R) {
  if (R.RL || R.kart || R.mx || R.noLine) return R.RL;
  const n = R.n, loop = R.loop, at = i => loop ? ((i % n) + n) % n : clamp(i, 0, n - 1);
  const NX = new Float32Array(n), NZ = new Float32Array(n), L = new Float32Array(n), lo = new Float32Array(n), hi = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = at(i - 1), b = at(i + 1), dx = R.X[b] - R.X[a], dz = R.Z[b] - R.Z[a], l = Math.hypot(dx, dz) || 1;
    NX[i] = dz / l; NZ[i] = -dx / l;
    hi[i] = Math.max(0, Math.min(9, (R.HW[i] || 3) - 1.25)); lo[i] = -Math.max(0, Math.min(9, (R.RX ? R.RX[i] : R.HW[i] || 3) - 1.25));
  }
  for (const st of [12, 6, 3, 1]) for (let it = 0; it < 24; it++) for (let i = 0; i < n; i++) {
    if (!loop && (i < st || i >= n - st)) continue;
    const a = at(i - st), c = at(i + st);
    const px = (R.X[a] + NX[a] * L[a] + R.X[c] + NX[c] * L[c]) * 0.5, pz = (R.Z[a] + NZ[a] * L[a] + R.Z[c] + NZ[c] * L[c]) * 0.5;
    L[i] = clamp((px - R.X[i]) * NX[i] + (pz - R.Z[i]) * NZ[i], lo[i], hi[i]);
  }
  // the bends' speeds on it (never slower than the centreline's), then the braking for each, as prepare() does
  const PX = i => R.X[i] + NX[i] * L[i], PZ = i => R.Z[i] + NZ[i] * L[i], VC = R.VC, VM = R.VMAX;
  for (let i = 0; i < n; i++) {
    const a = at(i - 3), c = at(i + 3), ab = Math.hypot(PX(i) - PX(a), PZ(i) - PZ(a)), bc = Math.hypot(PX(c) - PX(i), PZ(c) - PZ(i)), ca = Math.hypot(PX(a) - PX(c), PZ(a) - PZ(c));
    const area2 = Math.abs((PX(i) - PX(a)) * (PZ(c) - PZ(a)) - (PZ(i) - PZ(a)) * (PX(c) - PX(a)));
    const k = ab * bc * ca > 1e-6 ? 2 * area2 / (ab * bc * ca) : 0;
    VC[i] = Math.max(VC[i], Math.min(95, Math.sqrt((R.gLat || 1) * 0.88 * G0 / Math.max(k, 1e-4))));
    VM[i] = VC[i];
  }
  const brake = (R.gBrake || 0.72) * G0;
  for (let pass = 0; pass < (loop ? 2 : 1); pass++) for (let i = n - 2 + (loop ? 1 : 0); i >= 0; i--) {
    const j = loop ? (i + 1) % n : i + 1, ds = Math.max(0.5, Math.hypot(R.X[j] - R.X[i], R.Z[j] - R.Z[i]));
    VM[i] = Math.min(VM[i], Math.sqrt(VM[j] * VM[j] + 2 * brake * ds));
  }
  if (R._gy) R._gy = null;
  return (R.RL = L);
}
export function prepare(V) {
  const n = V.line.length, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), HW = new Float32Array(n), S = new Float32Array(n), VMAX = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = V.line[i]; X[i] = p[0]; Y[i] = p[1]; Z[i] = p[2]; HW[i] = p[3]; if (i) S[i] = S[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); }
  const loop = V.kind === 'circuit', at = i => loop ? ((i % n) + n) % n : clamp(i, 0, n - 1);
  // (a kart track's hairpins are a few metres round: the curvature from the neighbouring points, which lie on the
  // same arc; points 12 m either side would cut across the bend)
  const w = V.kart || V.mx ? 1 : 3;
  for (let i = 0; i < n; i++) {
    const a = at(i - w), b = i, c = at(i + w);
    const ab = Math.hypot(X[b] - X[a], Z[b] - Z[a]), bc = Math.hypot(X[c] - X[b], Z[c] - Z[b]), ca = Math.hypot(X[a] - X[c], Z[a] - Z[c]);
    const area2 = Math.abs((X[b] - X[a]) * (Z[c] - Z[a]) - (Z[b] - Z[a]) * (X[c] - X[a]));
    const k = ab * bc * ca > 1e-6 ? 2 * area2 / (ab * bc * ca) : 0;           // curvature = 1 / circumradius
    // (v1.4.0: a motocross line at 0.76 g round its berms, not 0.68: the rivals lean into the dirt as you can)
    VMAX[i] = Math.min(V.mx ? 28 : 95, Math.sqrt((V.gLat || 1) * (V.mx?.86:.88) * G0 / Math.max(k, 1e-4)));   // ((v1.7.16) gLat: the Grand Prix's F1 cars corner harder)   // (v1.8.4: faster MX pace, mxMotion.js mxBerm)
  }
  const VC = VMAX.slice();   // (v1.6.4: the bends alone, before any braking for the next: racingDriver plans its own)
  if (V.mx) mxJumpSpeeds(n, X, Y, Z, S, VMAX, loop);
  const brake = (V.mx ? .54 : V.kart ? 0.5 : V.gBrake || 0.72) * G0;   // (v1.4.0: a scrambler's .48 to .54: later into the berms)   // (a kart brakes on its back wheels alone)
  for (let pass = 0; pass < (loop ? 2 : 1); pass++) for (let i = n - 2 + (loop ? 1 : 0); i >= 0; i--) {
    const j = loop ? (i + 1) % n : i + 1, ds = Math.max(0.5, Math.hypot(X[j] - X[i], Z[j] - Z[i]));
    VMAX[i] = Math.min(VMAX[i], Math.sqrt(VMAX[j] * VMAX[j] + 2 * brake * ds));
  }
  // (v1.3.5) a motocross track's jumps: the speed each is built for, held from 16 m out to its lip (racingDriver: a
  // rival rides into it at that, whatever its pace, so it comes down on the landing)
  let JCAP = null;
  if (V.jumps?.length) {
    JCAP = new Float32Array(n).fill(1e9);
    for (const [k, v] of V.jumps) for (let d = 0; d <= 8; d++) { const i = at(k - d); JCAP[i] = Math.min(JCAP[i], v); }
  }
  // (v1.6.4) the hairpins: where the line turns back on itself (2.4 rad or more inside 26 m), a dead end or a turning
  // circle taken as a handbrake turn. Each: the tip, the way round (+1 heading increasing), the exit's heading
  const HP = [];
  if (!V.kart && !V.mx) {
    const hAt = i => { const a = at(i), b = at(i + 1); return Math.atan2(Z[b] - Z[a], X[b] - X[a]); };
    for (let i = loop ? 0 : 1; i < n - (loop ? 0 : 3); i++) {
      let k = i, d = 0, tot = 0;
      while (d < 26 && k - i < 40) { tot += wrap(hAt(k + 1) - hAt(k)); d += Math.hypot(X[at(k + 1)] - X[at(k)], Z[at(k + 1)] - Z[at(k)]); k++; }
      if (Math.abs(tot) < 2.4 || (!loop && k >= n - 3)) continue;
      // the tip: where half the turn's been made
      let c = 0, tip = i; for (let q = i; q < k; q++) { c += wrap(hAt(q + 1) - hAt(q)); if (Math.abs(c) >= Math.abs(tot) * 0.5) { tip = at(q + 1); break; } }
      if (HP.length && Math.abs(HP.at(-1).tip - tip) < 12) continue;
      HP.push({ tip, dir: Math.sign(tot), hOut: hAt(k + 2), exit: at(k + 1) });
      i = k;
    }
  }
  return { ...V, n, X, Y, Z, HW, S, VMAX, VC, JCAP, HP, loop, total: loop ? S[n - 1] + Math.hypot(X[0] - X[n - 1], Z[0] - Z[n - 1]) : S[n - 1] - S[V.start] };
}
// the nearest line point to (x, z) searching forwards from i (a little back too), and how far off the line
export function locate(R, i, x, z, ahead = 40) {
  let best = i, bd = 1e18;
  for (let k = -8; k <= ahead; k++) {
    const j = R.loop ? ((i + k) % R.n + R.n) % R.n : clamp(i + k, 0, R.n - 1);
    const d = (R.X[j] - x) ** 2 + (R.Z[j] - z) ** 2; if (d < bd) { bd = d; best = j; }
  }
  return { i: best, d: Math.sqrt(bd) };
}
const idx = (R, i) => R.loop ? ((i % R.n) + R.n) % R.n : clamp(i, 0, R.n - 1);
// how far round the race a racer is, in metres from the start (laps included)
export function progress(R, r) { const s = R.S[r.i] - (R.loop ? 0 : R.S[R.start]); return r.lap * R.total + (R.loop && !r.far && r.i > R.n * 0.7 ? s - R.total : s); }   // (r.far: been round the far side on this lap, racing.js update; till then still short of the line: the grid on the opening lap, and your lap's count ticking over a moment before your place on the track does)

// a racing driver: steering, throttle and brake for one rival on the line this frame (in the controls carPhysics takes)
// how hard a rival plans to slow for the corners ahead (v0.67)
export const RIVAL_BRAKE = 0.5 * G0;
// Distinct AI skill tiers (v0.82): top rivals push hard with late braking, high apex grip, and aggressive straight-line nitro
export const AI_SKILLS = [
  // (v0.96) a closer field: the middle tiers nearer the top, and each with an aggression (how close it races wheel to
  // wheel, how late it brakes going for a gap, how hard it defends) and how often it makes a mistake (a corner run wide)
  // ((v1.7.5) the brakes much harder (they were 0.55-0.76 g: braking a long way before a bend you could take with a
  // dab); a Champion now brakes as late as you can)
  { tier: 'Champion',   skill: 1.12, grip: 1.16, brakeG: 0.98, nitroMin: 0.30, tuneShare: 1.0, aggr: 0.9, slip: 0.003 },
  { tier: 'Street Pro', skill: 1.09, grip: 1.13, brakeG: 0.93, nitroMin: 0.36, tuneShare: 0.9, aggr: 0.82, slip: 0.006 },
  { tier: 'Clubman',    skill: 1.05, grip: 1.09, brakeG: 0.87, nitroMin: 0.45, tuneShare: 0.7, aggr: 0.7, slip: 0.01 },
  { tier: 'Tuner',      skill: 1.01, grip: 1.05, brakeG: 0.81, nitroMin: 0.52, tuneShare: 0.5, aggr: 0.75, slip: 0.014 },
  { tier: 'Rookie',     skill: 0.93, grip: 1.0, brakeG: 0.72, nitroMin: 0.62, tuneShare: 0.25, aggr: 0.55, slip: 0.02 },
];
// Check whether a straight-line shortcut chord from (x0,z0) to (x1,z1) is clear of buildings
function chordClear(tiles, x0, z0, x1, z1) {
  if (!tiles?.buildingsNear) return true;
  const steps = 4;
  for (let s = 1; s < steps; s++) {
    const f = s / steps, px = x0 + (x1 - x0) * f, pz = z0 + (z1 - z0) * f;
    let blocked = false;
    tiles.buildingsNear(px, pz, 2.4, () => { blocked = true; });
    if (blocked) return false;
  }
  return true;
}

// (v0.89) a shortcut must stay on the road: every point of the race line it skips has to lie within its road's
// half-width (less a metre) of the straight chord. The v0.85 shortcuts only checked for buildings, so rivals cut
// across verges, grass and kerbs round every bend (the racing tests: 4 to 23 s a lap off the road).
function chordOnRoad(R, i0, steps, x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1;
  for (let s = 1; s < steps; s++) {
    const p = idx(R, i0 + s), px = R.X[p], pz = R.Z[p];
    const t = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / L2));
    const d = Math.hypot(px - (x0 + dx * t), pz - (z0 + dz * t));
    if (d > Math.max(0.5, (R.HW[p] || 3) - 1.0)) return false;
  }
  return true;
}

// (v1.6.5) a cut over the verge, kerb or a mini-roundabout's island, as you'd take one: the line's points it skips
// may lie up to `over` metres past the road's edge, so long as no more than ~14 m of it is off the tarmac and nothing
// solid is in the way (buildings, and the trees, posts, walls and fences breakables.js knows). The off-road part's
// length (m), or -1 for no
const _cut = [];
function chordCut(R, i0, steps, x0, z0, x1, z1, over, tiles, brk, y) {
  const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1, L = Math.sqrt(L2);
  let offLen = 0, prevOut = false, prevT = 0;
  for (let s = 1; s < steps; s++) {
    const p = idx(R, i0 + s), px = R.X[p], pz = R.Z[p];
    const t = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / L2));
    const d = Math.hypot(px - (x0 + dx * t), pz - (z0 + dz * t)), lim = Math.max(0.5, (R.HW[p] || 3) - 1.0);
    if (d > lim + over) return -1;
    const out = d > lim + 0.4;
    if (out && prevOut) offLen += Math.abs(t - prevT) * L;
    else if (out) offLen += 3;
    prevOut = out; prevT = t;
  }
  if (offLen > 14) return -1;
  if (offLen > 0) {
    if (!brk || !tiles?.landcover) return offLen > 0 ? -1 : 0;
    // every 5 m along it: a car-width and a half clear of anything solid, and not into water
    for (let f = 0; f <= L; f += 5) {
      const px = x0 + dx * f / L, pz = z0 + dz * f / L;
      const lc = tiles.landcover(px, pz); if (lc === 4 || lc === 5 || lc === 6) return -1;
      _cut.length = 0; brk.gather(px, pz, y, 4.2, _cut);
      for (const c of _cut) {
        if (c.k === 'post') { if (segDist(c.x, c.z, x0, z0, x1, z1) < (c.r || 0.3) + 1.5) return -1; }
        else if (c.P) { const P = c.P; if (segSeg(P[0], P[1], P[2], P[3], x0, z0, x1, z1) < (c.T || 0.2) + 1.5) return -1; }
      }
    }
  }
  return offLen;
}
function segDist(px, pz, ax, az, bx, bz) {
  const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((px - ax) * ex + (pz - az) * ez) / L2));
  return Math.hypot(px - ax - ex * t, pz - az - ez * t);
}
function segSeg(ax, az, bx, bz, cx, cz, dx, dz) {
  const o = (px, pz, qx, qz, rx, rz) => Math.sign((qx - px) * (rz - pz) - (qz - pz) * (rx - px));
  if (o(ax, az, bx, bz, cx, cz) !== o(ax, az, bx, bz, dx, dz) && o(cx, cz, dx, dz, ax, az) !== o(cx, cz, dx, dz, bx, bz)) return 0;
  return Math.min(segDist(ax, az, cx, cz, dx, dz), segDist(bx, bz, cx, cz, dx, dz), segDist(cx, cz, ax, az, bx, bz), segDist(dx, dz, ax, az, bx, bz));
}

const HP_IN = 8.5;   // (m/s into the turn: a hand-brake swing that comes round in about the road's width)
function hairpin(R, r, v, ph, sp, dt, others) {
  if (!R.HP?.length || R.kart || R.mx) return null;
  const h = v.heading;
  if (r.hp) {
    const H = r.hp; H.t += dt; H.all = (H.all || 0) + dt;
    if (H.all > 7) { r.hp = null; v._hp = false; r.hpSkip = H.tip; r.hpSkipT = 6; return null; }   // (it isn't working: give it up)
    const left = wrap(H.hOut - h), aligned = Math.abs(left) < 0.55;
    if (H.phase === 'spin') {
      // round far enough: let go and drive; or it stalled across the road: back up on opposite lock
      if (aligned) { r.hp = null; v._hp = false; r.hpSide = 0; r.i = H.exit; r.lat = 0; r.steerF = 0; r.brkF = 0; return null; }
      if (H.t > 0.5 && Math.abs(sp) < 1.2 && Math.abs(ph.w || 0) < 0.3) { H.phase = 'back'; H.t = 0; }
      else if (H.t > 4) { r.hp = null; v._hp = false; r.hpSkip = H.tip; r.hpSkipT = 6; return null; }
      else { const hb = H.t < 1.8 && Math.abs(left) > 0.8; return { throttle: hb ? (Math.abs(sp) > 9 ? 0 : 0.35) : 0.6, brake: hb && Math.abs(sp) > 10 ? 0.4 : 0, steer: H.dir, handbrake: hb, assists: 0.3 }; }
    }
    if (H.phase === 'back') {
      if (H.t > 1.1 || aligned) { H.phase = 'spin'; H.t = 0.4; }
      return { throttle: -0.7, brake: 0, steer: -H.dir, handbrake: false, assists: 1 };
    }
    return null;
  }
  // the next hairpin's tip, if it's close along the line
  r.hpSkipT = Math.max(0, (r.hpSkipT || 0) - dt);
  for (const H of R.HP) {
    let d = R.S[H.tip] - R.S[r.i]; if (d < 0 && R.loop) d += R.total;
    if (d < -3 || d > 160) continue;
    if (r.hpSkipT > 0 && r.hpSkip === H.tip) break;   // (gave up on this one: the ordinary driving and its unsticking take it)
    // (v1.6.5) one at a time: a car already swinging round it, or sat in the turn, and this one waits its turn short of
    // it instead of piling in (the whole field arriving together on the first lap jammed solid there)
    const tx = R.X[H.tip], tz = R.Z[H.tip];
    let busy = false;
    if (others) for (const o of others) {
      if (o === v || o.dead) continue;
      const dt2 = Math.hypot(o.x - tx, o.z - tz);
      if (dt2 > 13) continue;
      const oSp = Math.hypot(o.ph?.vx || 0, o.ph?.vz || 0);
      if (o._hp || oSp < 6) { if (Math.hypot(o.x - v.x, o.z - v.z) > 3 && dt2 < Math.hypot(v.x - tx, v.z - tz) + 2) { busy = true; break; } }
    }
    if (busy && (r.hpWait || 0) < 5) { r.hpSide = H.dir; r.hpCap = Math.sqrt(2 * 0.5 * 9.81 * Math.max(0, d - 16)); r.hpWait = (r.hpWait || 0) + dt; return null; }
    if (!busy) r.hpWait = 0;
    // braked down for it (racingDriver reads r.hpCap), and at the turn-in (a car's length or two short of the tip) round
    const dIn = Math.max(0, d - 5);
    r.hpSide = d < 50 ? H.dir : 0;   // (out to the far side of the road first, so the swing round has the road's width)
    r.hpCap = Math.sqrt(HP_IN * HP_IN + 2 * 0.55 * 9.81 * Math.max(0, dIn - 4));
    if (dIn < 0.5 + Math.max(0, sp) * 0.12 && Math.abs(sp) < HP_IN + 4) { r.hp = { phase: 'spin', t: 0, dir: H.dir, hOut: H.hOut, exit: idx(R, H.exit + 3), tip: H.tip }; v._hp = true; r.hpWait = 0; r.hpCap = null; return hairpin(R, r, v, ph, sp, dt, others); }
    return null;
  }
  r.hpCap = null; r.hpSide = 0;
  return null;
}
export function racingDriver(R, r, v, ph, others = [], dt = 1 / 60, tiles = null, brkb = null) {
  const P = params(v.model, v.tune || null), h = v.heading, fx = Math.cos(h), fz = Math.sin(h);
  const sp = ph.vx * fx + ph.vz * fz;
  // (v1.6.4: no further on than the car could have got since: at a hairpin the way back lies a road's width from the
  // way in, and the nearest point jumped across to it, skipping the turn)
  let lim = 40; { const s0 = R.S[r.i]; for (let k = 1; k <= 40; k++) { const j = idx(R, r.i + k); let ds = R.S[j] - s0; if (ds < 0) ds += R.total || 0; if (ds > 14 + Math.abs(sp) * 0.4) { lim = k; break; } } }
  const loc = locate(R, r.i, v.x, v.z, lim); r.i = loc.i; r.off = loc.d;
  // (v1.6.4) a hairpin (racing.js prepare, R.HP): braked down to a handbrake turn's speed, the tail flung round on full
  // lock, and away on the power once it's pointing back up the road; a spin that doesn't come off is backed out of and
  // tried again. Pure pursuit can't do this: a target point behind the car asks for no steering at all, so a rival
  // drove on past the end of the road and was reset there, over and over
  const hpOut = hairpin(R, r, v, ph, sp, dt, others);
  if (hpOut) return hpOut;
  // the line's normal at a point (to its left), for the racer's lateral offset
  const nrm = j => { const a = idx(R, j - 1), b = idx(R, j + 1), dx = R.X[b] - R.X[a], dz = R.Z[b] - R.Z[a], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; };
  // Racecraft (v0.96), against you and against each other. (l, from a car's own frame, is to the right; lat, along the
  // line's normal, is to the left: the v0.81 code mixed the two up, so a rival "giving room" alongside you closed the
  // gap instead, and went for the side a car ahead was already on.)
  // (the road to the left of the line, and to the right: the whole road on a two-way street, raceDress.js roadExtents)
  // (v0.98: karts are half a car's width, on a track half a road's: everything to the side scaled down)
  const KS = R.kart || R.mx ? 0.5 : 1, mg = R.kart || R.mx ? 0.8 : 1.15;
  const hw = R.HW[r.i] || 3, maxLat = Math.max(0.65 * KS, hw - mg), minLat = -Math.max(0.65 * KS, (R.RX ? R.RX[r.i] : hw) - mg), aggr = r.aggr ?? 0.6;
  const edge = sd => sd > 0 ? maxLat : -minLat;
  // the next bend's way: its inside is where a pass is made and a place defended
  let bend = 0;
  for (let k = 6; k <= 24; k += 6) { const a = idx(R, r.i + k - 6), b = idx(R, r.i + k), c = idx(R, r.i + k + 6); bend += wrap(Math.atan2(R.Z[c] - R.Z[b], R.X[c] - R.X[b]) - Math.atan2(R.Z[b] - R.Z[a], R.X[b] - R.X[a])); }
  const inside = Math.abs(bend) > 0.3 ? -Math.sign(bend) : 0;
  let block = 1e9, blockV = 0, sidePush = 0, threat = null, along = false, yieldK = 1, ttcMin = 9, ttcV = 0, ttcA = 0, crowd = 99, nudge = 0;
  for (const o of others) {
    if (o === v || o.hidden) continue;
    const dx = o.x - v.x, dz = o.z - v.z; if (dx * dx + dz * dz > 65 * 65) continue;
    const a = dx * fx + dz * fz, l = -dx * fz + dz * fx, oLat = -l;
    if (Math.abs(l) < 5 * KS) crowd = Math.min(crowd, a > 0 ? a : -a * 1.6);   // (how much clear air there is to throw the car sideways in)
    // (a car ahead sliding through a bend on the handbrake is about to scrub off speed: expect it, rather than be caught out)
    const ov = (o.ph ? o.ph.vx * fx + o.ph.vz * fz : (o.v || 0) * (Math.cos(o.heading) * fx + Math.sin(o.heading) * fz)) * (o._drift ? 0.72 : 1);
    // (a courtesy margin round you; the rivals race each other door to door, but with a car's width of air between:
    // v0.96's negative margin had them leaning on each other, 600-odd side swipes a race weekend in tools/racing/field)
    const pad = (o.player ? 0.55 : 0.45 - 0.15 * aggr) * KS, W = 3.15 * KS + pad;
    // 1. side by side: hold the line door to door, edging away only as much as it takes
    if (a >= -5.5 * KS && a <= 5.0 * KS && Math.abs(l) < W) {
      along = true;
      const push = (W - Math.abs(l)) * (o.player ? 0.95 : 0.85) * (oLat >= 0 ? -1 : 1);
      if (Math.abs(push) > Math.abs(sidePush)) sidePush = push;
      // (v0.98) and right alongside, a flick of the wheel away now, not only a new line to drift over to: the line
      // moves at a couple of metres a second, too slow when two cars are converging into a bend
      if (Math.abs(l) < 2.5 * KS && a > -4.6 * KS && a < 4.6 * KS) { const n = -Math.sign(l) * (2.5 * KS - Math.abs(l)) * 0.22; if (Math.abs(n) > Math.abs(nudge)) nudge = n; }
      if (a > 0.5 && Math.abs(l) < 2.1 * KS + pad && ov < sp) { block = Math.min(block, a + 2.5 * KS); blockV = ov; }
      // (v0.98) racing etiquette into a bend: the car on the outside that isn't clearly ahead gives way to the one on
      // the inside (it has the line), lifting a touch so the two don't meet at the apex; the inside car keeps its foot in
      if (inside && Math.sign(oLat) === inside && a > -2.5 * KS && Math.abs(l) < W) yieldK = Math.min(yieldK, 0.93 - 0.03 * (1 - aggr));
      continue;
    }
    // (v0.98) closing fast on a car in our path: how long till we touch, at this closing speed
    if (a > 3 * KS && a < 45 && Math.abs(l) < 2.25 * KS && sp > ov + 0.5) { const ttc = (a - 4.7 * KS) / (sp - ov); if (ttc < ttcMin) { ttcMin = ttc; ttcV = ov; ttcA = a; } }
    // 2. a racer closing from behind: the one to defend against
    if (a < -3 * KS && a > -24 * KS && Math.abs(l) < 3.6 * KS && (o.racer || o.player) && ov > sp - 1) { if (!threat || a > threat.a) threat = { a, lat: oLat }; continue; }
    // 3. ahead and slower: go for a gap, the inside of the bend coming up if they've left it open
    if (a < 3.0 * KS || a > 18 * KS + Math.max(0, sp - ov) * 2.4 * KS) continue;
    if (Math.abs(l) < 2.6 * KS + Math.max(0, pad) && ov < sp + 1.5) {
      if (a < block) { block = a; blockV = ov; }
      if (!(r.passT > 0)) {
        const theirs = Math.abs(oLat) > 0.35 ? Math.sign(oLat) : 0;
        let side = inside && theirs !== inside ? inside : theirs ? -theirs : ((r.lat || 0) >= 0 ? 1 : -1);
        // (v0.98) not into a gap that isn't there: room on that side of the road, and nobody already in it
        const room = s2 => edge(s2) > 1.6 * KS && !others.some(q => q !== v && q !== o && !q.hidden && Math.abs((q.x - v.x) * fx + (q.z - v.z) * fz) < 9 * KS && Math.sign((q.x - v.x) * fz - (q.z - v.z) * fx) === s2 && Math.abs(-(q.x - v.x) * fz + (q.z - v.z) * fx) < 4.2 * KS);
        if (!room(side)) side = room(-side) ? -side : 0;
        if (side) { r.latT = clamp(side * Math.min(3.2 * KS + (R.kart ? 0.8 : 0), edge(side) * 0.95) + oLat * 0.15, minLat, maxLat); r.passT = 2.6 + 0.6 * aggr; r.passOn = o; }
      }
    }
  }
  r.passT = (r.passT || 0) - dt; if (r.passT <= 0 && r.latT) r.latT *= Math.max(0, 1 - dt * 0.7);
  // defending: one move to cover the side a car closing from behind is going for (the inside, into a bend), held a
  // couple of seconds, then not again for a while: no weaving
  r.defT = Math.max(0, (r.defT || 0) - dt); r.defCool = Math.max(0, (r.defCool || 0) - dt);
  if (threat && !(r.passT > 0) && !r.defT && !r.defCool && Math.random() < aggr * dt * 3) {
    const side = inside || (Math.abs(threat.lat) > 0.4 ? Math.sign(threat.lat) : 0);
    if (side) { r.defLat = side * Math.min(2.4, edge(side)) * (0.45 + 0.35 * aggr); r.defT = 1.8 + aggr; r.defCool = 5; }
  }
  // a mistake now and then, more for the lesser drivers: a bend run wide with a lift, a chance for whoever's behind
  r.wideT = Math.max(0, (r.wideT || 0) - dt);
  if (r.slip && !r.wideT && inside && sp > 14 && Math.random() < r.slip * dt * 3) r.wideT = 1.1 + Math.random() * 0.8;
  // Racing-line apex cutting (v0.85): instead of hugging the exact floor indicator centreline, hug the inside kerb of upcoming bends
  const la = R.kart || R.mx ? clamp(3 + Math.max(0, sp) * 0.3, 4, 12) : clamp(5 + Math.max(0, sp) * 0.38, 6, 30), j = idx(R, r.i + Math.round(la / 4)), [nx, nz] = nrm(j);
  const a0 = idx(R, j - 3), a1 = j, a2 = idx(R, j + 4);
  const ux = R.X[a1] - R.X[a0], uz = R.Z[a1] - R.Z[a0], vx1 = R.X[a2] - R.X[a1], vz1 = R.Z[a2] - R.Z[a1];
  const ul = Math.hypot(ux, uz) || 1, vl = Math.hypot(vx1, vz1) || 1;
  // nrm(j) points left ([dz, -dx]); positive cross (ux*vz1 - uz*vx1) turns right, negative turns left
  const turnSign = (ux * vz1 - uz * vx1) / (ul * vl);
  const apexLat = Math.abs(turnSign) > 0.08 ? clamp(-Math.sign(turnSign) * Math.min(2.6, edge(-Math.sign(turnSign))) * Math.min(0.95, Math.abs(turnSign) * 2.4), minLat, maxLat) : 0;
  // ((v1.7.5) on the road: the racing line (racingLine), the better the driver the closer to it; a Rookie still
  // just hugs the inside of each bend)
  const RL = racingLine(R), skL = clamp(((r.skill || 1) - 0.93) / 0.19, 0, 1);
  const lineLat = RL ? apexLat + (clamp(RL[j], minLat, maxLat) - apexLat) * (0.35 + 0.65 * skL) : apexLat;
  const baseLat = r.hpSide ? r.hpSide * Math.min(edge(r.hpSide) * 0.9, 3.2) : r.passT > 0 ? (r.latT || 0) : r.wideT > 0 ? -inside * edge(-inside) * 0.7 : r.defT > 0 ? r.defLat : lineLat;
  const goalLat = sidePush || along ? clamp((r.lat || 0) + sidePush, minLat, maxLat) : baseLat;
  const latRate = sidePush ? 3.2 : 1.85;
  r.lat = (r.lat || 0) + clamp(goalLat - (r.lat || 0), -dt * latRate, dt * latRate);
  let tx = R.X[j] + nx * r.lat, tz = R.Z[j] + nz * r.lat;
  let shortcutGain = 1;
  // Direct checkpoint / chord shortcut finder (v0.85): cut straight to a faster point ahead or directly to the next checkpoint if clear of buildings
  if (!sidePush && block >= 1e9 && r.off < 18 && !R.kart && !R.mx) {   // (none on a kart track: the barriers)
    const cpIdx = R.checkpoints?.length ? R.checkpoints[r.cp ?? 0] : null;
    const candidates = [];
    for (const step of [10, 16, 22]) candidates.push(idx(R, r.i + step));
    if (cpIdx != null) candidates.push(cpIdx);
    let bestGain = 1.07;
    const cutOver = brkb && (r.aggr ?? 0.6) >= 0.6 && (r.skill || 1) >= 1.0 ? 1.5 + 2.5 * (r.aggr ?? 0.6) : 0;
    for (const ci of candidates) {
      let stepsAhead = ci - r.i;
      if (R.loop && stepsAhead < 0) stepsAhead += R.n;
      if (stepsAhead < 6 || stepsAhead > 34) continue;
      let ribbonDist = 0;
      for (let s = 0; s < stepsAhead; s++) {
        const p0 = idx(R, r.i + s), p1 = idx(R, r.i + s + 1);
        ribbonDist += Math.hypot(R.X[p1] - R.X[p0], R.Z[p1] - R.Z[p0]);
      }
      const cx = R.X[ci], cz = R.Z[ci], chordDist = Math.hypot(cx - v.x, cz - v.z);
      if (chordDist < 12 || chordDist > 90) continue;
      const ratio = ribbonDist / chordDist;
      if (ratio <= bestGain) continue;
      if (chordOnRoad(R, r.i, stepsAhead, v.x, v.z, cx, cz) && chordClear(tiles, v.x, v.z, cx, cz)) {
        bestGain = ratio; tx = cx; tz = cz; shortcutGain = Math.min(1.22, ratio);
        continue;
      }
      // (v1.6.5) the bolder drivers clip the verge and cut mini-roundabouts too, where it's clear and worth it (the
      // grass is slower: only when it saves a good deal more than it costs). Checked a few times a second, not every frame
      if (cutOver > 0 && ratio > 1.12 && (r.cutChk = (r.cutChk || 0) - dt) <= 0) {
        const off = chordCut(R, r.i, stepsAhead, v.x, v.z, cx, cz, cutOver, tiles, brkb, v.y);
        if (off < 0) { r.cutChk = 0.25; continue; }
        if (chordClear(tiles, v.x, v.z, cx, cz)) { bestGain = ratio; tx = cx; tz = cz; shortcutGain = Math.min(1.18, ratio) * (off > 0 ? 0.92 : 1); r.cutN = (r.cutN || 0) + (off > 0 ? dt : 0); }
      }
    }
  }
  const ex = tx - v.x, ez = tz - v.z, Ld = Math.max(4, Math.hypot(ex, ez)), err = wrap(Math.atan2(ez, ex) - h);
  // the wheel angle pure pursuit wants, turned into the stick input that gets it out of carPhysics: its lock at this
  // speed (no more than the front tyres can use, with the assists on) and its gentler response to small inputs
  const delta = Math.atan(P.wb * 2 * Math.sin(err) / Ld), u = Math.max(0, sp);
  const maxS = steerLock(P, u, ph.surf || 1, 1);
  const q = clamp(delta / maxS, -1, 1), p = steerPrecision(Math.abs(sp), 1);
  let steer = p > 1e-3 ? Math.sign(q) * (-(1 - p) + Math.sqrt((1 - p) ** 2 + 4 * p * Math.abs(q))) / (2 * p) : q;
  steer = clamp(steer + nudge * Math.min(1, 12 / Math.max(6, Math.abs(sp))), -1, 1);
  // (a driver's hands, not a servo: the wheel eased over ~60 ms at speed, so rivals turn in smoothly instead of
  // twitching on every line point; at walking pace it's direct for getting out of trouble)
  const tau = Math.abs(sp) > 8 ? 0.06 : 0.02;
  r.steerF = (r.steerF ?? steer) + (steer - (r.steerF ?? steer)) * (1 - Math.exp(-dt / tau)); steer = r.steerF;
  // the speed for here and the corners coming (the profile is for grip 1: scale by the tyres and the driver's skill tier)
  const pace = r.pace || 1;
  // (v1.6.4) on the road, how much of the car's real grip the driver dares use: a Champion 97% of it round a bend and
  // 95% on the brakes, a Rookie 84% and 78% (the catch-up, the pack and the form move it a little either way, never past
  // the tyres). Before, the tier scaled the speed itself: a Champion planned its corners at 1.5 g in a 1.2 g car, ran
  // wide through every one and lapped no quicker than a Rookie, and every tier was 5-12% off what the car could do
  const real = !R.kart && !R.mx && !!R.VC, sk = clamp(((r.skill || 1) - (r.mxBonus || 0) - 0.93) / 0.19, 0, 1.15);
  const use = clamp((0.86 + 0.13 * sk) * pace / (r.skill || 1), 0.72, 0.995), kC = Math.sqrt(P.mu * (v.aiGrip || 1) * use / 0.88);
  const grip = real ? kC : Math.sqrt(P.mu * (r.grip || 1.02));
  const SP = real ? R.VC : R.VMAX, pk = real ? 1 : pace;
  // (v1.7.19) a car with downforce (the F1 cars) goes round a fast bend faster than its grip at a standstill says
  const cs = P.aero ? b => { const s = SP[b] * grip * pk; return s * Math.sqrt(aeroGrip(P, s)); } : b => SP[b] * grip * pk;
  const rivalBrake = (r.brakeG ? r.brakeG * G0 * (v.aiGrip || 1) : RIVAL_BRAKE) * (P.brakeMult > 1.2 ? 1 + (P.brakeMult - 1) * 0.6 : 1) * (r.passT > 0 && (along || block < 1e9) ? 1 + 0.12 * aggr : 1);
  // (v0.89) the shortcut's speed bonus eases in and out over about a second: dropped at once when a shortcut ended,
  // the target speed fell by up to a fifth in a frame and the brake was stabbed
  r.sg = (r.sg ?? 1) + (shortcutGain - (r.sg ?? 1)) * Math.min(1, dt * 1.2);
  shortcutGain = r.sg;
  let want = cs(r.i) * shortcutGain * (r.wideT > 0 ? 0.92 : 1);
  // (v0.89) looking ahead at least the distance it takes to brake from this speed at the planned rate, plus a margin:
  // a fixed 30 points (~120 m) was too short from 40 m/s, so fast approaches ended in a late, hard stop
  const lookM = Math.max(120, sp * sp / (2 * rivalBrake) + 30);
  for (let k = 1, d = 0; k <= 90 && (k <= 30 || d < lookM); k++) {
    const a = idx(R, r.i + k - 1), b = idx(R, r.i + k); d += Math.hypot(R.X[b] - R.X[a], R.Z[b] - R.Z[a]);
    const vk = cs(b) * (k < 12 ? shortcutGain : 1); want = Math.min(want, Math.sqrt(vk * vk + 2 * rivalBrake * d));
  }
  want = Math.min(want, P.vmax);
  if (r.hpCap != null) want = Math.min(want, r.hpCap);
  // (v1.3.5) a jump coming: its speed, braked down to in time (not scaled by pace: it's the jump's, not the driver's)
  if (R.JCAP) {
    want = Math.min(want, R.JCAP[r.i]);
    for (let k = 1, d = 0; k <= 24; k++) {
      const a = idx(R, r.i + k - 1), b = idx(R, r.i + k); d += Math.hypot(R.X[b] - R.X[a], R.Z[b] - R.Z[a]);
      if (R.JCAP[b] < 1e8) { want = Math.min(want, Math.sqrt(R.JCAP[b] ** 2 + 2 * rivalBrake * d)); break; }
    }
  }
  // behind a slower car with no room to pass: ease down cleanly over a generous gap instead of bumping
  if (block < 1e9) want = Math.min(want, Math.sqrt(Math.max(0, blockV * blockV) + 2 * rivalBrake * Math.max(0, block - 8.5 * KS)));
  if (Math.abs(err) > 0.9 && sp > 8) want = Math.min(want, Math.max(8, sp - 4));    // badly off line: slow to get back on
  want *= yieldK;
  // (v0.98) about to run into the back of someone: match their speed by the time the gap's gone, on the brakes now
  let urgent = 0;
  if (ttcMin < 1.6) { want = Math.min(want, ttcV + Math.max(0, ttcA - 7) * 0.9); if (ttcMin < 0.9) urgent = clamp((0.9 - ttcMin) * 1.6, 0.35, 1); }
  // Crisp full-throttle corner exit when aligned with the road while keeping smooth late braking
  const exitAligned = Math.abs(err) < 0.40;
  let thr = clamp((want - sp) * (exitAligned ? 0.88 : 0.56) + (exitAligned ? 0.18 : 0.06), -1, 1), brkT = 0;
  if (thr < -0.05) { brkT = clamp((sp - want) * 0.3, 0, R.kart || R.mx ? 0.85 : 1); thr = 0; }
  // a foot on the pedal: it goes down over about half a second (never past half in under a quarter: a stab) and
  // comes off quicker
  r.brkF = (r.brkF || 0) + clamp(brkT - (r.brkF || 0), -dt * 5, dt * (urgent || block < 1e9 ? 6 : R.kart || R.mx ? 1.9 : 3.6));   // ((v1.7.5) on the road: hard on the brakes in under a third of a second, as you are)
  if (urgent) { r.brkF = Math.max(r.brkF, urgent); thr = 0; }
  let brk = r.brkF > 0.03 ? r.brkF : 0;
  // stuck (against a wall, nosed into a car): back out with the wheel the other way, then on again
  if (r.revT > 0) { r.revT -= dt; return { throttle: -0.8, brake: 0, steer: -r.revSteer, handbrake: false, assists: 1 }; }
  r.stuckT = thr > 0.4 && Math.abs(sp) < 1.2 ? (r.stuckT || 0) + dt : Math.max(0, (r.stuckT || 0) - dt);
  if (r.stuckT > 1.4) { r.stuckT = 0; r.revT = 1.1; r.revSteer = steer || 1; r.unstuck = (r.unstuck || 0) + 1; }
  // (v0.98) handbrake turn-ins and drifts, as a street racer takes a tight corner: a pull on the handbrake just as it
  // turns in swings the tail round, then it's back on the power with the assists eased off so the slide is held
  // through the bend and steered out of on the throttle. Not when there's a car alongside to slide into.
  const hd = j2 => { const a = idx(R, j2), b = idx(R, j2 + 1); return Math.atan2(R.Z[b] - R.Z[a], R.X[b] - R.X[a]); };
  r.hbT = Math.max(0, (r.hbT || 0) - dt); r.driftT = Math.max(0, (r.driftT || 0) - dt); r.hbCool = Math.max(0, (r.hbCool || 0) - dt);
  if (!R.mx && !globalThis.__noDrift && !r.hbT && !r.driftT && !r.hbCool && !along && urgent === 0 && sp > 12 && crowd > 16 && block >= 1e9) {
    // the next corner: where the speed the line allows drops below what we're doing now, within a second or so
    for (let k = 1, d = 0; k <= 14 && d < sp * 1.1 + 6; k++) {
      const a = idx(R, r.i + k - 1), b = idx(R, r.i + k); d += Math.hypot(R.X[b] - R.X[a], R.Z[b] - R.Z[a]);
      if (cs(b) > sp * 0.8) continue;
      if (r.hbCorner === b) break;
      let vMin = 1e9; for (let q = 0; q < 12; q++) vMin = Math.min(vMin, cs(idx(R, b + q)));
      const turn = wrap(hd(b + 10) - hd(b - 2)), ang = Math.abs(turn);
      // (v1.6.5) only once the braking's mostly done: a pull on the handbrake at a speed the bend can't take just sends
      // the car sliding off the outside of it. Tight: the tail swung round scrubs the last ~25%; a flick: the last ~10%
      const tight = ang > 0.95 && vMin < 22 && sp < vMin * 1.28 + 1, flick = !tight && ang > 0.55 && sp < vMin * 1.1 + 0.5 && sp > 15;
      if (!tight && !flick) break;
      if (d > sp * (tight ? 0.38 : 0.3) + 3) break;   // (not yet: right at the turn-in)
      r.hbCorner = b;
      if (!tight && crowd < 28) break;
      if (Math.random() > (tight ? 0.55 + 0.45 * aggr : 0.12 + 0.35 * aggr)) break;   // (not every driver, not every time)
      r.hbT = tight ? 0.2 + 0.25 * Math.min(1, (ang - 0.95) / 1.2) : 0.1 + 0.06 * aggr;
      r.driftT = r.hbT + (tight ? 0.95 : 0.7); r.hbDir = Math.sign(turn); r.hbCool = 2.2; r.drifts = (r.drifts || 0) + 1;
      break;
    }
  }
  v._drift = r.hbT > 0 || r.driftT > 0;
  // (off the brake pedal through the slide, so it comes back on from nothing afterwards, not as a stab)
  const over = Math.abs(sp) > want + 1.5;   // (still too quick for the bend: keep the brakes on through it)
  if (v._drift && !over) r.brkF = Math.min(r.brkF || 0, 0.04);
  if (r.hbT > 0) return { throttle: 0.35, brake: 0, steer: clamp(r.hbDir * 0.95, -1, 1), handbrake: true, assists: 0.4 };
  if (r.driftT > 0) {
    // holding the slide: the line's steering (into the slide when the tail's out), power on when pointed down the road;
    // a slide gone past saving (the car's angle to its path over ~55°) and the assists come straight back
    const vAng = Math.abs(wrap(Math.atan2(ph.vz, ph.vx) - h)), lost = vAng > 0.95;
    if (lost) r.driftT = 0;
    else return over ? { throttle: 0, brake: Math.min(brk, 0.45), steer, handbrake: false, assists: 0.7 } : { throttle: Math.abs(err) < 0.6 ? Math.max(thr, 0.6) : Math.max(0.3, thr * 0.7), brake: 0, steer, handbrake: false, assists: 0.45 };
  }
  return { throttle: thr, brake: brk, steer, handbrake: false, assists: 1 };
}

export class Racing {
  constructor(G) {
    this.G = G; this.venues = []; this.ready = false; this.race = null; this.markers = new Map(); this.t = 0;
    fetch('world/races.json').then(r => r.json()).then(J => { this.venues = J.venues.map(prepare); this.ready = true; }).catch(e => console.warn('races', e));
    this.hud = new RaceHud(this);
    this.fx = new RaceFx(G);       // the driving line, the gates, nitro flames and speed lines (raceFx.js)
    this.dress = new RaceDress(G); // the side roads closed off and the corners marked (raceDress.js)
    this.custom = [];              // your own races, from waypoints on the Road Atlas (raceTrack.js)
    this.editor = null;            // setting one out on the map
  }
  // every race there is: the six built in, then your own
  all() { return [...this.venues, ...(this.events || []), ...this.custom, ...(this.G.motocross?.venues || [])]; }
  typeOf(V) { return V.type || (V.loop ? 'circuit' : 'sprint'); }
  // (v1.6.5) a venue by its key: a motorbike venue's is 'mx:' + its id ('winnersh' is a street circuit and the
  // supercross both: starting the supercross from the map or the phone started the street race instead). A venue
  // object passes through
  key(V) { return (V.mx ? 'mx:' : '') + V.id; }
  find(id) { if (id && typeof id === 'object') return id; const all = this.all(); return all.find(v => this.key(v) === id) || all.find(v => v.id === id); }
  get active() { return !!this.race; }
  // ------------------------------------------------------------------ the world: start gantries and checkpoint gates
  chequer() {
    if (this._chq) return this._chq;
    const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d');
    for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#f4f4f4'; g.fillRect(x * 16, y * 16, 16, 16); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
    return (this._chq = t);
  }
  // the start: the start arch (raceProps.js: chequered virtual flags, a banner over the road, a chequered strip on the
  // tarmac) and, until the race is on, a column of light you can see from across town
  makeGantry(V) {
    const G = this.G, i = V.start, gate = new RaceGate(G.scene);
    gate.set(V, i, 'start', V.loop ? 'START · FINISH' : 'START', G.tiles?.ground?.(V.X[i], V.Z[i]) ?? V.Y[i]);
    const grp = gate.group;
    if (!this._beamMat) {
      const m = this._beamMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
      const y = uv().y;
      m.colorNode = vec3(1.0, 0.55, 0.12).mul(1.4);
      m.opacityNode = pow(float(1).sub(y), float(1.6)).mul(0.42).mul(sin(U.t.mul(2.2)).mul(0.12).add(0.88));
    }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 160, 16, 1, true), this._beamMat);
    beam.position.set(0, 80, 0); grp.add(beam); grp.userData.beam = beam; grp.userData.gate = gate;
    return grp;
  }
  dropGantry(id) { const m = this.markers.get(id); if (!m) return; if (m.userData.gate) m.userData.gate.dispose(this.G.scene); else this.G.scene.remove(m); m.userData.beam?.geometry.dispose(); this.markers.delete(id); }
  // ------------------------------------------------------------------ per frame
  update(dt) {
    const G = this.G; if (!this.ready || !G.brothers) return;
    this.t += dt;
    const me = G.brothers.me, car = G.brothers.vehicleOf(me);
    // gantries near you (built when you come within a kilometre, taken down when you leave)
    if (!this._customLoaded && G.net) { this._customLoaded = true; this.loadCustom(); }
    if (G.net && this.ready && !this._evDone) this.genEvents();
    // Defer creating/disposing start gantries while a race is active so driving past another venue never stutters mid-race
    if (!this.race) {
      for (const V of this.all()) {
        const d = Math.hypot(V.X[V.start] - me.x, V.Z[V.start] - me.z);
        let m = this.markers.get(V.id);
        if (d < 1100 && !m && G.tiles?.ground?.(V.X[V.start], V.Z[V.start]) != null) this.markers.set(V.id, m = this.makeGantry(V));
        else if (d > 1400 && m) this.dropGantry(V.id);
        if (m) m.userData.beam.visible = true;
      }
    } else {
      for (const m of this.markers.values()) m.userData.beam.visible = false;
    }
    // at a start, in a car, stopped: the race is offered
    this.offer = null;
    if (!this.race && car && !G.wanted?.level) {
      for (const V of this.all()) { if ((!V.mx || (car.model==='dirtbike' && G.motocross?.ready(V))) && Math.hypot(V.X[V.start] - car.x, V.Z[V.start] - car.z) < 22 && Math.abs(car.sp || 0) < 4) { this.offer = V; break; } }
    }
    if (G.input.consume('race')) { if (this.race) this.resetCar(); else if (this.offer) this.start(this.offer); else if (G.karting?.offer) G.karting.enter(); else if (car) G.hud.toast?.('Drive to a race start (the flags on the map, or the Races app)'); }
    const sdt = clampDt(dt, 0.05);
    if (this.race) this.tick(sdt);
    this.fx.flag.update(sdt);
    this.hud.update();
  }
  // ------------------------------------------------------------------ the streets to yourselves
  // A race clears the streets: the traffic goes, the police, ambulances, fire engines, buses and cabs are stood down
  // out of sight where they are (any 999 call ends), the people on the pavements are stashed (the officers on foot
  // with them), and nothing new turns up until it's over; then it all comes back. Parked cars stay put, except any
// standing on the racing line itself, which are put away for the race too (raceFeel.js clearAction). The sweep runs
// again every second while racing, so nothing that streams in with the town (a car park filling, a service van)
// gets onto the route either.
  clearStreets() {
    const G = this.G; if (this.cleared || !this.race) return;
    for (const c of [...(G.emergency?.calls || [])]) G.emergency.end(c, true);
    if (G.emergency) G.emergency.calls.length = 0;
    // (v1.2.9) the people on the pavements stay, watching it go by, as they would: only anyone on the racing line
    // itself (or crossing) is stashed (sweepStreets), and nobody steps off the kerb till it's over. Before, the
    // pavements were emptied too and the town looked deserted for the whole race
    // (v1.4.3) what's left about is the race's own choice (raceOptions, the Races app): no traffic and nobody on the
    // pavements by default, the town to yourselves; or light traffic (a handful of cars going about their business,
    // the rivals and you round them) and a few people about (a quarter of the usual, kept off the road)
    const O = this.opts = raceOptions();
    this.cleared = { hidden: [], peds: [] };
    G.traffic.hold = O.traffic !== 'light'; G.traffic.raceCap = O.traffic === 'light' ? this.race.racers.length + LIGHT_TRAFFIC : null;
    G.peds.noCross = true; G.peds.hold = O.people !== 'light'; G.peds.raceScale = O.people === 'light' ? 0.25 : null;
    this.sweepStreets();
  }
  sweepStreets() {
    const G = this.G, C = this.cleared, R = this.race; if (!C || !R) return;
    const keep = new Set(R.racers.map(r => r.v)), V = R.V, L = V._li ||= lineIndex(V);
    let removed = 0;
    // (v1.4.3 light traffic: the nearest few moving cars stay, the rest go; anything stopped on the line goes too)
    const O = this.opts || {}, me = R.me?.v, spare = new Set();
    if (O.traffic === 'light' && me) G.traffic.list.filter(o => o.kind === 'traffic' && !o.parked && !o.crashed && !o.brokenDown && !keep.has(o))
      .sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)).slice(0, LIGHT_TRAFFIC).forEach(o => spare.add(o));
    for (const o of [...G.traffic.list]) {
      const act = spare.has(o) ? 'keep' : clearAction(o, keep, o.parked && onLine(V, L, o.x, o.z, 1.2));
      if (act === 'remove') { G.traffic.remove(o); removed++; }
      else if (act === 'hide') { o.hidden = true; o.raceHidden = true; C.hidden.push(o); }
    }
    const PL = G.peds.list;
    const allPeds = O.people !== 'light';   // (v1.4.3: nobody about unless the race asked for a few)
    for (let i = PL.length - 1; i >= 0; i--) { const p = PL[i]; if (allPeds || p.mode === 'cross' || p.mode === 'waitCross' || onLine(V, L, p.x, p.z, 0.4)) { PL.splice(i, 1); C.peds.push(p); } }
    return removed;
  }
  restoreStreets() {
    const G = this.G, C = this.cleared; if (!C) return;
    // (v1.2.9) what was put away comes back without popping up in front of you at the finish: a car in sight eases
    // in (vehicles.js _fade), and someone stashed mid-crossing who'd be in sight isn't put back at all (the
    // pavements fill again out of view as they always do)
    const ci = G.camInfo, cam = G.camera?.position, seen = (x, y, z, r, d) => cam && Math.hypot(x - cam.x, z - cam.z) < d && ci?.visible?.(x, (y || 0) + 1, z, r);
    for (const o of C.hidden) if (!o.dead) { o.hidden = false; o.raceHidden = false; if (seen(o.x, o.y, o.z, 3, 220)) o._fade = 0; }
    for (const p of C.peds) if (!p.gone && !G.peds.list.includes(p) && !seen(p.x, p.y, p.z, 1, 90)) G.peds.list.push(p);
    G.traffic.hold = false; G.peds.hold = false; G.peds.noCross = false; G.traffic.raceCap = null; G.peds.raceScale = null;
    this.cleared = null;
  }
  // ------------------------------------------------------------------ straight to the start (the Races app)
  // you and your car (or, on foot, the car you picked) put on the grid and the lights begin; the race's streets are
  // streamed in first
  async quickStart(id, model) {
    const G = this.G, V = this.find(id), B = G.brothers, me = B.me; if (!V) return;
    if (this.race) this.end('abandoned');
    if (G.wanted?.level) { G.hud.toast('Lose the police first'); return; }
    if (me.inside != null) { G.hud.toast('Go outside first'); return; }
    let car = B.vehicleOf(me);
    if(V.mx && car && car.model!=='dirtbike'){G.hud.toast('Bring a scrambler or start on foot');return;}
    if (!car || car.def.wheels === 2 && !/dirtbike|motorcycle/.test(car.model)) {
      // on foot: the car you chose (or the one you came in), brought to the start
      const pick = V.mx ? 'dirtbike' : model && MODELS[model] ? model : 'porsche911';
      car = G.traffic.add({ id: 'mine-' + Date.now(), kind: 'parked', model: pick, paint: PAINTS[Math.floor(Math.random() * PAINTS.length)], x: me.x, y: me.y, z: me.z, heading: me.heading, parked: true, free: true });
      car.parked = false; car.player = true; car.free = true; car.hidden = false; me.vehicle = car.id; G.carDyn.ph(car);
      G.audio?.engineStart?.(car);
      G.save?.markVehicle?.(car);
    }
    const slot = this.typeOf(V) === 'drag' ? V.grid[1] : V.mx ? V.grid[mxMe(V)] : V.grid[4] || V.grid[0];   // (your place on this grid: a drag grid has four)
    G.teleport(slot[0], slot[1], slot[2]);
    this.placeCar(car, slot[0], slot[1], slot[2]);
    B.cam.yaw = slot[2] + Math.PI;
    G.hud.toast(`${V.name}: get ready`, 2);
    // (the ground under the grid streamed in before the cars are put on it)
    const t0 = performance.now();
    // (and a motocross track's dirt laid over it: motocross.js builds it the frame its tiles are in)
    await new Promise(res => { const c = () => (!G._needGround && G.tiles.pending.size === 0 && (!V.mx || G.motocross?.ready(V))) || performance.now() - t0 > (V.mx ? 30000 : 12000) ? res() : setTimeout(c, 120); c(); });
    if (this.race || B.vehicleOf(me) !== car) return;
    this.placeCar(car, slot[0], slot[1], slot[2]);
    if(V.mx && !G.motocross?.ready(V)){G.hud.toast(`Ride to ${V.name}: it's still loading`);return;}
    this.start(V);
  }
  // ------------------------------------------------------------------ more events, Forza Horizon style
  // Made from the towns on the map with the same builder as your own races (raceTrack.js), two a frame:
  //   circuits     round each town's centre, 2 laps
  //   sprints      from each town to the nearest other, point to point
  //   drag races   a quarter mile (402 m) on the straightest wide road found on the sprints and circuits, standing
  //                start, three rivals
  //   time attack  you alone against the clock on a sprint or circuit: gold, silver and bronze times worked out
  //                from the line itself (what a quick car could do through its corners)
  genEvents() {
    const G = this.G; this.events ||= [];
    if (!this._evQ) {
      const D = (G.manifest?.districts || []).filter(d => !/hamlet|neighbourhood/.test(d.kind || '')).slice(0, 10), q = [];
      // (v0.96) a circuit is the best of six rings of waypoints round the town (three sizes, four or five points,
      // turned different ways), scored on running back down its own roads, about-turns and length (raceFeel.js
      // layoutScore), the way the built-in venues are found (tools/racing/build_races.mjs)
      const RINGS = [[360, 0, 4], [480, 0.4, 5], [620, 0.8, 4], [480, 1.2, 4], [360, 0.9, 5], [620, 0.2, 5]];
      D.forEach((d, i) => {
        q.push({ id: 'ev-' + slugId(d.name) + '-circuit', name: `${d.name} Circuit`, loop: true, laps: 2, prize: 1800,
          cands: RINGS.map(([rad, rot, k]) => Array.from({ length: k }, (_, j) => [d.x + Math.cos(j * 2 * Math.PI / k + i + rot) * rad, d.z + Math.sin(j * 2 * Math.PI / k + i + rot) * rad])) });
        let best = null, bd = 1e9; for (const e of D) { if (e === d) continue; const m = Math.hypot(e.x - d.x, e.z - d.z); if (m < bd && m > 1200) { bd = m; best = e; } }
        if (best && bd < 7500) q.push({ id: 'ev-' + slugId(d.name) + '-to-' + slugId(best.name), name: `${d.name} to ${best.name}`, loop: false, prize: 2200, wp: [[d.x, d.z], [best.x, best.z]] });
      });
      // (v0.96) A to B: a start and a finish a long way apart and no set route (racing.js p2p): coast to coast, west
      // to east and north to south, and runs between towns 3 to 9 km apart
      const B = COASTAL_BEACHES, by = f => [...B].sort((p, q) => f(p) - f(q));
      const W = by(b => b.x)[0], E = by(b => -b.x)[0], N = by(b => b.z)[0], S = by(b => -b.z)[0];
      if (W && E) q.push({ p2p: true, id: 'p2p-coast-to-coast', name: `Coast to Coast: ${W.name} to ${E.name}`, to: E.name, wp: [[W.x, W.z], [E.x, E.z]] });
      if (N && S && N !== S) q.push({ p2p: true, id: 'p2p-north-south', name: `North to South: ${N.name} to ${S.name}`, to: S.name, wp: [[N.x, N.z], [S.x, S.z]] });
      const pairs = [];
      for (const a of D) for (const b of D) { if (a === b) continue; const m = Math.hypot(a.x - b.x, a.z - b.z); if (m > 3000 && m < 9000) pairs.push({ a, b, m }); }
      pairs.sort((p, q) => q.m - p.m);
      const used = new Map(), runs = [];
      for (const pr of pairs) {
        if (runs.length >= 5) break;
        if ((used.get(pr.a) || 0) > 0 || (used.get(pr.b) || 0) > 1 || runs.some(r => r.a === pr.b && r.b === pr.a)) continue;
        runs.push(pr); used.set(pr.a, 1); used.set(pr.b, (used.get(pr.b) || 0) + 1);
      }
      for (const { a, b } of runs) q.push({ p2p: true, id: 'p2p-' + slugId(a.name) + '-' + slugId(b.name), name: `Run: ${a.name} to ${b.name}`, to: b.name, wp: [[a.x, a.z], [b.x, b.z]] });
      this._evQ = q;
    }
    for (let k = 0; k < 2 && this._evQ.length; k++) {
      const e = this._evQ[0];
      if (e.p2p) { this._evQ.shift(); const V = this.buildP2P(e); if (V) this.events.push(V); continue; }
      if (e.cands) {
        // one ring tried a frame; the best kept
        const wp = e.cands.shift(), r = buildRace(G.net, wp, { loop: true, laps: e.laps, name: e.name, id: e.id });
        if (r.venue && r.venue.length > 1500 && r.venue.loop) { const sc = layoutScore(r.venue.line, r.venue.length); if (!e.best || sc < e.best.sc) e.best = { sc, venue: r.venue }; }
        if (e.cands.length) continue;
        this._evQ.shift(); if (!e.best) continue;
        const v = e.best.venue; v.prize = e.prize; v.type = 'circuit'; v.custom = false; this.events.push(prepare(v)); continue;
      }
      this._evQ.shift();
      const r = buildRace(G.net, e.wp, { loop: e.loop, laps: e.laps || 2, name: e.name, id: e.id });
      if (r.venue && r.venue.length > 1200) { r.venue.prize = e.prize; r.venue.type = e.loop ? 'circuit' : 'sprint'; r.venue.custom = false; this.events.push(prepare(r.venue)); }
    }
    if (this._evQ.length) return;
    this._evDone = true;
    // drag strips: the straightest 402 m of wide road on everything built so far, well apart
    const strips = [];
    for (const V of [...this.venues, ...this.events]) {
      const step = 4, need = Math.round(402 / step) + 14;
      for (let i = 0; i + need < V.n; i += 6) {
        const a = i + 12, b = i + need - 1, cx = V.X[b] - V.X[a], cz = V.Z[b] - V.Z[a], L = Math.hypot(cx, cz);
        if (L < 395 || L > 420) continue;
        let dev = 0, narrow = 0; for (let j = i; j <= b; j++) { dev = Math.max(dev, Math.abs(((V.X[j] - V.X[a]) * cz - (V.Z[j] - V.Z[a]) * cx) / L)); if (V.HW[j] < 2.6) narrow++; }
        if (dev < 2.2 && narrow < 6) strips.push({ V, i, b, dev });
      }
    }
    strips.sort((p, q) => p.dev - q.dev);
    const drags = [];
    for (const st of strips) {
      if (drags.length >= 3) break;
      if (drags.some(d => Math.hypot(d.X[0] - st.V.X[st.i], d.Z[0] - st.V.Z[st.i]) < 1500)) continue;
      const line = []; for (let j = st.i; j <= st.b; j++) line.push([st.V.X[j], st.V.Y[j], st.V.Z[j], st.V.HW[j]]);
      const name = `Drag: ${(st.V.roads?.[0]) || st.V.name.replace(/ Circuit| to .*/, '')}`;
      const V = prepare({ id: 'drag-' + drags.length, name, kind: 'sprint', type: 'drag', laps: 1, prize: 1200, length: 402, roads: st.V.roads, start: 12, line, checkpoints: [line.length - 1], grid: dragGrid(line, 12) });
      drags.push(V);
    }
    this.events.push(...drags);
    // time attacks: a sprint and a circuit or two, alone against the clock
    const ta = [...this.venues.filter(v => !v.loop).slice(0, 2), ...this.events.filter(v => v.type === 'circuit').slice(0, 2)];
    for (const V of ta) this.events.push({ ...V, id: 'ta-' + V.id, name: `Time Attack: ${V.name}`, type: 'timeattack', prize: 0, medals: medalTimes(V) });
    // the starts on the map
    this.lightsDirty = true;
  }
  // (v0.96) an A to B: the start and the finish, and no set route. The rivals still need lines to drive, so three are
  // worked out: the router's quickest way, and the best way through a point off to each side of the straight line
  // between (kept when it's no more than 40% longer and mostly other roads); the rivals are shared between them, so
  // they go different ways and you can too. The sat nav routes you to the finish and reroutes when you go your own way.
  buildP2P(e) {
    const G = this.G, main = this._mainNet ||= mainNetwork(G.net), drive = e2 => (G.net.flags[e2] & 16) && main[G.net.ea[e2]] && main[G.net.eb[e2]] && !/service|track|path|footway/.test(G.net.clsName(e2));
    // (the ends onto the nearest road on the main network: a beach can be a long way from one)
    e.wp = e.wp.map(([x, z]) => { const q = G.net.nearest(x, z, 2500, drive) || G.net.nearest(x, z, 6000, drive); return q ? [q.x, q.z] : [x, z]; });
    const r = buildRace(G.net, e.wp, { loop: false, name: e.name, id: e.id, maxLen: 60000, limit: 400000 });
    if (!r.venue || r.venue.length < 1500) return null;
    const v0 = r.venue; v0.type = 'p2p'; v0.custom = false; v0.checkpoints = [v0.line.length - 1];
    const V = prepare(v0), [x0, z0] = e.wp[0], [x1, z1] = e.wp[1];
    V.dest = { x: V.X[V.n - 1], z: V.Z[V.n - 1] }; V.destName = e.to || 'the finish';
    V.crow = Math.hypot(V.dest.x - V.X[V.start], V.dest.z - V.Z[V.start]);
    V.prize = e.prize || Math.round((800 + V.crow * 0.35) / 100) * 100;
    V.alts = [];
    const L = V._li ||= lineIndex(V), px = -(z1 - z0), pz = x1 - x0, pl = Math.hypot(px, pz) || 1;
    for (const side of [1, -1]) {
      const mx = (x0 + x1) / 2 + px / pl * side * 0.22 * V.crow, mz = (z0 + z1) / 2 + pz / pl * side * 0.22 * V.crow;
      const ra = buildRace(G.net, [e.wp[0], [mx, mz], e.wp[1]], { loop: false, name: e.name, id: e.id + '-alt' + side, maxLen: 60000, limit: 400000 });
      if (!ra.venue || ra.venue.length > V.total * 1.4) continue;
      ra.venue.checkpoints = [ra.venue.line.length - 1];
      const A = prepare(ra.venue);
      let shared = 0; for (let i = 0; i < A.n; i += 3) if (onLine(V, L, A.X[i], A.Z[i], 2)) shared++;
      if (shared / Math.ceil(A.n / 3) < 0.75) V.alts.push(A);
    }
    return V;
  }
  // how far a racer has still to go in an A to B (yours by the sat nav's route, the rivals' along their own lines)
  remain(r) {
    const V = this.race?.V || r.V; if (!V?.dest) return 0;
    if (r.player) {
      // the shortest of: the sat nav's way (the quickest, which can be the longer road), and each of the rivals' ways
      // on from the nearest point of it (and the way over to it), never less than as the crow flies
      const nav = this.G.hud?.nav, x = r.v.x, z = r.v.z, straight = Math.hypot(x - V.dest.x, z - V.dest.z);
      let best = nav?.route && nav.pin ? nav.route.length - nav.progress : straight * 1.4;
      const lines = [V, ...(V.alts || [])]; r.li ||= lines.map(() => 0); r.liT ||= 0;
      const now = performance.now(), wide = now - r.liT > 1000; if (wide) r.liT = now;
      lines.forEach((L, k) => {
        let loc = locate(L, r.li[k], x, z, 60);
        if (loc.d > 60 && wide) { let bi = 0, bd = 1e18; for (let j = 0; j < L.n; j += 4) { const d = (L.X[j] - x) ** 2 + (L.Z[j] - z) ** 2; if (d < bd) { bd = d; bi = j; } } loc = locate(L, Math.max(0, bi - 6), x, z, 14); }
        r.li[k] = loc.i; best = Math.min(best, L.S[L.n - 1] - L.S[loc.i] + loc.d * 1.3);
      });
      return Math.max(straight, best);
    }
    const RV = r.line || V; return Math.max(0, RV.S[RV.n - 1] - RV.S[r.i]) + Math.hypot(RV.X[RV.n - 1] - V.dest.x, RV.Z[RV.n - 1] - V.dest.z);
  }
  // how far on a racer is, for the places and the catch-up (metres; an A to B by how little is left to go)
  prog(r) { const V = this.race.V; return V.type === 'p2p' ? (V.total + 400) - this.remain(r) : progress(V, r); }
  // ------------------------------------------------------------------ your own races
  loadCustom() {
    const me = this.G.brothers.me; this.custom = [];
    for (const c of me.customRaces || []) {
      if (c.p2p) { const V = this.customP2P(c); if (V) this.custom.push(V); continue; }
      const r = buildRace(this.G.net, c.wp, { loop: c.loop, laps: c.laps, name: c.name, id: c.id }); if (r.venue) this.custom.push(prepare(r.venue));
    }
  }
  // (v0.96) your own A to B: only its start and its finish count, any route between
  customP2P(c) {
    const a = c.wp[0], b = c.wp.at(-1), V = this.buildP2P({ id: c.id, name: c.name, wp: [[a[0], a[1]], [b[0], b[1]]], to: this.G.roadName?.(b[0], b[1]) || 'the finish' });
    if (V) { V.custom = true; V.prize = 0; V.wp = [[+a[0].toFixed(1), +a[1].toFixed(1)], [+b[0].toFixed(1), +b[1].toFixed(1)]]; }
    return V;
  }
  saveCustom(spec) {
    const G = this.G, me = G.brothers.me, list = me.customRaces ||= [];
    const r = spec.p2p ? (() => { const V = spec.wp.length >= 2 && this.customP2P(spec); return V ? { venue: V } : { error: "There's no way there by road" }; })() : buildRace(G.net, spec.wp, spec); if (r.error) return r;
    const old = list.findIndex(c => c.id === spec.id);
    const rec = spec.p2p ? { id: spec.id, name: spec.name, wp: r.venue.wp, p2p: true } : { id: spec.id, name: spec.name, wp: r.venue.wp, loop: r.venue.loop, laps: r.venue.laps };
    if (old >= 0) list[old] = rec; else list.push(rec);
    this.custom = this.custom.filter(v => v.id !== spec.id); const V = spec.p2p ? r.venue : prepare(r.venue); this.custom.push(V);
    this.dropGantry(V.id);
    G.save?.now?.();
    return { venue: V };
  }
  deleteCustom(id) {
    const G = this.G, me = G.brothers.me;
    me.customRaces = (me.customRaces || []).filter(c => c.id !== id); this.custom = this.custom.filter(v => v.id !== id);
    this.dropGantry(id);
    G.save?.now?.();
  }
  // setting one out on the Road Atlas: tap the streets in order (hud.js sends the taps here while this is open)
  openEditor() {
    const G = this.G, me = G.brothers.me, n = (me.customRaces || []).length + 1;
    this.editor = { wp: [], loop: false, p2p: false, laps: 2, name: `My race ${n}`, id: 'c' + Date.now().toString(36), preview: null, msg: 'Tap the start, then the way you want to go' };
    G.hud.toggleMap(true); G.hud.raceEditor?.(true);
  }
  editTap(x, z) {
    const E = this.editor; if (!E) return false;
    E.wp.push([x, z]); this.preview(); return true;
  }
  editUndo() { const E = this.editor; if (E?.wp.length) { E.wp.pop(); this.preview(); } }
  editLoop() { const E = this.editor; if (E) { E.loop = !E.loop; if (E.loop) E.p2p = false; this.preview(); } }
  editP2P() { const E = this.editor; if (E) { E.p2p = !E.p2p; if (E.p2p) E.loop = false; this.preview(); } }
  editLaps(d) { const E = this.editor; if (E) { E.laps = clamp(E.laps + d, 1, 9); this.preview(); } }
  preview() {
    const E = this.editor; E.preview = null;
    if (E.wp.length < 2) { E.msg = E.wp.length ? (E.p2p ? 'Now tap the finish' : 'Now tap where it goes next') : E.p2p ? 'Tap the start, then the finish' : 'Tap the start, then the way you want to go'; return; }
    if (E.p2p) {
      const V = this.customP2P(E); if (!V) { E.msg = "There's no way there by road"; return; }
      E.preview = V; E.msg = `A to B · ${(V.crow / 1000).toFixed(1)} km as the crow flies · any route you like (only the start and the finish count)`; return;
    }
    const r = buildRace(this.G.net, E.wp, E);
    if (r.error) { E.msg = r.error; return; }
    E.preview = r.venue; const V = r.venue;
    E.msg = `${V.loop ? `${E.laps} laps of ${(V.length / 1000).toFixed(1)} km` : `${(V.length / 1000).toFixed(1)} km sprint`}${V.roads.length ? ' · ' + V.roads.slice(0, 3).join(', ') : ''}`;
  }
  editCancel() { this.editor = null; this.G.hud.raceEditor?.(false); }
  editSave(race) {
    const G = this.G, E = this.editor; if (!E) return;
    const r = this.saveCustom(E); if (r.error) { E.msg = r.error; G.hud.toast(r.error); return; }
    this.editor = null; G.hud.raceEditor?.(false); G.hud.toggleMap(false);
    G.hud.toast(`${r.venue.name} saved · in the Races app`, 2.5);
    if (race) this.quickStart(r.venue.id);
  }
  // ------------------------------------------------------------------ a race
  start(V) {
    const G = this.G, me = G.brothers.me, car = G.brothers.vehicleOf(me); if (!car) return;
    clearStaleRemand(G);
    if(V.mx && (car.model!=='dirtbike'||!G.motocross?.ready(V))){G.hud.toast('Bring a scrambler to the start');return;}
    G.input.pressed.delete('nitro'); car.boost = 0;   // (v0.93: a fresh start, nothing left burning or queued)
    // (v1.7.13) rivals in cars like yours, at your pace (top speed, power to weight and grip, your tune included):
    // matchRivals. Before, only engine power was matched, from 78% to 155% of yours plus 70 kW, with a bonus for
    // anything sporty: a hatchback lined up against sports cars, and a tuned car's grip and top speed went uncounted
    const matched = matchRivals(car.model, car.tune), pick = matched.map(m => m.model), pickTune = matched.map(m => m.tune);
    // the grid: you third row, the rivals in the other places
    const MX=!!V.mx, nMX=V.riders||6; if(MX){pick.length=0;for(let k=0;k<nMX-1;k++)pick.push('dirtbike');}
    const K = V.kart;   // (v0.98: a kart race at one of the karting centres, karting.js: eight karts, you sixth on the grid)
    const GP = V.gp;    // (v1.7.16: the Grand Prix at Silverstone Circuit, circuit.js: eight F1 cars, you sixth on the grid)
    const type = this.typeOf(V), order = K || GP ? [0, 1, 2, 3, 4, 6, 7, 5] : MX ? [...Array(nMX).keys()] : type === 'timeattack' ? [4] : type === 'drag' ? [0, 1, 2, 3] : [0, 1, 2, 3, 5, 4], meK = K || GP ? 7 : MX ? mxMe(V) : type === 'timeattack' ? 0 : type === 'drag' ? 1 : 4, racers = [];
    if (K) { pick.length = 0; for (let k = 0; k < 8; k++) pick.push('kart'); }
    if (GP) { pick.length = 0; pickTune.length = 0; for (let k = 0; k < 8; k++) pick.push(k % 2 ? 'f1' : 'f1b'); }   // (v1.7.18: both of the owner's F1 cars, turn about)
    const nameBag = [...(GP ? GP_NAMES : NAMES)].sort(() => Math.random() - 0.5);
    // (v0.96) the slower drivers start nearer the front and the quick ones further back (shuffled a little), so they
    // have to come through the field: overtakes all race long, rival on rival, not a champion off into the distance
    const tiers = AI_SKILLS.map((t, i) => ({ t, k: -i + Math.random() * 2.2 })).sort((a, b) => a.k - b.k).map(x => x.t);
    const lines = V.type === 'p2p' ? [V, ...(V.alts || [])] : [V];
    if (G.net && !K && !MX && !GP) for (const L of lines) L.RX ||= roadExtents(G.net, L);
    for (const L of lines) racingLine(L);   // ((v1.7.5) the racing line, now, on the grid: on the whole road's width)
    // clear the traffic off the grid
    if (!K && !MX) for (const o of [...G.traffic.list]) if (!o.player && !o.persistent && !o.owner && !o.free && o.kind !== 'police' && Math.hypot(o.x - V.X[V.start], o.z - V.Z[V.start]) < 90) G.traffic.remove(o);
    for (let k = 0; k < order.length; k++) {
      const slot = V.grid[order[k]] || V.grid[0];
      if (k === meK) {
        this.placeCar(car, slot[0], slot[1], slot[2], K ? V.Y[slot[3]] : null);
        racers.push({ v: car, player: true, name: me.short || 'You', model: car.model, i: slot[3], lap: 0, cp: 0, done: null, tyre: GP ? 'M' : undefined });
        continue;
      }
      const mTune = pickTune.pop(), model = pick.pop(), v = G.traffic.add({ id: 'racer-' + (this.seq = (this.seq || 0) + 1), kind: 'racer', model, paint: GP ? F1_PAINTS[k % F1_PAINTS.length] : PAINTS[Math.floor(Math.random() * PAINTS.length)], x: slot[0], y: K ? V.Y[slot[3]] : G.tiles.ground(slot[0], slot[1]) ?? V.Y[V.start], z: slot[1], heading: slot[2], v: 0, sp: 0, persistent: true });
      v.driven = true; v.parked = false; v.racer = true; v.lights = !K;
      if(MX){v.skin=['mx_green','mx_redwhite','mx_scrambler','mx_yellow','mx_orange'][k%5];v.fuel=1;v.lights=false;}
      if (K) { v.livery = 1 + k; v.fuel = 1; if (car.tune === 'kartOut') v.tune = 'kartOut'; }   // (each kart its own colours)
      const nAI = racers.filter(x => !x.player).length, tier = type === 'drag' ? AI_SKILLS[nAI % 3] : tiers[nAI % tiers.length];
      // (v1.7.13) a rival slower than you on paper tuned up to your pace (matchRivals); else, as before, the top
      // tiers take a share of your garage tune
      if (mTune && !K && !MX) v.tune = mTune;
      else if (car.tune && typeof car.tune === 'object' && tier.tuneShare > 0) {
        v.tune = {
          engine: Math.round((car.tune.engine || 0) * tier.tuneShare),
          brakes: Math.round((car.tune.brakes || 0) * tier.tuneShare),
          suspension: Math.round((car.tune.suspension || 0) * tier.tuneShare),
          tyres: Math.round((car.tune.tyres || 0) * tier.tuneShare),
          exhaust: 0,
        };
      }
      this.placeCar(v, slot[0], slot[1], slot[2], K ? V.Y[slot[3]] : null);
      const jitter = (Math.random() - 0.5) * 0.02;
      // (v1.3.5) a rider's skill in the air (mxMotion.js: how true it lands, how often it whips): from its tier
      if (MX) v._mxSkill = clamp((tier.skill + jitter + 0.04 - 0.9) / 0.24, 0.25, 1);   // (v1.4.0: a step up on the dirt)
      // (and on the dirt it plans its braking a little gentler, so earlier: a bike in the air over whoops or a jump's
      // landing can't brake at all, and one that left it late arrives at the bend too fast)
      const line = lines[nAI % lines.length], i0 = line === V ? slot[3] : locate(line, 0, slot[0], slot[1], 60).i;
      racers.push({ v, player: false, name: nameBag[k], tyre: GP ? 'SMMHSMHS'[k % 8] : undefined, tier: tier.tier, model, i: i0, line: line === V ? null : line, lap: 0, cp: 0, done: null, grip: tier.grip + jitter, skill: tier.skill + jitter + (MX ? 0.04 : 0), brakeG: K ? tier.brakeG * 0.56 : MX ? tier.brakeG * 0.7 : tier.brakeG, nitroMin: K ? 9 : tier.nitroMin,
        aggr: tier.aggr ?? 0.6, slip: tier.slip ?? 0.01, formP: Math.random() * 6.28, formW: 2 * Math.PI / (40 + Math.random() * 30), pace: 1, lat: 0, latT: 0 });
    }
    this.race = { V, racers, me: racers.find(r => r.player), state: 'countdown', t: -4, cpT: 0, lapT: 0, best: null, splits: [], wrongT: 0, gripMe: params(car.model).mu * 1.08, px: car.x, pz: car.z, kart: !!K,
      full: !K };   // (v1.4.3 full: drawn at the open world's fidelity, as v1.4.0 did for motocross: app.js, perf.js, post.js, main.js, skybake.js)
    if (!K && !MX) this.clearStreets();   // (the streets to yourselves: everything else stood down until it's over)
    this.fx.prepare(V);
    this.fx.hide();
    if (!K && !MX && !GP) this.dress.build(V);
    // (v1.4.3) a crowd at the start/finish and a couple of checkpoints, cheering the cars by (raceDress.js buildCrowd)
    // (v1.6.3: not any more: a hundred-odd people stood at the start line cost the race its frame rate, and got in the way)
    this.crowd = null;
    this.hud.reset();
    this.hud.el.classList.toggle('kart', !!K);
    this.hud.order = null;
    this.hud.el.classList.toggle('solo', type === 'timeattack');
    if (type === 'p2p') G.hud.toast?.(`${V.name} · no set route: any roads you like, first to ${V.destName} wins · ${(V.crow / 1000).toFixed(1)} km as the crow flies · prize £${V.prize}`, 5); else
    if(MX)G.hud.toast?.(`${V.name} · ${V.laps} laps · six riders · watch the lights`,4);else
    if (K) G.hud.toast?.(`${V.name} · ${V.laps} laps of ${Math.round(V.total)} m · eight karts · watch the lights`, 4); else
    G.hud.toast?.(type === 'timeattack' ? `${V.name} · gold ${fmt(V.medals.gold)} · silver ${fmt(V.medals.silver)} · bronze ${fmt(V.medals.bronze)}` : type === 'drag' ? `${V.name} · a quarter mile, standing start · prize £${V.prize}` : `${V.name} · ${V.kind === 'circuit' ? V.laps + ' laps of ' + (V.total / 1000).toFixed(1) + ' km' : (V.total / 1000).toFixed(1) + ' km'} · prize £${V.prize}`, 4);
  }
  // (v0.97) a street race (streetRace.js): you and a car out of the traffic, rolling, from where you both are to a
  // finish picked up the road. Nothing's cleared: the traffic, the buses and the people on the pavements carry on
  // round you. No grid and no lights (the challenge counted you in); an A to B, any roads you like, sat nav to the flag.
  startStreet(V, rv, { name = 'Rival', skill = 1 } = {}) {
    const G = this.G, me = G.brothers.me, car = G.brothers.vehicleOf(me); if (!car || this.race) return false;
    if (G.net) V.RX ||= roadExtents(G.net, V);
    V.noLine = true;   // ((v1.7.5) in the traffic: no swinging out over the other side of the road for a racing line)
    const tier = AI_SKILLS[Math.min(AI_SKILLS.length - 1, skill)];
    Object.assign(rv, { driven: true, parked: false, racer: true, lights: true, persistent: true, fullBeam: false });
    const mine = { v: car, player: true, name: me.short || 'You', model: car.model, i: locate(V, 0, car.x, car.z, 80).i, lap: 0, cp: 0, done: null };
    const them = { v: rv, player: false, keep: true, name, tier: tier.tier, model: rv.model, i: locate(V, 0, rv.x, rv.z, 80).i, line: null, lap: 0, cp: 0, done: null,
      grip: tier.grip, skill: tier.skill, brakeG: tier.brakeG, nitroMin: tier.nitroMin, aggr: tier.aggr ?? 0.6, slip: tier.slip ?? 0.01, formP: Math.random() * 6.28, formW: 0.12, pace: 1, lat: 0, latT: 0, nitro: 0.5 };
    G.input.pressed.delete('nitro');
    this.race = { V, racers: [mine, them], me: mine, state: 'racing', street: true, t: 0, cpT: 0, lapT: 0, best: null, splits: [], wrongT: 0, gripMe: params(car.model).mu * 1.08, px: car.x, pz: car.z };
    this.fx.prepare(V);
    this.hud.reset();
    this.hud.feed = []; this.hud.passQ = new Map(); this.hud.order = null; this.hud.el.classList.remove('solo');
    G.audio?.raceGo?.(); G.haptics?.rumble?.(0.5, 0.5, 220);
    this.navNext();
    return true;
  }
  placeCar(v, x, z, hd, yRef = null) {
    const G = this.G, ph = G.carDyn.ph(v);
    v.x = x; v.z = z; v.heading = hd; v.sp = 0; v.v = 0; ph.vx = ph.vz = ph.w = 0; ph.steer = 0; ph.gear = 1;
    // (yRef: the level wanted, where there's more than one: a kart track's bridge over its own lower part)
    if(v.model==='dirtbike'){v._mx=null;v.pitch=0;v.roll=0;}
    const y = G.motocross?.heightAt(x,z) ?? (yRef != null ? G.tiles.ground(x, z, yRef + 0.3) : G.tiles.ground(x, z)); if (y != null) v.y = y;
    if (v.player) { const me = G.brothers.me; me.x = x; me.z = z; me.heading = hd; }
  }
  tick(dt) {
    dt = clampDt(dt, 0.05);
    if (dt <= 0) return;
    const G = this.G, R = this.race, V = R.V;
    R.t += dt;
    this.fx.update(dt, R);
    // the lights: three beeps and GO (the bite alarm's real recording, higher for GO); everyone held on the line
    if (R.state === 'countdown') {
      // (v0.93) a nitro press only counts once the race is on: one queued before (B or Circle while driving to the
      // line, or during the lights) used to go off the moment it turned green
      G.input.pressed.delete('nitro');
      const n = Math.ceil(-R.t);
      if (n !== R.shown && n >= 0 && n <= 3) { R.shown = n; if (n > 0) { G.audio?.fishShot?.('beep', G.camera.position.x, G.camera.position.y, G.camera.position.z, 0.7, 1); G.haptics?.rumble?.(0.15, 0.25, 80); } }
      for (const r of R.racers) { const ph = G.carDyn.ph(r.v); ph.vx = ph.vz = ph.w = 0; if (!r.player) G.carDyn.drive(r.v, dt, { throttle: 0, brake: 1, steer: 0, handbrake: true, assists: 1 }); }
      if (R.t >= 0) { R.state = 'racing'; R.t = 0; R.px = R.me.v.x; R.pz = R.me.v.z; G.audio?.fishShot?.('beep', G.camera.position.x, G.camera.position.y, G.camera.position.z, 0.9, 1.6); G.audio?.raceGo?.(); G.haptics?.rumble?.(0.5, 0.5, 220); this.fx.flag.wave('green'); this.navNext(); }
      return;
    }
    const others = G.traffic.list;
    // slipstream and nitro for everyone in the race: the meter fills slowly, faster tucked in behind another car;
    // a burst burns the lot (about four seconds when full) at half as much power again
    for (const r of R.racers) {
      const v = r.v, fx = Math.cos(v.heading), fz = Math.sin(v.heading), sp = Math.abs(v.sp || 0);
      // (the wake: 4 to 24 m behind a car, wider further back, raceFeel.js draftFactor; in it, up to 30% less drag,
      // carPhysics.js, which is the tow you feel, and the nitro fills faster)
      let draft = 0, from = null;
      if (sp > 18) for (const o of others) {
        if (o === v || o.hidden) continue; const dx = o.x - v.x, dz = o.z - v.z; if (dx * dx + dz * dz > 26 * 26) continue;
        const d = draftFactor(dx * fx + dz * fz, -dx * fz + dz * fx); if (d > draft) { draft = d; from = o; }
      }
      v.draft = (v.draft || 0) + (draft - (v.draft || 0)) * Math.min(1, dt * 3); v.draftFrom = draft > 0 ? from : v.draft > 0.05 ? v.draftFrom : null;
      // (v1.6.1) the slingshot (raceFeel.js slingOut): the tow charges it, pulling out alongside pays it out, a second
      // and a half of extra pull (carPhysics.js) easing off at the end
      const ch = r.towCh = v.draft > 0.35 ? Math.min(1, (r.towCh || 0) + dt * 0.6) : Math.max(0, (r.towCh || 0) - dt * 0.35);
      if (v.draft > 0.35) r.towFrom = v.draftFrom;
      else if (r.towFrom && v.draft < 0.15) {
        const o = r.towFrom, dx = o.x - v.x, dz = o.z - v.z, k = R.kart || V.mx || o.hidden ? 0 : slingOut(dx * fx + dz * fz, -dx * fz + dz * fx, ch);
        r.towFrom = null;
        if (k > 0) { v.sling = k; v.slingT = SLING_T; r.towCh = 0; if (r.player) G.haptics?.rumble?.(0.35, 0.55, 160); }
      }
      if (v.slingT > 0) v.slingT = Math.max(0, v.slingT - dt); else v.sling = 0;
      if (r.player) {
        const inTow = v.draft > 0.35;
        if (inTow && !r.tow) G.haptics?.rumble?.(0.1, 0.25, 90);
        r.tow = inTow; r.towT = inTow ? (r.towT || 0) + dt : 0;
      }
      // (v1.7.19) no nitro in an F1 car: DRS and the ERS instead (gpSystems)
      r.nitro = R.kart || V.mx || V.gp ? 0 : Math.min(1, (r.nitro ?? 0.35) + dt * ((r.player ? 0.018 : 0.025) + v.draft * 0.12));
      if (V.gp) this.gpSystems(R, r, dt, sp);
      if (r.boostT > 0) { r.boostT -= dt; v.boost = Math.min(1, (v.boost || 0) + dt * 4); } else v.boost = Math.max(0, (v.boost || 0) - dt * 3);
    }
    if (G.input.consume('nitro') && !R.kart && !V.mx) { if (V.gp) { if (R.me.drsAvail && !R.me.drsOpen) { R.me.drsOpen = true; G.haptics?.rumble?.(0.12, 0.3, 70); G.audio?.packUi?.('shift2', 0.3); } } else this.nitro(R.me); }
    const aiSteps = dt > 0.025 ? 2 : 1, aiDt = dt / aiSteps;
    const rk = R.ranked || R.racers, meP = this.prog(R.me);
    for (const r of R.racers) {
      if (r.player) continue;
      const RV = r.line || V;   // (an A to B's rival on its own way there)
      // a rival's nitro: deployed smartly on straights governed by skill tier
      if (R.t > 4 && !(r.boostT > 0) && r.nitro > (r.nitroMin ?? 0.5) && r.done == null && Math.abs(r.v.sp || 0) > 15 && RV.VMAX[idx(RV, r.i + 20)] > Math.abs(r.v.sp) * 1.18 && RV.VMAX[idx(RV, r.i + 10)] > Math.abs(r.v.sp) * 1.12) this.nitro(r);
      const v = r.v; if (v.dead || v.burnt || !G.traffic.byId.has(v.id)) { r.dnf = true; continue; }
      if (r.done != null) { G.carDyn.drive(v, dt, { throttle: 0, brake: 0.6, steer: 0, handbrake: false, assists: 1 }); G.carDyn.flush(v); continue; }
      // catch-up and lift: a little quicker when well behind you, a little slower when well ahead
      // (smooth and fair: at most 5% either way, raceFeel.js rubberBand, and never past what the corners allow)
      // (v0.96) and rival against rival: one dropped a long way by the car in front of it closes back up and races it,
      // and each driver's form comes and goes a little over a minute or so, so the order changes on its own
      const myP = this.prog(r), gap = myP - meP, pos = rk.indexOf(r), ahead = pos > 0 ? rk[pos - 1] : null;
      const form = 1 + 0.015 * Math.sin(R.t * (r.formW || 0.1) + (r.formP || 0));
      v.aiPow = R.kart || V.mx ? 1 : aiPower(r.skill, gap); v.aiGrip = R.kart || V.mx ? 1 : aiGrip(r.skill, gap);
      r.pace = r.skill * Math.min(1.08, rubberBand(gap) * (ahead && !ahead.player ? packBand(this.prog(ahead) - myP) : 1)) * form;
      // far from you (where the ground may not be loaded yet): along the line at the pace the corners allow
      const far = Math.hypot(v.x - R.me.v.x, v.z - R.me.v.z) > (V.gp ? 330 : 500);   // ((v1.7.16) the Grand Prix: inside the near ring of tiles (400 m), out in the fields)
      if (far) {
        const PF = params(v.model), s0 = RV.VMAX[r.i] * Math.sqrt(PF.mu * r.grip) * r.pace, prevF = r.i, sp = Math.min(s0 * Math.sqrt(aeroGrip(PF, s0)), PF.vmax * 0.97);
        let rem = (r.frac || 0) + sp * dt, seg = 1;
        for (let guard = 0; guard < 60; guard++) {
          const k = idx(RV, r.i + 1); if (k === r.i) { rem = 0; break; }
          seg = Math.hypot(RV.X[k] - RV.X[r.i], RV.Z[k] - RV.Z[r.i]) || 1;
          if (rem < seg) break;
          rem -= seg; r.i = k;
        }
        r.frac = rem;
        const j = idx(RV, r.i + 1), f = Math.min(1, rem / seg), hd = Math.atan2(RV.Z[j] - RV.Z[r.i], RV.X[j] - RV.X[r.i]), ph = G.carDyn.ph(v);
        v.x = RV.X[r.i] + (RV.X[j] - RV.X[r.i]) * f; v.z = RV.Z[r.i] + (RV.Z[j] - RV.Z[r.i]) * f; v.y = RV.Y[r.i] + 0.05; v.heading = hd; v.sp = sp; ph.vx = Math.cos(hd) * sp; ph.vz = Math.sin(hd) * sp; ph.w = 0;
        this.lapCheck(RV, r, prevF); continue;
      }
      let lastCtl = null, hit = 0;
      for (let st = 0; st < aiSteps; st++) {
        const prevI = r.i;
        lastCtl = racingDriver(RV, r, v, G.carDyn.ph(v), others, aiDt, G.tiles, G.breakables);
        G.carDyn.drive(v, aiDt, lastCtl);
        hit = Math.max(hit, G.carDyn.flush(v));
        this.lapCheck(RV, r, prevI);
      }
      if (hit > 3) G.audio?.crash?.(v.x, v.z, Math.min(1, hit / 12));
      if (lastCtl) { v.brake = lastCtl.brake > 0.1; v.steerVis = lastCtl.steer; }
      // well off the line (a crash, a wrong turn) or stuck for good: back on the road a little way back
      r.offT = r.off > (RV.HW[r.i] || 4) + 18 || r.unstuck > 3 ? (r.offT || 0) + dt : 0;
      if(V.mx)r.offT=r.off>(RV.HW[r.i]||4)+5||r.unstuck>2?(r.offT||0)+dt:0;
      if (R.kart) r.offT = r.off > (RV.HW[r.i] || 4) + 4 || r.unstuck > 2 || Math.abs((v.y || 0) - RV.Y[r.i]) > 2.2 ? (r.offT || 0) + dt : 0;   // (over a barrier, fallen off a deck)
      if (r.offT > 3) { const j = idx(RV, r.i - 4), a = idx(RV, j + 1); this.placeCar(v, RV.X[j], RV.Z[j], Math.atan2(RV.Z[a] - RV.Z[j], RV.X[a] - RV.X[j]), R.kart ? RV.Y[j] : null); r.offT = 0; r.unstuck = 0; r.i = j; }
    }
    // you: checkpoints in order, laps, the finish
    const me = R.me, car = me.v;
    if (!G.traffic.byId.has(car.id) || G.brothers.vehicleOf(G.brothers.me) !== car) { this.end('abandoned'); return; }
    const p2p = V.type === 'p2p';
    if (me.done == null && p2p) {
      // an A to B: anywhere you like, the finish within 20 m of its flag (crossed at any speed: the swept segment)
      const px = R.px ?? car.x, pz = R.pz ?? car.z; R.px = car.x; R.pz = car.z;
      const dx = car.x - px, dz = car.z - pz, L2 = dx * dx + dz * dz, t = L2 > 1e-6 ? clamp(((V.dest.x - px) * dx + (V.dest.z - pz) * dz) / L2, 0, 1) : 1;
      if (Math.hypot(px + dx * t - V.dest.x, pz + dz * t - V.dest.z) < 20) { me.done = R.t; me.cp = 1; this.finish(); return; }
      me.off = 0;
      R.navT = (R.navT || 0) - dt; if (R.navT <= 0) { R.navT = 1; if (!G.hud.nav?.pin) this.navNext(); }
    } else if (me.done == null) {
      const prev = me.i, loc = locate(V, me.i, car.x, car.z, 60); me.i = loc.i; me.off = loc.d;
      const px = R.px ?? car.x, pz = R.pz ?? car.z; R.px = car.x; R.pz = car.z;
      // Swept segment checkpoint test (prevPos -> currPos) so high-speed passes never miss a gate during a hitch
      if (V.mx ? crossedGate(V,V.checkpoints[me.cp],px,pz,car.x,car.z,1) && me.off < (V.HW[me.i]||4)+2 : checkSweptCheckpoint(V, me, px, pz, car.x, car.z)) {
        me.lastCpI = V.checkpoints[me.cp];
        me.cp++; R.cpT = 1.2; G.audio?.checkpoint?.(me.cp >= V.checkpoints.length);
        if (me.cp >= V.checkpoints.length) {
          me.cp = 0; me.lap++; R.splits.push(R.t - (R.lapStart || 0)); R.best = Math.min(R.best ?? 1e9, R.splits.at(-1)); R.lapStart = R.t;
          if (me.lap >= V.laps) { me.done = R.t; this.finish(); return; }
          G.hud.toast?.(me.lap === V.laps - 1 ? 'Final lap' : `Lap ${me.lap + 1}`, 1.6);
        }
        this.navNext();
      }
      void prev;
      // going the wrong way
      const a = idx(V, me.i - 1), b = idx(V, me.i + 1), lh = Math.atan2(V.Z[b] - V.Z[a], V.X[b] - V.X[a]);
      const wasWrong = R.wrongT > 1.2;
      R.wrongT = Math.abs(car.sp || 0) > 4 && Math.abs(wrap(car.heading - lh)) > 2.1 ? R.wrongT + dt : 0;
      if (R.wrongT > 1.2 && !wasWrong) G.audio?.packUi?.('wrongway', 0.45);   // (the warning's sound, v0.66)
    }
    R.cpT = Math.max(0, R.cpT - dt);
    R.sweepT = (R.sweepT || 0) - dt; if (R.sweepT <= 0 && !R.kart) { R.sweepT = 1; this.sweepStreets(); }
    // stuck (nosed into a wall, beached on a verge): the Reset button is offered
    me.stuckT = Math.abs(car.sp || 0) < 1 && (car.ph?.thr || 0) > 0.3 ? (me.stuckT || 0) + dt : 0;
    if (me.stuckT > 2.5 && !me.hinted) { me.hinted = true; G.hud.toast?.('Stuck? Reset car puts you back on the road', 2.5); }
    if (me.stuckT === 0) me.hinted = false;
    // places
    for (const r of R.racers) { if (r._fl !== r.lap) { r._fl = r.lap; r.far = false; } if (V.loop && r.i > V.n * 0.3 && r.i < V.n * 0.6) r.far = true; r._p = this.prog(r); }
    const ranked = R.racers.filter(r => !r.dnf).sort((a, b) => (a.done != null || b.done != null) ? (a.done ?? 1e9) - (b.done ?? 1e9) : b._p - a._p);
    R.place = ranked.indexOf(me) + 1; R.ranked = ranked;
    if (V.gp) this.gpTiming(R);
    // (v1.3.5) a motocross start: first into the first bend off the gate is the holeshot
    if (V.mx && !R.holeshot && me._p > 70) { R.holeshot = true; if (R.place === 1 && me.lap === 0) { G.hud.toast?.('HOLESHOT!', 2); G.haptics?.rumble?.(0.3, 0.5, 160); G.audio?.checkpoint?.(false); } }
    // you drove off and left it
    R.awayT = !p2p && me.off > (R.kart ? 60 : 250) ? (R.awayT || 0) + dt : 0;
    if (R.awayT > 12) this.end('abandoned');
  }
  // (v1.7.19) an F1 car's systems, as the real thing's (no nitro):
  //  * DRS: at each zone's detection line (circuitTrack.js) a car within a second of the car ahead (the timing loops'
  //    interval) is cleared to use it in that zone; from the second lap. In the zone it opens the rear wing's flap (a
  //    rival does it itself; you press DRS), about a fifth less drag, and the flap shuts on the brakes or at the zone's end
  //  * ERS: a battery that the brakes and lifting charge, spent automatically flat out on the straights for about an
  //    eighth more power (racing tick: v.ers; carPhysics) until it's empty
  gpSystems(R, r, dt, sp) {
    const C = R.V.gp, T = C.track, v = r.v; if (!T) return;
    const n = C.n, ci = (C.START + r.i) % n, prev = r._ci ?? ci; r._ci = ci;
    const moved = (ci - prev + n) % n;
    if (moved > 0 && moved < n / 2 && R.state === 'racing') for (const z of T.drs) {
      const d = (z.det - prev + n) % n; if (d === 0 || d > moved) continue;
      // the detection line: within a second of the car ahead, and not on the first lap
      const rk = R.ranked || R.racers, pos = rk.indexOf(r), ahead = pos > 0 ? rk[pos - 1] : null, gap = ahead ? this.gpGap(r, ahead) : null;
      (r.drsOk ||= {})[z.id] = r.lap >= 1 && r.done == null && gap != null && gap <= 1.0;
      if (r.player && r.drsOk[z.id]) this.G.hud?.toast?.('DRS available', 1.2);
    }
    const zone = T.drsAt(ci), brk = (v.ph?.brk || 0) > 0.1;
    r.drsAvail = zone >= 0 && !!r.drsOk?.[zone] && sp > 25 && r.done == null;
    if (!r.drsAvail || brk) { if (r.drsOpen && r.player) this.G.haptics?.rumble?.(0.06, 0.15, 40); r.drsOpen = false; if (zone < 0 && r.drsOk) for (const k in r.drsOk) if (+k !== zone && r.drsOk[k] && (T.drs[k].s1 - ci + n) % n > n / 2) r.drsOk[k] = false; }
    else if (!r.player && sp > 30) r.drsOpen = true;
    v.lowDrag = !!r.drsOpen;
    // the battery: charged under braking and off the throttle at speed, deployed flat out
    const thr = v.ph?.thr ?? 0;
    if (r.ers == null) r.ers = 1;
    if (R.state !== 'racing' || r.done != null) v.ers = 0;
    else if ((brk || thr < 0.15) && sp > 12) { r.ers = Math.min(1, r.ers + dt * (brk ? 0.16 : 0.05)); v.ers = 0; }
    else if (thr > 0.85 && sp > 22 && r.ers > 0.01) { r.ers = Math.max(0, r.ers - dt * 0.045); v.ers = 1; }
    else v.ers = 0;
    r.ersOn = v.ers > 0;
  }
  // (v1.7.19) the Grand Prix's timing, as the real thing's: 60 timing loops a lap, each car's time over each one kept, so
  // the gaps are real time (the interval to the car ahead at the last loop you both crossed), three sectors a lap
  // (purple: the fastest of anyone; green: your own best; yellow: slower), lap times, the fastest lap of the race,
  // and your live delta to your own best lap
  gpTiming(R) {
    const V = R.V, NT = GP_LOOPS, seg = V.total / NT, S3 = NT / 3, end = V.laps * NT;
    R.bestSec ||= [Infinity, Infinity, Infinity];
    for (const r of R.racers) {
      if (r.dnf) continue;
      const tp = r.tp ||= []; if (r.tpN == null) r.tpN = -1;
      const p1 = r._p ?? -1, p0 = r._pT0 ?? p1, t0 = r._tT0 ?? R.t; r._pT0 = p1; r._tT0 = R.t;
      const k = r.done != null ? end : Math.floor(p1 / seg);
      while (r.tpN < k && r.tpN < end) {
        // (the moment the loop was crossed, between this tick and the last: not rounded to the tick, which made
        // cars a few metres apart read +0.000)
        const j = ++r.tpN, f = p1 > p0 ? Math.max(0, Math.min(1, (j * seg - p0) / (p1 - p0))) : 1;
        tp[j] = j === end && r.done != null ? r.done : t0 + (R.t - t0) * f;
        if (j === 0 || j % S3) continue;
        const s = (j / S3 - 1) % 3, st = tp[j] - tp[j - S3], pb = r.pbSec ||= [Infinity, Infinity, Infinity], col = r.secCol ||= [null, null, null], sec = r.sec ||= [null, null, null];
        if (s === 0) { col[1] = col[2] = null; sec[1] = sec[2] = null; }
        sec[s] = st; col[s] = st < R.bestSec[s] ? 'purple' : st < pb[s] ? 'green' : 'yellow';
        if (st < pb[s]) pb[s] = st; if (st < R.bestSec[s]) R.bestSec[s] = st;
        if (s === 2) {
          const lt = tp[j] - tp[j - NT]; r.last = lt;
          if (lt < (r.bestLap ?? Infinity)) { r.bestLap = lt; if (r.player) r.bestRel = tp.slice(j - NT, j + 1).map(t => t - tp[j - NT]); }
          if (!R.fastest || lt < R.fastest.t) { R.fastest = { r, t: lt }; R.flSeq = (R.flSeq || 0) + 1; }
        }
      }
    }
    // the delta: where you are on this lap against the same loop on your best
    const me = R.me, j = me.tpN ?? -1;
    if (me.bestRel && j >= 0 && j < end) { const l0 = Math.floor(j / NT) * NT; me.delta = (me.tp[j] - me.tp[l0]) - me.bestRel[j - l0]; } else me.delta = null;
  }
  // the interval from r to the car ahead of it (seconds), at the last timing loop both crossed
  gpGap(r, ahead) {
    const j = Math.min(r.tpN ?? -1, ahead.tpN ?? -1); if (j < 0 || r.tp?.[j] == null || ahead.tp?.[j] == null) return null;
    return r.tp[j] - ahead.tp[j];
  }
  // a rival's lap: round past the line's end (circuits) or to the finish (sprints)
  lapCheck(V, r, prevI) {
    const R = this.race;
    // (a lap counts only once the far side of the circuit's been reached: the grid stands behind the line)
    if (V.loop) { if (r.i > V.n * 0.4 && r.i < V.n * 0.6) r.half = true; if (r.half && prevI > V.n * 0.8 && r.i < V.n * 0.2) { r.lap++; r.half = false; if (r.lap >= V.laps) r.done = R.t; } }
    else if (r.i >= V.n - 2) r.done = R.t;
  }
  navNext() {
    const R = this.race, V = R.V, i = V.checkpoints[R.me.cp];
    if (V.type === 'p2p') { this.G.hud.nav?.set?.({ x: V.dest.x, z: V.dest.z, name: `Finish · ${V.destName}` }); this.G.hud.nav?.update?.(this.G.brothers.me); return; }
    // (karting: no sat-nav to a checkpoint: it routes by the streets outside, and a pin means nothing on a track that
    // passes over itself; the driving line and the barriers show the way)
    if (V.kart || V.mx || V.gp) { if (this.G.hud.nav?.pin) this.G.hud.nav.set?.(null); return; }   // ((v1.7.19) nor at the Grand Prix)
    this.G.hud.nav?.set?.({ x: V.X[i], z: V.Z[i], name: R.me.cp === V.checkpoints.length - 1 && R.me.lap === V.laps - 1 ? 'Finish' : `Checkpoint ${R.me.cp + 1}` });
  }
  nitro(r) {
    if (this.race?.V?.mx || this.race?.V?.gp || !r || r.boostT > 0 || (r.nitro || 0) < 0.15 || this.race?.state !== 'racing') return;
    r.boostT = r.boostT0 = 0.6 + r.nitro * 3.6; r.nitro = 0;
    this.G.audio?.nitro?.(r.v, r.boostT, r.player);
    if (r.player) { this.G.haptics?.rumble?.(0.9, 0.6, 420); this.hud?.kick?.(this.hud.q?.(".rcNitro"), "fire"); }
  }
  resetCar() {
    const R = this.race; if (!R || R.state !== 'racing') return;
    // (back on the racing line where you are; well lost, at the last checkpoint you made. Rolling at a walking pace
    // the way the race goes)
    const V = R.V, me = R.me;
    if (V.type === 'p2p') {
      const G = this.G, car = me.v, q = G.net.nearest(car.x, car.z, 120, e => (G.net.flags[e] & 16) && !/service|track|path|footway/.test(G.net.clsName(e)));
      if (!q) return;
      const nxt = G.hud.nav?.route?.pts?.find(p => p.d > (G.hud.nav.progress || 0) + 25) || V.dest;
      const fwd = (nxt.x - q.x) * q.dx + (nxt.z - q.z) * q.dz >= 0, hd = Math.atan2(fwd ? q.dz : -q.dz, fwd ? q.dx : -q.dx);
      this.placeCar(car, q.x, q.z, hd); R.px = q.x; R.pz = q.z;
      const ph = G.carDyn.ph(car); ph.vx = Math.cos(hd) * 6; ph.vz = Math.sin(hd) * 6; car.dmgT = 0;
      if (G.brothers?.cam) G.brothers.cam.yaw = hd + Math.PI;
      G.hud.toast?.('Back on the road', 1); return;
    }
    const lost = (me.off || 0) > (V.HW[me.i] || 4) + 40 && me.lastCpI != null;
    const j = lost ? me.lastCpI : idx(V, me.i - 2), a = idx(V, j + 1), hd = Math.atan2(V.Z[a] - V.Z[j], V.X[a] - V.X[j]);
    this.placeCar(me.v, V.X[j], V.Z[j], hd, R.kart ? V.Y[j] : null); me.i = j; R.px = V.X[j]; R.pz = V.Z[j];
    const ph = this.G.carDyn.ph(me.v), roll = R.kart ? 3 : 6; ph.vx = Math.cos(hd) * roll; ph.vz = Math.sin(hd) * roll; me.v.dmgT = 0;
    if (this.G.brothers?.cam) this.G.brothers.cam.yaw = hd + Math.PI;
    this.G.hud.toast?.(lost ? 'Back to the last checkpoint' : R.kart ? 'Back on the track' : 'Back on the road', 1);
  }
  finish() {
    const G = this.G, R = this.race, V = R.V, me = G.brothers.me;
    if (V.gp) { for (const r of R.racers) r._p = this.prog(r); this.gpTiming(R); }   // (your last lap's loops and sectors)
    G.audio?.packUi?.('crowd', 0.5);
    // the rivals still running finish at their pace (estimated from where they are)
    for (const r of R.racers) if (r.done == null && !r.dnf) {
      const f = V.type === 'p2p' ? 1 - this.remain(r) / Math.max(1, (r.line || V).total) : progress(V, r) / (V.laps * V.total);
      r.done = R.t / clamp(f, 0.05, 0.999);
    }
    const ranked = R.racers.filter(r => !r.dnf).sort((a, b) => a.done - b.done), place = ranked.indexOf(R.me) + 1;
    const M = V.medals, medal = M ? (R.me.done <= M.gold ? 'gold' : R.me.done <= M.silver ? 'silver' : R.me.done <= M.bronze ? 'bronze' : null) : null;
    const prize = M ? ({ gold: 1500, silver: 800, bronze: 400 })[medal] || 0 : place === 1 ? V.prize : place === 2 ? Math.round(V.prize * 0.4) : place === 3 ? Math.round(V.prize * 0.2) : 0;
    if (prize) me.cash = (me.cash ?? 1500) + prize;
    const rec = ((me.races ||= {})[V.id] ||= { best: null, wins: 0, runs: 0 });
    rec.runs++; if (place === 1) rec.wins++;
    const newBest = rec.best == null || R.me.done < rec.best; if (newBest) rec.best = +R.me.done.toFixed(2);
    if (V.kart && R.best) { rec.lap = Math.min(rec.lap ?? 1e9, +R.best.toFixed(2)); V.kart.record = rec.lap; }
    G.save?.now?.();
    R.state = 'finished'; R.result = { place, prize, ranked, time: R.me.done, newBest, best: rec.best, medal, medals: M };
    this.fx.hide(); G.hud.nav?.set?.(null);
    G.audio?.raceFinish?.(place); this.fx.flag.wave('chequered');
    this.hud.results(R);
  }
  end(why) {
    const G = this.G, R = this.race; if (!R) return;
    for (const r of R.racers) { r.v.boost = 0; r.v.draft = 0; r.v.lowDrag = false; r.v.ers = 0; if (!r.player && !r.keep && G.traffic.byId.has(r.v.id)) G.traffic.retire(r.v); }   // (v1.2.9: once out of sight, not there at the line)
    this.fx.hide(); this.dress.clear(); this.crowd = null;
    this.restoreStreets();   // (everyone back)
    if (R.state !== 'finished') G.hud.nav?.set?.(null);
    if (why === 'abandoned') G.hud.toast?.('Race abandoned', 2);
    this.race = null; this.hud.close();
    if (R.kart && why !== 'again') G.karting?.leave();   // (v0.98: out of the kart and back by your car)
    if (R.V.gp && why !== 'again') R.V.gp.leave();       // (v1.7.16: out of the F1 car and back by your own, circuit.js)
  }
  again() {
    const R = this.race, V = R?.V; if (!V) return;
    // (a kart race again: the same kart, back on the grid)
    this.end(R.kart || V.gp ? 'again' : 'done');
    if (V.gp) { const car = R.me.v, slot = V.grid[5]; this.placeCar(car, slot[0], slot[1], slot[2]); if (this.G.brothers?.cam) this.G.brothers.cam.yaw = slot[2] + Math.PI; }
    if (R.kart) { const car = R.me.v, slot = V.grid[5]; this.placeCar(car, slot[0], slot[1], slot[2], V.Y[slot[3]]); if (this.G.brothers?.cam) this.G.brothers.cam.yaw = slot[2] + Math.PI; }
    this.start(V);
  }
  // (for automated runs: the racing driver's controls for a racer, yours included)
  ai(r = this.race?.me) { return r && racingDriver(this.race.V, r, r.v, this.G.carDyn.ph(r.v), this.G.traffic.list, 1 / 60, this.G.tiles); }
  // the Start / Reset button's text (hud.js)
  button() { return this.race ? (this.race.state === 'racing' ? (this.race.V.mx ? 'Reset bike' : this.race.kart ? 'Reset kart' : 'Reset car') : null) : this.offer ? (this.offer.mx?`Start ${this.offer.mxKind === 'speedway' ? 'speedway' : this.offer.mxKind === 'supercross' ? 'supercross' : 'scramble'} race`:'Start race') : this.G.karting?.offer ? `Race karts £${this.G.karting.offer.price}` : null; }
  // for the map: the starts, and while racing the line ahead
  starts() { return this.all().map(V => ({ id: V.id, x: V.X[V.start], z: V.Z[V.start], name: V.name, custom: !!V.custom })); }
}

const slugId = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// a drag grid: four cars in two rows of two behind the line at index `start`
function dragGrid(P, start) {
  const out = [];
  for (let k = 0; k < 4; k++) {
    const j = Math.max(0, start - 2 - Math.floor(k / 2) * 2), a = P[j], b = P[j + 1], hd = Math.atan2(b[2] - a[2], b[0] - a[0]), side = (k % 2 ? -1 : 1) * Math.min(1.8, Math.max(1, a[3] - 1));
    out.push([a[0] - Math.sin(hd) * side, a[2] + Math.cos(hd) * side, hd, j]);
  }
  return out;
}
// medal times for a time attack: the line driven at what its corners allow (and a quick car's acceleration), with
// a margin for gold, more for silver and bronze
function medalTimes(V) {
  let t = 0, v = 0; const laps = V.loop ? V.laps : 1;
  for (let lap = 0; lap < laps; lap++) for (let i = V.loop ? 0 : V.start; i < V.n - 1; i++) {
    const ds = V.S[i + 1] - V.S[i]; if (ds <= 0) continue;
    v = Math.min(V.VMAX[i] * 0.95, Math.sqrt(v * v + 2 * 5.5 * ds), 62); t += ds / Math.max(3, v);
  }
  return { gold: t * 1.1, silver: t * 1.22, bronze: t * 1.38 };
}
// the race on screen (www/hud.css #race), after the big open-world racers: an event card before the lights, glossy
// start lights over a big animated count (3, 2, 1, GO!), a slanted glass bar (place, lap, time, checkpoints with a
// progress bar), a split at each checkpoint, FINAL LAP, a flashing WRONG WAY, and a results card
// (v1.7.19) a driver's three letters on the tower: the surname's first three (the name's, if there's no surname)
const gpCode = name => { const w = String(name || '???').replace(/[^A-Za-z ]/g, '').trim().split(/\s+/); return (w[w.length - 1] || '???').slice(0, 3).toUpperCase(); };
const suf = n => (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
const q2 = m => m._arr || (m._arr = m.querySelector('.rcArr'));
class RaceHud {
  constructor(racing) {
    this.R = racing;
    const el = this.el = document.createElement('div'); el.id = 'race'; el.hidden = true;
    el.innerHTML = `<div class="rcBar">
        <div class="seg rcPos"><span><b>-</b><sup>th</sup></span><small>of 6</small></div>
        <div class="seg rcLapSeg"><span><em>LAP</em><b class="rcLap"></b></span></div>
        <div class="seg rcTimeSeg"><span><em>TIME</em><b class="rcTime"></b><small class="rcBest" hidden></small></span></div>
        <div class="seg rcCpSeg"><span><em class="rcCpLabel">CHECKPOINT</em><b class="rcCp"></b></span><i class="rcProg"><i></i></i></div>
        <button class="rcQuit" aria-label="Quit race">✕</button></div>
      <div class="rcPop" hidden><em></em><b></b></div>
      <div class="rcIntro" hidden><small></small><h2></h2><p></p></div>
      <div class="rcLights" hidden><span><i></i><i></i></span><span><i></i><i></i></span><span><i></i><i></i></span></div>
      <div class="rcCount" hidden><b></b><i class="rcBurst"></i></div>
      <div class="rcTow" hidden><b>SLIPSTREAM</b><i><i></i></i></div>
      <div class="rcMark" hidden><i class="rcArr"></i><b></b><small></small></div>
      <button class="rcNitro" aria-label="Nitro"><i></i><span>NITRO</span></button>
      <div class="rcWrong" hidden><i>‹‹</i>WRONG WAY<i>››</i></div><div class="rcResults" hidden></div>
      <ol class="rcTower" hidden></ol><div class="rcFeed"></div>
      <div class="gpTower" hidden><header><b>LAP <span class="gpLap"></span></b><small>INTERVAL</small></header><ol></ol></div>
      <div class="gpTime" hidden><div class="gpNow"><b class="gpCur"></b><em class="gpDelta"></em></div>
        <div class="gpSecs"><i><s>S1</s><u></u></i><i><s>S2</s><u></u></i><i><s>S3</s><u></u></i></div>
        <div class="gpLaps"><span>LAST <b class="gpLast">–</b></span><span>BEST <b class="gpBest">–</b></span></div></div>
      <div class="gpAero" hidden><b>DRS</b><span>OPEN</span></div>
      <div class="gpErs" hidden><em>ERS</em><i><i></i></i><span></span></div>
      <div class="gpFl" hidden><em>FASTEST LAP</em><i></i><span></span><b></b></div>`;
    document.body.append(el);
    el.querySelector('.rcQuit').onclick = () => confirmMissionBail(this.R.G, { title: 'Leave race?', body: 'Abandon the current race and return to free roam?' }, () => this.R.end('abandoned'));
    el.querySelector('.rcNitro').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.R.G.input.pressed.add('nitro'); });
    // Start race (at a start, in a car) / Reset car (in a race): the same as G or D-pad down
    const b = this.btn = document.createElement('button'); b.id = 'raceBtn'; b.hidden = true; b.setAttribute('aria-label', 'Race');
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.R.G.input.pressed.add('race'); });
    document.body.append(b);
    // (the elements looked up once; text, visibility and widths written only when they change: the bar is redrawn
    // every frame of a race, and a phone pays for every write with a style and layout pass, changed or not)
    const els = new Map(), was = new Map();
    this.q = sel => { let e = els.get(sel); if (!e) els.set(sel, e = el.querySelector(sel)); return e; };
    this.txt = (sel, v) => { const k = 't' + sel; if (was.get(k) !== v) { was.set(k, v); this.q(sel).textContent = v; } };
    this.hide = (sel, h) => { const e = this.q(sel); if (e.hidden !== h) e.hidden = h; };
    const styles = new WeakMap();
    this.css = (e, k, v) => { let m = styles.get(e); if (!m) styles.set(e, m = {}); if (m[k] !== v) { m[k] = v; if (k[0] === '-') e.style.setProperty(k, v); else e.style[k] = v; } };
  }
  // replay a CSS animation on an element (the count's pop, the pop-up's slide)
  kick(e, cls) { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }
  pop(label, value, kind = '') {
    const p = this.q('.rcPop'); p.querySelector('em').textContent = label; p.querySelector('b').textContent = value;
    p.className = 'rcPop ' + kind; p.hidden = false; this.kick(p, 'show'); clearTimeout(this._popT); this._popT = setTimeout(() => { p.hidden = true; }, 2200);
  }
  update() {
    const R = this.R.race, el = this.el, label = this.R.button();
    if (this.btn.hidden !== !label) this.btn.hidden = !label; if (label && this.btn.textContent !== label) this.btn.textContent = label;
    if (this.btn.classList.contains('reset') !== !!R) this.btn.classList.toggle('reset', !!R);
    // (body.racing: the rest of the HUD makes room for the road while a race is on, hud.css)
    if (document.body.classList.contains('racing') !== !!R) document.body.classList.toggle('racing', !!R);
    if (!R) { if (!el.hidden) el.hidden = true; this.count = null; this.lastCp = null; return; }
    const away = !this.R.G.hud.el('map').hidden; if (el.hidden !== away) el.hidden = away;   // (out of the way while the Road Atlas is open)
    const V = R.V, me = R.me, q = this.q;
    // ---- before the off: the event card, then the lights and the count
    const counting = R.state === 'countdown', n = counting ? Math.ceil(-R.t) : 0, intro = counting && n >= 4;
    const ib = q('.rcIntro');
    if (intro) {
      if (ib.hidden) { ib.querySelector('small').textContent = V.mx ? (V.label || 'MOTOCROSS') : V.kart ? 'APEX KARTING' : V.gp ? 'GRAND PRIX' : V.custom ? 'YOUR RACE' : 'STREET RACE'; ib.querySelector('h2').textContent = V.kart ? V.kart.name : V.name;
        ib.querySelector('p').textContent = V.mx ? `${V.laps} laps · ${Math.round(V.total)} m · ${R.racers.length} riders` : V.kart ? `${V.kart.indoor ? 'Indoor' : 'Outdoor'} · ${V.laps} laps · ${Math.round(V.total)} m · ${R.racers.length} karts` : V.gp ? `Silverstone · ${V.laps} laps · ${(V.total / 1000).toFixed(2)} km a lap · ${R.racers.length} F1 cars` : V.type === 'p2p' ? `A to B · any route you like · ${(V.crow / 1000).toFixed(1)} km as the crow flies · ${R.racers.length} cars` : `${V.loop ? 'Circuit · ' + V.laps + ' laps' : 'Sprint'} · ${(V.total / 1000).toFixed(1)} km · ${R.racers.length} cars`; ib.hidden = false; this.kick(ib, 'show'); }
    } else if (!ib.hidden) { ib.classList.add('out'); setTimeout(() => { ib.hidden = true; ib.classList.remove('out'); }, 350); }
    const lights = q('.rcLights'), showLights = (counting && !intro) || (R.state === 'racing' && R.t < 1.1);
    if (lights.hidden !== !showLights) lights.hidden = !showLights;
    const lOut = R.state === 'racing' && R.t > 0.6; if (lights.classList.contains('out') !== lOut) lights.classList.toggle('out', lOut);
    if (showLights) [...lights.children].forEach((l, k) => { const c = n === 0 ? 'go' : k < 4 - n ? 'red' : ''; if (l.className !== c) l.className = c; });
    const cnt = q('.rcCount'), shown = counting && !intro ? String(n) : R.state === 'racing' && R.t < 1.2 ? 'GO!' : null;
    if (shown !== this.count) {
      this.count = shown; cnt.hidden = !shown;
      if (shown) { cnt.querySelector('b').textContent = shown; cnt.classList.toggle('go', shown === 'GO!'); this.kick(cnt, 'pop'); }
    }
    // ---- the bar
    const place = R.place || 0;
    this.txt('.rcPos b', String(place || '-')); this.txt('.rcPos sup', place ? suf(place) : '');
    if (R.place && this.lastPlace && R.place > this.lastPlace && R.state === 'racing') this.R.G.audio?.packUi?.('poslost', 0.4);   // (dropped a place, v0.66)
    if (R.place && this.lastPlace && R.place !== this.lastPlace && R.state === 'racing') { el.classList.remove('up', 'down'); void el.offsetWidth; el.classList.add(R.place < this.lastPlace ? 'up' : 'down'); clearTimeout(this._pt); this._pt = setTimeout(() => el.classList.remove('up', 'down'), 900); }
    this.lastPlace = R.place;
    this.txt('.rcPos small', 'of ' + R.racers.filter(r => !r.dnf).length);
    this.hide('.rcLapSeg', !V.loop);
    this.txt('.rcLap', `${Math.min(V.laps, me.lap + 1)}/${V.laps}`);
    this.txt('.rcTime', fmt(Math.max(0, R.t)));
    const C = V.checkpoints.length, done = Math.min(C, me.cp + me.lap * C), all = C * (V.loop ? V.laps : 1);
    if (V.type === 'p2p') {
      // an A to B: what's left by the sat nav's way, and how far on you are
      const left = this.R.remain(me);
      this.txt('.rcCpLabel', 'TO GO'); this.txt('.rcCp', left < 1000 ? Math.round(left * 1.0936) + ' yd' : (left / 1609).toFixed(1) + ' mi');
      this.css(q('.rcProg > i'), 'width', (100 * clamp(1 - left / Math.max(1, V.total * 1.1), 0, 1)).toFixed(1) + '%');
    } else {
      this.txt('.rcCpLabel', 'CHECKPOINT');
      this.txt('.rcCp', `${Math.min(C, me.cp + 1)}/${C}`);
      this.css(q('.rcProg > i'), 'width', (100 * done / all).toFixed(1) + '%');
    }
    // ---- a lap: the lap time and FINAL LAP (v0.76: no per-checkpoint banner clutter)
    const key = me.lap * 1000 + me.cp;
    if (this.lastCp != null && key > this.lastCp && R.state === 'racing') {
      const lapDone = me.lap > Math.floor(this.lastCp / 1000);
      // (v0.90) every gate: its number and your split against the same gate on your best lap, small and quick
      const cpN = me.cp === 0 ? C : me.cp, at = R.t - (this.lapT0 || 0), bestAt = this.bestSplits?.[cpN];
      (this.curSplits ||= [])[cpN] = at;
      if (!lapDone) this.pop(`CHECKPOINT ${cpN}/${C}`, bestAt != null ? (at <= bestAt ? '−' : '+') + Math.abs(at - bestAt).toFixed(2) : fmt(Math.max(0, R.t)), bestAt != null ? (at <= bestAt ? 'cp ahead' : 'cp behind') : 'cp');
      if (lapDone) { const lt = at; if (this.bestLapT == null || lt < this.bestLapT) { this.bestLapT = lt; this.bestSplits = this.curSplits; } this.curSplits = []; }
      if (lapDone && me.lap < V.laps) {
        const lt = R.t - (this.lapT0 || 0); this.lapT0 = R.t;
        this.pop(me.lap === V.laps - 1 ? 'FINAL LAP' : `LAP ${me.lap + 1}/${V.laps}`, 'Lap ' + fmt(lt), me.lap === V.laps - 1 ? 'final' : '');
      }
    }
    if (this.lastCp == null || R.state !== 'racing') { this.lapT0 = 0; if (R.state !== 'racing') { this.curSplits = []; this.bestSplits = null; this.bestLapT = null; } }
    this.lastCp = key;
    this.hide('.rcWrong', !(R.wrongT > 1.2));
    // the tow: SLIPSTREAM and how deep in it you are (the meter), while you're in one
    // (v1.6.1) and SLINGSHOT while the tow's paying out, its bar running down
    const tw = q('.rcTow'), dr = R.state === 'racing' && Math.abs(me.v.sp || 0) > 15 ? (me.v.draft || 0) : 0, sl = R.state === 'racing' ? me.v.slingT || 0 : 0;
    if ((sl > 0) !== tw.classList.contains('sling')) { tw.classList.toggle('sling', sl > 0); this.txt('.rcTow b', sl > 0 ? 'SLINGSHOT' : 'SLIPSTREAM'); if (sl > 0) { tw.hidden = false; this.kick(tw, 'show'); } }
    if (sl > 0) this.css(q('.rcTow i > i'), 'width', (sl / SLING_T * 100).toFixed(0) + '%');
    else if (dr > 0.2) { if (tw.hidden) { tw.hidden = false; this.kick(tw, 'show'); } this.css(q('.rcTow i > i'), 'width', (Math.min(1, dr / 0.9) * 100).toFixed(0) + '%'); }
    else if (!tw.hidden && dr < 0.1) tw.hidden = true;
    // best lap so far (circuits)
    this.hide('.rcBest', !(V.loop && R.best != null)); if (V.loop && R.best != null) this.txt('.rcBest', 'BEST ' + fmt(R.best));
    const nb = q('.rcNitro');
    if (me.boostT > 0 && !this._burn) this.kick(nb, 'fire');
    this._burn = me.boostT > 0;
    this.css(nb, '--n', (V.gp ? (me.drsAvail || me.drsOpen ? 100 : 0) : (me.boostT > 0 ? me.boostT / (me.boostT0 || 1) : me.nitro ?? 0) * 100).toFixed(0) + '%');   // ((v1.7.19) the Grand Prix: the DRS button, lit when it may open)   // (burning: what's left in the bottle)
    const gp = !!V.gp;
    if (el.classList.contains('gp') !== gp) { el.classList.toggle('gp', gp); this.txt('.rcNitro span', gp ? 'DRS' : 'NITRO'); }
    if (gp) { if (!q('.rcMark').hidden) q('.rcMark').hidden = true; if (!q('.rcTower').hidden) q('.rcTower').hidden = true; this.gp(R); }
    else {
      this.hide('.gpTower', true); this.hide('.gpTime', true); this.hide('.gpAero', true); this.hide('.gpErs', true); this.hide('.gpFl', true);
      this.marker(R); this.standings(R);
    }
    const ready = V.gp ? !!me.drsAvail && !me.drsOpen : (me.nitro || 0) >= 0.15 && !(me.boostT > 0), burn = V.gp ? !!me.drsOpen : me.boostT > 0;
    if (nb.classList.contains('ready') !== ready) nb.classList.toggle('ready', ready);
    if (nb.classList.contains('burn') !== burn) nb.classList.toggle('burn', burn);
    if (nb.hidden !== (R.state !== 'racing' || !!V.mx)) nb.hidden = R.state !== 'racing' || !!V.mx;
  }
  // (v0.90) the next gate on screen: a marker over it with its number and how far, pinned to the edge of the view with
  // an arrow when it's off to the side or behind you, so you always know where the line goes
  marker(R) {
    const m = this.q('.rcMark'), G = this.R.G, me = R.me, V = R.V;
    const show = R.state === 'racing' && me.done == null && this.R.G.hud.el('map').hidden;
    if (!show) { if (!m.hidden) m.hidden = true; return; }
    const i = V.checkpoints[me.cp], car = me.v, gy = (V._gy?.[i] ?? V.Y[i]) || 0;
    const d = Math.hypot(V.X[i] - car.x, V.Z[i] - car.z);
    const p = (this._mp ||= new THREE.Vector3()).set(V.X[i], gy + 7.5, V.Z[i]).project(G.camera);
    const behind = p.z > 1; let x = behind ? -p.x : p.x, y = behind ? -1 : p.y;
    const off = behind || Math.abs(x) > 0.9 || Math.abs(y) > 0.82;
    if (off) { const k = Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.82, 1e-3); x /= k; y /= k; }
    const W = innerWidth, H = innerHeight, sx = (x * 0.5 + 0.5) * W, sy = (0.5 - y * 0.5) * H;
    if (m.hidden) m.hidden = false;
    const last = me.cp === V.checkpoints.length - 1 && me.lap === V.laps - 1;
    this.txt('.rcMark b', last ? 'FINISH' : String(me.lap * V.checkpoints.length + me.cp + 1));
    this.txt('.rcMark small', d < 1000 ? Math.round(d * 1.0936) + ' yd' : (d / 1609).toFixed(1) + ' mi');
    this.css(m, 'transform', `translate(${sx.toFixed(0)}px, ${sy.toFixed(0)}px) translate(-50%, -100%) scale(${(off ? 0.85 : Math.max(0.75, Math.min(1.15, 1.25 - d / 400))).toFixed(2)})`);
    const ang = off ? Math.atan2(x, y) * 180 / Math.PI : 180;   // (the arrow drawn pointing up: towards the gate when it's off the view, down onto it when it's on)
    this.css(q2(m), 'transform', `rotate(${ang.toFixed(0)}deg)`);
    if (m.classList.contains('off') !== off) m.classList.toggle('off', off);
    if (m.classList.contains('fin') !== last) m.classList.toggle('fin', last);
    const near = d < 40; if (m.classList.contains('near') !== near) m.classList.toggle('near', near);
  }
  // (v1.7.19) the Grand Prix's screen, as a broadcast's: the timing tower (place, team colour, three-letter code, the
  // interval to the car ahead in real time, the tyre), your lap time and live delta, the three sectors in colour, your
  // last and best laps, the DRS light (available / open), the ERS battery, and FASTEST LAP when someone sets one
  gp(R) {
    const q = this.q, me = R.me, V = R.V, show = (R.state === 'racing' || R.state === 'countdown') && this.R.G.hud.el('map').hidden;
    this.hide('.gpTower', !show); this.hide('.gpTime', !(show && R.state === 'racing'));
    const drs = show && R.state === 'racing' && (me.drsAvail || me.drsOpen), ae = q('.gpAero');
    this.hide('.gpAero', !drs);
    if (drs) { const c = me.drsOpen ? 'open' : 'avail'; if (ae.dataset.s !== c) { ae.dataset.s = c; ae.className = 'gpAero ' + c; this.txt('.gpAero span', me.drsOpen ? 'OPEN' : 'AVAILABLE'); } }
    this.hide('.gpErs', !(show && R.state === 'racing'));
    if (me.ers != null) { this.css(q('.gpErs > i > i'), 'width', (me.ers * 100).toFixed(0) + '%'); this.txt('.gpErs span', me.ersOn ? 'DEPLOY' : (me.v.ph?.brk || 0) > 0.1 || (me.v.ph?.thr ?? 1) < 0.15 ? 'HARVEST' : ''); const ec = q('.gpErs'), on = !!me.ersOn; if (ec.classList.contains('on') !== on) ec.classList.toggle('on', on); }
    if (!show) return;
    this.txt('.gpLap', `${Math.min(V.laps, me.lap + 1)}/${V.laps}`);
    // your lap: the time since you last crossed the line, the delta
    const NT = GP_LOOPS, j = me.tpN ?? -1, l0 = j >= 0 ? Math.floor(Math.min(j, V.laps * NT - 1) / NT) * NT : -1;
    const cur = me.done != null ? (me.last ?? 0) : l0 >= 0 && me.tp?.[l0] != null ? R.t - me.tp[l0] : Math.max(0, R.t);
    this.txt('.gpCur', fmt(cur));
    const dl = me.delta, de = q('.gpDelta');
    this.txt('.gpDelta', dl == null ? '' : (dl <= 0 ? '−' : '+') + Math.abs(dl).toFixed(3));
    const dc = dl == null ? '' : dl <= 0 ? 'up' : 'down'; if (de.className !== 'gpDelta ' + dc) de.className = 'gpDelta ' + dc;
    const secs = q('.gpSecs').children;
    for (let k = 0; k < 3; k++) {
      const c = me.secCol?.[k] || '', e = secs[k]; if (e.className !== c) e.className = c;
      const t = me.sec?.[k]; const tx = t != null ? t.toFixed(3) : ''; const u = e.lastChild; if (u.textContent !== tx) u.textContent = tx;
    }
    this.txt('.gpLast', me.last != null ? fmt(me.last) : '–'); this.txt('.gpBest', me.bestLap != null ? fmt(me.bestLap) : '–');
    // FASTEST LAP: once, when it's set (not the first laps' before everyone's done one)
    if (R.flSeq && R.flSeq !== this._fl && R.fastest) {
      this._fl = R.flSeq; const f = R.fastest, b = q('.gpFl');
      if (f.r.lap >= 1 || f.r.player) {
        b.querySelector('span').textContent = f.r.player ? 'YOU' : f.r.name.toUpperCase(); b.querySelector('b').textContent = fmt(f.t);
        b.querySelector('i').style.background = '#' + ((f.r.v.paint ?? 0xffffff) >>> 0).toString(16).padStart(6, '0').slice(-6);
        b.hidden = false; this.kick(b, 'show'); clearTimeout(this._flT); this._flT = setTimeout(() => { b.hidden = true; }, 3800);
        if (f.r.player) this.R.G.audio?.checkpoint?.(true);
      }
    }
    // the tower, four times a second
    const now = performance.now(); if (now - (this._gtT || 0) < 250) return; this._gtT = now;
    const rk = (R.ranked || R.racers).filter(r => !r.dnf);
    const hex = n => '#' + ((n ?? 0xffffff) >>> 0).toString(16).padStart(6, '0').slice(-6);
    const html = rk.map((r, k) => {
      let g = '';
      if (k === 0) g = R.state === 'racing' ? 'LEADER' : '';
      else if (r.done != null) g = rk[0].done != null && r.done != null ? '+' + (r.done - rk[0].done).toFixed(3) : 'FIN';
      else { const s2 = this.R.gpGap(r, rk[k - 1]); g = s2 == null ? '' : '+' + Math.max(0, s2).toFixed(s2 < 10 ? 3 : 1); }
      const fl = R.fastest?.r === r ? ' fl' : '', code = r.player ? 'YOU' : gpCode(r.name);
      return `<li class="${r.player ? 'me' : ''}${fl}"><em>${k + 1}</em><i style="background:${hex(r.v.paint)}"></i><span>${code}</span><b>${g}</b><u class="t${r.tyre || 'M'}">${r.tyre || 'M'}</u></li>`;
    }).join('');
    if (this._gtH !== html) { this._gtH = html; q('.gpTower ol').innerHTML = html; }
  }
  // (v0.96) the field: a standings tower down the left (place, paint, name, the gap to you in seconds)
  standings(R) {
    const T = this.q('.rcTower'), F = this.q('.rcFeed'), show = (R.state === 'racing' || R.state === 'countdown') && R.V.type !== 'timeattack' && this.R.G.hud.el('map').hidden;
    if (T.hidden !== !show) T.hidden = !show;
    if (!show) { if (F.firstChild) F.textContent = ''; return; }
    const now = performance.now(); if (now - (this._twT || 0) < 250) return; this._twT = now;
    const rk = (R.ranked || R.racers).filter(r => !r.dnf), me = R.me, sp = Math.max(14, Math.abs(me.v.sp || 0)), pos = new Map(rk.map((r, k) => [r, k]));
    const hex = n => '#' + ((n ?? 0xffffff) >>> 0).toString(16).padStart(6, '0').slice(-6);
    const html = rk.map((r, k) => {
      const g = r === me ? '' : r.done != null ? 'FIN' : (() => { const s2 = ((me._p ?? 0) - (r._p ?? 0)) / sp; return (s2 >= 0 ? '+' : '−') + Math.abs(s2).toFixed(1); })();
      return `<li class="${r === me ? 'me' : ''}${k === 0 ? ' lead' : ''}"><em>${k + 1}</em><i style="background:${hex(r.v.paint)}"></i><span>${r === me ? 'YOU' : r.name.toUpperCase()}</span><b>${g}</b></li>`;
    }).join('');
    if (this._twH !== html) { this._twH = html; T.innerHTML = html; }
    // (v0.99: no running feed of who passed whom; the tower shows the order)
    if (F.firstChild) F.textContent = '';
  }
  results(R) {
    const box = this.q('.rcResults'), res = R.result, medal = p => p === 1 ? 'gold' : p === 2 ? 'silver' : p === 3 ? 'bronze' : '';
    const won = res.medals ? res.medal === 'gold' : res.place === 1;
    const podium = res.medals ? !!res.medal : res.place <= 3;
    const confetti = won ? `<div class="rsConfetti" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i};--x:${(i * 19 + 7) % 94}%;--c:${['#ffd24c', '#00e5ff', '#ff3ca6', '#38f09c', '#ff7b24', '#ffffff'][i % 6]}"></i>`).join('')}</div>` : '';
    const trophy = won ? '<span class="rsTrophy">🏆</span>' : podium ? '<span class="rsTrophy">🥈</span>' : '';
    const banner = won ? 'CONGRATULATIONS · CHAMPION!' : podium ? 'PODIUM FINISH!' : 'RACE FINISHED';
    const winTime = res.ranked[0]?.done;
    const head = res.medals
      ? `<div class="rsHead ${res.medal || ''}">${trophy}<b>${res.medal ? res.medal[0].toUpperCase() : '–'}</b><div><small>${won ? 'CONGRATULATIONS · GOLD MEDAL!' : (res.medal ? res.medal.toUpperCase() + ' MEDAL' : 'NO MEDAL')} · ${fmt(res.time)}</small><h3>${R.V.name}</h3></div></div>`
      : `<div class="rsHead ${medal(res.place)}">${trophy}<b>${res.place}<sup>${suf(res.place)}</sup></b><div><small>${banner}</small><h3>${R.V.name}</h3></div></div>`;
    box.classList.toggle('won', won);
    box.innerHTML = `${confetti}${head}
      <ol>${res.ranked.map((r, k) => {
        const gap = k > 0 && isFinite(r.done) && isFinite(winTime) ? ` <small class="rsGap">+${(r.done - winTime).toFixed(1)}s</small>` : '';
        const who = r.player ? 'You' : (r.tier ? `${r.name} · ${r.tier}` : r.name);
        // (v1.7.19) the Grand Prix: the points as the season's (25, 18, 15 ... 1) and the fastest lap
        const gpx = R.V.gp ? ` <small class="rsPts">${[25, 18, 15, 12, 10, 8, 6, 4, 2, 1][k] || 0} PTS${R.fastest?.r === r ? ' · <i class="rsFl">FASTEST LAP ' + fmt(R.fastest.t) + '</i>' : ''}</small>` : '';
        return `<li class="${r.player ? 'me' : ''}"><em class="${medal(k + 1)}">${k + 1}</em><span>${who}${gpx}</span><i>${R.V.gp ? (r.player ? 'Teal' : ['Rosso Corsa', 'Papaya GP', 'Silver Arrow', 'Blue Bull', 'Emerald', 'Pink Panther', 'Golden Eagle', 'Arctic'][F1_PAINTS.indexOf(r.v.paint)] || 'F1') : CAR_NAMES[r.model] || r.model}</i><b>${fmt(r.done)}${gap}</b></li>`;
      }).join('')}</ol>
      ${res.medals ? `<div class="rsMedals">${['gold', 'silver', 'bronze'].map(m => `<span class="${m}${res.medal === m ? ' won' : ''}">${m[0].toUpperCase() + m.slice(1)} ${fmt(res.medals[m])}</span>`).join('')}</div>` : ''}
      <div class="rsPrize"><span>${res.prize ? '+£' + res.prize.toLocaleString() + (won ? ' WON!' : '') : 'No prize this time'}</span>${res.newBest ? '<em>★ NEW PERSONAL BEST</em>' : res.best ? `<small>Best ${fmt(res.best)}</small>` : ''}</div>
      <div class="rcBtns"><button class="rcAgain" data-pad>Race again</button><button class="rcDone" data-pad>Done</button></div>`;
    box.hidden = false; this.kick(box, 'show');
    box.querySelector('.rcAgain').onclick = () => { box.hidden = true; this.R.again(); };
    box.querySelector('.rcDone').onclick = () => { box.hidden = true; this.R.end('done'); };
  }
  // (v1.8.4) Cleanly wipe all race & F1 Grand Prix HUD overlays, standings HTML, and timers between races
  reset() {
    clearTimeout(this._flT); clearTimeout(this._popT); clearTimeout(this._pt);
    for (const sel of ['.gpTower', '.gpTime', '.gpAero', '.gpErs', '.gpFl', '.rcTower', '.rcMark', '.rcResults', '.rcIntro', '.rcLights', '.rcCount', '.rcPop', '.rcTow', '.rcWrong']) {
      this.hide(sel, true);
    }
    const gpOl = this.q('.gpTower ol'); if (gpOl) gpOl.innerHTML = '';
    const rcT = this.q('.rcTower'); if (rcT) rcT.innerHTML = '';
    const rcF = this.q('.rcFeed'); if (rcF) rcF.textContent = '';
    this.el.classList.remove('gp', 'kart', 'solo', 'up', 'down');
    this.txt('.rcNitro span', 'NITRO');
    this._gtH = null; this._twH = null; this._gtT = 0; this._twT = 0;
    this._fl = null; this.count = null; this.lastCp = null; this.lastPlace = null;
    this._burn = false; this.curSplits = []; this.bestSplits = null; this.bestLapT = null;
  }
  close() {
    this.reset();
    this.el.hidden = true;
    if (typeof document !== 'undefined') document.body?.classList?.remove('racing');
  }
}

// (v1.4.3) a race's streets (the Races app, kept on this device): traffic 'off' | 'light', people 'off' | 'light'
export const LIGHT_TRAFFIC = 6;
const RACE_OPTS = 'greenCounty.raceOpts';
export function raceOptions() {
  let o = null; try { o = JSON.parse(localStorage.getItem(RACE_OPTS) || 'null'); } catch { }
  return { traffic: o?.traffic === 'light' ? 'light' : 'off', people: o?.people === 'light' ? 'light' : 'off' };
}
export function setRaceOption(k, v) {
  const o = raceOptions(); if (k in o) o[k] = v === 'light' ? 'light' : 'off';
  try { localStorage.setItem(RACE_OPTS, JSON.stringify(o)); } catch { }
  return o;
}
