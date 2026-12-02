import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { IslandModel, SEA_Y } from '../../../src/island.js';
import { clipToIsland, seaPoints } from '../../../src/coastClip.js';
import { Network } from '../../../src/network.js';
import { decode, inflate } from '../../../src/data.js';
import { manifest } from './world.mjs';
import { soundRpm, rateFor, engineCutoff } from '../../../src/engineVoice.js';
import {
  TUNE_UPGRADES, PLATE_STYLES, formatPlateText,
  defaultCustom, sanitizeCustom, defaultTune, sanitizeTune,
} from '../../../src/carCustom.js';
import { params, carRatings } from '../../../src/carPhysics.js';
import { Garage } from '../../../src/garage.js';

test('v0.77 coastal beaches never dip below SEA_Y inland and offshore seabed stays submerged', () => {
  const ce = JSON.parse(fs.readFileSync('www/world/coast_edges.json', 'utf8'));
  const island = new IslandModel(manifest(), ce);
  let beachSamples = 0, seaSamples = 0;
  // Scan coastal tiles around the perimeter of Green County Island
  for (let gx = -56; gx <= 56; gx += 1) {
    for (let gz = -44; gz <= 44; gz += 1) {
      const x = gx * 256, z = gz * 256;
      const s = island.sampleCoast(x, z);
      if (!s || s.riverCh > 0.2) continue;
      if (s.u >= 0.35 && s.u < 0.99) {
        assert.ok(s.y >= SEA_Y + 0.1, `Beach at (${x},${z}) u=${s.u.toFixed(3)} dipped below sea: ${s.y} < ${SEA_Y}`);
        beachSamples++;
      } else if (s.u > 1.03 && s.u < 1.35) {
        assert.ok(s.y < SEA_Y - 0.1, `Seabed at (${x},${z}) u=${s.u.toFixed(3)} rose above sea: ${s.y} >= ${SEA_Y}`);
        seaSamples++;
      }
    }
  }
  assert.ok(beachSamples >= 40 && seaSamples >= 40, `Expected coastal samples, got beach=${beachSamples}, sea=${seaSamples}`);
});

test('v0.77 clipToIsland prunes dangling short coastal road stubs and leaves zero sea points', async () => {
  const raw = fs.readFileSync('www/world/network.bin');
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  let c; try { c = decode(ab); } catch { c = decode(await inflate(ab)); }
  const net = new Network(c);
  const ce = JSON.parse(fs.readFileSync('www/world/coast_edges.json', 'utf8'));
  const island = new IslandModel(manifest(), ce);
  const stats = clipToIsland(net, island);
  assert.ok(stats.removed + stats.trimmed > 0, 'clipToIsland must remove or trim coastal overhanging edges');
  assert.equal(typeof stats.prunedStubs, 'number', 'clipToIsland must report prunedStubs count');
  assert.equal(seaPoints(net, island, 0), 0, 'Zero road points may remain over the sea after clipping');
});

test('v0.77 engine pitch rateFor climbs smoothly all the way to redline without early flatlining', () => {
  assert.ok(soundRpm(7500) > soundRpm(5000), 'soundRpm must climb with revs');
  // Sports car with pf = 1.5 (e.g. 911 / M3) on a 3400 rpm top loop
  const r2000 = rateFor(soundRpm(2000), 3400, 1.5);
  const r4500 = rateFor(soundRpm(4500), 3400, 1.5);
  const r7500 = rateFor(soundRpm(7500), 3400, 1.5);
  assert.ok(r4500 > r2000 + 0.25, `Expected clear rise from 2k to 4.5k rpm: ${r2000} -> ${r4500}`);
  assert.ok(r7500 > r4500 + 0.08, `Engine must NOT flatline at 1.45x before redline: ${r4500} -> ${r7500}`);
  assert.ok(r7500 < 2.1, `Top playback rate must remain musical (< 2.1x): ${r7500}`);
  assert.ok(engineCutoff(1, 7000, 1) > engineCutoff(0, 1000, 1));
});

test('v0.77 calibrated audio mix buses, exhaust warmth filter, and Settings menu volume controls', () => {
  const audioSrc = fs.readFileSync('src/audio.js', 'utf8');
  for (const sym of ['DEFAULT_AUDIO_MIX', 'setMix(', 'this.engineBus', 'this.sfxBus', "warm.type = 'lowshelf'", 'pv.tune.exhaust']) {
    assert.ok(audioSrc.includes(sym), `src/audio.js must contain ${sym}`);
  }
  const radioSrc = fs.readFileSync('src/radio.js', 'utf8');
  assert.ok(radioSrc.includes('setExternalVolume('), 'src/radio.js must expose setExternalVolume');

  const menuSrc = fs.readFileSync('src/gameMenu.js', 'utf8');
  for (const k of ['volMaster', 'volEngine', 'volSfx', 'volRadio']) {
    assert.ok(menuSrc.includes(k), `gameMenu.js must expose ${k}`);
  }
});

test('v0.77 Tyres 5-stage upgrade boosts grip/braking/ratings and Custom UK Number Plates sanitize cleanly', () => {
  assert.ok(TUNE_UPGRADES.some(u => u.key === 'tyres'), 'TUNE_UPGRADES must include tyres');
  assert.equal(PLATE_STYLES.length, 5);
  assert.equal(formatPlateText('  gc 24 pro!!  '), 'GC 24 PR');
  assert.equal(formatPlateText('boss 911'), 'BOSS 911');

  const dc = defaultCustom(0xff0000);
  assert.equal(dc.plateText, '');
  assert.equal(dc.plateStyle, 0);
  const sc = sanitizeCustom({ paint: 0x112233, plateText: 'v8 king!', plateStyle: 3 });
  assert.equal(sc.plateText, 'V8 KING');
  assert.equal(sc.plateStyle, 3);

  const st = sanitizeTune({ ...defaultTune(), tyres: 5 });
  assert.equal(st.tyres, 5);
  const pStock = params('saloon', null);
  const pSlick = params('saloon', st);
  assert.ok(pSlick.mu > pStock.mu * 1.25, 'Stage 5 Race Slicks must significantly boost tyre grip mu');
  assert.ok(pSlick.brakeMult > pStock.brakeMult, 'Stage 5 Race Slicks must improve braking');
  const rStock = carRatings('saloon', null);
  const rSlick = carRatings('saloon', st);
  assert.ok(rSlick.handling > rStock.handling, 'Tyres upgrade must raise Handling rating');
  assert.ok(rSlick.braking > rStock.braking, 'Tyres upgrade must raise Braking rating');
});

test('v0.77 Garage has animated drive-in roller shutter door and unobstructed bottom-dock UI', () => {
  const garageSrc = fs.readFileSync('src/garage.js', 'utf8');
  assert.ok(garageSrc.includes('gc-garage-dock'), 'Garage must use unobstructed bottom slim dock');
  assert.ok(garageSrc.includes('g.userData.shutter'), 'Garage bay must include animated roller shutter');
  assert.ok(garageSrc.includes('PLATE_STYLES'), 'Garage UI must support custom UK number plates');
  assert.ok(!garageSrc.includes('width:min(380px,48vw)'), 'Old 48% right-hand covering drawer must be removed');

  // Verify animated shutter mesh exists on built bay
  const fakeG = { net: null, scene: { add() {} } };
  const gr = new Garage(fakeG);
  const bay = gr._buildBayMesh(gr.sites[0]);
  assert.ok(bay.userData.shutter, 'Built garage bay must have animated shutter mesh');
  assert.equal(bay.userData.openAmt, 0);
});
