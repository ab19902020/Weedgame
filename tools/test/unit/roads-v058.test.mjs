// v0.58 roads, bridges and railways: the two one-lane decks the map splits a two-lane road onto are merged into
// one road (Shepherd's Hill, Woodley, by The Shepherds House), nothing the tiles place stands in a carriageway,
// road decks are never buried in the ground, and the trains' track never steps.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../../src/data.js';
import { Network } from '../../../src/network.js';
import { repairGaps, splitBridgePairs, mergeSplitBridges } from '../../../src/roadProfile.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
async function rawNet() {
  const raw = fs.readFileSync(path.join(root, 'www/world/network.bin'));
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  try { return decode(ab); } catch { return decode(await inflate(ab)); }
}
const near = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) < r;

test('the map has one split two-lane bridge, Shepherd\'s Hill (A4 over the railway), and the load merges it', async () => {
  const before = splitBridgePairs(await rawNet());
  assert.equal(before.length, 1, 'one split pair in the raw map');
  assert.ok(near(before[0], -3722, -3100, 60), `the pair is at Shepherd's Hill (${before[0].x}, ${before[0].z})`);
  assert.equal(before[0].merged, false, 'the raw decks are apart');
  const c = await rawNet();
  repairGaps(c);   // (runs mergeSplitBridges)
  assert.equal(c.header.mergedBridges.length, 1);
  assert.equal(splitBridgePairs(c).filter(p => !p.merged).length, 0, 'no split pair left');
  assert.equal(mergeSplitBridges(c).length, 0, 'merging again changes nothing');
});

test('the merged decks are the two lanes of one road: side by side, a lane apart, at one height', async () => {
  const c = await rawNet(); repairGaps(c);
  const net = new Network(c), M = net.mergedBridges[0], P = net.pts;
  const pts = e => Array.from({ length: net.pcount[e] }, (_, i) => [P[(net.pstart[e] + i) * 3], P[(net.pstart[e] + i) * 3 + 1], P[(net.pstart[e] + i) * 3 + 2]]);
  const A = pts(M.a), B = pts(M.b);
  const nearest = (q, L) => { let best = null; for (let i = 0; i + 1 < L.length; i++) { const [ax, ay, az] = L[i], [bx, by, bz] = L[i + 1], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((q[0] - ax) * vx + (q[2] - az) * vz) / (vx * vx + vz * vz || 1))); const d = Math.hypot(ax + vx * t - q[0], az + vz * t - q[2]); if (!best || d < best.d) best = { d, y: ay + (by - ay) * t }; } return best; };
  for (const q of A) {
    const n = nearest(q, B);
    assert.ok(Math.abs(n.d - M.width / 2) < 0.3, `lanes ${n.d.toFixed(2)} m apart (lane ${M.width / 2} m)`);
    assert.ok(Math.abs(n.y - q[1]) < 0.15, `one height across (${q[1].toFixed(2)} / ${n.y.toFixed(2)})`);
  }
  // the approaches moved with them and still meet the roundabouts, which stay put
  assert.ok(M.moved.length >= 6);
  for (const e of M.moved) assert.ok(!(net.flags[e] & 2), 'no roundabout edge moved');
});

// the real tile worker over Shepherd's Hill and the tiles that had most things standing in roads
const TILES = ['-15_-12', '-15_-13', '-58_-1', '-57_-3', '-57_-2', '-60_-8'];
let audit = null;
const runAudit = () => {
  if (audit) return audit;
  const out = path.join(fs.mkdtempSync('/tmp/mapaudit-'), 'a.json');
  spawnSync(process.execPath, ['--no-warnings', path.join(root, 'tools/test/mapAudit.mjs'), `--tiles=${TILES.join(',')}`, `--json=${out}`], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  return (audit = JSON.parse(fs.readFileSync(out, 'utf8')));
};

test('nothing the tiles place stands in a carriageway: lamps, trees, furniture, walls, fences, hedges, shrubs, parked cars', () => {
  const t = runAudit().totals;
  assert.equal(t.tileErrors, 0);
  for (const k of ['lamp', 'tree', 'pole', 'bin', 'bench', 'pillarBox', 'hedge', 'fence', 'gardenWall', 'shrub', 'wall', 'parkedCar', 'bush', 'pier']) assert.equal(t.blockersByKind[k], 0, `${k} in a carriageway`);
  assert.ok(t.checked.parkedCar > 50 && t.checked.bush > 1000, 'the tiles still have their parked cars and planting');
});

test('Shepherd\'s Hill: the ground never rises through the merged road or its deck', () => {
  const r = runAudit();
  assert.equal(r.totals.splitBridgePairs, 0);
  const at = list => list.filter(p => Math.hypot(p.x + 3722, p.z + 3100) < 200);
  assert.equal(at(r.examples.roadBuried).length, 0);
  assert.equal(at(r.examples.deckBuried).length, 0);
});

test('the trains\' track never steps: every line is graded at 1 in 40 or gentler', () => {
  const rail = JSON.parse(fs.readFileSync(path.join(root, 'www/world/rail.json'), 'utf8'));
  for (const L of rail.lines) {
    const p = L.p;
    for (let i = 3; i < p.length; i += 3) {
      const d = Math.hypot(p[i] - p[i - 3], p[i + 2] - p[i - 1]); if (d < 2) continue;   // (heights are kept to the centimetre)
      assert.ok(Math.abs(p[i + 1] - p[i - 2]) / d <= 1 / 40 + 0.005, `${L.name} at ${p[i].toFixed(0)}, ${p[i + 2].toFixed(0)}: ${(Math.abs(p[i + 1] - p[i - 2]) / d * 100).toFixed(1)}%`);
    }
  }
});
