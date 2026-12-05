// Car interiors (src/carInterior.js): every car you can drive from the driver's seat gets a cabin built from its own
// dimensions, laid out as a real one is (the eye under the roof and over the dash, the windscreen ahead, the wheel
// between the eye and the dash, the seat under the eye), and it turns the wheel the way the front wheels steer.
import test from 'node:test';
import assert from 'node:assert/strict';

// (the instruments are drawn on canvases: a stand-in is enough to build the cabin)
// (a 2D context that takes any call and hands back something that takes any call: gradients, measureText...)
const any = () => new Proxy(function () {}, { get: (t, k) => k === 'width' ? 10 : any(), apply: () => any(), set: () => true });
globalThis.document ||= { createElement: () => ({ width: 0, height: 0, getContext: () => any() }) };
const THREE = await import('three/webgpu');
const { Cockpit, cabinLayout, bodyLines, wingMirrors, STEER_RATIO, HAND_REST } = await import('../../../src/carInterior.js');
const { MODELS } = await import('../../../src/vehicles.js');
const { readFileSync } = await import('node:fs');

const cars = Object.entries(MODELS).filter(([k, d]) => d.wheels !== 2 && !d.glb && !k.startsWith('bus') && !d.open);   // (an open kart has no cabin)
// the imported cars' bodies, loaded as vehicles.js loads them (positions, the glass marked part 1, indices)
const bodies = {};
for (const name of ['carpack', 'realcars', 'sportcars']) {
  const J = JSON.parse(readFileSync(new URL(`../../../www/vehicles/${name}.json`, import.meta.url))), b = readFileSync(new URL(`../../../www/vehicles/${name}.bin`, import.meta.url));
  const buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), L = J.layout, V = J.vertices;
  const pos = new Float32Array(buf, L.position.offset, V * 3), pt = new Uint8Array(buf, L.part.offset, V), idx = new Uint16Array(buf, L.index.offset, J.indices);
  for (const c of J.cars) {
    const g = new THREE.BufferGeometry(), T = new Float32Array(c.vCount); for (let i = 0; i < c.vCount; i++) T[i] = pt[c.vStart + i];
    g.setAttribute('position', new THREE.BufferAttribute(pos.slice(c.vStart * 3, (c.vStart + c.vCount) * 3), 3)); g.setAttribute('part', new THREE.BufferAttribute(T, 1));
    g.setIndex(new THREE.BufferAttribute(idx.slice(c.iStart, c.iStart + c.iCount), 1)); bodies[c.name] = g;
  }
}

test("each imported car's windscreen, roof and side windows are measured from its own body", () => {
  for (const [k, g] of Object.entries(bodies)) {
    const d = MODELS[k]; if (!d) continue;
    const ln = bodyLines(g, d);
    assert.ok(ln, `${k}: measured`);
    assert.ok(ln.ws0 > 0 && ln.ws0 < d.L / 2 && ln.ws1 < ln.ws0 - 0.15, `${k}: windscreen ${ln.ws0.toFixed(2)} to ${ln.ws1.toFixed(2)}`);
    assert.ok(ln.scut > 0.5 && ln.scut < ln.top - 0.15 && ln.roof <= d.H + 0.05, `${k}: scuttle ${ln.scut.toFixed(2)}, roof ${ln.roof.toFixed(2)}`);
    if (ln.belt != null) assert.ok(ln.belt > ln.scut - 0.25 && ln.belt < ln.top - 0.15, `${k}: sill ${ln.belt.toFixed(2)}`);
  }
});

test("the wing mirrors' glass is found on the cars that have them", () => {
  const S = Object.entries(MODELS).filter(([k, d]) => d.wheels !== 2 && !d.glb && !d.prop && !k.startsWith('bus') && !d.pack && k !== 'fire');
  for (const [k, d] of S) assert.equal(wingMirrors(k, d, null, cabinLayout(k, d)).length, 2, k);
  let found = 0;
  for (const [k, g] of Object.entries(bodies)) {
    const d = MODELS[k]; if (!d) continue;
    const L = cabinLayout(k, d, bodyLines(g, d)), m = wingMirrors(k, d, g, L);
    if (m.length) found++;
    for (const o of m) assert.ok(Math.abs(o.z) > L.inner + 0.1 && Math.abs(o.z) < d.W / 2 + 0.15 && o.x > L.ws0 - 0.8 && o.x < L.ws0 + 0.4, `${k}: mirror at ${o.x.toFixed(2)}, ${o.z.toFixed(2)}`);
  }
  assert.ok(found >= 14, `${found} imported cars with mirrors`);
});

