// (v1.6.1) The parachute as a real one (src/parachute.js): out of the aircraft, the pull, the canopy filling over a
// second, then flying it. Its risers come down to his harness at the shoulders (not to two points in the air), its
// lines bunch through the slider to the risers' links, the canopy swings out with him into a turn (it rolled the
// wrong way before), the toggles pull the trailing edge down, and the wing itself is a wing: thick at the front,
// pillowed between its ribs, arched across its span.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { Parachute, wingPoint, pillow, topH, botH, brakeAt } from '../../../src/parachute.js';
import { RiggedPeople, ROLES } from '../../../src/riggedPeople.js';

function world() {
  const me = { x: 0, y: 600, z: 0 };
  const G = {
    scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(60, 1.6, 0.1, 5000), time: 0,
    tiles: { terrain: () => 0, ground: () => 0, waterLevel: () => null, insideBuilding: () => false },
    brothers: { me, actor: [{ id: 'brother0', t: 0 }], active: 0, cam: { yaw: Math.PI }, vel: { x: 0, z: 0 },
      followCam(dt, x, y, z, dist, h) { G.camera.position.set(x - Math.cos(h || 0) * dist, y + 1.6, z - Math.sin(h || 0) * dist); } },
    hud: { toast() {} }, haptics: { rumble() {}, hit() {} },
  };
  G.camera.position.set(-12, 604, 0);
  return G;
}
const input = (x = 0, y = 0, pull = false) => ({ axis: () => ({ x, y }), consume: k => pull && k === 'use' });
const step = (P, n, inp) => { for (let i = 0; i < n; i++) P.control(1 / 60, inp); };
// the strips drawn this frame: start centre, end centre, colour (the lines grey, the risers black, the brake lines
// orange, the toggles yellow, the bridle white)
function strips(P) {
  const S = P.c.strips, A = S.pos.array, C = S.col.array, out = [];
  for (let q = 0; q < S.n; q++) {
    const v = k => new THREE.Vector3(A[(q * 4 + k) * 3], A[(q * 4 + k) * 3 + 1], A[(q * 4 + k) * 3 + 2]);
    const a = v(0).add(v(1)).multiplyScalar(0.5), b = v(2).add(v(3)).multiplyScalar(0.5);
    out.push({ a, b, c: [C[q * 12], C[q * 12 + 1], C[q * 12 + 2]] });
  }
  return out;
}
const near = (c, r, g, b) => Math.abs(c[0] - r) < 0.01 && Math.abs(c[1] - g) < 0.01 && Math.abs(c[2] - b) < 0.01;
// how many separate points (a centimetre apart or more) among these
function points(list) {
  const pts = [];
  for (const p of list) if (!pts.some(o => o.distanceTo(p) < 0.01)) pts.push(p);
  return pts.length;
}

test('the wing: thick at the front and thin at the back, pillowed between the ribs, arched across', () => {
  assert.ok(topH(0.25) - botH(0.25) > 0.3 && topH(0.25) - botH(0.25) < 0.6, 'about 15% thick near the front');
  assert.ok(topH(0.97) - botH(0.97) < 0.06, 'thin at the trailing edge');
  assert.ok(pillow(-1) < 1e-9 && pillow(1) < 1e-9 && Math.abs(pillow(-1 + 1 / 7)) < 1e-9, 'pinched at the ribs');
  assert.ok(pillow(-1 + 0.5 / 7) > 0.99, 'full between them');
  const mid = wingPoint(0, 0.5, 0), tip = wingPoint(1, 0.5, 0);
  assert.ok(tip.y < mid.y - 1, 'the tips droop: arched across its span');
  assert.ok(Math.abs(tip.z - 4.2) < 0.4, 'half its span out to its right');
  assert.ok(wingPoint(0, 0, 0).x > wingPoint(0, 1, 0).x, 'the leading edge forward');
  assert.equal(brakeAt(0.8, 0.3, 1, 1), 0, 'the brakes only take the back of it');
  assert.ok(brakeAt(0.8, 1, 0, 1) > 0.4 && brakeAt(-0.8, 1, 0, 1) === 0, 'the right toggle pulls the right side down');
});

