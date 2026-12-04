// v0.98 karting: the four layouts, the venues' plots, the karts' liveries, the physics' hooks (decks, barriers,
// surface) and the race each venue hands racing.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KART_TRACKS, sampleTrack, checkTrack, gridSlots, DECK_CLEAR, MAX_GRADE } from '../../../src/kartTracks.js';
import { KART_SITES, onKartPlot, kartLocal } from '../../../src/kartSites.js';
import { KART_LIVERIES } from '../../../src/kartModel.js';
import { KartVenue, Karting } from '../../../src/karting.js';
import { MODELS } from '../../../src/vehicles.js';
import { HANDLING, params } from '../../../src/carPhysics.js';

const G = { tiles: { extraDecks: null }, world: { s: { wet: 0 } } };

test('three indoor tracks and one outdoor, all different, all pass the layout checks', () => {
  const ids = Object.keys(KART_TRACKS);
  assert.equal(ids.filter(k => KART_TRACKS[k].kind === 'indoor').length, 3);
  assert.equal(ids.filter(k => KART_TRACKS[k].kind === 'outdoor').length, 1);
  const lengths = new Set();
  for (const id of ids) {
    const T = KART_TRACKS[id], L = sampleTrack(T, 1), r = checkTrack(T);
    assert.deepEqual(r, [], `${id}: ${JSON.stringify(r)}`);
    lengths.add(Math.round(L.total / 10));
    if (T.kind === 'indoor') {
      // each indoor track goes up and over itself: somewhere a raised part passes over another with headroom
      assert.ok(Math.max(...L.Y) >= DECK_CLEAR, `${id}: a deck at least ${DECK_CLEAR} m up`);
      for (let j = 0; j < L.n; j++) { const k = (j + 1) % L.n; assert.ok(Math.abs(L.Y[k] - L.Y[j]) / L.ds <= MAX_GRADE + 1e-3, `${id}: grade at ${j}`); }
    }
  }
  assert.equal(lengths.size, ids.length, 'every track a different length');
});

test('every venue has a plot, a door and a grid of eight inside its walls', () => {
  for (const [id, s] of Object.entries(KART_SITES)) {
    const v = new KartVenue(G, id, s);
    assert.ok(onKartPlot(v.doorX, v.doorZ), `${id}: its door is on its plot`);
    assert.ok(onKartPlot(s.x, s.z), `${id}: its middle is on its plot`);
    assert.ok(!onKartPlot(s.x + 2000, s.z + 2000), `${id}: far away isn't`);
    const slots = gridSlots(v.L, 8); assert.equal(slots.length, 8);
    for (const [lx, lz] of slots) { assert.ok(Math.abs(lx) < v.box.W / 2 && Math.abs(lz) < v.box.D / 2, `${id}: grid slot inside`); }
    // world <-> local round trip
    const [x, z] = v.w(12, -7), [a, b] = kartLocal(v, x, z);
    assert.ok(Math.abs(a - 12) < 1e-6 && Math.abs(b + 7) < 1e-6);
  }
});

test('the decks: a hall floor everywhere inside, and the bridge over the lower track at its own height', () => {
  const v = new KartVenue(G, 'flyover', KART_SITES.flyover), L = v.L;
  const out = []; v.decks(v.site.x, v.site.z, out);
  assert.ok(out.includes(v.floorY), 'the floor');
  // the highest point of the track: a deck there at its height, and the floor below
  let j = 0; for (let k = 0; k < L.n; k++) if (L.Y[k] > L.Y[j]) j = k;
  const [x, z] = v.w(L.X[j], L.Z[j]), d = []; v.decks(x, z, d);
  assert.ok(d.some(y => Math.abs(y - (v.floorY + L.Y[j])) < 0.15), `deck at ${L.Y[j]} m: ${d}`);
  assert.ok(d.includes(v.floorY));
  // outside the hall: nothing
  const o = []; const [fx, fz] = v.w(0, -v.box.D / 2 - 20); v.decks(fx, fz, o); assert.equal(o.length, 0);
});

test('barriers along the track at their level, never across another part of it', () => {
  for (const id of ['flyover', 'skyline', 'warehouse']) {
    const v = new KartVenue(G, id, KART_SITES[id]), L = v.L;
    assert.ok(v.walls.length > L.total / 2, `${id}: ${v.walls.length} barrier pieces`);
    for (const l of v.barrierLines()) for (const [px, pz, y] of l) {
      for (let k = 0; k < L.n; k += 2) {
        if (Math.abs(L.Y[k] - y) > 1.4) continue;
        assert.ok(Math.hypot(L.X[k] - px, L.Z[k] - pz) >= L.HW[k] + 0.1, `${id}: a barrier on the track at ${k}`);
      }
    }
    // a kart on the deck is fenced in by that deck's barriers; one on the floor below isn't fenced by them
    let j = 0; for (let k = 0; k < L.n; k++) if (L.Y[k] > L.Y[j]) j = k;
    const [x, z] = v.w(L.X[j], L.Z[j]), up = [], down = [];
    v.gather({ x, z, y: v.floorY + L.Y[j] }, 6, up); v.gather({ x, z, y: v.floorY }, 6, down);
    const deckWalls = up.filter(w => w.tall < 99), floorWalls = down.filter(w => w.tall < 99);
    assert.ok(deckWalls.length > 0, `${id}: walls by the deck`);
    assert.ok(!floorWalls.some(w => deckWalls.includes(w) && Math.abs(w.y - v.floorY) > 1.4), `${id}: the deck's barriers aren't in the way below`);
  }
});

