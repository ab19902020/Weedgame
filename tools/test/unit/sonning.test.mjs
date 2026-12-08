// Sonning House (src/sonning.js, tools/sonning, www/assets/sonning/estate.json): the plan holds together (ten bays
// in the garage, the ramp down to its door, the house inside the fence), the ground is the estate's (level lawns that
// meet the land at the fence, the ramp, the garage floor under the lawn), the fence and the gate keep you out until
// it's opened, nobody else gets in, and the house can be walked: in by the front door, up the stair, into the pool.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Estate, ESTATE } from '../../../src/sonning.js';
import { MODELS, PACK } from '../../../src/vehicles.js';

const L = JSON.parse(fs.readFileSync(new URL('../../../www/assets/sonning/estate.json', import.meta.url)));
const OX = ESTATE.x, OZ = ESTATE.z;
globalThis.fetch = async () => ({ json: async () => L });

function world() {
  const flat = 30;   // the map's own ground round the estate, for the tests: flat, 30 m up
  const tiles = { ground: () => flat, vehicleGround: () => flat, landcover: () => 7, tiles: new Map() };
  const me = { x: 0, z: 0, y: 0, cash: 10e6, short: 'Cal' };
  const G = { scene: { add() {} }, tiles, brothers: { me, list: [me], vel: { x: 0, z: 0 }, cam: {}, vehicleOf: () => null }, traffic: { list: [], add: v => (v.def = MODELS[v.model], G.traffic.list.push(v), v), remove: v => { const i = G.traffic.list.indexOf(v); if (i >= 0) G.traffic.list.splice(i, 1); } },
    camera: { position: { x: 0, y: 0, z: 0 } }, hud: { toast() {} }, peds: { list: [] }, U: null };
  const E = new Estate(G); E.setup(L); G.estate = E;
  return { G, E, me, flat };
}
const W = (lx, lz) => [lx + OX, lz + OZ];

test('the plan: ten bays in the garage, clear of each other, the ramp down to its door', () => {
  assert.equal(L.bays.length, 10);
  const g = L.garage;
  for (const [x, z] of L.bays) {
    assert.ok(x - 1.1 > g.x0 && x + 1.1 < g.x1, 'bay inside the garage across');
    assert.ok(z - 2.9 > g.z0 && z + 2.9 < g.z1, 'and along: room for a 5.6 m car');
  }
  for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) {
    const [a, b] = [L.bays[i], L.bays[j]];
    assert.ok(Math.abs(a[0] - b[0]) >= 3.3 || Math.abs(a[1] - b[1]) >= 6, `bays ${i} and ${j} apart`);
  }
  const R = L.ramp; assert.equal(R.z1, g.z0, 'the ramp ends at the garage'); assert.ok(R.x0 >= g.door[0] - 0.01 && R.x1 <= g.door[1] + 0.01, 'at its door');
  assert.ok(L.gate.x === L.rect[2], 'the gate is in the fence on the lane');
  for (const r of L.shell) assert.ok(r[0] > L.rect[0] && r[2] < L.rect[2] && r[1] > L.rect[1] && r[3] < L.rect[3], 'the house is inside the fence');
  assert.equal(L.terrain.rows.length > 10 && L.terrain.rows[0].length > 10, true);
  assert.ok(L.price >= 1e6);
});

test('the ground: level lawns meeting the land at the fence, the ramp, and the garage floor under the lawn', () => {
  const { G, E } = world();
  // at the fence the lawn is the land's (the tiles' heights from the terrain grid)
  for (const [lx, lz] of [[-77, 0], [0, -45], [20, 53], [137, 30]]) assert.ok(Math.abs(E.lawn(lx, lz) - E.terrain(lx, lz)) < 0.01, `meets the land at ${lx},${lz}`);
  // the terraces and the house's floor
  assert.ok(Math.abs(G.tiles.ground(...W(-12, 0), L.y0 + 1) - L.y0 - L.fl) < 1e-9);
  assert.ok(Math.abs(G.tiles.ground(...W(0, 0), L.y0 + 1) - L.y0) < 1e-9);
  // the ramp: level at the top, down to the garage floor at its foot, never steeper than 1 in 4
  const R = L.ramp; let prev = E.rampY(R.z0);
  assert.equal(prev, 0); assert.equal(E.rampY(R.z1), L.garage.floor);
  for (let z = R.z0; z <= R.z1; z += 0.25) { const y = E.rampY(z); assert.ok(prev - y <= 0.25 * 0.25 + 1e-9, 'gentle'); prev = y; }
  // over the garage: the lawn from above, the garage floor from below
  const [gx, gz] = W(65, 40);
  assert.ok(Math.abs(G.tiles.ground(gx, gz, L.y0 + 0.5) - L.y0) < 1, 'the lawn over it');
  assert.equal(G.tiles.vehicleGround(gx, gz, L.y0 + L.garage.floor + 0.3), L.y0 + L.garage.floor, 'the floor down there');
  // outside the fence: the map's
  assert.equal(G.tiles.ground(OX - 120, OZ, 40), 30);
});

