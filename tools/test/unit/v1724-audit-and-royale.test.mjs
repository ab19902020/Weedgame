import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { clearStaleRemand, isCustodyBlocking, confirmMissionBail } from '../../../src/missionBail.js';
import { crateLoot, planRing, makeTeams } from '../../../src/royale.js';

test('v1.7.24-v1.7.27: carPhysics uses visual-only damage and trail-braking corner bite', () => {
  const src = fs.readFileSync('src/carPhysics.js', 'utf8');
  assert.match(src, /const dmg = NO_DMG;/, 'car damage should be visual-only');
  assert.match(src, /const trailBrake =/, 'corner-entry trail-braking should be implemented');
});

test('v1.7.27: post.js tightens SSR thickness and wet/luminance gating', () => {
  const src = fs.readFileSync('src/post.js', 'utf8');
  assert.match(src, /ssrPass\.thickness\.value = 0\.22;/);
  assert.match(src, /wetBoost/);
});

test('v1.7.25-v1.7.26: missionBail clears stale prison.remand and confirms safely headless', () => {
  const G = {
    prison: { custody: { placed: true, site: { id: 'prisongate' } } },
    brothers: { me: { inside: null } },
  };
  assert.equal(clearStaleRemand(G), true);
  assert.equal(isCustodyBlocking(G), false);
  let called = false;
  confirmMissionBail(G, 'Leave?', () => { called = true; });
  assert.equal(called, true);
});

test('v1.7.24-v1.7.26: Drop Zone crates have glowing animated halo/beacon and valid loot', () => {
  const src = fs.readFileSync('src/royale.js', 'utf8');
  assert.match(src, /userData\.halo/);
  assert.match(src, /userData\.beacon/);
  const loot = crateLoot(42);
  assert.ok(Array.isArray(loot) && loot.length >= 1);
  const ring = planRing(-2366, -2133);
  assert.equal(ring.length, 6);
  const teams = makeTeams(4, 50);
  assert.equal(teams.reduce((s, t) => s + t.size, 0), 50);
});
