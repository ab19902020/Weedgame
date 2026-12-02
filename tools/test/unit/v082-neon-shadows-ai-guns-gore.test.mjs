import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AI_SKILLS } from '../../../src/racing.js';
import { WEAPONS, BY_KEY, spreadDirs } from '../../../src/weaponsData.js';
import { gravFall, reactionPose } from '../../../src/hitReactions.js';

const vehiclesSrc = fs.readFileSync('src/vehicles.js', 'utf8');
const carCustomSrc = fs.readFileSync('src/carCustom.js', 'utf8');
const mainSrc = fs.readFileSync('src/main.js', 'utf8');
const combatSrc = fs.readFileSync('src/combat.js', 'utf8');
const pedsSrc = fs.readFileSync('src/peds.js', 'utf8');

test('v0.82 neon underglow stays tightly flush under the complete car body without parallax drift', () => {
  // (v0.89: the pool is fitted to the real road surface under the car's four sides and trimmed to its footprint,
  // and the tubes ride on the sprung body)
  assert.match(vehiclesSrc, /_neonGround\(v, def, this\._sm\)/, 'neon pool must be fitted to the ground under the car');
  assert.match(vehiclesSrc, /this\._s\.set\(def\.L \* 1\.22, 1, def\.W \* 1\.4\)/, 'neon pool must be trimmed to the car footprint');
  assert.match(vehiclesSrc, /neonTubes\.setMatrixAt\(nn, this\._tm\)/, 'neon tubes must be placed on the sprung body');
  assert.match(carCustomSrc, /halfExt = vec2\(0\.36, 0\.31\)/, 'neon SDF must cover full underbody footprint');
  assert.match(carCustomSrc, /solidBody = smoothstep/, 'neon shader must stay solid across the complete underbody');
});

test('v0.82 car shadows sit flush for all vehicles including cabin cars and avoid sun Peter-Panning', () => {
  assert.match(vehiclesSrc, /const SHADOW_L = 1\.04, SHADOW_W = 1\.08;/);
  assert.match(vehiclesSrc, /elements\[13\] \+= 0\.014;/, 'contact shadows must sit flush at +0.014 above tarmac');
  const shadowIdx = vehiclesSrc.indexOf('Ground-flush contact shadow for every car');
  const cabinIdx = vehiclesSrc.indexOf('if (!v.hasCabin)');
  assert.ok(shadowIdx > 0 && cabinIdx > shadowIdx, 'contact shadow must run outside if (!v.hasCabin)');
  assert.match(mainSrc, /sun\.shadow\.normalBias = Math\.max\(0\.05/, 'sun shadow normalBias must be tightened to prevent detached car shadows');
});

test('v0.82 AI racing bots have stronger top skill tiers and match tuned player cars', () => {
  assert.ok(AI_SKILLS[0].skill >= 1.12 && AI_SKILLS[0].grip >= 1.15 && AI_SKILLS[0].brakeG >= 0.75, 'Champion AI should be genuinely fast');
  assert.ok(AI_SKILLS[0].tuneShare === 1.0, 'Champion AI should match player garage tune');
});

test('v0.82 weapons have headshot multipliers, stopping power, live bloom, and upgraded character rigging', () => {
  for (const w of WEAPONS) {
    if (w.melee) continue;
    assert.ok(w.headMult >= 2.0, `${w.key} missing headMult`);
    assert.ok(w.stoppingPower >= 0.8, `${w.key} missing stoppingPower`);
  }
  const tight = spreadDirs(BY_KEY.ak, [0, 0, 1], true, () => 0.5, 0)[0];
  const bloomed = spreadDirs(BY_KEY.ak, [0, 0, 1], true, () => 0.5, 0.04)[0];
  assert.ok(Math.hypot(bloomed[0], bloomed[1]) > Math.hypot(tight[0], tight[1]), 'live bloom must widen shot spread');
  assert.match(combatSrc, /Head\/neck pitch tracking/, 'character rigging must track aim pitch with neck/head');
  assert.match(combatSrc, /boltCycle/, 'sniper must animate bolt-action right-hand cycle');
});

test('v0.82 NPC death falls accelerate under gravity with crumple collapse and ground thud', () => {
  assert.equal(gravFall(0), 0);
  assert.equal(gravFall(1), 1);
  // Gravity-accelerated curve moves slower at start (t=0.2) and faster before impact (t=0.7)
  assert.ok(gravFall(0.2) < 0.12, `expected gravity start acceleration, got ${gravFall(0.2)}`);
  assert.ok(gravFall(0.7) > 0.72, `expected fast gravity approach to ground, got ${gravFall(0.7)}`);
  const p = reactionPose({ type: 'shot', dead: true, zone: 'head', style: 'crumple', t: 0.25, side: 1, fallTurn: 0.4 });
  assert.ok(p.knees > 1.5 && p.drop > 0.4, 'crumple headshot should unlock knees and drop body immediately');
  assert.match(pedsSrc, /thudAt/, 'peds.js must trigger pavement impact thud sound on fatal fall');
});