test('bail out, pull, fly it: risers to the harness, lines through the slider, the canopy over him', () => {
  const G = world(), P = new Parachute(G), me = G.brothers.me;
  P.start({ x: 0, y: 600, z: 0 }, new THREE.Vector3(40, 0, 0), 0, 'plane');
  assert.ok(P.c.cg.visible, 'the container on his back from the off');
  step(P, 90, input());
  assert.equal(P.state, 'fall'); assert.ok(!P.c.grp.visible, 'no canopy in the free fall');
  P.control(1 / 60, input(0, 0, true));
  assert.equal(P.state, 'canopy');
  // a quarter of a second in: the bag and lines going up, the canopy still bunched
  step(P, 15, input());
  assert.ok(P.c.grp.scale.z < 0.5, 'still bunched as the lines stretch');
  step(P, 120, input());
  assert.equal(P.open, 1);
  const g = P.c.grp, rel = g.position.clone().sub(new THREE.Vector3(me.x, me.y, me.z));
  assert.ok(rel.y > 7.5 && rel.y < 8.8, `the canopy ${rel.y.toFixed(2)} m over his feet`);
  assert.ok(Math.abs(g.scale.z - 1) < 0.01 && Math.abs(g.scale.x - 1) < 0.01, 'fully spread');
  const L = strips(P);
  assert.ok(L.length >= 50, `${L.length} strips: lines, slider, risers, brake lines, toggles, bridle`);
  // the risers: black webbing, each ending at a shoulder (1.47 m up, 0.16 m either side, standing in it)
  const ris = L.filter(s => near(s.c, 0.05, 0.05, 0.056));
  assert.equal(ris.length, 4, 'four risers');
  for (const r of ris) {
    const end = r.b.clone().sub(new THREE.Vector3(me.x, me.y, me.z));
    assert.ok(Math.abs(end.y - 1.47) < 0.02 && Math.abs(Math.abs(end.z) - 0.16) < 0.02, `a riser ends at his shoulder (${end.toArray().map(v => v.toFixed(2))})`);
    assert.ok(r.a.y - r.b.y > 0.45, 'and runs up half a metre to its link');
  }
  // the 32 suspension lines, from 32 points on the bottom skin to the slider's four grommets
  const lines = L.filter(s => near(s.c, 0.36, 0.36, 0.38));
  assert.equal(lines.length, 32, 'four rows of lines on eight ribs');
  assert.equal(points(lines.map(s => s.a)), 32, 'each from its own point on the canopy');
  assert.equal(points(lines.map(s => s.b)), 4, 'bunched to the four grommets');
  for (const s of lines) assert.ok(s.a.y > g.position.y - 1.6 && s.a.y < g.position.y + 0.3, 'hanging from the bottom skin');
  // the brake lines: ten off the trailing edge, into the two cascades, down to the two toggles
  const brk = L.filter(s => near(s.c, 0.82, 0.4, 0.12));
  assert.equal(brk.length, 12); assert.equal(points(brk.slice(0, 5).map(s => s.b)), 1, 'into the cascade');
  // the pilot chute out behind the canopy on its bridle
  assert.ok(P.c.pc.visible && P.c.pc.position.x < g.position.x - 1, 'the pilot chute trailing behind');
});

test('in a turn the canopy swings out with him to that side; the toggles pull its trailing edge down', () => {
  const G = world(), P = new Parachute(G), me = G.brothers.me;
  P.start({ x: 0, y: 600, z: 0 }, new THREE.Vector3(40, 0, 0), 0, 'plane');
  step(P, 60, input()); P.control(1 / 60, input(0, 0, true)); step(P, 120, input());
  // hard right for a second: heading 0 is +x, so his right is +z
  step(P, 60, input(1, 0));
  assert.ok(P.bank > 0.2, 'banked into the turn');
  const g = P.c.grp, up = new THREE.Vector3(0, 1, 0).applyQuaternion(g.quaternion), right = new THREE.Vector3(-Math.sin(P.h), 0, Math.cos(P.h));
  assert.ok(up.dot(right) > 0.15, `the canopy rolled to his right (${up.dot(right).toFixed(2)})`);
  assert.ok(g.position.clone().sub(new THREE.Vector3(me.x, me.y, me.z)).dot(right) > 1, 'and swung out over to the right of him');
  assert.ok(P.brR > 0.8 && P.brL < 0.1, 'the right toggle down');
  // the flare: both toggles down, the whole trailing edge with them
  step(P, 60, input(0, 1));
  assert.ok(P.brL > 0.8 && P.brR > 0.8, 'both toggles down in the flare');
  const pos = P.c.cm.g.attributes.position.array, base = P.c.cm.base, M = P.c.cm.meta;
  let te = 0; for (const i of P.c.cm.aft) if (M[i * 3 + 1] > 0.99) te = Math.max(te, base[i * 3 + 1] - pos[i * 3 + 1]);
  assert.ok(te > 0.4, `the trailing edge pulled ${te.toFixed(2)} m down`);
});

test('hanging under the canopy he is not running: his idle clip at 10 m/s, his legs posed on it', () => {
  const G = world(), P = new Parachute(G), a = G.brothers.actor[0];
  P.start({ x: 0, y: 600, z: 0 }, new THREE.Vector3(40, 0, 0), 0, 'plane');
  step(P, 60, input()); P.control(1 / 60, input(0, 0, true)); step(P, 120, input());
  assert.equal(a.pose, 'hang'); assert.equal(a.act, null);
  // the clip the rig picks for him, going along at the canopy's 10 m/s (it ran before: his speed over the ground)
  const R = new RiggedPeople(new THREE.Group()), C = ROLES.cal;
  const slot = { actions: Object.fromEntries(C.clips.map(c => [c, {}])), lock: 0, still: 0 };
  let pick; for (let i = 0; i < 5; i++) { a.x += 10 / 60; pick = R.choose(slot, a, C, 1 / 60); }
  assert.equal(pick.clip, C.idle);
  a.pose = 'walk'; for (let i = 0; i < 5; i++) { a.x += 10 / 60; pick = R.choose(slot, a, C, 1 / 60); }
  assert.notEqual(pick.clip, C.idle, '(walking that fast, he runs)');
});

test('landed: the canopy comes down and is packed away, the container with it', () => {
  const G = world(), P = new Parachute(G), me = G.brothers.me;
  P.start({ x: 0, y: 80, z: 0 }, new THREE.Vector3(30, 0, 0), 0, 'plane'); me.y = 80;
  step(P, 10, input()); P.control(1 / 60, input(0, 0, true));
  let n = 0; while (P.state && n++ < 60 * 40) P.control(1 / 60, input());
  assert.equal(P.state, null, 'down'); assert.ok(P.drop, 'the canopy settling');
  for (let i = 0; i < 60 * 3; i++) P.control(1 / 60, input());
  assert.ok(!P.drop && !P.c.grp.visible && !P.c.cg.visible && !P.c.strips.mesh.visible, 'all of it gone');
});
