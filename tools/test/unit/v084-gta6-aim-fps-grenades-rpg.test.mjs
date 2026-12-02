import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WEAPONS, BY_KEY } from '../../../src/weaponsData.js';

const playerSrc = fs.readFileSync('src/player.js', 'utf8');
const combatSrc = fs.readFileSync('src/combat.js', 'utf8');
const hudSrc = fs.readFileSync('src/hud.js', 'utf8');
const cssSrc = fs.readFileSync('www/hud.css', 'utf8');

test('v0.84 intrusive big opticOverlay is disabled in favour of clean GTA 6 pinpoint reticle while sniper optical scope stays active', () => {
  assert.match(hudSrc, /if \(this\.opticEl && !this\.opticEl\.hidden\) this\.opticEl\.hidden = true;/, 'hud.js must keep opticOverlay hidden');
  assert.match(hudSrc, /this\.scopeEl\.hidden = !scopeOn;/, 'sniper optical scope must remain active');
  assert.match(cssSrc, /#reticle\.ads \.t\{opacity:\.38\}/, 'GTA 6 ADS reticle must tighten cleanly');
});

test('v0.84 Call of Duty First-Person shooting view and GTA 6 over-the-shoulder aiming camera exist', () => {
  assert.match(playerSrc, /FOOT_MODES = \['Close', 'First person', 'Far', 'High'\]/, 'First person must be in FOOT_MODES');
  assert.match(playerSrc, /this\.firstPerson = firstPerson;/);
  assert.match(playerSrc, /aimD = ap\?\.reticle === 'rifle' \? 1\.78/, 'GTA 6 OTS camera pull-in must be configured');
  assert.match(combatSrc, /poseFirstPerson\(i, dt\)/, 'combat.js must render CoD First-Person 3D viewmodel');
});

test('v0.84 Frag Grenades and RPG Rocket Launcher are registered with procedural 3D models, projectile physics, explosions, and wheel icons', () => {
  assert.ok(BY_KEY.grenade && BY_KEY.grenade.throwable, 'grenade must be in WEAPONS as throwable');
  assert.ok(BY_KEY.rpg && BY_KEY.rpg.launcher, 'rpg must be in WEAPONS as launcher');
  assert.ok(WEAPONS.length >= 12);
  assert.match(combatSrc, /buildProceduralWeapon\(key\)/);
  assert.match(combatSrc, /fireProjectile\(i, w\)/);
  assert.match(combatSrc, /updateProjectiles\(dt\)/);
  assert.match(combatSrc, /detonate\(pos, radius, dmg\)/);
  assert.match(hudSrc, /grenade: svg\(/);
  assert.match(hudSrc, /rpg: svg\(/);
});
