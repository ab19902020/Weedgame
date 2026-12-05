// v1.3.3: the supercar engine bank, each car's revs fitted to its bank (no loop sped to a whine), the engine's layers;
// sirens heard only from units after you or on their way to a fire you started; a bike's single skid line
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('the supercar bank runs from idle to the top of the rev range', () => {
  const b = JSON.parse(read('src/superCues.json'));
  assert.ok(b.rpm[0] <= 1300 && b.rpm[b.rpm.length - 1] >= 7500, 'idle to 7,500+');
  for (let i = 1; i < b.rpm.length; i++) assert.ok(b.rpm[i] - b.rpm[i - 1] <= 1000, 'no wide gaps between loops');
  for (const c of ['blip', 'start', 'pops']) assert.ok(b.cues[c], c);
  const a = read('src/audio.js');
  for (const m of ['hyperw16', 'lambo', 'audir8', 'lux_tourer']) assert.match(a, new RegExp(`${m}: \\['super'`), m);
});

test("a car's redline lands just past its bank's top loop, never far beyond it", async () => {
  const src = read('src/audio.js'), m = src.match(/export const fitRpm = (.*);\n/);
  const fitRpm = eval(m[1]);
  // a 7,500 rpm car on a bank recorded to 3,800: its redline plays the top loop at most 15% over
  assert.ok(Math.abs(fitRpm(7500, 7500, 1000, 3800) - 3800 * 1.15) < 1);
  assert.ok(fitRpm(4000, 7500, 1000, 3800) < 4000);
  // a bank that goes higher than the car is left alone
  assert.equal(fitRpm(5000, 6500, 1200, 7700), 5000);
  assert.match(src, /fitRpm\(soundRpm\(rpm\), soundRpm\(red\)/);
  assert.match(read('src/carPhysics.js'), /ph\.red = P\.redline/);
});

test('the engine is layered: body, rasp, intake and overrun from the same loops', () => {
  const a = read('src/audio.js');
  for (const n of ['createWaveShaper', "hp.type = 'highpass'", 'E.rasp?.gain', 'E.intake?.gain', 'E.overrun?.gain']) assert.ok(a.includes(n), n);
});

test('sirens are heard only from units after you or headed to a fire you started', () => {
  const a = read('src/audio.js');
  assert.match(a, /if \(v\.siren && v\.loud\)/);
  assert.match(read('src/wanted.js'), /v\.siren = true; v\.loud = true;/);
  const e = read('src/emergency.js');
  assert.match(e, /c\.unit\.loud = !f\.ambient/);
  assert.match(e, /this\._ambient = true; this\.vehicleFire\(car\); this\._ambient = false/);
  assert.match(read('src/police.js'), /v\.siren = urgent; v\.loud = false;/);
});

test('a bike lays one narrow skid line', () => {
  const s = read('src/skidmarks.js');
  assert.match(s, /bike \? \[\[o - a, 0\], \[o \+ a, 0\]\]/);
  assert.match(s, /bike \? 0\.12 : 0\.21/);
});
