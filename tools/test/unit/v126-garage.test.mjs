// v1.2.6: the garage. No lift posts beside the car; the floor level with the highest ground in the plot and the car
// standing on the turntable's top (the underglow lighting the floor round it); two-tone fades laid over each car's
// own length and height and blended in OKLab from sRGB-stored colours; a signature body kit for every car, sprayed
// in its own paint; custom rim designs after the aftermarket classics, special rim finishes and a separate lip.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  custTex, registerCustomSlot, resetCustomSlots, defaultCustom, sanitizeCustom, TWO_TONE_MODES, RIM_STYLES, WHEEL_PAINTS,
  KIT_PAINTS, RIM_LIPS, CUSTOM_SLOTS, srgbBytes,
} from '../../../src/carCustom.js';
import { RIM_DESIGNS } from '../../../src/carModel.js';
import { KIT_STYLES, buildKit, signatureKit, kitName, measureKit } from '../../../src/bodyKits.js';
import { MODELS } from '../../../src/vehicles.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('the garage: no lift posts, a levelled floor, the car on the turntable, neon on the floor', () => {
  const g = read('src/garage.js');
  assert.doesNotMatch(g, /'lift'\)/, 'no 2-post lift beside the car');
  assert.match(g, /_floorLevel\(s, /);                                       // (the floor set by the whole footprint)
  assert.match(g, /T\.ground\(s\.x \+ lx \* c - lz \* sn, s\.z \+ lx \* sn \+ lz \* c/);
  assert.match(g, /v\.y = s\.y \+ TURNTABLE_TOP/);
  assert.match(g, /TURNTABLE_Z = 0\.7, TURNTABLE_TOP = 0\.085/);
  assert.match(g, /addCyl\(6\.0, 0\.05, 0, TURNTABLE_TOP - 0\.025, TURNTABLE_Z/);   // (its top is TURNTABLE_TOP)
  assert.match(g, /M\.turn\.emissiveNode = lightPool\(positionWorld\)/);   // (the underglow lights the turntable)
  assert.match(g, /'plinth'\);/);
});

test('the slot table keeps colours as sRGB bytes, with the car\'s own paint in a fourth row', () => {
  assert.equal(custTex.image.width, CUSTOM_SLOTS);
  assert.equal(custTex.image.height, 4);
  resetCustomSlots();
  const v = { paint: 0xd81e1e, custom: { ...defaultCustom(0xd81e1e), secondary: 0x121316, twoTone: 5, rimLip: 3, kitPaint: 1 } };
  const s = registerCustomSlot(v), d = custTex.image.data, px = row => Array.from(d.slice((row * CUSTOM_SLOTS + s) * 4, (row * CUSTOM_SLOTS + s) * 4 + 4));
  assert.deepEqual(px(0), [0x12, 0x13, 0x16, 5]);           // (a dark colour keeps its precision: 18, 19, 22 not 2, 2, 2)
  assert.deepEqual(px(3), [...srgbBytes(0xd81e1e), 1]);
  assert.equal(px(2)[3], 3);
  const c = read('src/carCustom.js');
  assert.match(c, /export const paintMix = /);
  assert.match(c, /mixPaint: base => paintMix\(base, secCol, twoToneMix\)/);
  assert.match(c, /const ux = halfL\.sub\(lp\.x\)\.div\(halfL\.mul\(2\)\)/);   // (the fade over the car's own length)
  assert.ok(TWO_TONE_MODES.length >= 9);
  assert.match(read('src/carModel.js'), /customBodyNodes\(custSlot, lp, normalWorld, belt, F\.w, hw, l, hs\)/);
  assert.match(read('src/carModel.js'), /const paintBase = cust\.mixPaint\(ic\)/);
  assert.match(read('src/heroCars.js'), /paintMix\(s\.paint, s\.sec\.xyz, ttMix\)/);
});

test('every car has a signature kit of its own, and kits are sprayed in the car\'s paint', () => {
  assert.equal(KIT_STYLES[5].name, 'Signature Kit');
  const fams = new Set(), names = new Set();
  for (const m of ['lambo', 'f40', 'bmwm3', 'hothatch', 'gclass', 'rangerover', 'van', 'vwt1', 'saloon']) {
    const s = signatureKit(m); fams.add(s.family); names.add(kitName(5, m));
  }
  assert.ok(fams.size >= 5 && names.size >= 5, 'the kits differ car to car');
  // a rough body to fit them to
  const pos = []; let r = 7;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 6000; i++) { const x = (rnd() - 0.5) * 4.4, z = (rnd() - 0.5) * 1.8; pos.push(x, 0.15 + rnd() * (Math.abs(x) < 1.2 ? 1.3 : 0.8), z); }
  const fit = measureKit(new Float32Array(pos), MODELS.saloon);
  const counts = new Set();
  for (const m of ['lambo', 'bmwm3', 'hothatch', 'gclass', 'van']) {
    const g = buildKit(fit, 0, 5, m);
    assert.ok(g.aero || g.body, `${m}: a kit`);
    counts.add(['aero', 'body', 'trim'].map(k => g[k]?.attributes.position.count || 0).join('/'));
  }
  assert.equal(counts.size, 5, 'five different designs');
  const v = read('src/vehicles.js');
  assert.match(v, /function kitPaintMaterial\(fit, secondary\)/);
  assert.match(v, /const base = secondary \? cu\.secCol : cu\.mixPaint\(paint\)/);
  assert.match(v, /buildKit\(fit, spoiler, kit, v\.model\)/);
  assert.equal(KIT_PAINTS[0].name, 'Body Colour');
  const sc = sanitizeCustom({ kit: 5, kitPaint: 9, rimLip: 2 });
  assert.equal(sc.kit, 5); assert.equal(sc.kitPaint, KIT_PAINTS.length - 1); assert.equal(sc.rimLip, 2);
  assert.equal(defaultCustom().kitPaint, 0);
});

test('custom rims: every design is in the table, split spokes keep their spokes, special finishes and lips', () => {
  assert.ok(RIM_STYLES.length >= 29);
  for (const r of RIM_STYLES) assert.ok(r.design < RIM_DESIGNS.length, `${r.name}: a design in the table`);
  for (const d of RIM_DESIGNS.slice(16)) {
    assert.equal(d.length, 12);
    if (d[4] > 0) assert.ok(d[4] < d[1] * Math.min(1, d[3]) * 0.6, 'a split leaves both halves of the spoke');
  }
  for (const n of ['Lattice Mesh 2-Piece', 'Race Turbofan', 'Laced Wire', 'Muscle 5-Slot', 'Stepped Lip 3-Piece', 'Concave Split 10']) assert.ok(RIM_STYLES.some(r => r.name === n), n);
  const modes = new Set(WHEEL_PAINTS.map(w => w.mode || 0));
  for (const m of [1, 2, 3, 4, 5]) assert.ok(modes.has(m), `rim finish mode ${m}`);
  assert.ok(RIM_LIPS.length >= 6);
  const w = read('src/carModel.js');
  assert.match(w, /const wSlot = floor\(wCode\.div\(1024\)\)/);
  assert.match(read('src/vehicles.js'), /\(v\.custom\?\.wheel \|\| 0\) \* 4 \+ \(v\.custom \? \(v\._cs \|\| 0\) \* 1024 : 0\)/);
  const g = read('src/garage.js');
  for (const k of ["'rimlip'", "'kitpaint'"]) assert.ok(g.includes(`key === ${k}`), k);
});
