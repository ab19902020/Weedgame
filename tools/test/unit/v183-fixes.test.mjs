import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { Royale } from '../../../src/royale.js';
import { Tiles, roofSurfaceY } from '../../../src/tiles.js';
import { obstacleAhead, Parkour } from '../../../src/parkour.js';

// ---------------------------------------------------------------------------
// 1. Drop Zone: enemies jump from the plane with visible 3D NodeMaterial parachutes
// ---------------------------------------------------------------------------
test('v1.8.3 Drop Zone: enemies stay in plane until jumpAt, then skydive and deploy visible 3D parachutes', () => {
  const added = [];
  const removed = [];
  const G = {
    time: 0,
    camera: { position: new THREE.Vector3(0, 400, 0) },
    scene: {
      add(o) { added.push(o); },
      remove(o) { removed.push(o); },
    },
    brothers: { me: { x: 0, y: 400, z: 0, hp: 100, heading: 0 } },
    tiles: { terrain: () => 40, ground: () => 40 },
    hud: { toast: () => {}, banner: () => {} },
    wanted: { hold: null, lastHurt: -99 },
    shipment: { play: () => {} },
    traffic: { list: [] },
    peds: { list: [] },
  };
  const R = new Royale(G);
  R.active = true;
  R.state = 'plane';
  R.t = 0;
  R.chutes = new Map();
  R.plane = { x0: -200, z0: 0, dx: 1, dz: 0, h: 0, len: 1000, s: 0, y: 460, x: -200, z: 0 };
  const bot = {
    id: 1, team: 1, ally: false, name: 'Ben', hp: 100, alive: true, dead: false, tier: 0, kills: 0,
    x: -200, z: 0, y: 456, heading: 0, air: true, airState: 'plane', jumpAt: 3.0,
    dropX: 40, dropZ: 60, chuteY: 160, fallV: 24, chuteV: 8.5, glideV: 12,
    body: null,
  };
  R.bots = [bot];
  R.teams = [{ id: 0, size: 1, alive: 1, place: 0 }, { id: 1, size: 1, alive: 1, place: 0 }];
  R.me = { team: 0, kills: 0, alive: true, armour: 0, medkits: 0, owned: new Set(['pistol']), placed: 0, by: null };

  // Before jumpAt: bot is still inside the plane, NOT already on the ground
  R.t = 1.5;
  R.botsStep(0.1);
  assert.equal(bot.air, true);
  assert.equal(bot.airState, 'plane');
  assert.equal(R.chutes.size, 0);

  // At jumpAt: bot jumps from plane's current position and enters skydive
  R.t = 3.1;
  R.plane.x = 20; R.plane.z = 0;
  R.botsStep(0.1);
  assert.equal(bot.airState, 'skydive');
  assert.equal(R.chutes.size, 1, 'Jumping bot must spawn a visible 3D parachute/diver mesh');
  const cm = R.chutes.get(bot.id);
  assert.ok(added.includes(cm));
  cm.traverse(o => { if (o.isMesh) assert.ok(o.material.isNodeMaterial, 'Parachute mesh must use WebGPU NodeMaterial'); });
  assert.equal(cm.userData.canopy.visible, false, 'Canopy stays stowed while high skydiving');

  // Descend below chuteY: canopy opens!
  bot.y = 150;
  R.botsStep(0.1);
  assert.equal(bot.airState, 'chute');
  assert.equal(cm.userData.canopy.visible, true, 'Parachute canopy must visibly open once below deploy altitude');

  // Touchdown on ground: bot lands cleanly and parachute is removed
  bot.y = 40.3;
  R.botsStep(0.1);
  assert.equal(bot.air, false);
  assert.equal(bot.airState, 'ground');
  assert.equal(R.chutes.size, 0, 'Parachute mesh must be removed on touchdown');
  assert.ok(removed.includes(cm));
});

