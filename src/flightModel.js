// (v1.5.4) The flight models for the aircraft you can fly (flight.js): the helicopter, the light plane and the fighter
// jet, each with its own physics. Pure maths on plain state, no scene: the unit tests fly them too.
//
// Frames: the aircraft's body has its nose along +X, its top along +Y and its right wing along +Z (the models'
// own axes). q turns body into world. w is the body's rates: w.x rolls right, w.z pitches the nose up, -w.y yaws
// right. Integrated q = q * dq(w dt), in fixed 1/120 s substeps.
//
// The two aeroplanes: a real lift / drag polar on the wing. Lift = q̄ S CL(α) at right angles to the airflow, in
// the plane of the flow and the wings' up; CL rises with the angle of attack to CLmax at the stall, then falls
// away (the wing stalls: past it a flat plate's lift and a lot of drag). Drag = q̄ S (CD0 + k CL² + the stalled
// wing's), a transonic drag rise on the jet. Thrust along the nose: the light plane's propeller loses thrust with
// speed, the jet's turbofan keeps it, with an afterburner on top of full throttle. The flight controls are like a
// stability-augmented aeroplane's:
//   pitch  the stick asks for an angle of attack (centred: the trim angle, so it flies itself level at its cruise
//          speed, climbs faster, sinks slower: real speed stability), limited by the g it can pull (4.4 g in the
//          light plane, 9 g in the jet); the light plane can be pulled past the stall, the jet's fly-by-wire won't let
//          it go past 24 degrees. The nose always works back to the airflow, so a stalled wing drops the nose.
//   roll   a roll rate (60 degrees a second in the light plane, 240 in the jet), weaker at low speed; let go and
//          the wings come gently back level (below 70 degrees of bank)
//   yaw    the rudder (and the nose turned into the airflow: no sideslip)
// All of it only as strong as the airflow over the controls (dynamic pressure), so a slow aeroplane is sluggish.
// On the ground: wheels (the tricycle undercarriage's height), rolling friction (brakes 0.55 g), the nosewheel
// steering with the rudder, no sideways slide; it can rotate (nose up) once there's speed.
//
// The helicopter: rotor thrust along its top, spooling up over some six seconds from engine start (thrust goes
// with the rotor speed squared); a collective that asks for a climb rate (centred: hold height); the cyclic asks for
// an attitude (nose down 28 degrees to go forwards, banked 30 to go sideways) and, let go, it brakes itself to a
// hover; pedals (yaw rate). Parasite drag (more falling flat than flying forwards), translational lift through
// 8-20 m/s, ground effect within a rotor's width of the ground. Skids on the ground.
//
// What crashes it (flight.js does the explosion): touching down too hard (more than ~4.5 m/s down in a plane, 5 in
// the helicopter, 6 in the jet), touching down banked or nose first, a rotor strike (the helicopter tipped over on
// the ground), a building, or the water.
import { Vector3, Quaternion } from 'three';

