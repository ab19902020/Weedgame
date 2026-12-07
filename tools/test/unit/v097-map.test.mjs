// v0.97 the Road Atlas: every place the game has gathered into the legend's categories, icons that never pile up,
// zooming about the point under your fingers, picking what's under a tap or the cursor.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {}, querySelector: () => null, append() {}, addEventListener() {} }), body: { append() {} } };
const { CATS, CAT, siteCat, staticBlips, liveBlips, declutter, zoomAbout, pick } = await import('../../../src/mapBlips.js');

test('v0.97 every category has an icon, a label and a priority; the important ones show from right out', () => {
  const keys = new Set();
  for (const c of CATS) { assert.ok(c.key && c.label && c.icon && c.pri > 0, c.key); assert.ok(!keys.has(c.key)); keys.add(c.key); }
  for (const k of ['story', 'races', 'garage', 'beaches', 'safe']) assert.equal(CAT[k].minS, 0, k);
  assert.ok(CAT.story.pri > CAT.races.pri && CAT.races.pri > CAT.shops.pri && CAT.shops.pri > CAT.houses.pri);
});

test('v0.97 the buildings you can go into land in the right part of the legend', () => {
  assert.equal(siteCat({ kind: 'bank' }), 'banks');
  assert.equal(siteCat({ kind: 'gadget' }), 'tech');
  assert.equal(siteCat({ kind: 'pub' }), 'food');
  assert.equal(siteCat({ kind: 'mall' }), 'shops');
  assert.equal(siteCat({ kind: 'hotel' }), 'hotels');
  assert.equal(siteCat({ kind: 'semi' }), 'houses');
  assert.equal(siteCat({ kind: 'terrace', brothersHome: true }), 'safe');
  assert.equal(siteCat({ kind: 'church' }), 'other');
});

test('v0.97 the blips: banks, cash machines, races with a start, drone races, fishing, farms, your car (no stations or bus stops)', () => {
  let started = null;
  const G = {
    interiors: { ready: true, sites: [{ id: 1, kind: 'bank', title: 'Greyfriars Bank', dx: 10, dz: 20, street: 'King St', district: 'Reading' }, { id: 2, kind: 'shop', kiosk: true, dx: 0, dz: 0 }] },
    racing: { ready: true, all: () => [{ id: 'w', name: 'Woodley Streets', X: [5], Z: [6], start: 0, loop: true, laps: 2, total: 5200, prize: 1500 }], typeOf: () => 'circuit', quickStart: id => { started = id; } },
    droneRace: { list: [{ id: 'd1', name: 'Woodley Skyline', kind: 'circuit', laps: 2, wp: [[1, 2]], prize: 550 }] }, net: {},
    atms: { atms: [{ id: 0, x: 3, z: 4, site: { name: 'Big Pump' } }] },
    fishing: { index: [{ id: 'l', name: 'South Lake', place: 'Woodley', peg1: { x: 7, z: 8 } }] },
    transit: { stations: [{ name: 'Earley', x: 1, z: 1 }] },
    hud: { toggleMap() {}, toast() {} }, brothers: { me: {} },
  };
  const B = staticBlips(G), by = k => B.filter(b => b.cat === k);
  assert.equal(by('banks').length, 1); assert.equal(by('banks')[0].name, 'Greyfriars Bank');
  assert.ok(!B.some(b => b.id === 'site2'), 'a petrol station kiosk is the station');
  assert.equal(by('atm').length, 1); assert.match(by('atm')[0].sub, /Big Pump/);
  assert.equal(by('races').length, 1); assert.match(by('races')[0].sub, /2 laps.*10\.4 km.*£1,500/);
  by('races')[0].act.run(); assert.equal(started?.id ?? started, 'w');   // (v1.6.5: the venue itself, not its id: 'winnersh' is two venues)
  assert.equal(by('drone')[0].act.label, 'Fly race');
  assert.equal(by('fishing')[0].x, 7);
  assert.equal(by('farms').length, 8); assert.ok(by('beaches').length >= 5);
  assert.equal(by('rail').length, 0, 'the trains run unmarked'); assert.equal(by('bus').length, 0);
  const L = liveBlips({ traffic: { list: [{ id: 3, x: 1, z: 2, owner: 'Cal', model: 'golf' }, { id: 4, x: 0, z: 0, kind: 'police', siren: true }, { id: 5, x: 0, z: 0 }] }, cashVans: { list: [{ id: 1, v: { x: 9, z: 9 }, state: 'flee' }] } });
  assert.deepEqual(L.map(b => b.name), ['Cal’s car']);   // (v1.3.4: police and cash trucks aren't tracked on the atlas)
});

test('v0.97 icons never pile up: the more important one wins and counts what it hides', () => {
  const items = [
    { id: 'a', sx: 100, sy: 100, r: 10, pri: 20 }, { id: 'b', sx: 104, sy: 102, r: 10, pri: 80 }, { id: 'c', sx: 108, sy: 98, r: 10, pri: 40 },
    { id: 'd', sx: 300, sy: 100, r: 10, pri: 10 }, { id: 'e', sx: 101, sy: 101, r: 12, pri: 5, keep: true },
  ];
  const kept = declutter(items), ids = kept.map(k => k.id);
  assert.ok(ids.includes('b') && ids.includes('d') && ids.includes('e') && !ids.includes('a') && !ids.includes('c'));
  assert.equal(kept.find(k => k.id === 'b').hid, 2);
  assert.equal(ids[ids.length - 1], 'b', 'the most important is drawn last, on top');
});

test('v0.97 zooming about a point keeps the world under it where it is', () => {
  const V = { x: 100, z: -50, s: 0.2 }, W = 1000, H = 600, sx = 830, sy = 120;
  const before = [V.x + (sx - W / 2) / V.s, V.z + (sy - H / 2) / V.s];
  for (const f of [2.5, 0.3, 1.7]) {
    const Z = zoomAbout(V, f, sx, sy, W, H);
    const after = [Z.x + (sx - W / 2) / Z.s, Z.z + (sy - H / 2) / Z.s];
    assert.ok(Math.hypot(after[0] - before[0], after[1] - before[1]) < 1e-6);
  }
  assert.equal(zoomAbout(V, 1e6, 0, 0, W, H).s, 3); assert.equal(zoomAbout(V, 1e-6, 0, 0, W, H).s, 0.018);
});

test('v0.97 a tap picks the nearest icon within reach, the more important on a near tie', () => {
  const drawn = [{ b: 'shop', sx: 100, sy: 100, r: 9, pri: 40 }, { b: 'race', sx: 112, sy: 100, r: 10, pri: 80 }, { b: 'far', sx: 400, sy: 400, r: 9, pri: 10 }];
  assert.equal(pick(drawn, 101, 100, 12).b, 'shop');
  assert.equal(pick(drawn, 106, 100, 12).b, 'race');
  assert.equal(pick(drawn, 250, 250, 12), null);
});
