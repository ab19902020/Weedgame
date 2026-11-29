// Drone races (src/droneRace.js): every course offered builds on the real roads into a run of gates, each a sensible
// height off the ground and facing along the way, with a start gate (and a finish on a sprint); a sprint's last
// stretch is handled (it once read past the end of the line).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadNet, manifest } from './world.mjs';
globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {}, querySelector: () => null, append() {} }), body: { append() {} } };
const { DroneRaces } = await import('../../../src/droneRace.js');

const net = await loadNet();
const D = Object.create(DroneRaces.prototype);
D.G = { net, manifest: manifest(), tiles: { ground: () => 40, buildingsNear() {} } }; D.list = null;

test('the drone courses: circuits and sprints, each built into a run of gates', () => {
  const list = D.courses();
  assert.ok(list.length >= 8, `${list.length} courses`);
  assert.ok(list.some(c => c.kind === 'circuit') && list.some(c => c.kind === 'sprint'));
  for (const c of list) {
    const r = D.build(c);
    assert.ok(!r.error, `${c.id}: ${r.error}`);
    assert.ok(r.gates.length >= 8 && r.gates.length <= 90, `${c.id}: ${r.gates.length} gates`);
    assert.equal(r.gates[0].kind, 'start');
    if (c.kind === 'sprint') assert.equal(r.gates.at(-1).kind, 'finish', `${c.id}: ends at a finish gate`);
    for (const g of r.gates) {
      assert.ok(g.y - 40 > 3 && g.y - 40 < 40, `${c.id}: a gate ${(g.y - 40).toFixed(1)} m up`);
      assert.ok(Math.abs(g.n.length() - 1) < 1e-6 && Math.abs(g.n.y) < 0.5, `${c.id}: a gate facing along the way`);
    }
  }
});
