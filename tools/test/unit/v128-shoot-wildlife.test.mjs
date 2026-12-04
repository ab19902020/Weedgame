// (v1.2.8) wildlife can be killed: a shot animal drops and lies still (a bird on the wing falls to the ground),
// nothing flies it off or walks it about afterwards, and a gunshot sends everything near bolting.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WildSim } from '../../../src/wildlifeSim.js';
import { makeWorld, PLACES } from './wildworld.mjs';

function setup(place = 'park') {
  const { W, state } = makeWorld({ time: Date.UTC(2026, 5, 15, 11, 0) / 1000 });
  const P = PLACES[place]; state.focus.x = P.x; state.focus.z = P.z;
  return { W, state, P, sim: new WildSim(W, { max: 60, seed: 3 }) };
}
const run = (sim, state, secs) => { for (let i = 0; i < secs * 20; i++) { state.t += 0.05; sim.update(0.05); } };

test('a shot fox drops where it was and stays put', () => {
  const { W, state, P, sim } = setup();
  const g = W.ground(P.x + 8, P.z) ?? 0;
  const a = sim.make('fox', P.x + 8, g, P.z, { life: 1e9 });
  assert.equal(sim.kill(a, 1, 0), true);
  assert.equal(sim.kill(a, 1, 0), false, 'already dead');
  run(sim, state, 4);
  assert.ok(a.dead && a.mode === 8 && a.state === 'dead');
  assert.ok(a.roll === 1, 'over on its side');
  assert.ok(Math.abs(a.x - (P.x + 8)) < 2.5, 'not walking about');
  assert.equal(a.falling, false);
  assert.ok(Math.abs(a.y - (W.ground(a.x, a.z, a.y + 1) ?? a.y)) < 0.05, 'lying on the ground');
});

test('a bird shot on the wing falls to the ground and is not flown off again', () => {
  const { W, state, P, sim } = setup();
  const g = W.ground(P.x, P.z + 6) ?? 0;
  const a = sim.make('woodpigeon', P.x, g + 12, P.z + 6, { life: 1e9 });
  sim.flyTo(a, a.x + 60, a.y + 5, a.z, 'gone');
  run(sim, state, 0.3);
  sim.kill(a, 1, 0);
  assert.equal(a.fl, null);
  sim.flyTo(a, a.x + 10, a.y, a.z, 'peck');
  assert.equal(a.fl, null, 'a dead bird is never sent flying');
  run(sim, state, 3);
  const gy = W.ground(a.x, a.z, a.y + 1) ?? g;
  assert.ok(Math.abs(a.y - gy) < 0.05, `on the ground (${a.y.toFixed(2)} vs ${gy.toFixed(2)})`);
  assert.ok(sim.list.includes(a), 'the body stays for a while');
});

test('a gunshot frightens animals further off than a person walking past would', () => {
  const { sim, P } = setup();
  const a = { x: P.x + 40, z: P.z, key: 'fox' };
  sim.threats.length = 0;
  sim.bang(P.x, P.z, 5, 3);
  sim.gatherThreats({ x: P.x + 500, z: P.z + 500, speed: 0, vehicle: false });
  const t = sim.threat(a, 12);
  assert.ok(t && t.kind === 'gun', 'the shot 40 m off counts as 8 m away');
  sim.t += 4;
  sim.gatherThreats({ x: P.x + 500, z: P.z + 500, speed: 0, vehicle: false });
  assert.equal(sim.threat(a, 12), null, 'and after a few seconds it is forgotten');
});
