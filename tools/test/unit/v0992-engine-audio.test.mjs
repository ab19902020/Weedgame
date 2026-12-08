import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { soundRpm, rateFor, loadAtSpeed } from '../../../src/engineVoice.js';
import { CarDynamics } from '../../../src/carPhysics.js';
import { MODELS } from '../../../src/vehicles.js';

test('v0.99.2: the engine note keeps climbing to the top of the revs, on every bank', () => {
  // the top of top gear (4,400 -> 5,600 rpm) moves the note clearly, not a drone
  assert.ok(rateFor(soundRpm(5600), 4200) - rateFor(soundRpm(4400), 4200) > 0.18);
  // a supercar on the V8 bank (top loop 3,400) still rises from 6,000 to 7,500 rpm
  assert.ok(rateFor(soundRpm(7500), 3400, 1.12) - rateFor(soundRpm(6000), 3400, 1.12) > 0.07);
  assert.ok(rateFor(soundRpm(9000), 3400, 1.5) < 2.4);
  // flat out at speed the engine is pushed forward in the mix; cruising or lifted it isn't
  assert.ok(loadAtSpeed(1, 45) > 0.9 && loadAtSpeed(0, 45) === 0 && loadAtSpeed(1, 10) === 0);
});

test('v0.99.2: held on the brake, the engine revs with the pedal; let go, it drives', () => {
  const list = [], dyn = new CarDynamics({ world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 }, events: { emit: () => {} }, tiles: { landcover: () => 1, ground: () => 0, tileAt: () => null, buildingsNear() {} }, traffic: { list } });
  const v = { id: 'p', model: 'hatch2', def: MODELS.hatch2, x: 0, y: 0, z: 0, heading: 0, sp: 0, v: 0, player: true, driven: true }; list.push(v); dyn.ph(v);
  for (let i = 0; i < 60; i++) { dyn.drive(v, 1 / 60, { throttle: 1, brake: 1, steer: 0, handbrake: false, assists: 1 }); dyn.flush(v); }
  const ph = dyn.ph(v);
  assert.ok(ph.rpm > 4000, `revs standing ${ph.rpm}`);
  assert.ok(ph.rev > 0.9);
  assert.ok(Math.hypot(ph.vx, ph.vz) < 0.5);
  for (let i = 0; i < 60; i++) { dyn.drive(v, 1 / 60, { throttle: 0, brake: 1, steer: 0, handbrake: false, assists: 1 }); dyn.flush(v); }
  assert.ok(ph.rpm < 1500, `back to idle ${ph.rpm}`);
});

test('v0.99.2: the start sound is cut the moment you drive off, and the engine waits under it till it catches', () => {
  const src = readFileSync(new URL('../../../src/audio.js', import.meta.url), 'utf8');
  assert.match(src, /cutStart\(tau = 0\.025\)/);
  assert.match(src, /dthr > 0\.12 \|\| dsp > 1\.2\) this\.cutStart\(\)/);
  assert.match(src, /\* VO\.gain \* startK/);
  assert.match(src, /return \{ source, volume, len: length \/ rate \}/);
});
