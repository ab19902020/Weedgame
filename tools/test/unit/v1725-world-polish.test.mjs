import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VegasCasinoUI, VEGAS_CHIPS } from '../../../src/casinoVegasUI.js';
import { SonningCare, WASH_STAGES, WASH_ZONES, accumulateDirt, MOWER_HOME } from '../../../src/sonningCare.js';

test('v1.7.26: VegasCasinoUI tracks win streaks, session net, and jackpot', () => {
  const ui = new VegasCasinoUI();
  assert.ok(VEGAS_CHIPS.length >= 5);
  const r1 = ui.recordOutcome(25, 75);
  assert.equal(r1.net, 50);
  assert.equal(r1.streak, 1);
  ui.recordOutcome(25, 50);
  const r3 = ui.recordOutcome(25, 100);
  assert.equal(r3.streak, 3);
  assert.equal(r3.hot, true);
  assert.ok(r3.jackpot > 25000);
  const r4 = ui.recordOutcome(50, 0);
  assert.equal(r4.streak, 0);
});

test('v1.7.28-v1.7.30: SonningCare mower uses estate.Y0 grounding, PBR grass stripes, and PowerWash 4-stage loop', () => {
  assert.equal(WASH_STAGES.length, 4);
  assert.equal(WASH_ZONES.length, 6);

  const car = { model: 'rangerover', owner: 'cal', x: -3100, z: -4985, ph: { vx: 15, vz: 0, surf: 0.7 }, dirt: 0 };
  const dirtAfter = accumulateDirt(car, 10);
  assert.ok(dirtAfter > 0.1, 'car accumulates dirt while driving');

  const estate = {
    Y0: 42.5,
    owned: true,
    L: { y0: 42.5 },
    T: null,
    group: { add() {} },
    G: {
      scene: { add() {} },
      brothers: { me: { x: -3105 + MOWER_HOME.lx, y: 42.5, z: -4990 + MOWER_HOME.lz, cash: 5000 } },
      traffic: { list: [car] },
      input: { padY: 1, padX: 0, padFire: false, keys: new Set() },
      hud: { toast() {}, banner() {} },
    },
  };
  const care = new SonningCare(estate);
  assert.equal(care.groundY(0, 0), 42.5, 'mower grounds to estate.Y0, not y=0');
  care.build();
  care.startMower();
  assert.equal(care.mode, 'mower');
  care.update(1.0);
  assert.ok(estate.G.brothers.me.y > 42.5, 'player stays grounded at estate.Y0 + seat height');
  care.exit();
  assert.equal(care.mode, null);

  care.startWash(car);
  assert.equal(care.mode, 'wash');
  care.wash.spraying = true;
  for (let i = 0; i < 60; i++) care.update(0.5);
  assert.ok(care.wash.overall > 0.9, 'PowerWash progresses across all 4 stages');
  assert.equal(car.dirt, 0, 'car finishes sparkling clean');
});

test('v1.7.29: controller.js preserves exact I.padLookBack binding', () => {
  const src = fs.readFileSync('src/controller.js', 'utf8');
  assert.ok(src.includes('I.padLookBack = buttons[R3] && !buttons[L3];'));
});
