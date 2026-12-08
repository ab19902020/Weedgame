import test from 'node:test';
import assert from 'node:assert/strict';
const { IndoorHurt } = await import('../../../src/indoorHurt.js');
const { readFileSync } = await import('node:fs');
const read = f => readFileSync(new URL('../../../' + f, import.meta.url), 'utf8');

class V { constructor() { this.x = 0; this.y = 0; this.z = 0; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
// a straight-line distance-to-segment test, as combat.js raySegment does
function seg(o, d, A, B, r) {
  // sample along the ray: good enough for a test
  for (let t = 0; t < 60; t += 0.01) {
    const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t;
    const ux = B.x - A.x, uy = B.y - A.y, uz = B.z - A.z, L2 = ux * ux + uy * uy + uz * uz || 1;
    let k = ((px - A.x) * ux + (py - A.y) * uy + (pz - A.z) * uz) / L2; k = Math.max(0, Math.min(1, k));
    const qx = A.x + ux * k, qy = A.y + uy * k, qz = A.z + uz * k;
    if (Math.hypot(px - qx, py - qy, pz - qz) < r) return t;
  }
  return null;
}
function world(kind = 'shop', officers = false) {
  const reports = [], levels = [];
  const people = [
    { id: 'clerk', x: 5, y: 0, z: 0, look: { h: 1 }, staff: true, pose: 'idle', ...(officers ? { kind: 'officer' } : {}) },
    { id: 'shopper', x: 3, y: 0, z: 2, look: { h: 1 }, pose: 'idle' },
    { id: 'diner', x: 2, y: -0.4, z: -2, look: { h: 1 }, pose: 'seated', seated: true },
  ];
  const b = { site: { id: 7, kind, name: 'Test Shop', W: 10, D: 8 }, plan: { exit: { x: 5, y: 0.75 }, ray: () => 1, collide: (x, y) => [x, y] }, floor0: 0 };
  const I = { built: new Map([[7, b]]), get people() { return people.filter(a => !a.gone); }, peopleOf: () => people, at: () => b, toWorld: (s, x, y) => [x, y], toLocal: (s, x, z) => [x, z] };
  const G = { time: 100, brothers: { me: { x: 0, y: 0, z: 0 } }, peds: { hurt(a, dir, kind, dmg) { a.hp -= dmg; if (a.hp <= 0) { a.dead = true; } }, updateImpact() {} },
    wanted: { level: 0, reportIn: (x, z, level, what, delay) => reports.push({ level, what, delay }), setLevel(l) { this.level = l; levels.push(l); }, spotted() {} } };
  return { G, I, b, people, reports, levels, H: new IndoorHurt(G, I) };
}

test('a round indoors finds the person on its line (the people inside are no longer holograms)', () => {
  const { H, people } = world();
  const o = new V().set(0, 1.4, 0), d = new V().set(1, 0, 0);
  const h = H.ray(o, d, 60, seg, new V(), new V());
  assert.ok(h, 'hit someone');
  assert.equal(h.a, people[0]);
  assert.ok(Math.abs(h.t - 4.72) < 0.1);
  // aimed off to one side: nobody
  assert.equal(H.ray(o, new V().set(0, 1, 0), 60, seg, new V(), new V()), null);
});

test('shot: the place panics, a seated diner is stood on the floor, and a killing is rung in', () => {
  const { H, people, reports } = world();
  H.shot(people[0]);
  H.update(0.1); assert.equal(reports.length, 0, '(v1.5.3) not until they die: a wounding is no call to the police');
  people[0].dead = true; H.update(0.1);
  assert.equal(people[0].indoor?.site.id, 7);
  assert.ok(people[1].scared && people[2].scared, 'the others are frightened');
  assert.ok(Math.abs(people[2].floorY - 0.02) < 0.01, 'the diner is on the floor');
  assert.deepEqual(reports.map(r => r.level), [2]);
  assert.match(reports[0].what, /shooting in Test Shop/);
  assert.ok(reports[0].delay < 10, 'quickly, with people left to ring it in');
});

test('with nobody left alive, it is found later', () => {
  const { H, people, reports } = world();
  people[1].dead = true; people[2].dead = true;
  H.shot(people[0]); people[0].dead = true; H.update(0.1);
  assert.ok(reports[0].delay >= 60);
});

test('in the prison, the officers see it: straight on to you', () => {
  const { H, people, levels } = world('prisonwing', true);
  people[0].kind = 'officer';
  H.gunfire(0, 0); H.update(0.1);
  assert.equal(levels.length, 0, '(v1.5.3) a shot fired is no crime to them; a killing is');
  H.shot(people[1]); people[1].dead = true; H.update(0.1);
  assert.ok(levels.length && levels[0] >= 2);
});

test('the runners go out of the door and are forgotten (a recycled figure comes back clean)', () => {
  const { H, people, G } = world();
  H.shot(people[0]);
  const a = people[1]; a.run = true; a.scareT = 0; a._x = 5; a._z = 0.9;
  H.update(0.1);
  assert.ok(a.gone && !a.indoor && !a.scared);
  void G;
});

test('wired in: combat traces, hits, blasts and aims at the people indoors; the police/ambulance leave them be', () => {
  const c = read('src/combat.js');
  assert.match(c, /G\.interiors\?\.hurt\?\.ray\(o, d, best\.t, raySegment, _a, _b\)/);
  assert.match(c, /if \(hit\.indoor\) G\.interiors\?\.hurt\?\.shot\(hit\.ped\)/);
  assert.match(c, /G\.interiors\?\.hurt\?\.blast\?\.\(pos, radius, dmg\)/);
  assert.match(c, /const IN = G\.interiors\?\.at\?\.\(me\), inside = IN \? G\.interiors\.people : null/);
  const i = read('src/interiors.js');
  assert.match(i, /this\.hurt\.update\(dt\)/);
  assert.match(i, /Nobody’s serving/);
  assert.match(read('src/wanted.js'), /if \(p\.indoor && !p\.officer\) return;/);
  assert.match(read('src/police.js'), /p\.awaitingMedic \|\| p\.indoor\) return;/);
  assert.match(read('src/emergency.js'), /p\.carried \|\| p\.indoor \|\| !this\.G\.police/);
});

test('a car bought at a dealer: you are sat straight in it', () => {
  const d = read('src/dealers.js'), p = read('src/player.js');
  assert.match(p, /toggleVehicle\(into = null\)/);
  assert.match(p, /const n = into \|\| this\.nearestVehicle\(\);/);
  assert.match(d, /B\.toggleVehicle\(v\);/);
});
