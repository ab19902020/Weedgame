// v1.1: the karts rebuilt (the front wheels turn the right way, with Ackermann; the driver's hands stay on the wheel),
// their handling (grippier, a direct rack, no bogging down at full lock, no locked rears on every stop in Easy), the
// tracks' racing line, and the pub games (301 with checkouts, a fruit machine with real reel strips that keeps some of
// what it takes, spin on the white at pool).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { KART_LIVERIES, frontAngles, solveArm, KART_DIM } from '../../../src/kartModel.js';
import { KART_TRACKS, sampleTrack } from '../../../src/kartTracks.js';
import { racingLine } from '../../../src/kartTrackArt.js';
import { CarDynamics } from '../../../src/carPhysics.js';
import { MODELS } from '../../../src/vehicles.js';
import { dartScore, checkout, aimPoint, skillOf, fruitStrips, fruitPay, PoolSim } from '../../../src/pubGames.js';

test('kart steering: positive steer (right) turns both front wheels right, the inside one more', () => {
  const [l, r] = frontAngles(0.3);
  assert.ok(l > 0 && r > 0 && r > l, `right turn: left ${l.toFixed(3)}, right ${r.toFixed(3)}`);
  const [l2, r2] = frontAngles(-0.3);
  assert.ok(l2 < 0 && r2 < 0 && Math.abs(l2) > Math.abs(r2), 'left turn: the left wheel is inside');
  assert.deepEqual(frontAngles(0), [0, 0]);
  // both wheels' axles meet the rear axle's line at one point (Ackermann)
  const t = KART_DIM.tF - 2 * KART_DIM.kp, R = KART_DIM.wb / Math.tan(0.3);
  assert.ok(Math.abs(KART_DIM.wb / Math.tan(r) - (R - t / 2)) < 1e-6 && Math.abs(KART_DIM.wb / Math.tan(l) - (R + t / 2)) < 1e-6);
});

test("the driver's arms: the hand reaches the rim, both bones keep their length", () => {
  const S = new THREE.Vector3(0.185, 0.555, -0.28);
  for (const T of [new THREE.Vector3(0.12, 0.5, 0.2), new THREE.Vector3(-0.05, 0.62, 0.15), new THREE.Vector3(0.2, 0.45, 0.24)]) {
    const E = solveArm(S, T, new THREE.Vector3(0.8, -0.6, -0.1));
    assert.ok(Math.abs(E.distanceTo(S) - 0.27) < 1e-6, 'upper arm');
    assert.ok(Math.abs(E.distanceTo(T) - 0.27) < 1e-3, 'forearm');
    assert.ok(E.x > Math.min(S.x, T.x) - 0.05, 'the elbow points out, not into the chest');
  }
  for (const L of KART_LIVERIES) assert.ok(L.accent != null && L.suit2 != null && L.helmet2 != null, `${L.name}: a full livery`);
});

const world = () => new CarDynamics({ world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 }, events: { emit: () => {} },
  tiles: { landcover: () => 1, ground: () => 0, tileAt: () => null, buildingsNear() {} }, traffic: { list: [] } });
const kart = () => ({ id: 'k', model: 'kart', def: MODELS.kart, x: 0, y: 0, z: 0, heading: 0, sp: 0, v: 0, player: true });
test('kart handling: full lock on the throttle holds a corner at over 1.3 g without bogging down', () => {
  const d = world(), v = kart(); d.ph(v); v.ph.vx = 12; v.sp = 12;
  let w = 0;
  for (let i = 0; i < 240; i++) { d.drive(v, 1 / 60, { throttle: 1, brake: 0, steer: 1, assists: 1 }); if (i >= 180) w += Math.abs(v.ph.w) / 60; }
  const lat = v.sp * w / 9.81;
  assert.ok(lat > 1.3, `${lat.toFixed(2)} g`);
  assert.ok(v.sp > 9, `kept its speed: ${v.sp.toFixed(1)} m/s`);
});
test('kart brakes: Easy stops on the edge of lock; Realistic locks the rears if you stamp on it', () => {
  for (const [A, wantLock] of [[1, false], [0, true]]) {
    const d = world(), v = kart(); d.ph(v); v.ph.vx = 18; v.sp = 18;
    let locked = 0, t = 0; const x0 = v.x;
    while (v.sp > 0.5 && t < 10) { d.drive(v, 1 / 60, { throttle: 0, brake: 1, steer: 0, assists: A }); t += 1 / 60; if (v.ph.lock > 0.5) locked += 1 / 60; }
    assert.equal(locked > 0.3, wantLock, `assists ${A}: locked ${locked.toFixed(2)} s`);
    assert.ok(Math.hypot(v.x - x0, v.z) < 26, 'stops within 26 m from 40 mph');
  }
});

