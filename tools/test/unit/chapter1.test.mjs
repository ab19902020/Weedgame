// Chapter 1 opening (v0.60): free roam and its markers, the mission's steps and drops, the scripted chase, the
// weather timeline, the voice lines and their subtitle fallback. Logic only (no renderer): the modules under
// src/story are written so their rules run here.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { freshState, nextStep, stepIndex, dropFor, stageFor, arrived, weatherForDropCount, pickNearestDrop, CH1 } from '../../../src/story/story.js';
import { CowHead, makeCowHead } from '../../../src/story/cowHead.js';
import { markerVisible, markerTrigger } from '../../../src/story/markers.js';
import { ChaseScript, rubberPace, chooseSpawn, policeCap } from '../../../src/story/chaseScript.js';
import { WeatherTimeline, STAGE_ORDER, targetTime } from '../../../src/story/weatherTimeline.js';
import { VoicePlayer, fallbackSeconds, mouthAt } from '../../../src/story/vo.js';
import { routeLength, snapRoad } from '../../../src/story/util.js';
import { loadNet } from './world.mjs';

const J = p => JSON.parse(fs.readFileSync(new URL('../../../' + p, import.meta.url)));
const D = J('www/data/story/chapter1_opening.json');
const VO = J('www/data/vo/chapter1_opening.json');
const SITES = J('www/data/story/sites.json');
const T = D.chase.tuning;

// ------------------------------------------------------------------ free roam and markers
test('a new game is free roam: no chapter running, nothing done', () => {
  const s = freshState();
  assert.equal(s.ch1, 'none'); assert.equal(s.step, null); assert.deepEqual(s.done, []); assert.deepEqual(s.dropsDone, []); assert.equal(s.hideAll, false);
});

test('cow head mask is removed: Dez always keeps his normal human head', () => {
  assert.equal(makeCowHead(), null);
  const c = new CowHead({ add() { throw new Error('should not add cow head mesh'); } });
  c.set(true);
  assert.equal(c.on, false);
  assert.equal(c.g, null);
});

test('the pub marker starts Chapter 1, the side markers are optional side quests', () => {
  const pub = D.markers.find(m => m.mission === CH1);
  assert.ok(pub, 'a marker for the chapter'); assert.equal(pub.type, 'main'); assert.equal(pub.site, D.pub.site);
  assert.ok(SITES.sites.some(s => s.id === pub.site && s.door), 'the pub has a door to put the marker on');
  const side = D.markers.filter(m => m.type === 'side');
  assert.ok(side.length >= 2); for (const m of side) assert.ok(D.sideQuests[m.mission], m.id);
});

test('markers: shown in free roam, hidden while another mission runs, gone once done, hideable', () => {
  const m = D.markers.find(q => q.mission === CH1);
  const st = (o = {}) => ({ active: null, done: new Set(), hidden: new Set(), hideAll: false, ...o });
  assert.equal(markerVisible(m, st()), true);
  assert.equal(markerVisible(m, st({ active: 'sq_angler' })), false);
  assert.equal(markerVisible(m, st({ done: new Set([CH1]) })), false);
  assert.equal(markerVisible(m, st({ hidden: new Set([m.id]) })), false);
  assert.equal(markerVisible(m, st({ hideAll: true })), false);
});

test('a marker prompts in its ring and starts only at its centre, on foot', () => {
  const m = { pos: { x: 0, z: 0 }, radius: 3 };
  assert.equal(markerTrigger(m, 5, 0), null);
  assert.equal(markerTrigger(m, 2, 0), 'prompt');
  assert.equal(markerTrigger(m, 0.5, 0), 'enter');
  assert.equal(markerTrigger(m, 0.5, 0, false), null, 'not from a car');
});

