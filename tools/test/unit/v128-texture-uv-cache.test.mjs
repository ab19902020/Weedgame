import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import '../../../src/threePatches.js';

test('v1.2.8 a texture\'s UV transform is rebuilt only when offset, repeat, rotation or centre change', () => {
  const t = new THREE.Texture(); let built = 0;
  const set = t.matrix.setUvTransform.bind(t.matrix); t.matrix.setUvTransform = (...a) => { built++; return set(...a); };
  t.updateMatrix(); t.updateMatrix(); t.updateMatrix();
  assert.equal(built, 1, 'unchanged: built once');
  t.repeat.set(2, 3); t.updateMatrix();
  assert.equal(built, 2); assert.equal(t.matrix.elements[0], 2); assert.equal(t.matrix.elements[4], 3);
  t.offset.x = 0.25; t.updateMatrix(); assert.equal(built, 3); assert.equal(t.matrix.elements[6], 0.25);
  t.rotation = Math.PI / 2; t.updateMatrix(); assert.equal(built, 4);
  t.center.set(0.5, 0.5); t.updateMatrix(); assert.equal(built, 5);
  t.updateMatrix(); assert.equal(built, 5);
});

test('v1.2.8 a cloned or copied texture gets its own transform, from its own values', () => {
  const t = new THREE.Texture(); t.repeat.set(4, 4); t.updateMatrix();
  const c = t.clone(); c.offset.set(0.5, 0); c.updateMatrix();
  assert.equal(c.matrix.elements[6], 0.5); assert.equal(t.matrix.elements[6], 0);
  assert.equal(c.matrix.elements[0], 4);
  const d = new THREE.Texture(); d.updateMatrix(); d.copy(t); d.updateMatrix();
  assert.equal(d.matrix.elements[0], 4, 'after copy() the copied values are used');
});

test('v1.2.8 the shadow pass\'s stand-in material takes each caster\'s alphaTest without bumping its version', () => {
  const m = new THREE.Material(); m.isShadowPassMaterial = true; const v0 = m.version;
  m.alphaTest = 0.5; m.alphaTest = 0; m.alphaTest = 0.45;
  assert.equal(m.version, v0); assert.equal(m.alphaTest, 0.45);
  const n = new THREE.Material(), w0 = n.version;
  n.alphaTest = 0.5; assert.equal(n.version, w0 + 1, 'any other material still notices alphaTest crossing zero');
  n.alphaTest = 0.4; assert.equal(n.version, w0 + 1);
});
