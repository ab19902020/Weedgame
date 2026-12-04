// v1.3.7: foot chases. Cal finds walls, fences and hedges in his way (obstacleAhead) to vault, climb or kick off;
// ladders up flat roofs (ladders.js); the police on foot route to him by the ladder, the wall or wait below
// (footChase.js); his Meshy ladder clip and the officers' chase clips; the Meshy animation jobs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { obstacleAhead, LADDER_CLIP, LADDER_UP } from '../../../src/parkour.js';
import { FootChase } from '../../../src/footChase.js';
import { pointIn } from '../../../src/ladders.js';

const root = new URL('../../../', import.meta.url);
// a world of rings (tiles' buildings: n=2 a wall or a fence, more a building) and breakables
const world = (rings, brk = [], ladders = null) => ({
  tiles: {
    buildingsNear(x, z, r, cb) { for (const g of rings) if (cb(g.P, 0, g.P.length / 2, g.top, g.base) === false) return; },
    ground: () => 0,
  },
  breakables: brk.length ? { gather(x, z, y, r, out) { for (const b of brk) out.push({ k: 'wall', b }); } } : null,
  ladders,
});
const box = (x0, z0, x1, z1, top) => ({ P: new Float32Array([x0, z0, x1, z0, x1, z1, x0, z1]), top, base: 0 });

test('a building wall ahead is found, with how high it rises and how square on he is', () => {
  const G = world([box(2, -5, 8, 5, 6)]);
  const o = obstacleAhead(G, 1, 0, 0, 0);
  assert.equal(o.kind, 'building');
  assert.ok(Math.abs(o.d - 1) < 1e-6);
  assert.equal(o.rise, 6);
  assert.ok(o.dot > 0.99);
  assert.ok(o.nx < -0.99);                    // (out of the wall, back towards him)
  assert.equal(obstacleAhead(G, 1, 0, 0, Math.PI), null);   // (facing away)
  assert.equal(obstacleAhead(G, -3, 0, 0, 0), null);        // (out of reach)
});

test('a wall run at on the slant reads as glancing; a roof below his feet is not in the way', () => {
  const G = world([box(2, -5, 8, 5, 6)]);
  const o = obstacleAhead(G, 1.3, 0, 0, 0.9, 1.2, 0.3);
  assert.ok(o && o.dot < 0.82 && o.dot > 0.45);   // (an auto kick-off's window)
  assert.equal(obstacleAhead(world([box(2, -5, 8, 5, 3)]), 1, 0, 2.9, 0), null);
});

test('a garden wall, a fence panel and a hedge are told apart; a broken one is not there', () => {
  const brk = (kind, extra = {}) => ({ kind, ax: 1, az: -2, bx: 1, bz: 2, y: 0, h: kind === 9 ? 0.62 : 1.1, T: 0.1, ...extra });
  assert.equal(obstacleAhead(world([], [brk(9)]), 0, 0, 0, 0).kind, 'lowwall');
  assert.equal(obstacleAhead(world([], [brk(8)]), 0, 0, 0, 0).kind, 'fence');
  assert.equal(obstacleAhead(world([], [brk(7)]), 0, 0, 0, 0).kind, 'hedge');
  assert.equal(obstacleAhead(world([], [brk(8, { broken: true })]), 0, 0, 0, 0), null);
  const w = obstacleAhead(world([{ P: new Float32Array([1, -3, 1, 3]), top: 2.4, base: 0 }]), 0, 0, 0, 0);
  assert.equal(w.kind, 'wall');
  assert.ok(Math.abs(w.rise - 2.4) < 1e-6);
});

test('a ladder\'s building is found by the point in its footprint', () => {
  const P = new Float32Array([0, 0, 10, 0, 10, 6, 0, 6]);
  assert.equal(pointIn(P, 0, 4, 5, 3), true);
  assert.equal(pointIn(P, 0, 4, 11, 3), false);
});

test('the police route to him on a roof by its ladder, up a low wall, or wait below a high one', () => {
  const L = { x: 10, z: 0, nx: 1, nz: 0, wx: 9.84, wz: 0, top: 8 };
  const FC = new FootChase(world([], [], { onBuilding: (x, z, y) => (y > 7 ? L : null) }));
  const r = FC.route({ x: 30, z: 0, y: 0 }, 5, 8, 0);
  assert.equal(r.how, 'ladder');
  assert.ok(Math.abs(r.x - 10.9) < 1e-6);          // (to its foot, out from the wall)
  assert.equal(FC.route({ x: 30, z: 0, y: 0 }, 5, 4, 0).how, 'wall');
  assert.equal(FC.route({ x: 30, z: 0, y: 0 }, 5, 6.5, 0).how, 'below');
  assert.equal(FC.route({ x: 30, z: 0, y: 0 }, 5, 0.5, 0).how, 'go');
});

test('an officer on a high roof goes down the ladder after him; off a low one they drop', () => {
  const L = { x: 10.16, z: 0, nx: 1, nz: 0, wx: 10, wz: 0, top: 9 };
  const high = new FootChase(world([box(0, -5, 10, 5, 9)], [], { onBuilding: () => L }));
  assert.equal(high.route({ x: 5, z: 0, y: 9 }, 30, 0, 0).how, 'ladderDown');
  const low = new FootChase(world([box(0, -5, 10, 5, 4)], [], { onBuilding: () => L }));
  assert.equal(low.route({ x: 5, z: 0, y: 4 }, 30, 0, 0).how, 'go');
});

test('busy while in a move or in the air, and a reset lets them go', () => {
  const FC = new FootChase(world([]));
  const o = { x: 0, z: 0, y: 0 };
  assert.equal(FC.busy(o), false);
  FC.st(o).air = true;
  assert.equal(FC.busy(o), true);
  FC.reset(o);
  assert.equal(FC.busy(o), false);
  assert.equal(o.act, null);
});

// the clip names in a .glb (its JSON chunk)
const clips = f => {
  const b = readFileSync(new URL(f, root)), n = b.readUInt32LE(12);
  return JSON.parse(b.subarray(20, 20 + n).toString()).animations.map(a => a.name);
};

test('Cal has the ladder climb from Meshy, played at the speed he goes up', () => {
  assert.ok(clips('www/characters/cal.glb').includes('ladder'));
  assert.ok(LADDER_CLIP > 0.2 && LADDER_CLIP < 0.6);
  assert.ok(LADDER_UP / LADDER_CLIP < 4);    // (not a blur)
});

test('the officers get the chase clips on their own rig', () => {
  const c = clips('www/characters/chase_rig.glb');
  for (const n of ['sprint', 'vault', 'jump_grab', 'climb_wall', 'land_roll', 'slide', 'hop', 'ladder']) assert.ok(c.includes(n), n);
  const src = readFileSync(new URL('src/riggedPeople.js', root), 'utf8');
  assert.match(src, /characters\/chase_rig\.glb/);
});

test('Meshy animation jobs cost 3 credits and wait for approval before they spend', () => {
  const J = JSON.parse(readFileSync(new URL('tools/meshy/jobs/02-chase-anims.json', root)));
  for (const j of J.jobs) {
    assert.equal(j.kind, 'animation');
    assert.ok(Number.isInteger(j.action_id) && j.rig_task_id, j.id);
  }
  assert.ok(J.jobs.some(j => !j.approved));
  const py = readFileSync(new URL('tools/meshy/meshy_jobs.py', root), 'utf8');
  assert.match(py, /'animation': 3/);
  assert.match(py, /waiting for approval/);
});