// ------------------------------------------------------------------ the mission's steps
test('the steps run in order with open-order 10 drops after Whitley pickup and end back in free roam', () => {
  const order = []; let id = D.steps[0].id; const seen = new Set();
  while (id && !seen.has(id)) { seen.add(id); order.push(id); id = nextStep(D, id); }
  assert.deepEqual(order, ['lastOrders', 'kezCall', 'feetSorted', 'smudge', 'drops', 'chase', 'callBack', 'end']);
  assert.equal(stepIndex(D, 'drops'), 4);
  assert.equal(D.steps.find(s => s.id === 'end').kind, 'end');
});

test('ten open-order drops on the map, nearest selection and progressive weather arc', () => {
  assert.equal(D.drops.length, 10);
  for (let i = 0; i < 10; i++) {
    const d = D.drops[i];
    assert.equal(d.n, i + 1);
    assert.ok(Array.isArray(d.at) && d.at.length === 2, `drop ${d.n} at`);
    assert.ok(d.name && d.road, `drop ${d.n} named road`);
  }
  assert.equal(dropFor(D, 'd2').timer, 150);
  assert.ok(dropFor(D, 'd5').redirect?.at, 'drop 5 moves to a new spot');
  assert.equal(dropFor(D, 'chase'), null);
  assert.equal(weatherForDropCount(0, 10), 'sunnyNoon');
  assert.equal(weatherForDropCount(4, 10), 'overcast');
  assert.equal(weatherForDropCount(9, 10), 'night');
  const nearest = pickNearestDrop([{ n: 1, x: 100, z: 0 }, { n: 2, x: 15, z: 5 }, { n: 3, x: -50, z: 40 }], { x: 0, z: 0 });
  assert.equal(nearest.n, 2);
});

test('the weather follows the chapter: sunny → overcast → light rain → steady rain → dusk → night', () => {
  assert.equal(stageFor(D, 'feetSorted'), 'sunny');
  assert.equal(stageFor(D, 'drops'), 'sunnyNoon');
  assert.equal(stageFor(D, 'chase'), 'night');
  for (const s of STAGE_ORDER) assert.ok(D.weather[s], s);
  // the hours only go forwards through the day
  const hours = STAGE_ORDER.map(s => D.weather[s].hour);
  for (let i = 1; i < hours.length; i++) assert.ok(hours[i] > hours[i - 1], `${STAGE_ORDER[i]} after ${STAGE_ORDER[i - 1]}`);
});

test('arrival: inside the radius and slowed right down', () => {
  assert.equal(arrived({ x: 0, z: 0 }, { x: 3, z: 0 }, 6, 1), true);
  assert.equal(arrived({ x: 0, z: 0 }, { x: 3, z: 0 }, 6, 8), false);
  assert.equal(arrived({ x: 0, z: 0 }, { x: 9, z: 0 }, 6, 0), false);
});

test('all 10 drops snap onto connected local Reading/Whitley roads within short driving range', async () => {
  const net = await loadNet();
  const base = snapRoad(net, D.drops[0].at[0], D.drops[0].at[1], D.drops[0].road);
  for (const d of D.drops) {
    const a = snapRoad(net, d.at[0], d.at[1], d.road);
    assert.ok(a && Number.isFinite(a.x), `drop ${d.n} (${d.road}) snaps to road`);
    if (d.n > 1) {
      const m = routeLength(net, base, a);
      assert.ok(m > 250 && m < 3200, `drop ${d.n} (${d.road}) reachable: ${m | 0} m`);
    }
    if (d.redirect) {
      const r = snapRoad(net, d.redirect.at[0], d.redirect.at[1], d.redirect.road);
      const rm = routeLength(net, a, r);
      assert.ok(rm > 50 && rm < 900, `drop ${d.n} redirect short hop (${rm | 0} m)`);
    }
  }
});

// ------------------------------------------------------------------ the chase
test('rubber-banding: easing off close, pushing when dropped back, within its bounds', () => {
  const R = T.rubber;
  assert.equal(rubberPace(5, R), R.minPace);
  assert.ok(rubberPace(50, R) > R.minPace && rubberPace(50, R) < R.maxPace);
  assert.ok(rubberPace(400, R) <= R.farBoost + 1e-9);
  assert.ok(policeCap(41, T) < 41 * 1.1, 'police barely faster than the banger');
});

