// v0.74 unit tests: cockpit mirrors & visibility, roundabout planting, urban infill,
// coastal road clipping (no floating cars over beaches/sea), and river-mouth estuaries.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadNet, manifest } from './world.mjs';
import { decode, inflate } from '../../../src/data.js';
import { IslandModel, SEA_Y } from '../../../src/island.js';
import { clipToIsland, seaPoints } from '../../../src/coastClip.js';
import { planTownInfill, findRoundabouts } from '../../../src/streetDressing.js';
import { Network } from '../../../src/network.js';

const any = () => new Proxy(function () {}, { get: (t, k) => k === 'width' ? 10 : any(), apply: () => any(), set: () => true });
globalThis.document ||= { createElement: () => ({ width: 0, height: 0, getContext: () => any() }) };
const THREE = await import('three/webgpu');
const { Cockpit, cabinLayout } = await import('../../../src/carInterior.js');
const { MODELS } = await import('../../../src/vehicles.js');

test('v0.74 Cockpit mirrors are non-obstructive and aimMirrorCamera looks rearward behind the bumper', () => {
  const cp = new Cockpit({ scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), budget: { shadows: false } });
  assert.ok(cp.mcam, 'Cockpit must always construct mirror camera');
  const spec = MODELS.hatch;
  const L = cabinLayout('hatch', spec);
  cp.aimMirrorCamera(L, new THREE.Matrix4());
  assert.ok(cp.mcam.position.x < -L.L / 2, `mirror camera x (${cp.mcam.position.x}) should sit behind rear bumper (${-L.L / 2})`);
  assert.ok(cp.mcam.position.y >= 0.75, `mirror camera y (${cp.mcam.position.y}) should clear the road surface`);
  const built = cp.build('hatch', spec);
  assert.ok(built.mirrors && built.mirrors.length >= 1, 'Cockpit build should expose mirror meshes');
});

test('v0.74 findRoundabouts detects real Berkshire roundabout islands with valid radii', async () => {
  const net = await loadNet();
  const rbs = findRoundabouts(net);
  assert.ok(rbs.length > 80, `expected >80 roundabouts on the real network, got ${rbs.length}`);
  for (const rb of rbs) {
    assert.ok(Number.isFinite(rb.cx) && Number.isFinite(rb.cz), 'roundabout centroid must be finite');
    assert.ok(rb.rIn >= 2.2 && rb.rIn <= 42, `roundabout rIn (${rb.rIn}) must be in [2.2, 42]`);
  }
});

test('v0.74 planTownInfill stays empty on uniform tiles and populates empty urban tarmac pockets', () => {
  // Uniform tile with no buildings or roads -> zero infill
  const uniform = new Uint8Array(128 * 128).fill(12);
  const empty = planTownInfill(uniform, 5120, 5120);
  assert.equal(empty.buildings.length, 0);
  assert.equal(empty.props.length, 0);

  // Synthetic urban tile: road strip along left, existing buildings along top, open tarmac (8) in middle
  const urban = new Uint8Array(128 * 128).fill(8);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 6; i++) urban[j * 128 + i] = 1;       // road
  for (let j = 0; j < 8; j++) for (let i = 10; i < 120; i++) urban[j * 128 + i] = 3;      // buildings
  const res = planTownInfill(urban, -7424, -2560);
  assert.ok(res.buildings.length >= 1 && res.buildings.length <= 4, `expected 1..4 infill buildings, got ${res.buildings.length}`);
  assert.ok(res.props.length >= 1 && res.props.length <= 6, `expected 1..6 infill props, got ${res.props.length}`);
  for (const b of res.buildings) {
    assert.ok(b.w >= 8 && b.d >= 6.5, 'infill building should have realistic UK footprint');
  }
});

test('v0.74 clipToIsland removes/trims every road extending off the island so zero road points lie over the sea', async () => {
  // Load a fresh Network instance so clipping does not mutate the cached test network
  const raw = fs.readFileSync('www/world/network.bin');
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  let c; try { c = decode(ab); } catch { c = decode(await inflate(ab)); }
  const net = new Network(c);
  const ce = JSON.parse(fs.readFileSync('www/world/coast_edges.json', 'utf8'));
  const island = new IslandModel(manifest(), ce);

  const before = seaPoints(net, island, 0);
  assert.ok(before > 0, `expected unclipped network to have off-island points, got ${before}`);
  const stats = clipToIsland(net, island);
  assert.ok(stats.removed + stats.trimmed > 0, 'clipToIsland should remove or trim coastal overhanging edges');
  const after = seaPoints(net, island, 0);
  assert.equal(after, 0, `expected 0 off-island road points after clipToIsland, got ${after}`);
});

test('v0.74 Coastal river mouths carve estuaries and emit sloping river-to-sea water surfaces', () => {
  const ce = JSON.parse(fs.readFileSync('www/world/coast_edges.json', 'utf8'));
  assert.ok(Array.isArray(ce.riverMouths) && ce.riverMouths.length > 20, `expected >20 river mouths in coast_edges.json, got ${ce.riverMouths?.length}`);
  const island = new IslandModel(manifest(), ce);
  const m = ce.riverMouths[0];
  // Sample 24 m outward from the river mouth into the coastal ring
  const sx = m.x + m.nx * 24, sz = m.z + m.nz * 24;
  const sc = island.sampleCoast(sx, sz);
  assert.ok(sc.riverCh > 0.5, `expected strong estuary channel at mouth sample, got riverCh=${sc.riverCh}`);
  assert.ok(sc.riverWaterY != null && sc.riverWaterY >= SEA_Y, `expected estuary water surface >= SEA_Y, got ${sc.riverWaterY}`);
  const tx = Math.floor(sx / 256), tz = Math.floor(sz / 256);
  const tile = island.buildTileData(tx, tz, 0);
  assert.ok(tile.water && tile.water.index.length > 0, 'coastal tile at river mouth should emit estuary water mesh');
  assert.ok(tile.wl, 'coastal tile at river mouth should emit water-level grid');
});
