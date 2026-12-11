import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three/webgpu';
import { Royale } from '../../../src/royale.js';
import { windowAt, windowOutsideAt, jumpIn, jumpOut } from '../../../src/houseWindows.js';
import { makePlan } from '../../../src/interiorPlan.js';
import { Tiles, takeInstances } from '../../../src/tiles.js';
import { terrainMeshHeight } from '../../../src/drivingSurface.js';
import { dressCoastTile } from '../../../src/coastRoads.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

// ---------------------------------------------------------------------------
// 1. Drop Zone: vehicle roadkill & soldier weapon drops
// ---------------------------------------------------------------------------
test('Drop Zone: running over an enemy soldier with a car kills them and drops a glowing weapon pickup', () => {
  const added = [];
  const removed = [];
  const toasts = [];
  const G = {
    time: 10,
    scene: {
      add(o) { added.push(o); },
      remove(o) { removed.push(o); },
    },
    brothers: {
      me: { x: 0, y: 40, z: 0, hp: 100, vehicle: 1, heading: 0 },
      vehicleOf: () => ({ id: 1 }),
    },
    traffic: {
      list: [{ id: 1, x: 10, y: 40, z: 0, heading: 0, sp: 14, def: { L: 4.4, W: 1.9 }, ph: { vx: 14, vz: 0 } }],
    },
    tiles: { ground: () => 40 },
    hud: { toast: (m) => toasts.push(m), banner: () => {} },
    audio: { play: () => {} },
    haptics: { rumble: () => {}, tick: () => {} },
    breakables: { debris: { burst: () => {} } },
    weapons: { equip: () => {} },
    combat: { fx: { puff() {} } },
    shipment: { play: () => {} },
    save: { now: () => {} },
    events: { emit: () => {} },
  };
  const R = new Royale(G);
  R.active = true;
  R.state = 'live';
  R.me = { team: 0, kills: 0, alive: true, armour: 0, medkits: 0, owned: new Set(['pistol']), placed: 0, by: null };
  const enemy = { id: 7, name: 'Kieran', team: 1, ally: false, alive: true, air: false, x: 11.2, y: 40, z: 0.2, heading: 0, hp: 100, tier: 2, body: { root: new THREE.Group(), anim: { play() {} }, dead: false } };
  const ally = { id: 2, name: 'Ally', team: 0, ally: true, alive: true, air: false, x: 11.2, y: 40, z: 0.2, heading: 0, hp: 100, tier: 1, body: { root: new THREE.Group(), anim: { play() {} }, dead: false } };
  R.bots = [enemy, ally];
  R.feed = [];
  R.teams = [{ id: 0, size: 2, alive: 2, place: 0 }, { id: 1, size: 1, alive: 1, place: 0 }, { id: 2, size: 1, alive: 1, place: 0 }];

  R.vehicleHitsStep(0.016);

  assert.equal(enemy.alive, false, 'Enemy soldier should be killed when run over at 14 m/s');
  assert.equal(ally.alive, true, 'Allied squadmate must not be killed by player car');
  assert.equal(R.me.kills, 1, 'Player should be credited with the roadkill');
  assert.ok(toasts.some(t => /Roadkill/i.test(t)), 'Roadkill toast should be shown');
  assert.equal(R.drops.size, 1, 'Killed soldier should drop their weapon on the ground');

  const drop = [...R.drops.values()][0];
  assert.ok(drop.m && added.includes(drop.m), 'Weapon drop mesh should be added to scene');
  assert.notEqual(drop.key, 'pistol', 'Dropped weapon should be a real battlefield firearm');

  // Verify drop uses WebGPU NodeMaterials only
  drop.m.traverse(o => {
    if (o.isMesh) {
      assert.ok(o.material.isNodeMaterial, `Drop material ${o.material.type} must be a NodeMaterial`);
    }
  });

  // Step out of car and walk over the drop -> auto-pickup
  G.brothers.me.vehicle = null;
  G.brothers.me.x = drop.x + 0.5;
  G.brothers.me.y = drop.y;
  G.brothers.me.z = drop.z;
  R.syncDrops(0.016);

  assert.equal(R.drops.size, 0, 'Walking over dropped weapon should pick it up');
  assert.ok(removed.includes(drop.m), 'Picked-up drop mesh should be removed from scene');
  assert.ok(R.me.owned.has(drop.key), 'Player should now own the soldier’s dropped weapon');
});