test('the fence and the gate: shut, it stops you and a car; opened from the phone (the owner only), you go through', () => {
  const { G, E, me } = world();
  const y = L.y0;
  // walking west into the shut gate from the lane
  let [x, z] = W(138, 1);
  for (let i = 0; i < 40; i++) [x, z] = E.pushOut(x - 0.1, z, 0.36, y);
  assert.ok(x - OX > L.gate.x, 'kept outside');
  // not the owner: the phone won't open it
  assert.equal(E.openGate(true), false);
  E.grant(false); assert.ok(me.estate && E.owned);
  assert.equal(E.openGate(true), true);
  for (let i = 0; i < 80; i++) E.update(0.1);
  assert.ok(E.gate > 0.99, 'open');
  [x, z] = W(138, 0.3);
  for (let i = 0; i < 40; i++) [x, z] = E.pushOut(x - 0.1, z, 0.36, y);
  assert.ok(x - OX < L.gate.x - 1.5, 'through it');
  // a car at the shut gate has walls to hit
  E.openGate(false); for (let i = 0; i < 80; i++) E.update(0.1);
  const c = []; E.gather({ x: OX + 140, z: OZ, y }, 5, c);
  assert.ok(c.some(o => o.k === 'wall'));
  // the garage's walls only for what's down there
  const down = []; E.gather({ x: OX + 55, z: OZ + 40, y: y + L.garage.floor }, 4, down);
  assert.ok(down.length && down.every(o => o.k === 'wall'));
});

test('nobody else gets in: someone walking through the grounds is put back outside the fence', () => {
  const { G, E } = world();
  const p = { x: OX + 20, z: OZ + 40, goal: {} };
  G.peds.list.push(p);
  E.update(0.016);
  assert.ok(!E.covers(p.x, p.z), 'outside');
});

test('the house: up the stair to the landing, kept indoors, the pool has its steps, and the doors out', () => {
  const { E } = world();
  const H = E.house, S = L.house.stair, f0 = H.floor0;
  // the stair, step by step (it rises east along its flight)
  let y = f0;
  for (let x = S.x0 - 0.5; x <= S.x1 + 1.5; x += 0.1) y = H.floorAt(OX + x, OZ + (S.z0 + S.z1) / 2, y);
  assert.ok(Math.abs(y - f0 - L.house.ff) < 0.01, 'at the top: upstairs');
  // a walk at the outside wall stays indoors
  const [x, z] = H.collide(OX + 7.6, OZ + 10, 0.3, f0);
  assert.ok(x - OX < 7, 'kept in');
  // into the pool from its east end (open: no edge there), down its steps, the shallow end, the slope, the well
  const P = L.house.pool, mz = (P[1] + P[3]) / 2; y = f0;
  const [ex] = H.collide(OX + P[2] + 0.2, OZ + mz, 0.3, f0); assert.ok(Math.abs(ex - OX - P[2] - 0.2) < 1e-6, 'the east end is open');
  const [sx, sz] = H.collide(OX + (P[0] + P[2]) / 2, OZ + P[1] - 0.2, 0.3, f0); assert.ok(sz - OZ < P[1] - 0.25, 'the long sides are not'); void sx;
  for (let lx = P[2] + 0.5; lx > P[0] + 2; lx -= 0.1) y = H.floorAt(OX + lx, OZ + mz, y);
  assert.ok(Math.abs(y - f0 + L.house.poolFloor.deep) < 0.01, 'on the bottom of the well');
  // and back out the same way
  for (let lx = P[0] + 2; lx < P[2] + 0.6; lx += 0.1) y = H.floorAt(OX + lx, OZ + mz, y);
  assert.ok(Math.abs(y - f0) < 0.01, 'out again');
  // the doors
  assert.equal(H.prompt({ x: OX + L.door.x - 0.6, z: OZ + L.door.z, y: f0 }).act, 'estateOut');
  assert.equal(H.prompt({ x: OX + L.liftH.x, z: OZ + L.liftH.z, y: f0 }).at, 'lift');
  // bullets stop at the walls
  assert.ok(H.ray(-20, -10, 20, -10, 1.2) < 1);
});

