// (v1.3.5) motocross in the air (mxTricks.js): the pop and the scrub, pitch control and the assist, tricks, flips and
// how a landing is judged
import test from 'node:test';
import assert from 'node:assert/strict';
import { MX_G, mxGround, mxTakeoff, mxAir, mxLand, mxPredict, mxAiAir, TRICK_BIT, wrapPi } from '../../../src/mxTricks.js';

const fly = (m, inp, secs, aim = 0, dt = 1 / 60) => { for (let t = 0; t < secs; t += dt) mxAir(m, inp, dt, aim, secs - t); return m; };

test('where it comes down: the flight stepped on to the ground, flat or sloping', () => {
  const flat = () => 0;
  const p = mxPredict(0, 2, 0, 15, 5, 0, flat, 0);
  const t = (5 + Math.sqrt(25 + 2 * MX_G * 2)) / MX_G;
  assert.ok(Math.abs(p.t - t) < 0.02, `${p.t} vs ${t}`);
  assert.ok(Math.abs(p.x - 15 * t) < 0.4 && Math.abs(p.slope) < 1e-6);
  // a landing ramp falling away at 20 degrees beyond x = 20
  const ramp = (x) => x < 20 ? 3 : 3 - (x - 20) * Math.tan(0.35);
  const q = mxPredict(0, 3.5, 0, 16, 6, 0, ramp, 0);
  assert.ok(q.x > 20 && Math.abs(q.slope + 0.35) < 0.02, JSON.stringify(q));
  assert.equal(mxPredict(0, 2, 0, 10, 1, 0, () => null, 0).t, Infinity);
});

test('the pop: the springs loaded on the face and let go at the lip throw it higher; held on, a little; a scrub keeps it low', () => {
  const plain = mxTakeoff({}, 6, 16, 0.4, { throttle: 1 }).vy;
  const m = {};
  for (let t = 0; t < 0.4; t += 1 / 60) mxGround(m, { lean: -1 }, 1 / 60);
  for (let t = 0; t < 0.05; t += 1 / 60) mxGround(m, { lean: 0 }, 1 / 60);
  const pop = mxTakeoff(m, 6, 16, 0.4, { throttle: 1 });
  assert.ok(pop.pop > 0.9 && pop.vy > plain * 1.2, JSON.stringify(pop));
  // let go too early: nothing
  const late = {}; for (let t = 0; t < 0.4; t += 1 / 60) mxGround(late, { lean: -1 }, 1 / 60); for (let t = 0; t < 0.6; t += 1 / 60) mxGround(late, { lean: 0 }, 1 / 60);
  assert.equal(mxTakeoff(late, 6, 16, 0.4, {}).pop, 0);
  // still pulled back as it leaves: a third of it
  const held = {}; for (let t = 0; t < 0.4; t += 1 / 60) mxGround(held, { lean: -1 }, 1 / 60);
  const h = mxTakeoff(held, 6, 16, 0.4, {}); assert.ok(h.pop > 0.2 && h.pop < 0.4);
  // leant forward and steering on the lip: a scrub, low and laid over
  const sm = {}, s = mxTakeoff(sm, 6, 16, 0.4, { lean: 1, steer: -0.8, throttle: 1 });
  assert.ok(s.scrub && s.vy < plain * 0.7 && sm.whip < -0.4);
  // (no pop off a bump: a lip has to throw it up)
  const b = {}; for (let t = 0; t < 0.4; t += 1 / 60) mxGround(b, { lean: -1 }, 1 / 60); mxGround(b, { lean: 0 }, 1 / 60);
  assert.equal(mxTakeoff(b, 1, 16, 0, {}).pop, 0);
});