test('car 2 comes from a side road ahead, not behind, and not one already used', () => {
  const me = { x: 0, z: 0, vx: 10, vz: 0 };
  const opts = [{ id: 'behind', road: 'A', at: [-200, 0] }, { id: 'ahead', road: 'B', at: [200, 10] }, { id: 'near', road: 'C', at: [30, 0] }, { id: 'side', road: 'D', at: [120, 150] }];
  assert.equal(chooseSpawn(opts, me, T.spawn).id, 'ahead');
  assert.equal(chooseSpawn(opts, me, T.spawn, new Set(['ahead'])).id, 'side');
  assert.equal(chooseSpawn(opts, me, T.spawn, new Set(['ahead', 'side'])), null);
  assert.ok(D.chase.spawnOptions.length >= 3 && D.chase.escapeZones.length >= 2);
});

function runScript(frames) { const s = new ChaseScript(T); const evs = []; for (const f of frames) evs.push(...s.step(1 / 10, f)); return { s, evs }; }

test('the beats: 1 car, then breathing room, then 2, then 3, then the escape window', () => {
  const s = new ChaseScript(T); const ev = [];
  const go = (secs, f) => { for (let i = 0; i < secs * 10; i++) ev.push(...s.step(0.1, f)); };
  go(1, { moved: 2, speed: 20, gaps: [40] }); assert.equal(s.beat, 1); assert.equal(s.cars, 1);
  go(20, { moved: 2, speed: 20, gaps: [40] }); assert.ok(ev.includes('beat2'));
  go(25, { moved: 2, speed: 20, gaps: [40, 60] }); assert.ok(ev.includes('beat3')); assert.ok(s.cars >= 2);
  go(25, { moved: 2, speed: 20, gaps: [40, 60, 80] }); assert.ok(ev.includes('beat4')); assert.equal(s.cars, 3);
  go(T.peakHold + 1, { moved: 2, speed: 20, gaps: [40, 60, 80] }); assert.equal(s.beat, 5);
  assert.equal(s.state, 'chasing');
});

test('escape: by distance (held), or an escape zone with them off your back; never before the peak', () => {
  const s = new ChaseScript(T); s.step(0.1, { gaps: [200], inZone: true, speed: 20 }); assert.equal(s.state, 'chasing', 'not in beat 1');
  s.jumpTo(5);
  for (let i = 0; i < (T.escape.secs - 1) * 10; i++) s.step(0.1, { moved: 2, speed: 20, gaps: [T.escape.distance + 5] });
  assert.equal(s.state, 'chasing');
  for (let i = 0; i < 20; i++) s.step(0.1, { moved: 2, speed: 20, gaps: [T.escape.distance + 5] });
  assert.equal(s.state, 'escaped');
  const z = new ChaseScript(T); z.jumpTo(5); z.step(0.1, { speed: 15, gaps: [T.escape.zoneMinGap - 2], inZone: true }); assert.equal(z.state, 'chasing', 'too close');
  z.step(0.1, { speed: 15, gaps: [T.escape.zoneMinGap + 2], inZone: true }); assert.equal(z.state, 'escaped');
});

test('busted: stopped with a car on you for long enough; boxed in by two sooner; moving keeps you free', () => {
  const B = T.bust;
  let { s } = runScript(Array(Math.ceil(B.secs * 10) + 2).fill({ speed: 0, gaps: [B.radius - 1] })); assert.equal(s.state, 'busted');
  ({ s } = runScript(Array(Math.ceil(B.boxedSecs * 10) + 2).fill({ speed: 0, gaps: [3, 4] }))); assert.equal(s.state, 'busted');
  ({ s } = runScript(Array(100).fill({ speed: 15, moved: 1.5, gaps: [3] }))); assert.equal(s.state, 'chasing');
  // a brief stop is forgiven
  ({ s } = runScript([...Array(20).fill({ speed: 0, gaps: [3] }), ...Array(40).fill({ speed: 15, moved: 1.5, gaps: [20] }), ...Array(20).fill({ speed: 0, gaps: [3] })])); assert.equal(s.state, 'chasing');
});

