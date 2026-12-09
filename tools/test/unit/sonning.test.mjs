// Sonning House (src/sonning.js, tools/sonning, www/assets/sonning/estate.json): the plan holds together (twenty-two
// bays round the garage's gallery, the ramp down to its door, the house inside the fence), the ground is the estate's (level lawns that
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

// a car's footprint in a bay (x, z, heading: it faces (cos h, sin h)), hl and hw its half length and width
const footprint = (x, z, h, hl = 2.75, hw = 1.05) => { const c = Math.cos(h), s = Math.sin(h); return [[hl, hw], [hl, -hw], [-hl, -hw], [-hl, hw]].map(([u, q]) => [x + c * u - s * q, z + s * u + c * q]); };
const apart = (A, B) => {   // two convex outlines with a gap between them (separating axes)
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], nx = bz - az, nz = ax - bx;
    const pa = A.map(([x, z]) => x * nx + z * nz), pb = B.map(([x, z]) => x * nx + z * nz);
    if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return true;
  }
  return false;
};

test('the plan: twenty-six bays round the gallery, clear of its walls and of each other, the ramp down to its door', () => {
  const { E } = world();
  assert.equal(L.bays.length, 26);
  const g = L.garage, [tx, tz, tr] = g.turn;
  const F = L.bays.map(([x, z, h]) => footprint(x, z, h));
  L.bays.forEach(([x, z, h], i) => {
    for (const [px, pz] of F[i]) {
      assert.ok(E.inHall(px, pz, 0.15), `bay ${i}: room for a 5.5 m car inside the walls`);
      assert.ok(Math.hypot(px - tx, pz - tz) > tr + 0.5, `bay ${i} off the turntable`);
      if (pz < 37) assert.ok(px < g.door[0] || px > g.door[1], `bay ${i} out of the way in`);
      assert.ok(px > L.lounge.x1 + 1, `bay ${i} clear of the lounge`);
    }
    for (const [cx, cz] of g.cols) assert.ok(apart(F[i], footprint(cx, cz, 0, g.colr + 0.3, g.colr + 0.3)), `bay ${i} clear of the column`);
    assert.ok(E.inHall(x + Math.cos(h) * 5.5, z + Math.sin(h) * 5.5, 1), `bay ${i} faces out into the hall`);
  });
  for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) assert.ok(apart(F[i], F[j]), `bays ${i} and ${j} apart`);
  // ((v1.7.12) the turntable out of the way in: the floor in from the door clear to the far side)
  assert.ok(Math.abs(tx - (g.door[0] + g.door[1]) / 2) > 15, 'the turntable clear of the way in');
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
  // the lounge's podium raised in the gallery's west end, its two steps down, the lift lobby at its level
  const fl = L.garage.floor, LO = L.lounge, at = (lx, lz) => G.tiles.ground(...W(lx, lz), L.y0 + fl + 0.6) - L.y0;
  assert.ok(Math.abs(at(44, 46) - (fl + LO.h)) < 1e-9, 'the podium');
  assert.ok(Math.abs(at(LO.x1 + 0.2, 40) - (fl + LO.h - 0.15)) < 1e-9 && Math.abs(at(LO.x1 + LO.run + 0.2, 40) - (fl + LO.h - 0.3)) < 1e-9, 'its steps');
  assert.ok(Math.abs(at(LO.x1 + 2 * LO.run + 0.2, 40) - fl) < 1e-9, 'the hall at their foot');
  assert.ok(Math.abs(at(L.liftG.x, L.liftG.z) - (fl + LO.h)) < 1e-9, 'the lobby');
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

test('the gallery: up the lounge\'s steps to the lift lobby, the glass keeps you on the podium, no car up the steps', () => {
  const { G, E, me } = world(); E.grant(false);
  const fl = L.garage.floor, LO = L.lounge, walk = (x0, z0, dx, dz, n) => {
    let [x, z] = W(x0, z0);
    for (let i = 0; i < n; i++) { const y = L.y0 + E.gfloor(x - OX, z - OZ); [x, z] = E.pushOut(x + dx, z + dz, 0.36, y); }
    return [x - OX, z - OZ];
  };
  // in from the hall at the steps: up on to the podium, into the lobby, up to the lift's doors
  const [lx, lz] = walk(54, 40, -0.1, 0, 240);
  assert.ok(lx < L.lobby[2] && lx > L.lobby[0] + 0.3, 'in the lobby, at the lift wall');
  assert.equal(E.gfloor(lx, lz), fl + LO.h);
  me.x = lx + OX; me.z = lz + OZ; me.y = L.y0 + fl + LO.h;
  assert.equal(E.promptFor(me)?.at, 'lift', 'the lift up to the house');
  // along the hall beside the podium: its glass edge keeps you off it (and on it)
  const [bx] = walk(50, 33, -0.1, 0, 120); assert.ok(bx > LO.x1 + 0.3, 'kept off the podium\'s edge');
  const [cx] = walk(44, 33, 0.1, 0, 120); assert.ok(cx < LO.x1 - 0.3, 'kept on it');
  // a car at the steps' foot has a wall there; a person doesn't
  const c = []; E.gather({ x: OX + LO.x1 + 2.6, z: OZ + 40, y: L.y0 + fl }, 2.4, c);
  assert.ok(c.some(o => o.k === 'wall' && Math.abs(o.P[0] - OX - (LO.x1 + 2 * LO.run)) < 1e-6), 'the steps are walled for a car');
  // the camera down there stays inside the hall's round end, not its bounding box
  const cam = { x: OX + 99, y: L.y0 + fl + 1.5, z: OZ + 31 };
  E.camClamp(cam, OX + 90, L.y0 + fl + 1.2, OZ + 40);
  assert.ok(E.inHall(cam.x - OX, cam.z - OZ, 0.3), 'in the round');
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
  // (its long sides you walk off, in; in the water they keep you in: the test below)
  const [, sz] = H.collide(OX + (P[0] + P[2]) / 2, OZ + P[1] - 0.2, 0.3, f0); assert.ok(Math.abs(sz - OZ - P[1] + 0.2) < 1e-6, 'nor the long sides, on the deck');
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

test('the pool: water to swim in, both boards climbed, a dive off each into the well, out over the side', () => {
  const { E, me } = world();
  const H = E.house, P = L.house.pool, F = L.house.poolFloor, f0 = H.floor0;
  assert.ok(F.deep >= 3.2 && F.shallow <= 1.4, 'a diving well, a shallow end');
  assert.equal(H.waterAt(OX + (P[0] + P[2]) / 2, OZ + (P[1] + P[3]) / 2), f0 + F.top, 'water over the pool');
  assert.equal(H.waterAt(OX + P[0] - 1, OZ + P[1] + 1), null, 'none on the deck');
  assert.deepEqual(L.house.boards.map(b => b.h).sort(), [1, 2], 'a springboard at 1 m, a firm board at 2 m');
  const actor = {}, Bro = { me, actor: [actor], active: 0, vel: { x: 0, z: 0 }, followCam() {}, G: E.G };
  Object.assign(E.G, { time: 0, U: { wake: { value: { set() {}, z: 0 } } } });
  for (const Bd of L.house.boards) {
    // walked up its stair from the deck (the steps' sides and the stand's rails in the way), on to the stand, out along the board
    const [sx0, zf, sx1, zh] = Bd.stair, cx = (sx0 + sx1) / 2, up = Math.sign(zh - zf);
    let x = OX + cx, z = OZ + zf - up * 0.8, y = f0;
    for (let i = 0; i < 160 && Math.abs(z - OZ - (zh + up * 0.5)) > 0.04; i++) { [x, z] = H.collide(x, z + up * 0.04, 0.3, y); y = H.floorAt(x, z, y); }
    assert.ok(Math.abs(y - f0 - Bd.h) < 0.01, `up on the ${Bd.h} m stand`);
    for (let i = 0; i < 200 && x - OX < Bd.x1 - 0.3; i++) { [x, z] = H.collide(x + 0.04, z + (OZ + Bd.z - z) * 0.3, 0.3, y); y = H.floorAt(x, z, y); }
    assert.ok(x - OX > Bd.x1 - 0.4 && y - f0 > Bd.h, `out along the ${Bd.h} m board`);
    me.x = x; me.z = z; me.y = y; me.inside = 'sonning'; me.swimming = false;
    assert.equal(H.prompt(me)?.act, 'estateDive');
    // the dive: a figure in the air, then in the water, under it, in the well
    E.startDive(H.prompt(me)); assert.ok(E.dive);
    let n = 0; while (E.diving(Bro, 1 / 60) && n < 600) n++;
    assert.ok(n > 30 && n < 300, 'a second or so in the air');
    assert.ok(me.swimming, 'in the water, swimming');
    assert.ok(me.x - OX < F.well + 0.5 && me.x - OX > P[0], 'into the well');
  }
  // the springboard you don't walk through on the deck; the firm board, high enough, you walk under
  const spring = L.house.boards.find(b => b.kind === 'spring'), firm = L.house.boards.find(b => b.kind === 'firm');
  let [ux] = H.collide(OX + P[0] - 1.6, OZ + spring.z, 0.3, f0); void ux;
  const [ax, az] = H.collide(OX + P[0] - 1.6, OZ + spring.z, 0.3, f0); assert.ok(Math.abs(az - OZ - spring.z) > 0.3, 'the springboard pushes you aside');
  const [bx, bz] = H.collide(OX + P[0] - 1.6, OZ + firm.z, 0.3, f0); assert.ok(Math.abs(bx - OX - P[0] + 1.6) < 1e-6 && Math.abs(bz - OZ - firm.z) < 1e-6, 'under the firm board'); void ax;
  // out over the side
  me.under = false; me.swimming = true; Bro.swimS = { under: false }; me.x = OX + (P[0] + P[2]) / 2; me.z = OZ + P[1] + 0.4; me.y = f0 - 1;
  const p = H.prompt(me); assert.equal(p?.act, 'estateClimb');
  E.climbOut(p.to); assert.ok(!me.swimming && me.z - OZ < P[1] && Math.abs(me.y - f0) < 1e-6, 'up on the deck');
});

test('in from the deck: walk off the side into the water, or dive in where it\'s deep, jump in where it isn\'t', () => {
  const { E, me } = world();
  const H = E.house, P = L.house.pool, F = L.house.poolFloor, f0 = H.floor0;
  // walking off the long side: nothing stops you, and over the water the floor is the pool's
  let x = OX + -26, z = OZ + P[1] - 1.0, y = f0;
  for (let i = 0; i < 40; i++) [x, z] = H.collide(x, z + 0.05, 0.3, y);
  assert.ok(z - OZ > P[1] + 0.3, 'off the edge');
  assert.ok(H.waterAt(x, z) != null && H.floorAt(x, z, y) - f0 < -3, 'over the well');
  // once in, the side keeps you in (up the steps, or over the side)
  const [, z2] = H.collide(OX + -26, OZ + P[1] + 0.2, 0.3, f0 - 1.2); assert.ok(z2 - OZ > P[1] + 0.3, 'kept in');
  // the prompts at the side: a dive at the deep end, a jump at the shallow end, none at the steps
  me.inside = 'sonning'; me.swimming = false; me.y = f0;
  me.x = OX - 26; me.z = OZ + P[1] - 0.4; let q = H.prompt(me); assert.equal(q?.text, 'Dive in'); assert.equal(q.act, 'estateDive');
  me.x = OX - 16.5; me.z = OZ + P[3] + 0.4; assert.equal(H.prompt(me)?.text, 'Jump in');
  me.x = OX - 13.5; me.z = OZ + P[3] + 0.4; assert.notEqual(H.prompt(me)?.act, 'estateDive', 'not beside the steps');
  me.x = OX + P[2] + 0.4; me.z = OZ + (P[1] + P[3]) / 2; assert.notEqual(H.prompt(me)?.act, 'estateDive', 'not at the steps');
  // the dive in off the side: into the water, swimming
  const actor = {}, Bro = { me, actor: [actor], active: 0, vel: { x: 0, z: 0 }, followCam() {}, G: E.G };
  Object.assign(E.G, { time: 0, U: { wake: { value: { set() {}, z: 0 } } } });
  me.x = OX - 26; me.z = OZ + P[1] - 0.4; q = H.prompt(me); E.startDive(q);
  let n = 0; while (E.diving(Bro, 1 / 60) && n < 400) n++;
  assert.ok(n > 15 && n < 120 && me.swimming && me.z - OZ > P[1], 'in, swimming');
  // the jump at the shallow end: on his feet in the water, not swimming
  me.swimming = false; me.x = OX - 16.5; me.z = OZ + P[3] + 0.4; me.y = f0; q = H.prompt(me); E.startDive(q);
  n = 0; while (E.diving(Bro, 1 / 60) && n < 400) n++;
  assert.ok(!me.swimming && me.z - OZ < P[3] && H.waterAt(me.x, me.z) != null, 'in at the shallow end, standing');
  assert.ok(Math.abs(H.floorAt(me.x, me.z, me.y) - f0 + F.shallow) < 0.01, 'on its floor');
});

test('the spa: into the hot tub and out, into the sauna through its door, on to its bench, a lounger', () => {
  const { E, me } = world();
  const H = E.house, T = L.house.tub, f0 = H.floor0, sn = L.house.saunaIn, [d0, d1] = L.house.saunaDoor;
  const actor = {}, Bro = { me, actor: [actor], active: 0, vel: { x: 0, z: 0 }, followCam() {}, G: E.G };
  E.G.brothers.cam = {}; E.G.input = { axis: () => ({ x: 0, y: 0 }) };
  me.inside = 'sonning'; me.swimming = false;
  // the hot tub: from the deck beside it, in (sat on its bench, low, the water to his chest), out over the rim
  me.x = OX + T.x + T.r + 0.8; me.z = OZ + T.z; me.y = f0;
  let q = H.prompt(me); assert.equal(q?.act, 'estateSit'); assert.equal(q.seat.kind, 'tub');
  E.act(q); assert.ok(E.seat, 'sat');
  assert.ok(Math.hypot(me.x - OX - T.x, me.z - OZ - T.z) < T.r - 0.1, 'inside the tub');
  assert.ok(me.y - f0 < -0.3 && me.y - f0 + 1.2 > T.water - 0.1, 'sunk in it, his head above the water');
  assert.ok(E.diving(Bro, 1 / 60) && actor.pose === 'seated', 'seated');
  assert.equal(H.prompt(me)?.act, 'estateStand');
  E.act(H.prompt(me)); assert.ok(!E.seat && Math.hypot(me.x - OX - T.x, me.z - OZ - T.z) > T.r + 0.4 && Math.abs(me.y - f0) < 1e-6, 'out on the deck');
  // the sauna: walked in from the deck through its door (its walls elsewhere stop you)
  let x = OX + sn[2] + 1.2, z = OZ + (d0 + d1) / 2, y = f0;
  for (let i = 0; i < 60; i++) [x, z] = H.collide(x - 0.05, z, 0.3, y);
  assert.ok(x - OX < sn[2] - 0.8, 'in through the door');
  const [wx] = H.collide(OX + sn[2] + 0.35, OZ + d1 + 1.0, 0.3, f0); assert.ok(wx - OX > sn[2] + 0.3, 'its wall stops you beside the door');
  assert.equal(H.ceilAt(x - OX, z - OZ, 0), 2.4, 'under its ceiling');
  me.x = x; me.z = z; me.y = f0; q = H.prompt(me); assert.equal(q?.act, 'estateSit'); assert.equal(q.seat.kind, 'sauna');
  E.act(q); assert.ok(E.seat && me.z - OZ > 25, 'on a bench'); E.act(H.prompt(me)); assert.ok(!E.seat);
  // a lounger
  const lg = L.house.seats.find(s => s.kind === 'lounger');
  me.x = OX + lg.x + 0.6; me.z = OZ + lg.z; me.y = f0; q = H.prompt(me); assert.equal(q?.text, 'Sit on the lounger');
  E.act(q); assert.ok(E.seat); E.stand(); assert.ok(!E.seat);
});

test('every room\'s door walked through (nothing standing in a doorway), and the outside walls stop you at their inside faces', () => {
  const { E } = world();
  const H = E.house, f0 = H.floor0;
  let n = 0;
  for (const [x0, z0, x1, z1, y0] of L.house.doors) {
    const vert = x1 - x0 < z1 - z0 ? false : true;   // (the rect is 1.4 m across its wall: along x for a wall along z)
    const across = (x1 - x0) > 1.39 && (x1 - x0) < 1.41 ? 'x' : 'z';
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const [ax, az, bx, bz] = across === 'x' ? [x0 - 0.3, mz, x1 + 0.3, mz] : [mx, z0 - 0.3, mx, z1 + 0.3];
    if (!H.inShell(ax, az, -0.3) || !H.inShell(bx, bz, -0.3)) continue;   // (the doors out: the prompts take you)
    for (const [sx, sz, ex, ez] of [[ax, az, bx, bz], [bx, bz, ax, az]]) {
      let x = OX + sx, z = OZ + sz, y = f0 + y0;
      const steps = 60, dx = (ex - sx) / steps, dz = (ez - sz) / steps;
      for (let i = 0; i < steps; i++) { [x, z] = H.collide(x + dx, z + dz, 0.3, y); y = H.floorAt(x, z, y); }
      assert.ok(Math.hypot(x - OX - ex, z - OZ - ez) < 0.2, `through the door at ${[x0, z0, x1, z1].map(v => v.toFixed(1))} (got to ${(x - OX).toFixed(2)}, ${(z - OZ).toFixed(2)})`);
      void vert;
    }
    n++;
  }
  assert.ok(n >= 18, `the house's doors (${n})`);
  // the outside walls: stopped at their inside face, not in the wall
  // (walked up to from inside: a circle 30 cm round, kept 10 cm off a wall's face)
  const [x1] = H.collide(OX + 6.5, OZ + 20, 0.3, f0); assert.ok(x1 - OX < 7 - 0.35 - 0.4 + 0.01, 'the south wing\'s east wall');
  const [, z1] = H.collide(OX - 3, OZ - 26.5, 0.3, f0); assert.ok(z1 - OZ > -27 + 0.35 + 0.4 - 0.01, 'the kitchen\'s north wall');
  const [, zs] = H.collide(OX - 20, OZ + 26.75, 0.3, f0); assert.ok(zs - OZ < 27 - 0.12 - 0.4 + 0.01, 'the spa\'s glass');
  const [xg] = H.collide(OX - 9.2, OZ + 20, 0.3, f0); assert.ok(xg - OX < -9.35, 'the glass between the gym and the spa, where it was');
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

test('buying it, and the Dev menu giving it with every bay of the garage filled, a car on the turntable', () => {
  const { G, E, me } = world();
  me.cash = 1000; assert.equal(E.buy(), false); assert.ok(!E.owned);
  me.cash = L.price + 5; assert.equal(E.buy(), true); assert.ok(E.owned); assert.equal(Math.round(me.cash), 5);
  for (const m of Object.keys(MODELS)) if (MODELS[m].pack) PACK.loaded.add(m);   // (as if the car pack were in)
  const w = world(); w.E.grant(true);
  const cars = w.G.traffic.list.filter(v => /^estate3-/.test(v.id));
  assert.equal(cars.length, L.bays.length + 1, 'a car a bay, and the turntable\'s');
  assert.ok(new Set(cars.map(v => v.model)).size >= 10, 'the finest cars in the game');
  assert.ok(cars.every(v => v.custom.rimStyle > 0 && v.owner), 'custom wheels, and yours');
  assert.ok(cars.every(v => v.custom.plateText && v.custom.plateStyle > 0), 'private plates');
  assert.ok(cars.filter(v => v.custom.smoke > 0).length >= cars.length - 2, 'coloured tyre smoke');
  assert.ok(cars.filter(v => v.custom.finish === 6).length >= 10 && cars.filter(v => v.custom.paint === 0x0fae46).length >= 5, 'candy paint, candy green above all');
  assert.equal(new Set(cars.map(v => v.custom.plateText)).size, cars.length, 'every plate its own');
  const turn = cars.find(v => v.turntable); assert.ok(turn && Math.hypot(turn.x - OX - L.garage.turn[0], turn.z - OZ - L.garage.turn[1]) < 1e-6, 'one on the turntable');
  w.E.grant(true); assert.equal(w.G.traffic.list.filter(v => /^estate3-/.test(v.id)).length, cars.length, 'given again: no more');
  for (const v of cars) { assert.ok(w.E.inGarage(v.x - OX, v.z - OZ)); assert.equal(v.y, L.y0 + L.garage.floor); }
  // none of them overlapping (their footprints, as angled, kept a car's width apart) nor in the lane in from the door
  const corners = v => { const c = Math.cos(v.heading), s = Math.sin(v.heading), hl = v.def?.L / 2 || 2.3, hw = v.def?.W / 2 || 1;
    return [[hl, hw], [hl, -hw], [-hl, -hw], [-hl, hw]].map(([u, q]) => [v.x - OX + c * u - s * q, v.z - OZ + s * u + c * q]); };   // (round its outline, in order)
  for (const v of cars) for (const [x, z] of corners(v)) {
    assert.ok(w.E.inHall(x, z, 0.3), v.model + ' clear of the walls');
    if (z < 37) assert.ok(x < 67 || x > 73, v.model + ' clear of the way in');
  }
  for (const v of cars) for (const [cx, cz] of L.garage.cols) assert.ok(apart(corners(v), footprint(cx, cz, 0, L.garage.colr + 0.2, L.garage.colr + 0.2)), v.model + ' clear of the columns');
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) assert.ok(apart(corners(cars[i]), corners(cars[j])), `${cars[i].model} and ${cars[j].model} apart`);
  // the old seven-car collection (v1.7.1-11), still in its bays, makes way for the new one
  const o = world(); o.G.traffic.add({ id: 'estate2-1', model: 'f40', x: OX + 63.28, y: L.y0 + L.garage.floor, z: OZ + 48, heading: -Math.PI / 2, parked: true });
  o.E.grant(true); assert.ok(!o.G.traffic.list.some(v => v.id === 'estate2-1'));
  // an old save's ten-car fleet, still in its bays, makes way for the collection
  const x = world(); x.G.traffic.add({ id: 'estate-3', model: 'f40', x: OX + 70, y: L.y0 + L.garage.floor, z: OZ + 33, heading: 0, parked: true });
  x.E.grant(true); assert.ok(!x.G.traffic.list.some(v => v.id === 'estate-3'));
});