const G0 = 9.81, RHO = 1.225, DEG = Math.PI / 180, HZ = 120;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the three aircraft
export const SPECS = {
  lightplane: {
    kind: 'plane', name: 'Skylark 172', price: 250000, mass: 1050, S: 16.2, span: 11, CLa: 5.0, a0: 0.075, CLmax: 1.55, aStall: 15 * DEG,
    CD0: 0.031, k: 0.052, CYb: 0.6, thrust: 3300, vProp: 98, ab: 0, nMax: 4.4, aMax: 19 * DEG, roll: 60 * DEG, yaw: 18 * DEG,
    lag: 0.16, kAlpha: 3.2, gear: 0, wheelbase: 1.5, steer: 0.55, crashVs: 4.6, vRotate: 27, spool: 2.5, fuelLph: 36,
    cam: { d: 14, h: 3.6 }, seat: { x: 0.9, y: 1.75, z: 0 },
    arc: { vMin: 22, vRot: 24, vMax: 72, vAb: 0, accel: 6, decel: 4, pitch: 1.15, roll: 2.0, yaw: 0.55, steer: 0.6, crashVs: 8 },
  },
  jet: {
    kind: 'plane', name: 'Kestrel F-9 fighter', price: 1000000, mass: 15500, S: 49, span: 10, CLa: 3.6, a0: 0.035, CLmax: 1.35, aStall: 22 * DEG,
    CD0: 0.021, k: 0.11, CYb: 0.9, thrust: 82000, vProp: 1e9, ab: 52000, nMax: 9, aMax: 24 * DEG, roll: 240 * DEG, yaw: 22 * DEG,
    lag: 0.07, kAlpha: 4.5, gear: 1.05, wheelbase: 4.2, steer: 0.32, crashVs: 6.2, vRotate: 72, spool: 4.5, fuelLph: 3200,
    cam: { d: 24, h: 5 }, seat: { x: 3.6, y: 2.45, z: 0 },
    arc: { vMin: 48, vRot: 52, vMax: 210, vAb: 80, accel: 15, decel: 9, pitch: 1.55, roll: 3.4, yaw: 0.6, steer: 0.4, crashVs: 11 },
  },
  heli: {
    kind: 'heli', name: 'Kingfisher H-5 helicopter', price: 650000, mass: 2600, twr: 1.75, cdaF: 4.6, cdaS: 9, cdaV: 26, R: 5.6,
    climb: 9, sink: 8, pitchMax: 28 * DEG, rollMax: 30 * DEG, yawRate: 95 * DEG, lag: 0.22, gear: 0, crashVs: 5.2, spool: 6.5,
    vMaxF: 72, fuelLph: 280, cam: { d: 18, h: 5.5 }, seat: { x: 2.9, y: 2.0, z: 0 },
  },
};
export const ORDER = ['lightplane', 'heli', 'jet'];

const _v = new Vector3(), _v2 = new Vector3(), _v3 = new Vector3(), _vb = new Vector3(), _f = new Vector3(), _a = new Vector3();
const _q = new Quaternion(), _qi = new Quaternion(), _q2 = new Quaternion();
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);

// a fresh aircraft at rest: on the ground at (x, gy, z), heading h (the game's: +x = 0, toward +z positive)
export function makeState(type, x, gy, z, h) {
  const S = SPECS[type];
  const st = {
    type, spec: S, p: new Vector3(x, gy + S.gear, z), v: new Vector3(), q: new Quaternion().setFromAxisAngle(Y, -h), w: new Vector3(),
    acc: new Vector3(), engine: false, rpm: 0, throttle: 0, ab: 0, thrustN: 0, onGround: true, crashed: null, alpha: 0, beta: 0,
    stall: 0, g: 1, vs: 0, aglHint: 0, sub: 0, brake: 0, hoverT: 0,
  };
  return st;
}
// helpers on the state
export const fwdOf = (st, out = new Vector3()) => out.copy(X).applyQuaternion(st.q);
export const upOf = (st, out = new Vector3()) => out.copy(Y).applyQuaternion(st.q);
export const rightOf = (st, out = new Vector3()) => out.copy(Z).applyQuaternion(st.q);
export function heading(st) { const f = fwdOf(st, _v3); return Math.atan2(f.z, f.x); }
export function pitchAngle(st) { return Math.asin(clamp(fwdOf(st, _v3).y, -1, 1)); }
export function bankAngle(st) { const r = rightOf(st, _v3), u = upOf(st, _v2); return Math.atan2(-r.y, u.y); }   // + = right wing down
// the attitude as (heading, pitch, bank) -> q
export function attitude(h, pitch, bank, out = new Quaternion()) {
  out.setFromAxisAngle(Y, -h);
  out.multiply(_q2.setFromAxisAngle(Z, pitch));
  return out.multiply(_q2.setFromAxisAngle(X, bank));
}

