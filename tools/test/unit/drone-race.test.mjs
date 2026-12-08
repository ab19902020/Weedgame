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

// (v0.96) in a town of blocks 8-30 m tall every 40 m, every course's gates are lifted until the straight line from each
// gate to the next clears every roof, and the skyline courses run up over them
test('v0.96 drone courses clear the buildings between every pair of gates', () => {
  const blk = (ix, iz) => { const h = ((ix * 73856093) ^ (iz * 19349663)) >>> 0; return 8 + (h % 23); };
  const P = new Float32Array(8);
  const tiles = { ground: () => 40, buildingsNear(x, z, r, cb) {
    for (let ix = Math.floor((x - r - 12) / 40); ix <= Math.floor((x + r + 12) / 40); ix++) for (let iz = Math.floor((z - r - 12) / 40); iz <= Math.floor((z + r + 12) / 40); iz++) {
      const cx = ix * 40 + 20, cz = iz * 40 + 20; if (Math.abs(cx - x) > r + 9 || Math.abs(cz - z) > r + 9) continue;
      P.set([cx - 8, cz - 8, cx + 8, cz - 8, cx + 8, cz + 8, cx - 8, cz + 8]); cb(P, 0, 4, 40 + blk(ix, iz));
    } } };
  const T = Object.create(DroneRaces.prototype); T.G = { net, manifest: manifest(), tiles }; T.list = null;
  const list = T.courses(); assert.ok(list.some(c => c.style === 'skyline'), 'a skyline course in the list');
  for (const c of list.slice(0, 9)) {
    const r = T.build(c), G = r.gates;
    for (let k = 0; k < G.length - (r.loop ? 0 : 1); k++) {
      const a = G[k], b = G[(k + 1) % G.length], steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 4);
      for (let s = 1; s < steps; s++) {
        const f = s / steps, x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f, y = a.y + (b.y - a.y) * f;
        const top = T.roofNear(x, z, 2.5); assert.ok(top < y - 1.5, `${c.id}: gate ${k} to ${k + 1} goes ${(top - y).toFixed(1)} m into a roof`);
      }
    }
    if (c.style === 'skyline') assert.ok(G.slice(1).filter(g => g.y - 40 > 15).length >= 0.75 * (G.length - 1), `${c.id}: up over the roofs (bar the dives)`);
  }
});