test('every car has a cabin laid out as a real one is', () => {
  assert.ok(cars.length >= 25, `${cars.length} cars`);
  for (const [k, d] of cars) for (const L of [cabinLayout(k, d), bodies[k] && cabinLayout(k, d, bodyLines(bodies[k], d))].filter(Boolean)) {
    const H = d.H || 1.45;
    assert.ok(L.eye < L.roofY - 0.12 && L.eye > H * 0.55, `${k}: eye ${L.eye.toFixed(2)} under the roof (${L.roofY.toFixed(2)})`);
    assert.ok(L.dashTop < L.eye - 0.2, `${k}: the dash below the eye`);
    assert.ok(L.belt < L.eye - 0.05 && L.belt > L.floor, `${k}: the belt line between the floor and the eye`);
    assert.ok(L.scut >= L.belt - 0.01 && L.scut < L.eye, `${k}: the dash meets the windscreen's foot, below the eye`);
    assert.ok(L.ws1 < L.ws0 && L.ws0 < d.L / 2, `${k}: the windscreen leans back, inside the car`);
    assert.ok(L.dashBack < L.ws0 && L.eyeX < L.dashBack - 0.4, `${k}: the driver sits well back from the dash`);
    assert.ok(L.wheel.x > L.eyeX + 0.3 && L.wheel.x < L.dashBack && L.wheel.y < L.eye && L.wheel.y > L.floor, `${k}: the wheel between the eye and the dash`);
    assert.ok(L.inner > 0.5 && L.inner < d.W / 2, `${k}: the cabin inside the body`);
    assert.ok(L.roofEnd < L.eyeX, `${k}: the roof goes on over the driver's head`);
  }
});

