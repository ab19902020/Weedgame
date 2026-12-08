// v0.69: the Fish Audio voices: the radio presenter's links, the street barks, every clip present with lip sync
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pickLink, pickBulletin, newsDue, NEWS_EVERY, chaseNews, STATIONS } from '../../../src/radio.js';
import { chooseBark, ambientKind } from '../../../src/barks.js';
const J = p => JSON.parse(fs.readFileSync(new URL('../../../' + p, import.meta.url)));
const DJ = J('www/data/vo/radio_dj.json'), BK = J('www/data/vo/barks.json'), NW = J('www/data/vo/news.json'), CL = J('www/data/vo/cal.json');
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

for (const [name, d] of [['radio_dj', DJ], ['barks', BK], ['news', NW], ['cal', CL]]) {
  test(`${name}: every line recorded, with lip sync`, () => {
    const idx = J(d.outDir.replace(/^www\//, 'www/') + '/index.json'), lips = J(d.outDir + '/lipsync.json');
    assert.deepEqual([...idx].sort(), d.lines.map(l => l.id).sort());
    for (const id of idx) { assert.ok(fs.statSync(new URL(`../../../${d.outDir}/${id}.mp3`, import.meta.url)).size > 3000, id); assert.match(lips[id], /^[0-9]+$/); }
  });
}

test('United Road FM: Gaz introduces every song on the station', () => {
  const s = STATIONS.find(s => s.id === 'music'); assert.ok(s.dj);
  for (const t of s.tracks) { const k = t[1].replace(/\.\w+$/, ''); assert.ok(DJ.lines.filter(l => l.kind === 'song' && l.song === k).length >= 2, k); }
});

test('pickLink: the song intro last; chat first sometimes, chosen by the moment', () => {
  const dj = DJ.lines.map(({ id, kind, song }) => ({ id, kind, song }));
  assert.deepEqual(pickLink(dj, 'feel-it', {}, seq(0.99, 0)).length, 1);
  const two = pickLink(dj, 'feel-it', { rain: 1 }, seq(0, 0, 0, 0));
  assert.equal(two.length, 2); assert.match(two[0], /^DJ_RAIN_/); assert.match(two[1], /^DJ_SONG_feel-it_/);
  assert.match(pickLink(dj, 'magic', { chase: true }, seq(0, 0, 0, 0))[0], /^DJ_CHASE_/);
  assert.match(pickLink(dj, 'magic', {}, seq(0, 0.5, 0, 0))[0], /^DJ_JOKE_/);
  // not the same joke twice running
  const recent = dj.filter(l => l.kind === 'joke').slice(1).map(l => l.id);
  assert.equal(pickLink(dj, 'magic', {}, seq(0, 0.5, 0.5, 0), recent)[0], dj.find(l => l.kind === 'joke').id);
  assert.deepEqual(pickLink(null, 'magic'), []);
});

test('barks: matched to the speaker, not repeated, the moment picks the kind', () => {
  const L = BK.lines;
  for (let i = 0; i < 20; i++) { assert.equal(chooseBark(L, 'greet', true, [], Math.random).sex, 'f'); assert.equal(chooseBark(L, 'horn', false, [], Math.random).sex, 'm'); }
  const all = L.filter(l => l.cat === 'bump' && l.sex === 'm').map(l => l.id);
  assert.equal(chooseBark(L, 'bump', false, all.slice(1), () => 0).id, all[0]);
  assert.ok(chooseBark(L, 'police_chase', true));
  for (const c of ['greet', 'chat', 'horn', 'bump', 'hit', 'flee', 'rain', 'cow', 'police_chase', 'police_radio', 'police_foot']) assert.ok(L.some(l => l.cat === c), c);
  assert.equal(ambientKind({ d: 3, cowOn: true, rain: 0 }, () => 0), 'cow');
  assert.equal(ambientKind({ d: 3, cowOn: false, rain: 0 }, () => 0), 'greet');
  assert.equal(ambientKind({ d: 10, cowOn: false, rain: 0 }, () => 0), 'chat');
  assert.equal(ambientKind({ d: 10, cowOn: false, rain: 1 }, () => 0), 'rain');
});

// v0.72: Green County News, and the player's crimes in it
test('news: headlines, the crime desk, and a report for everything the player can do', () => {
  const kinds = new Set(NW.lines.map(l => l.kind));
  for (const k of ['open', 'story', 'handover', 'crime', 'close', 'weather_rain', 'weather_sun', 'weather_night', 'live_carjack', 'live_robbery', 'live_hitrun', 'live_killing', 'live_escaped', 'live_busted', 'live_wasted']) assert.ok(kinds.has(k), k);
  for (const l of NW.lines) assert.equal(l.voice, /^(crime|live_)/.test(l.kind) ? 'CRIME' : 'ANCHOR', l.id);
});
test('pickBulletin: the news between songs, always in order; the player\'s crimes take the crime desk', () => {
  const nw = NW.lines.map(({ id, kind }) => ({ id, kind })), kind = id => nw.find(l => l.id === id).kind;
  const b = pickBulletin(nw, {}, seq(0.9)).map(kind);
  assert.deepEqual(b, ['open', 'story', 'handover', 'crime', 'close']);
  const c = pickBulletin(nw, { rain: 1 }, seq(0.1), [], ['robbery', 'busted', 'carjack']).map(kind);
  assert.deepEqual(c, ['open', 'story', 'weather_rain', 'handover', 'live_robbery', 'live_busted', 'close'], 'two of your crimes at most, no made-up one');
  assert.deepEqual(pickBulletin(null), []);
  assert.ok(!newsDue(NEWS_EVERY - 1) && newsDue(NEWS_EVERY) && newsDue(1, 1) && !newsDue(0, 1));
  assert.ok(!STATIONS.some(s => s.id === 'news' || s.kind === 'NEWS'), 'no news station: it is on every music station');
});
test('chaseNews: a manhunt starts; it ends in an arrest, hospital, or they get away', () => {
  assert.equal(chaseNews(0, 1, null), 'killing'); assert.equal(chaseNews(2, 3, null), null);
  assert.equal(chaseNews(2, 0, 'busted'), 'busted'); assert.equal(chaseNews(2, 0, 'wasted'), 'wasted'); assert.equal(chaseNews(2, 0, 'stun'), 'escaped');
});

// v0.93: Cal's own voice, and the staff and fighters
import { chooseLine, chaseCue } from '../../../src/playerVoice.js';
test('Cal: a line for every moment, not repeated; the chase cues', () => {
  for (const c of ['chase_start', 'chase', 'escaped', 'busted', 'race_start', 'race_crash', 'race_win', 'race_lose', 'carjack', 'robbery', 'fight_start', 'fight_win', 'hit_ped', 'crash']) assert.ok(CL.lines.filter(l => l.cat === c).length >= 3, c);
  const L = CL.lines, recent = L.filter(l => l.cat === 'escaped').slice(1).map(l => l.id);
  assert.equal(chooseLine(L, 'escaped', recent).id, L.find(l => l.cat === 'escaped').id);
  assert.equal(chaseCue(0, 1, 'search', null), 'chase_start'); assert.equal(chaseCue(1, 2, 'active', null), 'chase');
  assert.equal(chaseCue(2, 0, 'none', 'busted'), 'busted'); assert.equal(chaseCue(2, 0, 'none', null), 'escaped'); assert.equal(chaseCue(2, 0, 'none', 'wasted'), null);
});
test('staff and fighters are voiced, the staff saying what the captions say', () => {
  const by = c => BK.lines.filter(l => l.cat === c);
  for (const c of ['angry', 'shop_hello', 'shop_armed', 'shop_bare', 'shop_wary', 'bank_hello', 'bank_guard', 'pub_hello', 'food_hello']) { assert.ok(by(c).some(l => l.sex === 'm') && by(c).some(l => l.sex === 'f'), c); }
  const src = fs.readFileSync(new URL('../../../src/bank.js', import.meta.url), 'utf8');
  for (const l of by('bank_hello')) assert.ok(src.includes(l.text), l.text);
});
// v0.99: Cal's lines only where they fit
import { fits } from '../../../src/playerVoice.js';
test('Cal says what fits: on foot or driving, day or night, rain, fuel, a stinger, the helicopter only when it is up (v1.5.3)', () => {
  const L = CL.lines, line = re => L.find(l => re.test(l.text));
  const foot = { inCar: false, car: false, motor: false, fuel: 1, rain: false, day: true, stinger: false };
  const car = { ...foot, inCar: true, car: true, motor: true }, bike = { ...foot, inCar: true, car: false, motor: false };
  assert.ok(fits(line(/walk past/), foot) && !fits(line(/walk past/), car));
  assert.ok(!fits(line(/Through the gap/), foot) && fits(line(/Through the gap/), car));
  assert.ok(!fits(line(/helicopter/), car) && fits(line(/helicopter/), { ...car, heli: true }));
  assert.ok(!fits(line(/stinger/i), car) && fits(line(/stinger/i), { ...car, stinger: true }));
  assert.ok(!fits(line(/Windows down/), bike) && !fits(line(/Windows down/), { ...car, rain: true }) && fits(line(/Windows down/), car));
  assert.ok(!fits(line(/petrol station/), car) && fits(line(/petrol station/), { ...car, fuel: 0.2 }));
  assert.ok(!fits(line(/Nice day/), { ...foot, day: false }) && !fits(line(/Smells like rain/), { ...foot, rain: true }));
  assert.ok(!fits(line(/Bonnet/), bike) && fits(line(/Bonnet/), car));
  // every kind still has something to say on foot and in a car where it can come up
  for (const cat of ['walk', 'see_police', 'chase', 'chase_start', 'escaped', 'busted', 'hurt']) assert.ok(L.some(l => l.cat === cat && fits(l, foot)), cat + ' on foot');
  for (const cat of ['drive', 'fast', 'crash', 'race_crash', 'chase', 'see_police', 'carjack', 'car_fire']) assert.ok(L.some(l => l.cat === cat && fits(l, car)), cat + ' in a car');
  for (const cat of ['drive', 'crash']) assert.ok(L.some(l => l.cat === cat && fits(l, bike)), cat + ' on a pushbike');
});
