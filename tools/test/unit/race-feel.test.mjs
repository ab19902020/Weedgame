// Racing feel (src/raceFeel.js, v0.56): the input filters, the wall friction, the handbrake's hook-up, fair
// rubber-banding, checkpoints that can't be missed at speed, the slipstream's wake, and what a race clears off the
// streets (and that it all comes back).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lowPass, shapeAxis, oneEuro, wallFriction, wallBounce, handbrakeRecover, rubberBand, crossedGate, clearAction, lineIndex, onLine, draftFactor } from '../../../src/raceFeel.js';
import { prepare } from '../../../src/racing.js';
import { CarDynamics } from '../../../src/carPhysics.js';
import { MODELS } from '../../../src/vehicles.js';

const venues = JSON.parse(readFileSync(new URL('../../../www/world/races.json', import.meta.url), 'utf8')).venues.map(prepare);

test('low-pass is frame-rate independent and converges', () => {
  let a = 0, b = 0;
  for (let k = 0; k < 30; k++) a = lowPass(a, 1, 1 / 30, 0.05);
  for (let k = 0; k < 60; k++) b = lowPass(b, 1, 1 / 60, 0.05);
  assert.ok(Math.abs(a - b) < 1e-6 && a > 0.99);
  assert.equal(lowPass(0.3, 1, 0, 0.05), 0.3);
});

test('axis shaping: deadzone, odd, monotonic, full lock at the edge, finer near the middle', () => {
  assert.equal(shapeAxis(0.05, 0.08), 0);
  assert.equal(shapeAxis(1), 1); assert.equal(shapeAxis(-1), -1);
  assert.ok(Math.abs(shapeAxis(-0.5) + shapeAxis(0.5)) < 1e-12);
  let prev = -Infinity; for (let x = 0; x <= 1.0001; x += 0.01) { const y = shapeAxis(x); assert.ok(y >= prev - 1e-12); prev = y; }
  assert.ok(shapeAxis(0.3, 0, 0.35) < 0.3);
});

test('1-euro: still phone jitter is smoothed, a quick turn follows without lag', () => {
  const st = {}; let worst = 0;
  for (let k = 0; k < 240; k++) { const y = oneEuro(st, 0.2 + (k % 2 ? 0.02 : -0.02), 1 / 60); if (k > 60) worst = Math.max(worst, Math.abs(y - 0.2)); }
  assert.ok(worst < 0.012, `jitter ${worst}`);
  const q = {}; oneEuro(q, 0, 1 / 60); let y = 0;
  for (let k = 0; k < 9; k++) y = oneEuro(q, Math.min(1, (k + 1) / 6), 1 / 60);   // a turn over 0.1 s
  assert.ok(y > 0.7, `followed to ${y.toFixed(2)} within 150 ms`);
});

test('walls: a glancing scrape slides along, a square hit stops', () => {
  assert.ok(wallFriction(-1, 30) < 0.1);
  assert.ok(wallFriction(-20, 1) > 0.34);
  assert.ok(wallFriction(-5, 20) < wallFriction(-15, 15));
  assert.ok(wallBounce(-1, 30) > wallBounce(-20, 1));
  for (const [a, b] of [[-1, 30], [-20, 1], [-8, 8]]) { const f = wallFriction(a, b), e = wallBounce(a, b); assert.ok(f >= 0.08 && f <= 0.35 && e >= 0.12 && e <= 0.25); }
});

test('the handbrake: rear grip back over a third of a second, not in one step', () => {
  let g = handbrakeRecover(1, 1 / 120, true); assert.equal(g, 0.42);
  g = handbrakeRecover(g, 1 / 120, false); assert.ok(g < 0.5);
  for (let k = 0; k < 60; k++) g = handbrakeRecover(g, 1 / 120, false);
  assert.equal(g, 1);
});

test('rubber-banding is smooth, bounded to 5% and centred', () => {
  assert.equal(rubberBand(0), 1);
  assert.ok(rubberBand(-5000) <= 1.05 && rubberBand(-5000) > 1.049);
  assert.ok(rubberBand(5000) >= 0.95);
  let prev = Infinity; for (let g = -1000; g <= 1000; g += 10) { const r = rubberBand(g); assert.ok(r <= prev); prev = r; }
});

