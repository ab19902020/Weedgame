// v1.2: footpaths (no ledges where a pavement meets its neighbours, railings where a walkway stands over a drop, parapets
// that stop you walking off a bridge but not in the road) and crash destruction (a car knocks a hole in a house the
// shape of the crash and drives into the room behind it; a front door in the way is thrown; garden walls break
// where they were hit; cars shed their lamps, mirrors and bumpers).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three/webgpu';
import { blastR, jagHalfW, jagTop, outline, inBreach, breachSize, pocketContact, FREE, BREACH_SPEED } from '../../../src/breachShape.js';
import { BuildingDamage } from '../../../src/buildingDamage.js';
import { CarDynamics } from '../../../src/carPhysics.js';
import { MODELS } from '../../../src/vehicles.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('the hole is the size of the crash: none under 8 m/s, bumper-high below 13, the whole car above', () => {
  const { W, L, H } = MODELS.hatch ? { W: 1.74, L: 4.05, H: 1.47 } : {};
  assert.equal(breachSize(W, L, H, 1, BREACH_SPEED - 0.5), null);
  const low = breachSize(W, L, H, 1, 10);
  assert.ok(low && !low.through && low.hh <= 1.05 && low.hw >= W / 2, JSON.stringify(low));
  const big = breachSize(W, L, H, 1, 22);
  assert.ok(big.through && big.hh >= H + 0.3 && big.hw * 2 > W + 0.4, JSON.stringify(big));
  // a glancing blow: a longer gash, and the car doesn't go in
  const graze = breachSize(W, L, H, 0.3, 22);
  assert.ok(!graze.through && graze.hw > big.hw * 0.9, JSON.stringify(graze));
});

test('the hole\'s ragged outline: the points just inside it are in the hole, those just outside are wall', () => {
  for (const s of [0.13, 0.5, 0.91]) {
    const b = { hw: 1.2, hh: 2.0, s, door: null };
    const pts = outline(b, 0.1);
    assert.ok(pts.length > 30, 'a detailed outline');
    // every outline point is on the edge: hole on one side of it, wall on the other, within 5 cm
    for (const [al, vy] of pts) {
      if (vy < 0.05) continue;
      const around = Array.from({ length: 12 }, (_, k) => inBreach(b, al + 0.05 * Math.cos(k * Math.PI / 6), vy + 0.05 * Math.sin(k * Math.PI / 6)));
      assert.ok(around.includes(true) && around.includes(false), `on the edge at (${al.toFixed(2)}, ${vy.toFixed(2)})`);
    }
    assert.ok(inBreach(b, 0, b.hh * 0.5) && !inBreach(b, b.hw * 1.3, 0.5) && !inBreach(b, 0, b.hh * 1.2));
    // jagged, not a rectangle
    const ws = [0.3, 0.7, 1.1, 1.5].map(vy => jagHalfW(b.hw, vy, s, 1));
    assert.ok(Math.max(...ws) - Math.min(...ws) > 0.08, 'the sides wander');
    const top = x => jagTop(b.hh, b.hw, x * b.hw, s);
    if (s < 1/3) assert.ok(top(0) > top(1), 'arched lintel');
    else if (s < 2/3) assert.ok(top(0.9) > top(-0.9), 'diagonal break');
    else assert.ok(top(0.6) > top(0), 'collapsed centre');
  }
  // a doorway the hole took is cut out whole
  const d = { hw: 0.8, hh: 1.0, s: 0.3, door: { al: 1.2, hw: 0.5, h: 2.1 } };
  assert.ok(inBreach(d, 1.2, 1.9) && !inBreach(d, 1.2, 2.2));
});

