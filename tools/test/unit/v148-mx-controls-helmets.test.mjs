// (v1.4.8) The dirt bike ridden the way the console motocross games ride it (mxMotion.js mxControl, mxClutch,
// mxRearSlide; mxTricks.js the scrub and the whip off the rider's weight), and the helmets made to the head's size
// (helmets.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { mxControl, mxClutch, mxRearSlide, mxLean, mxLeanRate, mxBerm, mxPowerSlide, mxStandUp } from '../../../src/mxMotion.js';
import { mxTakeoff, mxAir } from '../../../src/mxTricks.js';
import { makeHelmet } from '../../../src/helmets.js';

const bike = () => ({ model: 'dirtbike', _mx: {} });

test('rider weight: forward turns in harder, back pushes wide, to the inside it turns with the bars straight', () => {
  const base = mxControl(bike(), { steer: 0.5, throttle: 0.6 }).steer;
  assert.ok(mxControl(bike(), { steer: 0.5, throttle: 0.6, lean: 1 }).steer > base);
  assert.ok(mxControl(bike(), { steer: 0.5, throttle: 0.6, lean: -1 }).steer < base);
  assert.ok(mxControl(bike(), { steer: 0, throttle: 0.6, body: -1 }).steer < -0.3);
  assert.ok(Math.abs(mxControl(bike(), { steer: 1, body: 1, lean: 1 }).steer) <= 1);
});

test('the clutch: held, no drive; let go on the revs, a launch; a tap or a closed throttle, nothing', () => {
  assert.equal(mxControl(bike(), { throttle: 1, clutch: true }).throttle, 0);
  const m = {};
  for (let i = 0; i < 30; i++) assert.equal(mxClutch(m, true, 1, 0, 1 / 60), 0);
  assert.ok(mxClutch(m, false, 1, 0, 1 / 60) > 5);
  const tap = {}; mxClutch(tap, true, 1, 0, 0.1); assert.equal(mxClutch(tap, false, 1, 0, 1 / 60), 0);
  const shut = {}; for (let i = 0; i < 30; i++) mxClutch(shut, true, 0.2, 0, 1 / 60); assert.equal(mxClutch(shut, false, 0.2, 0, 1 / 60), 0);
  const fast = {}; for (let i = 0; i < 30; i++) mxClutch(fast, true, 1, 20, 1 / 60); assert.equal(mxClutch(fast, false, 1, 20, 1 / 60), 0);
});

test('the rear brake slides the back round with the bars, not standing still', () => {
  assert.equal(mxControl(bike(), { handbrake: true }).rear, true);
  assert.equal(mxRearSlide(1, 1), 0);
  assert.ok(mxRearSlide(1, 12) > 2 && mxRearSlide(-1, 12) < -2);
});

test('the rider weight thrown sideways at the lip scrubs it, and in the air whips it', () => {
  const m = {}, T = mxTakeoff(m, 6, 14, 0.4, { lean: 0.8, body: 0.9, steer: 0 }, null);
  assert.equal(T.scrub, true);
  const a = {}; mxTakeoff(a, 6, 14, 0.4, { lean: 0, steer: 0 }, null);
  for (let i = 0; i < 40; i++) mxAir(a, { body: 1, steer: 0, lean: 0, assist: 0 }, 1 / 60, 0, Infinity);
  assert.ok(a.whip > 0.6, String(a.whip));
});

test('helmets: the size of a helmet round a head 0.19 m across and 0.26 m tall, not a 0.33 m ball', () => {
  for (const kind of ['road', 'mx']) {
    const g = makeHelmet(kind, 0), shell = g.children[0].geometry;
    shell.computeBoundingBox();
    const b = shell.boundingBox, w = b.max.x - b.min.x, top = b.max.y, back = b.min.z;
    assert.ok(w > 0.23 && w < 0.29, kind + ' width ' + w);
    assert.ok(top > 0.25 && top < 0.3, kind + ' crown ' + top);   // (the head's crown, with hair, at 0.24)
    assert.ok(back < -0.09 && back > -0.15, kind + ' back ' + back);   // (the back of the head at -0.07)
    assert.equal(g.children.length, 2);
  }
  // the motocross helmet's chin bar and peak reach out in front; the road helmet stays round
  const z = k => { const s = makeHelmet(k, 1).children[0].geometry; s.computeBoundingBox(); return s.boundingBox.max.z; };
  assert.ok(z('mx') > z('road') + 0.02 && z('mx') < 0.3, `${z('mx')} ${z('road')}`);
});

test('a motorbike leans into a turn before it turns: quick slow, weightier fast, a dirt bike quicker than a road bike', () => {
  assert.ok(mxLeanRate('motorcycle', 30) < mxLeanRate('motorcycle', 5));
  assert.ok(mxLeanRate('dirtbike', 15) > mxLeanRate('motorcycle', 15));
  const ph = {}; let t = 0; while (mxLean(ph, 'motorcycle', 1, 30, 1 / 120) < 0.999) t += 1 / 120;
  assert.ok(t > 0.4 && t < 0.8, 'full lean at 30 m/s in ' + t);
  const back = { lean: 1 }; mxLean(back, 'motorcycle', 0, 30, 0.1); assert.ok(back.lean < 1 - 0.25);   // (stands up quicker)
});

test('a berm banked round the outside grips harder, off-camber slides sooner; the gas on the dirt slides the back round', () => {
  assert.ok(mxBerm(-0.4, 1) > 1.5 && mxBerm(0.4, -1) > 1.5);   // (turning right, the ground rising on the left; and the mirror)
  assert.ok(mxBerm(0.3, 1) < 1 && mxBerm(0.3, 1) >= 0.78);
  assert.equal(mxBerm(0.5, 0), 1);
  assert.equal(mxPowerSlide(1, 1, 12, false), 0);
  assert.equal(mxPowerSlide(1, 0.3, 12, true), 0);
  assert.ok(mxPowerSlide(1, 1, 12, true) > 1 && mxPowerSlide(-1, 1, 12, true) < -1);
  assert.equal(mxStandUp(0, 30), 1); assert.ok(mxStandUp(1, 30) < 0.75); assert.equal(mxStandUp(1, 4), 1);
});
