// (v1.6.7) Fist fights that look like fights: the fight clips played on the spot (their hips wandered up to a metre
// off the figure, so bodies jumped sideways and Cal ended up inside the man he hit), each blow stepped in to the reach
// it lands at, opponents that step rather than slide and never stand inside him, a flash, spray and hit-stop as a
// blow lands, the head snapped away from it, and a camera that frames the pair.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AnimationClip, VectorKeyframeTrack } from 'three';
import { inPlace } from '../../../src/riggedPeople.js';
const src = f => fs.readFileSync(new URL('../../../src/' + f, import.meta.url), 'utf8');

// the hips' track of a GLB's clip, read straight from the file
function hips(file, name) {
  const b = fs.readFileSync(new URL('../../../www/characters/' + file, import.meta.url)), jl = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + jl)), bin = b.slice(20 + jl + 8);
  const an = J.animations.find(a => a.name === name);
  for (const ch of an.channels) {
    if (J.nodes[ch.target.node].name !== 'Hips' || ch.target.path !== 'translation') continue;
    const acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], n = a.type === 'VEC3' ? 3 : 1; return Float32Array.from(new Float32Array(bin.buffer, bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * n)); };
    const s = an.samplers[ch.sampler]; return new VectorKeyframeTrack('Hips.position', acc(s.input), acc(s.output));
  }
}
test('fight clips are held over the figure\'s spot: no sideways jump into a blow, no step inside him', () => {
  for (const [file, idle, names] of [['cal.glb', 'standing_relax', ['bx_jab', 'bx_knee', 'kick_round', 'kick_high', 'bx_rupperhook', 'dodge_d']], ['fight_rig.glb', null, ['bx_guard', 'bx_jab', 'kick_round', 'kick_high']]]) {
    const clips = names.map(n => new AnimationClip(n, -1, [hips(file, n)]));
    const before = clips.map(c => { const v = c.tracks[0].values; let m = 0; for (let k = 0; k < v.length; k += 3) m = Math.max(m, Math.hypot(v[k] - v[0], v[k + 2] - v[2]), Math.hypot(v[k], v[k + 2])); return m; });
    if (idle) clips.push(new AnimationClip(idle, -1, [hips(file, idle)]));
    assert.ok(Math.max(...before) > (file === 'cal.glb' ? 40 : 0.3), 'as made they wander (' + file + ')');
    inPlace(clips, idle);
    const ref = idle ? clips.at(-1).tracks[0].values : [0, 0, 0];
    for (const c of clips.slice(0, names.length)) {
      const v = c.tracks[0].values; let ys = new Set();
      for (let k = 0; k < v.length; k += 3) { assert.equal(v[k], ref[0], c.name); assert.equal(v[k + 2], ref[2], c.name); ys.add(v[k + 1]); }
      assert.ok(ys.size > 1 || c.name === 'bx_guard', c.name + ' keeps its rise and dip');
    }
    inPlace(clips, idle);   // (twice is the same)
  }
});
test('each blow steps in to the reach it lands at, timed to land; opponents too, and never inside him', () => {
  const c = src('combat.js'), b = src('brawl.js');
  for (const m of ['jab', 'cross', 'hook', 'knee', 'roundhouse', 'frontKick']) assert.match(c, new RegExp('\\n  ' + m + ':\\s*\\{ clip: \'[a-z_0-9]+\', r: [01]\\.\\d+'));
  assert.match(c, /want = m\.r \|\| /);
  assert.match(c, /left = Math\.max\(dt, m\.at - m\.t\)/);
  assert.match(b, /F\.move\.r \|\| 1\.05/);
  assert.match(b, /d < 0\.62/);
  assert.match(b, /F\.slip = \{/);
  assert.doesNotMatch(b, /p\.x = nx; p\.z = nz; \}\n    F\.cool = Math\.min\(F\.cool, 0\.35\)/, 'a slip is a step, not a jump');
});
test('a blow lands: flash, spray, hit-stop, the head snapped from it; dust when they hit the floor; the fight framed', () => {
  const app = src('app.js'), fx = src('fightFx.js'), rp = src('riggedPeople.js'), pl = src('player.js'), c = src('combat.js'), b = src('brawl.js');
  assert.match(app, /G\.hitstop > 0\) \{ G\.hitstop -= rawDt; dt \*= 0\.08/);
  assert.match(app, /G\.fightFx\.update\(dt\)/);
  assert.match(fx, /G\.hitstop = Math\.max/);
  assert.match(c, /G\.fightFx\?\.hit\(cp, dv, k\)/);
  assert.match(c, /p\.whip = \{/);
  assert.match(b, /act\.whip = \{/);
  assert.match(rp, /if \(a\.whip\) \{/);
  assert.match(c, /watchFall\(p\)/);
  assert.match(pl, /fightFoe\(\)/);
  assert.match(rp, /a\.mxBike\?\.racer \|\| a\.fight( \|\| a\.story)? \? -1/, 'a fighter always drawn in full');
});
test('out of a plane in first person: third person on the parachute, Cal in his harness, no first-person gun', () => {
  const pl = src('player.js'), c = src('combat.js');
  assert.match(pl, /G\.parachute\?\.control\(dt, input\)\) this\.offFoot\(\)/);
  assert.match(pl, /offFoot\(\) \{[\s\S]{0,400}this\.firstPerson = false; this\.scopeActive = false; G\.combat\?\.fpArms\?\.hide/);
  assert.match(c, /G\.wanted\?\.holding\?\.\(\) \|\| !!G\.parachute\?\.state/);
  assert.match(c, /G\.flight\?\.active \|\| this\.G\.parachute\?\.state \|\| B\?\.me\?\.swimming\) \{ this\.ensureGun\(i, null\)/);
});
