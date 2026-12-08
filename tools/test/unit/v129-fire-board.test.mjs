// (v1.2.9) The fire brigade's board (src/emergency.js): every fire is reported and gets the appliances it needs (one
// for a car, two for a house), four out at once at most, the nearest to you first; a crew that's put its fire out takes
// the nearest fire still wanting one; a fire that's gone out before anyone gets there comes off the board.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { Emergency } from '../../../src/emergency.js';

function world() {
  const G = { scene: new THREE.Scene(), events: { on() {}, emit() {} }, peds: { near: () => [], list: [] }, hud: { feed() {} }, traffic: { list: [] }, net: {}, focus: { x: 0, z: 0 }, police: { incidents: [] }, camera: { position: new THREE.Vector3() }, tiles: { ground: () => 0 } };
  G.emergency = new Emergency(G);
  // a stand-in for sending a crew: it just books the call, the appliance where it's sent
  G.emergency.sendCrew = function (service, x, z, reason, incident) { this.calls.push({ unit: { x, z }, service, incident, stage: 'drive', time: 0, t: 0, x, z }); return true; };
  return G;
}
const burningCar = (G, x, z) => { const v = { x, z, burning: true, fire: { heat: 1 } }; G.traffic.list.push(v); return v; };

test('every fire is on the board: a car gets one appliance, a house two', () => {
  const G = world(), E = G.emergency;
  const car = burningCar(G, 50, 0);
  E.vehicleFire(car);
  E.report('site', { id: 'house' }, 120, 0, { label: 'house fire' });
  assert.equal(E.fires.length, 2);
  assert.equal(E.live(E.fires[0]).length, 1, 'one for the car');
  assert.equal(E.live(E.fires[1]).length, 2, 'two for the house');
  assert.equal(E.calls.filter(c => c.service === 'ambulance').length, 1, 'an ambulance standing by at the house');
  // reported twice is still one fire
  E.vehicleFire(car); assert.equal(E.fires.length, 2);
});

test('twenty cars alight in one area get three appliances between them; a house close by still gets its two', () => {
  const G = world(), E = G.emergency;
  for (let i = 0; i < 20; i++) E.vehicleFire(burningCar(G, 100 + (i % 5) * 12, (i / 5 | 0) * 10));
  assert.equal(E.engines(), 3, 'three for the lot');
  E.report('site', { id: 'house' }, 160, 60, { label: 'house fire' });
  assert.equal(E.live(E.fires.at(-1)).length, 2, 'the house its own two');
  // a car alight in another part of town gets its own (within the five out at once)
  const G2 = world(), F = G2.emergency;
  for (let i = 0; i < 6; i++) F.vehicleFire(burningCar(G2, 50 + i * 8, 0));
  F.vehicleFire(burningCar(G2, -400, 0));
  assert.equal(F.engines(), 4);
  // a crew done with one car of the area takes the next car of it, never one beyond the three
  const c = F.calls.find(k => k.f.x === 50); c.f.ref.burning = false; c.f.ref.fire.out = true;
  const n = F.nearestFire(c); assert.ok(n && n.kind === 'car' && Math.abs(n.x - 50) < 60, 'the next car along');
});
test('five appliances out at most; one still on its way is turned to a much nearer fire nobody is on', () => {
  const H = world(), F = H.emergency; F.redeploy = (c, x, z) => true;
  F.report('site', { id: 'far house' }, 500, 0, { label: 'house fire' });
  F.report('site', { id: 'other house' }, -500, 0, { label: 'house fire' });
  F.vehicleFire(burningCar(H, 0, 500));
  assert.equal(F.engines(), 5);
  F.calls[0].unit = { x: 0, z: 0 };   // (the first for the far house, still out here)
  const near = burningCar(H, 30, 0); F.vehicleFire(near);
  const nf = F.fires.find(f => f.ref === near);
  assert.equal(F.live(nf).length, 1, 'turned to the car on its way');
  assert.equal(F.live(F.fires[0]).length, 1, 'the house still has the other');
});
test('a crew done with its fire takes the nearest one still wanting a crew, not the first reported', () => {
  const G = world(), E = G.emergency;
  for (const x of [600, 40]) E.vehicleFire(burningCar(G, x, 0));
  E.calls.length = 0; for (const f of E.fires) f.units = [];
  const c = { unit: { x: 0, z: 0 }, service: 'fire', stage: 'board' }; E.calls.push(c);
  assert.equal(E.nearestFire(c).x, 40, 'the near one (the far one is past reach)');
  E.assignFire(c, E.fires[1]);
  assert.equal(c.x, 40); assert.equal(c.car, E.fires[1].ref);
  // and once that one has its crew, the next crew isn't sent to it as well
  const d = { unit: { x: 0, z: 10 }, service: 'fire' }; E.calls.push(d);
  assert.equal(E.nearestFire(d), null);
});

test('a fire out before anyone got there comes off the board, and the appliance on its way turns round', () => {
  const G = world(), E = G.emergency;
  const car = burningCar(G, 80, 0); E.vehicleFire(car);
  const c = E.calls[0];
  car.burning = false; car.fire.out = true;
  E.redeploy = () => false;
  E.end = (call) => { call.ended = true; };
  G.traffic.hold = false;
  E.update(2.1);
  assert.ok(c.ended, 'stood down');
  E.dispatchFires();
  assert.equal(E.fires.length, 0);
});

test('the board is wired up: vehicle fires, rocket fires and the fires they spread to are all reported', () => {
  const fs = globalThis.process.getBuiltinModule('fs'), path = globalThis.process.getBuiltinModule('path');
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
  const bd = fs.readFileSync(path.join(root, 'src/buildingDamage.js'), 'utf8');
  assert.ok(/E\.report\('bfire', F,/.test(bd) && /ef\.aims = /.test(bd));
  const em = fs.readFileSync(path.join(root, 'src/emergency.js'), 'utf8');
  assert.ok(!/this\.calls\.some\(c => c\.service === 'fire'\)/.test(em), 'no more one-fire-at-a-time');
});
