// v1.7.5: the story begins. Episode One, "Hold Tight" (src/episodes.js): a new game starts in free roam; Ollie rings
// from the boot of a car (answer, or decline and he rings back), Cal tracks his phone about three miles, stops the car
// without killing him, the two kidnappers bail out and run (drop them or let them go), he shoots the boot open and
// drives him home to Whitley. Every line is recorded
// (www/data/vo/ep1.json, www/audio/ep1/) with a lip-sync track, and the speakers' mouths move with them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflate, decode } from '../../../src/data.js';
import { Network } from '../../../src/network.js';
import { duskHour, sunElevation, samplePath, pathAt, dotSpeed, planRoute, EP1 } from '../../../src/episodes.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('every line of the episode is recorded, with a lip-sync track', () => {
  const m = JSON.parse(read('www/data/vo/ep1.json')), have = new Set(JSON.parse(read('www/audio/ep1/index.json'))), lips = JSON.parse(read('www/audio/ep1/lipsync.json'));
  assert.ok(m.lines.length >= 55);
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

test('a new game starts in free roam, and Ollie rings: answer, or decline and he rings back', () => {
  // (dusk worked out as the sun does: still exported)
  const dec = duskHour(Date.UTC(2026, 11, 8, 12)); assert.ok(dec > 15.8 && dec < 16.8, 'December dusk ' + dec);
  assert.ok(sunElevation(Date.UTC(2026, 5, 21, 12)) > 0);
  const app = read('src/app.js'), ep = read('src/episodes.js');
  assert.match(app, /if \(!G\.save\.data && !location\.search\) G\.episodes\.newGame\(\);/);
  assert.match(app, /else if \(G\.episodes\.hold\) G\.episodes\.holdStep\(dt\);/);
  // no house, no teleport: the phone rings in the open world after a while, and again after a no or a missed call
  assert.ok(!/G\.teleport/.test(ep), 'no teleport');
  assert.ok(EP1.firstRing >= 30 && EP1.firstRing <= 90 && EP1.recall >= 120 && EP1.ringFor >= 15);
  for (const f of ['s_later(', 's_ring(', 'decline(', 'answer(', 'ringNow(']) assert.ok(ep.includes(f), f);
  assert.match(ep, /class="dec">DECLINE<\/button><button class="ans">ANSWER<\/button>/);
  assert.match(ep, /this\.go\('later'\); this\.laterT = EP1\.recall;/);
  // Triangle answers and Circle declines, in a car too
  assert.match(read('src/controller.js'), /G\.episodes\?\.st === 'ring' && \(tap\(TRI\) \|\| tap\(O\)\)/);
  // the episode done, it never rings again
  assert.match(ep, /me\.story\?\.ep1 !== 'done'/);
});

test('Ollie\'s phone is about three miles of driving off, on a main road, heading away', async () => {
  const net = new Network(decode(await inflate(fs.readFileSync(path.join(root, 'www/world/network.bin')))));
  let s = 7; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // from Woodley, from the middle of Reading, from Wokingham
  for (const [x, z] of [[-3732, -3454], [-6200, 300], [-1500, -7000]]) {
    const r = planRoute(net, x, z, rand);
    assert.ok(r, 'a route from ' + x + ',' + z);
    const P = r.P, L = P.at(-1).d, d0 = Math.hypot(P[0].x - x, P[0].z - z);
    assert.ok(d0 >= EP1.near[0] - 400 && d0 <= EP1.near[1] + 400, 'it starts a couple of miles off: ' + d0);
    assert.ok(L >= EP1.len[0] && L <= EP1.len[1] * 1.3, 'a few miles to run: ' + L);
    assert.ok(/^(motorway|trunk|primary|secondary)$/.test(net.classes[net.cls[r.hs[0] >> 1]]), 'on a main road');
    // heading away from Cal
    const e = P.at(-1); assert.ok(Math.hypot(e.x - x, e.z - z) > d0, 'away');
    const mid = pathAt(P, L / 2); assert.ok(Math.abs(mid.d - L / 2) < 1 && Number.isFinite(mid.x));
  }
  // the dot waits for you while you get going and never runs away out of reach; at about a third of a car's speed
  // you catch it after about three miles
  assert.ok(dotSpeed(4000, true) < dotSpeed(500, true) && dotSpeed(500, true) <= 18 && dotSpeed(100, false) <= 3);
  assert.ok(EP1.near[1] < 3500 && EP1.near[0] > 2000, 'not eight miles off');
});