// ---------------------------------------------------------------------------
// 2. Bidirectional house windows (climb IN from outside + jump OUT from inside) & controller support
// ---------------------------------------------------------------------------
test('House windows: climb IN from outside and jump OUT from inside, with DualShock controller bindings', () => {
  const site = {
    id: 901,
    kind: 'nice',
    title: 'Test Villa',
    o: [100, 200],
    ax: [1, 0],
    ay: [0, 1],
    W: 12,
    D: 9,
    wall: 6.4,
    lv: 2,
    floorH: 3.1,
    doorX: 6,
    door: { x: 106, z: 200, wall: 0.35, heading: -Math.PI / 2 },
    seed: 42,
  };
  site.plan = makePlan(site);
  const lv0 = site.plan.levels[0];
  const outerWinWall = lv0.walls.find(w => w.outer && w.open.some(o => o.kind === 'window' && !o.cover && o.b - o.a >= 0.45));
  assert.ok(outerWinWall, 'House ground floor must have at least one outer window');
  const winOpen = outerWinWall.open.find(o => o.kind === 'window' && !o.cover && o.b - o.a >= 0.45);
  const mid = (winOpen.a + winOpen.b) * 0.5;
  const out = outerWinWall.outer === 'y0' ? [0, -1] : outerWinWall.outer === 'y1' ? [0, 1] : outerWinWall.outer === 'x0' ? [-1, 0] : [1, 0];
  const at = outerWinWall.o === 'h' ? [mid, outerWinWall.c] : [outerWinWall.c, mid];

  const I = {
    G: {},
    sites: [site],
    toLocal: (s, x, z) => {
      const dx = x - s.o[0], dz = z - s.o[1];
      return [dx * s.ax[0] + dz * s.ax[1], dx * s.ay[0] + dz * s.ay[1]];
    },
    toWorld: (s, lx, ly) => [s.o[0] + s.ax[0] * lx + s.ay[0] * ly, s.o[1] + s.ax[1] * lx + s.ay[1] * ly],
    ensure: () => ({ site, plan: site.plan, floor0: 50 }),
    hideVeg: () => {},
    showVeg: () => {},
  };

  // Stand outside right in front of the ground-floor window
  const [outX, outZ] = I.toWorld(site, at[0] + out[0] * 0.7, at[1] + out[1] * 0.7);
  const me = { x: outX, y: 50, z: outZ, inside: null, heading: 0 };
  const winOut = windowOutsideAt(I, me);
  assert.ok(winOut, 'windowOutsideAt must detect ground-floor window from outside');

  const G = {
    brothers: { me, vel: { x: 0, z: 0 }, cam: { yaw: 0, pitch: 0, dist: 3 }, active: 0, actor: [] },
    breakables: { debris: { burst: () => {} }, sound: () => {} },
    haptics: { rumble: () => {} },
    hud: { toast: () => {} },
    peds: { disturb: () => {} },
    events: { emit: () => {} },
    parkour: { stop: () => {} },
  };
  jumpIn(G, I, winOut);
  assert.equal(me.inside, site.id, 'jumpIn must place player inside the house');

  // Stand right inside the same window and jump back out
  const IN = { site, plan: site.plan, floor0: 50 };
  const winIn = windowAt(I, IN, me);
  assert.ok(winIn, 'windowAt must detect window from inside');
  jumpOut(G, I, winIn);
  assert.equal(me.inside, null, 'jumpOut must exit player back outside');

  // Verify controller buttons (jump/Square, use/Triangle, pickup/D-pad Right/R1) trigger window vault in player.js
  const playerSrc = fs.readFileSync(path.join(ROOT, 'src/player.js'), 'utf8');
  assert.match(playerSrc, /windowIn/, 'player.js must handle windowIn prompt on controller buttons');
  assert.match(playerSrc, /consume\('jump'\).*consume\('use'\).*consume\('pickup'\)/, 'player.js must bind Square (jump), Triangle (use), and pickup to window climb/jump');
});

