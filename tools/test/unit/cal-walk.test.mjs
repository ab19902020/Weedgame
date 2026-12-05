// (v1.3.5) Cal's brisk walk carries his shoulders as his walk does (tools/characters/settle-shoulders.mjs): no shrug
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const buf = fs.readFileSync(new URL('../../../www/characters/cal.glb', import.meta.url));
const jl = buf.readUInt32LE(12), J = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8')), bin = buf.subarray(28 + jl);
const names = J.nodes.map(n => n.name);
const read = i => {
  const a = J.accessors[i], bv = J.bufferViews[a.bufferView], n = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type], st = bv.byteStride || n * 4, o = (bv.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, k) => Array.from({ length: n }, (_, c) => bin.readFloatLE(o + k * st + c * 4)));
};
// the mean direction a bone's +Y points in its parent's frame over a clip (its rotation keys, evenly spaced)
const meanY = (clip, bone) => {
  const A = J.animations.find(a => a.name === clip), ch = A.channels.find(c => names[c.target.node] === bone && c.target.path === 'rotation');
  const s = [0, 0, 0];
  for (const [x, y, z, w] of read(A.samplers[ch.sampler].output)) { s[0] += 2 * (x * y - w * z); s[1] += 1 - 2 * (x * x + z * z); s[2] += 2 * (y * z + w * x); }
  const l = Math.hypot(...s); return s.map(v => v / l);
};
const deg = r => r * 180 / Math.PI;

test('the brisk walk: the clavicles as low as the walk has them, the head carried on the chest the same way', () => {
  for (const side of ['L', 'R']) {
    const a = deg(Math.asin(meanY('walk', side + '_Clavicle')[1])), b = deg(Math.asin(meanY('walk_fast', side + '_Clavicle')[1]));
    assert.ok(Math.abs(a - b) < 2.5, `${side} clavicle: walk ${a.toFixed(1)}°, brisk walk ${b.toFixed(1)}°`);
  }
  const pitch = d => deg(Math.atan2(d[2], d[1]));
  const n0 = pitch(meanY('walk', 'Neck')), n1 = pitch(meanY('walk_fast', 'Neck'));
  assert.ok(Math.abs(n0 - n1) < 3, `neck: walk ${n0.toFixed(1)}°, brisk walk ${n1.toFixed(1)}°`);
});