test('each cabin builds, light enough for a phone, and the wheel turns with the steering', () => {
  const scene = new THREE.Scene(), C = new Cockpit({ scene, camera: new THREE.PerspectiveCamera() });
  for (const [k, d] of cars) {
    const c = C.build(k, d);
    let tris = 0; c.grp.traverse(o => { if (o.geometry) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    assert.ok(tris > 20000 && tris < 60000, `${k}: ${tris} triangles`);
    assert.equal(c.hands.length, 2); assert.equal(c.wipers.length, 2);
  }
  // in the driver's seat: right lock turns the rim clockwise (seen from the seat) by the steering ratio
  const v = { model: 'hatch', def: MODELS.hatch, sp: 0, ph: {} };
  const M = new THREE.Matrix4();
  C.place(v, M, 0.03);
  assert.ok(Math.abs(C.cur.turn.rotation.x - 0.03 * STEER_RATIO) < 1e-9);
  const top = new THREE.Vector3(0, 0.18, 0); C.cur.turn.updateMatrix(); top.applyMatrix4(C.cur.turn.matrix);
  assert.ok(top.z > 0, 'the top of the rim moves to the right');
  C.finish(); assert.equal(C.cur.grp.visible, true); C.finish(); assert.equal(C.cur.grp.visible, false, 'hidden once you leave the seat');
});

test('the wheel follows the steering smoothly and the hands shuffle round it (push-pull) and come home', () => {
  const scene = new THREE.Scene(), C = new Cockpit({ scene, camera: new THREE.PerspectiveCamera() });
  const v = { model: 'saloon', def: MODELS.saloon, sp: 0, ph: {} }, M = new THREE.Matrix4();
  const step = (steer, dt = 1 / 60) => { if (C.cur) C.cur.tS = performance.now() / 1000 - dt; C.place(v, M, steer); C.finish(); return C.cur; };
  let c = step(0);
  // a sudden flick: the rim gets there over a few frames, not in one, and then settles on it
  c = step(0.05); assert.ok(c.turn.rotation.x > 0 && c.turn.rotation.x < 0.05 * STEER_RATIO * 0.5, `one frame on: ${c.turn.rotation.x.toFixed(3)}`);
  for (let i = 0; i < 60; i++) c = step(0.05);
  assert.ok(Math.abs(c.turn.rotation.x - 0.05 * STEER_RATIO) < 0.02, 'settled on the steering');
  // a jittery input (the front wheels twitching a few hundredths either way) barely moves the rim
  let lo = 9, hi = -9; for (let i = 0; i < 120; i++) { c = step(0.05 + (i % 2 ? 0.012 : -0.012)); if (i > 30) { lo = Math.min(lo, c.turn.rotation.x); hi = Math.max(hi, c.turn.rotation.x); } }
  assert.ok(hi - lo < 0.05, `twitch on the rim: ${(hi - lo).toFixed(3)} rad`);
  // full lock one way and the other (v1.4.4): each hand keeps to its own side of the rim, never over the top (where the
  // arm would come up across your view) nor past the bottom into the other; one always keeps hold
  let moves = 0, wasMoving = [false, false];
  const sweep = t => 0.55 * Math.sin(t * 1.4);
  for (let i = 0; i < 60 * 9; i++) {
    c = step(sweep(i / 60));
    const H = c.hs;
    assert.ok(!(H[0].mv && H[1].mv), 'one hand keeps hold');
    const pR = HAND_REST + H[0].a, pL = -HAND_REST + H[1].a;
    assert.ok(pR > 0.25 && pR < 2.5, `right hand on its side: ${pR.toFixed(2)}`);
    assert.ok(pL < -0.25 && pL > -2.5, `left hand on its side: ${pL.toFixed(2)}`);
    for (let k = 0; k < 2; k++) { if (H[k].mv && !wasMoving[k]) moves++; wasMoving[k] = !!H[k].mv; }
  }
  assert.ok(moves >= 6, `push-pull: the hands slid round to take hold again as the wheel went round (${moves})`);
  // a turn held at full lock: the hands settle back at their places on the rim, the wheel where it is
  for (let i = 0; i < 240; i++) c = step(0.55);
  assert.ok(Math.abs(c.turn.rotation.x - 0.55 * STEER_RATIO) < 0.05, 'held at lock');
  assert.ok(Math.abs(c.hs[0].a) < 0.1 && Math.abs(c.hs[1].a) < 0.1, `settled in the turn: ${c.hs[0].a.toFixed(2)} ${c.hs[1].a.toFixed(2)}`);
  // back on the straight (the wheel spinning back through the hands): both hands home, just above a quarter to three
  for (let i = 0; i < 240; i++) c = step(0);
  assert.ok(Math.abs(c.hs[0].a) < 0.05 && Math.abs(c.hs[1].a) < 0.05, `home: ${c.hs[0].a.toFixed(2)} ${c.hs[1].a.toFixed(2)}`);
});

test("the mirrors show the road behind the right way up (v1.4.4)", () => {
  // (a render target's rows run top-down as three.js samples them on both backends: the glass's v, which runs up, is
  // turned over to read it)
  const src = readFileSync(new URL('../../../src/carInterior.js', import.meta.url), 'utf8');
  const fn = src.slice(src.indexOf('function mirrorMaterial'), src.indexOf('// ----', src.indexOf('function mirrorMaterial')));
  assert.match(fn, /texture\(tex, vec2\(u, float\(1\)\.sub\(v\)\)\)/);
  assert.doesNotMatch(fn, /texture\(tex, uv\(\)\)/);
});

test("a split windscreen is measured on the driver's line (the VW camper)", () => {
  const J = JSON.parse(readFileSync(new URL('../../../www/vehicles/extras.json', import.meta.url))), b = readFileSync(new URL('../../../www/vehicles/extras.bin', import.meta.url));
  const buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), L = J.layout, c = J.cars.find(x => x.name === 'vwt1');
  const pos = new Float32Array(buf, L.position.offset, J.vertices * 3), pt = new Uint8Array(buf, L.part.offset, J.vertices), idx = new Uint16Array(buf, L.index.offset, J.indices);
  const g = new THREE.BufferGeometry(), T = new Float32Array(c.vCount); for (let i = 0; i < c.vCount; i++) T[i] = pt[c.vStart + i];
  g.setAttribute('position', new THREE.BufferAttribute(pos.slice(c.vStart * 3, (c.vStart + c.vCount) * 3), 3)); g.setAttribute('part', new THREE.BufferAttribute(T, 1));
  g.setIndex(new THREE.BufferAttribute(idx.slice(c.iStart, c.iStart + c.iCount), 1));
  const ln = bodyLines(g, MODELS.vwt1);
  assert.ok(ln && ln.ws0 > 1.75 && ln.ws1 > 1.55, `the camper's windscreen at its flat front: ${ln?.ws0.toFixed(2)} to ${ln?.ws1.toFixed(2)}`);
  const Lc = cabinLayout('vwt1', MODELS.vwt1, ln);
  assert.ok(Lc.eyeX > 1.1, `the driver up behind it: ${Lc.eyeX.toFixed(2)}`);
});