// ---------------------------------------------------------------------------
// 3. Strict terrain grounding for trees, bushes, lamps, and coastal tiles
// ---------------------------------------------------------------------------
test('Tiles grounding: addTrees, addBushes, and addLamps snap strictly to rendered terrainMeshHeight (LOD0 & LOD1)', () => {
  // Build a sloped 17x17 LOD1 terrain mesh where y = 40 at x=0 and y = 60 at x=256
  const n = 17;
  const pos = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i * 16, z = j * 16;
    const y = 40 + (x / 256) * 20;
    const k = (j * n + i) * 3;
    pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
  }
  const terrain = { position: pos };

  // Minimal Tiles-like harness calling the real prototype methods
  const tiles = Object.create(Tiles.prototype);
  tiles.imPool = new Map();
  tiles.shadows = false;
  tiles.budget = { bushes: 1 };
  tiles.mats = {
    crown: new THREE.MeshBasicNodeMaterial(),
    trunk: new THREE.MeshBasicNodeMaterial(),
    lamp: new THREE.MeshBasicNodeMaterial(),
  };
  tiles._m = new THREE.Matrix4(); tiles._q = new THREE.Quaternion(); tiles._s = new THREE.Vector3();
  tiles._p = new THREE.Vector3(); tiles._c = new THREE.Color(); tiles._up = new THREE.Vector3(0, 1, 0);
  tiles.crownGeo = new THREE.BoxGeometry(1, 1, 1);
  tiles.farCrownGeo = new THREE.BoxGeometry(1, 1, 1);
  tiles.trunkGeo = new THREE.CylinderGeometry(0.1, 0.2, 1, 5).translate(0, 0.5, 0);
  tiles.farTrunkGeo = new THREE.CylinderGeometry(0.1, 0.2, 1, 5).translate(0, 0.5, 0);
  tiles.bushGeo = new THREE.BoxGeometry(1, 1, 1);
  tiles.lampGeo = new THREE.CylinderGeometry(0.07, 0.1, 8.7, 6).translate(0, 3.15, 0);
  tiles.lampFarGeo = new THREE.CylinderGeometry(0.07, 0.1, 9.5, 6).translate(0, 2.75, 0);

  const t = { lod: 1, group: new THREE.Group(), data: { ox: 0, oz: 0, terrain } };
  // Input tree & lamp deliberately floating 80 m up in the sky (y = 130 m while terrain is 50 m!)
  const tr = new Float32Array([128, 130, 128, 0]);
  const lp = new Float32Array([128, 130, 128, 0]);
  const bu = new Float32Array([128, 130, 128, 2, 1.2, 2, 0, 0]);

  tiles.addTrees(t, tr, true);
  tiles.addLamps(t, lp);
  tiles.addBushes(t, bu);

  const expectedGround = terrainMeshHeight(terrain, 128, 128);
  assert.ok(Math.abs(expectedGround - 50) < 0.01);
  assert.ok(Math.abs(tr[1] - expectedGround) < 0.01, `Tree y (${tr[1]}) must snap to terrainMeshHeight (${expectedGround}), never float at 130`);
  assert.ok(Math.abs(lp[1] - (expectedGround + 0.18)) < 0.01, `Floating lamp y (${lp[1]}) must clamp onto terrain (${expectedGround + 0.18})`);

  // Check trunk matrix y is strictly below terrain (sunk into ground)
  const mat = new THREE.Matrix4();
  t.treeMesh.trunks.getMatrixAt(0, mat);
  const trunkY = mat.elements[13];
  assert.ok(trunkY < expectedGround, `Far tree trunk base (${trunkY}) must be sunk below terrain (${expectedGround})`);

  // Check bush matrix y is grounded near terrain, not at 130
  t.bushMesh.getMatrixAt(0, mat);
  const bushY = mat.elements[13];
  assert.ok(Math.abs(bushY - expectedGround) < 1.5, `Bush y (${bushY}) must be grounded to terrain (${expectedGround})`);

  // Verify takeInstances resets transforms on pooled reuse
  const pooled = takeInstances(tiles.imPool, tiles.lampGeo, tiles.mats.lamp, 4);
  pooled.position.set(10, 99, 20);
  tiles.imPool.set(`${tiles.lampGeo.id}:${tiles.mats.lamp.id}:16`, [pooled]);
  const reused = takeInstances(tiles.imPool, tiles.lampGeo, tiles.mats.lamp, 4);
  assert.equal(reused.position.y, 0, 'takeInstances must reset pooled mesh position to origin');
});

