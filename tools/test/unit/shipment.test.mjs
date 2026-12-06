// (v1.5.3) the Shipment 4v4 mini-game (src/shipment.js): the yard's grid, the paths through the maze, the soldier
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Port, PORT } from '../../../src/port.js';
import { YardGrid, Shipment, MODES, SKILL, TEAMS } from '../../../src/shipment.js';

const port = new Port({ scene: { add() {} } });
const S = new Shipment({});
const grid = new YardGrid(port.footprints, (x, z) => S.toUV(x, z));

test('the port frame goes there and back', () => {
  for (const [u, v] of [[0, 0], [30, -12], [-50, 20]]) {
    const [x, z] = S.toWorld(u, v), [u2, v2] = S.toUV(x, z);
    assert.ok(Math.abs(u2 - u) < 1e-6 && Math.abs(v2 - v) < 1e-6, `${u},${v} -> ${u2},${v2}`);
  }
});

test('the containers block the grid and the lines of sight; the lanes are open', () => {
  const blocked = grid.block.reduce((a, b) => a + b, 0) / grid.block.length;
  assert.ok(blocked > 0.12 && blocked < 0.6, 'share of the yard blocked: ' + blocked.toFixed(2));
  // the storage blocks (three high): no seeing through
  assert.equal(grid.sight(10, -10, 1.6, 50, -10, 1.6), false, 'through the storage blocks');
  assert.equal(grid.free(22, -12), false); assert.equal(grid.free(30, -2.6), true, "site B's lane");
});

test('every squad end and both bomb sites can be reached from the spawns', () => {
  const ends = [[-51, 0], [52, 0], [2, 30], [2, -27]];
  for (const [a, b] of ends) for (const [c, d] of [...ends, [-23, 8], [30, -2.6]]) {
    if (a === c && b === d) continue;
    const p = grid.path(a, b, c, d);
    assert.ok(p && p.length, `no path ${a},${b} -> ${c},${d}`);
    const [eu, ev] = p[p.length - 1], [gu, gv] = grid.nearestFree(c, d);
    assert.ok(Math.hypot(eu - gu, ev - gv) < 0.8, 'ends at the goal');
    let prev = grid.nearestFree(a, b);
    for (const q of p) { assert.ok(grid.walkLine(prev[0], prev[1], q[0], q[1]), 'each leg is clear'); prev = q; }
  }
});

test('the modes, skills and teams are set out, the names original', () => {
  assert.deepEqual(Object.keys(MODES), ['tdm', 'snd', 'kc']);
  assert.ok(SKILL.veteran.react < SKILL.regular.react && SKILL.regular.react < SKILL.recruit.react);
  assert.equal(TEAMS.length, 2);
});

test('the soldier: one skinned body, the carbine in his right hand, every clip the game plays', () => {
  const b = fs.readFileSync(new URL('../../../www/characters/soldier.glb', import.meta.url));
  const j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)));
  assert.ok(b.length < 900e3, 'size ' + b.length);
  assert.ok(j.extensionsUsed.includes('EXT_meshopt_compression'));
  const clips = j.animations.map(a => a.name).sort();
  for (const c of ['idle', 'walk', 'run', 'sprint', 'crouch', 'crouch_walk', 'hit', 'death', 'death_back']) assert.ok(clips.includes(c), c);
  const rifle = j.nodes.findIndex(n => n.name === 'rifle'), hand = j.nodes.findIndex(n => /RightHand$/.test(n.name || ''));
  assert.ok(rifle >= 0 && hand >= 0 && j.nodes[hand].children?.includes(rifle), 'the rifle hangs from the right hand');
  assert.ok(j.nodes.some(n => /Spine1$/.test(n.name || '')), 'the spine bone the aim bends');
});

