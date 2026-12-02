import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../../src/data.js';
import { Network, F_DRIVE } from '../../../src/network.js';
import { IslandModel, COASTAL_BEACHES, COASTAL_SITES } from '../../../src/island.js';
import { WildSim } from '../../../src/wildlifeSim.js';
import { LC } from '../../../src/wildlifeSpecies.js';
import { AnimalRenderer, MODELS, COATS } from '../../../src/wildlifeModels.js';
import { makeWorld } from './wildworld.mjs';
import { Navigation } from '../../../src/navigation.js';
import { NavArrows } from '../../../src/navArrows.js';
import { CarDynamics, params } from '../../../src/carPhysics.js';
import { MODELS as CAR_MODELS } from '../../../src/vehicles.js';
import { Peds } from '../../../src/peds.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const rawNet = fs.readFileSync(path.join(ROOT, 'www/world/network.bin'));
const realNet = new Network(decode(await inflate(rawNet.buffer.slice(rawNet.byteOffset, rawNet.byteOffset + rawNet.byteLength))));

test('v0.73 map & beaches: all 8 named coastal beaches sit on golden sand / shingle cove and outer island overview tiles exist', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world/manifest.json'), 'utf8'));
  const coastEdges = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/world/coast_edges.json'), 'utf8'));
  const island = new IslandModel(manifest, coastEdges);
  assert.ok(COASTAL_BEACHES.length >= 8, 'exports named coastal beaches around the island');
  for (const b of COASTAL_BEACHES) {
    const sc = island.sampleCoast(b.x, b.z);
    assert.equal(sc.lc, LC.sand, `${b.name} should sit on sandy beach landcover (${LC.sand}), got ${sc.lc}`);
    assert.ok(sc.y > island.seaY && sc.y < island.seaY + 12, `${b.name} sits cleanly above sea level (${sc.y.toFixed(2)} m vs sea ${island.seaY} m)`);
  }
  // Check outer coastal overview PNG tiles (overview grid is 28x15: 0..27 x 0..14)
  for (const key of ['0_0', '27_0', '0_14', '27_14']) {
    const p = path.join(ROOT, 'www/world/overview', `${key}.png`);
    assert.ok(fs.existsSync(p), `overview tile ${key}.png exists`);
    const buf = fs.readFileSync(p);
    assert.equal(buf[0], 0x89, `${key}.png has valid PNG signature`);
    assert.ok(buf.length > 300, `${key}.png has rendered image content`);
  }
});

test('v0.73 UK coastal wildlife: sea tiles spawn seagulls & seals and zero freshwater geese/ducks/swans/herons', () => {
  const ar = new AnimalRenderer({ add() {} }, false);
  for (const sp of ['seagull', 'seal']) {
    assert.ok(MODELS[sp], `MODELS.${sp} is defined`);
    assert.ok(COATS[sp]?.length >= 1, `COATS.${sp} has coat palettes`);
    const S = ar.set(sp);
    assert.ok(S && S.geo, `AnimalRenderer builds ${sp} instanced set`);
    assert.ok(S.geo.getAttribute('position').count > 24, `${sp} mesh has vertices`);
    assert.ok(S.geo.index.count > 36, `${sp} mesh has triangle indices`);
  }

  // Simulate a UK coastal bay: x < 10 grass, 10 <= x <= 48 sandy beach (LC.sand=19), x > 48 sea water (LC.water=4, sea=true)
  const FRESHWATER_FOWL = new Set(['canada', 'greylag', 'egyptian', 'mallard', 'tufted', 'coot', 'moorhen', 'grebe', 'swan', 'heron']);
  const { W, state } = makeWorld({ time: Date.UTC(2026, 5, 15, 12, 0) / 1000 });
  state.focus.x = 25; state.focus.y = 14; state.focus.z = 0;
  state.look.x = -1; state.look.z = 0; // looking inland so offshore sea & beach out of camera cone can populate naturally
  W.lc = (x) => (Math.abs(x) > 700 ? null : x > 48 ? LC.water : x >= 10 ? LC.sand : LC.grass);
  W.sea = (x) => x > 10;
  W.water = (x) => (x > 48 ? 12.0 : null);
  W.ground = (x) => (x > 48 ? 10.5 : x >= 10 ? 12.0 + (48 - x) * 0.04 : 14.0);

  const sim = new WildSim(W, { max: 110, seed: 7 });
  for (let i = 0; i < 60; i++) {
    state.t += 0.1;
    sim.update(0.1);
  }

  const spawned = sim.list.map(a => a.key);
  for (const a of sim.list) {
    assert.ok(!FRESHWATER_FOWL.has(a.key), `freshwater bird ${a.key} must never spawn in the sea`);
  }
  assert.ok(spawned.includes('seagull'), `expected coastal seagulls, got: ${[...new Set(spawned)].join(', ')}`);
  assert.ok(spawned.includes('seal'), `expected UK coastal seals, got: ${[...new Set(spawned)].join(', ')}`);
});

