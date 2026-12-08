import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SpecialAbility, DEADEYE_SCALE, FOCUS_SCALE, MIN_ACTIVATE } from '../../../src/specialAbility.js';

const appSrc = fs.readFileSync('src/app.js', 'utf8');
const combatSrc = fs.readFileSync('src/combat.js', 'utf8');
const carPhysSrc = fs.readFileSync('src/carPhysics.js', 'utf8');
const hudSrc = fs.readFileSync('src/hud.js', 'utf8');
const cssSrc = fs.readFileSync('www/hud.css', 'utf8');

test('v0.83 Dead Eye (RDR2 slow-mo shooting) activates on foot with gun, auto-reloads, slows time, and drains in a short burst', () => {
  const sp = new SpecialAbility();
  const s0 = { mag: { pistol: 3 }, reloadT: 1.0, bloom: 0.03, aimT: 0 };
  const G = {
    brothers: { active: 0, me: { vehicle: null, dead: false } },
    combat: { status: () => ({ key: 'pistol', melee: false }), weapon: () => ({ key: 'pistol', mag: 15, melee: false }), s: [s0] },
    input: { consume: () => false },
  };
  assert.equal(sp.eligible(G), 'deadeye');
  assert.equal(sp.toggle(G), true);
  assert.equal(sp.deadeye, true);
  assert.equal(s0.mag.pistol, 15, 'Dead Eye should auto-reload active magazine');
  assert.equal(s0.reloadT, 0);
  // Step 1 second of real time -> scale settles near DEADEYE_SCALE and meter drains
  for (let i = 0; i < 20; i++) sp.update(G, 0.05);
  assert.ok(sp.scale < DEADEYE_SCALE + 0.03, `expected Dead Eye scale ~${DEADEYE_SCALE}, got ${sp.scale}`);
  assert.ok(sp.meter < 0.85 && sp.meter > 0.75, `expected short burst drain, got meter=${sp.meter}`);
  // Step another 5 seconds -> runs out automatically and returns to 1.0x
  for (let i = 0; i < 120; i++) sp.update(G, 0.05);
  assert.equal(sp.active, false, 'Dead Eye must deactivate automatically when meter empties');
  assert.ok(sp.scale > 0.95, 'time scale must smoothly recover to 1.0x after Dead Eye ends');
});

test('v0.83 Focus Drive (GTA V slow-mo driving) activates in a car, slows time, and recharges when inactive', () => {
  const sp = new SpecialAbility();
  const G = {
    brothers: { active: 0, me: { vehicle: 'car1', dead: false } },
    traffic: { byId: new Map([['car1', { sp: 30 }]]) },
    input: { consume: () => false },
  };
  assert.equal(sp.eligible(G), 'focus');
  assert.equal(sp.toggle(G), true);
  assert.equal(sp.focusDrive, true);
  for (let i = 0; i < 20; i++) sp.update(G, 0.05);
  assert.ok(sp.scale < FOCUS_SCALE + 0.03, `expected Focus Drive scale ~${FOCUS_SCALE}, got ${sp.scale}`);
  // Manual toggle off saves remaining meter and recharges passively + fast-driving bonus
  sp.toggle(G);
  assert.equal(sp.active, false);
  const m0 = sp.meter;
  for (let i = 0; i < 20; i++) sp.update(G, 0.05);
  assert.ok(sp.meter > m0, 'Special meter must recharge when inactive');
  // Cannot activate below MIN_ACTIVATE
  sp.meter = MIN_ACTIVATE - 0.05;
  sp.cooldown = 0;
  assert.equal(sp.toggle(G), false);
});

test('v0.83 Dead Eye and Focus Drive wired into app loop, combat, carPhysics, HUD, and CSS', () => {
  assert.match(appSrc, /G\.special = new SpecialAbility\(\)/);
  assert.match(appSrc, /const spScale = G\.special \? G\.special\.update\(G, rawDt\) : 1;/);
  assert.match(combatSrc, /G\.special\?\.deadeye/);
  assert.match(combatSrc, /G\.special\?\.reward\?\./);
  assert.match(carPhysSrc, /G\.special\?\.focusDrive.*ph\.surf \*= 1\.45/);
  assert.match(hudSrc, /bSpecial/);
  assert.match(hudSrc, /specialFx/);
  assert.match(cssSrc, /#specialFx\.deadeye/);
  assert.match(cssSrc, /#specialFx\.focus/);
});
