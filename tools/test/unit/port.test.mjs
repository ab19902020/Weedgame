import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { IslandModel, COASTAL_YARDS, PAD_SITES, COASTAL_SITES, SEA_Y } from '../../../src/island.js';
import { MAZE, BLOCKS, PORT } from '../../../src/port.js';
const read = p => JSON.parse(fs.readFileSync(new URL('../../../www/world/' + p, import.meta.url), 'utf8'));
const I = new IslandModel(read('manifest.json'), read('coast_edges.json'));
const S = COASTAL_YARDS[0];
const at = (u, v) => I.sampleCoast(S.cx + S.ax[0] * u - S.ay[0] * v, S.cz + S.ax[1] * u - S.ay[1] * v);

test('the container port stands on a level quay with a dredged berth in front', () => {
  assert.equal(PORT, S);
  assert.ok(PAD_SITES.includes(S) && !COASTAL_SITES.includes(S), 'a pad site, but not a resort');
  for (let u = -50; u <= 50; u += 10) for (let v = -30; v <= 30; v += 10) {
    const s = at(u, v);
    assert.ok(Math.abs(s.y - S.padY) < 0.05, `quay level at ${u},${v}: ${s.y}`);
    assert.equal(s.lc, 12);
  }
  for (let u = -40; u <= 40; u += 10) {
    const s = at(u, -S.D / 2 - 10);
    assert.ok(s.y < SEA_Y - 8, `berth depth at ${u}: ${s.y}`);
    assert.equal(s.lc, 4);
  }
});

test('the container maze has clear lanes and every stack sits on the quay', () => {
  const CL = 6.06, CW = 2.44;
  const rect = ([u, v, a]) => [u - (a ? CW : CL) / 2, u + (a ? CW : CL) / 2, v - (a ? CL : CW) / 2, v + (a ? CL : CW) / 2];
  const R = MAZE.filter(m => m[5] !== 'cross').map(rect);
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
    const a = R[i], b = R[j], gu = Math.max(a[0] - b[1], b[0] - a[1]), gv = Math.max(a[2] - b[3], b[2] - a[3]);
    // never overlapping; either touching (an L or a pair, < 0.1 m) or a gap a person fits through (> 1.2 m)
    const d = Math.hypot(Math.max(gu, 0), Math.max(gv, 0));
    assert.ok(Math.max(gu, gv) > -0.01 && (d < 0.1 || d > 1.2), `maze ${i} ${j}: ${d}`);
  }
  for (const r of [...R, ...BLOCKS.map(rect)]) {
    assert.ok(r[0] > -S.W / 2 && r[1] < S.W / 2 && r[2] > -S.D / 2 + 12 && r[3] < S.D / 2, 'inside the yard, clear of the cranes: ' + r);
  }
  const n = [...MAZE, ...BLOCKS].reduce((s, m) => s + m[3], 0);
  assert.ok(n > 80 && n < 140, 'containers ' + n);
});

test('the port models are meshopt-packed and small enough for a phone', () => {
  for (const [f, max, meshes] of [['containers', 600e3, 3], ['ship', 1.5e6, 1], ['office', 500e3, 1]]) {
    const b = fs.readFileSync(new URL(`../../../www/assets/port/${f}.glb`, import.meta.url));
    const j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)));
    assert.ok(b.length < max, f + ' ' + b.length);
    assert.ok(j.extensionsUsed.includes('EXT_meshopt_compression'), f);
    assert.equal(j.meshes.length, meshes, f);
    if (f === 'containers') assert.deepEqual(j.nodes.map(n => n.name).sort(), ['container_blue', 'container_red', 'container_yellow']);
  }
});
