// v1.7.4: no walls in the road, and rivers with water in them.
//  - A bridge deck's parapet (and a pavement's railing over a drop) used to run straight across another road's lanes
//    where that road joins at the deck: 242 of them on 45 roads over the map (the M4, the A329(M), Caversham Road,
//    George Street, the IDR...), some drawn, some only their collision line: an invisible wall to crash into.
//  - Some rivers had the level of the river they run into, under their own bed: the Kennet through Reading lay 4 m
//    under the ground. Water now stands at least 0.7 m over its bed wherever the map has it.
//  - Boats and jet skis float on a river at its own level (they were aground on the Thames, 25 m over the sea).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('no static collision line stands in a carriageway on the bridges in Reading that had them', () => {
  const out = path.join(os.tmpdir(), 'obs-v174-' + process.pid + '.json');
  // George Street, Castle Hill roundabout, the IDR, Duke Street, Caversham Road
  const r = spawnSync(process.execPath, ['--no-warnings', path.join(root, 'tools/test/roadObstacles.mjs'), '--tiles', '-29_-12,-31_-9,-30_-8,-29_-10,-30_-12', '--out', out], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  assert.equal(r.status, 0, r.stderr);
  const rep = JSON.parse(fs.readFileSync(out, 'utf8')); fs.rmSync(out, { force: true });
  assert.equal(rep.totals.tiles, 5);
  const walls = rep.hits.filter(h => h.kind === 'wall' || h.kind === 'brk' || h.kind === 'lamp' || h.kind === 'tree');
  assert.deepEqual(walls, [], 'nothing to crash into in the road');
});

test('the worker keeps water over its bed, and parapets out of carriageways', () => {
  const src = fs.readFileSync(path.join(root, 'src/tileWorker.js'), 'utf8');
  assert.match(src, /A\.wl = waterOverBed\(A\.wl, H, lcAt\)/);
  assert.match(src, /const clearAt = f => .*inCarriageway/);
  assert.match(src, /const clearCol = /);
});

test('a boat measures its depth from the water it is on, not the sea', async () => {
  const src = fs.readFileSync(path.join(root, 'src/boat.js'), 'utf8');
  assert.match(src, /const lv = T\.waterLevel\?\.\(x, z\); return \(lv \?\? sea\) - g;/);
  assert.match(src, /river \? 0 : seaHeight/);
});