test('bots prefer an open side lane and can still use the only passage', () => {
  const yard = new YardGrid([], (x, z) => [x, z]);
  const occupied = new Set();
  yard.fill(-4, 4, -1, 1, c => occupied.add(c));
  const route = yard.path(-8, 0, 8, 0, occupied);
  assert.ok(route.some(([, v]) => Math.abs(v) > 1));
  const row = Math.floor(yard.cell(0, 0) / yard.nu);
  yard.block.fill(1);
  yard.block.fill(0, row * yard.nu + 1, (row + 1) * yard.nu - 1);
  const narrow = yard.path(-8, 0, 8, 0, occupied);
  assert.ok(narrow?.length);
  assert.equal(yard.cell(...narrow.at(-1)), yard.cell(8, 0));
});

test('a planted bomb immediately redirects the nearest defending bot', () => {
  const match = new Shipment({ time: 1 });
  match.grid = new YardGrid([], (x, z) => [x, z]);
  match.mode = MODES.snd; match.attack = 0;
  const defender = { team: 1, u: -4, v: 0, repathT: 4, routeBomb: null };
  const other = { team: 1, u: -10, v: 0, repathT: 4, routeBomb: null };
  match.bots = [defender, other];
  match.bomb = { u: 0, v: 0 };
  match.objective(defender); match.objective(other);
  assert.deepEqual(defender.goal, match.grid.nearestFree(0, 0));
  assert.ok(Math.hypot(...other.goal) > 5);
});

test('quick swap remembers the selected primary and respects match state', () => {
  let key = 'shotgun';
  const match = new Shipment({ combat: { status: () => ({ key }), select: id => { key = id; } } });
  Object.assign(match, { active: true, state: 'live', me: { alive: true } });
  match.quickSwap(); assert.equal(key, 'pistol');
  match.quickSwap(); assert.equal(key, 'shotgun');
  match.plantJob = {}; match.quickSwap(); assert.equal(key, 'shotgun');
  match.plantJob = null; match.me.alive = false; match.quickSwap(); assert.equal(key, 'shotgun');
});