test('checkpoints: crossing the gate counts at any speed, across the whole road; passing beside it does not', () => {
  for (const V of venues) for (const i of V.checkpoints) {
    const a = V.loop ? (i - 1 + V.n) % V.n : Math.max(0, i - 1), b = V.loop ? (i + 1) % V.n : Math.min(V.n - 1, i + 1); let tx = V.X[b] - V.X[a], tz = V.Z[b] - V.Z[a]; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    const nx = -tz, nz = tx, hw = V.HW[i] || 4;
    for (const lat of [0, hw * 0.9, -hw * 0.9, hw + 4]) for (const step of [1, 5, 9]) {       // up to 9 m a frame (over 300 mph at 30 fps)
      const x0 = V.X[i] - tx * step * 0.5 + nx * lat, z0 = V.Z[i] - tz * step * 0.5 + nz * lat;
      assert.ok(crossedGate(V, i, x0, z0, x0 + tx * step, z0 + tz * step), `${V.id} cp ${i} lat ${lat} step ${step}`);
    }
    const x0 = V.X[i] - tx * 3 + nx * (hw + 25), z0 = V.Z[i] - tz * 3 + nz * (hw + 25);
    assert.ok(!crossedGate(V, i, x0, z0, x0 + tx * 6, z0 + tz * 6), `${V.id} cp ${i}: 25 m off to the side`);
    const y0 = V.X[i] + tx * 8, w0 = V.Z[i] + tz * 8;
    assert.ok(!crossedGate(V, i, y0, w0, y0 + tx * 5, w0 + tz * 5), `${V.id} cp ${i}: already past it`);
  }
});

test('slipstream wake: strongest close behind, none alongside or far back', () => {
  assert.ok(draftFactor(5, 0) > 0.9); assert.equal(draftFactor(30, 0), 0); assert.equal(draftFactor(2, 0), 0);
  assert.equal(draftFactor(10, 3), 0); assert.ok(draftFactor(20, 1.6) > 0);
  assert.ok(draftFactor(8, 0) > draftFactor(16, 0));
});

test('a race clears the streets (moving traffic gone, services and cars parked on the line put away) and gives it back', () => {
  const V = venues.find(v => v.id === 'woodley'), L = lineIndex(V), i = V.checkpoints[2];
  assert.ok(onLine(V, L, V.X[i], V.Z[i])); assert.ok(!onLine(V, L, V.X[i] + 500, V.Z[i] + 500));
  const mine = { player: true }, rival = { racer: true }, keep = new Set([rival]);
  const t = { kind: 'traffic' }, bus = { kind: 'bus', persistent: true, busData: {} }, police = { kind: 'police', persistent: true };
  const parkedOn = { kind: 'parked', parked: true }, parkedOff = { kind: 'parked', parked: true }, own = { kind: 'parked', parked: true, owner: 'Cal' };
  assert.equal(clearAction(mine, keep, false), 'keep'); assert.equal(clearAction(rival, keep, false), 'keep');
  assert.equal(clearAction(t, keep, false), 'remove');
  assert.equal(clearAction(bus, keep, false), 'hide'); assert.equal(clearAction(police, keep, false), 'hide');
  assert.equal(clearAction(parkedOn, keep, true), 'hide'); assert.equal(clearAction(parkedOff, keep, false), 'keep');
  assert.equal(clearAction(own, keep, true), 'keep');
});

test('Racing.clearStreets / sweepStreets / restoreStreets round trip on a stub town', async () => {
  // (no DOM in node: the methods run on a bare object with Racing's prototype)
  const proto = (await import('../../../src/racing.js')).Racing.prototype;
  const V = venues.find(v => v.id === 'woodley'), i = V.checkpoints[3];
  const list = [], removed = [];
  const add = o => (list.push(o), o);
  const rival = add({ id: 'r', racer: true, x: V.X[0], z: V.Z[0] });
  const traffic = add({ id: 't', kind: 'traffic', x: V.X[i], z: V.Z[i] });
  const bus = add({ id: 'b', kind: 'bus', persistent: true, busData: {}, x: 0, z: 0 });
  const onRoute = add({ id: 'p1', kind: 'parked', parked: true, x: V.X[i], z: V.Z[i] });
  const offRoute = add({ id: 'p2', kind: 'parked', parked: true, x: V.X[i] + 900, z: V.Z[i] + 900 });
  const crossing = { id: 'pc', mode: 'cross', x: V.X[i], z: V.Z[i] };
  const G = { traffic: { list, hold: false, remove(o) { removed.push(o); list.splice(list.indexOf(o), 1); } }, peds: { list: [{ id: 'ped', x: V.X[i] + 900, z: V.Z[i] + 900 }, crossing], hold: false }, emergency: { calls: [], end() {} } };
  const R = Object.create(proto); R.G = G; R.race = { V, racers: [{ v: rival }] };
  R.clearStreets();
  assert.deepEqual(removed, [traffic]);
  assert.ok(bus.hidden && onRoute.hidden && !offRoute.hidden && !rival.hidden);
  // (v1.4.3) by default the pavements are cleared too (raceOptions: people 'off'), and nobody new comes or crosses
  assert.ok(G.traffic.hold && G.peds.hold && G.peds.noCross && G.peds.list.length === 0 && G.traffic.raceCap == null);
  // something new streams in mid-race: swept away too
  const late = add({ id: 't2', kind: 'traffic', x: 1, z: 1 }), latePark = add({ id: 'p3', kind: 'parked', parked: true, x: V.X[i + 5], z: V.Z[i + 5] });
  G.peds.list.push({ id: 'ped2', x: V.X[i + 5], z: V.Z[i + 5] });
  R.sweepStreets();
  assert.ok(removed.includes(late) && latePark.hidden && G.peds.list.length === 0);
  R.restoreStreets();
  assert.ok(!bus.hidden && !onRoute.hidden && !latePark.hidden && !G.traffic.hold && !G.peds.hold && !G.peds.noCross && G.peds.raceScale == null);
  assert.equal(G.peds.list.length, 3);
});

