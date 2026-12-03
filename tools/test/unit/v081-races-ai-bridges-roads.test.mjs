import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AI_SKILLS, racingDriver, prepare } from '../../../src/racing.js';
import { chooseSurface, triangleHeight } from '../../../src/drivingSurface.js';

const races = JSON.parse(fs.readFileSync('www/world/races.json', 'utf8'));
const racingSrc = fs.readFileSync('src/racing.js', 'utf8');
const hudSrc = fs.readFileSync('src/hud.js', 'utf8');
const tilesSrc = fs.readFileSync('src/tiles.js', 'utf8');
const roadProfSrc = fs.readFileSync('src/roadProfile.js', 'utf8');

test('v0.81 checkpoint reached visual clutter removed while audio chime remains', () => {
  assert.match(hudSrc, /if\s*\(\s*notice\s*&&\s*!G\.racing\?\.race\s*\)\s*this\.toast\(notice\)/, 'hud.js must suppress Waypoint reached toast during races');
  assert.doesNotMatch(racingSrc, /el\.classList\.toggle\('cp'/, 'racing.js must not flash checkpoint HUD banner class');
  assert.match(racingSrc, /G\.audio\?\.checkpoint\?\./, 'racing.js must still play checkpoint audio chime');
});

test('v0.81 all 22 races start facing straight forward with grid behind start line and zero immediate turns', () => {
  assert.ok(races.venues.length >= 22, `expected at least 22 venues, got ${races.venues.length}`);
  for (const V of races.venues) {
    const P = V.line, n = P.length, loop = V.kind === 'circuit', st = V.start;
    const at = i => loop ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
    const g4 = V.grid[4] || V.grid[0];
    const gx = Math.cos(g4[2]), gz = Math.sin(g4[2]);
    const p0 = P[st], pA = P[at(st + 6)], pB = P[at(st + 12)];
    const dA = Math.hypot(pA[0] - p0[0], pA[2] - p0[2]) || 1;
    const dB = Math.hypot(pB[0] - p0[0], pB[2] - p0[2]) || 1;
    const dot6 = (gx * (pA[0] - p0[0]) + gz * (pA[2] - p0[2])) / dA;
    const dot12 = (gx * (pB[0] - p0[0]) + gz * (pB[2] - p0[2])) / dB;
    assert.ok(dot6 > 0.88, `${V.id}: grid heading misaligned at 24m ahead (dot=${dot6.toFixed(2)})`);
    assert.ok(dot12 > 0.85, `${V.id}: grid heading misaligned at 48m ahead (dot=${dot12.toFixed(2)})`);
    const sdx = P[at(st + 1)][0] - p0[0], sdz = P[at(st + 1)][2] - p0[2], sl = Math.hypot(sdx, sdz) || 1;
    const gAhead = ((g4[0] - p0[0]) * sdx + (g4[1] - p0[2]) * sdz) / sl;
    assert.ok(gAhead < -5, `${V.id}: grid[4] must sit behind start line (got ${gAhead.toFixed(1)}m)`);
  }
});

test('v0.81 AI drivers have distinct skill tiers and give racing room when alongside player', () => {
  assert.ok(AI_SKILLS.length >= 5, 'expected at least 5 AI skill tiers');
  const skills = AI_SKILLS.map(s => s.skill);
  assert.ok(Math.max(...skills) > 1.04 && Math.min(...skills) < 0.94, 'AI skill tiers should span fast Champion down to Rookie');
  // Simulate a straight road with the player directly alongside to the left (l = +1.8m, a = 0.5m)
  const line = [];
  for (let i = 0; i < 60; i++) line.push([i * 4, 0, 0, 4.5]);
  const V = prepare({ id: 't', name: 'T', kind: 'sprint', laps: 1, prize: 0, start: 4, line, checkpoints: [59], grid: [[0, 0, 0, 0]] });
  const r = { i: 10, lat: 0, latT: 0, skill: 1.05, grip: 1.05, brakeG: 0.6, pace: 1.05 };
  const v = { model: 'porsche911', x: 40, z: 0, heading: 0 };
  const ph = { vx: 25, vz: 0, surf: 1 };
  const playerCar = { x: 40.5, z: 1.8, heading: 0, v: 25, player: true, ph: { vx: 25, vz: 0 } };
  racingDriver(V, r, v, ph, [v, playerCar], 1 / 60);
  // (lat is to the left, along the line's normal; the player is on the right at z = +1.8: away is lat > 0)
  assert.ok(r.lat > 0, `AI must steer gently away from side-by-side player (got lat=${r.lat})`);
});

test('v0.81 bridge deck surface lock and triangle seam tolerance prevent falling through bridges', () => {
  // Micro-seam just outside triangle edge (-1e-3) still resolves cleanly
  const tri = new Float32Array([0, 10, 0, 10, 10, 0, 0, 10, 10]);
  assert.equal(triangleHeight(tri, 0, -0.005, 5), 10);
  // Car on a bridge at y=46.5 over terrain at y=40.0 stays locked on the bridge deck even if ref dipped slightly
  assert.equal(chooseSurface(40.0, [46.5], 45.2), 46.5);
  // Car underneath the bridge on the lower road at y=40.0 does NOT jump up onto the 46.5m bridge
  assert.equal(chooseSurface(40.0, [46.5], 40.1), 40.0);
  // tiles.js vehicleGround includes analytical net.decks candidates
  assert.match(tilesSrc, /this\.net\.decks\(x,z,decks\)/, 'vehicleGround must include analytical bridge deck heights');
  // roadProfile.js includes interior vertical dip smoothing
  assert.match(roadProfSrc, /baseGs/, 'roadProfile.js must smooth interior road dips');
});