test('jumpTo puts the right number of cars on for each beat (dev menu)', () => {
  const s = new ChaseScript(T);
  for (const [b, n] of [[1, 1], [2, 1], [3, 2], [4, 3], [5, 3]]) { s.reset(); s.jumpTo(b); assert.equal(s.cars, n, `beat ${b}`); }
});

// ------------------------------------------------------------------ the weather timeline
function stubWorld() {
  const W = { s: { t: Date.UTC(2026, 5, 1, 7) / 1000, scale: 30, wet: 0, puddle: 0, seg: { start: 0, blend: 1, prev: 'clear' } }, forced: [], updates: 0 };
  W.force = st => W.forced.push(st); W.update = () => W.updates++;
  return W;
}
const utc = d => [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()];

test('targetTime only moves the clock forwards', () => {
  const t = Date.UTC(2026, 5, 1, 10) / 1000;
  assert.equal(targetTime(t, 12, utc) - t, 2 * 3600);
  assert.equal(targetTime(t, 9, utc) - t, 23 * 3600);
});

test('the timeline: sunny at once, then blends forward stage by stage; free roam gets its clock back', () => {
  const W = stubWorld(), wt = new WeatherTimeline(W, D.weather);
  wt.begin('sunny', true);
  assert.equal(W.s.scale, D.weather._scale ?? 1, 'the clock is slowed for the chapter');
  assert.equal(W.forced.at(-1), D.weather.sunny.state);
  let t = W.s.t;
  for (const st of STAGE_ORDER.slice(1)) {
    wt.go(st); assert.equal(W.forced.at(-1), D.weather[st].state); assert.ok(wt.blending);
    for (let i = 0; i < 400 && wt.blending; i++) wt.update(0.1);
    assert.ok(!wt.blending, `${st} finishes blending`); assert.ok(W.s.t > t, `${st} moves the clock on`); t = W.s.t;
    if (D.weather[st].wet != null) assert.ok(W.s.wet >= D.weather[st].wet - 1e-6, `${st} wet`);
  }
  wt.end(); assert.equal(W.s.scale, 30); assert.equal(W.forced.at(-1), 'auto');
});

test('a save made mid-chapter restores the normal clock speed at the end', () => {
  const W = stubWorld(); W.s.scale = D.weather._scale ?? 1;
  const wt = new WeatherTimeline(W, D.weather); wt.begin('overcast', true, 30); wt.end();
  assert.equal(W.s.scale, 30);
});

// ------------------------------------------------------------------ voice lines and the subtitle fallback
test('the VO export: every line has an id, speaker, profile, delivery and text; ids unique; every scripted id exists', () => {
  const ids = new Set();
  for (const l of VO.lines) {
    for (const k of ['id', 'speaker', 'voiceProfile', 'delivery', 'text', 'scene']) assert.ok(l[k], `${l.id} ${k}`);
    assert.ok(VO.profiles[l.voiceProfile], `${l.id} profile`); assert.ok(!ids.has(l.id), l.id); ids.add(l.id);
  }
  assert.ok(VO.lines.length >= 70);
  // every id the mission data plays is in the script
  const used = new Set(); JSON.stringify(D, (k, v) => { if (typeof v === 'string' && /^[A-Z][A-Z0-9]*_[A-Z0-9_]+$/.test(v)) used.add(v); return v; });
  for (const id of used) assert.ok(ids.has(id), `${id} is in the VO script`);
  assert.ok(fs.existsSync(new URL('../../../www/data/vo/chapter1_opening.md', import.meta.url)));
});

