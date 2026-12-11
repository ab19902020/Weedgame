import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BUYABLE_HOMES, COASTAL_HOME_PADS, homeById } from '../../../src/buyableHomeSites.js';
import { BuyableHomes } from '../../../src/buyableHomes.js';
import { makePlan } from '../../../src/interiorPlan.js';
import { PAD_SITES, COASTAL_SITES } from '../../../src/island.js';
import { loadNet } from './world.mjs';
import { F_DRIVE, F_BRIDGE, F_TUNNEL } from '../../../src/network.js';

test('v1.8.1: custom build-from-scratch House Builder is completely removed', () => {
  assert.equal(fs.existsSync('src/houseBuilder.js'), false);
  assert.equal(fs.existsSync('src/houseBuilderCatalog.js'), false);
  assert.equal(fs.existsSync('src/buildPlotSites.js'), false);
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.ok(pkg.versionCode >= 10801, `expected versionCode >= 10801, got ${pkg.versionCode}`);
});

test('v1.8.1: 28 pre-built buyable homes spread across Berkshire and ALL 6 coasts', () => {
  assert.equal(BUYABLE_HOMES.length, 28);
  const coastal = BUYABLE_HOMES.filter(h => h.coastal);
  const reading = BUYABLE_HOMES.filter(h => h.district === 'Reading town centre');
  const woodley = BUYABLE_HOMES.filter(h => h.district === 'Woodley');
  const districts = new Set(BUYABLE_HOMES.map(h => h.district));

  assert.equal(coastal.length, 6, 'one coastal villa on every coast');
  assert.equal(reading.length, 2, 'two buyable houses in Reading town centre');
  assert.equal(woodley.length, 2, 'two buyable houses in Woodley');
  assert.ok(districts.size >= 24, 'homes spread widely across the entire county & coasts');
  assert.ok(BUYABLE_HOMES.filter(h => h.garage).length >= 15, 'majority of detached/coastal homes include verified garages');
  assert.ok(BUYABLE_HOMES.every(h => h.siteId !== 2), 'never overwrites Cal starter brothersHome');

  // All 6 coastal pads are registered in PAD_SITES (for terrain levelling + connectCoast roads) without breaking COASTAL_SITES
  assert.equal(COASTAL_HOME_PADS.length, 6);
  for (const pad of COASTAL_HOME_PADS) {
    assert.ok(PAD_SITES.some(p => p.id === pad.id), `coastal pad ${pad.name} included in PAD_SITES`);
    assert.ok(!COASTAL_SITES.some(p => p.id === pad.id), 'does not pollute COASTAL_SITES resorts array');
  }
});

test('v1.8.1: zero inland houses sit in the middle of a drivable road', async () => {
  const net = await loadNet();
  const drivable = e => !net.dead[e] && (net.flags[e] & F_DRIVE) && !(net.flags[e] & (F_BRIDGE | F_TUNNEL)) && !net.layer[e];
  for (const h of BUYABLE_HOMES) {
    if (h.coastal) continue;
    const hit = net.nearest(h.x, h.z, Math.min(h.W, h.D) * 0.45, drivable);
    assert.ok(!hit || hit.d >= 1.9, `${h.name} (${h.district}) centre must not overlap road (got d=${hit?.d})`);
  }
});

test('v1.8.1: all 7 Blender 5.1.2 GLB architectural house & garage models exist and are valid GLB binaries', () => {
  const files = [
    'coastal_villa.glb',
    'executive_mansion.glb',
    'modern_detached.glb',
    'georgian_townhouse.glb',
    'heritage_cottage.glb',
    'garage_single.glb',
    'garage_double.glb',
  ];
  for (const f of files) {
    const p = `www/assets/homes/${f}`;
    assert.ok(fs.existsSync(p), `${p} exists`);
    const buf = fs.readFileSync(p);
    assert.ok(buf.length > 8000, `${p} non-trivial GLB (${buf.length} bytes)`);
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'glTF', `${p} has valid glTF binary magic`);
  }
  const src = fs.readFileSync('src/buyableHomes.js', 'utf8');
  assert.ok(!src.includes('new THREE.MeshStandardMaterial('), 'NodeMaterials only (WebGPU/WGSL safe)');
  assert.ok(!src.includes('onBeforeCompile'), 'no legacy onBeforeCompile');
});

test('v1.8.1: every single buyable home generates a walkable interior with sofa, working TV, and jumpable windows', () => {
  for (const h of BUYABLE_HOMES) {
    const site = {
      id: h.siteId,
      kind: 'nice',
      buyableHome: h.id,
      name: h.name,
      district: h.district,
      W: h.W,
      D: h.D,
      lv: h.lv,
      floorH: h.floorH || 3.0,
      wall: h.wall,
      doorX: h.W / 2,
      seed: h.seed,
    };
    const plan = makePlan(site);
    assert.ok(plan.levels.length >= 1, `${h.name} has interior levels`);
    const hasLiving = plan.levels[0].rooms.some(r => r.name === 'living');
    const hasSofa = plan.items.some(it => it.type.startsWith('sofa'));
    const hasTV = plan.items.some(it => it.type === 'tv');
    const hasWindow = plan.levels.some(lv => lv.walls.some(w => w.outer && w.open.some(o => o.kind === 'window')));
    assert.ok(hasLiving, `${h.name} has living room`);
    assert.ok(hasSofa, `${h.name} has sittable sofa`);
    assert.ok(hasTV, `${h.name} has working TV`);
    assert.ok(hasWindow, `${h.name} has jumpable outer windows`);
  }
});

test('v1.8.1: BuyableHomes buy, unlock entry, toggle garage, blips, phone app, and save round-trip', () => {
  const addedSites = [];
  const G = {
    scene: { add() {}, remove() {} },
    tiles: { extraFootprints: [], addDecks() {}, ground: () => 50 },
    interiors: {
      sites: [],
      byId: new Map(),
      addSites(arr) { for (const s of arr) { addedSites.push(s); this.sites.push(s); this.byId.set(s.id, s); } },
    },
    brothers: { me: { x: 0, y: 50, z: 0, cash: 5000000, inside: null } },
    hud: { toast() {}, banner() {}, toggleMap() {} },
    save: { now() {} },
  };
  const bh = new BuyableHomes(G);
  assert.equal(addedSites.length, 6, 'registers all 6 coastal villas as enterable interior sites');
  assert.equal(G.tiles.extraFootprints.length, 6, 'registers all 6 coastal villa footprints for collision & rocket destruction');

  const coast = homeById('coast_sonning_bay');
  // Before buying: front door prompts to buy
  G.brothers.me.x = coast.doorX; G.brothers.me.z = coast.doorZ;
  const pBefore = bh.promptFor(G.brothers.me);
  assert.equal(pBefore?.act, 'buyHome');

  // Buy it
  assert.equal(bh.buy(coast.id), true);
  assert.equal(bh.isOwned(coast.id), true);
  const pAfter = bh.promptFor(G.brothers.me);
  assert.equal(pAfter?.act, 'enter', 'after buying, front door enters the house');

  // Toggle garage
  assert.equal(bh.toggleGarage(coast.id), true);
  assert.equal(bh.garageOpen.get(coast.id)?.want, 1);

  // Blips & phone
  assert.equal(bh.blips().length, 28);
  assert.ok(bh.phone().includes('Sonning Bay Ocean Villa'));

  // Save/load round-trip
  const snap = bh.serialize();
  const bh2 = new BuyableHomes(G);
  bh2.deserialize(snap);
  assert.equal(bh2.isOwned(coast.id), true);
});
