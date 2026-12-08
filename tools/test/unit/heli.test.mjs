// The helicopters (src/heli.js): the police one and the air ambulance are separate, both can be up at once; the air
// ambulance is only called to a scene with more than one dead, puts down on open ground near it (not on a building,
// not among trees, not in the water, clear of cars), sits there a while and goes.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { Heli } from '../../../src/heli.js';

function world() {
  const flat = 12;
  // a building over the scene (|x|, |z| < 20), the river to the west (x < -60), trees along z = 40
  const trees = []; for (let x = -60; x <= 60; x += 6) trees.push([x, 40, 10]);
  const tiles = {
    ground: () => flat,
    landcover: (x) => x < -60 ? 4 : 7,
    buildingAt: (x, z) => Math.abs(x) < 20 && Math.abs(z) < 20 ? {} : null,
    tileAt: () => ({ trees }),
  };
  const me = { x: 0, z: 0 };
  const G = { scene: { add() {} }, tiles, focus: me, brothers: { me }, camera: { position: new THREE.Vector3(0, 2, 0) }, hud: { toast() {}, banner() {} },
    traffic: { list: [{ x: 30, z: 0 }] }, police: { incidents: [] }, wanted: { level: 0 }, U: null, time: 0 };
  return { G, flat };
}
// a stand-in airframe (the real one's a GLB)
function rig(H) {
  const m = new THREE.Object3D(), spr = () => ({ material: { opacity: 0 }, getWorldPosition: v => v.set(0, 0, 0) });
  H.model = m; H.lights = { beacon: spr(), strobe: spr(), lamp: spr() };
  H.beam = new THREE.Object3D(); H.beam.material = {}; H.pool = new THREE.Object3D(); H.pool.material = {};
}
const dead = () => ({ dead: true }), hurt = () => ({ dead: false });

test('one dead is the road ambulance’s; two dead bring the air ambulance', () => {
  const { G } = world(), H = new Heli(G, 'ambulance'); rig(H);
  G.police.incidents.push({ x: 0, z: 0, t: 5, status: 'attending', injury: true, patients: [dead(), hurt()], label: 'Shooting' });
  H.update(2.1); assert.equal(H.mode, 'off', 'not for one dead');
  G.police.incidents[0].patients.push(dead());
  H.update(2.1); assert.notEqual(H.mode, 'off', 'called to two dead');
  assert.ok(H.pad, 'somewhere to land');
});

test('it lands on open ground near the scene: off the building, out of the trees and the water, clear of the car', () => {
  const { G, flat } = world(), H = new Heli(G, 'ambulance'); rig(H);
  assert.ok(H.callOut(0, 0, null, 'test'));
  const P = H.pad, d = Math.hypot(P.x, P.z);
  assert.ok(d < 130, 'near the scene');
  for (let a = 0; a < 8; a++) assert.equal(G.tiles.buildingAt(P.x + Math.cos(a) * 9, P.z + Math.sin(a) * 9), null, 'clear of the building');
  assert.ok(P.x > -60, 'not in the river');
  assert.ok(Math.abs(P.z - 40) > 11, 'not among the trees');
  assert.ok(Math.hypot(P.x - 30, P.z) > 10, 'clear of the car');
  assert.equal(P.y, flat);
  // fly it: in, down, on the ground a while, then up and away
  const seen = new Set();
  for (let i = 0; i < 60 * 400 && H.mode !== 'off'; i++) {
    H.update(1 / 30); seen.add(H.mode);
    if (H.mode === 'landed') assert.ok(Math.abs(H.p.y - flat) < 0.05 && Math.hypot(H.p.x - P.x, H.p.z - P.z) < 2, 'down on the spot');
    G.camera.position.set(0, 2, 0);
  }
  for (const m of ['inbound', 'approach', 'descend', 'landed', 'lift', 'leave']) assert.ok(seen.has(m), 'went through ' + m);
});

test('the police helicopter and the air ambulance are up at the same time', () => {
  const { G } = world(), P = new Heli(G, 'police'), A = new Heli(G, 'ambulance'); rig(P); rig(A);
  G.wanted = { level: 5, phase: 'active', last: { x: 0, z: 0 }, searchR: () => 100 };
  G.brothers.vehicleOf = () => null;
  A.callOut(0, 0, null, 'test');
  for (let i = 0; i < 300; i++) { P.update(1 / 30); A.update(1 / 30); }
  assert.equal(P.mode, 'police'); assert.ok(P.up);
  assert.ok(['inbound', 'approach', 'descend', 'landed'].includes(A.mode)); assert.equal(A.up, false, 'the air ambulance isn’t air support');
});

