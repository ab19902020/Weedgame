// The developer menu (src/devMenu.js): every vehicle in the game is in it (each once, under a group, by a proper
// name: the racing cars and any added later), and everything TechZone sells can be given from it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODELS } from '../../../src/vehicles.js';
import { vehicleGroups, vehicleName, VEHICLE_GROUPS, modelled } from '../../../src/devMenu.js';
import { CATALOGUE, CATEGORIES } from '../../../src/techCatalogue.js';

test('every modelled vehicle is listed once, by name, with the racing cars first; none built in code', () => {
  const seen = vehicleGroups().flatMap(g => g[1]);
  assert.deepEqual([...seen].sort(), Object.keys(MODELS).filter(modelled).sort(), 'all the modelled ones, nothing else');
  for (const m of ['f40', 'lambo', 'porsche911', 'rangerover', 'dirtbike', 'bmx']) assert.ok(seen.includes(m), m);
  for (const m of ['hatch', 'saloon', 'sports', 'evsaloon', 'kart', 'maseratigt']) assert.ok(!seen.includes(m), m + ' (code-built or retired) left out');
  assert.equal(new Set(seen).size, seen.length, 'none twice');
  for (const m of seen) assert.ok(vehicleName(m) && vehicleName(m) !== m || /^[A-Z]/.test(vehicleName(m)), m + ' has a name');
  const names = seen.map(vehicleName);
  assert.equal(new Set(names).size, names.length, 'no two vehicles share a name');
  assert.equal(VEHICLE_GROUPS[0][0], 'Racing & sports cars');
  for (const m of ['f40', 'lambo', 'porsche911', 'audittrs', 'jaguargt2', 'bmwm3']) assert.ok(VEHICLE_GROUPS[0][1].includes(m), m + ' with the racing cars');
});
test('a modelled vehicle added later turns up under Other', () => {
  MODELS.testcar = { L: 4, W: 1.8, H: 1.4, wb: 2.5, wr: 0.3, prof: 'hatch', max: 2, mass: 1200, pack: 'testcar' };
  try { const g = vehicleGroups().find(g => g[0] === 'Other'); assert.ok(g && g[1].includes('testcar')); assert.equal(vehicleName('testcar'), 'Testcar'); }
  finally { delete MODELS.testcar; }
});
test('every TechZone item is in a category the menu lists', () => {
  for (const it of CATALOGUE) assert.ok(CATEGORIES.includes(it.cat), it.id);
  assert.ok(CATALOGUE.some(i => i.fish?.rod === 'float') && CATALOGUE.some(i => i.fish?.rod === 'carp') && CATALOGUE.some(i => i.fish?.rod === 'lure'), 'all three rods');
});
