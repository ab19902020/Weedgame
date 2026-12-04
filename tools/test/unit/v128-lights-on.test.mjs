// (v1.2.8) headlights on at dusk, with a margin so they can't flick on and off; each traffic driver at their own moment
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lightsWanted, driverThreshold } from '../../../src/lightsOn.js';

test('your car switches on at the first of dusk, not once daylight is under 0.6', () => {
  assert.equal(lightsWanted(false, 0.0), false);
  assert.equal(lightsWanted(false, 0.03), true);    // (about 19:45: night 0.07 by then)
});

test('once on, lights stay on while it hovers about the threshold', () => {
  let on = false, flips = 0;
  for (let i = 0; i < 400; i++) {
    const night = 0.05 + Math.sin(i * 0.9) * 0.008;   // (jitter about one driver's threshold)
    const now = lightsWanted(on, night, 0, 0, 0.05);
    if (now !== on && i > 0) flips++;
    on = now;
  }
  assert.ok(flips <= 1, `flipped ${flips} times`);
});

test('fog and rain switch lights on, with a margin to switch off', () => {
  assert.equal(lightsWanted(false, 0, 0.45), true);
  assert.equal(lightsWanted(true, 0, 0.35), true);
  assert.equal(lightsWanted(true, 0, 0.25), false);
  assert.equal(lightsWanted(false, 0, 0, 0.007), true);
  assert.equal(lightsWanted(true, 0, 0, 0.005), true);
  assert.equal(lightsWanted(true, 0, 0, 0.003), false);
});

test('traffic drivers switch on at their own moments through dusk, fixed per car', () => {
  const th = Array.from({ length: 200 }, (_, i) => driverThreshold({ id: 'v' + i }));
  assert.ok(Math.min(...th) >= 0.03 && Math.max(...th) <= 0.25);
  const early = th.filter(t => t < 0.1).length, late = th.filter(t => t > 0.18).length;
  assert.ok(early > 30 && late > 30, `spread: ${early} early, ${late} late`);
  const v = { id: 'v7' }; assert.equal(driverThreshold(v), driverThreshold(v));
});

test('traffic no longer waits for night 0.4; fog is not folded into rain as a switch', () => {
  const tr = readFileSync(new URL('../../../src/traffic.js', import.meta.url), 'utf8');
  assert.ok(!/v\.lights = camInfo\.night > 0\.4/.test(tr));
  const app = readFileSync(new URL('../../../src/app.js', import.meta.url), 'utf8');
  assert.ok(!/c\.fog > 0\.006 \? 1 : 0/.test(app));
});

test('beams are held in fading slots, not re-picked every frame', () => {
  const s = readFileSync(new URL('../../../src/carLights.js', import.meta.url), 'utf8');
  assert.ok(/this\.slots = Array\.from\(\{ length: NH \}/.test(s));
  assert.ok(/S\.k = on \? Math\.min\(1, S\.k \+ dt/.test(s));
  assert.ok(!/cands\.sort\(/.test(s));
  assert.ok(!/cands\.push\(\[/.test(s), 'no array per car per frame');
});
