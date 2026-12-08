// (v1.7.5) forget.js: what you leave a long way behind for a minute stops happening; your own vehicles go home
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Forget, FAR, AWAY, isProperty } from '../../../src/forget.js';

const world = () => {
  const list = [], byId = new Map();
  const traffic = { list, byId, add(o) { list.push(o); byId.set(o.id, o); return o; }, remove(v) { const i = list.indexOf(v); if (i >= 0) list.splice(i, 1); byId.delete(v.id); v.dead = true; } };
  const fires = [], calls = [];
  const G = { brothers: { me: { x: 0, z: 0 } }, traffic, tiles: { ground: () => 10 }, save: { taken: new Set(), dirty: false },
    emergency: { fires, calls, wrecks: [], forgetFire(f) { fires.splice(fires.indexOf(f), 1); }, forgetCall(c) { calls.splice(calls.indexOf(c), 1); } },
    kerbPlace: (x, z) => ({ x, z, heading: 0 }) };
  return G;
};

test('a vehicle you dropped a long way off goes after a minute, not before; one nearby stays', () => {
  const G = world(), F = new Forget(G);
  G.traffic.add({ id: 'dev-dirtbike-1', x: FAR + 100, z: 0, free: true, owner: 'Cal', parked: true });
  G.traffic.add({ id: 'dev-car-2', x: 50, z: 0, free: true, owner: 'Cal', parked: true });
  F.update(AWAY - 5); assert.ok(G.traffic.byId.has('dev-dirtbike-1'));
  F.update(6); assert.ok(!G.traffic.byId.has('dev-dirtbike-1')); assert.ok(G.traffic.byId.has('dev-car-2'));
});

test('coming back inside the minute starts the clock again', () => {
  const G = world(), F = new Forget(G), me = G.brothers.me;
  G.traffic.add({ id: 'mine-1', x: FAR + 100, z: 0, free: true, parked: true });
  F.update(AWAY - 10); me.x = FAR; F.update(3); me.x = 0; F.update(AWAY - 10);
  assert.ok(G.traffic.byId.has('mine-1'));
});

test("Cal's own car goes back home rather than away; a bought one to a bay by it; a wreck goes", () => {
  const G = world(), F = new Forget(G);
  const car = G.traffic.add({ id: 'cal-car', x: FAR + 300, z: 0, free: true, owner: 'Cal', parked: true, heading: 1, home: { x: 5, z: 5, heading: 0, y: 12 } });
  const bought = G.traffic.add({ id: 'sale-x-1-2', x: -FAR - 300, z: 0, free: true, owner: 'Cal', bought: true, parked: true });
  const wreck = G.traffic.add({ id: 'cal-bike', x: 0, z: FAR + 300, free: true, owner: 'Cal', burnt: true, parked: true, home: { x: 9, z: 9, heading: 0 } });
  F.update(AWAY + 1);
  assert.deepEqual([car.x, car.z, car.y, car.heading], [5, 5, 12, 0]);
  assert.ok(G.traffic.byId.has('sale-x-1-2') && Math.hypot(bought.x - 5, bought.z - 5) < 60);
  assert.ok(!G.traffic.byId.has('cal-bike') && wreck.dead);
});

test('the player in it, a racer, a traffic car: never touched', () => {
  const G = world(), F = new Forget(G);
  G.traffic.add({ id: 'a', x: FAR * 2, z: 0, free: true, player: true });
  G.traffic.add({ id: 'b', x: FAR * 2, z: 0, racer: true, free: true });
  G.traffic.add({ id: 'c', x: FAR * 2, z: 0 });
  F.update(AWAY * 2);
  assert.equal(G.traffic.list.length, 3);
});

test('fires and calls a long way off are put out and ended', () => {
  const G = world(), F = new Forget(G);
  G.emergency.fires.push({ x: FAR + 50, z: 0 }, { x: 10, z: 0 });
  G.emergency.calls.push({ unit: { x: 0, z: FAR + 50 } });
  F.update(AWAY + 1);
  assert.equal(G.emergency.fires.length, 1); assert.equal(G.emergency.calls.length, 0);
});

test('property: bought, estate, Cal’s; not a dev spawn you happened to leave', () => {
  assert.ok(isProperty({ id: 'cal-car', owner: 'Cal' })); assert.ok(isProperty({ id: 'estate2-3', estate: true }));
  assert.ok(isProperty({ id: 'sale-a-1-1', owner: 'Cal' })); assert.ok(!isProperty({ id: 'dev-dirtbike-9', owner: 'Cal' }));
  assert.ok(!isProperty({ id: 'sale-a-1-1' }));
});

test('a blown-up fire engine or ambulance stands its crew down and stays a wreck, not sent home', () => {
  const s = readFileSync(new URL('../../../src/emergency.js', import.meta.url), 'utf8');
  assert.match(s, /if \(wreckedUnit\(v\)\) \{ this\.unitLost\(c\);/);
  assert.match(s, /!v\.dead && !wreckedUnit\(v\)\) Object\.assign\(v, \{ parked: false/);
  assert.match(s, /status: 'wrecked'/);
});

test('Netlify publishes www/ and rebuilds the bundle', () => {
  const t = readFileSync(new URL('../../../netlify.toml', import.meta.url), 'utf8');
  assert.match(t, /publish = "www"/); assert.match(t, /command = "npm run build"/);
});