test('v0.73 waypoints anywhere on real network (beaches, resorts, fields) + green floor guidance arrows + Settings toggle', () => {
  const nav = new Navigation(realNet);
  const me = { x: -2869, y: 42, z: -2192, vehicle: { id: 'cal-car' } }; // Woodley precinct

  // Route from Woodley to every single coastal beach and resort (hundreds of metres off the road network!)
  for (const b of COASTAL_BEACHES) {
    nav.set({ x: b.x, z: b.z, name: b.name });
    nav.update(me);
    assert.ok(nav.route && nav.route.pts.length >= 2, `route to ${b.name} succeeds`);
    assert.ok(!/No connected route/i.test(nav.instruction()), `valid instruction for ${b.name}: ${nav.instruction()}`);
    const endPt = nav.route.pts.at(-1);
    assert.ok(Math.hypot(endPt.x - b.x, endPt.z - b.z) < 1, `route reaches exact beach pin ${b.name}`);
  }

  for (const s of COASTAL_SITES) {
    nav.set({ x: s.cx, z: s.cz, name: s.name });
    nav.update(me);
    assert.ok(nav.route && nav.route.pts.length >= 2, `route to resort ${s.name} succeeds`);
  }

  // Verify NavArrows builds green ground chevrons and honours G.waypointArrows toggle
  const beach = COASTAL_BEACHES[0];
  nav.set({ x: beach.x, z: beach.z, name: beach.name });
  nav.update(me);

  const G = {
    scene: { add() {} },
    hud: { nav },
    brothers: { me },
    tiles: { ground: () => 42 },
    waypointArrows: true,
    racing: { race: null },
    drone: { active: false },
  };
  const arrows = new NavArrows(G);
  arrows.update(1 / 60);
  assert.ok(arrows.mesh && arrows.mesh.visible && arrows.mesh.count > 8, `expected >8 green floor chevrons, got ${arrows.mesh?.count}`);

  // Turn off in Settings -> chevrons hide immediately
  G.waypointArrows = false;
  arrows.update(1 / 60);
  assert.equal(arrows.mesh.count, 0, 'chevrons clear when Waypoint arrows setting is Off');
  assert.equal(arrows.mesh.visible, false, 'chevron mesh hides when Waypoint arrows setting is Off');

  // Turn back on -> chevrons reappear
  G.waypointArrows = true;
  arrows.update(1 / 60);
  assert.ok(arrows.mesh.visible && arrows.mesh.count > 8, 'chevrons reappear when toggled back On');

  // Driving onto the beach pin clears the waypoint cleanly
  const msg = nav.update({ x: beach.x + 4, y: 33, z: beach.z - 3, vehicle: { id: 'cal-car' } });
  assert.equal(msg, 'Waypoint reached');
  assert.equal(nav.pin, null);
});

