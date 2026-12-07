// (v1.6.1) The parachute as a real one (src/parachute.js): out of the aircraft, the pull, the canopy filling over a
// second, then flying it. Its risers come down to his harness at the shoulders (not to two points in the air), its
// lines bunch through the slider to the risers' links, the canopy swings out with him into a turn (it rolled the
// wrong way before), the toggles pull the trailing edge down, and the wing itself is a wing: thick at the front,
// pillowed between its ribs, arched across its span.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { Parachute, wingPoint, pillow, topH, botH, brakeAt, chordAt, harnessFor, containerGeo, PACK } from '../../../src/parachute.js';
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
// orange, the toggles yellow, the bridle white; the harness black too)
function strips(P) {
  const S = P.c.strips, A = S.pos.array, C = S.col.array, out = [];
  for (let q = 0; q < S.n; q++) {
    const v = k => new THREE.Vector3(A[(q * 4 + k) * 3], A[(q * 4 + k) * 3 + 1], A[(q * 4 + k) * 3 + 2]);
    const a = v(0).add(v(1)).multiplyScalar(0.5), b = v(2).add(v(3)).multiplyScalar(0.5);
    out.push({ a, b, c: [C[q * 12], C[q * 12 + 1], C[q * 12 + 2]] });
  }
  return out;
}
const near = (c, r, g, b) => Math.abs(c[0] - r) < 0.002 && Math.abs(c[1] - g) < 0.002 && Math.abs(c[2] - b) < 0.002;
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
  const ris = L.filter(s => near(s.c, 0.012, 0.012, 0.014));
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