test('Coastal road grading re-grounds trees to the graded coastal heightfield', () => {
  const H = new Float32Array(65 * 65).fill(20);
  const pos = new Float32Array(65 * 65 * 3);
  const nor = new Float32Array(65 * 65 * 3);
  for (let j = 0; j < 65; j++) for (let i = 0; i < 65; i++) {
    const k = (j * 65 + i) * 3;
    pos[k] = i * 4; pos[k + 1] = 20; pos[k + 2] = j * 4;
  }
  const d = {
    key: '0_0', ox: 0, oz: 0, lod: 0,
    heights: H,
    terrain: { position: pos, normal: nor },
    lc: new Uint8Array(128 * 128),
    trees: new Float32Array([100, 20, 100, 3]), // originally at y=20
  };
  const fakeRoads = {
    tiles: new Map([['0_0', []]]),
    cells: new Set(['0,0']),
    turnCells: new Set(),
    turns: [],
    grade: (_x, _z, h) => h - 6, // coastal road cutting lowers terrain by 6 m to y=14
    nearest: () => null,
    turnAt: () => null,
    clear: () => false,
  };
  dressCoastTile(d, fakeRoads);
  assert.equal(d.trees.length, 4);
  assert.ok(Math.abs(d.trees[1] - 14) < 0.01, `Coastal tree y (${d.trees[1]}) must drop to graded terrain (14), not float at 20`);
});

// ---------------------------------------------------------------------------
// 4. Patch-note completeness & Blender 5.1.2 foundation skirts
// ---------------------------------------------------------------------------
test('Patch-note completeness: missionBail, prison remand guard, NodeMaterials, controller invariant, Blender skirts', () => {
  const racingSrc = fs.readFileSync(path.join(ROOT, 'src/racing.js'), 'utf8');
  assert.match(racingSrc, /confirmMissionBail/, 'racing.js must use confirmMissionBail on .rcQuit');
  assert.match(racingSrc, /clearStaleRemand/, 'racing.js must clear stale remand on race start');

  const prisonSrc = fs.readFileSync(path.join(ROOT, 'src/prison.js'), 'utf8');
  assert.match(prisonSrc, /G\.royale\?\.active/, 'prison.remand must not interrupt active mini-games');

  const royaleSrc = fs.readFileSync(path.join(ROOT, 'src/royale.js'), 'utf8');
  assert.doesNotMatch(royaleSrc, /new THREE\.Mesh(Standard|Basic)Material\b/, 'royale.js must use NodeMaterials only');

  const ctrlSrc = fs.readFileSync(path.join(ROOT, 'src/controller.js'), 'utf8');
  assert.ok(ctrlSrc.includes('I.padLookBack = buttons[R3] && !buttons[L3];'), 'controller.js padLookBack invariant must stay intact');

  const blenderSrc = fs.readFileSync(path.join(ROOT, 'tools/homes/build_homes_blender.py'), 'utf8');
  const skirtCount = (blenderSrc.match(/foundation_skirt/g) || []).length;
  assert.ok(skirtCount >= 6, `All 5 home archetypes and garages must include foundation_skirt (found ${skirtCount})`);
});
