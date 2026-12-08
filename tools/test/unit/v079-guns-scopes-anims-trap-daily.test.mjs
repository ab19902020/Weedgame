import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WEAPONS, BY_KEY } from '../../../src/weaponsData.js';
import { STATIONS } from '../../../src/radio.js';

test('v0.79 Every firearm has a custom aimProfile and sniper has 4x/8x optical scope profile', () => {
  const guns = WEAPONS.filter(w => !w.melee);
  assert.ok(guns.length >= 9, `Expected >=9 firearms, got ${guns.length}`);
  for (const w of guns) {
    assert.ok(w.aimProfile, `Weapon ${w.key} missing aimProfile`);
    assert.ok(['pistol', 'smg', 'shotgun', 'rifle', 'sniper', 'grenade', 'rpg'].includes(w.aimProfile.reticle)   /* (grenade and rpg: v0.84) */, `Unexpected reticle for ${w.key}`);
    assert.ok(w.aimProfile.fov > 0 && w.aimProfile.fov <= 60, `Invalid ADS FOV for ${w.key}`);
    assert.ok(w.aimProfile.sens > 0 && w.aimProfile.sens < 1, `Invalid aim sens for ${w.key}`);
    assert.ok(w.aimProfile.kick > 0, `Missing recoil kick for ${w.key}`);
  }
  const sn = BY_KEY.sniper.aimProfile;
  assert.equal(sn.scope, true);
  assert.equal(sn.fov, 16);
  assert.equal(sn.fov2, 8);
  assert.ok(sn.sens2 < sn.sens, '8x scope sensitivity must be finer than 4x');
});

test('v0.79 Optical sniper scope HUD, per-weapon reticles, hitmarkers, and recoil/zoom hooks exist', () => {
  const hudSrc = fs.readFileSync('src/hud.js', 'utf8');
  for (const sym of ['sniperScope', 'scZoomBtn', 'scDist', 'scMag', 'sgRing', '--bloom', 'hitMarkerT']) {
    assert.ok(hudSrc.includes(sym), `src/hud.js must include ${sym}`);
  }
  const css = fs.readFileSync('www/hud.css', 'utf8');
  for (const sym of ['#sniperScope', '#reticle.w-shotgun', '#reticle.w-rifle', '#reticle.hit .hm', '#reticle.crit .hm']) {
    assert.ok(css.includes(sym), `www/hud.css must style ${sym}`);
  }
  const combatSrc = fs.readFileSync('src/combat.js', 'utf8');
  for (const sym of ['toggleScopeZoom()', 'this.recoilKick', 'this.hitMarkerT', 'this.hitMarkerCrit']) {
    assert.ok(combatSrc.includes(sym), `src/combat.js must implement ${sym}`);
  }
  const playerSrc = fs.readFileSync('src/player.js', 'utf8');
  assert.ok(playerSrc.includes('this.scopeActive = scopeActive'), 'src/player.js must drive scopeActive');
});

test('v0.79 Character walk animation computes real displacement velocity and cancels idle fidget lock to prevent sliding', () => {
  const rigSrc = fs.readFileSync('src/riggedPeople.js', 'utf8');
  assert.ok(rigSrc.includes('dispSpeed'), 'riggedPeople.js must compute real horizontal displacement speed');
  assert.ok(rigSrc.includes('R.fidgets?.includes(slot.clip)'), 'riggedPeople.js must cancel idle fidget lock when character moves');
});

test('v0.79 Trap Daily radio station exists with its 10 MP3 tracks present (the duplicate Alt Mix dropped, v1.7.5) in www/radio/', () => {
  const trap = STATIONS.find(s => s.id === 'trap');
  assert.ok(trap, 'STATIONS must include Trap Daily (id: trap)');
  assert.equal(trap.name, 'Trap Daily');
  assert.equal(trap.tracks.length, 10, `Expected 10 Trap Daily tracks, got ${trap.tracks.length}`);
  for (const [title, file] of trap.tracks) {
    assert.ok(title.length > 0);
    const full = `www/radio/${file}`;
    assert.ok(fs.existsSync(full), `Missing Trap Daily audio file: ${full}`);
    const st = fs.statSync(full);
    assert.ok(st.size > 500_000, `Trap Daily track ${file} unexpectedly small (${st.size} bytes)`);
  }
});