test('every line is recorded, with a lip-sync track (v0.69, Fish Audio)', () => {
  const idx = J('www/audio/vo/index.json'), lips = J('www/audio/vo/lipsync.json');
  assert.deepEqual([...idx].sort(), VO.lines.map(l => l.id).sort());
  const dir = new URL('../../../www/audio/vo/', import.meta.url);
  for (const id of idx) {
    assert.ok(fs.statSync(new URL(id + '.mp3', dir)).size > 4000, id + '.mp3');
    assert.match(lips[id], /^[0-9]+$/); assert.ok(lips[id].length > 10, id + ' lip sync');
    assert.ok(/[5-9]/.test(lips[id]), id + ' mouth opens');
  }
});

test('mouthAt: the lip-sync track read at a time, eased between frames, shut after the end', () => {
  assert.equal(mouthAt('09', 0), 0); assert.equal(mouthAt('09', 0.04), 1);
  assert.ok(Math.abs(mouthAt('09', 0.02) - 0.5) < 1e-9);
  assert.equal(mouthAt('9', 5), 0); assert.equal(mouthAt(null, 1), 0);
});

test('VoicePlayer: a voiced line shows no subtitle; a line without a recording does', () => {
  const el = { hidden: true, dataset: {}, innerHTML: '' };
  const listeners = {};
  const vp = new VoicePlayer({ el, makeAudio: () => ({ play() { }, pause() { }, addEventListener(k, f) { listeners[k] = f; }, duration: 2, currentTime: 0.04 }) }); vp.load(VO);
  vp.lips = { [VO.lines[0].id]: '09' };
  vp.play(VO.lines[0].id); listeners.loadedmetadata();
  assert.equal(vp.cur.mode, 'audio'); assert.equal(el.hidden, true);
  assert.equal(vp.mouth(VO.lines[0].speaker), 1); assert.equal(vp.mouth('NOBODY'), 0);
  listeners.error(); assert.equal(el.hidden, false);
});

test('fallback timing: longer lines stay up longer, within bounds', () => {
  assert.equal(fallbackSeconds(''), 0);
  assert.ok(fallbackSeconds('Yeah.') >= 1.6);
  const a = fallbackSeconds('Right, Dez.'), b = fallbackSeconds('I need this out tonight. Six drops, all local. Then you can stop crying about your job.');
  assert.ok(b > a); assert.ok(b <= 9);
});

test('VoicePlayer: without a recording the subtitle shows for its fallback time, then the next line', async () => {
  const shown = [];
  const vp = new VoicePlayer({ makeAudio: () => null }); vp.load(VO); vp.show = l => shown.push(l?.id ?? null);
  const [a, b] = VO.lines;
  let done = false; vp.play([a.id, b.id]).then(() => { done = true; });
  assert.equal(shown.at(-1), a.id);
  const da = fallbackSeconds(a.text); for (let t = 0; t < da + 0.05; t += 0.05) vp.update(0.05);
  assert.equal(shown.at(-1), b.id);
  for (let t = 0; t < 10; t += 0.05) vp.update(0.05);
  await new Promise(r => setImmediate(r)); assert.ok(done); assert.equal(vp.busy, false);
});

test('VoicePlayer: a listed recording is asked for by id; stop() ends everything', async () => {
  const asked = [];
  const vp = new VoicePlayer({ makeAudio: src => { asked.push(src); return { play() { }, pause() { }, addEventListener() { } }; } }); vp.load(VO); vp.show = () => { };
  vp.available = new Set([VO.lines[0].id]);
  let done = false; vp.play([VO.lines[0].id, VO.lines[1].id]).then(() => { done = true; });
  assert.deepEqual(asked, ['audio/vo/' + VO.lines[0].id + '.mp3']);
  vp.stop(); await new Promise(r => setImmediate(r)); assert.ok(done); assert.equal(vp.busy, false);
});