// ---------------------------------------------------------------------------
// 2. Drop Zone: 5-second Preload staging & zero-churn Play Again restart
// ---------------------------------------------------------------------------
test('v1.8.3 Drop Zone: 5-second preload countdown transitions smoothly to plane and Play Again avoids street churn', () => {
  let restored = 0;
  const G = {
    time: 0,
    scene: { add() {}, remove() {} },
    brothers: { me: { x: 100, y: 40, z: 100, hp: 100, heading: 0 } },
    tiles: { terrain: () => 40, ground: () => 40 },
    hud: { toast: () => {}, banner: () => {}, buildWheel: () => {} },
    wanted: { hold: null, lastHurt: -99 },
    traffic: { list: [], hold: true },
    peds: { list: [], hold: true },
    combat: { select: () => {} },
    events: { emit: () => {} },
  };
  const R = new Royale(G);
  R.active = true;
  R.state = 'preload';
  R.preloadMax = 5.0;
  R.preloadT = 5.0;
  R.arena = { name: 'Woodley', x: 0, z: 0 };
  R.plane = { x0: -500, z0: 0, dx: 1, dz: 0, h: 0, len: 1000, s: 0, y: 460, x: -500, z: 0 };
  R.me = { team: 0, kills: 0, alive: true, armour: 0, medkits: 0, owned: new Set(['pistol']) };
  R.teams = [{ id: 0, size: 1, alive: 1, place: 0 }, { id: 1, size: 1, alive: 1, place: 0 }];
  R.cleared = { hidden: [], peds: [] };
  R.restoreStreets = () => { restored++; };

  R.update(2.0);
  assert.equal(R.state, 'preload');
  assert.ok(Math.abs(R.preloadT - 3.0) < 0.01);

  R.update(3.1);
  assert.equal(R.state, 'plane', 'Preload must transition cleanly into drop plane after 5 seconds');

  // Restarting (Play Again) must NOT restore streets or teleport back to saved position
  R.saved = { x: 999, y: 40, z: 999, h: 0 };
  R.end(true);
  assert.equal(restored, 0, 'end(true) for Play Again must not churn traffic/peds');
  assert.notEqual(G.brothers.me.x, 999, 'end(true) must not teleport player back to county');
});

// ---------------------------------------------------------------------------
// 3. Solid wall line-of-sight (Tiles.rayBlocked + Royale.fire re-check)
// ---------------------------------------------------------------------------
test('v1.8.3 Solid walls: Tiles.rayBlocked stops shots through any building or thin wall, and Royale.fire aborts blocked shots', () => {
  const tiles = Object.create(Tiles.prototype);
  tiles.colGrid = new Map();
  tiles.tiles = new Map();
  tiles.terrain = () => 40;
  // Place a solid 10x10 m building at x=[10..20], z=[-5..5], base=40, top=48 (flat)
  const P = new Float32Array([10, -5, 20, -5, 20, 5, 10, 5]);
  const col = new Float32Array([0, 4, 48, 40]);
  const t = { key: '0_0', col: { col, P, meta: null, roof: null } };
  tiles.tiles.set('0_0', t);
  tiles.colGrid.set(0, ['0_0', 0]);

  // Ray through the building wall at y=41.5 -> BLOCKED!
  assert.equal(tiles.rayBlocked(0, 41.5, 0, 30, 41.5, 0), true, 'Ray through solid building must be blocked');
  // Ray originating INSIDE the building shooting out -> BLOCKED!
  assert.equal(tiles.rayBlocked(15, 41.5, 0, 30, 41.5, 0), true, 'Ray from inside building through outer wall must be blocked');
  // Ray passing cleanly past the building (z=12) -> CLEAR!
  assert.equal(tiles.rayBlocked(0, 41.5, 12, 30, 41.5, 12), false, 'Open street ray must be clear');
  // Ray passing over the roof (y=50 > top=48) -> CLEAR!
  assert.equal(tiles.rayBlocked(0, 50, 0, 30, 50, 0), false, 'Ray above roof must be clear');

  // Verify Royale.fire() aborts and does NOT emit tracer or hurt player when blocked by a wall
  let fired = 0, hurt = 0;
  const G = {
    camera: { position: new THREE.Vector3(30, 42, 0) },
    brothers: { me: { x: 30, y: 40, z: 0 } },
    tiles,
    combat: { fx: { tracer: () => { fired++; }, flash: () => {} }, sample: () => {} },
    wanted: { hurt: () => { hurt++; } },
  };
  const R = new Royale(G);
  R._P = { x: 30, y: 40, z: 0, crouch: false, moving: false };
  R.me = { lastBy: null };
  const bot = { id: 1, name: 'Enemy', tier: 2, x: 0, y: 40, z: 0, target: R._P, body: {} };

  R.fire(bot, R._P);
  assert.equal(fired, 0, 'Blocked bot must NOT fire through a solid building wall');
  assert.equal(hurt, 0, 'Player behind a solid wall must NEVER take damage');
  assert.equal(bot.target, null, 'Blocked bot should drop target');

  // Move bot into clear street (z=12 -> player at z=12) -> fires tracer cleanly!
  bot.z = 12; G.brothers.me.z = 12; R._P.z = 12; bot.target = R._P;
  R.fire(bot, R._P);
  assert.equal(fired, 1, 'Bot with clear line of sight must fire visible tracer');
});

