// Your own races (src/raceTrack.js): waypoints set on the map become a race on the real roads, a clean line with
// checkpoints and a grid that racing.js can run, which a rival driven by the racing driver gets round; bad waypoints
// (one point, the middle of a field, all on one spot, a route too short) are turned down with a reason.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadNet } from './world.mjs';
import { buildRace, snapNode } from '../../../src/raceTrack.js';
import { prepare, locate, racingDriver } from '../../../src/racing.js';
import { CarDynamics } from '../../../src/carPhysics.js';
import { MODELS } from '../../../src/vehicles.js';

const net = await loadNet();
// four points round Woodley, the way a player might tap them on the map
const ring = [[-2620 + 520, -2000], [-2620, -2000 + 520], [-2620 - 520, -2000], [-2620, -2000 - 520]];

test('waypoints round Woodley become a circuit: a clean line that closes, checkpoints in order and a grid', () => {
  const r = buildRace(net, ring, { loop: true, laps: 3, name: 'Round Woodley' });
  assert.ok(r.venue, r.error);
  const V = prepare(r.venue);
  assert.equal(V.kind, 'circuit'); assert.equal(V.laps, 3); assert.ok(V.loop);
  let gap = 0; for (let i = 1; i < V.n; i++) gap = Math.max(gap, Math.hypot(V.X[i] - V.X[i - 1], V.Z[i] - V.Z[i - 1]));
  assert.ok(gap < 9, `a ${gap.toFixed(1)} m gap in the line`);
  assert.ok(Math.hypot(V.X[0] - V.X[V.n - 1], V.Z[0] - V.Z[V.n - 1]) < 12, 'the circuit closes');
  assert.ok(V.total > 1500 && V.total < 12000, `${V.total.toFixed(0)} m`);
  for (let k = 1; k < V.checkpoints.length - 1; k++) assert.ok(V.checkpoints[k] > V.checkpoints[k - 1], 'checkpoints in order');
  assert.ok(V.checkpoints.length >= V.total / 400, `${V.checkpoints.length} checkpoints`);
  assert.equal(V.grid.length, 8);
  for (const g of V.grid) assert.ok(locate(V, g[3], g[0], g[1]).d < 4, 'grid places on the line');
  assert.ok(r.venue.roads.length > 0 && r.venue.wp.length === 4);
});

test('a sprint from one point to another, and the waypoints snapped to roads you can drive', () => {
  const a = snapNode(net, ring[0][0], ring[0][1]);
  assert.ok(a && a.node >= 0, 'a point near a road snaps to it');
  const r = buildRace(net, [ring[0], ring[2]], { loop: false });
  assert.ok(r.venue, r.error);
  assert.equal(r.venue.kind, 'sprint'); assert.equal(r.venue.laps, 1);
  const V = prepare(r.venue), last = V.checkpoints.at(-1);
  assert.equal(last, V.n - 1, 'a sprint finishes at the end of the line');
  assert.ok(V.grid.every(g => g[3] <= r.venue.start), 'the grid is behind the start line');
});

test('bad waypoints are turned down with a reason', () => {
  assert.match(buildRace(net, [ring[0]]).error, /two points/);
  assert.match(buildRace(net, [[90000, 90000], ring[0]]).error, /too far/);
  assert.match(buildRace(net, [ring[0], [ring[0][0] + 1, ring[0][1]]]).error, /same spot|short/);
});

test('a rival gets round your own circuit at a racing pace and stays on the road', () => {
  const V = prepare(buildRace(net, ring, { loop: true, laps: 1 }).venue);
  const dyn = new CarDynamics({ world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 }, events: { emit: () => {} },
    tiles: { landcover: () => 1, ground: () => 0, tileAt: () => null, buildingsNear() {} }, traffic: { list: [] } });
  const g = V.grid[0], v = { id: 'r', model: 'porsche911', def: MODELS.porsche911, x: g[0], y: 0, z: g[1], heading: g[2], sp: 0, v: 0 };
  const r = { i: g[3], lap: 0, grip: 0.94, pace: 1, lat: 0, latT: 0 };
  let t = 0, offT = 0, prev = r.i, half = false;
  while (t < 600) {
    dyn.drive(v, 1 / 60, racingDriver(V, r, v, dyn.ph(v), [], 1 / 60)); dyn.flush(v);
    t += 1 / 60;
    if (r.i > V.n * 0.4 && r.i < V.n * 0.6) half = true;
    if (half && prev > V.n * 0.8 && r.i < V.n * 0.2) break;
    prev = r.i;
    if (r.off > (V.HW[r.i] || 4) + 5) offT += 1 / 60;
  }
  assert.ok(t < 600, 'finished a lap');
  assert.ok(V.total / t > 12, `average ${(V.total / t * 2.237).toFixed(0)} mph`);
  assert.ok(offT < 4, `${offT.toFixed(1)} s off the road`);
});
