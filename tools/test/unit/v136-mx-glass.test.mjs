// v1.3.6: scramble landings against the ground they land on, the race riders' jump speeds, a rider bumped in a race
// staying on, the Meshy cars' windows cut from a glass map, and the orange supercar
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
  // (v1.3.9: the v1.3.5 track's double, lips at line points 136 and 146: flat out it would throw riders onto the
  // flat beyond its landing)
  for (const lip of [136, 146]) {
    assert.ok(V.VMAX[lip] <= 11, `kicker ${lip} ${V.VMAX[lip]}`);
    assert.ok(flat.VMAX[lip] >= 19.9);
    // (and the riders slow for it in time: the profile before it is braked down to it)
    assert.ok(V.VMAX[lip - 4] < flat.VMAX[lip - 4]);
  }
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

test('the Meshy cars cut their windows texel by texel from a glass map, the respray leaving it be', () => {
  const meta = JSON.parse(readFileSync(new URL('../../../www/vehicles/meshycars.json', import.meta.url)));
  for (const c of meta.cars) { assert.equal(c.glassMap, true, c.name); assert.ok(c.mrtex, c.name); }
  const vs = readFileSync(new URL('../../../src/vehicles.js', import.meta.url), 'utf8');
  assert.match(vs, /keyG = maps\?\.glassMap && mr \? smoothstep\(0\.35, 0\.65, mr\.r\)/);
  assert.match(vs, /glassMap: !!c\.glassMap/);
  assert.match(vs, /const body = float\(1\)\.sub\(glass\)/);
  const bake = readFileSync(new URL('../../vehicles/meshycars_blender.py', import.meta.url), 'utf8');
  assert.match(bake, /def glass_of\(cfg, P, UVs, base, mr, fn, Hm\)/);
  assert.match(bake, /im\[\.\.\., 0\] = gm/);
});

test('the Meshy cars\' glass is in the glasshouse: none low down, none out at the mirrors', () => {
  const meta = JSON.parse(readFileSync(new URL('../../../www/vehicles/meshycars.json', import.meta.url)));
  const bin = readFileSync(new URL('../../../www/vehicles/meshycars.bin', import.meta.url));
  const L = meta.layout, part = new Uint8Array(bin.buffer, bin.byteOffset + L.part.offset, L.part.bytes);
  const pos = new Float32Array(bin.buffer.slice(bin.byteOffset + L.position.offset, bin.byteOffset + L.position.offset + L.position.bytes));
  assert.equal(L.index.type, 'u32');
  for (const c of meta.cars) {
    let g = 0;
    for (let i = c.vStart; i < c.vStart + c.vCount; i++) if (part[i] === 1) {
      g++;
      assert.ok(pos[i * 3 + 1] > c.H * 0.45, `${c.name}: glass at ${pos[i * 3 + 1]} m up`);
      assert.ok(Math.abs(pos[i * 3 + 2]) < c.W * 0.47, `${c.name}: glass out at ${pos[i * 3 + 2]} m`);
    }
    assert.ok(g > 200, `${c.name}: ${g} glass vertices`);
  }
});

test('the orange supercar is in the game: its own model, texture, engine, specs and names', async () => {
  const meta = JSON.parse(readFileSync(new URL('../../../www/vehicles/meshycars.json', import.meta.url)));
  const c = meta.cars.find(c => c.name === 'orange_super');
  assert.ok(c && c.tex === 'meshycars_orange_super.jpg' && c.far, 'baked with its own map and a far LOD');
  const m = MODELS.orange_super;
  assert.equal(m.set, 'meshycars'); assert.ok(Math.abs(m.L - c.L) < 0.05 && Math.abs(m.wb - c.wb) < 0.05);
  const { LAMP_TABLE } = await import('../../../src/lampTable.js');
  assert.ok(LAMP_TABLE.orange_super.h?.length && LAMP_TABLE.orange_super.t?.length, 'head and tail lamps');
  for (const f of ['audio.js', 'carPhysics.js', 'devMenu.js', 'phone.js', 'racing.js', 'bodyKits.js'])
    assert.ok(readFileSync(new URL(`../../../src/${f}`, import.meta.url), 'utf8').includes('orange_super'), f);
});

test('a cash truck off a job (one from the dev menu) still has its strongbox, shut and empty', () => {
  const src = readFileSync(new URL('../../../src/cashVans.js', import.meta.url), 'utf8');
  assert.match(src, /syncStrays\(\) \{/);
  assert.match(src, /sync\(dt\) \{\n {4}const G = this\.G, cam = G\.camera\.position, now = G\.time;\n {4}this\.syncStrays\(\);/);
  assert.match(src, /if \(v\.model !== 'cashtruck' \|\| mine\.has\(v\)\) continue;/);
});