// ---------------------------------------------------------------------------
// 4. Climbing & Roof Shapes: follow real gable/hip roof pitch instead of climbing into thin air
// ---------------------------------------------------------------------------
test('v1.8.3 Climbing: pitched house walls top out at eaves and roofAt follows the real gable slope', () => {
  // House footprint: 10 m long (x: 0..10), 8 m wide (z: 0..8), base=40, wallH=6 (eaves=46), gable ridge rh=3 (peak=49)
  const P = new Float32Array([0, 0, 10, 0, 10, 8, 0, 8]);
  const meta = new Float32Array([1, 3, 5, 0, 0, -1, 1, 0, 6]); // wallH = 6 -> eave = 46
  // Gable roof (type=1), center (5, 4), ang=0, L=10, W=8, rh=3
  const roof = new Float32Array([1, 5, 4, 0, 10, 8, 3]);

  // At eave edge (z=0 or z=8): height = 46 (eaves, NOT 49 peak!)
  assert.ok(Math.abs(roofSurfaceY(40, 49, meta, roof, 0, 5, 0) - 46) < 0.01);
  // Halfway up slope (z=2): height = 47.5
  assert.ok(Math.abs(roofSurfaceY(40, 49, meta, roof, 0, 5, 2) - 47.5) < 0.01);
  // At ridge peak (z=4): height = 49
  assert.ok(Math.abs(roofSurfaceY(40, 49, meta, roof, 0, 5, 4) - 49) < 0.01);

  const G = {
    tiles: {
      ground: () => 40,
      buildingsNear(x, z, r, cb) { cb(P, 0, 4, 49, 40, meta, 0, roof); },
    },
  };

  // Standing outside the eave wall (x=5, z=-0.6) facing +Z: obstacleAhead must return top=46 (eaves), NOT 49!
  const ob = obstacleAhead(G, 5, -0.6, 40, Math.PI / 2, 1.2);
  assert.ok(ob, 'Should detect house eave wall ahead');
  assert.ok(Math.abs(ob.top - 46) < 0.05, `Climb top on eave wall must be eaves (46), not ridge peak (49), got ${ob.top}`);

  // Walking across the pitched roof: Parkour.roofAt follows the real triangle from 46 -> 47.5 -> 49 -> 47.5 -> 46
  const PK = new Parkour(G);
  assert.ok(Math.abs(PK.roofAt(5, 0.2, 46) - 46.15) < 0.1);
  assert.ok(Math.abs(PK.roofAt(5, 2.0, 47.2) - 47.5) < 0.05);
  assert.ok(Math.abs(PK.roofAt(5, 4.0, 48.5) - 49.0) < 0.05);
});