// ---------------------------------------------------------------- the step
// ctl: { pitch, roll, yaw (-1..1; pitch + = stick back / nose up, roll + = right, yaw + = right), throttle 0..1
//        (planes) or collective -1..1 (heli: climb), brake 0..1 (the wheel brakes; in the air the air brake), ab (bool, planes) }
// env: { ground(x, z, y) -> height | null, water(x, z) -> level | null, solid(x, z, y) -> true inside a building }
// Advances dt (substepped). Sets st.crashed to a reason string when it crashes.
export function step(st, ctl, env, dt) {
  if (st.crashed) return st;
  st.sub = Math.min(st.sub + dt, 0.1);
  const h = 1 / HZ;
  while (st.sub >= h && !st.crashed) { st.sub -= h; (st.spec.kind === 'heli' ? stepHeli : env.arcade && st.spec.arc ? stepArcade : stepPlane)(st, ctl, env, h); }
  return st;
}

function integrate(st, h) {
  // rotation: q = q * dq(w h)
  const w = st.w, a = w.length() * h;
  if (a > 1e-9) { _q.setFromAxisAngle(_v.copy(w).normalize(), a); st.q.multiply(_q).normalize(); }
  st.v.addScaledVector(st.acc, h);
  st.p.addScaledVector(st.v, h);
}
const toward = (x, t, h, tau) => x + (t - x) * Math.min(1, h / tau);

