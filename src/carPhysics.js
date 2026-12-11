// Vehicle dynamics and collisions.
//
// Driving: a planar rigid body (position, velocity, yaw, yaw rate) on two axles. Each axle has a
// slip-angle tyre (simplified Pacejka curve) loaded by static weight plus longitudinal load
// transfer, limited by a friction circle shared with drive and brake forces. Throttle on a
// rear-driven car therefore costs rear grip, so it can oversteer. The engine follows a power curve
// through an automatic gearbox (rpm and gear also drive the engine sound). There are aero drag,
// rolling resistance and engine braking. Grip falls on wet roads, gravel and grass. The handbrake
// locks the rear wheels.
// Driving assists, as on the best mobile racers (Real Racing 3's steering assist and traction control, Gran
// Turismo's counter-steer assist) and on every modern road car (ABS, EBD, traction and stability control):
// ctl.assists is 1 for 'Easy' (the default) and 0 for 'Realistic', scaled per model (the sports cars get less):
//  * steering: speed-sensitive lock no greater than the front tyres can use, calmer steering at speed, quick
//    return to centre, and steering into a slide (counter-steer assist);
//  * ABS and EBD: no tyre locks under braking and the rear brakes stay well under the rear's grip, so braking
//    in a turn runs a little wide instead of spinning (the handbrake still locks the rear for handbrake turns);
//  * traction control: each driven axle gets only the drive its tyres can put down while holding the corner,
//    less again once the tail starts to slide;
//  * stability control: turning faster than the steering asks for is pulled back (as braking the outside
//    front wheel does) and the engine eased while it works;
//  * a chassis set to understeer a little at the limit: the rear holds slightly more than the front.
//
// Collisions: impulses at the actual contact point, with mass, moment of inertia, restitution and
// friction, so glancing blows scrape and spin the car rather than bouncing it. Obstacles are
// building footprints and walls (from the tile collision grid), lamp posts, tree trunks and other
// vehicles. A struck parked or moving car becomes a loose body that slides and spins on locked or
// braking tyres until it stops; a hard enough hit also makes a moving car a crash for the police.
// Impacts dent four damage zones per car (front, rear, left, right; v.dmg), which the vehicle
// shader turns into crumpled panels, broken lights and cracked glass. Heavy front damage costs power
// and pulls the steering.
import { armourK } from './carCustom.js';
import { breaks } from './breakSpec.js';
import { wheelPose } from './drivingSurface.js';
import { MODELS } from './vehicles.js';
import { pointInRing } from './tiles.js';
import { FREE, BREACH_SPEED } from './breachShape.js';
const NO_DMG = [0, 0, 0, 0];
import { mxControl, mxFlight, mxImpact, mxRearSlide, mxClutch, mxLean, mxStandUp, mxPowerSlide, MX_AIR_TURN } from './mxMotion.js';
import { wrapPi } from './mxTricks.js';
import { wallFriction, wallBounce, handbrakeRecover, clampDt } from './raceFeel.js';

const G0 = 9.81, H = 1 / 120;

// per model: power (kW), top speed (m/s), driven axle, tyre grip, front weight share, centre-of-gravity
// height, gears, redline, stability assist
export const HANDLING = {
  hatch: { kw: 75, vmax: 51, drive: 'F', mu: 1.0, fw: 0.61, cg: 0.52, gears: 5, redline: 6300, assist: 1 },
  saloon: { kw: 125, vmax: 63, drive: 'F', mu: 1.02, fw: 0.58, cg: 0.52, gears: 6, redline: 6200, assist: 1 },
  estate: { kw: 115, vmax: 60, drive: 'F', mu: 1.0, fw: 0.58, cg: 0.55, gears: 6, redline: 6000, assist: 1 },
  suv: { kw: 150, vmax: 58, drive: 'A', mu: 0.98, fw: 0.56, cg: 0.68, gears: 6, redline: 5800, assist: 1.2 },
  backhoe: { kw: 70, vmax: 11.5, drive: 'A', mu: 0.9, fw: 0.42, cg: 0.95, gears: 4, redline: 2400, assist: 1.4 },   // (v0.93: about 25 mph flat out)
  van: { kw: 100, vmax: 46, drive: 'F', mu: 0.93, fw: 0.56, cg: 0.78, gears: 6, redline: 4600, assist: 1.2 },
  fire: { kw: 290, vmax: 32, drive: 'R', mu: 0.98, fw: 0.55, cg: 0.95, gears: 6, redline: 2800, assist: 1.5 },   // (v0.99.3: an 8-tonne pump, rear drive, limited to about 72 mph)
  cashtruck: { kw: 320, vmax: 38, drive: 'R', mu: 1.0, fw: 0.58, cg: 0.8, gears: 6, redline: 3400, assist: 1.5 },   // (v0.95: 9.5 tonnes of armoured truck, tuned to run)
  police: { kw: 170, vmax: 66, drive: 'A', mu: 1.04, fw: 0.57, cg: 0.55, gears: 6, redline: 6200, assist: 0.9 },
  hothatch: { kw: 210, vmax: 70, drive: 'F', mu: 1.1, fw: 0.6, cg: 0.48, gears: 6, redline: 6800, assist: 0.8 },
  coupe: { kw: 300, vmax: 77, drive: 'R', mu: 1.12, fw: 0.52, cg: 0.46, gears: 7, redline: 7000, assist: 0.6 },
  sports: { kw: 460, vmax: 90, drive: 'R', mu: 1.24, fw: 0.42, cg: 0.42, gears: 7, redline: 8300, assist: 0.45 },
  // Range Rover 5.0 V8: permanent four-wheel drive, eight-speed automatic, air suspension (tall but well damped)
  rangerover: { kw: 330, vmax: 69, drive: 'A', mu: 0.95, fw: 0.53, cg: 0.72, gears: 8, redline: 6500, assist: 1.1 },
  // the supplied sports cars (vehicles.js): a rear-engined 911 (the weight over its back wheels), the four-wheel-drive TT
  // RS, the front-V8 GranTurismo, the Jaguar GT2 racer (slicks and downforce, little help) and the G63 (all the power,
  // a tall body that leans)
  porsche911: { kw: 300, vmax: 82, drive: 'R', mu: 1.22, fw: 0.39, cg: 0.44, gears: 7, redline: 7500, assist: 0.55 },
  audittrs: { kw: 294, vmax: 78, drive: 'A', mu: 1.17, fw: 0.6, cg: 0.47, gears: 7, redline: 7000, assist: 0.7 },
  maseratigt: { kw: 338, vmax: 84, drive: 'R', mu: 1.14, fw: 0.49, cg: 0.48, gears: 6, redline: 7600, assist: 0.6 },
  jaguargt2: { kw: 450, vmax: 86, drive: 'R', mu: 1.38, fw: 0.48, cg: 0.38, gears: 6, redline: 8200, assist: 0.35 },
  // v0.65: the F40 (twin-turbo V8, light, rear drive, little help), a V12 wedge on four-wheel drive, and the
  // Renegade (a small petrol crossover, front drive)
  f40: { kw: 352, vmax: 88, drive: 'R', mu: 1.26, fw: 0.42, cg: 0.4, gears: 5, redline: 7750, assist: 0.5 },
  lambo: { kw: 335, vmax: 82, drive: 'A', mu: 1.2, fw: 0.42, cg: 0.42, gears: 5, redline: 7500, assist: 0.6 },
  renegade: { kw: 125, vmax: 53, drive: 'F', mu: 0.98, fw: 0.6, cg: 0.62, gears: 6, redline: 6200, assist: 1.15 },
  // (v0.98) the Audi R8 V10 (mid-engined, four-wheel drive) and the VW T1 (a 1.5 litre air-cooled flat four of about
  // 44 hp in the back, four gears, a bus on skinny tyres: 65 mph and leaning hard)
  audir8: { kw: 397, vmax: 87, drive: 'A', mu: 1.22, fw: 0.42, cg: 0.43, gears: 7, redline: 8500, assist: 0.6 },
  vwt1: { kw: 33, vmax: 29, drive: 'R', mu: 0.86, fw: 0.42, cg: 0.82, gears: 4, redline: 4400, assist: 1.2 },
  // (v1.3.3) the Meshy cars: the W16 hypercar (quad-turbo, four-wheel drive, heavy, 250 mph-class: geared to the game's
  // top end), the luxury saloon (a big V12, soft, rear drive) and the grand tourer (a twin-turbo V8 on four-wheel drive)
  hyperw16: { kw: 1100, vmax: 104, drive: 'A', mu: 1.32, fw: 0.43, cg: 0.4, gears: 7, redline: 6700, assist: 0.6 },
  lux_saloon: { kw: 420, vmax: 70, drive: 'R', mu: 1.0, fw: 0.52, cg: 0.6, gears: 8, redline: 5800, assist: 1.0 },
  lux_tourer: { kw: 485, vmax: 89, drive: 'A', mu: 1.16, fw: 0.53, cg: 0.47, gears: 8, redline: 6500, assist: 0.75 },
  // (v1.3.6) the owner's orange supercar: a mid-engined twin-turbo V8 grand tourer, rear drive, light and quick
  orange_super: { kw: 456, vmax: 91, drive: 'R', mu: 1.22, fw: 0.42, cg: 0.42, gears: 7, redline: 8100, assist: 0.7 },
  // (v1.7.13) the long luxury saloon on its own numbers (it fell back on the everyday saloon's: 168 bhp and 141 mph
  // in a 2.7-tonne twin-turbo V8 limousine): about 530 bhp, soft, heavy and quick in a straight line
  // (v1.7.14) on four-wheel drive, as the real one is (it bogged down at 7 s to 60 on its rear wheels alone)
  // (v1.7.16) the F1 car: about 1,000 bhp in 800 kg, slicks and downforce (more grip than anything else on the road),
  // rear drive, eight gears to 15,000 rpm, 210 mph flat out, little help
  // (v1.7.19) and its downforce: the grip builds with the speed (aeroGrip), slick and twitchy slow, planted at 150 mph
  // (about 1.3 g in a hairpin, 2 g and more through Copse), and brakes that stop it from 180 mph in a hundred metres
  f1: { kw: 740, vmax: 94, drive: 'R', mu: 1.34, aero: 0.5, aeroMax: 1.62, fw: 0.45, cg: 0.28, gears: 8, redline: 15000, assist: 0.5, brake: 1.7 },
  f1b: { kw: 740, vmax: 94, drive: 'R', mu: 1.34, aero: 0.5, aeroMax: 1.62, fw: 0.45, cg: 0.28, gears: 8, redline: 15000, assist: 0.5, brake: 1.7 },
  bentley: { kw: 395, vmax: 83, drive: 'A', mu: 1.0, fw: 0.53, cg: 0.58, gears: 8, redline: 5600, assist: 1.0 },
  gclass: { kw: 430, vmax: 61, drive: 'A', mu: 1.0, fw: 0.54, cg: 0.8, gears: 9, redline: 6500, assist: 1.1 },
  bus: { kw: 190, vmax: 24, drive: 'R', mu: 0.82, fw: 0.36, cg: 1.35, gears: 4, redline: 2400, assist: 1.4 },
  busS: { kw: 180, vmax: 25, drive: 'R', mu: 0.82, fw: 0.36, cg: 1.1, gears: 4, redline: 2400, assist: 1.4 },
  // light town bikes: short gearing, plenty of assist so a stolen one does not spin like a car
  bmx:{ kw:.5,vmax:10,drive:'R',mu:.95,fw:.46,cg:.72,gears:1,redline:3000,assist:1.5 },
  bicycle:{ kw:.42,vmax:9,drive:'R',mu:.9,fw:.44,cg:.81,gears:1,redline:3000,assist:1.4 },
  ebike:{ kw:.85,vmax:11,drive:'R',mu:.94,fw:.46,cg:.77,gears:1,redline:4200,assist:1.45 },
  // (v1.7.14) electric: all the torque from a standstill, about 5.5 s and 6 s to 60 (it was a flat 3.8 m/s² for anything
  // on one gear: 7.6 s and 8 s, slower than the petrol saloon)
  evsaloon:{ kw:235,vmax:56,drive:'R',mu:1.06,fw:.48,cg:.45,gears:1,redline:14000,assist:1.1,launch:5.6 },
  evsuv:{ kw:205,vmax:49,drive:'A',mu:1,fw:.51,cg:.57,gears:1,redline:13000,assist:1.15,launch:5.0 },
  dirtbike: { kw:48,vmax:46,drive:'R',mu:1.22,fw:.47,cg:.61,gears:6,redline:9800,assist:1.18,launch:7.5 },
  motorcycle: { kw:49,vmax:51,drive:'R',mu:1.15,fw:.47,cg:.51,gears:5,redline:6800,assist:1.1 },
  moped: { kw: 7, vmax: 20, drive: 'R', mu: 1.05, fw: 0.46, cg: 0.55, gears: 4, redline: 8500, assist: 1.35 },
  escooter: { kw: 0.8, vmax: 7, drive: 'R', mu: 0.9, fw: 0.48, cg: 0.7, gears: 1, redline: 4200, assist: 1.5 },
  // (v0.98) a rental kart: a 270 cc four-stroke (about 9 hp) on a solid rear axle, no gearbox, 43 mph flat out indoors;
  // the weight on the back, a low seat, sticky tyres, little help (karting.js; 'kartOut' for the outdoor circuit)
  // (v1.1) grippier: a rental kart on slicks pulls 1.5 g and more on a dry floor; it was 1.25, below a sports car's
  kart: { kw: 6.8, vmax: 19.5, drive: 'R', mu: 1.48, fw: 0.42, cg: 0.28, gears: 1, redline: 3900, assist: 0.55, kart: 1 },
};

