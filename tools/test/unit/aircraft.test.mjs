// (v1.5.3) the Meshy aircraft (tools/vehicles/aircraft_blender.py) and the service vehicles' set
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { KINDS } from '../../../src/flyovers.js';
import { MODELS } from '../../../src/vehicles.js';
const glb = f => { const b = fs.readFileSync(new URL('../../../www/' + f, import.meta.url)); return { b, j: JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))) }; };

test('the aircraft are meshopt-packed, small, and the rotor and propeller are their own nodes on the spin axis', () => {
  for (const [f, spin] of [['heli', true], ['jet', false], ['lightplane', true]]) {
    const { b, j } = glb(`props/aircraft/${f}.glb`);
    assert.ok(b.length < 700e3, f + ' ' + b.length);
    assert.ok(j.extensionsUsed.includes('EXT_meshopt_compression'), f);
    const s = j.nodes.find(n => n.name === 'spin');
    assert.equal(!!s, spin, f + ' spin node');
    if (s) assert.ok(s.translation && Math.hypot(...s.translation) > 1, f + ' spin node placed at its hub');
  }
  // (v1.5.4) the helicopter's tail rotor is its own node at the end of the boom; the jet has its three nozzles marked
  const h = glb('props/aircraft/heli.glb').j, t = h.nodes.find(n => n.name === 'tail');
  assert.ok(t && t.translation && t.translation[0] < -4, 'heli tail rotor node at the tail');
  const jn = glb('props/aircraft/jet.glb').j.nodes.map(n => n.name);
  for (const e of ['exhaust_c', 'exhaust_l', 'exhaust_r']) assert.ok(jn.includes(e), 'jet ' + e);
  for (const k of Object.values(KINDS)) assert.ok(fs.existsSync(new URL('../../../www/' + k.file, import.meta.url)), k.file);
});

test('the police and ambulance are the Meshy services set, with procedural stand-ins until it loads', () => {
  const meta = JSON.parse(fs.readFileSync(new URL('../../../www/vehicles/services.json', import.meta.url), 'utf8'));
  const names = (meta.cars || meta).map?.(c => c.name) ?? Object.keys(meta);
  for (const m of ['police', 'policevan', 'ambulance']) {
    assert.equal(MODELS[m].set, 'services', m);
    assert.ok(MODELS[m].noTraffic, m + ' never ordinary traffic');
    assert.ok(MODELS[MODELS[m].stand] && !MODELS[MODELS[m].stand].pack, m + ' stand-in');
    assert.ok(JSON.stringify(names).includes(m), m + ' in services.json');
  }
});
