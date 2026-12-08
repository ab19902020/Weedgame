// v1.7.5: Reading town centre's lanes are clear of buildings.
//  - A drivable road that runs into or through a footprint (Abbey Street through the Abbey Gateway's arch, the lanes
//    under and against the buildings on Minster Street, Crane Wharf, Church Street, Star Lane, Merchants Place...) had
//    the whole footprint as a solid block in the road: 88 hits in the town centre with a car's box driven down every
//    lane. Such a footprint is now hollow, its outline laid down as wall lines with the carriageway left open.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('no building footprint stands in a carriageway in Reading town centre', () => {
  const out = path.join(os.tmpdir(), 'obs-v175-' + process.pid + '.json');
  // the Abbey Gateway and Crane Wharf; Minster Street, Church Street and the Oracle's lanes
  const r = spawnSync(process.execPath, ['--no-warnings', path.join(root, 'tools/test/roadObstacles.mjs'), '--tiles', '-28_-10,-29_-9,-29_-10,-30_-9', '--out', out], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  assert.equal(r.status, 0, r.stderr);
  const rep = JSON.parse(fs.readFileSync(out, 'utf8')); fs.rmSync(out, { force: true });
  assert.equal(rep.totals.tiles, 4);
  assert.deepEqual(rep.hits, [], 'nothing to crash into in the road');
});

test('the worker hollows a footprint a road runs through and keeps its other walls', () => {
  const src = fs.readFileSync(path.join(root, 'src/tileWorker.js'), 'utf8');
  assert.match(src, /const passage = \(ring, y\) =>/);
  assert.match(src, /passage\(outer, base\) \? hollow\(outer, bTop, base\) : bTop/);
  assert.match(src, /lmTop > base && passage\(outer, base\) \? hollow\(outer, lmTop, base\) : lmTop/);
});