test('the pocket behind the hole: free inside, pushed back by the room\'s far wall and the jambs', () => {
  const b = { cx: 0, cz: 0, nx: -1, nz: 0, tx: 0, tz: 1, hwIn: 1.0, D: 3 };   // wall along z at x = 0, building to +x
  assert.equal(pocketContact(b, 1.5, 0.5), FREE);
  const back = pocketContact(b, 3.4, 0);
  assert.ok(back && back[0] === -1 && Math.abs(back[2] - 0.4) < 1e-9, 'the back wall pushes it out towards the hole');
  const side = pocketContact(b, 1.5, 1.3);
  assert.ok(side && side[1] < 0 && Math.abs(side[2] - 0.3) < 1e-9, 'the side pushes it back into the room');
  const wall = pocketContact(b, 0.1, 1.6);
  assert.ok(wall && wall[0] === -1 && wall[2] < 0.15, 'in the wall beside the hole: out the way it came');
  assert.equal(pocketContact(b, 1.5, 5), null, 'far along the wall: none of its business');
});

// a house 10 m square at x 10..20, z -5..5 (its front door in the west wall, at z 0), and a car driven at it
function crashInto(speed, model = 'hatch', race = false) {
  const ring = new Float32Array([10, -5, 10, 5, 20, 5, 20, -5]);
  const meta = new Float32Array([1, 2.7, 10, 0, -1, 0, 321, 0, 5.6]);   // a house; storey 2.7 m; door at (10, 0) facing -x; seed; front wall 0; eaves 5.6 m
  const scene = new THREE.Scene(), bursts = [];
  const G = {
    scene, world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 }, events: { emit: () => {} }, time: 0,
    camera: { position: new THREE.Vector3(0, 2, 0) },
    tiles: { listeners: [], landcover: () => 1, ground: () => 0, tileAt: () => null,
      buildingsNear(x, z, r, cb) { cb(ring, 0, 4, 7, 0, meta, 0); } },
    traffic: { list: [] },
    breakables: { debris: { burst: (k, n) => bursts.push([k, n]), spark() {} }, sound() {}, moving: [], crash() {}, scrape() {}, gather() {} },
  };
  G.buildingDamage = new BuildingDamage(G);
  const d = new CarDynamics(G);
  if (race) G.racing = { race: {} };
  const v = { id: 'p', model, def: MODELS[model], x: 10 - MODELS[model].L / 2 - 0.6, y: 0, z: 0, heading: 0, sp: 0, v: 0, player: true, racer: race };
  d.ph(v); v.ph.vx = speed; v.sp = speed;
  let maxIn = -9;
  for (let i = 0; i < 150; i++) { G.time += 1 / 60; d.drive(v, 1 / 60, { throttle: 0, brake: 0, steer: 0, assists: 1 }); maxIn = Math.max(maxIn, v.x + MODELS[model].L / 2 - 10); }
  return { G, v, maxIn, bursts, list: G.buildingDamage.list };
}

test('a car at 20 mph knocks the bricks in at bumper height and stops at the wall', () => {
  const r = crashInto(10);
  assert.equal(r.list.length, 1, 'a hole');
  const b = r.list[0];
  assert.ok(!b.through && b.hh <= 1.05, `a low hole (${b.hh.toFixed(2)} m)`);
  assert.ok(r.maxIn < 0.6, `the car stays out (${r.maxIn.toFixed(2)} m in)`);
  assert.ok(r.bursts.some(([k]) => k === 'brick'), 'bricks fly');
});

test('a car at 50 mph goes through: a hole as big as the car, the door thrown, into the room and no further', () => {
  const r = crashInto(22);
  assert.equal(r.list.length, 1);
  const b = r.list[0];
  assert.ok(b.through && b.hh > MODELS.hatch.H && 2 * b.hw > MODELS.hatch.W, `hole ${(2 * b.hw).toFixed(2)} x ${b.hh.toFixed(2)} m`);
  assert.ok(Math.abs(b.cz) < 0.3, `centred where the car hit (${b.cz.toFixed(2)})`);
  assert.ok(b.door, 'the front door went with it');
  assert.ok(r.maxIn > 1.2, `the car's in the room (${r.maxIn.toFixed(2)} m)`);
  assert.ok(r.maxIn < b.D + 0.3, `but stopped by its far wall (${r.maxIn.toFixed(2)} of ${b.D.toFixed(2)} m)`);
  assert.ok(b.mesh && b.mesh.geometry.attributes.position.count > 300, 'the broken edge and the room are built');
  assert.ok(r.bursts.some(([k]) => k === 'glass'), "the door's glass");
});