// per-car handling overrides (v0.60): a car with `tune` set drives on its model's body with a tune's numbers on top,
// e.g. the Chapter 1 banger, a tired old hatchback that's slower and rattlier than the traffic round it
export const TUNES = {
  banger: { kw: 46, vmax: 41, mu: 0.92, gears: 5, redline: 5600, assist: 1.15, fw: 0.62, cg: 0.55 },
  kartOut: { kw: 9.5, vmax: 24, mu: 1.56 },   // (v0.98) the outdoor circuit's 390 cc karts: more power, grippier tyres
};
const derived = new Map();
export function params(model, tune) {
  const isObj = tune && typeof tune === 'object';
  const key = isObj
    ? `${model}|e${tune.engine|0}b${tune.brakes|0}s${tune.suspension|0}x${tune.exhaust|0}t${tune.tyres|0}g${tune.transmission|0}k${tune.turbo|0}w${tune.weight|0}a${tune.armour|0}`
    : (tune && TUNES[tune] ? model + '|' + tune : model);
  let p = derived.get(key); if (p) return p;
  const d = MODELS[model], h0 = HANDLING[model] || HANDLING[d.like] || (d.prof==='van' ? HANDLING.van : HANDLING.hatch);
  // (v0.88) weight reduction takes 4% a stage off, armour plating adds 1.5% a stage
  const m = (d.mass || 1300) * (isObj ? (1 - 0.04 * Math.max(0, Math.min(3, tune.weight | 0))) * (1 + 0.015 * Math.max(0, Math.min(5, tune.armour | 0))) : 1);
  let h = isObj ? { ...h0 } : (key === model ? h0 : { ...h0, ...TUNES[tune] });
  let brakeMult = h0.brake || 1;
  if (isObj) {
    const eng = Math.max(0, Math.min(5, tune.engine | 0));
    const brk = Math.max(0, Math.min(5, tune.brakes | 0));
    const sus = Math.max(0, Math.min(5, tune.suspension | 0));
    const exh = Math.max(0, Math.min(5, tune.exhaust | 0));
    const tyr = Math.max(0, Math.min(5, tune.tyres | 0));
    const trn = Math.max(0, Math.min(4, tune.transmission | 0)), tur = Math.max(0, Math.min(1, tune.turbo | 0));
    h.kw = h0.kw * (1 + eng * 0.09 + exh * 0.055) * (1 + tur * 0.14) * (1 + trn * 0.025);
    h.vmax = h0.vmax * (1 + eng * 0.045 + exh * 0.02) * (1 + tur * 0.025 + trn * 0.01);
    // (v0.88) a sequential dog-box adds a gear
    if (trn >= 4 && h.gears < 7) h.gears = h0.gears + 1;
    h.redline = h0.redline + eng * 150 + exh * 80;
    h.mu = h0.mu * (1 + sus * 0.05 + tyr * 0.065);
    h.cg = Math.max(0.32, h0.cg * (1 - sus * 0.045));
    brakeMult = (h0.brake || 1) * (1 + brk * 0.14 + tyr * 0.05);
  }
  const a = d.wb * (1 - h.fw), b = d.wb * h.fw;                 // CG to front / rear axle
  const cgx = (d.wx || 0) + d.wb / 2 - a;                       // CG ahead of the body centre
  const top = h.redline * 0.94 * 2 * Math.PI / 60 * d.wr / h.vmax;  // overall ratio in top gear
  const spread = h.gears >= 7 ? 4.6 : h.gears === 6 ? 4.0 : h.gears === 5 ? 3.5 : 3.0;
  const ratios = Array.from({ length: h.gears }, (_, i) => h.gears===1 ? top : top * Math.pow(spread, 1 - i / (h.gears - 1)));
  const P = h.kw * 1000;
  p = { ...h, d, m, a, b, cgx, brakeMult, Iz: m * (d.L * d.L + d.W * d.W) / 12 * 0.9, ratios, P, kd: P * 0.85 / Math.pow(h.vmax, 3), L: d.L, W: d.W, wr: d.wr, wb: d.wb };
  derived.set(key, p);
  return p;
}
// a car's own handling: its model's, with its tune if it has one
export const paramsFor = v => params(v.model, v.tune);

// 0..100 performance ratings for any car + current tuning (v0.76 Garage & Showroom display)
export function carRatings(model, tune = null) {
  const P = params(model, tune);
  const clamp = v => Math.max(5, Math.min(100, Math.round(v)));
  const pwr = P.kw / Math.max(0.5, P.m / 1000); // kW per tonne
  const speed = clamp((P.vmax - 28) / 82 * 100);
  const accel = clamp((pwr - 35) / 365 * 100);
  const handling = clamp(((P.mu - 0.82) / 0.72 * 72) + ((0.85 - Math.min(0.85, P.cg)) / 0.50 * 28));
  const braking = clamp(((P.mu - 0.82) / 0.72 * 45) + (((P.brakeMult || 1) - 0.85) / 0.95 * 55));
  const overall = clamp(speed * 0.28 + accel * 0.28 + handling * 0.26 + braking * 0.18);
  const cls = overall >= 92 ? 'S+' : overall >= 82 ? 'S' : overall >= 68 ? 'A' : overall >= 54 ? 'B' : overall >= 40 ? 'C' : 'D';
  return { speed, accel, handling, braking, overall, cls, vmaxMph: Math.round(P.vmax * 2.23694), hp: Math.round(P.kw * 1.341) };
}
// the steering the player's stick asks for (and the racing drivers', racing.js): full lock at this forward speed u,
// no more than the front tyres can use with the assists on (plus a little working slip, for bite on turn-in), and a
// gentler response to small inputs at speed so motorway corrections stay fine
export const GRIP_BONUS = 1.13;
// your car in a race (v0.65): 10% more grip, the wheel turning a fifth quicker at speed, and the stability control's
// idea of a steady turn understeering much less at racing speeds (it pulled the car back to well under the turn the
// steering asked for: 56% of it at 100 km/h, 39% at 140), so the car turns in as far as you point it
// (v0.67) in a race, a wall scrapes off 30% less speed (a glancing touch keeps almost all of it)
export const RACE_WALL = 0.7;
export const RACE_FEEL = { grip: 1.1, steerRate: 1.2, usSpeed: 60 };   // a touch more grip for the player than the tyres would give: fun before simulation
// AI rivals in a race (v0.69): balanced cornering grip so races stay close against the v0.65/v0.67 player grip model
export const RIVAL_FEEL = { grip: 1.05, steerRate: 1.12, usSpeed: 48 };
// (v1.7.19) downforce: the tyres' grip multiplied up with the speed squared (1 at a standstill), for a car that has it
export function aeroGrip(P, sp) { return P.aero ? Math.min(P.aeroMax || 1.6, 1 + P.aero * (sp / 50) ** 2) : 1; }
export function steerLock(P, u, surf, A) {
  let maxSteer = 0.62 / (1 + Math.max(0, u) / 14);
  // (v1.1: a kart from 3 m/s, its working slip less: full stick held through a corner wound the lock on as the speed
  // fell, the front scrubbed harder, the speed fell further, and the kart bogged down to a crawl in every bend)
  const k = P.kart ? 1 : 0, u0 = k ? 3 : 6;
  if (u > u0) { const dg = P.wb * P.mu * aeroGrip(P, u) * surf * GRIP_BONUS * G0 * 0.95 / (u * u) + (k ? 0.06 : 0.1); maxSteer += (Math.min(maxSteer, dg) - maxSteer) * Math.min(1, A * 1.2); }
  return maxSteer;
}
export const steerPrecision = (speed, A) => 0.22 * Math.min(1, speed / 18) * A;
// engine power fraction against rpm / redline
const pcurve = x => Math.max(0.12, Math.min(1, 1.55 * x - 0.55 * x * x * x));
// lateral force fraction against slip angle (peak near 8 degrees, gentle fall-off when sliding)
const pac = al => Math.sin(1.35 * Math.atan(9.5 * al));