test('the pool: water to swim in, the springboard climbed, a dive off it into the well, out over the side', () => {
  const { E, me } = world();
  const H = E.house, P = L.house.pool, F = L.house.poolFloor, Bd = L.house.board, f0 = H.floor0;
  assert.ok(F.deep >= 3.2 && F.shallow <= 1.4, 'a diving well, a shallow end');
  assert.equal(H.waterAt(OX + (P[0] + P[2]) / 2, OZ + (P[1] + P[3]) / 2), f0 + F.top, 'water over the pool');
  assert.equal(H.waterAt(OX + P[0] - 1, OZ + P[1] + 1), null, 'none on the deck');
  // up the stair, on to the stand, along the board
  let y = f0;
  const [sx0, sz0, sx1, sz1] = Bd.stair, cx = (sx0 + sx1) / 2;
  for (let lz = sz1 + 0.6; lz > sz0 - 0.4; lz -= 0.05) y = H.floorAt(OX + cx, OZ + lz, y);
  assert.ok(Math.abs(y - f0 - Bd.h) < 0.01, 'up on the stand');
  for (let lx = cx; lx < Bd.x1 - 0.2; lx += 0.05) y = H.floorAt(OX + lx, OZ + Bd.z, y);
  assert.ok(y - f0 > Bd.h, 'out along the board');
  me.x = OX + Bd.x1 - 0.3; me.z = OZ + Bd.z; me.y = y; me.inside = 'sonning';
  assert.equal(H.prompt(me)?.act, 'estateDive');
  // the dive: a figure in the air, then in the water, under it, in the well
  const actor = {}, Bro = { me, actor: [actor], active: 0, vel: { x: 0, z: 0 }, followCam() {}, G: E.G };
  Object.assign(E.G, { time: 0, U: { wake: { value: { set() {}, z: 0 } } } });
  E.startDive(); assert.ok(E.dive);
  let n = 0; while (E.diving(Bro, 1 / 60) && n < 600) n++;
  assert.ok(n > 30 && n < 300, 'a second or so in the air');
  assert.ok(me.swimming && E.G.brothers.swimS?.under !== false, 'in, and under');
  assert.ok(me.x - OX < F.well + 0.5, 'into the well');
  // out over the side
  me.under = false; Bro.swimS = { under: false }; me.x = OX + (P[0] + P[2]) / 2; me.z = OZ + P[1] + 0.4;
  const p = H.prompt(me); assert.equal(p?.act, 'estateClimb');
  E.climbOut(p.to); assert.ok(!me.swimming && me.z - OZ < P[1] && Math.abs(me.y - f0) < 1e-6, 'up on the deck');
});

test('the helipad: level, a little proud of the lawn, and where your own helicopter waits', () => {
  const { E, me } = world(), Hp = L.helipad;
  assert.ok(Hp && Hp.r >= 9, 'big enough for the rotor');
  assert.ok(Math.abs(E.surface(Hp.x, Hp.z) - Hp.h) < 1e-6 && Math.abs(E.surface(Hp.x + Hp.r - 1, Hp.z) - Hp.h) < 1e-6, 'level');
  for (const [tx, tz] of L.trees) assert.ok(Math.hypot(tx - Hp.x, tz - Hp.z) > Hp.r + 4, 'no tree over it');
  assert.equal(E.helipad(), null, 'not yours yet');
  me.estate = true;
  const s = E.helipad(); assert.ok(s && Math.abs(s.x - OX - Hp.x) < 1e-6 && s.stand);
});

test('buying it, and the Dev menu giving it with the seven-car collection staged in the garage', () => {
  const { G, E, me } = world();
  me.cash = 1000; assert.equal(E.buy(), false); assert.ok(!E.owned);
  me.cash = L.price + 5; assert.equal(E.buy(), true); assert.ok(E.owned); assert.equal(Math.round(me.cash), 5);
  for (const m of Object.keys(MODELS)) if (MODELS[m].pack) PACK.loaded.add(m);   // (as if the car pack were in)
  const w = world(); w.E.grant(true);
  const cars = w.G.traffic.list.filter(v => /^estate2-/.test(v.id));
  assert.equal(cars.length, 7, 'the collection');
  assert.equal(new Set(cars.map(v => v.model)).size, 7, 'seven different cars');
  assert.equal(new Set(cars.map(v => v.custom.paint)).size, 7, 'each in its own colour');
  assert.ok(cars.every(v => v.custom.rimStyle > 0 && v.owner), 'custom wheels, and yours');
  w.E.grant(true); assert.equal(w.G.traffic.list.filter(v => /^estate2-/.test(v.id)).length, 7, 'given again: still seven');
  for (const v of cars) { assert.ok(w.E.inGarage(v.x - OX, v.z - OZ)); assert.equal(v.y, L.y0 + L.garage.floor); }
  // none of them overlapping (their footprints, as angled, kept a car's width apart) nor in the lane in from the door
  const corners = v => { const c = Math.cos(v.heading), s = Math.sin(v.heading), hl = v.def?.L / 2 || 2.3, hw = v.def?.W / 2 || 1;
    return [[hl, hw], [hl, -hw], [-hl, hw], [-hl, -hw]].map(([u, q]) => [v.x - OX + c * u - s * q, v.z - OZ + s * u + c * q]); };
  for (const v of cars) for (const [x, z] of corners(v)) {
    assert.ok(w.E.inGarage(x, z, -0.3), v.model + ' clear of the walls');
    if (z < 37) assert.ok(x < 67 || x > 73, v.model + ' clear of the way in');
  }
  // an old save's ten-car fleet, still in its bays, makes way for the collection
  const x = world(); x.G.traffic.add({ id: 'estate-3', model: 'f40', x: OX + 70, y: L.y0 + L.garage.floor, z: OZ + 33, heading: 0, parked: true });
  x.E.grant(true); assert.ok(!x.G.traffic.list.some(v => v.id === 'estate-3'));
});