// ---------------------------------------------------------------- the aeroplanes
function stepPlane(st, ctl, env, h) {
  const S = st.spec, m = S.mass, v = st.v, V = v.length();
  // the engine: spools to the throttle (the jet's turbines slower than the piston)
  const thrIn = st.engine ? clamp(ctl.throttle ?? 0, 0, 1) : 0;
  st.throttle = toward(st.throttle, thrIn, h, S.spool * 0.25);
  st.rpm = toward(st.rpm, st.engine ? 0.25 + 0.75 * st.throttle : 0, h, S.spool * 0.3);
  st.ab = toward(st.ab, st.engine && S.ab && ctl.ab && st.throttle > 0.95 ? 1 : 0, h, 0.6);
  const T = (S.thrust * st.throttle * Math.max(0.15, 1 - V / S.vProp) + S.ab * st.ab) * (st.engine ? 1 : 0);
  st.thrustN = T;
  // the airflow in the body's frame
  _qi.copy(st.q).invert();
  const vb = _vb.copy(v).applyQuaternion(_qi);
  const alpha = V > 1 ? Math.atan2(-vb.y, Math.max(0.1, vb.x)) : 0, beta = V > 1 ? Math.atan2(vb.z, Math.max(0.1, Math.abs(vb.x))) : 0;
  st.alpha = alpha; st.beta = beta;
  const qbar = 0.5 * RHO * V * V, aw = alpha + S.a0;
  // lift: linear to the stall, then a falling, flat-plate lift
  let CL, stalled = 0;
  if (Math.abs(aw) < S.aStall) CL = S.CLa * aw;
  else { stalled = smooth(S.aStall, S.aStall + 6 * DEG, Math.abs(aw)); CL = Math.sign(aw) * Math.max(0.95 * Math.abs(Math.sin(2 * aw)), S.CLa * S.aStall * (1 - stalled) + 0.95 * Math.abs(Math.sin(2 * aw)) * stalled); }
  CL = Math.sign(CL) * Math.min(Math.abs(CL), S.CLmax * (1 - stalled * 0.25));
  st.stall = stalled;
  const wave = S.ab ? 0.032 * smooth(285, 345, V) : 0;
  const CD = S.CD0 + wave + S.k * CL * CL + 1.15 * Math.sin(alpha) ** 2 * (0.3 + stalled) + (st.onGround ? 0 : clamp(ctl.brake || 0, 0, 1) * 0.06);   // (v1.6.2: the air brake, L2)
  const f = _f.set(0, -m * G0, 0);
  if (V > 0.5) {
    const vh = _v.copy(v).divideScalar(V), right = rightOf(st, _v2);
    // lift at right angles to the flow, in the flow / wing-up plane
    const ldir = _v3.crossVectors(right, vh); const ll = ldir.length();
    if (ll > 1e-4) f.addScaledVector(ldir.divideScalar(ll), qbar * S.S * CL);
    f.addScaledVector(vh, -qbar * S.S * CD);
    // the fin's side force (against a sideslip)
    f.addScaledVector(right, -qbar * S.S * S.CYb * beta * 0.25);
  }
  f.addScaledVector(fwdOf(st, _v3), T);
  // ---- the flight controls (body rates), as strong as the airflow over them
  const auth = clamp(qbar / (0.5 * RHO * (S.vRotate * 1.25) ** 2), 0.08, 1);
  // the stick asks for a load factor (g), like a fly-by-wire jet's: centred, the g that holds the flight path where it
  // is (and the height through a turn up to 60 degrees of bank), back to the g limit, forward to -1.5 g (-0.5 in the
  // light plane). That g wants an angle of attack: the light plane can be pulled past the stall (and centred, it
  // won't stall itself: as it slows, the nose drops); the jet's limiter holds it at 24 degrees
  const bank0 = bankAngle(st), gam = V > 1 ? Math.asin(clamp(v.y / V, -1, 1)) : 0;
  const ps = clamp(ctl.pitch || 0, -1, 1);
  const n0 = Math.abs(bank0) < 75 * DEG ? Math.min(S.nMax * 0.6, Math.cos(gam) / Math.max(0.5, Math.cos(bank0))) : Math.cos(gam) * Math.max(0, Math.cos(bank0));
  const nNeg = S.ab ? 1.5 : 0.5;
  const nCmd = ps >= 0 ? n0 + ps * (S.nMax - n0) : n0 + ps * (n0 + nNeg);
  const aFor = n => qbar > 1 ? n * m * G0 / (qbar * S.S * S.CLa) - S.a0 : S.aMax;
  const aHand = Math.abs(ps) < 0.05 ? S.aStall * (S.ab ? 1 : 0.85) : S.aMax;
  const aCmd = clamp(aFor(nCmd), -S.aMax * 0.5, aHand);
  // how fast the flow itself is turning (the nose follows it), in the body frame
  const wPath = V > 3 ? _v2.crossVectors(v, st.acc).divideScalar(V * V).applyQuaternion(_qi) : _v2.set(0, 0, 0);
  const bank = bank0, rs = clamp(ctl.roll || 0, -1, 1);
  let pT, rT, yT;
  if (st.onGround) {
    // on the wheels: rotate once there's flying speed, steer with the rudder (or the stick's roll), no roll
    pT = clamp(((ps > 0 && V > S.vRotate * 0.85 ? ps * 11 * DEG : 0) - pitchAngle(st)) * 2.5, -0.3, 0.3);   // (rotating: up to 11 degrees, short of a tail strike)
    const steer = clamp((ctl.yaw || 0) + rs * 0.6, -1, 1);
    yT = -steer * S.steer * clamp(V / 6, 0, 1) * (1 - clamp((V - 25) / 60, 0, 0.7));
    rT = 0;
  } else {
    pT = wPath.z + S.kAlpha * (aCmd - alpha) * Math.max(auth, 0.35);
    // let go: the wings come back level (gently), below 70 degrees of bank
    rT = Math.abs(rs) > 0.05 ? rs * S.roll * auth : Math.abs(bank) < 70 * DEG ? clamp(-bank * 0.9, -0.5, 0.5) * auth : 0;
    yT = wPath.y * 0.5 - 2.4 * beta * Math.max(auth, 0.3) - (ctl.yaw || 0) * S.yaw * auth;
  }
  const lag = S.lag / Math.max(0.35, Math.sqrt(auth));
  st.w.x = toward(st.w.x, rT, h, lag); st.w.y = toward(st.w.y, yT, h, lag); st.w.z = toward(st.w.z, pT, h, lag);
  // ---- the ground
  const gy = env.ground(st.p.x, st.p.z, st.p.y) ?? -1e9, wy = env.water?.(st.p.x, st.p.z);
  const gearY = gy + S.gear;
  st.acc.copy(f).divideScalar(m);
  st.g = V > 1 ? _a.copy(f).addScaledVector(Y, m * G0).dot(upOf(st, _v3)) / (m * G0) : 1;
  if (st.p.y <= gearY + 0.05) {
    // wheels on (or into) the ground
    if (!st.onGround) {
      const pitch = pitchAngle(st);
      if (v.y < -S.crashVs) { st.crashed = 'hard'; return; }
      if (Math.abs(bank) > 18 * DEG) { st.crashed = 'wingtip'; return; }
      if (pitch < -9 * DEG) { st.crashed = 'nose'; return; }
    }
    if (wy != null && wy > gy - 0.1) { st.crashed = 'water'; return; }
    st.onGround = true;
    if (st.p.y < gearY) st.p.y = gearY;
    if (v.y < 0) v.y = 0;
    // normal force cancels what pushes it into the ground
    if (st.acc.y < 0) st.acc.y = 0;
    // friction: rolling (or brakes) along the nose, the tyres' grip across it
    const fw = fwdOf(st, _v3); fw.y = 0; fw.normalize();
    const along = v.x * fw.x + v.z * fw.z, latx = v.x - fw.x * along, latz = v.z - fw.z * along;
    const mu = 0.025 + 0.55 * clamp(ctl.brake || 0, 0, 1);
    const dec = mu * G0 * Math.sign(along);
    if (Math.abs(along) < Math.abs(dec) * h && T < m * G0 * 0.03) { v.x -= fw.x * along; v.z -= fw.z * along; }
    else { st.acc.x -= fw.x * dec; st.acc.z -= fw.z * dec; }
    const kLat = Math.min(1, h * 12); v.x -= latx * kLat; v.z -= latz * kLat;
    // level the wings, and the nose no lower than level on its wheels
    const hd = heading(st), pitch = pitchAngle(st);
    const pClamp = Math.max(0, pitch);
    if (Math.abs(bank) > 1e-4 || pitch < 0) attitude(hd, pClamp, bank * (1 - Math.min(1, h * 10)), st.q);
    if (pClamp > 0 && st.w.z < 0 && pitch <= 0.001) st.w.z = 0;
    // a nose up on the ground falls back down when there's no lift for it
    // lifted off?
    if (st.acc.y > 0.4 && V > S.vRotate * 0.8) st.onGround = false;
  } else st.onGround = false;
  if (env.solid?.(st.p.x, st.p.z, st.p.y)) { st.crashed = 'building'; return; }
  if (wy != null && st.p.y < wy + 0.6 && wy > gy) { st.crashed = 'water'; return; }
  integrate(st, h);
  if (st.onGround && st.p.y < gearY) st.p.y = gearY;
  st.vs = v.y;
}