test('the racing line runs to the inside of the bends', () => {
  for (const id of Object.keys(KART_TRACKS)) {
    const L = sampleTrack(KART_TRACKS[id], 1), { sm, off } = racingLine(L);
    let mx = 0; for (let j = 0; j < L.n; j++) mx = Math.max(mx, Math.abs(sm[j]));
    let agree = 0, n = 0;
    for (let j = 0; j < L.n; j++) if (Math.abs(sm[j]) > mx * 0.5) { n++; if (Math.sign(off[j]) === Math.sign(sm[j])) agree++; assert.ok(Math.abs(off[j]) <= L.HW[j], 'on the track'); }
    assert.ok(n > 0 && agree === n, `${id}: ${agree}/${n}`);
  }
});

test('darts 301: real checkouts, and the aim points land in their beds', () => {
  assert.deepEqual(checkout(170), ['T20', 'T20', 'Bull']);
  assert.deepEqual(checkout(100), ['T20', 'D20']);
  assert.deepEqual(checkout(40), ['D20']);
  assert.deepEqual(checkout(60), ['S20', 'D20']);
  for (const n of [159, 162, 163, 165, 166, 168, 169, 171, 1]) assert.equal(checkout(n), null, `no checkout on ${n}`);
  for (let n = 2; n <= 158; n++) { const c = checkout(n); assert.ok(c, `a checkout on ${n}`); const pts = c.reduce((a, t) => a + dartScore(...aimPoint(t)).s, 0); assert.equal(pts, n, `${n}: ${c.join(' ')}`); assert.ok(/^D|^Bull$/.test(c[c.length - 1]), 'out on a double'); }
  const sk = ['Dave', 'Shaz', 'Big Mick', 'Tina'].map(skillOf); assert.ok(sk.every(s => s.sd >= 13 && s.sd <= 25 && s.word));
});

test('fruit machine: three 22-stop strips, every symbol on each, never the same twice running; it keeps some of what it takes', () => {
  const S = fruitStrips();
  for (const st of S) {
    assert.equal(st.length, 22);
    for (const sym of ['🍒', '🍋', '🍊', '🍇', '🔔', 'BAR', '7', '★']) assert.ok(st.includes(sym), sym);
    for (let k = 0; k < 22; k++) assert.notEqual(st[k], st[(k + 1) % 22], 'no symbol twice running');
  }
  let pay = 0, stars = 0, n = 0;
  for (const a of S[0]) for (const b of S[1]) for (const c of S[2]) { const p = fruitPay([a, b, c]); pay += p; n++; if (p !== 15) stars += [a, b, c].filter(x => x === '★').length; }
  // the line pays about half back; the trail's pot (eight stars, £4 to £10) adds about a quarter; the holds and nudges the rest
  const rtp = pay / n + (stars / n) / 8 * 7;
  assert.ok(rtp > 0.6 && rtp < 0.85, `pays back ${(rtp * 100).toFixed(0)}% before holds and nudges`);
  assert.equal(fruitPay(['★', '★', '★']), 15); assert.equal(fruitPay(['★', '★', '🍋']), 0);
});

test('pool: screw brings the white back, follow sends it on, stun stops it', () => {
  const at = sy => { const P = new PoolSim(); P.balls = [{ id: 0, c: 'cue', x: 0.5, y: 0.475, vx: 0, vy: 0, in: false }, { id: 1, c: 'red', x: 0.9, y: 0.475, vx: 0, vy: 0, in: false }]; P.shoot(2.5, 0, { x: 0, y: sy }); P.run(0.5); return P.balls[0].x; };
  const screw = at(-1), stun = at(0), follow = at(1);
  assert.ok(screw < 0.7 && Math.abs(stun - 0.85) < 0.05 && follow > 1.0, `screw ${screw.toFixed(2)}, stun ${stun.toFixed(2)}, follow ${follow.toFixed(2)}`);
});