// a stand-in for Cal: his skeleton's bones where his are (facing +z, his left +x, in metres), and a skin over them: an
// elliptical tube of a torso from the hips to the shoulders with a top on it, arms out to the sides, legs down
function body() {
  const B = {}, root = new THREE.Group(), grp = new THREE.Group();
  const mk = (name, parent, x, y, z) => { const b = new THREE.Bone(); b.name = name; b.userData.w = [x, y, z]; const q = parent ? B[parent].userData.w : [0, 0, 0]; b.position.set(x - q[0], y - q[1], z - q[2]); if (parent) B[parent].add(b); B[name] = b; };
  mk('Hips', null, 0, 1.03, -0.03); mk('Spine', 'Hips', 0, 1.13, -0.035); mk('Spine01', 'Spine', 0, 1.25, -0.04); mk('Spine02', 'Spine01', 0, 1.38, -0.045); mk('Neck', 'Spine02', 0, 1.47, -0.05); mk('Head', 'Neck', 0, 1.58, -0.04);
  for (const [s, sg] of [['L', 1], ['R', -1]]) { mk(s + '_Clavicle', 'Spine02', sg * 0.04, 1.44, -0.05); mk(s + '_Upperarm', s + '_Clavicle', sg * 0.2, 1.44, -0.045); mk(s + '_Forearm', s + '_Upperarm', sg * 0.46, 1.44, -0.045); }
  for (const [s, sg] of [['Left', 1], ['Right', -1]]) { mk(s + 'UpLeg', 'Hips', sg * 0.09, 0.935, -0.03); mk(s + 'Leg', s + 'UpLeg', sg * 0.12, 0.56, 0); mk(s + 'Foot', s + 'Leg', sg * 0.12, 0.1, -0.02); }
  const bones = Object.values(B), ix = n => bones.indexOf(B[n]), P = [], SI = [], SW = [];
  const v = (x, y, z, bone) => { P.push(x, y, z); SI.push(ix(bone), 0, 0, 0); SW.push(1, 0, 0, 0); };
  for (let y = 0.88; y <= 1.5; y += 0.012) for (let a = 0; a < 360; a += 3) { const r = a * Math.PI / 180; v(0.17 * Math.cos(r), y, -0.04 + 0.12 * Math.sin(r), y < 1.08 ? 'Hips' : y < 1.19 ? 'Spine' : y < 1.31 ? 'Spine01' : 'Spine02'); }
  for (let x = -0.17; x <= 0.17; x += 0.01) for (let z = -0.16; z <= 0.08; z += 0.01) if ((x / 0.17) ** 2 + ((z + 0.04) / 0.12) ** 2 < 1) v(x, 1.5, z, Math.abs(x) < 0.05 ? 'Neck' : x > 0 ? 'L_Clavicle' : 'R_Clavicle');
  for (const [s, sg] of [['L', 1], ['R', -1]]) for (let x = 0.17; x <= 0.46; x += 0.012) for (let a = 0; a < 360; a += 15) { const r = a * Math.PI / 180; v(sg * x, 1.44 + 0.05 * Math.cos(r), -0.045 + 0.05 * Math.sin(r), s + '_Upperarm'); }
  for (const [s, sg] of [['Left', 1], ['Right', -1]]) for (let y = 0.1; y <= 0.9; y += 0.012) for (let a = 0; a < 360; a += 6) { const r = a * Math.PI / 180, x0 = sg * (0.09 + 0.03 * (0.935 - y) / 0.375); v(x0 + 0.075 * Math.cos(r), y, -0.02 + 0.075 * Math.sin(r), y > 0.56 ? s + 'UpLeg' : s + 'Leg'); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  const mesh = new THREE.SkinnedMesh(g, new THREE.MeshStandardNodeMaterial());
  mesh.add(B.Hips); grp.add(mesh); root.add(grp); root.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  return { root, body: grp, mesh, B };
}
// a point in his own frame (the body's, before it's placed and turned)
const local = (o, p) => o.root.worldToLocal(p.clone());

test('the harness is found on his skin: the main lift webs down his front, the yoke over his shoulders, a strap round each thigh', () => {
  const o = body(), H = harnessFor(o.body);
  assert.ok(H, 'found'); assert.ok(H.count >= 56, `${H.count} of its 60 points on him`);
  H.update();
  for (const [s, sg] of [['L', 1], ['R', -1]]) {
    const mlw = H.paths[s + 'mlw'].map(a => a.p);
    assert.ok(mlw.length >= 8, `${s}: the main lift web all the way down (${mlw.length})`);
    for (const p of mlw) assert.ok(Math.sign(p.x) === sg && p.z > 0.04, `${s}: down his front on his ${s === 'L' ? 'left' : 'right'} (${p.toArray().map(v => v.toFixed(2))})`);
    for (let i = 2; i < mlw.length; i++) assert.ok(mlw[i].y < mlw[i - 1].y, 'top to bottom');
    const ring = H.tag(s + 'mlw', 'ring').p;
    assert.ok(ring.y > 1.43 && ring.z > -0.04 && Math.abs(ring.x) > 0.07 && Math.abs(ring.x) < 0.17, `${s}: the three-ring on the front of his shoulder (${ring.toArray().map(v => v.toFixed(2))})`);
    const yoke = H.paths[s + 'yoke'].map(a => a.p);
    assert.ok(yoke.length === 3 && yoke[1].y >= 1.5 && yoke[2].z < yoke[1].z, 'the yoke up over his shoulder and down behind it');
    // the leg strap: round the top of the thigh, a centimetre off it
    const leg = H.paths[s + 'leg'];
    assert.ok(leg.length >= 11, `${s}: the leg strap all round (${leg.length})`);
    for (const a of leg) {
      const r = Math.hypot(a.p.x - sg * 0.098, a.p.z + 0.02);
      assert.ok(Math.abs(r - 0.086) < 0.012 && a.p.y > 0.8 && a.p.y < 0.9, `on the thigh, ${(r * 100).toFixed(1)} cm out`);
      assert.ok(Math.abs(a.n.length() - 1) < 1e-6 && a.n.dot(new THREE.Vector3(a.p.x - sg * 0.098, 0, a.p.z + 0.02).normalize()) > 0.9, 'facing out of the thigh');
    }
    assert.ok(H.tag(s + 'leg', 'in').p.x * sg < 0.098, 'its join on the inside of the thigh');
  }
  const ch = H.paths.chest.map(a => a.p);
  assert.equal(ch.length, 5); for (const p of ch) assert.ok(p.z > 0.04 && p.y > 1.3 && p.y < 1.36, 'the chest strap across his chest');
  assert.ok(H.tag('back', 'back').p.z < -0.15, 'his back');
});

test('the harness moves with him; worn in the free fall, the risers come down to its three-rings', () => {
  const G = world(), P = new Parachute(G), me = G.brothers.me, a = G.brothers.actor[0], o = body();
  P.start({ x: 0, y: 600, z: 0 }, new THREE.Vector3(40, 0, 0), 0, 'plane');
  step(P, 60, input());
  // him in the world: at his feet, facing his heading (0: +x, so his front, +z in his own frame, turned to +x)
  const place = () => { o.root.position.set(me.x, me.y, me.z); o.root.rotation.set(0, Math.PI / 2 - P.h, 0); o.root.updateMatrixWorld(true); };
  const slot = { root: o.root, body: o.body };
  place(); P.rig(slot, a, null);
  const H = slot.chuteH;
  assert.ok(H && P.harness === H, 'found on him once');
  let L = strips(P), WB = L.filter(s => near(s.c, 0.016, 0.017, 0.021));
  assert.ok(WB.length >= 54, `the webbing in the free fall (${WB.length} pieces)`);
  assert.equal(L.filter(s => near(s.c, 0.72, 0.06, 0.05)).length, 1, 'the cutaway pillow');
  assert.ok(L.filter(s => near(s.c, 0.62, 0.64, 0.68)).length >= 20, 'the three-rings, the reserve handle and the buckle');
  for (const s of WB) assert.ok(local(o, s.a).length() < 2 && local(o, s.a).y > 0.75, 'on him');
  // the container against his back
  const c = local(o, P.c.cg.position), back = local(o, H.tag('back', 'back').p);
  assert.ok(Math.abs(c.z - (back.z - PACK.D / 2)) < 0.01 && c.y > 1.25 && c.y < 1.45, `the container on his back (${c.toArray().map(v => v.toFixed(2))})`);
  // the pull, and flying it: the legs posed hanging (the leg straps on the thighs where they've gone)
  P.control(1 / 60, input(0, 0, true)); step(P, 120, input());
  place(); P.rig(slot, a, null);
  L = strips(P);
  const ris = L.filter(s => near(s.c, 0.012, 0.012, 0.014));
  assert.equal(ris.length, 4, 'four risers');
  const rl = H.tag('Lmlw', 'ring').p, rr = H.tag('Rmlw', 'ring').p;
  for (const r of ris) assert.ok(Math.min(r.b.distanceTo(rl), r.b.distanceTo(rr)) < 0.015, 'each down to a three-ring');
  assert.ok(L.length <= 192 && L.filter(s => near(s.c, 0.36, 0.36, 0.38)).length === 32, `all of it drawn (${L.length} pieces)`);
  const th = new THREE.Vector3(), kn = new THREE.Vector3();
  o.B.LeftUpLeg.getWorldPosition(th); o.B.LeftLeg.getWorldPosition(kn);
  const ax = kn.clone().sub(th).normalize();
  assert.ok(local(o, kn).z > 0.1, 'his thigh forward, hanging');
  for (const s of H.paths.Lleg) { const d = s.p.clone().sub(th), r = d.clone().addScaledVector(ax, -d.dot(ax)).length(); assert.ok(Math.abs(r - 0.086) < 0.015, `the leg strap still round it (${(r * 100).toFixed(1)} cm)`); }
});

test('the planform is elliptical and the container rounded', () => {
  assert.ok(Math.abs(chordAt(0) - 3.2) < 1e-9 && chordAt(1) < 2.1 && chordAt(1) > 1.8, 'the chord shorter toward the tips');
  assert.ok(chordAt(0.5) > 2.9, 'most of it out to half the span');
  assert.ok(wingPoint(1, 0, 0).x < wingPoint(0, 0, 0).x - 0.6, 'the leading edge swept back to the tips');
  const g = containerGeo(), P = g.attributes.position, b = new THREE.Box3().setFromBufferAttribute(P);
  assert.ok(g.attributes.normal && g.attributes.color && g.index, 'lit, coloured, indexed');
  assert.ok(Math.abs(b.max.y - PACK.H / 2) < 0.03 && b.max.z > PACK.D / 2 + 0.01, 'its back domed out past the box');
  // no square corners: nothing at the box's own corners
  let sq = 0; const v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (Math.abs(Math.abs(v.x) - PACK.W / 2) < 0.005 && Math.abs(Math.abs(v.y) - PACK.H / 2) < 0.005) sq++; }
  assert.equal(sq, 0, 'rounded at the corners');
  // black, with the binding tape down its edges (by area: the faces are a few big triangles between the corners)
  const C = g.attributes.color, I = g.index.array, A = new THREE.Vector3(), B2 = new THREE.Vector3(), D2 = new THREE.Vector3(); let tape = 0, black = 0;
  for (let k = 0; k < I.length; k += 3) {
    const r = [0, 1, 2].map(j => C.getX(I[k + j])); if (!r.every(x => Math.abs(x - 0.085) < 1e-3 || Math.abs(x - 0.03) < 1e-3)) continue;
    A.fromBufferAttribute(P, I[k]); B2.fromBufferAttribute(P, I[k + 1]).sub(A); D2.fromBufferAttribute(P, I[k + 2]).sub(A);
    const ar = B2.cross(D2).length() / 2, f = r.filter(x => Math.abs(x - 0.085) < 1e-3).length / 3;
    tape += ar * f; black += ar * (1 - f);
  }
  assert.ok(tape > 0.02 * black && tape < 0.3 * black, `the binding (${(tape * 1e4).toFixed(0)} cm²) round the black of it (${(black * 1e4).toFixed(0)} cm²)`);
});