test('garden walls break where the car went through, a car\'s width, and the rest stands', async () => {
  const { Breakables } = await import('../../../src/breakables.js');
  // an 8 m garden wall along x (0..8) at z 0, 0.9 m high, in one struct-mesh section
  const geo = new THREE.BoxGeometry(8, 0.9, 0.22).translate(4, 0.45, 0).toNonIndexed();
  geo.setAttribute('surf', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count), 1));
  const n = geo.attributes.position.count;
  const t = { key: 'k', data: { ox: 0, oz: 0, brk: new Float32Array([9, 0, n, 0, 0, 8, 0, 0.22, 0.9, 0, 0, 0, 0, 0]) }, group: new THREE.Group(), structMesh: new THREE.Mesh(geo) };
  const G = { scene: new THREE.Scene(), time: 0, tiles: { listeners: [], tiles: new Map([['k', t]]), ground: () => 0, tileAt: () => t, mats: { struct: new THREE.MeshBasicMaterial() } } };
  const B = new Breakables(G);
  const e = [...t.brkGrid.values()].flat().find(o => o.kind === 9);
  const v = { x: 3, z: -2.5, y: 0, heading: Math.PI / 2, def: MODELS.hatch, ph: { vx: 0, vz: 14 } };
  B.smash(e, v, 3.2, -0.1, 0, -1, 14);
  assert.ok(e.broken);
  const stubs = [...new Set([...t.brkGrid.values()].flat())].filter(o => o.mesh);
  assert.equal(stubs.length, 2, 'the wall either side still stands');
  const box = o => { o.mesh.geometry.computeBoundingBox(); return o.mesh.geometry.boundingBox; };
  const [L, R] = stubs.sort((p, q) => p.ax - q.ax);
  assert.ok(box(L).max.x < 3 - 0.9 && box(L).max.x > 3 - 2.5, `left piece ends at ${box(L).max.x.toFixed(2)}`);
  assert.ok(box(R).min.x > 3 + 0.9 && box(R).min.x < 3 + 2.5, `right piece starts at ${box(R).min.x.toFixed(2)}`);
  assert.ok(Math.abs(box(L).min.x) < 1e-6 && Math.abs(box(R).max.x - 8) < 1e-6, 'to the ends of the run');
  assert.ok(L.c && L.c.k === 'wall' && Math.abs(L.bx - box(L).max.x) < 1e-6, 'and still a wall to a car');
  // and the piece left standing can be knocked down in its turn
  const v2 = { x: 1, z: -2.5, y: 0, heading: Math.PI / 2, def: MODELS.hatch, ph: { vx: 0, vz: 14 } };
  B.smash(L, v2, 1, -0.1, 0, -1, 14);
  assert.ok(L.broken && !L.mesh);
});

test('the tile worker hands over each building\'s front door for a crash through it', () => {
  const src = fs.readFileSync(path.join(root, 'src/tileWorker.js'), 'utf8');
  assert.ok(/g\.colMeta = new Float32Array\(colMeta\)/.test(src));
  assert.ok(/colMeta\.push\(clsCode, floorH, dx \+ ox, dz \+ oz, nx, nz, seed, front, wallH\)/.test(src));
});