// (v1.7.5) shot down: with a gun as well as a rocket, and the crew die in it. The air ambulance's job is over (it
// never lands at that scene or its own wreck, and the next one's a while coming); the wreck burns where it lands
test('a helicopter shot down: enough rounds bring it down, the job ends, nobody comes to the wreck', async () => {
  const { Heli } = await import('../../../src/heli.js');
  const { Group } = await import('three/webgpu');
  const banners = [], crimes = [];
  const G = { time: 100, scene: new Group(), hud: { banner: (t) => banners.push(t) }, wanted: { crime: (...a) => crimes.push(a) } };
  const H = new Heli(G, 'ambulance'), model = H.model = new Group();
  H.beam = new Group(); H.pool = new Group(); H.mode = 'descend'; H.p.set(500, 30, 200);
  const inc = { x: 520, z: 210, injury: true, patients: [{ dead: true }, { dead: true }], status: 'open', t: 5 };
  H.job = { inc, x: inc.x, z: inc.z }; H.pad = { x: 515, y: 0, z: 205 };
  let shots = 0; while (!H.hurt(model, 40) && shots < 200) shots++;
  assert.ok(shots >= 12 && shots <= 30, 'a rifle magazine or so brings it down: ' + shots);
  assert.ok(H.takeDown(model));
  assert.equal(H.mode, 'off'); assert.equal(H.job, null); assert.equal(H.pad, null); assert.equal(model.visible, false);
  assert.ok(H.served.has(inc), 'never comes back for the scene it was flying to');
  assert.ok(H.returnDelay >= 300, 'another air ambulance is a good while coming');
  assert.match(banners[0], /Air ambulance down/); assert.equal(crimes.length, 1);
  // a new scene right by the wreck (it took people with it): no air ambulance lands there
  G.police = { incidents: [{ x: 505, z: 198, injury: true, patients: [{ dead: true }, { dead: true }], status: 'open', t: 1 }] };
  G.focus = { x: 500, z: 200 };
  assert.equal(H.scene(), null);
  G.time += 2000; assert.ok(H.scene(), 'long after, a scene there is served again');
  assert.equal(H.hurt(model, 40), false, 'nothing to hit once it\'s down');
});

test('the wreck spins down on fire, blows up, lies burning and burnt black, rotor gone, then smoke, then cleared', async () => {
  const { AircraftCrash } = await import('../../../src/aircraftCrash.js');
  const { Group, Mesh, BoxGeometry, MeshStandardMaterial, Vector3 } = await import('three/webgpu');
  const src = new Group(), mat = new MeshStandardMaterial({ color: 0xffd200 }), body = new Mesh(new BoxGeometry(4, 2, 1.6), mat);
  const rotor = new Group(); rotor.name = 'spin'; const tail = new Group(); tail.name = 'tail';
  src.add(body, rotor, tail); src.position.set(0, 60, 0);
  let burns = 0, blasts = 0; const cam = { position: new Vector3(30, 2, 0) };
  const G = { scene: new Group(), camera: cam, tiles: { ground: () => 0, waterLevel: () => null },
    fireFx: { burn: () => burns++, puff() {}, explosion() {} }, audio: {}, combat: { detonate: () => blasts++ } };
  const W = new AircraftCrash(G, src, new Vector3(20, 0, 0), new Vector3(0, 60, 0), { heli: true, shot: true });
  assert.equal(W.model.getObjectByName('tail').visible, false, 'the tail rotor\'s shot away');
  let i = 0; for (; i < 2000 && !W.surface; i++) W.update(1 / 30);
  assert.equal(W.surface, 'land'); assert.equal(blasts, 1); assert.ok(burns > 10, 'on fire all the way down');
  const wbody = W.model.children[0];
  assert.notEqual(wbody.material, mat, 'its own charred material'); assert.ok(wbody.material.color.r < 0.03 && !wbody.material.map, 'soot black, the paint gone');
  assert.equal(mat.color.getHex(), 0xffd200, 'the flying one untouched');
  assert.equal(W.model.getObjectByName('spin').visible, false, 'the rotor torn off');
  for (i = 0; i < 30 * 30; i++) assert.ok(W.update(1 / 30));
  assert.ok(W.fire.heat > 0.2, 'still well alight half a minute on');
  for (i = 0; i < 30 * 60; i++) W.update(1 / 30);
  assert.equal(W.fire.heat, 0); assert.ok(W.fire.smoke > 0, 'smouldering');
  for (i = 0; i < 30 * 240; i++) W.update(1 / 30);
  assert.equal(W.update(1 / 30), true, 'kept while you\'re stood by it');
  cam.position.set(900, 2, 0);
  assert.equal(W.update(1 / 30), false, 'cleared once you\'re away');
  W.dispose();
});
