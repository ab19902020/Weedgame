import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MOTO_TRACKS, featureH, centreline } from '../../../src/motoTracks.js';
import { MOTO_SITES } from '../../../src/motoSites.js';
import { motoVenue, motoWorldRows, onMotoPlot } from '../../../src/motoPlots.js';

const IDS = Object.keys(MOTO_TRACKS);
const json = id => JSON.parse(fs.readFileSync(new URL(`../../../www/world/moto/${id}.json`, import.meta.url)));

test('three venues, each with a site, its track data and its Blender-built model', () => {
  assert.deepEqual(IDS.sort(), ['hollowwood', 'smallmead', 'winnersh']);
  for (const id of IDS) {
    assert.ok(MOTO_SITES[id], id);
    assert.ok(fs.existsSync(new URL(`../../../www/props/moto/${id}.glb`, import.meta.url)), id + ' glb');
    const J = json(id); assert.equal(J.rows.length, J.y.length); assert.equal(J.off.length, J.y[0].length);
  }
});
test('the race venue: a grid of the right size, distinct slots, checkpoints round to the line', () => {
  for (const id of IDS) {
    const V = motoVenue(id), T = MOTO_TRACKS[id];
    assert.equal(V.grid.length, T.riders);
    assert.equal(new Set(V.grid.map(g => g[0].toFixed(2) + ',' + g[1].toFixed(2))).size, T.riders);
    assert.equal(V.checkpoints.at(-1), 0);
    assert.ok(V.checkpoints.slice(0, -1).every((p, i, a) => i === 0 || p > a[i - 1]));
    for (let i = 1; i < V.line.length; i++) assert.ok(Math.hypot(V.line[i][0] - V.line[i - 1][0], V.line[i][2] - V.line[i - 1][2]) < 2.3);
  }
});
test('the world rows the game builds agree with the shipped track data', () => {
  for (const id of IDS) {
    const R = motoWorldRows(id), J = json(id);
    assert.equal(R.length, J.rows.length);
    for (let i = 0; i < R.length; i += 7) {
      assert.ok(Math.hypot(R[i][0] - J.rows[i][0], R[i][1] - J.rows[i][1]) < 0.02, id + ' row ' + i);
      assert.ok(Math.abs(Math.atan2(Math.sin(R[i][2] - J.rows[i][2]), Math.cos(R[i][2] - J.rows[i][2]))) < 0.01);
    }
  }
});
test('trees, fences and grass are kept off every track', () => {
  for (const id of IDS) for (const r of motoWorldRows(id)) assert.ok(onMotoPlot(r[0], r[1]), id);
  const s = MOTO_SITES.hollowwood; assert.equal(onMotoPlot(s.x + 2000, s.z), false);
});
test('the surface runs smoothly along the track (no steps but the jumps\' faces)', () => {
  for (const id of IDS) {
    const J = json(id), c = (J.off.length - 1) >> 1;
    for (let i = 0; i < J.y.length; i++) { const d = Math.abs(J.y[(i + 1) % J.y.length][c] - J.y[i][c]); assert.ok(d < 140, `${id} ${i} ${d}`); }
  }
});
test('the speedway is ridden anticlockwise (all left-handers)', () => {
  const { rows } = centreline(MOTO_TRACKS.smallmead, 1);
  let turn = 0; for (let i = 0; i < rows.length; i++) { const a = rows[i].h, b = rows[(i + 1) % rows.length].h; turn += Math.atan2(Math.sin(b - a), Math.cos(b - a)); }
  assert.ok(Math.abs(turn + 2 * Math.PI) < 0.05, String(turn));
});
test('jump profiles start and end at the ground and never go below it', () => {
  for (const T of Object.values(MOTO_TRACKS)) for (const f of T.features) {
    assert.equal(featureH(f, f.s - 0.01), 0); assert.equal(featureH(f, f.s + f.len + 0.01), 0);
    for (let s = f.s; s <= f.s + f.len; s += 0.05) assert.ok(featureH(f, s) >= -1e-9);
  }
});