test('Ollie and the kidnappers are proper rigged characters; the kidnappers run', () => {
  const rp = read('src/riggedPeople.js'), ep = read('src/episodes.js');
  for (const r of ['ollie', 'goonA', 'goonB']) assert.match(rp, new RegExp('\\n  ' + r + ': \\{'), r + ' role');
  // on their own Tripo rigs (no re-rig: no cracks), the two kidnappers one model in two colours
  for (const f of ['ollie.glb', 'goonA.glb', 'goonB.jpg']) assert.ok(fs.statSync(path.join(root, 'www/characters', f)).size > 100000, f);
  assert.match(rp, /file: 'goonA', tex: 'characters\/goonB\.jpg'/);
  assert.match(rp, /borrow: \{ from: 'ollie', clips: \['fall', 'sit'\] \}/);
  // their own jaws, for the lip sync
  assert.match(rp, /else if \(JAWS\[role\]\) addCalJaw\(body, JAWS\[role\]\);/);
  assert.match(ep, /rig: 'ollie'/);
  assert.match(ep, /rig: k \? 'goonB' : 'goonA'/);
  // out of the car they leg it (no fist fight), and it's Cal's call whether they get away
  assert.ok(!/brawl\.provoke/.test(ep), 'they don\'t square up');
  assert.match(ep, /reactPose: 'flee'/);
  assert.ok(EP1.fleeFar > 40);
  assert.match(ep, /this\.st !== 'boot' && this\.st !== 'flee'/);
});

test('the chase, the fight, the boot and the drive home are wired into the game', () => {
  const ep = read('src/episodes.js');
  for (const st of ['s_later', 's_ring', 's_track', 's_near', 's_chase', 's_stopping', 's_flee', 's_bootScene', 's_board', 's_home', 's_arrive', 'fail(', 'retry(']) assert.ok(ep.includes(st), st);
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
  assert.match(rp, /function addCalJaw\(body, C = CAL_JAW\)/);
  assert.match(rp, /if \(role === 'cal'\) addCalJaw\(body\);/);
  assert.match(rp, /lipSync\(slot, a\)/);
  assert.match(ep, /a\.mouth = c\.line\.rec \? mouthAt\(this\.lips\[c\.line\.id\], el\)/);
  // and Cal holds the phone to his ear on the call (armIK.js)
  assert.match(ep, /arms\.reach\('R', arms\.wristFor\('R', palm, F, N\), F, N, pole, w\)/);
});

test('you stop them by ramming them off the road (no shooting from the wheel); Ollie climbs out once', () => {
  const ep = read('src/episodes.js');
  // any solid knock counts (a nudge from behind at 4 m/s is a hit), once per contact; a back corner spins them
  assert.ok(EP1.ram.min <= 3 && EP1.ram.base > 0 && EP1.ram.cool > 0, 'ramming counts from a gentle knock');
  const hits = (EP1.carHp / (EP1.ram.base + (6 - EP1.ram.min) * EP1.ram.k));
  assert.ok(hits >= 3 && hits <= 7, 'a handful of solid rams wreck it: ' + hits.toFixed(1));
  assert.ok(EP1.ollieRam.min >= 12, 'only a hard smash into the boot hurts Ollie');
  assert.match(ep, /c\.spin = EP1\.pit\.spin/);
  assert.match(ep, /this\.stopCar\('spun'\)/);
  assert.match(ep, /ram them off the road/i);
  // the climb out of the boot, once (it went round and round till the lines ended)
  assert.match(ep, /this\.ollie\.climb == null && !this\.ollie\.climbDone\) this\.ollie\.climb = 0/);
  assert.doesNotMatch(ep, /'standup' : 'climb'/, 'no clip his rig hasn\'t got');
  // and home is a short run from where it ended
  assert.ok(EP1.home[0] >= 1000 && EP1.home[1] <= 3000 && EP1.homeFar <= 3500);
  assert.match(ep, /this\.pickHome\(v\.x, v\.z\)/);
  const sites = JSON.parse(read('www/world/interiors.json')).sites.filter(s => /^(terrace|semi|detached|bungalow|cottage)$/.test(s.kind));
  assert.ok(sites.length > 100, 'houses to pick from');
});

test('Ollie in your passenger seat is his own rigged figure (sat, leant back, his lips moving), not the crowd\'s', () => {
  const ep = read('src/episodes.js'), rp = read('src/riggedPeople.js');
  assert.match(ep, /mode: 'boot', climb: null, sitRig: true/);
  assert.match(rp, /a\.pose !== 'seated' \|\| a\.sitRig\)\) return a\.rig;/);
  assert.match(rp, /if\(a\.pose==='seated' && slot\.actions\.sit\)return \{clip:'sit',scale:1\};/);
  // leant back about its feet into a seat's recline, and upright again out of the car
  assert.match(ep, /o\.tiltX = -th;/);
  assert.ok((ep.match(/o\.tiltX = 0;/g) || []).length >= 2, 'the lean cleared when he gets out');
  const m = ep.match(/const SEAT_RECLINE = ([\d.]+);/); assert.ok(m && +m[1] > 0.15 && +m[1] < 0.5, 'a car seat\'s recline, not lying down');
});
