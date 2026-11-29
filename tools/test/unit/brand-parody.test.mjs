// Brand parodies (src/brandParody.js): every real chain the map names is shown under the game's own parody, in
// one place; the parodies are stable (renaming twice changes nothing), never a real name, and the shipped data
// (world/interiors.json) holds no real chain names. Signs (src/brands.js dress): each shop gets one look, always the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PARODY, parody } from '../../../src/brandParody.js';
import { fasciaBrand, siteBrand, dress } from '../../../src/brands.js';
const J = JSON.parse(fs.readFileSync(new URL('../../../www/world/interiors.json', import.meta.url)));

test('the chains become their parodies, in every form the map spells them', () => {
  const cases = { "McDonald's": "McDiddly's", 'KFC': 'Krunchy Fowl Co.', 'Tesco Express': 'Teskers Express', "Sainsbury's Local": "Spendsbury's Local",
    'Costa Drive Thru': 'Costalot Drive Thru', 'Greggs': 'Dreggs', 'M&S Simply Food': 'L&S Simply Fancy', 'BP, M4': 'Big Pump, M4', 'Esso, Church Street': 'Ozzo, Church Street',
    'Co-op Food': 'Coop-de-Ville Food', 'HSBC UK': 'HSBS', 'Think Ford': 'Think Fjord', 'Group One BMW Reading': 'Group One BWM Reading' };
  for (const [real, p] of Object.entries(cases)) assert.equal(parody(real), p, real);
});

test('local names and ordinary words are left alone', () => {
  for (const n of ['The Oracle', 'Coral Reef Waterworld', 'Heron on the Ford', 'Three Mile Cross Post Office', 'The Three Tuns', 'Déjà Vue', 'Hilton Skin Clinics',
    'Nationwide accident repair', 'True Food Community Co-op', 'Sunspar', 'Twyford', 'Oakford Social Club', 'Thames Hospice', 'Aspendos Kebab & Pizza'])
    assert.equal(parody(n), n, n);
});

test('parodies are stable, distinct and never the real name', () => {
  const seen = new Map();
  for (const [real, , to] of PARODY) {
    assert.equal(parody(to), to, `${to} is renamed again`);
    assert.notEqual(to.toLowerCase(), real.toLowerCase(), real);
    if (seen.has(to)) assert.fail(`${to} is the parody of both ${seen.get(to)} and ${real}`);
    seen.set(to, real);
  }
});

test('the shipped sites and petrol stations carry no real chain names', () => {
  for (const s of [...J.sites, ...J.fuel]) for (const k of ['name', 'brand', 'shop']) if (s[k]) assert.equal(parody(s[k]), s[k], `${s.id} ${k} ${s[k]}`);
});

test('fascias show the parody, and each shop always gets the same sign', () => {
  assert.equal(fasciaBrand("McDonald's", true).label, "McDiddly's");
  assert.equal(siteBrand('KFC', 'food', 'chicken').label, 'Krunchy Fowl Co.');
  const looks = new Set();
  for (const n of ['The Royal Oak', 'Aspendos Kebab & Pizza', 'Bean Cafe', 'Smith & Sons Barbers', 'Golden Wok', 'Corner Florist', 'The Swan Inn', 'Lahore Grill']) {
    const a = dress(fasciaBrand(n, true)), b = dress(fasciaBrand(n, true));
    assert.deepEqual([a.font, a.sign, a.tag], [b.font, b.sign, b.tag], n);
    assert.ok(a.font && a.sign, n);
    looks.add(a.font + '/' + a.sign);
  }
  assert.ok(looks.size >= 4, `${looks.size} different looks`);
});
