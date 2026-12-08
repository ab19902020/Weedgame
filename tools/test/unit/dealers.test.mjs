// (v1.3.4) the car dealerships: their data, prices and plots (dealerData.js, dealerSites.js, dealers.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DEALER_TIERS, DEALER_SEEDS, CATALOGUE, rng, priceFor } from '../../../src/dealerData.js';
import { DEALER_PLOTS, onDealerPlot, dealerLocal } from '../../../src/dealerSites.js';
import { MODELS } from '../../../src/vehicles.js';
import { carRatings } from '../../../src/carPhysics.js';

const ids = DEALER_SEEDS.map(s => s.id);
const prices = (tier, item, n = 400) => {
  const out = [];
  for (let k = 0; k < n; k++) {
    const r = rng(item.model + ':' + k), year = item.years[0] + Math.floor(r() * (item.years[1] - item.years[0] + 1));
    const miles = item.miles[0] + r() * (item.miles[1] - item.miles[0]);
    out.push(priceFor(tier, item, year, miles, r));
  }
  return out;
};

test('sixteen dealers of the three kinds, each on a surveyed plot, each kind with its Blender-built model', () => {
  assert.equal(ids.length, 16);
  assert.equal(new Set(ids).size, 16);
  const count = t => DEALER_SEEDS.filter(s => s.tier === t).length;
  assert.deepEqual([count('prestige'), count('motors'), count('lot')], [4, 6, 6]);
  for (const s of DEALER_SEEDS) {
    const p = DEALER_PLOTS[s.id];
    assert.ok(p, s.id + ' has a plot');
    assert.equal(p.tier, s.tier);
    assert.equal(p.hx, DEALER_TIERS[s.tier].hx); assert.equal(p.d, DEALER_TIERS[s.tier].d);
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.ang), s.id);
  }
  for (const t of Object.keys(DEALER_TIERS)) assert.ok(fs.existsSync(new URL(`../../../www/props/dealers/${t}.glb`, import.meta.url)), t + '.glb');
  for (const f of ['forecourt_prestige.jpg', 'forecourt_prestige_mr.jpg', 'tarmac.jpg', 'lot_tarmac.jpg', 'chainlink.png'])
    assert.ok(fs.existsSync(new URL(`../../../www/props/dealers/${f}`, import.meta.url)), f);
});

test('the dealers are spread round the county: no two plots touch, each one near where it was sought', () => {
  const P = Object.entries(DEALER_PLOTS);
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const [a, A] = P[i], [b, B] = P[j];
    assert.ok(Math.hypot(A.x - B.x, A.z - B.z) > 120, `${a} and ${b} are apart`);
  }
  for (const s of DEALER_SEEDS) { const p = DEALER_PLOTS[s.id]; assert.ok(Math.hypot(p.x - s.x, p.z - s.z) < 2600, s.id + ' near its seed'); }
  // (from Reading in the west to Bracknell in the east)
  const xs = P.map(([, p]) => p.x);
  assert.ok(Math.min(...xs) < -8000 && Math.max(...xs) > 6000);
});

test('nothing is planted on a lot: the plot test covers the forecourt and stops at its edge', () => {
  for (const [id, p] of Object.entries(DEALER_PLOTS)) {
    const q = { ...p, dx: Math.cos(p.ang), dz: Math.sin(p.ang), nx: -Math.sin(p.ang), nz: Math.cos(p.ang) };
    const w = (a, b) => [p.x + q.dx * a + q.nx * b, p.z + q.dz * a + q.nz * b];
    assert.ok(onDealerPlot(p.x, p.z), id);
    assert.ok(onDealerPlot(...w(p.hx - 0.5, -p.d / 2 + 0.5)), id + ' front corner');
    assert.ok(onDealerPlot(...w(-p.hx + 0.5, p.d / 2 - 0.5)), id + ' back corner');
    assert.ok(!onDealerPlot(...w(0, p.d / 2 + 8)), id + ' behind');
    assert.ok(!onDealerPlot(...w(p.hx + 8, 0)), id + ' beside');
    const [a, b] = dealerLocal(q, ...w(3, -4)); assert.ok(Math.abs(a - 3) < 1e-6 && Math.abs(b + 4) < 1e-6);
    // (the lot's front is the road side: the road's centre is in front of it)
    const [, rb] = dealerLocal(q, p.roadX, p.roadZ); assert.ok(rb < -p.d / 2, id + ' faces its road');
  }
});

