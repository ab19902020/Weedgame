// (v1.6.1) The dirt bike on the dirt: its springs (mxMotion.js mxFlight: sharp whoops skimmed, long faces still thrown
// off, the body never far from the ground under it), a venue jump's flight aimed at its landing (mxAimTurn), and the
// whole of it ridden round the real venues by tools/racing/mx_handling.mjs (no crash, on the track, few hops)
import test from 'node:test';
import assert from 'node:assert/strict';
import { mxFlight, mxAimTurn, MX_AIM, MX_REACH } from '../../../src/mxMotion.js';
import { ride } from '../../racing/mx_handling.mjs';

// a bike ridden straight along +x at `sp` over a ground profile g(x) by mxFlight alone; what it did
function over(g, sp, metres, env = {}, each = null) {
  const v = { model: 'dirtbike', player: true, x: 0, z: 0, y: g(0), heading: 0, sp, ph: { vx: sp, vz: 0 }, _mx: { inp: { throttle: 1 } } };
  const dt = 1 / 60, out = { airs: 0, maxAbove: 0, minBelow: 0 };
  let was = false;
  for (let t = 0; v.x < metres; t += dt) {
    v.x += sp * dt; each?.(v);
    const ty = g(v.x), grade = (g(v.x + 0.5) - g(v.x - 0.5));
    v.y = mxFlight(v, ty, grade, sp, dt, env);
    const air = !!v._mx.air; if (air && !was) out.airs++; was = air;
    if (!air) { out.maxAbove = Math.max(out.maxAbove, v.y - ty); out.minBelow = Math.min(out.minBelow, v.y - ty); }
  }
  return out;
}
// the ground as a venue's rows give it: a height each metre, straight between (motocross.js heightAt)
const rows = f => x => { const i = Math.floor(x), t = x - i; return f(i) * (1 - t) + f(i + 1) * t; };
// whoops: 0.5 m high, 3.4 m apart (Winnersh's); rollers: 0.45 m, 5 m apart, broad (Hollow Wood's)
const whoops = rows(x => x < 10 || x > 27 ? 0 : 0.5 * Math.pow(Math.sin(Math.PI * ((x - 10) / 3.4 % 1)), 1.6));
const rollers = rows(x => x < 10 || x > 30 ? 0 : 0.45 * (0.5 - 0.5 * Math.cos(2 * Math.PI * (x - 10) / 5)));

test('whoops at speed are skimmed, not a launch off every one', () => {
  const r = over(whoops, 18, 40);
  assert.equal(r.airs, 0, `airs ${r.airs}`);
  assert.ok(r.maxAbove <= MX_REACH + 1e-6 && r.minBelow >= -0.1 - 1e-6, `body ${r.minBelow.toFixed(2)}..${r.maxAbove.toFixed(2)} m from the ground`);
});

test('a long face still throws the bike off its top; rollers are ridden over', () => {
  const ramp = x => x < 10 ? 0 : x < 16 ? (x - 10) * 0.42 : x < 17 ? 2.52 : 0;
  assert.ok(over(ramp, 14, 30).airs >= 1, 'off a ramp');
  assert.equal(over(rollers, 11, 40).airs, 0, 'rollers ridden over');
});

test('on the flat the body sits on the ground', () => {
  const r = over(() => 0, 12, 40);
  assert.equal(r.airs, 0);
  assert.ok(Math.abs(r.minBelow) < 0.03 && r.maxAbove < 0.03, `${r.minBelow} ${r.maxAbove}`);
});

test('a jump whose landing bends away: the flight is turned towards it, the lane kept, no more than MX_AIM', () => {
  // the lip at the origin heading +x; the landing 24-34 m on, curving off to +z (the right)
  const J = { lip: { x: 0, z: 0 }, lo: { x: 24, z: 2.5 }, hi: { x: 33.5, z: 5.2 } };
  const v = { x: 0, z: 0, heading: 0, ph: { vx: 16, vz: 0 } };
  const t = mxAimTurn(v, J, 1);
  assert.ok(t > 0.05 && t <= MX_AIM, `turn ${t}`);
  assert.equal(mxAimTurn(v, J, 0), 0);
  assert.ok(Math.abs(mxAimTurn(v, J, 0.5) - t / 2) < 1e-9);
  // a rider on the left of the lip aims for the left of the landing
  const L = { ...v, z: -1.5 }, R = { ...v, z: 1.5 };
  assert.ok(mxAimTurn(L, J, 1) < mxAimTurn(R, J, 1) + 0.02);
  // straight at it already: nothing to do
  const S = { lip: { x: 0, z: 0 }, lo: { x: 24, z: 0 }, hi: { x: 34, z: 0 } };
  assert.ok(Math.abs(mxAimTurn(v, S, 1)) < 1e-9);
});

test('ridden round the venues: no crash, on the track, few hops', () => {
  for (const id of ['winnersh', 'hollowwood']) {
    const r = ride(id, { laps: 1 });
    assert.equal(r.laps.length, 1, `${id}: a lap`);
    assert.equal(r.crashes, 0, `${id}: crashes`);
    assert.ok(r.off < 12, `${id}: ${r.off}% off the track`);
    assert.ok(r.maxOff < 7, `${id}: ${r.maxOff} m off the line`);
  }
});
