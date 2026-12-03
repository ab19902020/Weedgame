import test from 'node:test';
import assert from 'node:assert/strict';
import { tuneGraphics } from '../../../src/graphics.js';
import { loadLab, saveLab, LAB_DEFAULTS, thermalTrim, ThermalGov, groupOf, GROUPS } from '../../../src/gfxLab.js';
import { blurBox, bakeContactAO } from '../../../src/contactAO.js';

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };

test('the lab: defaults, saved choices and ?lab_ overrides; only changes are stored', () => {
  const st = mem();
  assert.deepEqual(loadLab(new URLSearchParams(''), st), LAB_DEFAULTS);
  const L = loadLab(new URLSearchParams(''), st); L.upscaler = 'fsr1'; L.vao = false; saveLab(L, st);
  assert.deepEqual(JSON.parse(st.m.get('greenCounty.lab')), { upscaler: 'fsr1', vao: false });
  const back = loadLab(new URLSearchParams(''), st);
  assert.equal(back.upscaler, 'fsr1'); assert.equal(back.vao, false); assert.equal(back.cascades, true);
  const q = loadLab(new URLSearchParams('lab_vao=1&lab_cascades=0&lab_dynres=classic'), st);
  assert.equal(q.vao, true); assert.equal(q.cascades, false); assert.equal(q.dynres, 'classic');
  // junk in storage is ignored, wrong types too
  st.setItem('greenCounty.lab', '{bad'); assert.deepEqual(loadLab(new URLSearchParams(''), st), LAB_DEFAULTS);
  st.setItem('greenCounty.lab', '{"vao":"no"}'); assert.equal(loadLab(new URLSearchParams(''), st).vao, true);
});

test('the frame breakdown groups systems by name', () => {
  assert.equal(GROUPS[groupOf('traffic.update')][0], 'Traffic & people');
  assert.equal(GROUPS[groupOf('hud.update')][0], 'HUD & sound');
  assert.equal(GROUPS[groupOf('post.render')][0], 'Render (CPU)');
  assert.equal(groupOf('mystery.update'), GROUPS.length, 'anything else is Other');
});

test('fast resolution controller: reacts in one window when well over, small steps, recovers gently', () => {
  const st = { fps: 60, quiet: 0 };
  const tune = (ms, s) => tuneGraphics(st, ms, 60, s, .5, 1, .06, true);
  const a = tune(25, .8);   // 50% over: drops at once
  assert.ok(a < .8 && a >= .8 - .09 - 1e-9, 'one bounded step down: ' + a);
  assert.equal(Math.round(a * 50), a * 50, 'quantised to 0.02 (fewer render-target resizes)');
  assert.equal(tune(19.5, .8), .8, 'a little over: wait for a second window');
  assert.ok(tune(19.5, .8) < .8, '...then step');
  for (let i = 0; i < 2; i++) assert.equal(tune(15, .6), .6);
  assert.equal(tune(15, .6), .64, 'three quiet windows: up by half a step (rounded)');
  assert.equal(tune(30, .5), .5, 'never below the floor');
});

test('thermal trim: nothing below 60% headroom, eases to 85%, 80% past 0.95; governor drops fast, recovers slowly', () => {
  assert.equal(thermalTrim(-1), 1); assert.equal(thermalTrim(NaN), 1); assert.equal(thermalTrim(0.4), 1);
  assert.ok(Math.abs(thermalTrim(0.95 - 1e-9) - 0.85) < 1e-6); assert.equal(thermalTrim(1.2), 0.8);
  let h = 1.0; const gov = new ThermalGov({ lab: {} }, { thermalHeadroom: () => h });
  gov.update(0); assert.equal(gov.trim, 0.8);
  h = 0.2; gov.update(1); assert.equal(gov.trim, 0.8, 'read only every 5 s');
  gov.update(5); assert.ok(Math.abs(gov.trim - 0.812) < 1e-9, 'creeps back up');
  const off = new ThermalGov({ lab: { thermal: false } }, { thermalHeadroom: () => 1.2 }); off.update(0);
  assert.equal(off.trim, 1); assert.equal(off.headroom, 1.2, 'switched off: still shown, nothing trimmed');
  const none = new ThermalGov({}, undefined); none.update(10); assert.equal(none.headroom, null);
});

test('contact AO: open ground stays lit, the foot of a wall and a yard go darker, never below the floor', () => {
  const N = 32, cover = new Float32Array(N * N).fill(-1e9), out = new Uint8Array(N * N);
  for (let z = 10; z < 22; z++) for (let x = 10; x < 22; x++) cover[z * N + x] = 6;   // a building
  bakeContactAO(cover, N, out);
  assert.equal(out[2 * N + 2], 255, 'open ground far from it');
  const foot = out[16 * N + 9], away = out[16 * N + 4];
  assert.ok(foot < 230 && foot < away, `darker at the wall's foot (${foot}) than 5 m off (${away})`);
  assert.ok(Math.min(...out) >= Math.round(0.4 * 255), 'floor');
  // the box blur keeps the total
  const a = new Float32Array(N * N); a[5 * N + 5] = 1; const b = new Float32Array(N * N); blurBox(a, b, N, 2);
  assert.ok(Math.abs(b.reduce((s, v) => s + v, 0) - 1) < 1e-5);
});

test('thermal: cool below 45% headroom, warm from 60%, unchanged between', async () => {
  let h = 0.3; const gov = new ThermalGov({ lab: {} }, { thermalHeadroom: () => h });
  assert.equal(gov.cool, null);
  gov.update(0); assert.equal(gov.cool, true);
  gov.update(5); assert.equal(gov.coolFor, 5);
  h = 0.5; gov.update(5); assert.equal(gov.cool, true, 'between: holds');
  h = 0.65; gov.update(5); assert.equal(gov.cool, false); assert.equal(gov.coolFor, 0);
  h = 0.5; gov.update(5); assert.equal(gov.cool, false, 'between: holds');
});