test('every car on sale is a car in the game, and the catalogue is priced as a UK buyer would pay', () => {
  for (const [tier, list] of Object.entries(CATALOGUE)) for (const it of list) {
    assert.ok(MODELS[it.model], tier + ' ' + it.model);
    assert.ok(it.years[0] <= it.years[1] && it.miles[0] < it.miles[1], it.name);
    assert.ok(it.paints.length >= 2, it.name);
    carRatings(it.model);
  }
  const f40 = CATALOGUE.prestige.find(i => i.model === 'f40');
  assert.equal(f40.price, 250000);
  assert.ok(prices('prestige', f40).every(p => p === 250000), 'the Ferrari is £250,000, always');
  const all = (tier) => CATALOGUE[tier].flatMap(it => prices(tier, it, 60));
  const pr = all('prestige'), mo = all('motors'), lo = all('lot');
  assert.ok(Math.min(...pr) >= 40000 && Math.max(...pr) <= 3000000, 'prestige');
  assert.ok(Math.min(...mo) >= 5000 && Math.max(...mo) <= 40000, 'approved used');
  assert.ok(Math.min(...lo) >= 295 && Math.max(...lo) <= 10000, 'the bangers');
  // the cheapest of each kind dearer than the dearest of the next (the lot's headline car aside: a split-screen camper is
  // a collector's project, worth more than a city car even with no MOT)
  const bangers = CATALOGUE.lot.filter(it => !it.star).flatMap(it => prices('lot', it, 60));
  assert.ok(Math.min(...pr) > Math.max(...mo) && Math.min(...mo) > Math.max(...bangers));
  // the hypercar is the headline car, in the millions
  const w16 = CATALOGUE.prestige.find(i => i.star);
  assert.equal(w16.model, 'hyperw16'); assert.ok(prices('prestige', w16).every(p => p >= 2e6 && p % 5000 === 0));
});

test('prices are rounded as each kind of dealer prices', () => {
  for (const it of CATALOGUE.prestige) if (!it.fixed) for (const p of prices('prestige', it, 80)) assert.ok(p >= 1e6 ? p % 5000 === 0 : p % 1000 === 950, it.name + ' ' + p);
  for (const it of CATALOGUE.motors) for (const p of prices('motors', it, 80)) assert.equal(p % 500, 495, it.name + ' ' + p);
  for (const it of CATALOGUE.lot) for (const p of prices('lot', it, 80)) assert.ok(p % 50 === 0 || p % 50 === 45, it.name + ' ' + p);
  // (the same stock for everyone on the same day)
  const a = rng('motors-woodley:123'), b = rng('motors-woodley:123');
  for (let k = 0; k < 10; k++) assert.equal(a(), b());
});

test('the game wiring: the dealers are built, updated, on the maps and in the dev menu', () => {
  const src = f => fs.readFileSync(new URL(`../../../src/${f}`, import.meta.url), 'utf8');
  assert.match(src('app.js'), /G\.dealers = new Dealers\(G\)/);
  assert.match(src('app.js'), /G\.dealers\.update\(dt\)/);
  assert.match(src('player.js'), /v\.forSale && !this\.G\.dealers\?\.raided\?\.\(v\)\)\) continue/);
  assert.match(src('player.js'), /G\.dealers\?\.use\(\)/);
  assert.match(src('mapBlips.js'), /cat: 'dealers'/);
  assert.match(src('devMenu.js'), /'Car dealer'/);
  assert.match(src('tileWorker.js'), /onDealerPlot/);
  assert.match(src('grass.js'), /onDealerPlot/);
});