// the footpath audit over Reading's centre (the station, Friar Street, the Oracle riverside)
let fp = null;
const runFootpaths = () => {
  if (fp) return fp;
  const out = path.join(fs.mkdtempSync('/tmp/fpaudit-'), 'a.json');
  spawnSync(process.execPath, ['--no-warnings', path.join(root, 'tools/test/footpathAudit.mjs'), '--tiles=-30_-10,-30_-9,-31_-9,-29_-10', `--out=${out}`], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  return (fp = JSON.parse(fs.readFileSync(out, 'utf8')));
};
test('footpaths in the town centre: no holes, railings along the drops, few unguarded ones left', () => {
  const t = runFootpaths().totals;
  assert.equal(t.hole || 0, 0, 'nowhere to fall through');
  assert.ok((t.railM || 0) > 400, `railings and parapets: ${Math.round(t.railM || 0)} m`);
  assert.ok((t.drop || 0) < 40, `unguarded drops: ${t.drop}`);
  assert.equal(t.hump || 0, 0, 'no paving that rises and falls back over a few metres');
  assert.ok((t.step || 0) < 600, `steps: ${t.step} (genuine level changes: platform edges, a bridge approach over the towpath)`);
});

// v1.2.1: Cal quotes the telly and the films (Del Boy, David Brent, Michael Caine and the rest), at the right moments
test('Cal\'s quotes: at least 12, all recorded, and said when they fit', async () => {
  const { chooseLine } = await import('../../../src/playerVoice.js');
  const d = JSON.parse(fs.readFileSync(path.join(root, 'www/data/vo/cal.json'), 'utf8'));
  const have = new Set(JSON.parse(fs.readFileSync(path.join(root, 'www/audio/cal/index.json'), 'utf8')));
  const Q = d.lines.filter(l => l.quote);
  assert.ok(Q.length >= 12, `${Q.length} quotes`);
  for (const l of Q) assert.ok(have.has(l.id) && fs.existsSync(path.join(root, 'www/audio/cal', l.id + '.mp3')), `${l.id} recorded`);
  const by = re => Q.find(l => re.test(l.text));
  assert.equal(by(/Lovely jubbly!$/).cat, 'robbery');
  assert.equal(by(/blow the bloody doors off/).cat, 'boom');
  assert.ok(Q.some(l => l.cat === 'breach') && Q.some(l => /Brent/.test(l.quote)));
  // away from the police after a robbery: Del Boy
  const lines = d.lines.map(({ id, cat, text }) => ({ id, cat, text }));
  for (let k = 0; k < 20; k++) assert.match(chooseLine(lines, 'robbery', [], Math.random, null, /jubbly|millionaires|Loadsamoney/).text, /jubbly|millionaires|Loadsamoney/);
  const src = fs.readFileSync(path.join(root, 'src/playerVoice.js'), 'utf8');
  assert.ok(/on\('explosion'/.test(src) && /on\('buildingBreach'/.test(src));
});

// (v1.2.2) races: the player can go through a house; rockets and grenades blow holes in walls
test('in a race the player smashes through a house and out of its back wall', () => {
  const r = crashInto(24, 'hatch', true);
  assert.equal(r.list.length, 2, 'a hole in the front and one in the back');
  const [a, e] = r.list;
  assert.ok(a.tunnel && e.exit && a.out === e, 'joined by a tunnel');
  assert.ok(Math.abs(e.cx - 20) < 0.05 && e.nx > 0.99, `the exit's in the back wall (${e.cx.toFixed(2)})`);
  assert.ok(r.v.x - MODELS.hatch.L / 2 > 20, `the car's out the back (${r.v.x.toFixed(2)})`);
  assert.ok(Math.hypot(r.v.ph.vx, r.v.ph.vz) > 3, 'still moving');
  const slow = crashInto(24);
  assert.equal(slow.list.length, 1, 'out of a race, the same crash ends in the front room');
});

function blastAt(x, y, z, power = 1, wallH = 5.6) {
  const ring = new Float32Array([10, -5, 10, 5, 20, 5, 20, -5]);
  const meta = new Float32Array([1, 2.7, 10, 0, -1, 0, 321, 0, wallH]);
  const bursts = [], burns = [];
  const G = {
    scene: new THREE.Scene(), events: { emit: () => {} }, time: 0, camera: { position: new THREE.Vector3(0, 2, 0) },
    tiles: { listeners: [], ground: () => 0, buildingsNear(x, z, r, cb) { cb(ring, 0, 4, wallH + 2.5, 0, meta, 0); } },
    fireFx: { burn: (src, dt) => burns.push(src.heat) },
    breakables: { debris: { burst: (k, n) => bursts.push([k, n]) }, sound() {}, moving: [] },
  };
  const bd = new BuildingDamage(G);
  return { bd, made: bd.blast(x, y, z, power), bursts, burns, G };
}
test('a rocket at the wall blows a round hole where it hit, sooted, the windows gone, the room alight', () => {
  const r = blastAt(9.8, 4.2, 2.5);
  assert.equal(r.made.length, 1);
  const b = r.made[0];
  assert.equal(b.kind, 2, 'a round hole up the wall');
  assert.ok(b.y0 > 2 && b.y0 + b.hh <= 5.6 - 0.2, `between the first floor and the eaves (${b.y0.toFixed(2)}..${(b.y0 + b.hh).toFixed(2)})`);
  assert.ok(Math.abs(b.cz - 2.5) < 0.6 && b.hw > 1.4, `where it hit, ${(2 * b.hw).toFixed(1)} m across`);
  assert.ok(inBreach(b, 0, b.y0 + b.hh / 2) && !inBreach(b, 0, b.y0 - 0.6), 'open in the middle, wall below (its broken edge a brick or two either way)');
  assert.ok(r.bursts.filter(([k]) => k === 'glass').length >= 4, 'the windows along the front');
  assert.ok(r.bursts.some(([k]) => k === 'brick'));
  assert.ok(b.mesh && b.mesh.geometry.attributes.position.count > 300, 'its edge and the room are built');
  r.bd.update(0.1); assert.ok(r.burns.some(h => h > 0.5), 'the room burns');
  assert.ok(r.bd.inHole(b.cx - b.nx, b.by + b.y0 + b.hh / 2, b.cz) && !r.bd.inHole(b.cx - b.nx, b.by + b.y0 - 0.7, b.cz), 'a shot goes on in through it');
  assert.equal(r.bd.forRing(b.P, 0), null, 'cars can\'t get into a hole up the wall');
});
test('a low blast takes the wall down to the ground: a car can get in; a second widens it; far off, nothing', () => {
  const r = blastAt(9.7, 0.8, 0);
  const b = r.made[0];
  assert.ok(b.kind === 3 && b.y0 === 0 && b.through, 'to the ground, a car can go in');
  assert.ok(b.door, 'and the front door with it');
  assert.ok(r.bd.forRing(b.P, 0)?.length === 1);
  const w0 = b.hw; r.bd.blast(9.7, 0.8, 1.6, 1);
  assert.equal(r.bd.list.length, 1, 'one hole'); assert.ok(r.bd.list[0].hw > w0, 'wider');
  assert.equal(blastAt(6, 1, 0).made.length, 0, '4 m off the wall it holds');
  assert.equal(blastAt(9.8, 8.5, 0).made.length, 0, 'on the roof: no wall to hole');
  const g = blastAt(9.6, 0.3, 0, 240 / 360).made[0];
  assert.ok(g && g.hw < w0, 'a grenade\'s is smaller');
});
test('rockets and grenades are hooked up: blast on detonation, on through holes, in races the player breaks walls', () => {
  const c = fs.readFileSync(path.join(root, 'src/combat.js'), 'utf8');
  assert.ok(/buildingDamage\?\.blast\?\.\(pos\.x, pos\.y, pos\.z/.test(c));
  assert.equal((c.match(/inHole\(/g) || []).length, 3);
  const p = fs.readFileSync(path.join(root, 'src/carPhysics.js'), 'utf8');
  assert.ok(/!\(v\.racer && this\.G\.racing\?\.race && !v\.player\)/.test(p) && /punchOut\(/.test(p));
  const m = fs.readFileSync(path.join(root, 'src/materials.js'), 'utf8');
  assert.ok(/return vec4\(hole, rim, near, soot\)/.test(m) && /BRc\.w/.test(m));
});

// (v1.2.3) a rocket sets the building alight, and the fire spreads through it
test('a rocket through the wall sets the house on fire: it spreads window by window, up to the roof, and the wall soots', () => {
  const r = blastAt(9.8, 1.5, 0);
  const bd = r.bd, F = bd.fires?.[0];
  assert.ok(F && F.spots.length >= 8, `windows to burn (${F?.spots.length})`);
  const lit0 = F.spots.filter(p => p.heat > 0).length;
  assert.ok(lit0 >= 1 && lit0 <= 2, 'it starts where the rocket went in');
  for (let i = 0; i < 90 * 10; i++) bd.update(0.1);
  const lit = F.spots.filter(p => p.heat > 0.3).length;
  assert.ok(lit >= F.spots.length * 0.4, `a minute and a half on, most of it's alight (${lit} of ${F.spots.length})`);
  assert.ok(F.spots.some(p => p.fl === 1 && p.heat > 0.3), 'upstairs too');
  assert.ok(F.roof, 'and the roof');
  assert.ok(F.char > 0.3, `the walls sooted (${F.char.toFixed(2)})`);
  assert.ok(r.burns.length > 500, 'flames drawn');
  for (let i = 0; i < 400 * 10; i++) bd.update(0.1);
  assert.ok(bd.fires.length === 1 && F.done && F.char > 0.3, 'and in the end it burns out, black');
});
test('exploding cars throw their wheels; burnt shells use the ash-and-rust shader; flames writhe', () => {
  const vf = fs.readFileSync(path.join(root, 'src/vehicleFire.js'), 'utf8');
  assert.ok(/wheelsOff\(v, y, from\)/.test(vf) && /lostW/.test(vf));
  const vh = fs.readFileSync(path.join(root, 'src/vehicles.js'), 'utf8');
  assert.ok(/v\.lostW && \(v\.lostW >> \(k \/ 3\)\) & 1/.test(vh));
  for (const f of ['carModel.js', 'vehicles.js', 'heroCars.js']) assert.ok(/burntShell\(/.test(fs.readFileSync(path.join(root, 'src', f), 'utf8')), f);
  const fx = fs.readFileSync(path.join(root, 'src/fireFx.js'), 'utf8');
  assert.ok(/const warp = /.test(fx) && /const bb = /.test(fx));
});

test('blast room geometry stays behind the walls near a corner', () => {
  const { made } = blastAt(9.8, 3.8, 4.7);
  const b = made[0];
  const pos = b.mesh.children[0].geometry.attributes.position;
  assert.ok(pos.count > 30);
  for (let i = 0; i < pos.count; i++) {
    const al = pos.getX(i), ac = pos.getZ(i);
    const x = b.cx + b.tx * al + b.nx * ac, z = b.cz + b.tz * al + b.nz * ac;
    assert.ok(x > 10 && x < 20 && z > -5 && z < 5 && pos.getY(i) < 5.6);
  }
});

test('rocket blast profiles have distinct dominant fracture patterns', () => {
  for (const [seed, expected] of [[0.15,2], [0.5,3], [0.85,4]]) {
    const amplitude = frequency => {
      let x = 0, y = 0;
      for (let i=0; i<128; i++) {
        const angle = 2*Math.PI*i/128, r = blastR(angle,seed)-1;
        x += r*Math.cos(frequency*angle);
        y += r*Math.sin(frequency*angle);
      }
      return Math.hypot(x,y);
    };
    for (const frequency of [2,3,4]) {
      if (frequency !== expected) assert.ok(amplitude(expected) > 2*amplitude(frequency));
    }
  }
});