// (v1.2.8) a car's collision samples round its outline, as fractions of its half-length and half-width (collide)
const SAMPLE_X = [1, 1, -1, -1, 1, -1, 0, 0, 0.5, 0.5, -0.5, -0.5], SAMPLE_Z = [1, -1, 1, -1, 0, 0, 1, -1, 1, -1, 1, -1];
export class CarDynamics {
  constructor(G) {
    this.G = G;
    this.loose = new Set();      // struck cars sliding to a stop
    this.cand = [];              // obstacle candidates gathered once per frame
    this.events = [];
  }
  ph(v) {
    if (!v.ph) {
      const f = [Math.cos(v.heading), Math.sin(v.heading)], sp = v.sp ?? v.v ?? 0;
      v.ph = { vx: f[0] * sp, vz: f[1] * sp, w: 0, ax: 0, ay: 0, gear: 1, rpm: 900, shiftT: 0, steer: 0, slip: 0, spinT: 0, surf: 1, scrape: 0 };
    }
    if (!v.dmg) v.dmg = [0, 0, 0, 0];
    return v.ph;
  }
  // ------------------------------------------------------------------ player-driven car
  // ctl: { throttle -1..1 (stick back = brake, then reverse), steer -1..1, handbrake bool }
  drive(v, dt, ctl) {
    const sdt = clampDt(dt, 0.05);
    if (sdt <= 0) return 0;
    const ph = this.ph(v), P = paramsFor(v);
    // (v1.3.5) the rider's hands and weight for the flight (mxMotion.js, mxTricks.js): the lean on the stick, the
    // throttle and brake as pressed (the air has its own uses for them), the tricks held, the assist
    if (v.model === 'dirtbike' && ctl) { const m = v._mx ||= {}; m.inp = { lean: ctl.lean || 0, body: ctl.body || 0, steer: ctl.steer || 0, throttle: Math.max(0, ctl.throttle || 0), brake: ctl.brake || 0, tricks: ctl.tricks | 0, assist: 0.75 * (ctl.assists ?? 1), jump: ctl.assists ?? 1 }; }
    ctl = mxControl(v, ctl);
    // (v1.4.8) the clutch let go on the revs: a launch (the same push as a perfect landing's, below)
    if (v.model === 'dirtbike' && ctl && v._mx) { const m = v._mx, push = mxClutch(m, !!ctl.clutch, m.inp?.throttle || 0, Math.hypot(ph.vx, ph.vz), sdt); if (push > 0) { m.push = push; m.pushT = 0.6; v._launch = this.G.time; } }
    this.surface(v, ph);
    this.gather(v, sdt);
    const n = Math.min(12, Math.max(1, Math.ceil(sdt / H)));
    const h = sdt / n;
    let impact = 0;
    if (ph.water > 0.75) { v.flooded = true; if (ctl) ctl = { ...ctl, throttle: Math.min(0, ctl.throttle || 0) * 0.2 }; }
    else if (ph.water < 0.05) v.flooded = false;
    for (let i = 0; i < n; i++) {
      if(v.model==='dirtbike'&&v._mx?.air){
        // (v1.6.1) the flight turned: a venue jump's aimed at its landing over its first moments (mxMotion.js
        // mxAimTurn, at up to 1.1 rad/s), and your whip carries it round a little (MX_AIR_TURN)
        { const m=v._mx, a=m.aimTurn||0, ra=a>0?Math.min(a,1.1*h):Math.max(a,-1.1*h); m.aimTurn=a-ra;
          const r=ra+(v.player?(m.whip||0)*MX_AIR_TURN*h:0);
          if(r){const c=Math.cos(r),s=Math.sin(r),vx=ph.vx;ph.vx=vx*c-ph.vz*s;ph.vz=vx*s+ph.vz*c;v.heading+=r;} }
        const ox=v.x,oz=v.z;v.x+=ph.vx*h;v.z+=ph.vz*h;
        if(this.G.tiles.vehicleGround&&!this.G.tiles.tileAt(v.x,v.z)){v.x=ox;v.z=oz;ph.vx=ph.vz=0;}
        ph.w*=Math.exp(-h*4);ph.ax*=Math.exp(-h*4);ph.ay*=Math.exp(-h*4);ph.thr=ctl?.throttle||0;ph.brk=0;ph.slip=0;
        // (v1.3.5) the engine free in the air, the rear wheel off the ground: it revs to what the throttle asks
        const want=900+((v._mx.inp?.throttle)||0)*((P.redline||8000)*1.02-900);
        ph.rpm+=(want-ph.rpm)*Math.min(1,h*(want>ph.rpm?9:5)); ph.red=P.redline;
      }else{
        this.integrate(v, ph, P, h, ctl);
        // (v1.3.5) a perfect landing's push: on with the speed for a moment after it touches down
        // (v1.4.8) the rear brake's slide (mxMotion.js mxRearSlide)
        if(v.model==='dirtbike'&&ctl?.rear)ph.w+=mxRearSlide(ctl.steer||0,Math.hypot(ph.vx,ph.vz))*h;
        // (v1.4.8) the throttle held open through a turn on the dirt: the back steps out (mxPowerSlide)
        else if(v.model==='dirtbike'&&ctl)ph.w+=mxPowerSlide(ctl.steer||0,ctl.throttle||0,Math.hypot(ph.vx,ph.vz),!!ph.soft)*h;
        const m=v.model==='dirtbike'&&v._mx; if(m&&m.pushT>0){const k=Math.min(h,m.pushT);m.pushT-=h;ph.vx+=Math.cos(v.heading)*m.push*k;ph.vz+=Math.sin(v.heading)*m.push*k;}
      }
      impact = Math.max(impact, this.collide(v, ph, P, h, true));
    }
    // brake assist (driven cars): an extra bite straight off the speed on top of what the tyres can do, growing with
    // speed (none below 22 mph, 6 m/s² at 70, 10 at 100, 14 at 130), as a racing car's brakes and downforce do: hard
    // stops from high speed, and no snatch to a standstill from a dab at low speed (v0.61.3: 4.2 m/s² at every speed)
    if (v.model !== 'dirtbike' && ctl && ctl.brake > 0.05) {
      const bm = P.brakeMult || 1;
      const sp = Math.hypot(ph.vx, ph.vz), extra = ctl.brake * (Math.min(14, Math.max(0, (sp - 10) * 0.3)) * bm + (bm - 1) * 4.5);
      if (sp > 0.3 && extra > 0) { const k = Math.max(0, sp - Math.min(sp, extra * sdt)) / sp; ph.vx *= k; ph.vz *= k; }
    }
    // water resistance: a bow wave and spray while ploughing in, then the car wallows to a stop
    if (ph.water > 0.15) {
      const k = Math.exp(-sdt * ph.water * 1.8), sp = Math.hypot(ph.vx, ph.vz);
      ph.vx *= k; ph.vz *= k; ph.w *= k;
      const bx = v.x + Math.cos(v.heading) * v.def.L / 2, bz = v.z + Math.sin(v.heading) * v.def.L / 2, wy = (v.y || 0) + ph.water;
      if (sp > 2 && Math.random() < Math.min(1, sp / 8)) this.G.breakables?.debris.burst('drop', Math.round(4 + sp), bx, wy + 0.1, bz, ph.vx * 0.5, 1.5 + sp * 0.15, ph.vz * 0.5, 1.2);
      if (v.player && this.G.U?.wake) this.G.U.wake.value.set(bx, bz, Math.min(1, 0.3 + sp * 0.12));
    }
    // (v1.7.14) a storm's gusts lean on the car: across it, harder on a tall, light one (a van, a bike) than on a low,
    // heavy one, and only at speed (weather.js World.gust)
    const W = this.G.world, gust = W?.gust || 0;
    if (gust && ph.water < 0.1 && !this.G.racing?.race && !v._air && Math.hypot(ph.vx, ph.vz) > 6) {
      const wd = W.s.windDir, rx = -Math.sin(v.heading), rz = Math.cos(v.heading);
      const side = (Math.cos(wd) * rx + Math.sin(wd) * rz) * Math.abs(gust);
      const a = side * 0.11 * (v.def.L * (v.def.H || 1.5)) / Math.max(0.15, P.m / 1000) / 6;
      ph.vx += rx * a * sdt; ph.vz += rz * a * sdt; ph.w += a * 0.03 * sdt;
    }
    this.finish(v, ph, P, sdt);
    if(v.model==='dirtbike' && mxImpact(v,impact)){ph.vx*=.25;ph.vz*=.25;ph.w*=.25;}
    return impact;
  }
  // struck cars without a driver: slide, spin and stop
  update(dt) {
    const sdt = clampDt(dt, 0.05);
    if (sdt <= 0) return;
    for (const v of this.loose) {
      if (v.dead || v.player) { this.loose.delete(v); continue; }
      const ph = this.ph(v), P = paramsFor(v);
      this.surface(v, ph);
      this.gather(v, sdt);
      const n = Math.min(8, Math.max(1, Math.ceil(sdt / H))), h = sdt / n;
      for (let i = 0; i < n; i++) { this.integrate(v, ph, P, h, null); this.collide(v, ph, P, h, false); }
      this.finish(v, ph, P, sdt);
      v.brake = !v.parked;
      this.flush(v);
      if (Math.hypot(ph.vx, ph.vz) < 0.15 && Math.abs(ph.w) < 0.05) {
        ph.vx = ph.vz = ph.w = 0; this.loose.delete(v); v.v = 0;
      }
    }
  }
  makeLoose(o) {
    const ph = this.ph(o);
    if (!this.loose.has(o)) {
      const sp = o.parked ? 0 : (o.v || 0);
      ph.vx = Math.cos(o.heading) * sp; ph.vz = Math.sin(o.heading) * sp; ph.w = 0;
      this.loose.add(o); o._offLane = !o.parked;
    }
    return ph;
  }
  // ------------------------------------------------------------------ surface and obstacles
  surface(v, ph) {
    if (this.G.motocross?.surface(v, ph)) return;
    if (this.G.karting?.surface(v, ph)) return;   // (karting.js: the halls' polished floors, the outdoor circuit's tarmac and grass)
    const G = this.G, lc = G.tiles.landcover(v.x, v.z), wet = G.world?.s?.wet || 0;
    // landcover: 1 road, 2 pavement, 10 gravel, 7 grass, 11 gardens
    const base = lc === 1 || lc === 2 || lc === 12 ? 1 : lc === 10 ? 0.72 : lc === 7 || lc === 11 || lc === 3 || lc === 4 ? 0.58 : 0.85;
    const soft = base < 0.7;
    // lying snow: packed and slippery (about a third less grip), worse on grass
    const snow = G.world?.s?.snowCover || 0;
    ph.surf = base * (1 - wet * (soft ? 0.35 : 0.27)) * (1 - snow * (soft ? 0.38 : 0.3));
    // (v1.7.14) black ice (weather.js: a wet road on a freezing night) on the hard surfaces: half the grip and more,
    // and you can't see it. Standing water at speed: the tyres ride up on it (aquaplaning), in patches, worst on
    // the outer lanes of a soaked road, from about 50 mph
    const ice = G.world?.s?.ice || 0;
    ph.ice = !soft && ice > 0.12 ? ice : 0;
    if (ph.ice) ph.surf *= 1 - 0.55 * ph.ice;
    const pud = G.world?.s?.puddle || 0, spd = Math.hypot(ph.vx, ph.vz);
    ph.aqua = 0;
    if (!soft && pud > 0.4 && spd > 21 && !G.racing?.race) {
      const hx = Math.floor(v.x / 7), hz = Math.floor(v.z / 7), hsh = ((Math.imul(hx, 73856093) ^ Math.imul(hz, 19349663)) >>> 0) / 4294967296;
      if (hsh < 0.22 + 0.25 * (pud - 0.4)) ph.aqua = Math.min(0.5, (spd - 21) / 18 * (pud - 0.3) * 1.4);
      ph.surf *= 1 - ph.aqua;
    }
    ph.crr = soft ? 0.07 : base < 0.8 ? 0.035 : 0.013;
    if(v.model==='dirtbike' && (soft || lc===10)){
      ph.surf*=1.32;
      ph.crr*=.42;
    }
    ph.soft = soft;
    // driving into a lake or river: water drags at the car and floods the engine once it's over the sills
    const lv = G.tiles.waterLevel ? G.tiles.waterLevel(v.x, v.z) : null;
    ph.water = lv != null ? Math.max(0, lv - (v.y || 0)) : 0;
    if (ph.water > 0.1) { ph.surf *= Math.max(0.35, 1 - ph.water * 0.5); ph.crr += Math.min(0.5, ph.water * 0.4); }
    // GTA V Franklin-style Focus Drive: superhuman cornering bite & braking precision while slow-mo driving is active
    if (v.player && G.special?.focusDrive) ph.surf *= 1.45;
  }
  gather(v, dt) {
    const G = this.G, c = this.cand; c.length = 0;
    const r = v.def.L / 2 + 2 + Math.hypot(v.ph.vx, v.ph.vz) * dt;
    const BD = G.buildingDamage && G.buildingDamage.list.length ? G.buildingDamage : null;
    // (v1.4.8) the building records from a pool, refilled each call: a new object for every wall near every driven car,
    // every frame, was the physics' garbage. (Read only in this frame's collide(); nothing keeps one.)
    const pool = this._bPool ||= []; let pi = 0;
    G.tiles.buildingsNear(v.x, v.z, r, (P, s, n, top, base, meta, bi) => {
      if (v.y > top - 0.35 || base > v.y + 1.6) return;
      // (with the building's details, for a crash through its wall; and the holes already in it, which a car can go into)
      const o = pool[pi] || (pool[pi] = { k: '', P: null, s: 0, n: 0, top: 0, base: 0, meta: null, bi: 0, bd: null }); pi++;
      o.k = n === 2 ? 'wall' : 'poly'; o.P = P; o.s = s; o.n = n; o.top = top; o.base = base; o.meta = meta; o.bi = bi; o.bd = BD && n > 2 ? BD.forRing(P, s) : null;
      c.push(o);
    });
    // lamp posts, trees, street furniture, hedges, fences and garden walls: breakables.js decides what gives way
    if (G.breakables) G.breakables.gather(v.x, v.z, v.y, r, c);
    // (without it, e.g. in the unit tests: lamp posts and tree trunks are plain posts)
    else for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
      const t = G.tiles.tileAt(v.x + dx * r, v.z + dz * r); if (!t || t._cSeen === this) continue;
      t._cSeen = this;
      const lp = t.data.lamps;
      if (lp) for (let k = 0; k < lp.length; k += 4) {
        const x = lp[k] + t.data.ox, z = lp[k + 2] + t.data.oz;
        if (Math.abs(x - v.x) < r && Math.abs(z - v.z) < r) c.push({ k: 'post', x, z, r: 0.11 });
      }
      if (t.trees) for (const [x, z, Ht] of t.trees) if (Math.abs(x - v.x) < r && Math.abs(z - v.z) < r) c.push({ k: 'post', x, z, r: 0.12 * (1 + Ht / 14) });
    }
    if (!G.breakables) for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) { const t = G.tiles.tileAt(v.x + dx * r, v.z + dz * r); if (t) t._cSeen = null; }
    G.karting?.gather(v, r, c);                     // (karting.js: the barriers round the kart tracks)
    G.motocross?.gather(v, r, c);                   // (motocross.js: the speedway's fence, the supercross's tuff blocks)
    G.circuit?.gather(v, r, c);                     // (v1.7.16: Silverstone Circuit: its stand, pits and gantry; the trees on its line gone)
    G.estate?.gather(v, r, c);                      // (v1.6.8: Sonning House: its fence and gate, the house, the ramp and the garage)
    G.houseGarages?.gather(v, r, c);                // (v1.7.14: the garages on the side of houses: houseGarages.js)
    // other vehicles
    this.others = [];
    for (const o of G.traffic.list) {
      if (o === v || o.hidden || o.dead) continue;
      const ddx = o.x - v.x, ddz = o.z - v.z, rr = r + o.def.L / 2;
      if (ddx * ddx + ddz * ddz < rr * rr && Math.abs((o.y || 0) - v.y) < 2.5 && !o.fallenBike) this.others.push(o);   // (a bike lying in the road is driven over: carjack.js slides it)
    }
  }
  // ------------------------------------------------------------------ one substep of the dynamics
  integrate(v, ph, P, h, ctl) {
    const fx = Math.cos(v.heading), fz = Math.sin(v.heading), rx = -fz, rz = fx;
    let u = ph.vx * fx + ph.vz * fz, vl = ph.vx * rx + ph.vz * rz;
    const speed = Math.hypot(u, vl);
    // (v1.7.27) visual-only car damage: collisions deform panels and trigger smoke/dents,
    // without crippling engine power, top speed, or steering alignment.
    const dmg = NO_DMG;
    // ---- controls
    let thr = 0, brk = 0, hb = false, steerT = 0, pedal = 0;
    // assists: 1 Easy .. 0 Realistic. Easy gives every car near-full help (the sports cars too); Realistic leaves the
    // light stability and traction control a road car of that sort has (less on the sports cars)
    // knocked by a police car (a PIT or a ram, wanted.js): for a second the stability control can't hold it, so the
    // back of the car comes round as it does in a real PIT
    const kn = v.knockT > 0 ? 0.12 : 1;
    const A = ctl ? Math.max(0, Math.min(1, ctl.assists ?? 1)) : 0, AS = (A * Math.max(0.9, P.assist) + (1 - A) * 0.6 * P.assist) * kn;
    // (v0.65) your car in a race: a little more grip and a car that turns in as far as you point it (RACE_FEEL)
    // (v0.69) AI rivals get a balanced RIVAL_FEEL so races stay close and competitive
    const RF = ctl && this.G.racing?.race ? (v.player ? RACE_FEEL : v.racer ? RIVAL_FEEL : null) : null;
    // (v1.7.24) corner-entry trail-braking & higher apex speed: light-to-medium braking while steering
    // loads the front tyres for crisp turn-in and higher corner apex speed.
    const trailBrake = ctl && ctl.brake > 0.05 && Math.abs(ctl.steer || 0) > 0.08 && u > 5
      ? Math.min(1, ctl.brake) * Math.min(1, Math.abs(ctl.steer)) : 0;
    const muS = P.mu * aeroGrip(P, Math.abs(u)) * ph.surf * (ctl ? GRIP_BONUS * (1 + trailBrake * 0.1) : 1) * (RF ? RF.grip : 1);
    if (ctl) {
      if (ctl.throttle > 0.05) { if (u < -0.8) brk = ctl.throttle; else { thr = ctl.throttle; if (ph.gear < 1) ph.gear = 1; } }
      else if (ctl.throttle < -0.05) { if (u > 0.8) brk = -ctl.throttle; else { thr = -ctl.throttle; ph.gear = -1; } }
      // the brake pedal (separate from the accelerator): full pressure at once, and it holds a stopped car still
      pedal = thr;   // (the accelerator as pressed, before the brake takes it away: revving the engine standing)
      if (ctl.brake > 0.02) { brk = Math.max(brk, ctl.brake); thr *= 1 - Math.min(1, ctl.brake); }
      hb = !!ctl.handbrake;
      // (time since the handbrake was let go: the stability assists come back in over about half a second after it,
      // so the slide it started isn't snapped straight again the moment it's released)
      ph.hbAge = hb ? 0 : (ph.hbAge ?? 9) + h;
      // steering assist: no more lock than the front tyres can use at this speed (the angle for the tightest turn
      // the grip allows, plus their working slip), so a full-lock swipe at speed turns as hard as the car can
      // instead of scrubbing the front or snapping the tail (steerLock, shared with the racing drivers)
      const maxSteer = steerLock(P, u, ph.surf, A) * (1 + trailBrake * 0.08);
      // Preserve parking lock while making small motorway corrections more progressive.
      const precision = steerPrecision(speed, A);
      // (v1.4.8) your motorbike leans into a turn before it turns, and stands up out of it (mxMotion.js mxLean); a road
      // bike's front brake squeezed hard leant over stands it up and it runs wide (mxStandUp)
      let st = ctl.steer;
      if (v.player && P.d?.wheels === 2 && P.kw > 5) { st = mxLean(ph, v.model, st, u, h); if (v.model === 'motorcycle') st *= mxStandUp(brk, speed); }
      steerT = st * (1 - precision + precision * Math.abs(st)) * maxSteer;
      // counter-steer assist: steer into a slide (not while the handbrake is held, so handbrake turns still work). The
      // slide is the rear tyres' own slip beyond their working angle, not the body's angle to its path (in a tight
      // turn at walking pace that is geometry, and steering into it wound the lock on past full)
      if (!hb && speed > 4) {
        const arN = Math.atan2(vl - ph.w * P.b, Math.max(Math.abs(u), 0.8)), ex = Math.sign(arN) * Math.max(0, Math.abs(arN) - 0.04);
        steerT += Math.max(-0.35, Math.min(0.35, ex * (0.5 + 0.5 * A) * P.assist * kn * Math.min(1, (speed - 4) / 4) * Math.min(1, (ph.hbAge ?? 9) / 0.6))) * Math.sign(u || 1);
      }
      // the wheel turns quickly at parking speeds and more calmly at speed, and comes back to centre faster
      const crossingCentre = steerT * ph.steer < 0;
      const back = crossingCentre || Math.abs(steerT) < Math.abs(ph.steer) - 1e-3;
      // (v1.1: a kart's rack is direct, no power steering and a small wheel: it turns half as fast again)
      const rate = (5.3 + 1.15 * brk) / (1 + Math.max(0, u) / (26 + 14 * (1 - A))) * (back ? 1.85 : 1) * (RF ? RF.steerRate : 1) * (P.kart ? 1.5 : 1);
      const target = crossingCentre ? 0 : steerT;
      ph.steer += Math.max(-rate * h, Math.min(rate * h, target - ph.steer));
    } else {
      // driverless: parked cars sit on their handbrake and in gear; crashed traffic stands on the brakes, the wheels
      // locked and scrubbing, so it slews to a stop in a few metres
      brk = v.parked ? 0.75 : 1; hb = !!v.parked || !!v.crashed; ph.steer *= 0.9;
    }
    const delta = ph.steer, cd = Math.cos(delta), sd = Math.sin(delta);
    // ---- engine and gearbox
    let drive = 0;
    const wheelRpm = Math.abs(u) / P.wr * 60 / (2 * Math.PI);
    ph.rev = thr;
    ph.shiftT = Math.max(0, ph.shiftT - h);
    if (P.gears===1 && ph.gear>=1) {
      const pedalOnly = v.model==='ebike' && v.fuel===0;
      const power = pedalOnly ? 350 : P.P;
      const maxSpeed = pedalOnly ? 8 : P.vmax;
      ph.rpm = wheelRpm*P.ratios[0];
      drive = thr * Math.min(P.m*(P.launch||3.8),power*.9/Math.max(1.1,u)) * Math.max(0,Math.min(1,(maxSpeed-u)/2));   // (v1.7.14: an electric car's own launch, P.launch m/s²)
    } else if (ph.gear >= 1) {
      const g = ph.gear, ratio = P.ratios[g - 1];
      let rpm = wheelRpm * ratio;
      if (thr > 0.05 && rpm > P.redline * (thr > 0.6 ? 0.93 : 0.72) && g < P.gears && ph.shiftT <= 0) { ph.gear++; ph.shiftT = 0.18; }
      else if (g > 1 && (rpm < P.redline * (thr > 0.6 ? 0.42 : 0.28)) && ph.shiftT <= 0) { ph.gear--; ph.shiftT = 0.14; }
      rpm = wheelRpm * P.ratios[ph.gear - 1];
      // clutch slip on launch; (v0.99.2) held on the brake or the handbrake, the engine revs freely with the pedal,
      // most of the way to the redline, as a real one does when you blip it standing
      const held = Math.abs(u) < 1.5 && (brk > 0.3 || hb) && pedal > 0;
      const eng = Math.max(rpm, ph.gear === 1 ? 900 + (held ? pedal * P.redline * 0.78 : thr * P.redline * 0.42) : 900);
      ph.rev = held ? pedal : thr;   // (what the engine sound answers to, audio.js)
      ph.rpm += (Math.min(P.redline * 1.02, eng) - ph.rpm) * Math.min(1, h * 14);
      ph.red = P.redline;   // (v1.3.3: audio.js fits this car's rev range to its engine bank)
      if (thr > 0 && ph.shiftT <= 0 && rpm < P.redline) {
        const lim = 1 - Math.max(0, dmg[0] - 0.55) * 1.2;    // a smashed front end loses power
        // (nitro in a race, racing.js: half as much power again while it burns; a race rival's tier engine: v.aiPow, raceFeel.js aiPower)
        drive = thr * P.P * 0.88 * pcurve(Math.max(eng, 1000) / P.redline) / Math.max(u, 2.2) * Math.max(0.25, lim) * (v.aiPow || 1) * (1 + 0.5 * (v.boost || 0) + 0.12 * (v.ers || 0) + 0.16 * (v.sling || 0) * Math.min(1, (v.slingT || 0) / 0.6));   // (v1.6.1 the tow's slingshot: racing.js)
      }
      if (thr <= 0.05 && u > 1) drive = -P.m * G0 * 0.035 * Math.min(1, ph.rpm / 3000);  // engine braking
    } else {
      ph.rpm += (900 + wheelRpm * P.ratios[0] - ph.rpm) * Math.min(1, h * 10);
      // (v1.4.3) a two-wheeler has no reverse gear: the rider's feet down, walking it back, to a slow walk at most
      const walk = P.d?.wheels === 2;
      if (thr > 0) drive = -thr * P.m * G0 * (walk ? 0.24 : 0.35) * Math.max(0, 1 - Math.max(0, -u) / (walk ? 1.9 : 8));
    }
    // ---- loads (longitudinal transfer from last step's acceleration)
    const mg = P.m * G0, dz = P.m * ph.ax * P.cg / P.wb;
    const Fzf = Math.max(mg * 0.12, mg * P.fw - dz), Fzr = Math.max(mg * 0.12, mg * (1 - P.fw) + dz);
    // (driven cars, yours and the racers: tyres a little grippier than the book, for a car that turns and stops)
    const mu = P.mu * aeroGrip(P, Math.abs(u)) * ph.surf * (ctl ? 1.08 : 1) * (RF ? RF.grip : 1) * (v.aiGrip || 1);   // (a race rival's tier tyres: raceFeel.js aiGrip)
    // ---- tyre forces
    const vf = vl + ph.w * P.a, vr = vl - ph.w * P.b;
    const ufw = u * cd + vf * sd, vfw = -u * sd + vf * cd;
    const af = Math.atan2(vfw, Math.max(Math.abs(ufw), 0.8)), ar = Math.atan2(vr, Math.max(Math.abs(u), 0.8));
    const share = P.drive === 'F' ? [1, 0] : P.drive === 'R' ? [0, 1] : [0.4, 0.6];
    const sgnU = Math.abs(u) > 0.05 ? Math.sign(u) : 0;
    // tyres grip a little less per kilogram the harder they're loaded (load sensitivity): braking hard throws load
    // on the front and lifts it off the rear, and without this the front out-gripped the rear and the car swapped ends
    const sens = (Fz, Fz0) => mu * Math.max(0.75, Math.min(1.2, 1 - 0.15 * (Fz - Fz0) / Fz0));
    const capF = sens(Fzf, mg * P.fw) * Fzf, capR = sens(Fzr, mg * (1 - P.fw)) * Fzr;
    let dF = drive * share[0], dR = drive * share[1];
    if (ctl && drive > 0) {
      // traction control: each driven axle gets at most what its tyres can put down while still holding the corner
      // (last step's cornering force), and less again once the tail slides or stability control is at work
      const latF = Math.min(0.95, Math.abs(ph.fyF || 0) / Math.max(1, capF)), latR = Math.min(0.95, Math.abs(ph.fyR || 0) / Math.max(1, capR));
      // (v1.7.14) the margin is for the corner: pulling away straight, the wheel near the centre and nothing sliding,
      // it lets most of the rear's grip be used (as launch control does), so a big rear-drive car isn't held to a
      // hatchback's getaway; turning, the full margin comes back in
      const turn = Math.min(1, 0.25 + latR * 4 + Math.abs(ctl.steer || 0) * 1.5 + Math.abs(ar) * 8);
      const kF = 1 - 0.08 * AS, kR = 0.98 - 0.22 * AS * turn;
      dF = Math.min(dF, capF * kF * Math.sqrt(1 - latF * latF));
      dR = Math.min(dR, capR * kR * Math.sqrt(1 - latR * latR));
      if (!hb && Math.abs(ar) > 0.07) dR *= Math.max(0.15, 1 - (Math.abs(ar) - 0.07) * 9 * AS);
      if (ph.esc) { const cut = Math.max(0.2, 1 - ph.esc * 0.8 * AS); dF *= cut; dR *= cut; }
    }
    // ABS and EBD: the brakes never lock a wheel, and when you steer while braking ABS reserves front lateral grip
    // (~81% of the friction circle at full steer) so trail-braking turns crisply into corners instead of ploughing straight.
    const bF = brk * mg * (ctl ? 1.4 * (0.55 + 0.45 * Math.min(1, Math.max(0, (speed - 3) / 10))) : 1.05);
    let bkF = bF * 0.64, bkR = bF * 0.36;
    if (ctl) {
      const steerDemand = brk > 0 ? Math.min(1, Math.max(Math.abs(ctl.steer || 0), Math.abs(delta) / 0.16)) : 0;
      bkF = Math.min(bkF, capF * (1.04 - 0.42 * steerDemand));
      bkR = Math.min(bkR, capR * Math.max(0.32, 0.8 - 0.08 * Math.min(1, AS) - 0.36 * steerDemand));
    }
    // (v0.98) a kart: one disc on the rear axle and no ABS. Stamp on it and the rears lock: the tyres squeal, the back
    // lets go and wants to come round, so you brake in a straight line and come off it to turn in, as in a real kart
    // (v1.1) with the assists on (Easy) you're braking at the edge of lock and no further, as a good driver does: the
    // binary brake of a touch screen locked the rears on every stop before, and the kart slid about on each one
    if (P.kart) { bkF = 0; bkR = Math.min(bF * 0.85, capR * (ctl ? (A >= 0.5 ? 0.9 : 1.3) : 0.9)); }
    let FxF = dF - sgnU * bkF;
    let FxR = dR - sgnU * bkR;
    let gripR = 1;
    // (the handbrake locks the rear; on the throttle as well it drags less, so the car carries a drift rather than
    // scrubbing to a stop. Let go and the rear hooks up again over a third of a second, not in one step: raceFeel.js)
    // (v0.61.3: less drag than a locked wheel's, 0.5 off the throttle and 0.3 on it, so the car keeps the speed to
    // swing on: steering a moment after pulling it still brings the tail round, instead of the car scrubbing off
    // half its speed first)
    if (hb) { FxR = -sgnU * mu * Fzr * (ctl && thr > 0.3 ? 0.3 : 0.5); gripR = 0.42; }
    if (ctl) { ph.hbG = handbrakeRecover(ph.hbG ?? 1, h, hb); if (!hb) gripR = ph.hbG; }
    if (P.kart) { const lk = bkR / Math.max(1, capR); ph.lock = lk > 0.92 && Math.abs(u) > 2 ? Math.min(1, (lk - 0.92) * 3) : 0; if (ph.lock) gripR = Math.min(gripR, 1 - 0.5 * ph.lock); }
    let spin = 0;
    if (Math.abs(FxF) > capF) { spin = Math.max(spin, (Math.abs(FxF) - capF) / capF); FxF = Math.sign(FxF) * capF; }
    if (Math.abs(FxR) > capR) { spin = Math.max(spin, (Math.abs(FxR) - capR) / capR); FxR = Math.sign(FxR) * capR; }
    // (a chassis that understeers a little at the limit, as road cars are set up: the rear holds a touch more)
    const capRy = capR * gripR * (hb ? 1 : 1 + 0.06 * AS);
    let FyF = -capF * pac(af), FyR = -capRy * pac(ar);
    const limF = Math.sqrt(Math.max(0, capF * capF - FxF * FxF)), limR = Math.sqrt(Math.max(0, capRy * capRy - (hb ? 0 : FxR * FxR)));
    FyF = Math.max(-limF, Math.min(limF, FyF)); FyR = Math.max(-limR, Math.min(limR, FyR));
    // never let a tyre force overshoot (low-speed stability): at most what cancels that axle's lateral speed this step
    const mF = P.m * P.fw, mR = P.m * (1 - P.fw);
    FyF = Math.max(-Math.abs(vfw) * mF / h, Math.min(Math.abs(vfw) * mF / h, FyF));
    FyR = Math.max(-Math.abs(vr) * mR / h, Math.min(Math.abs(vr) * mR / h, FyR));
    // braking can't push a stopped car backwards
    if (brk > 0 || !ctl) { const maxB = Math.abs(u) * P.m / h; const sumX = FxF + FxR; if (Math.abs(sumX) > maxB && drive === 0) { const k = maxB / Math.abs(sumX); FxF *= k; FxR *= k; } }
    // ---- body forces and moment
    let Fx = FxF * cd - FyF * sd + FxR;
    const Fy = FxF * sd + FyF * cd + FyR;
    let Mz = P.a * (FxF * sd + FyF * cd) - P.b * FyR;
    // (tucked in behind another car at speed, racing.js `draft`: up to 30% less drag in its slipstream)
    Fx -= P.kd * (v.lowDrag ? 0.78 : 1) * u * Math.abs(u) * (1 + (dmg[0] + dmg[1]) * 0.3) * (1 - 0.3 * (v.draft || 0)) + (Math.abs(u) > 0.05 ? sgnU * ph.crr * mg : 0);
    // Measured Berkshire slopes influence the car gently; keep the existing easy handling.
    if(Math.abs(u)>0.5 || Math.abs(thr)>0.05)Fx -= mg * Math.max(-0.20,Math.min(0.20,ph.groundGrade || 0)) * 0.55;
    // stability control: the yaw rate the steering asks for (a steady turn of a car that understeers a little),
    // no faster than the grip allows; turning faster than that, or the wrong way, is pulled back as braking the
    // outside front wheel would, and the engine is eased (traction control reads ph.esc next step)
    ph.esc = 0;
    if (ctl && !hb && speed > 5 && u > 2) {
      const usSp = (RF ? RF.usSpeed : 32) + 2 * brk;
      const wRef0 = u * Math.tan(delta) / (P.wb * (1 + (u / usSp) ** 2)), wCap = mu * GRIP_BONUS * G0 * 0.92 / speed;
      const wRef = Math.max(-wCap, Math.min(wCap, wRef0)), over = Math.abs(ph.w) - Math.abs(wRef);
      if ((over > 0.03 && Math.sign(ph.w) === Math.sign(wRef || ph.w)) || (Math.sign(ph.w) !== Math.sign(wRef) && Math.abs(ph.w) > 0.06 && Math.abs(wRef) > 0.02)) {
        Mz -= (ph.w - wRef) * P.Iz * 9 * AS * Math.min(1, (ph.hbAge ?? 9) / 0.6);
        ph.esc = Math.min(1, Math.abs(ph.w - wRef) * 4);
      }
    }
    // on the handbrake: the tail swings round at up to about 100° a second (a little less at low speed), so a
    // handbrake turn brings the car round the corner the same way in every car rather than spinning the light ones
    if (ctl && hb && speed > 3) {
      const wHB = Math.min(1.75, 0.7 + speed * 0.05);
      if (Math.abs(ph.w) > wHB) Mz -= Math.sign(ph.w) * (Math.abs(ph.w) - wHB) * P.Iz * 8;
    }
    // yaw limiter (ESP): stops a spin building beyond what the tyres can hold, unless on the handbrake
    if (ctl && !hb && speed > 6) {
      const wMax = mu * G0 / speed * 1.15 + 0.15;
      if (Math.abs(ph.w) > wMax) Mz -= Math.sign(ph.w) * (Math.abs(ph.w) - wMax) * P.Iz * 6 * P.assist * kn * Math.min(1, 0.3 + 0.7 * (ph.hbAge ?? 9) / 0.6);
    }
    // ---- integrate in the world frame
    const ax = Fx / P.m, ay = Fy / P.m;
    ph.vx += (ax * fx + ay * rx) * h; ph.vz += (ax * fz + ay * rz) * h;
    ph.w += Mz / P.Iz * h;
    if (speed < 0.6 && thr === 0) ph.w *= 0.85;
    if (speed < 0.12 && thr === 0 && (brk > 0 || hb || !ctl)) { ph.vx *= 0.5; ph.vz *= 0.5; }
    // move the centre of gravity, then the body centre with it
    const cgx = P.cgx, oldX=v.x, oldZ=v.z, oldHeading=v.heading;
    let gx = v.x + fx * cgx, gz = v.z + fz * cgx;
    gx += ph.vx * h; gz += ph.vz * h;
    v.heading += ph.w * h;
    v.x = gx - Math.cos(v.heading) * cgx; v.z = gz - Math.sin(v.heading) * cgx;
    // Do not drive into missing world geometry when streaming stalls or at the map edge.
    if(this.G.tiles.vehicleGround && !this.G.tiles.tileAt(v.x,v.z)){
      v.x=oldX;v.z=oldZ;v.heading=oldHeading;ph.vx=ph.vz=ph.w=0;
    }
    // smoothed local accelerations (load transfer next step; body pitch and roll)
    ph.ax += (ax - ph.ax) * Math.min(1, h * 12);
    ph.ay += (ay - ph.ay) * Math.min(1, h * 12);
    ph.slip = Math.max(Math.abs(af) > 0.16 ? (Math.abs(af) - 0.16) * 4 : 0, Math.abs(ar) > 0.15 ? (Math.abs(ar) - 0.15) * 4 : 0, spin * 1.5, hb && speed > 3 ? 1 : 0, brk > 0.9 && speed > 3 && ph.surf < 0.8 ? 0.5 : 0);
    ph.slip = Math.min(1, ph.slip) * Math.min(1, speed / 4);
    ph.thr = thr; ph.brk = brk; ph.hb = hb; ph.fyF = FyF; ph.fyR = FyR;
  }
  // ------------------------------------------------------------------ collisions
  // returns the largest closing speed resolved (m/s)
  collide(v, ph, P, h, byPlayer) {
    const fx = Math.cos(v.heading), fz = Math.sin(v.heading), rx = -fz, rz = fx;
    const hl = P.L / 2, hw = P.W / 2;
    const cgx = P.cgx, gx = v.x + fx * cgx, gz = v.z + fz * cgx;
    let worst = 0;
    // (v1.2.8) the car's twelve sample points round its outline, in the world, worked out once (they were made again,
    // each as a new array, for every wall and building near the car: ~110 KB of garbage a frame while driving), and
    // the contacts list reused: nothing holds on to it after this
    const SW = this._sw ||= new Float64Array(24), vx0 = v.x, vz0 = v.z;
    for (let k = 0; k < 12; k++) { const lx = SAMPLE_X[k] * hl, lz = SAMPLE_Z[k] * hw; SW[k * 2] = vx0 + fx * lx + rx * lz; SW[k * 2 + 1] = vz0 + fz * lx + rz * lz; }
    const contacts = this._contacts ||= []; contacts.length = 0;
    // building corners poking into the car's sides (and the broken jambs of a hole the car's gone into)
    const corner = (x, z) => {
      const dx = x - vx0, dz = z - vz0, lx = dx * fx + dz * fz, lz = dx * rx + dz * rz;
      if (Math.abs(lx) >= hl || Math.abs(lz) >= hw) return;
      const px = hl - Math.abs(lx), pz = hw - Math.abs(lz);
      if (px < pz) contacts.push([x, z, -fx * Math.sign(lx), -fz * Math.sign(lx), px]);
      else contacts.push([x, z, -rx * Math.sign(lz), -rz * Math.sign(lz), pz]);
    };
    for (const c of this.cand) {
      const n0 = contacts.length;
      if (c.b && c.b.broken) continue;
      if (c.k === 'poly') {
        const { P: Q, s, n } = c;
        for (let k = 0; k < 24; k += 2) {
          const x = SW[k], z = SW[k + 1];
          if (!pointInRing(Q, s, n, x, z)) continue;
          // (v1.2) in a hole knocked through the wall: the room behind it holds the car, not the outside wall
          if (c.bd) { const pc = this.G.buildingDamage.pocket(c.bd, x, z); if (pc === FREE) continue; if (pc) { contacts.push([x, z, pc[0], pc[1], pc[2] + 0.01, pc[3] ? { back: pc[3] } : null]); continue; } }
          let best = 1e9, bx = 0, bz = 0;
          for (let i = 0, j = n - 1; i < n; j = i++) {
            const ax = Q[(s + j) * 2], az = Q[(s + j) * 2 + 1], ex = Q[(s + i) * 2] - ax, ez = Q[(s + i) * 2 + 1] - az, L2 = ex * ex + ez * ez || 1;
            let t = ((x - ax) * ex + (z - az) * ez) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
            const px = ax + ex * t, pz = az + ez * t, d = (px - x) ** 2 + (pz - z) ** 2;
            if (d < best) { best = d; bx = px; bz = pz; }
          }
          const d = Math.sqrt(best) || 1e-4;
          if (d < 2.5) contacts.push([x, z, (bx - x) / d, (bz - z) / d, d + 0.01, c]);
        }
        for (let i = 0; i < n; i++) corner(Q[(s + i) * 2], Q[(s + i) * 2 + 1]);
        if (c.bd) for (const b of c.bd) if (b.D > 0.35) for (let sg = -1; sg <= 1; sg += 2) corner(b.cx + b.tx * sg * b.hwIn, b.cz + b.tz * sg * b.hwIn);
      } else if (c.k === 'wall') {
        const { P: Q, s } = c, ax = Q[s * 2], az = Q[s * 2 + 1], ex = Q[s * 2 + 2] - ax, ez = Q[s * 2 + 3] - az, L2 = ex * ex + ez * ez || 1;
        const T = c.T || 0.16;
        for (let k = 0; k < 24; k += 2) {
          const x = SW[k], z = SW[k + 1];
          let t = ((x - ax) * ex + (z - az) * ez) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz);
          if (d < T) {
            // push to the side of the wall the car's centre is on
            const L = Math.sqrt(L2), nx0 = -ez / L, nz0 = ex / L, side = Math.sign((gx - ax) * nx0 + (gz - az) * nz0) || 1;
            const sd = ((x - ax) * nx0 + (z - az) * nz0) * side;
            contacts.push([x, z, nx0 * side, nz0 * side, T - sd]);
          }
        }
        corner(ax, az); corner(ax + ex, az + ez);   // (the wall's two ends: the same test as a building's corners)
      } else {
        // post: circle against the car's box
        const ddx = c.x - vx0, ddz = c.z - vz0, lx = ddx * fx + ddz * fz, lz = ddx * rx + ddz * rz;
        const qx = Math.max(-hl, Math.min(hl, lx)), qz = Math.max(-hw, Math.min(hw, lz));
        const dx = lx - qx, dz = lz - qz, d = Math.hypot(dx, dz);
        if (d < c.r && d > 1e-4) {
          const nlx = -dx / d, nlz = -dz / d;     // push the car away from the post
          const x = vx0 + fx * qx + rx * qz, z = vz0 + fz * qx + rz * qz;
          contacts.push([x, z, fx * nlx + rx * nlz, fz * nlx + rz * nlz, c.r - d]);
        } else if (d <= 1e-4) {
          const px = hl - Math.abs(lx), pz = hw - Math.abs(lz);
          if (px < pz) contacts.push([c.x, c.z, -fx * Math.sign(lx), -fz * Math.sign(lx), px + c.r]); else contacts.push([c.x, c.z, -rx * Math.sign(lz), -rz * Math.sign(lz), pz + c.r]);
        }
      }
      if (c.b && contacts.length > n0) this.giveWay(v, ph, P, c.b, contacts, n0, cgx, fx, fz, rx, rz);
    }
    // static contacts: resolve the deepest few
    contacts.sort((a, b) => b[4] - a[4]);
    let broke = null;
    for (let i = 0; i < Math.min(4, contacts.length); i++) {
      const [x, z, nx, nz, depth, cc] = contacts[i];
      if (broke && cc && (cc === broke || (cc.back && cc.back === broke.back))) continue;   // (the wall it's just gone through)
      const cvx = v.x + fx * cgx, cvz = v.z + fz * cgx;
      const r0x = x - cvx, r0z = z - cvz;
      const vn = this.pointVel(ph, r0x, r0z, nx, nz);
      let pass = 0;
      if (vn < 0) {
        // (v1.2) hard enough into a building's wall, the wall gives (buildingDamage.js): a hole the shape of the hit, and
        // at speed the car goes on through into the room behind, losing most of its speed to the bricks
        // (v1.2.2) in a race too, for the player (the AI racers keep to the road); and a car that's gone into the room
        // hard enough goes on through the house and out of its back wall
        const raceMe = !!(this.G.racing?.race && v.player);
        if (cc && -vn > BREACH_SPEED && this.G.buildingDamage && !(v.racer && this.G.racing?.race && !v.player)) {
          if (cc.back) { const k = this.G.buildingDamage.punchOut(cc.back, v, -vn, raceMe ? 9 : 16); if (k > 0) { pass = raceMe ? Math.max(k, 0.7) : k; broke = cc; } }
          else {
            const r = this.G.buildingDamage.hit(v, x, z, -vn, nx, nz, cc);
            if (r && r.pass > 0) { pass = raceMe ? Math.max(r.pass, 0.6) : r.pass; broke = cc; }
          }
        }
        const bvx = ph.vx, bvz = ph.vz;
        // (a driven car glancing off a wall slides along it and keeps most of its speed; a square hit still stops it)
        const vt = byPlayer ? this.pointVel(ph, r0x, r0z, -nz, nx) : 0;
        worst = Math.max(worst, this.impulseStatic(v, ph, P, r0x, r0z, nx, nz, vn * (1 - pass), pass ? 0 : byPlayer ? wallBounce(vn, vt) : 0.12, byPlayer ? wallFriction(vn, vt) * (this.G.racing?.race && v.player ? RACE_WALL : 1) : 0.35));
        if (pass) this.events.push({ x, z, speed: -vn });
        this.kick(v, ph.vx - bvx, ph.vz - bvz, fx, fz, rx, rz);
        if (-vn > 3) this.G.breakables?.crash(v, x, z, -vn, nx, nz, null);
      }
      if (pass) continue;
      // grinding along: sparks from the contact
      if (i === 0 && this.G.breakables) { const tv = Math.abs(this.pointVel(ph, r0x, r0z, -nz, nx)); if (tv > 4) this.G.breakables.scrape(x, v.y || 0, z, ph.vx, ph.vz, tv); }
      v.x += nx * Math.min(depth, 0.5) * 0.85; v.z += nz * Math.min(depth, 0.5) * 0.85;
    }
    if (contacts.length) ph.scrape = Math.max(ph.scrape, Math.min(1, Math.hypot(ph.vx, ph.vz) / 8));
    // ---- other vehicles
    for (const o of this.others) {
      if (o === v || o.dead) continue;
      const od = o.def, hit = obb(v.x, v.z, v.heading, P.L, P.W, o.x, o.z, o.heading, od.L, od.W);
      if (!hit) continue;
      const [nx, nz, depth, cx, cz] = hit;      // n points from o towards v
      const Po = paramsFor(o), oph = this.ph(o);
      const oLoose = this.loose.has(o);
      // two cars that are both driven through this physics (the player's and a police car in a pursuit, wanted.js,
      // or two police cars): a real two-body hit, each pushed by the other, neither turned into a crashed wreck
      const pair = (o.driven || o.player) && (v.driven || v.player);
      // velocity of o: loose and driven bodies carry their own; traffic moves along its heading; parked cars stand still
      const own = oLoose || pair;
      const ovx = own ? oph.vx : o.parked ? 0 : Math.cos(o.heading) * (o.v || 0), ovz = own ? oph.vz : o.parked ? 0 : Math.sin(o.heading) * (o.v || 0);
      const ow = own ? oph.w : 0;
      const ocx = o.x + Math.cos(o.heading) * Po.cgx, ocz = o.z + Math.sin(o.heading) * Po.cgx;
      const ra = [cx - (v.x + fx * cgx), cz - (v.z + fz * cgx)], rb = [cx - ocx, cz - ocz];
      const va = [ph.vx - ph.w * ra[1], ph.vz + ph.w * ra[0]], vb = [ovx - ow * rb[1], ovz + ow * rb[0]];
      const vn = (va[0] - vb[0]) * nx + (va[1] - vb[1]) * nz;
      const pushShare = Po.m / (P.m + Po.m);
      if (vn < 0) {
        const rna = ra[0] * nz - ra[1] * nx, rnb = rb[0] * nz - rb[1] * nx;
        // crumple zones soak up a crash: very little bounce. And a car you hit (not one being driven through this
        // physics) takes it as if braced, as one and a half times its mass: it lurches, slews and stops in a few
        // metres instead of being flung off down the road, and yours stops harder for it
        const e = pair ? 0.12 : 0.05, mB = pair ? Po.m : Po.m * 1.8, IB = pair ? Po.Iz : Po.Iz * 1.8;
        // a gentle nudge against moving traffic: that car keeps its line (its driver brakes for us)
        let invB = 1 / mB + rnb * rnb / IB;
        const jTry = -(1 + e) * vn / (1 / P.m + rna * rna / P.Iz + invB);
        const dvB = jTry / mB;
        const kinematic = !oLoose && !o.parked && dvB < 1.6 && !o.player && !pair;
        if (kinematic) invB = 0;
        const j = -(1 + e) * vn / (1 / P.m + rna * rna / P.Iz + invB);
        ph.vx += j * nx / P.m; ph.vz += j * nz / P.m; ph.w += rna * j / P.Iz;
        // a hard hit: the front crumples and takes much of the speed you had left with it, so you don't go on
        // shoving the other car down the road
        if (!pair && !kinematic && -vn > 5) {
          // (as much as the other weighs against you: a bicycle hardly slows a car)
          const left = -(ph.vx * nx + ph.vz * nz), extra = Math.min(left, Math.min(7, 0.42 * (-vn - 5)) * Math.min(1, Po.m / P.m));
          if (extra > 0) { ph.vx += nx * extra; ph.vz += nz * extra; }
        }
        // friction along the contact (scraping down a car's side)
        const tx = -nz, tz = nx, vt = (va[0] - vb[0]) * tx + (va[1] - vb[1]) * tz;
        const rta = ra[0] * tz - ra[1] * tx, rtb = rb[0] * tz - rb[1] * tx;
        let jt = -vt / (1 / P.m + rta * rta / P.Iz + (kinematic ? 0 : 1 / mB + rtb * rtb / IB));
        // (v0.67) two racers rubbing in a race slide off each other: a third of the scrape (it took the speed out of
        // every touch, so a nudge felt like a crash)
        const raceRub = pair && !!this.G.racing?.race && (v.racer || v.player) && (o.racer || o.player), mu = raceRub ? 0.1 : 0.3;
        jt = Math.max(-mu * j, Math.min(mu * j, jt));
        ph.vx += jt * tx / P.m; ph.vz += jt * tz / P.m; ph.w += rta * jt / P.Iz;
        this.kick(v, (j * nx + jt * tx) / P.m, (j * nz + jt * tz) / P.m, fx, fz, rx, rz);
        if (-vn > 3) this.G.breakables?.crash(v, cx, cz, -vn, nx, nz, o);
        if (Math.abs(vt) > 4) this.G.breakables?.scrape(cx, v.y || 0, cz, ph.vx, ph.vz, Math.abs(vt));
        if (pair) {
          oph.vx -= (j * nx + jt * tx) / Po.m; oph.vz -= (j * nz + jt * tz) / Po.m; oph.w -= (rnb * j + rtb * jt) / Po.Iz;
          const pc = v.player && o.driven ? v : o.player && v.driven ? o : null;
          // (a police PIT: the stability control can't hold the tail for a second. Not a rival's touch in a race, v0.67)
          if (pc && -vn > 1.2 && !raceRub) pc.knockT = Math.max(pc.knockT || 0, 1.1);
          if (Math.abs(vn) > 1.5) this.G.events.emit('vehicleHit', { by: v, other: o, speed: Math.abs(vn) });
          this.damage(o, Po, cx, cz, j / Po.m);
          const ofx = Math.cos(o.heading), ofz = Math.sin(o.heading);
          this.kick(o, -(j * nx + jt * tx) / Po.m, -(j * nz + jt * tz) / Po.m, ofx, ofz, -ofz, ofx);
        } else if (!kinematic && !o.player) {
          const ophL = this.makeLoose(o);
          ophL.vx -= (j * nx + jt * tx) / mB; ophL.vz -= (j * nz + jt * tz) / mB; ophL.w -= (rnb * j + rtb * jt) / IB;
          if (!o.parked && !o.crashed && Math.abs(vn) > 2.5) this.G.events.emit('vehicleHit', { by: v, other: o, speed: Math.abs(vn) });
          if (!o.parked) { o.crashed = true; o.hazard = true; o.v = 0; }
          this.damage(o, Po, cx, cz, j / Po.m);
          const ofx = Math.cos(o.heading), ofz = Math.sin(o.heading);
          // (the body lurches with the whole of the blow, even if the car itself is shoved less)
          this.kick(o, -(j * nx + jt * tx) / Po.m * 1.4, -(j * nz + jt * tz) / Po.m * 1.4, ofx, ofz, -ofz, ofx);
        }
        this.damage(v, P, cx, cz, j / P.m);
        // (v1.3.6) a scrambler bumped by another rider in a race (or by a car) stays on: the knock counts for less
        // towards being thrown off (mxMotion.js mxImpact, from 6.5 m/s), so it takes a proper hit, about 12 m/s head
        // on into a rival (9 into anything else), to come off; walls, trees and landings count in full
        const bikeK = v.model === 'dirtbike' ? ((o.racer || o.player) && (v.racer || v.player) && this.G.racing?.race ? 0.55 : 0.75) : 1;
        worst = Math.max(worst, -vn * bikeK);
        if (-vn > 1) this.events.push({ x: cx, z: cz, speed: -vn, car: 1 });   // (car on car: playerVoice.js)
      }
      // separate: loose and parked cars share the correction by mass, moving traffic does not budge
      const share = this.loose.has(o) || (o.parked && !o.player) || pair ? pushShare : 1;
      v.x += nx * depth * share; v.z += nz * depth * share;
      if (share < 1) { o.x -= nx * depth * (1 - share); o.z -= nz * depth * (1 - share); }
    }
    return worst;
  }
  // something that can give way (breakables.js) is in contact: below its breaking speed it stays a solid
  // obstacle; above it, it breaks and the car ploughs on, losing some speed and maybe a little paint
  giveWay(v, ph, P, b, contacts, n0, cgx, fx, fz, rx, rz) {
    let k = n0; for (let i = n0 + 1; i < contacts.length; i++) if (contacts[i][4] > contacts[k][4]) k = i;
    const [x, z, nx, nz] = contacts[k];
    const r0x = x - (v.x + fx * cgx), r0z = z - (v.z + fz * cgx);
    const closing = -this.pointVel(ph, r0x, r0z, nx, nz);
    if (!breaks(b, v, closing, this.G.time || 0, !!(v.racer && this.G.racing?.race))) { if (closing > 4) this.G.breakables?.bump(b, closing, nx, nz); return; }
    contacts.length = n0;
    const loss = this.G.breakables.smash(b, v, x, z, nx, nz, closing);
    const rn = r0x * nz - r0z * nx, j = loss / (1 / P.m + rn * rn / P.Iz * 0.35);
    ph.vx += j * nx / P.m; ph.vz += j * nz / P.m; ph.w += rn * j / P.Iz * 0.35;
    this.kick(v, j * nx / P.m, j * nz / P.m, fx, fz, rx, rz);
    if (b.S.dmg) this.damage(v, P, x, z, closing * b.S.dmg * 0.25);
    if (b.S.dmg >= 0.8) this.events.push({ x, z, speed: loss * 1.3 });
  }
  // the sprung body lurches with a sudden change of velocity (vehicles.js adds it to pitch and roll)
  kick(v, dvx, dvz, fx, fz, rx, rz) {
    const k = v._kick || (v._kick = [0, 0]);
    k[0] = Math.max(-14, Math.min(14, k[0] + dvx * fx + dvz * fz));
    k[1] = Math.max(-14, Math.min(14, k[1] + dvx * rx + dvz * rz));
  }
  // report the hardest impact since the last flush (sound, camera shake, pedestrians, police)
  flush(v) {
    if (!this.events.length) return 0;
    let e = this.events[0]; for (const x of this.events) if (x.speed > e.speed) e = x;
    this.events.length = 0;
    if (e.speed > 1.2) this.G.events.emit('impact', { speed: e.speed, x: e.x, z: e.z, v, car: !!e.car });
    return e.speed;
  }
  pointVel(ph, rx_, rz_, nx, nz) { return (ph.vx - ph.w * rz_) * nx + (ph.vz + ph.w * rx_) * nz; }
  impulseStatic(v, ph, P, r0x, r0z, nx, nz, vn, e, muC) {
    const rn = r0x * nz - r0z * nx;
    const j = -(1 + e) * vn / (1 / P.m + rn * rn / P.Iz);
    ph.vx += j * nx / P.m; ph.vz += j * nz / P.m; ph.w += rn * j / P.Iz;
    const tx = -nz, tz = nx, vt = (ph.vx - ph.w * r0z) * tx + (ph.vz + ph.w * r0x) * tz, rt = r0x * tz - r0z * tx;
    let jt = -vt / (1 / P.m + rt * rt / P.Iz); jt = Math.max(-muC * j, Math.min(muC * j, jt));
    ph.vx += jt * tx / P.m; ph.vz += jt * tz / P.m; ph.w += rt * jt / P.Iz;
    this.damage(v, P, v.x + r0x, v.z + r0z, j / P.m);
    if (-vn > 1) this.events.push({ x: v.x + r0x, z: v.z + r0z, speed: -vn });
    return -vn;
  }
  // dent the zone nearest the contact; dv is the change of velocity the hit caused (m/s). The dents are what you
  // see; the engine (v.eng, 0 sound to 1 wrecked) wears separately, mostly from hits to the front, and it's that
  // which makes a car smoke (from 0.6) and in the end catch fire (emergency.js): it takes several hard crashes
  damage(v, P, x, z, dv) {
    if (dv < 2.2) return;
    const d = v.dmg || (v.dmg = [0, 0, 0, 0]);
    const fx = Math.cos(v.heading), fz = Math.sin(v.heading), dx = x - v.x, dz = z - v.z;
    const lx = dx * fx + dz * fz, lz = -dx * fz + dz * fx;
    const amt = Math.min(0.45, (dv - 2.2) / 20) * armourK(v);   // (armour plating takes some of it, carCustom.js)
    // (engine wear half what it was: a car takes twice the punishment before it smokes and goes up; none in a race)
    if (!(v.racer && this.G.racing?.race)) v.eng = Math.min(1.2, (v.eng || 0) + amt * (lx > P.L * 0.2 ? 0.25 : 0.08));
    const ex = Math.abs(lx) / (P.L / 2), ez = Math.abs(lz) / (P.W / 2);
    const end = Math.max(0, Math.min(1, (ex - 0.55) / 0.35)), side = Math.max(0, Math.min(1, (ez - 0.5) / 0.4));
    const wEnd = end * (1 - side * 0.4), wSide = side * (1 - end * 0.4);
    if (lx > 0) d[0] = Math.min(1, d[0] + amt * wEnd); else d[1] = Math.min(1, d[1] + amt * wEnd);
    if (lz < 0) d[2] = Math.min(1, d[2] + amt * wSide); else d[3] = Math.min(1, d[3] + amt * wSide);
    v.dmgT = (v.dmgT || 0) + 1;
  }
  // ------------------------------------------------------------------ after the substeps: ground, pose, wheels
  finish(v, ph, P, dt) {
    const G = this.G, fx = Math.cos(v.heading), fz = Math.sin(v.heading), rx = -fz, rz = fx;
    const isBike = P.d.wheels === 2;
    const a = Math.max(0.2, P.wb / 2);
    const w = isBike ? 0.05 : Math.max(0.15, P.d.track ? P.d.track / 2 + 0.04 : P.W / 2 - 0.105);
    const o = P.d.wx || 0;
    const cx = v.x + fx * o, cz = v.z + fz * o;
    const sample=(x,z,ref)=>G.motocross?.heightAt(x,z) ?? (G.tiles.vehicleGround ? G.tiles.vehicleGround(x,z,ref) : G.tiles.ground(x,z,ref));
    const contact=(f,r)=>{
      // Predict this wheel's elevation from the previous pose: a ramp and a deck
      // can overlap in plan, so all four wheels must stay on the correct level.
      // In Euler(roll, -heading, pitch, 'YXZ'), +X is forward (+pitch raises +X) and
      // +Z is right (rx,rz; +roll lowers +Z and raises -Z).
      const ref=v.y+(o+f)*Math.tan(v.pitch||0)-r*Math.tan(v.roll||0);
      return sample(cx+fx*f+rx*r,cz+fz*f+rz*r,ref) ?? ref;
    };
    const fl=contact(a,-w),fr=contact(a,w),rl=contact(-a,-w),rr=contact(-a,w);
    const pose=wheelPose(fl,fr,rl,rr,sample(v.x,v.z,v.y),a,w,o);
    const ty=pose.y, y0=v.y;
    // (v0.61.4) Off the edge of a road, half on the grass, the pose was snapped to whatever the four wheels found
    // each frame, so the car jolted and shook between the two levels. Now a slope is followed as before (up and
    // down by as much as the speed and a steep grade explain), a bigger drop is fallen under gravity, carrying the
    // speed it was already going down at, a small kerb step up is eased smoothly without sinking tyres on hills,
    // and pitch and roll track the ground.
    const sp=Math.hypot(ph.vx,ph.vz), follow=0.03+0.35*sp*dt;
    let mxEv=null;
    if(v.model==='dirtbike' && (v.player||v.racer) && !v.fallenBike) {
      v.y=mxFlight(v,ty,pose.grade,sp,dt,{slope:pose.pitch,probe:(x,z)=>sample(x,z,v.y),jump:y=>G.motocross?.jumpAt?.(v.x,v.z,y)});
      // (v1.3.5) touched down: the speed it rides away at (a landing on the ramp keeps it; flat, it's lost), a perfect
      // one's push on top; the pitch it flew at brought back to the ground's (a flip's full turns taken off)
      const m=v._mx; mxEv=m.ev;
      if(mxEv?.type==='land'){
        v.pitch=wrapPi(v.pitch||0);
        if(mxEv.grade!=='crash'){const s=Math.hypot(ph.vx,ph.vz);if(s>0.1){const k=Math.min(mxEv.speed,s*1.25)/s;ph.vx*=k;ph.vz*=k;}if(mxEv.boost>0){m.push=mxEv.boost/0.7;m.pushT=0.7;}}
        else{ph.vx*=.25;ph.vz*=.25;ph.w*=.25;}
      }
    }
    else if(ty>=v.y){ const up=ty-v.y; v.y = up<=follow || up>0.6 ? ty : Math.min(ty, Math.max(ty-0.04, v.y+Math.max(follow, up*Math.min(1,dt*18)))); ph.fallV=0; }
    else if(v.y-ty<=follow && !(ph.fallV>0)){v.y=ty;ph.fallV=0;}
    else {ph.fallV=Math.min(25,Math.max(ph.fallV||0,ph.sinkV||0)+9.81*dt);v.y=Math.max(ty,v.y-ph.fallV*dt);if(v.y<=ty+1e-4)ph.fallV=0;}
    ph.sinkV=Math.max(0,(y0-v.y)/Math.max(1e-3,dt));
    const k=Math.min(1,dt*16);
    const mxAir=v.model==='dirtbike' && v._mx?.air, pl=v.model==='dirtbike'?0.62:0.32;
    const pGoal=Math.max(-pl,Math.min(pl,pose.pitch)), rGoal=isBike?0:Math.max(-0.28,Math.min(0.28,pose.roll));
    // (v1.3.5) in the air the bike's pitch is the rider's (mxTricks.js: the stick, the throttle and brake, flips)
    if(mxAir) v.pitch=v._mx.pitch; else v.pitch=(v.pitch??pGoal)+(pGoal-(v.pitch??pGoal))*k;
    v.roll=(v.roll??rGoal)+(rGoal-(v.roll??rGoal))*k;
    if(mxEv) G.mxFx?.event(v, mxEv);
    ph.groundGrade=(ph.groundGrade||0)+(Math.max(-0.2,Math.min(0.2,pose.grade))-(ph.groundGrade||0))*Math.min(1,dt*8);
    const u = ph.vx * fx + ph.vz * fz;
    v.sp = u; v.v = Math.abs(u);
    v.spin = ((v.spin || 0) + (ph.hb ? 0 : u) * dt / P.wr) % (Math.PI * 2);
    v.steer = ph.steer;
    v.rpm = ph.rpm; v.gear = ph.gear;
    ph.scrape *= Math.max(0, 1 - dt * 4);
    if (v.knockT > 0) v.knockT -= dt;
    if (G.tyreFx) G.tyreFx.track(v, P, ph, G.world?.s?.wet || 0);
  }
}

