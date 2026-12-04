import test from 'node:test';
import assert from 'node:assert/strict';
import { Adj } from '../../../src/compactIndex.js';
import fs from 'node:fs';
import { IslandModel, COASTAL_SITES, SEA_Y } from '../../../src/island.js';
import { makePlan } from '../../../src/interiorPlan.js';
import { MENUS } from '../../../src/food.js';
import { Traffic } from '../../../src/traffic.js';
import { Peds } from '../../../src/peds.js';

test('v0.72 IslandModel builds 360° organic coastal ring with stitched edges, beaches, cliffs & swimming water', () => {
  const manifest = JSON.parse(fs.readFileSync('www/world/manifest.json', 'utf8'));
  const coastEdges = JSON.parse(fs.readFileSync('www/world/coast_edges.json', 'utf8'));
  const island = new IslandModel(manifest, coastEdges);

  assert.ok(island.perimeter.length > 250, `expected >250 perimeter tiles, got ${island.perimeter.length}`);
  assert.ok(island.coastTiles.size > 500, `expected >500 coastal ring tiles, got ${island.coastTiles.size}`);
  assert.equal(island.seaY, SEA_Y);

  // Every coastal resort sits on a coastal tile with valid pad height well above SEA_Y
  let sandyCount = 0, rockyCount = 0;
  for (const s of COASTAL_SITES) {
    const k = `${Math.floor(s.cx / 256)}_${Math.floor(s.cz / 256)}`;
    assert.ok(island.isCoastTile(k), `${s.name} (${k}) must lie in the coastal ring`);
    const sc = island.sampleCoast(s.cx, s.cz, [s]);
    assert.ok(sc.y > SEA_Y + 4, `${s.name} pad height ${sc.y} must stay dry above SEA_Y`);
    assert.equal(sc.lc, 12, `${s.name} center should be limestone coastal promenade (12)`);
    if (s.biome === 'sandy') sandyCount++;
    if (s.biome === 'rocky') rockyCount++;
  }
  assert.ok(sandyCount >= 4 && rockyCount >= 2, 'must have both sandy beaches and rugged rocky cliffs');

  // Build both a sandy beach tile and a rocky cliff tile and verify geometry + swimming wl grid
  const sandySite = COASTAL_SITES.find(s => s.biome === 'sandy');
  const rockySite = COASTAL_SITES.find(s => s.biome === 'rocky');
  const st = island.buildTileData(Math.floor(sandySite.cx / 256), Math.floor(sandySite.cz / 256), 0);
  const rt = island.buildTileData(Math.floor(rockySite.cx / 256), Math.floor(rockySite.cz / 256), 0);
  assert.equal(st.coastal, true);
  assert.equal(st.heights.length, 65 * 65);
  assert.equal(st.lc.length, 128 * 128);
  assert.ok(st.terrain.position.length > 0 && st.terrain.index.length > 0);
  assert.ok(st.lc.includes(19), 'sandy coastal tile should include golden sand (lc=19)');
  assert.ok(rt.terrain.position.length > 0 && rt.struct && rt.struct.count > 0, 'rocky coastal tile should include boulders/sea stacks');
});

test('v0.72 Coastal hotels and seaside restaurants generate complete enterable interiors & menus', () => {
  assert.ok(MENUS.seaside && MENUS.seaside.items.length >= 4, 'seaside restaurant menu must exist');
  assert.ok(MENUS.hotelbar && MENUS.hotelbar.items.length >= 4, 'hotel lounge menu must exist');

  for (const s of COASTAL_SITES) {
    const plan = makePlan({
      id: s.id, kind: s.kind, W: s.W, D: s.D, lv: s.lv, floorH: s.floorH,
      wall: s.wall, doorX: s.doorX, seed: s.seed, accent: s.accent,
    });
    assert.ok(plan.levels.length >= 1, `${s.name} interior must have levels`);
    assert.ok(plan.levels[0].walls.length > 0, `${s.name} ground floor must have walls`);
    assert.ok(plan.levels[0].rooms.length >= 1, `${s.name} ground floor must have rooms`);
    assert.ok(plan.items.length >= 10, `${s.name} interior must be richly furnished (got ${plan.items.length})`);
    assert.ok(plan.tills && plan.tills.length >= 1, `${s.name} must have interactive reception/bar/host till`);
    assert.ok(plan.staffSpots && plan.staffSpots.length >= 1, `${s.name} must have live staff positions`);
    assert.ok(plan.seats && plan.seats.length >= 4, `${s.name} must have lounge/dining seating`);
    if (s.kind === 'hotel') {
      assert.ok(plan.stairs.length >= 1, `${s.name} hotel must have staircase to upstairs luxury suites`);
      assert.ok(plan.levels.length >= 2, `${s.name} hotel must have multi-floor plan`);
    }
  }
});

