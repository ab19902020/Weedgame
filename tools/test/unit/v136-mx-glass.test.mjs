// v1.3.6: scramble landings against the ground they land on, the race riders' jump speeds, a rider bumped in a race
// staying on, and the Meshy cars' glass keyed from their textures
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mxLanding, MX_LAND, mxImpact } from '../../../src/mxMotion.js';
import { prepare, mxJumpSpeeds } from '../../../src/racing.js';
import { motoVenue } from '../../../src/motoPlots.js';
import { MODELS } from '../../../src/vehicles.js';

test('a landing on a slope falling away is softer than the same fall onto the flat', () => {
  assert.equal(mxLanding(-8, 0), 8);
  assert.ok(mxLanding(-8, -5) < 4.5);
  assert.equal(mxLanding(-8, 3), 8);                 // (into a rising face: no softer)
  assert.ok(mxLanding(-10, 0) > MX_LAND);            // (a big flat landing still throws the rider)
  assert.ok(mxLanding(-10, -6) < MX_LAND);
});

test('a hard crash still throws the rider off; a scrape does not', () => {
  const v = { model: 'dirtbike', x: 0, z: 0, y: 0, heading: 0, sp: 10, ph: { vx: 10, vz: 0, w: 0 } };
  assert.equal(mxImpact(v, 5), false);
  assert.equal(mxImpact(v, 9), true);
  assert.ok(v._mx.crash > 0);
});

test('race riders take Winnersh\'s kicker at a speed that lands on its far side', () => {
  const J = JSON.parse(readFileSync(new URL('../../../www/world/moto/winnersh.json', import.meta.url)));
  const ci = (J.off.length - 1) >> 1;
  const V = prepare(motoVenue('winnersh', i => J.y0 + J.y[i][ci] / 100));
  const flat = prepare(motoVenue('winnersh'));
  // (the lip at line point 140: flat out it threw riders onto the flat beyond its landing)
  assert.ok(V.VMAX[140] <= 10, `kicker ${V.VMAX[140]}`);
  assert.ok(flat.VMAX[140] >= 19.9);
  // (and the riders slow for it in time: the profile before it is braked down to it)
  assert.ok(V.VMAX[135] < flat.VMAX[135]);
  // (a flat track's line is left as it is)
  const n = 20, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), S = new Float32Array(n), VM = new Float32Array(n).fill(20);
  for (let i = 0; i < n; i++) { X[i] = i * 2; S[i] = i * 2; }
  mxJumpSpeeds(n, X, Y, Z, S, VM, false);
  assert.ok(VM.every(v => v === 20));
});

test('a bump from another rider in a race counts for less towards coming off than a wall', () => {
  const src = readFileSync(new URL('../../../src/carPhysics.js', import.meta.url), 'utf8');
  assert.match(src, /const bikeK = v\.model === 'dirtbike' \? \(\(o\.racer \|\| o\.player\) && \(v\.racer \|\| v\.player\) && this\.G\.racing\?\.race \? 0\.55 : 0\.75\) : 1;/);
  assert.match(src, /worst = Math\.max\(worst, -vn \* bikeK\)/);
});

test('the Meshy cars draw their glass from their textures, the respray leaving it be', () => {
  for (const k of ['hyperw16', 'lux_saloon', 'lux_tourer']) assert.equal(MODELS[k].texGlass, true, k);
  const vs = readFileSync(new URL('../../../src/vehicles.js', import.meta.url), 'utf8');
  assert.match(vs, /keyG = def\?\.texGlass \?/);
  assert.match(vs, /const body = float\(1\)\.sub\(glass\)/);
  const bake = readFileSync(new URL('../../vehicles/bake-sport-cars.py', import.meta.url), 'utf8');
  assert.match(bake, /def key_paint\(img, lo, hi, key, keep=None\)/);
});

test('the Meshy cars\' atlas has its windows keyed (the bake ran with the glass)', async () => {
  const meta = JSON.parse(readFileSync(new URL('../../../www/vehicles/meshycars.json', import.meta.url)));
  const bin = readFileSync(new URL('../../../www/vehicles/meshycars.bin', import.meta.url));
  const L = meta.layout.part, part = new Uint8Array(bin.buffer, bin.byteOffset + L.offset, L.bytes);
  for (const c of meta.cars) {
    let g = 0; for (let i = c.vStart; i < c.vStart + c.vCount; i++) if (part[i] === 1) g++;
    assert.ok(g > 20, `${c.name}: ${g} glass vertices`);
  }
});
