// Whole-map roads, side pavements, kerbs, bridges, and tyre/foot contact regression tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { decode, inflate } from '../../../src/data.js';
import { Network, F_BRIDGE, F_TUNNEL, F_DRIVE } from '../../../src/network.js';
import { repairGaps, alignRoads } from '../../../src/roadProfile.js';
import { cleanSignals, motorwayLayout, kerbBusStops, applyStops, barriers, applyWidths } from '../../../src/roadDetail.js';
import { chooseSurface, buildSurfaceIndex, seatVehiclePose } from '../../../src/drivingSurface.js';
import { CarDynamics, params } from '../../../src/carPhysics.js';
import { MODELS } from '../../../src/vehicles.js';
import { Tiles } from '../../../src/tiles.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('chooseSurface selects uppermost overlapping surface on the same driving level without climbing flyovers', () => {
  // Overlapping approach slab (42.18) over older road polygon (41.84) at ref=41.90
  assert.equal(chooseSurface(41.5, [41.84, 42.18], 41.90), 42.18);
  // Same-level kerb lip (50.17) over road (50.05) at ref=50.05
  assert.equal(chooseSurface(49.8, [50.05, 50.17], 50.05), 50.17);
  // Multi-level overpass 5.5 m above stays separate from ground level
  assert.equal(chooseSurface(40.0, [40.05, 45.55], 40.05), 40.05);
  assert.equal(chooseSurface(40.0, [40.05, 45.55], 45.55), 45.55);
});

test('CarDynamics.finish matches Three.js Euler(roll, -heading, pitch, YXZ) on cross-slopes and fast hills', () => {
  // Sloped ground: y(x, z) = 50 + 0.12*x - 0.16*z  (uphill in +X, higher on left -Z, lower on right +Z)
  const planeY = (x, z) => 50 + 0.12 * x - 0.16 * z;
  const mockTiles = { vehicleGround: (x, z) => planeY(x, z), ground: (x, z) => planeY(x, z) };
  const dyn = new CarDynamics({ tiles: mockTiles });
  const def = MODELS.saloon;
  const v = { id: 't', model: 'saloon', def, x: 0, y: 50, z: 0, heading: 0, pitch: 0, roll: 0, sp: 25, v: 25 };
  const P = params('saloon');
  const ph = { vx: 25, vz: 0, w: 0, steer: 0, hb: false, rpm: 3000, gear: 3, scrape: 0, fallV: 0, sinkV: 0, groundGrade: 0 };

  // Settle on the sloped plane
  for (let i = 0; i < 12; i++) dyn.finish(v, ph, P, 0.05);

  const e = new THREE.Euler(v.roll, -v.heading, v.pitch, 'YXZ');
  const q = new THREE.Quaternion().setFromEuler(e);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(v.x, v.y, v.z), q, new THREE.Vector3(1, 1, 1));
  const a = P.wb / 2, w = P.d.track ? P.d.track / 2 + 0.04 : P.W / 2 - 0.105, o = P.d.wx || 0;
  for (const [label, wx, wz] of [['FL', a + o, -w], ['FR', a + o, w], ['RL', -a + o, -w], ['RR', -a + o, w]]) {
    const wp = new THREE.Vector3(wx, 0, wz).applyMatrix4(m);
    const err = Math.abs(wp.y - planeY(wp.x, wp.z));
    assert.ok(err < 0.015, `${label} tyre diverged from sloped plane by ${(err * 100).toFixed(1)} cm (roll=${(v.roll * 57.3).toFixed(1)}°)`);
  }

  // Advance fast uphill (25 m/s over dt=1/60 s -> +0.417 m forward -> +5 cm climb): tyre must not sink underground
  v.x += 25 * (1 / 60);
  dyn.finish(v, ph, P, 1 / 60);
  const m2 = new THREE.Matrix4().compose(new THREE.Vector3(v.x, v.y, v.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(v.roll, -v.heading, v.pitch, 'YXZ')), new THREE.Vector3(1, 1, 1));
  for (const [label, wx, wz] of [['FL', a + o, -w], ['FR', a + o, w], ['RL', -a + o, -w], ['RR', -a + o, w]]) {
    const wp = new THREE.Vector3(wx, 0, wz).applyMatrix4(m2);
    const diff = wp.y - planeY(wp.x, wp.z);
    assert.ok(diff >= -0.015, `${label} tyre sank ${(-diff * 100).toFixed(1)} cm while climbing uphill at 25 m/s`);
  }
});

