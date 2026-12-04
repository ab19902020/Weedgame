// v1.2.5: audio. Every weapon fires its own real recordings (several takes, from the gun bank), cut to start on the
// bang so the report lands on the muzzle flash; the performance cars, the vans and the 4x4s each have an engine bank
// of their own; automatic fire keeps the gun's exact rate; the gear change, the turbo and the casings are heard when
// they happen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WEAPONS, shotInterval } from '../../../src/weaponsData.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const json = f => JSON.parse(read(f));

test('every firearm plays its own takes from the gun bank', () => {
  const cues = json('src/gunCues.json');
  assert.ok(fs.statSync(path.join(root, 'www/sfx/gunbank.ogg')).size > 100000);
  const used = new Set();
  for (const w of WEAPONS) {
    if (w.melee || w.throwable) continue;
    assert.ok(cues[w.fire.sample], `${w.key} fires ${w.fire.sample}, a cue in the bank`);
    used.add(w.fire.sample);
  }
  assert.ok(used.size >= 9, 'the guns no longer share three recordings');
  for (const [k, takes] of Object.entries(cues)) {
    assert.ok(takes.length >= 2, `${k}: more than one take, so shots don't repeat`);
    for (const [start, len] of takes) assert.ok(start >= 0 && len > 0.1 && len < 4, `${k}: a sensible take`);
  }
  for (const k of ['brass', 'shell', 'ricochet', 'hitMetal', 'akIn']) assert.ok(cues[k], k);
});

test('the bank is cut right on each transient (no dead air before the bang)', () => {
  const src = read('tools/audio/build_guns.py');
  assert.match(src, /pk \* 0\.25/);           // (the first sample over a quarter of the take's peak)
  assert.match(src, /0\.0015 \* SR/);          // (1.5 ms of lead-in)
});

test('automatic fire keeps its exact rate and lays its reports out on the audio clock', () => {
  const c = read('src/combat.js');
  assert.match(c, /s\.fireT = \(going \? s\.fireT : 0\) \+ iv/);
  assert.match(c, /s\.when = going \? s\.lastShotT \+ iv : 0/);
  assert.match(c, /w\.automatic \? 'gun' \+ i : null/);            // (the next round cuts the last one's tail back)
  // (the rate: 960 rounds a minute is 62.5 ms)
  const uzi = WEAPONS.find(w => w.key === 'uzi');
  assert.ok(Math.abs(shotInterval(uzi) - 0.0625) < 1e-9);
  // a casing rings as it lands, and far-off shots lose their crack
  assert.match(read('src/fx.js'), /G\.combat\?\.tink\?\.\(/);
  assert.match(c, /20000 \/ \(1 \+ \(d - 18\) \/ 22\)/);
});

test('the performance cars and the diesels have engine banks of their own', () => {
  const a = read('src/audio.js');
  for (const [model, bank] of [['lambo', 'super'], ['bentley', 'v12'], ['f40', 'ferrari'], ['audir8', 'super'], ['bmwm3', 'turbo'], ['audittrs', 'turbo'], ['van', 'tdi'], ['pickup', 'tdi'], ['ambulance', 'tdi']])
    assert.match(a, new RegExp(`${model}: \\['${bank}'`), `${model} on ${bank}`);
  for (const f of ['turbo', 'ferrari', 'v12', 'diesel', 'super']) {
    const b = json(`src/${f}Cues.json`);
    assert.ok(fs.statSync(path.join(root, `www/sfx/${f}.ogg`)).size > 30000, f);
    assert.ok(b.rpm.length >= 6, `${f}: enough rpm points`);
    for (let i = 1; i < b.rpm.length; i++) assert.ok(b.rpm[i] > b.rpm[i - 1], `${f}: rpm points climb`);
    for (const r of b.rpm) assert.ok(b.cues['r' + r], `${f}: a loop at ${r}`);
    assert.ok(b.cues.blip, `${f}: a blip of the throttle`);
  }
  for (const p of ['bov', 'shift', 'shift2']) assert.ok(fs.existsSync(path.join(root, `www/sfx/pack/${p}.ogg`)), p);
});

test('the gear change is heard in step with the gearbox', () => {
  const a = read('src/audio.js');
  assert.match(a, /const cut = ph\.shiftT > 0/);                    // (the ignition cut while the gearbox shifts)
  assert.match(a, /'shift' : 'shift2'/);                            // (the lever, from inside)
  assert.match(a, /this\.packShot\('bov'/);                         // (the turbo's dump valve)
  assert.match(a, /engineShot\(kind, 'blip', 0\.22\)/);             // (a rev-matching blip on a downshift)
});