test('controller sprint supports held Cross and latched L3 across on-foot modes', async () => {
  const { Controller } = await import('../../../src/controller.js');
  const input = { look: { dx: 0, dy: 0 }, pressed: new Set() };
  const pad = { axes: [0, -1, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false })) };
  const G = { input, hud: {}, brothers: { me: {} } };
  const controller = Object.assign(Object.create(Controller.prototype), {
    G, previous: [], pad: () => pad, panel: () => null, showCursor() {}
  });
  const previousDocument = globalThis.document;
  globalThis.document = { querySelector: () => null, getElementById: () => null };
  function poll(...held) {
    pad.buttons.forEach((button, index) => { button.pressed = held.includes(index); });
    input.pressed.clear(); controller.poll(1 / 60); return !!input.padRun;
  }
  try {
    assert.equal(poll(0), true); assert.equal(poll(), false);
    G.stickSprint = true;
    for (const active of [false, true]) {
      G.shipment = { active };
      assert.equal(poll(10), true); assert.equal(input.pressed.has('crouch'), false);
      assert.equal(poll(), true); assert.equal(poll(6), false); assert.equal(poll(), false);
      assert.equal(poll(0), false); assert.ok(input.pressed.has('crouch')); poll();
      assert.equal(poll(10), true); pad.axes[1] = 0; assert.equal(poll(), false);
      pad.axes[1] = -1; assert.equal(poll(), false);
    }
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test('on-foot look and the ground-limited shoulder camera can point overhead', async () => {
  const { Brothers } = await import('../../../src/player.js');
  const { PerspectiveCamera, Vector3 } = await import('three/webgpu');
  const camera = new PerspectiveCamera();
  const G = { time: 1, camera, tiles: { ground: () => 0, insideBuilding: () => false },
    interiors: { homeTV: { seated: true, updateSeat() {} }, at: () => null } };
  const player = Object.assign(Object.create(Brothers.prototype), {
    G, active: 0, b: [{ x: 0, y: 0, z: 0 }], cam: { yaw: 0, pitch: 0, dist: 4, lastUser: 1 }, setNear() {}
  });
  for (const active of [false, true]) {
    G.shipment = { active };
    player.cam.pitch = 0;
    player.update(1/60, { takeLook: () => ({ dx: 0, dy: -1000 }) });
    player.followCam(1/60, 0, 1.6, 0, 4, null, 1, null, 0.66);
    assert.ok(camera.position.y >= 0.5);
    assert.ok(camera.getWorldDirection(new Vector3()).y > 0.9999);
  }
});

test('overhead shots intersect the visible helicopter and respect range and cover', async () => {
  const { Combat } = await import('../../../src/combat.js');
  const { Group, Vector3 } = await import('three/webgpu');
  const model = new Group(); model.position.y = 80;
  const G = { heli: { model }, peds: { list: [] }, traffic: { list: [] },
    tiles: { ground: () => 0, insideBuilding: () => false, buildingsNear() {} } };
  const combat = Object.assign(Object.create(Combat.prototype), { G });
  const ray = range => combat.trace(new Vector3(0, 1.6, 0), new Vector3(0, 1, 0), range, 0);
  assert.equal(ray(50).kind, 'none');
  assert.equal(ray(120).kind, 'helicopter');
  model.visible = false; assert.equal(ray(120).kind, 'none');
  model.visible = true; G.heli.model = null; G.shipment = { active: true, strikes: [{ heli: model }] };
  assert.equal(ray(120).kind, 'helicopter');
  const rocket = { kind: 'rpg', pos: new Vector3(0, 1.6, 0), vel: new Vector3(0, 58, 0),
    mesh: new Group(), smokeT: 10, life: 4.5, t: 0, shooter: 0 };
  G.scene = new Group(); combat.projectiles = [rocket];
  let impact;
  combat.detonate = point => { impact = point.clone(); };
  for (let frame = 0; frame < 100 && combat.projectiles.length; frame++) combat.updateProjectiles(1/60);
  assert.ok(impact && impact.y >= 80 && impact.y < 81);
  G.tiles.insideBuilding = (x, z, y) => y > 6 && y < 7;
  assert.equal(ray(120).kind, 'wall');
});

test('a rocket downs a passing plane and the wreck lands or splashes at the contact location', async () => {
  const { Combat } = await import('../../../src/combat.js');
  const { Flyovers } = await import('../../../src/flyovers.js');
  const { Group, Mesh, BoxGeometry, MeshBasicMaterial, Vector3 } = await import('three/webgpu');
  for (const wet of [false, true]) {
    const events = [], scene = new Group(), ground = wet ? -9 : 3;
    const G = { scene, tiles: { ground: () => ground, waterLevel: () => wet ? 1 : null, insideBuilding: () => false },
      peds: { list: [] }, traffic: { list: [] }, fireFx: { explosion: () => events.push('airburst') },
      audio: { fishShot: () => events.push('splash') } };
    const flights = G.flyovers = new Flyovers(G);
    const model = new Group(), hull = new Mesh(new BoxGeometry(6, 2, 2), new MeshBasicMaterial());
    model.add(hull); model.position.set(0, 42, 0); scene.add(model);
    flights.models.jet = { m: model, hullMeshes: [hull] };
    flights.plane = { kind: 'jet', dx: 1, dz: 0 };
    const rocket = { kind: 'rpg', pos: new Vector3(0, 39, 0), vel: new Vector3(0, 58, 0),
      mesh: new Group(), smokeT: 2, life: 4.5, t: 0, shooter: 0 };
    const combat = G.combat = Object.assign(Object.create(Combat.prototype), { G, projectiles: [rocket],
      detonate: () => events.push('ground blast') });
    combat.updateProjectiles(0.05);
    assert.equal(flights.plane, null);
    assert.equal(model.visible, false);
    assert.equal(combat.projectiles.length, 0);
    assert.equal(flights.takeDown(model), null);
    const wreck = combat.aircraftCrashes[0];
    for (let i = 0; i < 1000 && !wreck.surface; i++) combat.updateAircraftCrashes(1/60);
    assert.equal(wreck.surface, wet ? 'water' : 'land');
    assert.equal(wreck.model.position.y, wet ? 1 : ground);
    assert.ok(wreck.model.position.x > 20);
    assert.deepEqual(events, ['airburst', wet ? 'splash' : 'ground blast']);
    for (let i = 0; i < 700; i++) combat.updateAircraftCrashes(1/60);
    assert.equal(wreck.model.parent, null); assert.equal(combat.aircraftCrashes.length, 0);
    hull.geometry.dispose(); hull.material.dispose();
  }
});

test('downed patrol and Shipment helicopters relinquish flight and stop attacking', async () => {
  const { Heli } = await import('../../../src/heli.js');
  const { Group, Vector3 } = await import('three/webgpu');
  const G = { scene: new Group() }, patrol = new Heli(G);
  const model = patrol.model = new Group(); patrol.mode = 'police';
  patrol.beam = new Group(); patrol.pool = new Group(); patrol.v.set(4, 1, 2);
  assert.deepEqual(patrol.takeDown(model).toArray(), [4, 1, 2]);
  assert.equal(patrol.up, false); assert.equal(patrol.beam.visible, false);
  assert.equal(patrol.takeDown(model), null);
  const match = new Shipment(G), chopper = new Group(); G.scene.add(chopper);
  match.strikes = [{ heli: chopper, a: 0 }, { kind: 'bomb' }];
  assert.ok(match.takeDown(chopper) instanceof Vector3);
  assert.deepEqual(match.strikes, [{ kind: 'bomb' }]); assert.equal(chopper.parent, null);
});

test('Heathrow service crosses Woodley once per game hour independently of ambient flights', async () => {
  const { Flyovers } = await import('../../../src/flyovers.js');
  const { Group } = await import('three/webgpu');
  const G = { world: { time: 23 * 3600, s: { scale: 30 } }, camera: new Group() };
  const flights = new Flyovers(G);
  const airliner = flights.models.airliner = { m: new Group() };
  flights.models.jet = { m: new Group() };
  flights.launch('jet');
  const ambient = flights.plane;
  flights.update(1/60);
  const first = flights.service, overhead = airliner.m.position.clone();
  assert.deepEqual(overhead.toArray(), [-2141, 920, -965]);
  flights.update(1/60);
  assert.equal(flights.service, first); assert.ok(airliner.m.position.equals(overhead));
  G.world.time += 600; flights.update(1/60);
  const travel = airliner.m.position.clone().sub(overhead).normalize();
  const nose = travel.clone().set(-1, 0, 0).applyQuaternion(airliner.m.quaternion);
  assert.ok(travel.dot(nose) > 0.999);
  assert.ok(flights.takeDown(airliner.m)); flights.update(1/60);
  assert.equal(flights.service, null); assert.equal(flights.plane, ambient);
  const resumed = new Flyovers(G); resumed.models.airliner = airliner;
  resumed.update(1/60); assert.equal(resumed.service, null);
  G.world.time = 23.5 * 3600; flights.update(1/60); assert.equal(airliner.m.visible, false);
  G.world.time = 24 * 3600; flights.update(1/60);
  assert.ok(airliner.m.position.equals(overhead)); assert.equal(flights.service.hour, 24);
  assert.equal(flights.plane, ambient);
  G.world.time += 8 * 3600; flights.update(1/60); assert.equal(flights.service.hour, 32);
});

test('single fires once for a held trigger and each automatic remembers its setting', async () => {
  const { Combat } = await import('../../../src/combat.js');
  const { BY_KEY } = await import('../../../src/weaponsData.js');
  const state = { mag: { ak: 30 }, fireT: 0, aimT: 1, aim: 1, reloadT: 0 };
  let weapon = BY_KEY.ak, shots = 0;
  const combat = Object.assign(Object.create(Combat.prototype), { G: { brothers: { active: 0 } },
    s: [state], weapon: () => weapon, aim() {}, shoot() { shots++; } });
  combat.toggleFireMode();
  for (let i = 0; i < 8; i++) { state.fireT = 0; combat.trigger(0, weapon, i === 0, true, 1/60); }
  assert.equal(shots, 1);
  weapon = BY_KEY.carbine; assert.equal(combat.status().mode, 'Auto');
  weapon = BY_KEY.ak; assert.equal(combat.status().mode, 'Single');
  combat.toggleFireMode(); state.fireT = 0; combat.trigger(0, weapon, false, true, 1/60);
  assert.equal(shots, 2);
});

test('detention clears the scope, restores field of view and resumes a visible character', async () => {
  const { Brothers } = await import('../../../src/player.js');
  const { PerspectiveCamera } = await import('three/webgpu');
  const camera = new PerspectiveCamera(8), actor = { visible: false, t: 0 };
  const G = { camera, wanted: { holding: () => true, hold: { kind: 'stun' } } };
  const b = Object.assign(Object.create(Brothers.prototype), { G, b: [{ x: 2,y: 1,z: 3 }], active: 0,
    actor: [actor], cam: { baseFov: 60, aimBlend: 1 }, firstPerson: true, scopeActive: true, followCam() {} });
  b.update(1/60, { takeLook: () => ({ dx: 0, dy: 0 }) });
  assert.equal(b.scopeActive, false); assert.equal(b.firstPerson, false);
  assert.equal(camera.fov, 60); assert.equal(actor.visible, true);
});

test('Shipment strafing favours the open side away from teammates', () => {
  const m = new Shipment({}), b = { u: 0, v: 0, team: 0 };
  m.bots = [b, { u: 0, v: 2.2, team: 0 }];
  m.grid = { free: () => true, walkLine: () => true };
  assert.equal(m.strafeSide(b, 0), -1);
  m.grid.walkLine = () => false; assert.equal(m.strafeSide(b, 0), 0);
});

test('one dev aircraft selection waits for streaming and boards the runway exactly once', async () => {
  const { Flight } = await import('../../../src/flight.js');
  const { AIRFIELD } = await import('../../../src/airfieldSite.js');
  const G = { camera: { position: { x: 0, z: 0 } }, brothers: { me: {}, cam: {}, vehicleOf: () => null },
    tiles: { terrain: () => 9 } };
  const flight = new Flight(G), calls = [];
  flight.load = () => null; flight.objOf = () => null; flight.spot = () => null;
  flight.board = (type, position) => { calls.push([type, position]); return true; };
  flight.devFly('jet'); flight.update(0.1); assert.equal(calls.length, 0);
  G._needGround = false; flight.update(0.1); assert.equal(calls.length, 0);
  flight.objOf = () => ({}); flight.update(0.1); flight.update(0.1);
  assert.equal(calls.length, 1); assert.equal(calls[0][0], 'jet');
  assert.equal(calls[0][1].x, AIRFIELD.runway.x0 + 25);
});

test('Taser cleanup preserves shared sprite geometry after a police contact', async () => {
  const { TaserFx } = await import('../../../src/taser.js');
  const { Group, Sprite, SpriteMaterial } = await import('three/webgpu');
  const group = new Group(), spark = new Sprite(new SpriteMaterial());
  group.add(spark);
  let freed = false;
  const observe = () => { freed = true; };
  spark.geometry.addEventListener('dispose', observe);
  new TaserFx({}).drop({ grp: group });
  spark.geometry.removeEventListener('dispose', observe);
  assert.equal(freed, false);
});
