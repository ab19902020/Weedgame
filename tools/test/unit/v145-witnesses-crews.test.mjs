// v1.4.5: the police come only when someone sees (or in town hears) a crime and rings it in; a gun going off in the
// woods is nobody's business; a body nobody saw fall is rung in when someone comes across it; the fire and ambulance
// crews can be shot (they become one of the crowd, their crewmates run and radio it in); and every appliance the
// brigade sends is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
const { Wanted } = await import('../../../src/wanted.js');
const { MODELS } = await import('../../../src/vehicles.js');
const { readFileSync } = await import('node:fs');

// a world: town (buildings and pavements) east of x = 0, woods west of it
function world() {
  const handlers = {}, peds = [];
  const G = {
    time: 0, peds: { list: peds }, police: { units: [], officers: [] },
    brothers: { me: { x: 0, y: 0, z: 0 } },
    tiles: { landcover: (x) => x > 0 ? ((Math.floor(x / 10) % 2) ? 3 : 2) : 5, ground: () => 0, insideBuilding: () => false },
    events: { on: (k, f) => (handlers[k] ||= []).push(f), emit: (k, e) => (handlers[k] || []).forEach(f => f(e)) },
    hud: { banner() {} }, haptics: null, roadName: () => 'a road',
  };
  return { G, W: new Wanted(G, null), peds };
}
const walker = (x, z) => ({ x, y: 0, z, mode: 'walk' });

test('a gun fired in the woods is never rung in, however many times', () => {
  const { G, W, peds } = world();
  peds.push(walker(-400, 0));                                   // (a walker a long way off in the same wood)
  for (let i = 0; i < 50; i++) { G.time += 30; G.events.emit('gunfire', { x: -2000, z: 0 }); }
  assert.equal(W.reports.length, 0);
  // even with someone close by in the wood: shooting out in the country is nobody's business
  peds.push(walker(-1990, 5));
  G.time += 30; G.events.emit('gunfire', { x: -2000, z: 0 });
  assert.equal(W.reports.length, 0);
});

test('(v1.5.3) shots fired in town are not rung in at all: only a killing brings the police', () => {
  const { G, W, peds } = world();
  peds.push(walker(540, 0), walker(510, 5));
  for (let i = 0; i < 10; i++) { G.time += 30; G.events.emit('gunfire', { x: 500, z: 0 }); G.events.emit('explosion', { x: 500, y: 0, z: 0, by: 'player' }); }
  assert.equal(W.reports.length, 0);
  assert.equal(W.level, 0);
});

test('a killing nobody saw is rung in when someone comes across the body', () => {
  const { G, W, peds } = world();
  const victim = { x: -1500, y: 0, z: 0, dead: true };
  G.events.emit('pedKilled', { p: victim, by: 'player' });
  assert.equal(W.reports.length, 0, 'unseen: no call yet');
  for (let i = 0; i < 20; i++) { G.time += 1; W.bodies(1); }
  assert.equal(W.reports.length, 0, 'still nobody by');
  peds.push(walker(-1510, 4));
  G.time += 1; W.bodies(1);
  assert.equal(W.reports.length, 1);
  assert.match(W.reports[0].what, /body/);
  assert.equal(W.reports[0].x, victim.x);
});

test('a killing someone saw is rung in', () => {
  const { G, W, peds } = world();
  peds.push(walker(-1530, 0));
  G.events.emit('pedKilled', { p: { x: -1500, y: 0, z: 0, dead: true }, by: 'player' });
  assert.equal(W.reports.length, 1);
  assert.ok(W.reports[0].level >= 1);
});

test('a firefighter or paramedic shot is radioed in at once, two stars', () => {
  const { G, W } = world();
  G.events.emit('crewShot', { x: -1500, z: 0, service: 'ambulance', by: 'player', p: {} });
  assert.equal(W.reports.length, 1);
  assert.equal(W.reports[0].level, 2);
  assert.ok(W.reports[0].at - G.time < 5);
});

test('the crews can be shot: combat traces them and hands them to the crowd (emergency.toPed)', () => {
  const combat = readFileSync(new URL('../../../src/combat.js', import.meta.url), 'utf8'), em = readFileSync(new URL('../../../src/emergency.js', import.meta.url), 'utf8');
  assert.match(combat, /G\.emergency\?\.actors[\s\S]{0,400}crew: true/);
  assert.match(combat, /hit\.crew\) \{ const q = G\.emergency\?\.toPed/);
  assert.match(combat, /G\.emergency\.toPed\(a\)/, 'caught in a blast too');
  assert.match(em, /toPed\(a, by = 'player'\)/);
  assert.match(em, /emit\?\.\('crewShot'/);
});

test('every fire engine and ambulance sent out is drawn (room for them all)', () => {
  const em = readFileSync(new URL('../../../src/emergency.js', import.meta.url), 'utf8'), max = +em.match(/MAX_ENGINES = (\d+)/)[1];
  assert.ok(MODELS.fire.max >= max + 2, `fire engines drawn: ${MODELS.fire.max} for ${max} out`);
  assert.ok(MODELS.ambulance.max >= 8, `ambulances drawn: ${MODELS.ambulance.max}`);
});

test('pursuit cars drive harder: faster on the lanes, catch up when far, relieved when left behind', () => {
  const w = readFileSync(new URL('../../../src/wanted.js', import.meta.url), 'utf8');
  const t = readFileSync(new URL('../../../src/traffic.js', import.meta.url), 'utf8');
  assert.match(t, /if \(v\.siren && v\.law\?\.mode === 'road'\) vmax = Math\.max\(vmax \* 1\.45, 22/);
  assert.match(w, /const DRIVE_R = 110/);
  assert.match(w, /u\.chase = this\.phase === 'active'/);
  assert.match(w, /want = Math\.max\(want, T\.sp \+ clamp\(\(d - 40\) \* 0\.3, 4, 18\)\)/);
  assert.match(w, /relieve\(dt, T\) \{/);
  assert.match(w, /this\.relieve\(dt, T\);/);
  // the shove is cleared whenever a car stops chasing (it could be stolen)
  assert.match(w, /u\.law = null; u\.boost = 0; u\.chase = 1;/);
  assert.match(w, /u\.sp = 0; u\.boost = 0;/);
});
