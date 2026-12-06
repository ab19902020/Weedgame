import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VehicleFires } from '../../../src/vehicleFire.js';
import { racingDriver, prepare } from '../../../src/racing.js';
import { Graffiti, artZone, abutPiece, SHOWCASE } from '../../../src/graffiti.js';
import { PIECES, MURALS } from '../../../src/streetArt.js';

function makeMockG() {
  const traffic = { list: [], byId: new Map() };
  const peds = { list: [], hurt: () => {}, disturb: () => {} };
  return {
    time: 10,
    scene: { add: () => {}, remove: () => {} },
    camera: { position: { x: 0, y: 2, z: 0 } },
    focus: { x: 0, y: 0, z: 0 },
    brothers: { me: { x: 20, y: 0, z: 20, hp: 100, vehicle: null }, cam: { shake: 0 } },
    tiles: { ground: () => 0, heightAt: () => 0 },
    traffic,
    peds,
    fireFx: { explosion: () => {}, burn: () => {}, light: () => {}, puff: () => {}, time: 0 },
    hud: { banner: () => {} },
    audio: { explosion: () => {}, play: () => {}, shot: () => {}, crash: () => {} },
    haptics: { rumble: () => {} },
    events: { emit: () => {} },
    breakables: { debris: { burst: () => {}, spark: () => {} } },
    wanted: { hurt: () => {}, knock: () => {} },
    emergency: { vehicleFire: () => {}, wrecks: [] },
    carDyn: { loose: new Set(), makeLoose: () => ({ vx: 0, vz: 0, w: 0 }) },
  };
}

test('v0.85: VehicleFires.explode() on un-ignited car (RPG/grenade direct hit) does not crash', () => {
  const G = makeMockG();
  const vf = new VehicleFires(G);
  const car = { id: 'c1', x: 5, y: 0, z: 5, heading: 0, def: { L: 4.3, W: 1.9, H: 1.4, mass: 1450, wheels: 4 }, fire: undefined };
  G.traffic.list.push(car);
  G.traffic.byId.set(car.id, car);

  assert.doesNotThrow(() => vf.explode(car, 'player'));
  assert.equal(car.burnt, true);
  assert.equal(car.fire.exploded, true);
  assert.equal(car.fire.by, 'player');
});

test('v0.85: multi-car chain explosion and VehicleFires.update() never crash', () => {
  const G = makeMockG();
  const vf = new VehicleFires(G);
  const cars = [];
  for (let i = 0; i < 4; i++) {
    const c = { id: 'c' + i, x: i * 3.2, y: 0, z: 0, heading: 0, def: { L: 4.3, W: 1.9, H: 1.4, mass: 1450, wheels: 4 } };
    cars.push(c);
    G.traffic.list.push(c);
    G.traffic.byId.set(c.id, c);
  }
  // Primary direct detonation + staggered fuses on nearby cars
  assert.doesNotThrow(() => {
    vf.explode(cars[0], 'player');
    for (let i = 1; i < cars.length; i++) {
      if (!cars[i].burning) vf.ignite(cars[i], { by: 'player', fuse: 0.14 + (i - 1) * 0.16, quiet: true });
      else cars[i].fire.fuse = Math.min(cars[i].fire.fuse, 0.14 + (i - 1) * 0.16);
    }
    for (let step = 0; step < 30; step++) vf.update(0.05);
  });
  for (const c of cars) {
    assert.equal(c.burnt, true, `${c.id} should have cleanly detonated in chain reaction`);
  }
});

