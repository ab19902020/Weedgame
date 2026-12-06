// (v1.5.4) the owner's last Meshy uploads (tools/vehicles/meshy_extras_blender.py): the anchored yacht, the Leonida
// speedboat, the Midnight Glide and Radical Ride boards and the police motorbike
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HULLS, LEONIDA, LEONIDA_AT, MOORINGS, BOAT } from '../../../src/boat.js';
import { Yachts, YACHT, ANCHORAGES } from '../../../src/yachts.js';
import { BOARDS, SKATES } from '../../../src/boards.js';
import { BIKE_SKINS, SKIN_LIST, skinFor } from '../../../src/glbBikes.js';
import { MODELS } from '../../../src/vehicles.js';

const glb = f => { const b = fs.readFileSync(new URL('../../../www/' + f, import.meta.url)); return { b, j: JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))) }; };
// the model's bounds (its meshes' positions, moved by their nodes' translations)
const bounds = j => {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const n of j.nodes) {
    if (n.mesh == null) continue;
    const t = n.translation || [0, 0, 0];
    for (const p of j.meshes[n.mesh].primitives) {
      const a = j.accessors[p.attributes.POSITION];
      for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a.min[i] + t[i]); hi[i] = Math.max(hi[i], a.max[i] + t[i]); }
    }
  }
  return { lo, hi, size: hi.map((h, i) => h - lo[i]) };
};

test('the five models are packed, small, and at their real size on the game axes', () => {
  const want = [
    ['props/boats/azure_yacht.glb', 0, 18.0, 800e3], ['props/boats/leonida.glb', 0, 8.4, 600e3],
    ['props/boards/skate_midnight.glb', 2, 0.81, 200e3], ['props/boards/skate_radical.glb', 2, 0.92, 350e3],
    ['props/bikes/police_bike.glb', 2, 2.2, 800e3],
  ];
  for (const [f, axis, len, max] of want) {
    const { b, j } = glb(f);
    assert.ok(b.length < max, `${f}: ${b.length} bytes`);
    assert.ok(j.extensionsUsed.includes('EXT_meshopt_compression'), f);
    const B = bounds(j);
    assert.ok(Math.abs(B.size[axis] - len) < 0.05, `${f}: ${B.size[axis].toFixed(2)} m long, want ${len}`);
    assert.ok(Math.abs(B.lo[1]) < 0.03, `${f}: sits on y = 0 (${B.lo[1].toFixed(3)})`);
  }
});

test('the police motorbike: its own road skin, the tyres split off to spin, never on traffic dirt bikes', () => {
  const P = BIKE_SKINS.police_bike;
  assert.ok(P && P.road && P.file === 'props/bikes/police_bike.glb');
  assert.ok(!SKIN_LIST.includes('police_bike'));
  for (let i = 0; i < 200; i++) assert.notEqual(skinFor('traffic-' + i), 'police_bike');
  const n = glb(P.file).j.nodes, f = n.find(x => x.name === 'wheel_f'), r = n.find(x => x.name === 'wheel_r');
  assert.ok(f && r, 'wheel nodes');
  // (glbBikes.js: the model faces glTF +Z: the front wheel's the one further along +Z, about a wheelbase apart)
  assert.ok(f.translation[2] > r.translation[2], 'front wheel ahead');
  const wb = f.translation[2] - r.translation[2];
  assert.ok(Math.abs(wb - MODELS.motorcycle.wb) < 0.15, `wheelbase ${wb.toFixed(2)} vs the motorcycle's ${MODELS.motorcycle.wb}`);
  assert.ok(Math.abs(f.translation[1] - MODELS.motorcycle.wr) < 0.05, 'wheel radius about the motorcycle\'s');
});

test('the two new skateboards are on the rack with the others', () => {
  for (const t of ['skate_midnight', 'skate_radical']) {
    assert.equal(BOARDS[t].kind, 'skate'); assert.ok(SKATES.includes(t), t);
    assert.ok(BOARDS[t].deck > 0.07 && BOARDS[t].deck < 0.13 && BOARDS[t].top > 6 && BOARDS[t].top < 8.5, t);
  }
  assert.equal(SKATES.length, 5);
});

test('the Leonida is a second hull: moored off the resort beaches, its own helm and handling', () => {
  assert.equal(HULLS.speedboat, BOAT); assert.equal(HULLS.leonida, LEONIDA);
  for (const id of LEONIDA_AT) assert.ok(MOORINGS.includes(id), id);
  assert.ok(LEONIDA.bow - LEONIDA.stern > 8 && LEONIDA.keel > 0 && LEONIDA.helm.z < 0, 'port-side helm, drawn from its keel');
  // flat out it settles where the thrust meets the drag: a little quicker than the sports boat, under 55 knots
  const vmax = D => Math.sqrt(D.thrust / D.drag);
  assert.ok(vmax(LEONIDA) > vmax(BOAT) && vmax(LEONIDA) * 1.944 < 55);
});

test('the yachts lie off the resorts in open sea, and block a boat running into them', () => {
  // a coast running north-south through every anchorage's hotel, sea to the east: each lies out in it
  const Y = new Yachts({ island: { isSea: x => x > 20000, seaY: 12 } });
  assert.equal(Y.plan().length, 0, 'none where there\'s no sea');
  Y.G.island.isSea = () => true;
  const list = Y.plan();
  assert.equal(list.length, ANCHORAGES.length);
  assert.ok(ANCHORAGES.length >= 4 && YACHT.len === 18);
  Y.list = [{ x: 100, z: 0, h: 0 }];
  assert.ok(Y.blocks(100, 0) && Y.blocks(95, 2) && Y.blocks(108, 0.3));
  assert.ok(!Y.blocks(100, 4) && !Y.blocks(112, 0) && !Y.blocks(108, 2));
});