test('seatVehiclePose seats parked vehicles flush across all four tyres on cambered hills', () => {
  const planeY = (x, z) => 60 - 0.10 * x + 0.12 * z;
  const mockTiles = { vehicleGround: (x, z) => planeY(x, z), ground: (x, z) => planeY(x, z) };
  const def = MODELS.rangerover;
  const v = { x: 12, y: 0, z: -8, heading: 0.7, def };
  assert.equal(seatVehiclePose(mockTiles, v, def), true);

  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(v.x, v.y, v.z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(v.roll, -v.heading, v.pitch, 'YXZ')),
    new THREE.Vector3(1, 1, 1),
  );
  const a = def.wb / 2, w = def.track ? def.track / 2 + 0.04 : def.W / 2 - 0.105, o = def.wx || 0;
  for (const [label, wx, wz] of [['FL', a + o, -w], ['FR', a + o, w], ['RL', -a + o, -w], ['RR', -a + o, w]]) {
    const wp = new THREE.Vector3(wx, 0, wz).applyMatrix4(m);
    const err = Math.abs(wp.y - planeY(wp.x, wp.z));
    assert.ok(err < 0.01, `parked ${label} tyre error ${(err * 100).toFixed(1)} cm`);
  }
});

test('Tiles.vehicleGround avoids the -0.25 m hard-landcover sunk-terrain trap and Tiles.ground tracks LOD0 pavements without climbing flyovers', () => {
  const n = 65;
  const heights = new Float32Array(n * n).fill(40);
  const pos = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = (j * n + i) * 3;
    pos[k] = i * 4;
    pos[k + 1] = 39.75; // sunk by -0.25 m under hard landcover
    pos[k + 2] = j * 4;
  }
  const lc = new Uint8Array(128 * 128).fill(1); // road landcover
  // Road triangle covers x in [10, 20], z in [10, 20] at y=40.05; pavement at x in [20.2, 24], z in [10, 20] at y=40.42 (road-aligned)
  const gPos = new Float32Array([
    10, 40.05, 10,  20, 40.05, 10,  20, 40.05, 20,
    10, 40.05, 10,  20, 40.05, 20,  10, 40.05, 20,
    20.2, 40.42, 10,  24, 40.42, 10,  24, 40.42, 20,
    20.2, 40.42, 10,  24, 40.42, 20,  20.2, 40.42, 20,
  ]);
  const gExtra = new Float32Array([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]);
  const data = { ox: 0, oz: 0, heights, lc, terrain: { position: pos }, ground: { position: gPos, extra: gExtra } };
  const tile = { key: '0_0', ix: 0, iz: 0, lod: 0, data, driveSurface: buildSurfaceIndex(data) };
  const byNum = new Map([[0, tile]]);
  const mockTiles = {
    byNum,
    net: { decks: (x, z, out) => { out.length = 0; if (x >= 20 && x <= 24) out.push(46.5); return out; } },
    tileAt: Tiles.prototype.tileAt,
    terrain: Tiles.prototype.terrain,
    landcover: Tiles.prototype.landcover,
    vehicleGround: Tiles.prototype.vehicleGround,
    ground: Tiles.prototype.ground,
  };
  // Wheel right in the 20 cm gutter seam at x=20.1, z=15 must NOT plunge to 39.75!
  const seamY = mockTiles.vehicleGround(20.1, 15, 40.05);
  assert.ok(seamY >= 40.04, `Expected seam wheel >= 40.04 m, got ${seamY}`);
  // Wheel on bare hard landcover far from any polygon must NOT fall to -0.25 m sunk mesh 39.75
  const bareY = mockTiles.vehicleGround(100, 100, 40.05);
  assert.ok(bareY >= 40.0, `Expected bare hard-landcover wheel >= 40.00 m, got ${bareY}`);
  // Pedestrian ground() on aligned pavement at x=22, z=15 returns exact 40.42 (and does NOT jump onto 46.5 flyover!)
  assert.ok(Math.abs(mockTiles.ground(22, 15) - 40.42) < 0.005);
  assert.ok(Math.abs(mockTiles.ground(22, 15, 40.6) - 40.42) < 0.005);
  // Pedestrian already on the 46.5 flyover stays on the 46.5 flyover
  assert.ok(Math.abs(mockTiles.ground(22, 15, 46.5) - 46.5) < 0.005);
});

