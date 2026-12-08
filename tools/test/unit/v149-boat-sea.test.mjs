import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Boat, BOAT, MOORINGS, seaHeight } from '../../../src/boat.js';
import { WAKE, WAKE_N, wakeSplat } from '../../../src/wakeMap.js';

// a bare world for the boat: deep water everywhere but a beach beyond x = 400
function world(shore = 400) {
  return {
    island: { seaY: 12 }, time: 0, camera: { position: { x: 0, z: 0 } },
    tiles: { terrain: (x) => (x > shore ? 13 : 0), ground: () => 0 },
    scene: { add() {} },
  };
}
const boat = (G, o = {}) => ({ x: 0, z: 0, h: 0, vx: 0, vz: 0, r: 0, y: 12, vy: 0, pitch: 0, roll: 0, trim: 0, ...o });
function run(B, b, secs, ctl, dt = 1 / 60) { for (let t = 0; t < secs; t += dt) { B.G.time += dt; B.drive(b, dt, ctl); } return Math.hypot(b.vx, b.vz); }

test('v1.4.9 boat: gets up on the plane and runs to some 45 knots flat out', () => {
  const G = world(1e9), B = new Boat(G), b = boat(G);
  const v5 = run(B, b, 5, { gas: 1, brake: 0, steer: 0 });
  assert.ok(v5 > 8 && v5 < 20, `5 s from rest: ${v5.toFixed(1)} m/s`);
  const top = run(B, b, 40, { gas: 1, brake: 0, steer: 0 });
  assert.ok(top > 21 && top < 26, `top speed ${top.toFixed(1)} m/s (${(top * 1.944).toFixed(0)} knots)`);
  // it comes off the throttle and settles to a stop
  run(B, b, 40, { gas: 0, brake: 0, steer: 0 });
  assert.ok(Math.hypot(b.vx, b.vz) < 1.5);
});

test('v1.4.9 boat: bow up climbing over its bow wave, flatter on the plane; banks into a turn', () => {
  const G = world(1e9), B = new Boat(G), b = boat(G);
  let maxTrim = 0;
  for (let t = 0; t < 4; t += 1 / 60) { G.time += 1 / 60; B.drive(b, 1 / 60, { gas: 1, brake: 0, steer: 0 }); maxTrim = Math.max(maxTrim, b.trim); }
  run(B, b, 25, { gas: 1, brake: 0, steer: 0 });
  assert.ok(maxTrim > 0.07 && b.trim < maxTrim * 0.6, `hump trim ${maxTrim.toFixed(3)}, planing ${b.trim.toFixed(3)}`);
  const h0 = b.h; run(B, b, 1.5, { gas: 1, brake: 0, steer: 1 });
  assert.ok(b.h > h0 + 0.3, 'steering to starboard turns it (+h)');
  assert.ok(b.roll > 0.04, `banks into the turn (starboard down): ${b.roll.toFixed(3)}`);
});

test('v1.4.9 boat: the brake held at a standstill goes astern; the shallows stop it', () => {
  const G = world(1e9), B = new Boat(G), b = boat(G);
  run(B, b, 4, { gas: 0, brake: 1, steer: 0 });
  assert.ok(b.vx < -0.5, `astern: ${b.vx.toFixed(2)}`);
  const G2 = world(60), B2 = new Boat(G2), b2 = boat(G2);
  run(B2, b2, 20, { gas: 1, brake: 0, steer: 0 });
  assert.ok(b2.x + BOAT.bow < 62, `grounded short of the beach: bow at ${(b2.x + BOAT.bow).toFixed(1)}`);
});

test('v1.4.9 boat: the swell matches the sea shader\'s, damped in the shallows', () => {
  let lo = 0, hi = 0;
  for (let i = 0; i < 400; i++) { const h = seaHeight(i * 7.3, i * 3.1, i * 0.37); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  assert.ok(hi > 0.3 && hi < 0.75 && lo < -0.3, `swell ${lo.toFixed(2)}..${hi.toFixed(2)}`);
  assert.ok(Math.abs(seaHeight(5, 9, 2, 0, 0.1)) < Math.abs(seaHeight(5, 9, 2, 0, null)) + 1e-9);
  const island = fs.readFileSync('src/island.js', 'utf8');
  for (const k of ['0.085, 0.052', '-0.048, 0.105', '0.16, -0.11']) assert.ok(island.includes(k), `island.js swell train ${k}`);
});

test('v1.4.9 wake: painted into the sea\'s wake map, read by the ocean shader', () => {
  WAKE.origin.value.set(0, 0); WAKE.data.fill(0);
  wakeSplat(100, 100, 3, 1);
  const k = (Math.floor(100 / 2) * WAKE_N + Math.floor(100 / 2)) * 4;
  assert.ok(WAKE.data[k] > 150);
  assert.equal(WAKE.data[0], 0);
  const island = fs.readFileSync('src/island.js', 'utf8');
  assert.match(island, /WAKE\.tex/);
  assert.match(island, /\.add\(wakeFoam\)/);
});

test('v1.4.9 boats and beaches: the models, the moorings, the wiring', () => {
  for (const f of ['www/props/boats/speedboat.glb', 'www/props/boats/distant.glb', 'www/props/beach/beach.glb', 'tools/boats/boats_blender.py']) assert.ok(fs.existsSync(f), f);
  const glb = fs.readFileSync('www/props/boats/speedboat.glb'), json = JSON.parse(glb.slice(20, 20 + glb.readUInt32LE(12)));
  const names = json.nodes.map(n => n.name);
  for (const n of ['wheel', 'prop_L', 'prop_R', 'hull', 'console']) assert.ok(names.includes(n), `speedboat node ${n}`);
  const d = fs.readFileSync('www/props/boats/distant.glb'), dj = JSON.parse(d.slice(20, 20 + d.readUInt32LE(12)));
  for (const n of ['yacht', 'trawler', 'ferry', 'cargo']) assert.ok(dj.nodes.some(x => x.name === n), `distant ${n}`);
  const bch = fs.readFileSync('www/props/beach/beach.glb'), bj = JSON.parse(bch.slice(20, 20 + bch.readUInt32LE(12)));
  for (const n of ['chair_a', 'chair_b', 'chair_c', 'parasol_a', 'windbreak']) assert.ok(bj.nodes.some(x => x.name === n), `beach ${n}`);
  assert.ok(MOORINGS.includes('beach-palmpoint') && MOORINGS.length >= 5);
  const app = fs.readFileSync('src/app.js', 'utf8'), player = fs.readFileSync('src/player.js', 'utf8'), hud = fs.readFileSync('src/hud.js', 'utf8');
  assert.match(app, /G\.boat = new Boat\(G\)/); assert.match(app, /G\.boat\.update\(dt\)/);
  assert.match(app, /new DistantBoats\(G\)/); assert.match(app, /new BeachProps\(G\)/);
  assert.match(player, /G\.boat\?\.control\(dt, input\)/); assert.match(player, /G\.boat\?\.use\(\)/);
  assert.match(hud, /drive=\(inCar&&!ride\)\|\|!!G\.boat\?\.driving/);
});