// separating-axis test of two oriented boxes. Returns [nx, nz, depth, contactX, contactZ] with n pointing
// from B to A, or null. The contact point is the deepest corner of either box inside the other.
export function obb(ax, az, ah, aL, aW, bx, bz, bh, bL, bW) {
  const ca = Math.cos(ah), sa = Math.sin(ah), cb = Math.cos(bh), sb = Math.sin(bh);
  const axes = [[ca, sa], [-sa, ca], [cb, sb], [-sb, cb]];
  const dx = ax - bx, dz = az - bz;
  let minO = 1e9, best = null;
  for (const [ux, uz] of axes) {
    const ra = Math.abs(aL / 2 * (ca * ux + sa * uz)) + Math.abs(aW / 2 * (-sa * ux + ca * uz));
    const rb = Math.abs(bL / 2 * (cb * ux + sb * uz)) + Math.abs(bW / 2 * (-sb * ux + cb * uz));
    const dist = dx * ux + dz * uz, o = ra + rb - Math.abs(dist);
    if (o <= 0) return null;
    if (o < minO) { minO = o; const s = Math.sign(dist) || 1; best = [ux * s, uz * s]; }
  }
  // contact: corners of each box inside the other (average of the deepest)
  const corners = (x, z, c, s, L, W) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, k]) => [x + c * L / 2 * i - s * W / 2 * k, z + s * L / 2 * i + c * W / 2 * k]);
  const inside = (px, pz, x, z, c, s, L, W) => { const lx = (px - x) * c + (pz - z) * s, lz = -(px - x) * s + (pz - z) * c; return Math.abs(lx) <= L / 2 && Math.abs(lz) <= W / 2; };
  let sx = 0, sz = 0, n = 0;
  for (const [px, pz] of corners(ax, az, ca, sa, aL, aW)) if (inside(px, pz, bx, bz, cb, sb, bL, bW)) { sx += px; sz += pz; n++; }
  for (const [px, pz] of corners(bx, bz, cb, sb, bL, bW)) if (inside(px, pz, ax, az, ca, sa, aL, aW)) { sx += px; sz += pz; n++; }
  if (!n) { sx = (ax + bx) / 2; sz = (az + bz) / 2; n = 1; }
  return [best[0], best[1], minO, sx / n, sz / n];
}