// ---------------------------------------------------------------- (v1.6.1) the aeroplanes, arcade (the game's default)
// Flown the way action games fly them: the plane goes where its nose points, at a speed the throttle sets (the
// afterburner on top), losing speed climbing and gaining it diving. The stick turns it at a steady rate (pitch,
// roll; the rudder yaws), a banked plane turns the way it's banked, and let go below 60 degrees of bank it rolls
// itself gently level. Too slow and it mushes, the nose dropping until it has speed again: it doesn't spin in. On the
// runway it rolls up to speed, and back on the stick past the rotate speed it lifts off. A firm landing is fine; only
// a very hard one, a wingtip or nose first, a building or the water crash it.
function stepArcade(st, ctl, env, h) {
  const S = st.spec, A = S.arc, v = st.v;
  const thrIn = st.engine ? clamp(ctl.throttle ?? 0, 0, 1) : 0;
  st.throttle = toward(st.throttle, thrIn, h, 0.35);
  st.rpm = toward(st.rpm, st.engine ? 0.25 + 0.75 * st.throttle : 0, h, 0.5);
  st.ab = toward(st.ab, st.engine && A.vAb && ctl.ab && st.throttle > 0.95 ? 1 : 0, h, 0.4);
  st.thrustN = (S.thrust * st.throttle + S.ab * st.ab) * (st.engine ? 1 : 0);
  const fwd = fwdOf(st, _v3), bank = bankAngle(st), pitch = pitchAngle(st);
  let spd = st.spd ?? Math.max(0, v.dot(fwd));
  // the speed: towards what the throttle asks for (on the ground from a standstill), gravity along the flight path
  let tgt = st.onGround ? (A.vMax * 0.6) * st.throttle + A.vAb * 0.5 * st.ab : A.vMin * 0.85 + (A.vMax - A.vMin * 0.85) * st.throttle + A.vAb * st.ab;
  // (v1.6.2) L2 up in the air, as GTA's: the air brake. It takes her down towards her gliding speed (where the throttle
  // closed would leave her) whatever the throttle's doing, and slows her twice as hard getting there; never below it
  const airBrake = st.onGround ? 0 : clamp(ctl.brake || 0, 0, 1);
  if (airBrake > 0.02) tgt = Math.max(A.vMin * 0.85, tgt - airBrake * (tgt - A.vMin * 0.85));
  const d = tgt - spd;
  spd += d > 0 ? Math.min(d, A.accel * (0.35 + 0.65 * st.throttle + 0.6 * st.ab) * h) : Math.max(d, -A.decel * h * (st.onGround ? 0.6 : 1) * (1 + airBrake * 1.2));
  if (!st.onGround) spd -= G0 * fwd.y * 0.6 * h;
  if (st.onGround) spd = Math.max(0, spd - clamp(ctl.brake || 0, 0, 1) * 7 * h);
  spd = Math.max(0, spd); st.spd = spd;
  const auth = clamp(spd / A.vMin, 0.25, 1), slow = st.onGround ? 0 : clamp(1 - spd / A.vMin, 0, 1);
  const ps = clamp(ctl.pitch || 0, -1, 1), rs = clamp(ctl.roll || 0, -1, 1), ys = clamp(ctl.yaw || 0, -1, 1);
  let pT, rT, yT;
  if (st.onGround) {
    // rolling: back on the stick past the rotate speed lifts the nose (up to 10 degrees), the rudder (or the stick) steers
    const rot = ps > 0.1 && spd > A.vRot ? ps * 10 * DEG : 0;
    pT = clamp((rot - pitch) * 3, -0.5, 0.6);
    yT = -clamp(ys + rs * 0.7, -1, 1) * A.steer * clamp(spd / 5, 0, 1) * (1 - clamp((spd - 20) / 80, 0, 0.75));
    rT = -bank * 6;
  } else {
    pT = ps * A.pitch * auth;
    rT = Math.abs(rs) > 0.05 ? rs * A.roll * auth : Math.abs(bank) < 60 * DEG ? clamp(-bank * 1.1, -0.9, 0.9) : 0;
    yT = -ys * A.yaw * auth;
    // banked, it turns that way (a coordinated turn), and slow, its nose drops
    const turn = G0 * Math.tan(clamp(bank, -1.35, 1.35)) / Math.max(spd, 25) * 0.85;
    yT += -turn * Math.cos(bank); pT += turn * Math.sin(bank) * 0.6;
    pT -= slow * 1.1 * Math.cos(bank);
  }
  st.w.x = toward(st.w.x, rT, h, 0.08); st.w.y = toward(st.w.y, yT, h, 0.12); st.w.z = toward(st.w.z, pT, h, 0.1);
  // rotate, then fly where the nose points (a little sink when slow; drifting round to the nose in a fraction of a second)
  const w = st.w, a = w.length() * h;
  if (a > 1e-9) { _q.setFromAxisAngle(_v.copy(w).normalize(), a); st.q.multiply(_q).normalize(); }
  const f2 = fwdOf(st, _v3);
  const want = _v2.copy(f2).multiplyScalar(spd); want.y -= slow * slow * 9;
  if (st.onGround) { want.y = Math.max(0, want.y); }
  const k = Math.min(1, h * (st.onGround ? 12 : 5));
  st.acc.copy(want).sub(v).multiplyScalar(k / h);
  v.lerp(want, k);
  // ---- the ground
  const gy = env.ground(st.p.x, st.p.z, st.p.y) ?? -1e9, wy = env.water?.(st.p.x, st.p.z), gearY = gy + S.gear;
  // (on the wheels it stays on them, following the ground, until it's rotated past the rotate speed)
  const liftoff = st.onGround && pitchAngle(st) > 2 * DEG && spd > A.vRot;
  if (st.onGround ? !liftoff && st.p.y < gearY + 1.5 : st.p.y + v.y * h <= gearY + 0.04) {
    if (!st.onGround) {
      if (v.y < -A.crashVs) { st.crashed = 'hard'; return; }
      if (Math.abs(bank) > 35 * DEG) { st.crashed = 'wingtip'; return; }
      if (pitch < -14 * DEG) { st.crashed = 'nose'; return; }
    }
    if (wy != null && wy > gy - 0.1) { st.crashed = 'water'; return; }
    if (!st.onGround) { st.spd = spd * Math.cos(Math.max(0, -pitch)); }
    st.onGround = true; if (v.y < 0) v.y = 0;
    const hd = heading(st), pc = Math.max(0, pitchAngle(st));
    attitude(hd, pc, bankAngle(st) * (1 - Math.min(1, h * 10)), st.q);
    st.p.y = gearY;
  } else { if (liftoff) v.y = Math.max(v.y, 1.5); st.onGround = false; }
  if (env.solid?.(st.p.x, st.p.z, st.p.y)) { st.crashed = 'building'; return; }
  if (wy != null && st.p.y < wy + 0.6 && wy > gy) { st.crashed = 'water'; return; }
  st.p.addScaledVector(v, h);
  if (st.onGround && st.p.y < gearY) st.p.y = gearY;
  st.alpha = slow * 0.25; st.beta = 0; st.stall = slow > 0.5 ? (slow - 0.5) * 2 : 0; st.vs = v.y;
  st.g = 1 + clamp(w.z * spd / G0, -3, 9);
}

