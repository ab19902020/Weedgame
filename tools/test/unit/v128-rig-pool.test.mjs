import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three/webgpu';
import { RiggedPeople } from '../../../src/riggedPeople.js';

// a figure as RiggedPeople.create makes one, without a GLB: just what update and remove touch
function fakeSlot(role) {
  const root = new Group(), body = new Group(); root.add(body);
  const mixer = { stopAllAction() { this.stopped = true; }, uncacheRoot() { this.uncached = true; }, update() { } };
  const act = { reset() { return this; }, play() { return this; }, crossFadeFrom() { }, getClip() { return { duration: 1 }; }, isRunning() { return true; }, time: 0, timeScale: 1 };
  return { role, root, body, mixer, actions: { idle: act, walk: act, run: act, Idle: act }, head: null, lock: 2, still: 5, base: [], extra: false, clip: 'walk', lastX: 3, lastZ: 4, velSmooth: 2, actId: 7, wait: 1 };
}

test('v1.2.8 a passer-by out of range is pooled (hidden, out of the scene, nothing disposed), not thrown away', () => {
  const scene = new Group(), R = new RiggedPeople(scene);
  const slot = fakeSlot('casual'); scene.add(slot.root); R.active.set('p1', slot);
  let disposed = false; slot.pal = { dispose() { disposed = true; }, image: { data: new Uint8Array(32) } };
  R.remove('p1', slot);
  assert.equal(R.active.has('p1'), false);
  assert.deepEqual(R.pool.casual, [slot], 'the figure waits in its kind\'s pool');
  assert.equal(slot.root.visible, false);
  assert.equal(slot.root.parent, null, 'out of the scene while it waits (its bones are not walked every frame)');
  assert.equal(disposed, false, 'its palette and materials are kept, so its shaders are not freed and compiled again');
  assert.equal(slot.mixer.uncached, undefined);
  assert.equal(slot.clip, undefined); assert.equal(slot.lock, 0); assert.equal(slot.still, 0);
  assert.equal(slot.lastX, undefined, 'its last position is forgotten, so the next wearer is not measured against it');
});

test('v1.2.8 the next passer-by of that kind gets the pooled figure, re-coloured in place, without building a new one', () => {
  const scene = new Group(), R = new RiggedPeople(scene);
  const slot = fakeSlot('casual'), data = new Uint8Array(32), pal = { image: { data }, needsUpdate: false, dispose() { } };
  slot.pal = pal; R.active.set('p1', slot); scene.add(slot.root);
  R.remove('p1', slot);
  R.templates.set('casual', { scene: new Group(), animations: [] });
  R.create = () => { throw new Error('a new figure was built although one was pooled'); };
  const a = { id: 'p2', rig: 'casual', visible: true, x: 1, y: 0, z: 1, heading: 0, speed: 0, look: { skin: 0x112233, top: 0xff0000 } };
  R.update([a], { x: 0, z: 0 }, 0.016);
  assert.equal(R.active.get('p2'), slot);
  assert.equal(slot.root.visible, true); assert.equal(slot.root.parent, scene);
  assert.equal(R.pool.casual.length, 0);
  assert.equal(slot.pal, pal, 'the same palette texture');
  assert.deepEqual([data[0], data[1], data[2]], [0x11, 0x22, 0x33], 'with the new skin colour written in');
  assert.deepEqual([data[8], data[9], data[10]], [0xff, 0, 0], 'and the new top');
});

test('v1.2.8 Cal and the preview figure are never pooled', () => {
  const scene = new Group(), R = new RiggedPeople(scene);
  const s = fakeSlot('casual'); scene.add(s.root); R.active.set('rig-preview', s);
  R.remove('rig-preview', s);
  assert.equal(R.pool?.casual?.length || 0, 0);
  assert.equal(s.mixer.uncached, true);
});
