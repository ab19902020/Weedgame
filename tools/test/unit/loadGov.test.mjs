import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneWeight, pressure, shedPlan, LoadGov } from '../../../src/loadGov.js';

test('scene weight: nothing on a quiet street, most of it in a five-star chase with cars alight', () => {
  assert.equal(sceneWeight(0, 0), 0);
  assert.equal(sceneWeight(2, 4), 0);
  assert.ok(sceneWeight(5, 0) > 0.5 && sceneWeight(5, 0) < 0.6);
  assert.equal(sceneWeight(5, 30), 1);
});
test('pressure: the resolution floored, or the phone warm', () => {
  assert.equal(pressure(false, null), 0);
  assert.equal(pressure(true, null), 1);
  assert.equal(pressure(false, 0.4), 0);
  assert.ok(Math.abs(pressure(false, 0.7) - 0.5) < 1e-9);
  assert.equal(pressure(false, 1.2), 1);
});
test('the plan sheds the crowd, the traffic and the effects, never below about half', () => {
  assert.deepEqual(shedPlan(0), { crowd: 1, traffic: 1, fx: 1, shadowSlack: 0 });
  const p = shedPlan(1);
  assert.ok(p.crowd >= 0.6 && p.traffic >= 0.65 && p.fx >= 0.55 && p.shadowSlack === 1);
});
test('governor: a heavy scene on a cool phone sheds a little; struggling it sheds most, and recovers slowly', () => {
  const G = { wanted: { level: 5 }, fireFx: { crowd: 24 }, peds: {}, traffic: {}, thermalGov: { headroom: 0.2 } };
  const L = new LoadGov(G);
  for (let i = 0; i < 300; i++) L.update(1 / 30);
  assert.ok(L.shed > 0.35 && L.shed < 0.5, 'heavy but coping: ' + L.shed);
  G._resFloored = true;
  for (let i = 0; i < 150; i++) L.update(1 / 30);
  assert.ok(L.shed > 0.9, 'struggling: ' + L.shed);
  assert.ok(G.peds.loadScale < 0.65 && G.traffic.loadScale < 0.7 && G.fxLoad < 0.6 && G.shadowSlack === 1);
  G._resFloored = false; G.wanted.level = 0; G.fireFx.crowd = 0;
  for (let i = 0; i < 60; i++) L.update(1 / 30);
  assert.ok(L.shed > 0.5, 'recovers slowly, not at once: ' + L.shed);
  for (let i = 0; i < 3600; i++) L.update(1 / 30);
  assert.ok(L.shed < 0.05, 'back to normal: ' + L.shed);
});