test('surface: polished concrete in the halls grips less than the outdoor tarmac, the grass far less', () => {
  const hall = new KartVenue(G, 'warehouse', KART_SITES.warehouse), ph = {};
  const [x, z] = hall.w(hall.L.X[0], hall.L.Z[0]);
  assert.ok(hall.surface({ x, z, y: hall.floorY }, ph)); const indoor = ph.surf;
  const out = new KartVenue(G, 'downs', KART_SITES.downs), q = {};
  const [ox, oz] = out.w(out.L.X[0], out.L.Z[0]); assert.ok(out.surface({ x: ox, z: oz, y: 0 }, q)); const tar = q.surf;
  const h = out.L.H[0], o = out.L.HW[0] + 4, [gx, gz] = out.w(out.L.X[0] - Math.sin(h) * o, out.L.Z[0] + Math.cos(h) * o), r = {};
  assert.ok(out.surface({ x: gx, z: gz, y: 0 }, r));
  assert.ok(indoor < tar && r.surf < indoor && r.soft, `${indoor} ${tar} ${r.surf}`);
});

test('a race for each venue: a line round the track, eight grid places, checkpoints in order', () => {
  for (const [id, s] of Object.entries(KART_SITES)) {
    const v = new KartVenue(G, id, s), R = v.race();
    assert.equal(R.kart, v); assert.equal(R.grid.length, 8); assert.ok(R.laps >= 4);
    assert.ok(Math.abs(R.total - v.L.total) < 12, `${id}: ${R.total} vs ${v.L.total}`);
    for (let k = 1; k < R.checkpoints.length - 1; k++) assert.ok(R.checkpoints[k] > R.checkpoints[k - 1]);
    // the speeds the line allows: a kart's hairpins slow, its straights quick
    const lo = Math.min(...R.VMAX), hi = Math.max(...R.VMAX);
    assert.ok(lo > 4 && lo < 9 && hi > 14, `${id}: ${lo.toFixed(1)}..${hi.toFixed(1)} m/s`);
    // each grid slot behind the line, facing along it
    for (const [gx, gz, hd, i] of R.grid) {
      assert.ok(i >= 0 && i < R.n);
      const a = (i + 1) % R.n, lh = Math.atan2(R.Z[a] - R.Z[i], R.X[a] - R.X[i]);
      assert.ok(Math.abs(Math.atan2(Math.sin(hd - lh), Math.cos(hd - lh))) < 0.5, `${id}: slot heading`);
      assert.ok(Math.hypot(gx - R.X[i], gz - R.Z[i]) < 4);
    }
  }
});

test('twelve kart liveries, no two alike; a kart that drives like one', () => {
  assert.ok(KART_LIVERIES.length >= 12);
  assert.equal(new Set(KART_LIVERIES.map(l => l.body)).size, KART_LIVERIES.length);
  assert.equal(new Set(KART_LIVERIES.map(l => l.name)).size, KART_LIVERIES.length);
  const d = MODELS.kart; assert.ok(d && d.noTraffic && d.prop === 'kart' && d.L < 2);
  const P = params('kart'), O = params('kart', 'kartOut');
  assert.ok(HANDLING.kart.kart && P.gears === 1 && P.vmax < 22 && O.vmax > P.vmax && O.kw > P.kw);
  // power to weight: about 30 kW a tonne indoors (a 270 cc rental), more outdoors
  assert.ok(P.kw / (P.m / 1000) > 25 && P.kw / (P.m / 1000) < 40);
});

test('the karting hooks chain onto the station platforms already there', () => {
  const tiles = { extraDecks: (x, z, out) => { out.push(-99); return out; } }, K = new Karting({ tiles, world: { s: {} } });
  K.hook(); K.hook();
  const v = K.venues[0], out = []; tiles.extraDecks(v.site.x, v.site.z, out);
  assert.ok(out.includes(-99) && out.includes(v.floorY) && out.filter(y => y === -99).length === 1);
});

// (v1.2.8) the venues join the tiles' deck sources once, however often hook() runs and whatever else joins: they used
// to re-wrap tiles.extraDecks whenever the skatepark had wrapped it since, two layers a frame, so the ground queries
// slowed the longer the game ran
test('the karting decks are added once, not chained again every frame', async () => {
  const { Tiles } = await import('../../../src/tiles.js');
  const tiles = { extraDecks: (x, z, out) => { out.push(-99); return out; }, addDecks: Tiles.prototype.addDecks, moreDecks: Tiles.prototype.moreDecks };
  const K = new Karting({ tiles, world: { s: {} } });
  let other = 0; const park = (x, z, out) => { other++; return out; };
  for (let f = 0; f < 200; f++) { K.hook(); tiles.addDecks(park); }
  assert.equal(tiles.deckProviders.length, 2);
  const v = K.venues[0], out = []; tiles.moreDecks(v.site.x, v.site.z, out);
  assert.equal(other, 1);
  assert.equal(out.filter(y => y === -99).length, 1);
  assert.equal(out.filter(y => y === v.floorY).length, 1);
});