test('v0.85: First-person & sniper view synchronously hides Cal rig root and skips 3rd-person pose()', () => {
  const playerSrc = fs.readFileSync('src/player.js', 'utf8');
  const combatSrc = fs.readFileSync('src/combat.js', 'utf8');

  // (v1.5.0: in first person the scope takes over once its eyepiece is near the eye, 0.7 of the way up; 0.16 over the shoulder)
  assert.match(playerSrc, /scopeActive\s*=\s*isScoped\s*&&\s*ab\s*>\s*\(fpView \? 0\.7 : 0\.16\)/);
  assert.match(playerSrc, /rigSlot\?\.root.*rigSlot\.root\.visible\s*=\s*!hideHero/s);
  assert.match(combatSrc, /if\s*\(B\?\.firstPerson\s*\|\|\s*B\?\.scopeActive\)\s*\{/);
  assert.match(combatSrc, /chainIdx\s*===\s*0/);
});

test('v0.85: Race AI cuts inside apexes and takes clear chord shortcuts toward checkpoints', () => {
  // (v0.89: a shortcut is only taken while the chord stays on the road: the v0.85 version cut across verges and grass)
  const mk = (id, line) => prepare({ id, name: id, kind: 'sprint', start: 0, checkpoints: [20], line });
  const drive = (R, tiles) => {
    const r = { i: 1, cp: 0, lat: 0, grip: 1.05, pace: 1.05, brakeG: 0.7 };
    const v = { model: 'porsche911', x: R.X[1], z: R.Z[1], heading: Math.atan2(R.Z[2] - R.Z[1], R.X[2] - R.X[1]) };
    const ph = { vx: Math.cos(v.heading) * 20, vz: Math.sin(v.heading) * 20, surf: 1 };
    return racingDriver(R, r, v, ph, [], 1 / 60, tiles).steer;
  };
  const blockingTiles = { buildingsNear: (_x, _z, _r, cb) => cb() };
  // a line weaving +-1.5 m down a wide road (half-width 4.5 m): the straight chord stays on the tarmac, so the AI
  // takes it (and falls back to the line when a building blocks it)
  const weave = [];
  for (let i = 0; i <= 40; i++) weave.push([i * 3.0, 0, (i % 2 ? 1.5 : -1.5), 4.5]);
  const W = mk('test-weave', weave);
  assert.notEqual(drive(W, null), drive(W, blockingTiles), 'AI steering should adapt when a clear shortcut chord is available');
  // a 24 m bulge in a 4.5 m road: cutting straight across it would leave the road, so the AI follows the road
  const bulge = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; bulge.push([i * 3.0, 0, Math.sin(t * Math.PI) * 24, 4.5]); }
  const B = mk('test-bulge', bulge);
  assert.equal(drive(B, null), drive(B, blockingTiles), 'AI must not cut across off the road');
});

test('v0.85: Car Garages include upgraded exterior canopy/signage and interior workshop props', () => {
  const garageSrc = fs.readFileSync('src/garage.js', 'utf8');
  assert.match(garageSrc, /SPRAY BOOTH\s*·\s*PERFORMANCE\s*·\s*TUNING/);
  assert.match(garageSrc, /Exterior cantilevered entrance canopy/);
  assert.match(garageSrc, /Diagnostic ECU tuning trolley/);
  assert.match(garageSrc, /Wall-mounted chrome alloy wheel display board/);
  assert.match(garageSrc, /Cylindrical blue air compressor tank/);
});

test('v0.96: street art goes under the bridges by the Showcase, in the towns, and not out in the country', () => {
  assert.equal(artZone(SHOWCASE.x + 50, SHOWCASE.z), 2);
  assert.equal(artZone(-7425, -2449), 1);          // Reading town centre
  assert.equal(artZone(-20000, 9000), 0);
  // by the Showcase every wide, tall abutment gets a mural; narrow or low ones a smaller piece; none out of town
  for (let h = 0; h < 50; h++) assert.ok(MURALS.includes(abutPiece(h * 7919, 2, 10, 4)));
  assert.ok(PIECES[abutPiece(3, 2, 4, 2)]);
  assert.equal(abutPiece(5, 0, 10, 4), null);
  // spots from a tile's abutments are shown near the focus, facing into the span
  const G = makeMockG(); G.focus = { x: SHOWCASE.x, y: 0, z: SHOWCASE.z };
  G.tiles = { listeners: [], terrain: () => 40, buildingsNear: () => {} };
  const gr = new Graffiti(G);
  const ox = Math.floor(SHOWCASE.x / 256) * 256, oz = Math.floor(SHOWCASE.z / 256) * 256;
  gr.onTile({ key: 't', lod: 0, data: { ox, oz, abuts: new Float32Array([SHOWCASE.x - ox + 10, SHOWCASE.z - oz, 1, 0, 6, 40, 46]), piers: new Float32Array(0) } });
  gr.update(2.0);
  assert.equal(gr.active.size, 1);
  const m = [...gr.active.values()][0];
  assert.ok(Math.abs(m.rotation.y - Math.PI / 2) < 1e-6);
  assert.ok(m.scale.y <= 46 - 40 && m.scale.x <= 12);
});
