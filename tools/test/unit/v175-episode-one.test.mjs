// v1.7.5: the story begins. Episode One, "Hold Tight" (src/episodes.js): a new game starts at dusk in Cal's house in
// Woodley, Ollie rings from the boot of a car, Cal tracks his phone west along the M4, stops the car without killing
// him, puts the two kidnappers down, shoots the boot open and drives him home to Whitley. Every line is recorded
// (www/data/vo/ep1.json, www/audio/ep1/) with a lip-sync track, and the speakers' mouths move with them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflate, decode } from '../../../src/data.js';
import { Network } from '../../../src/network.js';
import { duskHour, sunElevation, samplePath, pathAt, dotSpeed, EP1 } from '../../../src/episodes.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('every line of the episode is recorded, with a lip-sync track', () => {
  const m = JSON.parse(read('www/data/vo/ep1.json')), have = new Set(JSON.parse(read('www/audio/ep1/index.json'))), lips = JSON.parse(read('www/audio/ep1/lipsync.json'));
  assert.ok(m.lines.length >= 60);
  for (const l of m.lines) {
    assert.ok(have.has(l.id), l.id + ' recorded');
    assert.ok(fs.statSync(path.join(root, 'www/audio/ep1', l.id + '.mp3')).size > 4000, l.id + ' has audio');
    assert.match(lips[l.id] || '', /^[0-9]{10,}$/, l.id + ' lip sync');
    assert.ok(['CAL', 'OLLIE', 'GOON1', 'GOON2'].includes(l.voice), l.id);
  }
  const text = id => m.lines.find(l => l.id === id).text;
  assert.match(text('EP1_call_01'), /They got me/);
  assert.match(text('EP1_call_02'), /What you on about/);
  assert.match(text('EP1_call_03'), /bagged me.*boot.*kill me/);
  assert.match(text('EP1_call_06'), /shared my location.*come and save me/i);
  assert.match(text('EP1_call_07'), /Hold tight, cuz\. I'm on my way/);
  assert.match(text('EP1_end_01'), /I owe you.*I will call you soon/);
  // the lines the episode plays are all in the script
  const src = read('src/episodes.js'), ids = new Set(m.lines.map(l => l.id));
  for (const id of src.match(/EP1_[a-z0-9_]+/g)) assert.ok(ids.has(id), id + ' in the script');
});

test('a new game starts the episode at dusk, in the house in Woodley', () => {
  // just after sunset on the day: about 16:15 in December, 20:45 at midsummer
  const dec = duskHour(Date.UTC(2026, 11, 8, 12)), jun = duskHour(Date.UTC(2026, 5, 21, 12));
  assert.ok(dec > 15.8 && dec < 16.8, 'December dusk ' + dec);
  assert.ok(jun > 20.4 && jun < 21.3, 'June dusk ' + jun);
  const d = new Date(Date.UTC(2026, 5, 21, 12)); d.setHours(Math.floor(jun), Math.round(jun % 1 * 60));
  assert.ok(sunElevation(d.getTime()) < 0, 'the sun is down');
  const app = read('src/app.js');
  assert.match(app, /if \(!G\.save\.data && !location\.search\) G\.episodes\.newGame\(\);/);
  assert.match(app, /else if \(G\.episodes\.hold\) G\.episodes\.holdStep\(dt\);/);
});

test('Ollie\'s phone runs west along the M4 from Winnersh to past Theale', async () => {
  const net = new Network(decode(await inflate(fs.readFileSync(path.join(root, 'www/world/network.bin')))));
  const mw = net.classes.indexOf('motorway'), o = [0, 0, 0, 0, 0];
  const near = (x, z, wx, wz) => { let best = -1, bd = 1e9; for (let e = 0; e < net.len.length; e++) { if (net.cls[e] !== mw) continue; net.at(e * 2, net.len[e] / 2, o); const d = Math.hypot(o[0] - x, o[2] - z); if (d < bd && o[3] * wx + o[4] * wz > 0.3) { bd = d; best = e; } } return best; };
  const e0 = near(-3262, 1447, -1, 0.2), e1 = near(-13500, -250, -0.8, -0.5);
  const route = net.route(net.endNode(e0 * 2), net.startNode(e1 * 2));
  assert.ok(route?.length, 'a route');
  const P = samplePath(net, [e0 * 2, ...route, e1 * 2]);
  const L = P.at(-1).d;
  assert.ok(L > 9000 && L < 13000, 'about 11 km of motorway: ' + L);
  assert.ok(P.every(p => net.classes[net.cls[p.h >> 1]] === 'motorway'), 'all of it on the M4');
  assert.ok(P[0].x > P.at(-1).x + 9000, 'westward');
  const mid = pathAt(P, L / 2); assert.ok(Math.abs(mid.d - L / 2) < 1 && Number.isFinite(mid.x));
  // the dot waits for you, never runs away out of reach
  assert.ok(dotSpeed(4000, true) < dotSpeed(500, true) && dotSpeed(500, true) <= 26 && dotSpeed(100, false) < 6);
});

test('the chase, the fight, the boot and the drive home are wired into the game', () => {
  const ep = read('src/episodes.js');
  for (const st of ['s_intro', 's_ring', 's_track', 's_near', 's_chase', 's_stopping', 's_fight', 's_bootScene', 's_board', 's_home', 's_arrive', 'fail(', 'retry(']) assert.ok(ep.includes(st), st);
  // a round into the boot, a hard ram or the car on fire is Ollie's life
  assert.ok(EP1.bootRound > 5 && EP1.ollieRam.min > EP1.ram.min);
  assert.match(read('src/combat.js'), /G\.episodes\?\.carShot\?\.\(v, zone, w, rel\)/);
  assert.match(read('src/interiors.js'), /G\.episodes\?\.promptFor\?\.\(me\)/);
  assert.match(read('src/interiors.js'), /this\.G\.episodes\?\.act\?\.\(p\)/);
  // the kidnappers don't run from a gun, and killing them brings no police
  assert.match(read('src/brawl.js'), /if \(!p\.foe && \(me\.vehicle/);
  assert.match(read('src/wanted.js'), /if \(p\.foe\) return;/);
  assert.match(read('src/carjack.js'), /'cashvan', 'kidnap'/);
  // Cal's free-roam chatter keeps quiet while a scene plays; the rest of the mix ducks under the story's lines
  assert.match(read('src/playerVoice.js'), /busy\(\) \{ return !!this\.G\.episodes\?\.scene; \}/);
  assert.match(read('src/audio.js'), /!!G\.episodes\?\.speaking/);
});

test('cutscene lip sync: the speaker\'s mouth follows the line', () => {
  const rp = read('src/riggedPeople.js'), ep = read('src/episodes.js');
  assert.match(rp, /function addCalJaw\(body\)/);
  assert.match(rp, /if \(role === 'cal'\) addCalJaw\(body\);/);
  assert.match(rp, /lipSync\(slot, a\)/);
  assert.match(ep, /a\.mouth = c\.line\.rec \? mouthAt\(this\.lips\[c\.line\.id\], el\)/);
  // and Cal holds the phone to his ear on the call (armIK.js)
  assert.match(ep, /arms\.reach\('R', arms\.wristFor\('R', palm, F, N\), F, N, pole, w\)/);
});
