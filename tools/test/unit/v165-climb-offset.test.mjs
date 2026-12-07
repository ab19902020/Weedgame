// (v1.6.5) on a wall his feet are held far enough off it that his chest, knees and hands (which reach 0.42 to 0.66 m in
// front of him in the climbing clips) don't sink into it: grabbing a wall and climbing, on a ladder, and going down one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Parkour, WALL_OFF, LADDER_OFF, WALL_DOWN_OFF } from '../../../src/parkour.js';

function rig() {
  const me = { x: 0, y: 0, z: 1, heading: -Math.PI / 2 }, actor = { act: null };
  const G = { time: 0, brothers: { me, vel: { x: 0, z: 0 }, actor: [actor], active: 0 }, tiles: { buildingsNear() {}, ground: () => 0 } };
  return { G, me, pk: new Parkour(G) };
}
const input = { axis: () => ({ x: 0, y: 0 }) };

test('the offsets clear the clips\' reach', () => {
  assert.ok(WALL_OFF >= 0.5 && WALL_OFF <= 0.62);
  assert.ok(LADDER_OFF >= 0.4 && WALL_DOWN_OFF >= 0.45);
});

test('grab then climb: his feet stay WALL_OFF off the wall', () => {
  const { pk, me } = rig();
  // a wall along x at z = 0, its outside towards +z (where he is)
  pk.grab({ d: 1, px: 0, pz: 0, nx: 0, nz: 1, top: 6, base: 0, rise: 6, kind: 'building', depth: 2, dot: 1 });
  let minZ = 9;
  for (let f = 0; f < 60 * 4; f++) {
    if (!pk.s) break;
    const [x, z] = pk.move(1 / 60, input, me, null); me.x = x; me.z = z;
    if (pk.s?.kind === 'climb' || pk.s?.kind === 'grab') minZ = Math.min(minZ, z);
  }
  assert.ok(minZ > WALL_OFF - 0.02, `nearest ${minZ.toFixed(3)} m`);
});

test('on a ladder: LADDER_OFF out from its rungs', () => {
  const { pk, me } = rig(); me.y = 0;
  const L = { x: 0, z: 0.16, wx: 0, wz: 0, nx: 0, nz: 1, base: 0, top: 6 };
  pk.ladder(L, 1);
  assert.ok(Math.abs(pk.s.z - (0.16 + LADDER_OFF)) < 1e-6);
});
