// v1.3.3: every baked car's lamps from the lamp table (tools/vehicles/lamp-table.py), lens by lens
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAMP_TABLE } from '../../../src/lampTable.js';
import { lampsOf } from '../../../src/carLights.js';
import { MODELS } from '../../../src/vehicles.js';

const cars = Object.keys(LAMP_TABLE);

test('every baked car, the new ones too, has headlamps and tail lamps in the table', () => {
  for (const n of ['hyperw16', 'lux_saloon', 'lux_tourer', 'mercedeseqc', 'porsche911', 'audir8', 'bentley', 'sedan']) assert.ok(cars.includes(n), n);
  for (const n of cars) {
    const T = LAMP_TABLE[n];
    assert.ok(T.h?.length, `${n} headlamps`); assert.ok(T.t?.length || T.s?.length, `${n} tail lamps`);
    for (const r of T.h) assert.ok(r[0] > 0, `${n} headlamp at the front`);
    for (const r of T.t || []) assert.ok(r[0] < 0, `${n} tail lamp at the back`);
  }
});

test('a light bar is lit along its length, with no separate brake lamps at its corners', () => {
  for (const n of ['hyperw16', 'porsche911', 'mercedeseqc']) {
    const L = lampsOf(n, MODELS[n] || {});
    assert.equal(L.tab, true);
    const bar = LAMP_TABLE[n].t.find(r => r[7] < 0);
    assert.ok(bar, `${n} has a bar across the back`);
    const zs = L.tail.map(p => p[2]);
    assert.ok(Math.max(...zs) > bar[8] * 0.8 && Math.min(...zs) < -bar[8] * 0.8, `${n} glows reach the bar's ends`);
    // every tail glow sits on one of the car's own tail lenses (within its box)
    for (const p of L.tail) assert.ok(LAMP_TABLE[n].t.some(r => p[0] >= r[3] - 0.03 && p[0] <= r[4] + 0.03 && p[1] >= r[5] - 0.03 && p[1] <= r[6] + 0.03 && Math.abs(p[2]) <= Math.max(Math.abs(r[7]), r[8]) + 0.03), `${n} glow off its lenses`);
  }
});

test('the middle of a light bar is not taken for a high-level stop lamp; a real one is', () => {
  assert.ok(!LAMP_TABLE.mercedeseqc.s && !LAMP_TABLE.hyperw16.s);
  for (const n of ['bmwx3', 'jaguargt2', 'renegade']) assert.ok(LAMP_TABLE[n].s?.length, n);
});

test("the saloon's chrome grille isn't a headlamp", () => {
  for (const r of LAMP_TABLE.lux_saloon.h) assert.ok(r[7] > 0.3, 'headlamps either side, not across the middle');
});

test('the car shader lights reversing lamps, indicators and the stop lamp by colour', () => {
  const src = readFileSync(new URL('../../../src/vehicles.js', import.meta.url), 'utf8');
  for (const k of ['revLamp', 'indLamp', 'stopLamp', 'bit(16)']) assert.ok(src.includes(k), k);
});