test('v0.72 Traffic 2D spatial collision avoidance prevents cars driving through crossing or blocking cars', () => {
  // Minimal mock network with two perpendicular roads meeting at (0,0)
  const net = {
    nEdges: 2, nNodes: 4,
    classes: ['residential'], cls: new Uint8Array([0, 0]),
    flags: new Uint8Array([16, 16]), width: new Float32Array([7, 7]),
    speed: new Float32Array([48, 48]), len: new Float32Array([100, 100]),
    lanesF: new Uint8Array([1, 1]), lanesB: new Uint8Array([1, 1]),
    ctrlA: new Uint8Array([0, 0]), ctrlB: new Uint8Array([0, 0]),
    stopAt: new Map(), crossByEdge: new Map(),
    outD: Adj.from([[], [], [], []]), inD: Adj.from([[], [], [], []]),
    clsName: () => 'residential',
    laneCount: () => 1,
    endNode: h => (h >> 1) * 2 + 1,
    at: (h, s, out = [0, 0, 0, 0, 0]) => {
      if ((h >> 1) === 0) { out[0] = -50 + s; out[1] = 20; out[2] = 0; out[3] = 1; out[4] = 0; }
      else { out[0] = 0; out[1] = 20; out[2] = -50 + s; out[3] = 0; out[4] = 1; }
      return out;
    },
  };
  const sig = { t: 0, aspect: () => 'G' };
  const T = new Traffic(net, sig, { seed: 42 });

  // Vehicle A heading +X toward (0,0), Vehicle B stopped right across (0,0) on perpendicular road
  const a = T.add({ id: 'v1', kind: 'traffic', model: 'saloon', h: 0, s: 40, lane: 0, route: [0], ri: 0, v: 10 });
  const b = T.add({ id: 'v2', kind: 'traffic', model: 'suv', h: 2, s: 50, lane: 0, route: [2], ri: 0, v: 0 });
  a.x = -8; a.z = 0; a.y = 20; a.heading = 0; a.near = true;
  b.x = 0; b.z = 0; b.y = 20; b.heading = Math.PI / 2; b.near = true;

  T.buildSpatial({ x: 0, z: 0 });
  const res = T.spatialGap(a, 1e9, 0, null);
  assert.ok(res.lead === b, 'spatialGap must detect blocking vehicle on intersecting edge');
  assert.ok(res.gap < 6, `expected tight gap to blocking car, got ${res.gap}`);

  // Different elevation (flyover +6 m above) must NOT trigger false braking
  b.y = 26;
  const fly = T.spatialGap(a, 1e9, 0, null);
  assert.equal(fly.lead, null, 'vehicle on flyover 6 m above must not block ground vehicle');

  // Deadlock tie-breaker: when both stopped at angle > 2 s, higher-priority vehicle (v1 < v2 id) breaks stalemate
  b.y = 20; a.v = 0; b.v = 0; a.wait = 3; b.wait = 3;
  const dlA = T.spatialGap(a, 1e9, 0, null);
  const dlB = T.spatialGap(b, 1e9, 0, null);
  assert.equal(dlA.lead, null, 'higher-priority vehicle breaks mutual junction deadlock');
  assert.ok(dlB.lead === a || dlB.gap > 0, 'lower-priority vehicle waits safely');
});

test('v0.72 Peds spawnSafe blocks in-frustum & road spawns, and keepOffRoad pulls stray NPCs off asphalt', () => {
  const net = {
    nEdges: 1, nNodes: 2,
    classes: ['residential'], cls: new Uint8Array([0]),
    flags: new Uint8Array([16]), width: new Float32Array([6]),
    len: new Float32Array([100]), pav: new Uint8Array([1]),
    walkCls: new Set(), outW: Adj.from([[], []]), crossByEdge: new Map(),
    busStops: [], controllers: [],
    walkable: () => true,
    nearest: (x, z) => ({ e: 0, x, z: 0, dx: 1, dz: 0, d: Math.abs(z), side: z >= 0 ? -1 : 1 }),
  };
  let lcVal = 2; // pavement by default
  const G = {
    net,
    time: 20,
    budget: { peopleDist: 170 },
    events: { on() {}, emit() {} },
    world: { hours: () => 12, time: 0, cur: { rain: 0, snow: 0, bolt: 0 } },
    tiles: {
      landcover: (x, z) => Math.abs(z) < 3.0 ? 1 : lcVal,
      insideBuilding: () => false,
      ground: () => 20,
      tiles: new Map(),
    },
  };
  const peds = new Peds(G);
  const focus = { x: 0, z: 0 };
  const info = { speed: 12, fx: 1, fz: 0, vx: 12, vz: 0, visible: (x) => x > 0 };

  // Road point (z=0 -> landcover 1) must be rejected
  assert.equal(peds.spawnSafe(-60, 20, 0, focus, info, false), false, 'must reject spawn on carriageway');
  // In-frustum point must be rejected
  assert.equal(peds.spawnSafe(60, 20, 10, focus, info, false), false, 'must reject visible in-frustum spawn');
  // Too-close point behind player must be rejected
  assert.equal(peds.spawnSafe(-15, 20, 10, focus, info, false), false, 'must reject too-close spawn');
  // Safe out-of-frustum pavement point behind player must succeed
  assert.equal(peds.spawnSafe(-60, 20, 10, focus, info, false), true, 'safe out-of-frustum pavement spawn should succeed');

  // keepOffRoad must move a stray pedestrian on asphalt (z=1) out past width/2 + 0.72 = 3.72 m onto pavement
  const stray = { x: 10, z: 1.0, y: 20, sideSign: 1 };
  assert.equal(peds.isRoad(stray.x, stray.z), true);
  const moved = peds.keepOffRoad(stray);
  assert.equal(moved, true, 'keepOffRoad should rescue stray pedestrian from road');
  // (v1.2.9) a step at a time towards the kerb, not a jump: no more than 22 cm per call
  assert.ok(Math.abs(stray.z - 1.0) <= 0.221, 'one call moves a short step, not all the way');
  for (let k = 0; k < 40 && peds.keepOffRoad(stray); k++);
  assert.equal(peds.isRoad(stray.x, stray.z), false, 'rescued pedestrian must no longer be on carriageway');
  assert.ok(Math.abs(stray.z) >= 3.22 && Math.abs(stray.z) <= 3.73, `expected to stop just onto the pavement, got ${Math.abs(stray.z)}`);
});