// (v1.7.1) the showrooms' glass: drawn pane by pane; a shot finds the pane it hits, and the pane goes (out of the walls you
// can't walk through, the alarm on, the police rung); an explosion takes out what's near it; a car for sale got into
// without paying comes off the lot
test('showroom glazing: panes in place of the front walls, shot out and blown in, the doors, a car stolen', async () => {
  const THREE = await import('three/webgpu');
  const { Dealers } = await import('../../../src/dealers.js');
  const reports = [], toasts = [];
  const G = { time: 100, tiles: { extraFootprints: [] }, scene: { add() {} }, camera: { position: { x: 0, y: 0, z: 0 } }, brothers: { me: { x: 0, z: 0, short: 'Cal' }, vehicleOf: () => null },
    wanted: { reportIn: (...a) => reports.push(a) }, hud: { toast: t => toasts.push(t) }, peds: { list: [], disturb() {} }, traffic: { list: [], byId: new Map() } };
  const D = new Dealers(G);
  D.mats = { glass: new THREE.MeshBasicMaterial(), steel: new THREE.MeshBasicMaterial() };
  for (const tier of ['prestige', 'motors']) {
    const S = D.sites.find(s => s.tier === tier);
    S.built = true; S.floorY = 40; S.disposables = []; S.cars = [];
    D.glazing(S, new THREE.Group()); D.footprints(S);
    const Z = S.L.glazing;
    assert.ok(S.panes.length > 8, tier + ': panes');
    // the front's walls are panes now, every one in the plane of the glass, none across the doorway
    for (const q of S.panes.filter(q => q.wall && q.b0 === q.b1)) {
      assert.ok(q.a1 - q.a0 > 0.25, tier + ' pane width');
      for (const [a0, a1] of Z.doors.leaves) assert.ok(q.a1 <= a0 + 0.01 || q.a0 >= a1 - 0.01, tier + ': no pane across the door');
    }
    const nFoot = G.tiles.extraFootprints.length;
    // shot from the forecourt, square on, at chest height, through the middle of the first pane
    const q0 = S.panes.find(q => q.wall && q.b0 === q.b1), am = (q0.a0 + q0.a1) / 2;
    const [ox, oz] = S.w(am, -6), [tx, tz] = S.w(am, q0.b0), L = Math.hypot(tx - ox, tz - oz);
    const o = { x: ox, y: 41.4, z: oz }, d = { x: (tx - ox) / L, y: 0, z: (tz - oz) / L };
    const h = D.glassHit(o, d, 200);
    assert.ok(h && h.q === q0 && Math.abs(h.t - (L - 0.3)) < 0.05, tier + ': the shot finds the pane');
    D.shatter(h.S, h.q, { x: tx, y: 41.4, z: tz }, d);
    assert.ok(q0.broken && !G.tiles.extraFootprints.includes(q0.fp) && G.tiles.extraFootprints.length === nFoot - 1, tier + ': out of the way');
    assert.ok(S.raided && S.alarm > G.time && reports.length, tier + ': the alarm, the police rung');
    assert.equal(D.glassHit(o, d, 200)?.q === q0, false, tier + ': through the hole');
    // a rocket by the door takes the panes near it
    const [bx, bz] = S.w(0, Z.doors.b - 2); D.blast(bx, 41, bz, 6);
    assert.ok(S.panes.some(q => q !== q0 && q.broken), tier + ': blown in');
    G.time += 1000;
  }
  // stolen off the lot: no longer for sale, its slot sold for the period, the alarm
  const S = D.sites.find(s => s.tier === 'motors'); S.raided = false; S.alarm = 0;
  const v = { id: 'x', forSale: { slot: 3, period: 7 }, dealer: S.id };
  D.cards = () => {};
  D.taken(v);
  assert.ok(!v.forSale && !v.dealer && S.raided && G.brothers.me.dealerSold[S.id].s.includes(3));
});