test('merged split bridges share one elevation profile and drivable tunnel portals have no vertical cliff', async () => {
  const raw = fs.readFileSync(path.join(root, 'www/world/network.bin'));
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  let c;
  try { c = decode(ab); } catch { c = decode(await inflate(ab)); }
  const added = repairGaps(c);
  cleanSignals(c);
  const net = new Network(c);
  net.addedBridges = added;
  const rail = JSON.parse(fs.readFileSync(path.join(root, 'www/world/rail.json'), 'utf8'));
  alignRoads(net, rail);
  motorwayLayout(net); kerbBusStops(net);
  applyStops(net, JSON.parse(fs.readFileSync(path.join(root, 'www/world/stops.json'), 'utf8')));
  barriers(net);
  if (fs.existsSync(path.join(root, 'www/world/widths.json'))) {
    applyWidths(net, JSON.parse(fs.readFileSync(path.join(root, 'www/world/widths.json'), 'utf8')));
  }

  // 1. Every merged split-bridge pair (e.g. A4 Shepherd's Hill) has matching elevations along both carriageways
  assert.ok(net.mergedBridges.length > 0, 'merged split bridges present');
  for (const m of net.mergedBridges) {
    const sa = net.pstart[m.a], ca = net.pcount[m.a], sb = net.pstart[m.b], cb = net.pcount[m.b];
    const ya0 = net.pts[sa * 3 + 1], ya1 = net.pts[(sa + ca - 1) * 3 + 1];
    const yb0 = net.pts[sb * 3 + 1], yb1 = net.pts[(sb + cb - 1) * 3 + 1];
    const errSame = Math.max(Math.abs(ya0 - yb0), Math.abs(ya1 - yb1));
    const errFlip = Math.max(Math.abs(ya0 - yb1), Math.abs(ya1 - yb0));
    assert.ok(Math.min(errSame, errFlip) < 0.02, `merged bridge ${m.a}/${m.b} diverged by ${Math.min(errSame, errFlip).toFixed(3)} m`);
  }

  // 2. No drivable tunnel portal has a vertical step > 0.15 m against its non-tunnel approach road
  const inc = Array.from({ length: net.nNodes }, () => []);
  for (let e = 0; e < net.nEdges; e++) { inc[net.ea[e]].push(e); if (net.eb[e] !== net.ea[e]) inc[net.eb[e]].push(e); }
  let checkedPortals = 0;
  for (let e = 0; e < net.nEdges; e++) {
    if (!(net.flags[e] & F_TUNNEL) || !(net.flags[e] & F_DRIVE)) continue;
    for (const [nodeId, k] of [[net.ea[e], net.pstart[e]], [net.eb[e], net.pstart[e] + net.pcount[e] - 1]]) {
      const yTun = net.pts[k * 3 + 1];
      for (const e2 of inc[nodeId]) {
        if (e2 === e || (net.flags[e2] & F_TUNNEL) || !(net.flags[e2] & F_DRIVE)) continue;
        const k2 = net.ea[e2] === nodeId ? net.pstart[e2] : net.pstart[e2] + net.pcount[e2] - 1;
        const step = Math.abs(net.pts[k2 * 3 + 1] - yTun);
        checkedPortals++;
        assert.ok(step < 0.15, `tunnel portal node ${nodeId} (edge ${e} vs ${e2}) has ${step.toFixed(2)} m step`);
      }
    }
  }
  assert.ok(checkedPortals > 0, 'checked drivable tunnel portals');
});

test('signals.js does not double-add +0.17 m on top of tiles.ground() and traffic.js wires tiles', () => {
  const sigSrc = fs.readFileSync(path.join(root, 'src/signals.js'), 'utf8');
  assert.doesNotMatch(sigSrc, /h\.gy\s*=\s*gy\s*\+\s*0\.17/, 'traffic lights must not double-add +0.17 m');
  assert.doesNotMatch(sigSrc, /z\.y\s*=\s*gy\s*\+\s*0\.17/, 'Belisha beacons must not double-add +0.17 m');
  const appSrc = fs.readFileSync(path.join(root, 'src/app.js'), 'utf8');
  assert.match(appSrc, /G\.traffic\.tiles\s*=\s*G\.tiles/, 'app.js must wire G.tiles into G.traffic');
});
