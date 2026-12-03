// v0.99.3: cash trucks: shoot out the tyres to stop one; a hint when you come up on one (src/cashVans.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { CashVans, VAN } from '../../../src/cashVans.js';

function setup(state = 'flee') {
  const said = [];
  const G = { time: 0, events: { on() {} }, hud: { banner: t => said.push(t), toast: t => said.push(t) }, audio: { shot() {}, packShot() {} },
    wanted: { setLevel() {}, level: 0 }, calVoice: { say() {} }, barks: { say() {} }, carDyn: { ph: () => ({ vx: 0, vz: 0 }), loose: new Set() },
    brothers: { me: { x: 0, z: 0 } } };
  const cv = new CashVans(G);
  const v = { id: 'cashvan-1', x: 30, y: 0, z: 0, heading: 0, def: { L: 6.5, W: 2.3 }, flat: [0, 0, 0, 0] };
  const c = { v, state, armour: VAN.armour, L: { turns: new Map() } };
  cv.list.push(c);
  return { G, cv, c, v, said };
}

test('v0.99.3: each tyre shot out costs it armour; the third stops it', () => {
  const { cv, c, v, said } = setup();
  v.flat[0] = 1; cv.tyres(c, 30);
  assert.equal(c.armour, VAN.armour - VAN.tyreHit); assert.equal(c.state, 'flee');
  assert.ok(said.some(t => /1 of 4/.test(t)));
  v.flat[3] = 1; cv.tyres(c, 30); assert.equal(c.state, 'flee');
  v.flat[2] = 1; cv.tyres(c, 30); assert.equal(c.state, 'stopping', 'on its rims');
});

test('v0.99.3: shooting a tyre out of a truck on its rounds sets it running', () => {
  const { cv, c, v } = setup('rounds');
  cv.takeWheel = () => {};
  v.flat[1] = 1; cv.tyres(c, 30);
  assert.equal(c.state, 'flee');
});

test('v0.99.3: come up on one and you are told how to take it; on foot beside it, too', () => {
  const { cv, c, said, G } = setup('rounds');
  cv.tyres(c, 40);
  assert.ok(said.some(t => /tyres/.test(t) && /back doors/.test(t)));
  G.brothers.me = { x: 28, z: 6, y: 0 };
  assert.match(cv.promptFor(G.brothers.me).text, /tyres/);
});
