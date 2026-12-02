// v0.69: the Fish Audio voices: the radio presenter's links, the street barks, every clip present with lip sync
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pickLink, pickNews, chaseNews, STATIONS } from '../../../src/radio.js';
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
test('pickNews: a bulletin; the player\'s crimes lead it; a flash is only those', () => {
  const nw = NW.lines.map(({ id, kind }) => ({ id, kind }));
  const b = pickNews(nw, {}, seq(0.9)); assert.ok(b.some(id => /_story_/.test(id))); assert.ok(!b.some(id => /_live_/.test(id)));
  const c = pickNews(nw, { rain: 1 }, seq(0.1), [], ['robbery']);
  assert.match(c[0], /_open_/); assert.match(c[1], /_handover_/); assert.match(c[2], /_live_robbery_/); assert.ok(c.some(id => /_weather_rain_/.test(id)));
  const f = pickNews(nw, {}, seq(0.3), [], ['carjack', 'busted'], true);
  assert.ok(f.every(id => /_(handover|live)_/.test(id))); assert.ok(f.some(id => /live_carjack/.test(id)) && f.some(id => /live_busted/.test(id)));
  assert.deepEqual(pickNews(null), []);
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
