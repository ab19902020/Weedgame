// (v1.6.5) the race rivals: a U-turn hairpin taken on the handbrake and driven away from (not crashed into the far kerb
// and reset, as every rival was at Wokingham Loop's), the whole field through a hairpin one at a time instead of jammed,
// and each tier's engine and tyres a step apart, more when it has dropped behind you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CarDynamics } from '../../../src/carPhysics.js';
import { MODELS } from '../../../src/vehicles.js';
import { prepare, racingDriver, AI_SKILLS } from '../../../src/racing.js';
import { aiPower, aiGrip } from '../../../src/raceFeel.js';

const J = JSON.parse(readFileSync(new URL('../../../www/world/races.json', import.meta.url), 'utf8'));
const world = list => new CarDynamics({ world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 }, events: { emit: () => {} }, tiles: { landcover: () => 1, ground: () => 0, tileAt: () => null, buildingsNear() {} }, traffic: { list } });

test('tier engines and tyres: Champion above Rookie, and more when behind than ahead', () => {
  const champ = AI_SKILLS[0].skill, rook = AI_SKILLS.at(-1).skill;
  assert.ok(aiPower(champ, 0) > 1.1 && aiPower(rook, 0) < 1, 'tier power spread');
  assert.ok(aiGrip(champ, 0) > 1.04 && aiGrip(rook, 0) < 1, 'tier grip spread');
  assert.ok(aiPower(1, -300) > aiPower(1, 0) && aiPower(1, 300) < aiPower(1, 0), 'catch-up');
  assert.ok(aiPower(1, -1e4) < 1.1 && aiPower(1, 1e4) > 0.97, 'bounded');
});

test('a rival takes the Wokingham Loop U-turn and drives away from it', () => {
  const V = prepare(J.venues.find(v => v.id === 'wokingham_loop'));
  assert.ok(V.HP?.length >= 1, 'hairpins found');
  const H = V.HP[0], from = (H.tip - 40 + V.n) % V.n, list = [], dyn = world(list), a = from + 1;
  const v = { id: 'c', model: 'porsche911', def: MODELS.porsche911, x: V.X[from], y: 0, z: V.Z[from], heading: Math.atan2(V.Z[a] - V.Z[from], V.X[a] - V.X[from]), sp: 0, v: 0, racer: true };
  list.push(v); const ph = dyn.ph(v); ph.vx = Math.cos(v.heading) * 22; ph.vz = Math.sin(v.heading) * 22;
  const T = AI_SKILLS[0], r = { v, i: from, lap: 0, grip: T.grip, skill: T.skill, brakeG: T.brakeG, aggr: T.aggr, slip: 0, pace: T.skill, lat: 0, latT: 0 };
  let maxOff = 0, past = false;
  for (let f = 0; f < 60 * 16 && !past; f++) {
    const c = racingDriver(V, r, v, ph, list, 1 / 60); dyn.drive(v, 1 / 60, c); dyn.flush(v);
    maxOff = Math.max(maxOff, r.off);
    let d = V.S[r.i] - V.S[H.tip]; if (d < -V.total / 2) d += V.total;
    if (d > 60 && Math.hypot(ph.vx, ph.vz) > 12) past = true;
  }
  assert.ok(past, 'round the hairpin and away at speed within 16 s');
  assert.ok(maxOff < V.HW[H.tip] + 12, `stayed near the road (worst ${maxOff.toFixed(1)} m off the line)`);
});

test('the whole field through a hairpin without jamming', () => {
  const V = prepare(J.venues.find(v => v.id === 'wokingham_loop')), H = V.HP[0], list = [], dyn = world(list), racers = [];
  for (let k = 0; k < 6; k++) {
    const j = (H.tip - 30 - k * 4 + V.n) % V.n, a = j + 1, side = (k % 2 ? 1 : -1) * 1.6, hd = Math.atan2(V.Z[a] - V.Z[j], V.X[a] - V.X[j]);
    const v = { id: 'c' + k, model: 'porsche911', def: MODELS.porsche911, x: V.X[j] - Math.sin(hd) * side, y: 0, z: V.Z[j] + Math.cos(hd) * side, heading: hd, sp: 0, v: 0, racer: true };
    list.push(v); const ph = dyn.ph(v); ph.vx = Math.cos(hd) * 15; ph.vz = Math.sin(hd) * 15;
    const T = AI_SKILLS[k % AI_SKILLS.length];
    racers.push({ v, i: j, lap: 0, grip: T.grip, skill: T.skill, brakeG: T.brakeG, aggr: T.aggr, slip: 0, pace: T.skill, lat: 0, latT: 0 });
  }
  const through = new Set();
  for (let f = 0; f < 60 * 60 && through.size < racers.length; f++) {
    for (const r of racers) {
      const c = racingDriver(V, r, r.v, dyn.ph(r.v), list, 1 / 60); dyn.drive(r.v, 1 / 60, c); dyn.flush(r.v);
      let d = V.S[r.i] - V.S[H.tip]; if (d < -V.total / 2) d += V.total;
      if (d > 50) through.add(r);
    }
  }
  assert.equal(through.size, racers.length, `${through.size} of ${racers.length} through the hairpin within a minute`);
});
