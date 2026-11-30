// v0.69: the Fish Audio voices: the radio presenter's links, the street barks, every clip present with lip sync
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pickLink, STATIONS } from '../../../src/radio.js';
import { chooseBark, ambientKind } from '../../../src/barks.js';
const J = p => JSON.parse(fs.readFileSync(new URL('../../../' + p, import.meta.url)));
const DJ = J('www/data/vo/radio_dj.json'), BK = J('www/data/vo/barks.json');
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

for (const [name, d] of [['radio_dj', DJ], ['barks', BK]]) {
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