// ---------------------------------------------------------------- the helicopter
function stepHeli(st, ctl, env, h) {
  const S = st.spec, m = S.mass, v = st.v;
  st.rpm = toward(st.rpm, st.engine ? 1 : 0, h, S.spool * (st.engine ? 0.35 : 0.8));
  const gy = env.ground(st.p.x, st.p.z, st.p.y) ?? -1e9, wy = env.water?.(st.p.x, st.p.z);
  const agl = st.p.y - S.gear - gy;
  const up = upOf(st, _v3.set(0, 0, 0)), hs = Math.hypot(v.x, v.z);
  // the rotor's thrust: with the rotor speed squared, translational lift, ground effect
  const tl = 1 + 0.14 * smooth(7, 20, hs), ge = 1 + 0.16 * clamp(1 - agl / S.R, 0, 1);
  const Tmax = S.twr * m * G0 * st.rpm * st.rpm * tl * ge;
  // the collective: a climb rate (held height centred); the heli rises off the ground only once spooled
  const c = clamp(ctl.throttle ?? 0, -1, 1), vsT = c >= 0 ? c * S.climb : c * S.sink;
  const want = m * (G0 + 2.2 * (vsT - v.y)) / Math.max(0.35, up.y);
  const T = st.rpm > 0.9 ? clamp(want, 0, Tmax) : clamp(want, 0, Tmax) * smooth(0.5, 0.9, st.rpm) * 0.92;
  st.thrustN = T; st.throttle = Tmax > 0 ? T / Tmax : 0;
  const f = _f.copy(up).multiplyScalar(T); f.y -= m * G0;
  // drag: along, across and through the disc (falling flat on it is a lot of drag)
  _qi.copy(st.q).invert();
  const vb = _vb.copy(v).applyQuaternion(_qi);
  const dragB = _v2.set(-vb.x * Math.abs(vb.x) * S.cdaF, -vb.y * Math.abs(vb.y) * S.cdaV, -vb.z * Math.abs(vb.z) * S.cdaS).multiplyScalar(0.5 * RHO).applyQuaternion(st.q);
  f.add(dragB);
  st.acc.copy(f).divideScalar(m);
  // ---- the cyclic and pedals: an attitude to fly at, and the rates to get there
  const hd = heading(st), pitch = pitchAngle(st), bank = bankAngle(st);
  const ps = clamp(ctl.pitch || 0, -1, 1), rs = clamp(ctl.roll || 0, -1, 1);
  // forward / right speeds over the ground in the heading's frame
  const ch = Math.cos(hd), sh = Math.sin(hd), vf = v.x * ch + v.z * sh, vr = -v.x * sh + v.z * ch;
  // stick forward (pitch < 0) is nose down. Centred, it holds a hover (brakes the drift); held, it flies.
  let pT = ps < -0.05 || ps > 0.05 ? ps * S.pitchMax : clamp(vf * 0.045, -0.35, 0.35);
  let bT = Math.abs(rs) > 0.05 ? rs * S.rollMax : clamp(-vr * 0.06, -0.3, 0.3);
  // flying fast and turning: the pedals and the bank both turn it (the tail's fin weathervanes it into the flow)
  let yawT = -(ctl.yaw || 0) * S.yawRate;
  if (hs > 15) { const flow = Math.atan2(v.z, v.x), dv = Math.atan2(Math.sin(flow - hd), Math.cos(flow - hd)); yawT += -clamp(dv, -0.6, 0.6) * smooth(15, 35, hs) * 1.2; if (Math.abs(bank) > 0.05) yawT += -Math.tan(bank) * G0 / Math.max(hs, 15) * smooth(15, 30, hs) * 0.8; }
  if (st.onGround) { pT = Math.max(-0.05, Math.min(0.05, pT)); bT = 0; if (st.rpm < 0.85) yawT = 0; }
  // turn the attitude error into body rates (pitch and bank as commanded, about the body)
  const kp = 3.2;
  const pRate = clamp((pT - pitch) * kp, -1.3, 1.3), bRate = clamp((bT - bank) * kp, -1.6, 1.6);
  st.w.z = toward(st.w.z, pRate * Math.cos(bank) , h, S.lag);
  st.w.x = toward(st.w.x, bRate, h, S.lag);
  st.w.y = toward(st.w.y, yawT * Math.cos(bank) + pRate * Math.sin(bank) * 0, h, S.lag * 1.4);
  // ---- the ground (skids)
  const gearY = gy + S.gear;
  if (st.p.y <= gearY + 0.03) {
    if (!st.onGround) {
      if (v.y < -S.crashVs) { st.crashed = 'hard'; return; }
      if (Math.abs(bank) > 24 * DEG || Math.abs(pitch) > 24 * DEG) { st.crashed = 'rotor'; return; }
      if (hs > 14) { st.crashed = 'skid'; return; }
    }
    if (wy != null && wy > gy - 0.1) { st.crashed = 'water'; return; }
    st.onGround = true;
    if (st.p.y < gearY) st.p.y = gearY;
    if (v.y < 0) v.y = 0;
    if (st.acc.y < 0) st.acc.y = 0;
    // skids: a lot of friction while the weight's on them
    const load = clamp(1 - T / (m * G0), 0, 1), k = Math.min(1, h * (1 + load * 9));
    v.x -= v.x * k; v.z -= v.z * k;
    attitude(hd, pitch * (1 - Math.min(1, h * 6)), bank * (1 - Math.min(1, h * 6)), st.q);
    if (st.acc.y > 0.05 && st.rpm > 0.9) st.onGround = false;
  } else st.onGround = false;
  if (env.solid?.(st.p.x, st.p.z, st.p.y + 1)) { st.crashed = 'building'; return; }
  if (wy != null && st.p.y < wy + 0.3 && wy > gy) { st.crashed = 'water'; return; }
  integrate(st, h);
  if (st.onGround && st.p.y < gearY) st.p.y = gearY;
  st.alpha = 0; st.beta = 0; st.stall = 0; st.vs = v.y;
  st.g = up.y > 0 ? T / (m * G0) : 0;
}
