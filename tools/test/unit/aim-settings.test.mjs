// (v1.5.4) Settings › Aim & look (src/aimSettings.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { aimFrom, stickCurve, deadzone, AIM_DEFAULTS, AIM_SLIDERS } from '../../../src/aimSettings.js';

test('defaults: a touch calmer than the old feel; values clamp; junk falls back', () => {
  const a = aimFrom({});
  assert.ok(a.touch < 1 && a.padH < 1 && a.padV < 1, 'defaults below the old 1.0');
  assert.equal(a.ads, 1); assert.equal(a.scope, 1); assert.equal(a.invert, false); assert.equal(a.curve, 'Standard');
  const b = aimFrom({ look: 99, padH: -4, ads: 'x', dead: 50, curve: 'Wobbly', invert: 'On' });
  assert.equal(b.touch, 20 / 8); assert.equal(b.padH, 1 / 8); assert.equal(b.ads, AIM_DEFAULTS.ads); assert.equal(b.dead, 0.3); assert.equal(b.curve, 'Standard'); assert.equal(b.invert, true);
  for (const [k] of AIM_SLIDERS) assert.ok(k in AIM_DEFAULTS, k);
});

test('the stick: deadzone rescaled to reach full; each curve odd, monotonic, 0 to 1', () => {
  assert.equal(deadzone(0.1, 0.12), 0); assert.equal(deadzone(1, 0.12), 1); assert.ok(Math.abs(deadzone(-0.56, 0.12) + 0.5) < 1e-9);
  for (const k of ['Standard', 'Linear', 'Dynamic']) for (const aim of [false, true]) {
    let prev = -1;
    for (let x = 0; x <= 1.0001; x += 0.05) { const y = stickCurve(x, k, aim); assert.ok(y >= prev - 1e-9 && y <= 1 + 1e-9, `${k} ${x}`); assert.ok(Math.abs(stickCurve(-x, k, aim) + y) < 1e-9); prev = y; }
    assert.ok(Math.abs(stickCurve(1, k, aim) - 1) < 1e-9, k + ' reaches 1');
  }
  assert.ok(stickCurve(0.2, 'Dynamic', false) < stickCurve(0.2, 'Linear', false), 'dynamic: finer small corrections');
});
