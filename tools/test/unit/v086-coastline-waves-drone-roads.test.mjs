import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { IslandModel, SEA_Y } from '../../../src/island.js';

test('v0.86: IslandModel has 3-tile coastal ring and smooth zero-dropoff slope at the land border', () => {
  const manifest = { tiles: ['0_0'] };
  const edges = { '0_0': { n: [68, 68, 68, 68, 68, 68, 68, 68, 68], s: [32, 32, 32, 32, 32, 32, 32, 32, 32], e: [50, 50, 50, 50, 50, 50, 50, 50, 50], w: [40, 40, 40, 40, 40, 40, 40, 40, 40] } };
  const island = new IslandModel(manifest, { seaY: SEA_Y, stepM: 32, edges });
  // 3-tile coastal ring reaches tile 0_-3
  assert.equal(island.isCoastTile('0_-3'), true);
  // Check slope right across the tall 68 m northern boundary (z = 0 -> z = -12 m): must NOT plunge like a cliff!
  const y0 = island.sampleCoast(128, -1).y;
  const y12 = island.sampleCoast(128, -12).y;
  assert.ok(Math.abs(y0 - 68) < 1.5, `Expected y near 68 m at border, got ${y0}`);
  assert.ok(y0 - y12 < 3.0, `Coastline dropped too steeply right at land edge: ${y0.toFixed(2)} -> ${y12.toFixed(2)}`);
  // Far offshore (z = -620 m) must sit cleanly underwater below SEA_Y
  const ySea = island.sampleCoast(128, -620).y;
  assert.ok(ySea < SEA_Y - 1.0, `Expected seabed below SEA_Y, got ${ySea}`);
});

test('v0.86: IslandOcean uses radially-warped 3D vertex waves and follows the camera/drone', () => {
  const islandSrc = fs.readFileSync('src/island.js', 'utf8');
  const appSrc = fs.readFileSync('src/app.js', 'utf8');
  assert.match(islandSrc, /m\.positionNode\s*=\s*vec3\(positionLocal\.x,\s*positionLocal\.y\.add\(waveY\)/);
  assert.match(islandSrc, /const SEG = 192,\s*HALF = 34000/);   // (v1.4.9: 192, 2 m squares round the camera for the surf)
  assert.match(islandSrc, /update\(camPos[,)]/);
  assert.match(appSrc, /G\.ocean\?\.update\?\.\(G\.camera\.position[,)]/);
});

test('v0.86: DroneSky omits farmland skirt in island mode and sinks offshore farTerrain below SEA_Y', () => {
  const droneSkySrc = fs.readFileSync('src/droneSky.js', 'utf8');
  assert.match(droneSkySrc, /if \(!island\) this\.far\.add\(this\.skirt\(meta, hb\)\)/);
  assert.match(droneSkySrc, /island\.isCoastTile\(key\)\s*\?\s*\(island\.sampleCoast\(wx, wz\)\.y - 0\.8\)\s*:\s*\(seaY - 10\.0\)/);
});

test('v0.86: roadProfile tightens vertical grade envelopes and extends bridge approach slabs', () => {
  const rpSrc = fs.readFileSync('src/roadProfile.js', 'utf8');
  assert.match(rpSrc, /motorway:\s*0\.036/);
  assert.match(rpSrc, /d <= 8 \|\| ynew\[k\] - g0\[k\] > 0\.35/);
});