test('in the air: the stick pitches the bike, the throttle lifts the nose and the brake drops it, the assist lands it', () => {
  const back = fly(mxTakeoff, null, 0) && (() => { const m = {}; mxTakeoff(m, 7, 16, 0.3, { throttle: 1 }); return fly(m, { lean: -1, assist: 0 }, 0.5); })();
  assert.ok(back.pitch > 1.2, 'pulled back, the nose comes up: ' + back.pitch);
  const fwd = {}; mxTakeoff(fwd, 7, 16, 0.3, { throttle: 1 }); fly(fwd, { lean: 1, assist: 0 }, 0.5);
  assert.ok(fwd.pitch < -0.6, 'pushed forward, the nose goes down: ' + fwd.pitch);
  // (the rear wheel: a blip of the throttle off the lip lifts the nose, a dab of the brake drops it; held pinned all the
  // way from the lip, the throttle does nothing)
  const gas = {}; mxTakeoff(gas, 7, 16, 0, { throttle: 0.3 }); fly(gas, { throttle: 1, assist: 0 }, 0.6);
  const brk = {}; mxTakeoff(brk, 7, 16, 0, { throttle: 1 }); fly(brk, { brake: 1, assist: 0 }, 0.6);
  const pin = {}; mxTakeoff(pin, 7, 16, 0, { throttle: 1 }); fly(pin, { throttle: 1, assist: 0 }, 0.6);
  assert.ok(gas.pitch > 0.15 && brk.pitch < -0.25 && Math.abs(pin.pitch) < 0.02, `${gas.pitch} ${brk.pitch} ${pin.pitch}`);
  // (and with the assist on, pinned all the way, it still comes in for the landing)
  const pa = {}; mxTakeoff(pa, 7, 16, 0.45, { throttle: 1 }); fly(pa, { throttle: 1, assist: 0.75 }, 1.4, -0.3);
  assert.ok(Math.abs(pa.pitch - (-0.3 + 0.05 + 0.24)) < 0.1, 'pinned and assisted: ' + pa.pitch);
  // let go, the rider brings it round to the landing's slope: a good landing, safe and a touch nose high (a perfect
  // one is the player's to line up); a rival's rider, aiming true, lands it square
  const a = {}; mxTakeoff(a, 7, 16, 0.45, { throttle: 1 }); fly(a, { assist: 1 }, 1.4, -0.3);
  assert.ok(Math.abs(a.pitch - (-0.3 + 0.05 + 0.24)) < 0.08, 'assisted: ' + a.pitch);
  Object.assign(a, { tr: {}, done: [], hi: 3 }); assert.equal(mxLand(a, -0.3, -6, 16).grade, 'good');
  const r = {}; mxTakeoff(r, 7, 16, 0.45, { throttle: 1 }); fly(r, { assist: 1, bias: 0 }, 1.4, -0.3);
  Object.assign(r, { tr: {}, done: [], hi: 3 }); assert.equal(mxLand(r, -0.3, -6, 16).grade, 'perfect');
});

test('a backflip on a big jump: pulled right round, landed square, it counts; a front flip too', () => {
  const m = {}; mxTakeoff(m, 11, 18, 0.35, { throttle: 1 });
  fly(m, { lean: -1, assist: 0 }, 1.25);
  assert.ok(m.rot > Math.PI * 1.6, 'rotation ' + m.rot);
  // (brought round to land as the ground is)
  m.pitch = -0.2 + 0.05 + Math.PI * 2; m.tr = {};
  const L = mxLand(m, -0.2, -7, 18);
  assert.equal(L.flips, 1); assert.ok(L.labels.includes('Backflip') && L.grade !== 'crash', JSON.stringify(L));
  const f = {}; mxTakeoff(f, 11, 18, 0, { throttle: 1 }); f.rot = -Math.PI * 2 - 0.1; f.pitch = -0.25 - Math.PI * 2; f.airT = 1.6;
  const F = mxLand(f, -0.3, -7, 18); assert.ok(F.labels.includes('Front Flip') && F.points >= 1300, JSON.stringify(F));
});

test('the landing: square and soft is perfect (and pushes on), off by a lot or flat from high is a crash', () => {
  const air = (pitch, extra = {}) => Object.assign({ pitch, airT: 1.1, rot: 0, whip: 0, whipMax: 0, tr: {}, done: [], trickPts: 0 }, extra);
  const P = mxLand(air(-0.3 + 0.05), -0.3, -6, 16);
  assert.equal(P.grade, 'perfect'); assert.ok(P.boost > 1.5 && P.speed > 16, JSON.stringify(P));
  assert.equal(mxLand(air(0), -0.3, -6, 16).grade, 'good');
  assert.equal(mxLand(air(-0.5), -0.3, -6, 16).grade, 'good');
  const S = mxLand(air(0.2), -0.3, -6, 16); assert.equal(S.grade, 'sketchy'); assert.ok(S.wobble > 0 && S.speed < 13);
  assert.equal(mxLand(air(-0.65), -0.3, -6, 16).grade, 'sketchy');
  assert.equal(mxLand(air(-1.0), -0.3, -6, 16).why, 'nosed');
  assert.equal(mxLand(air(1.1), -0.3, -6, 16).why, 'looped');
  // casing it: flat ground from high up
  assert.equal(mxLand(air(0.05), 0, -13.5, 14).why, 'hard');
  // the same fall on to a landing ramp that matches it is soft
  assert.notEqual(mxLand(air(-0.62 + 0.05), -0.62, -13.5, 14).grade, 'crash');
  // whipped too far still
  assert.equal(mxLand(air(-0.25, { whip: 0.9 }), -0.3, -6, 16).why, 'whip');
  // a little hop isn't judged
  assert.equal(mxLand(air(0.02, { airT: 0.2 }), 0, -1, 12).grade, 'hop');
  // nor a bounce through the whoops (never a bike's height up), even on to the face of the next one: no speed lost
  const W = mxLand(air(0.3, { airT: 0.6, hi: 0.5 }), 0.5, -3, 13);
  assert.equal(W.grade, 'hop'); assert.equal(W.speed, 13); assert.ok(!W.labels.includes('Cased'));
});