test('(v1.4.3) a race with light traffic and a few people: the nearest cars keep going, a capped few come, people stay off the road', async () => {
  const mod = await import('../../../src/racing.js'), proto = mod.Racing.prototype;
  const store = {}; globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
  try {
    assert.deepEqual(mod.raceOptions(), { traffic: 'off', people: 'off' });
    mod.setRaceOption('traffic', 'light'); mod.setRaceOption('people', 'light');
    assert.deepEqual(mod.raceOptions(), { traffic: 'light', people: 'light' });
    const V = venues.find(v => v.id === 'woodley'), i = V.checkpoints[3];
    const list = [], removed = [], add = o => (list.push(o), o);
    const me = add({ id: 'me', player: true, x: V.X[0], z: V.Z[0] });
    const cars = Array.from({ length: 10 }, (_, k) => add({ id: 't' + k, kind: 'traffic', x: V.X[0] + 20 * (k + 1), z: V.Z[0] }));
    const G = { traffic: { list, hold: false, remove(o) { removed.push(o); list.splice(list.indexOf(o), 1); } }, peds: { list: [{ id: 'ped', x: V.X[i] + 900, z: V.Z[i] + 900 }, { id: 'pc', mode: 'cross', x: V.X[i], z: V.Z[i] }], hold: false }, emergency: { calls: [], end() {} } };
    const R = Object.create(proto); R.G = G; R.race = { V, racers: [{ v: me, player: true }], me: { v: me } };
    R.clearStreets();
    assert.equal(removed.length, 10 - mod.LIGHT_TRAFFIC);
    assert.ok(cars.slice(0, mod.LIGHT_TRAFFIC).every(c => list.includes(c)), 'the nearest stay');
    assert.ok(!G.traffic.hold && G.traffic.raceCap === 1 + mod.LIGHT_TRAFFIC);
    assert.ok(!G.peds.hold && G.peds.noCross && G.peds.raceScale === 0.25);
    assert.deepEqual(G.peds.list.map(p => p.id), ['ped'], 'the one crossing is put away, the one on the pavement stays');
    R.restoreStreets();
    assert.ok(G.traffic.raceCap == null && G.peds.raceScale == null);
  } finally { delete globalThis.localStorage; }
});

test('a car glancing off a wall at 100 km/h slides along it and keeps going', () => {
  const wall = new Float32Array([-50, 3, 400, 3]);   // a wall along x at z = 3
  const dyn = new CarDynamics({ world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 }, events: { emit: () => {} },
    tiles: { landcover: () => 1, ground: () => 0, tileAt: () => null, buildingsNear(x, z, r, cb) { cb(wall, 0, 2, 10, -1); } }, traffic: { list: [] } });
  const v = { id: 'w', model: 'hothatch', def: MODELS.hothatch, x: 0, y: 0, z: 0, heading: 0.14, sp: 0, v: 0, player: true };
  const ph = dyn.ph(v); ph.vx = Math.cos(0.14) * 28; ph.vz = Math.sin(0.14) * 28; ph.gear = 4;
  let hit = 0;
  for (let k = 0; k < 90; k++) { dyn.drive(v, 1 / 60, { throttle: 0.5, brake: 0, steer: 0, assists: 1 }); hit = Math.max(hit, dyn.flush(v) || 0); }
  const sp = Math.hypot(ph.vx, ph.vz);
  assert.ok(v.z < 3.2, `stayed this side of the wall (z ${v.z.toFixed(2)})`);
  assert.ok(sp > 21, `kept ${sp.toFixed(1)} of 28 m/s`);
});