test('v0.73 trail-braking steering: cars turn decisively while braking hard instead of ploughing straight', () => {
  const dyn = new CarDynamics({
    world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 },
    events: { emit: () => {} },
    tiles: { landcover: () => 1, ground: () => 0, tileAt: () => null, buildingsNear() {} },
    traffic: { list: [] },
  });
  for (const m of ['rangerover', 'hatch', 'saloon', 'sports', 'coupe']) {
    const v = { id: m, model: m, def: CAR_MODELS[m], x: 0, y: 0, z: 0, heading: 0, sp: 0, v: 0, player: true };
    dyn.ph(v);
    v.ph.vx = 22; // ~50 mph entry speed
    v.ph.gear = Math.min(params(m).gears, 3);
    for (let t = 0; t < 1.5; t += 1 / 60) {
      dyn.drive(v, 1 / 60, { throttle: 0, brake: 1, steer: 0.85, assists: 1 });
    }
    assert.ok(v.heading > 0.45, `${m} should turn >25 deg into corner under full braking, got ${(v.heading * 180 / Math.PI).toFixed(1)} deg`);
    assert.ok(v.sp < 14, `${m} should also slow down strongly while turning, ended at ${v.sp.toFixed(1)} m/s`);
  }
});

test('v0.73 NPC street guards: spawnSafe blocks carriageways even without landcover, and doorWalk never loops on kerbs', () => {
  // Find a real drivable street with pavements in Woodley
  let edge = -1;
  for (let e = 0; e < realNet.nEdges; e++) {
    if ((realNet.flags[e] & F_DRIVE) && realNet.pav[e] && realNet.len[e] > 80) { edge = e; break; }
  }
  assert.ok(edge >= 0, 'found real drivable street with pavements');
  const mid = realNet.at(edge * 2, 40, [0, 0, 0, 0, 0]);

  const G = {
    net: realNet,
    events: { on: () => {} },
    world: { time: 13 * 3600, hours: () => 13, cur: { rain: 0 }, s: { scale: 1 } },
    tiles: {
      tiles: new Map(),
      ground: () => 0,
      terrain: () => 0,
      landcover: () => null,
      insideBuilding: () => false,
      tileAt: () => null,
      buildingsNear: () => {},
    },
    budget: { people: 80, peopleDist: 170 },
    traffic: { list: [], zebraBusy: new Map() },
    signals: { t: 0, ped: () => 'walk', press: () => {} },
    transit: { services: new Map() },
  };
  const peds = new Peds(G);
  const focus = { x: mid[0] - 80 * mid[3], z: mid[2] - 80 * mid[4] };
  const info = { fx: -mid[3], fz: -mid[4], speed: 0, visible: () => false };

  // Road centreline must be blocked even when landcover is null
  assert.equal(peds.spawnSafe(mid[0], 0, mid[2], focus, info, false), false, 'road centreline rejected by geometric onCarriageway');

  // Verify doorWalk hitting road transitions cleanly to walk instead of re-entering fromDoor
  const p = {
    id: 'p1', h: edge * 2, s: 40, sideSign: 1, lane: 0, lat01: 0.5,
    speed: 1.3, mode: 'toDoor', goal: { kind: 'door', x: mid[0] - mid[4] * 10, z: mid[2] + mid[3] * 10 },
    x: 0, y: 0, z: 0, t: 10, phase: 0, heading: 0, visible: true, alpha: 1,
  };
  [p.x, p.z] = peds.pos(p);
  G.tiles.landcover = (x, z) => {
    const hit = realNet.nearest(x, z, 10, e => !!(realNet.flags[e] & F_DRIVE));
    return hit && hit.d < realNet.width[hit.e] * 0.5 ? 1 : 2;
  };
  for (let i = 0; i < 30; i++) peds.doorWalk(p, 0.1);
  assert.equal(p.mode, 'walk', 'doorWalk cleanly switches to walk at kerb without looping in fromDoor');
  assert.equal(p.goal, null);
});