test('tricks: held out they score, brought back in before the ground they are landed, still out you are off', () => {
  const m = {}; mxTakeoff(m, 10, 17, 0.3, { throttle: 1 });
  const dt = 1 / 60;
  for (let t = 0; t < 0.15; t += dt) mxAir(m, { assist: 1 }, dt, -0.3, 1.5 - t);
  for (let t = 0; t < 0.7; t += dt) mxAir(m, { assist: 1, tricks: TRICK_BIT.superman | TRICK_BIT.nohander }, dt, -0.3, 1.3 - t);
  assert.ok(m.tr.superman.p === 1 && m.tr.nohander.p === 1);
  for (let t = 0; t < 0.45; t += dt) mxAir(m, { assist: 1 }, dt, -0.3, 0.6 - t);
  assert.deepEqual(Object.keys(m.tr), []);
  assert.deepEqual(m.done.sort(), ['nohander', 'superman']);
  m.pitch = -0.25; const L = mxLand(m, -0.3, -6, 17);
  assert.ok(L.labels.includes('Superman') && L.labels.includes('No-Hander') && L.points > 1000, JSON.stringify(L));
  // one legs trick at a time: a heel clicker takes over from a can-can
  const c = {}; mxTakeoff(c, 10, 17, 0.3, {}); for (let t = 0; t < 0.2; t += dt) mxAir(c, {}, dt, 0, 2);
  for (let t = 0; t < 0.3; t += dt) mxAir(c, { tricks: TRICK_BIT.cancan }, dt, 0, 2);
  for (let t = 0; t < 0.1; t += dt) mxAir(c, { tricks: TRICK_BIT.cancan | TRICK_BIT.heel }, dt, 0, 2);
  assert.ok(c.tr.cancan.on === false && c.tr.heel.on === true);
  // still out on landing
  const x = {}; mxTakeoff(x, 10, 17, 0, {}); for (let t = 0; t < 0.6; t += dt) mxAir(x, { tricks: TRICK_BIT.heel }, dt, 0, 2);
  x.pitch = 0.05; assert.equal(mxLand(x, 0, -5, 15).why, 'trick');
  // too late to start one: no trick in the last moment before the ground
  const y = {}; mxTakeoff(y, 10, 17, 0, {}); for (let t = 0; t < 0.4; t += dt) mxAir(y, { tricks: TRICK_BIT.heel }, dt, 0, 0.25);
  assert.deepEqual(Object.keys(y.tr), []);
});

test('rivals whip on the big ones and come back straight before the ground; no tricks mid-race', () => {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let whips = 0, tricks = 0;
  for (let k = 0; k < 200; k++) {
    const m = { airT: 0 }; const a = mxAiAir(m, 0.9, 1.4, rnd, true); if (a.steer) whips++; if (a.tricks) tricks++;
    m.airT = 0.5; assert.equal(mxAiAir(m, 0.9, 0.3, rnd, true).steer, 0);
  }
  assert.ok(whips > 100 && tricks === 0, `${whips} ${tricks}`);
  assert.ok(Math.abs(wrapPi(Math.PI * 3) - Math.PI) < 1e-9 || Math.abs(wrapPi(Math.PI * 3) + Math.PI) < 1e-9);
});

test('a whip held on into the landing: on Easy the rider straightens it by the ground (and it still scores), on Realistic it lands sideways', () => {
  const easy = {}; mxTakeoff(easy, 7, 16, 0.3, { throttle: 1 }); fly(easy, { steer: 1, assist: 0.75 }, 1.2);
  const real = {}; mxTakeoff(real, 7, 16, 0.3, { throttle: 1 }); fly(real, { steer: 1, assist: 0 }, 1.2);
  assert.ok(easy.whipMax > 0.9 && Math.abs(easy.whip) < 0.2, `easy ${easy.whip} (max ${easy.whipMax})`);
  assert.ok(Math.abs(real.whip) > 0.9, 'realistic ' + real.whip);
  Object.assign(easy, { tr: {}, done: [], hi: 3 }); const E = mxLand(easy, easy.pitch, -6, 16);
  assert.ok(E.grade !== 'crash' && E.labels.some(l => /Whip/.test(l)), JSON.stringify(E));
  Object.assign(real, { tr: {}, done: [], hi: 3 }); assert.equal(mxLand(real, real.pitch, -6, 16).why, 'whip');
});
