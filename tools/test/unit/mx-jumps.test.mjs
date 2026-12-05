// (v1.3.5) The motocross venues' jumps (motoTracks.js): faces that steepen to the lip, gaps sized for the speed each is
// built for, landings that speed comes down on; the take-off assist (mxTricks.js mxAssistVy), a cased landing, and the
// rivals held to each jump's speed (motoPlots.js, racing.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOTO_TRACKS, centreline, curvature, featureH, jumpParts, jumpWindow } from '../../../src/motoTracks.js';
import { mxAssistVy, mxLand, JUMP_ASSIST } from '../../../src/mxTricks.js';
import { motoVenue } from '../../../src/motoPlots.js';
import { prepare } from '../../../src/racing.js';

const JUMPS = Object.values(MOTO_TRACKS).flatMap(T => T.features.filter(f => f.v).map(f => [T, f]));

test('the big jumps: every double, triple, tabletop and step-up says the speed it is built for', () => {
  assert.ok(JUMPS.length >= 14, String(JUMPS.length));
  for (const [T, f] of JUMPS) {
    const p = jumpParts(f);
    // the face steepens all the way to the lip, which is at its angle
    const s0 = (featureH(f, f.s + p.up - 0.05) - featureH(f, f.s + p.up - 0.15)) / 0.1;
    assert.ok(Math.abs(s0 - Math.tan(p.lip)) < 0.06 * Math.tan(p.lip) + 0.01, `${T.id} ${f.type}@${f.s}: lip ${s0.toFixed(2)} vs ${Math.tan(p.lip).toFixed(2)}`);
    const mid = (featureH(f, f.s + p.up * 0.5 + 0.05) - featureH(f, f.s + p.up * 0.5 - 0.05)) / 0.1;
    assert.ok(mid < s0 * 0.8, 'concave face');
    // big: the lip at least 1.2 m, the doubles' gaps at least 10 m
    assert.ok(p.h >= 1.2 && (f.type !== 'double' || p.gap >= 10), `${T.id} ${f.type}@${f.s} h ${p.h} gap ${p.gap.toFixed(1)}`);
  }
});

test('ridden at the speed it is built for, every jump comes down on its landing; the assist widens the window', () => {
  for (const [T, f] of JUMPS) {
    const w0 = jumpWindow(f, 0), w = jumpWindow(f, JUMP_ASSIST);
    assert.ok(w0[0] <= f.v && w0[1] >= f.v, `${T.id} ${f.type}@${f.s}: ${f.v} outside ${w0}`);
    assert.ok(w[0] <= w0[0] && w[1] >= w0[1], 'assisted is wider');
    assert.ok(w[0] <= f.v * 0.9 && w[1] >= f.v * 1.1, `${T.id} ${f.type}@${f.s}: assisted ${w} for ${f.v}`);
  }
});

test('the jumps sit on the straights, one after another, inside the lap', () => {
  for (const T of Object.values(MOTO_TRACKS)) {
    const { rows, L } = centreline(T, 1), n = rows.length;
    let end = -1;
    for (const f of T.features) {
      assert.ok(f.s >= end + 1.5, `${T.id}: ${f.type}@${f.s} overlaps the one before (ends ${end.toFixed(1)})`);
      end = f.s + f.len; assert.ok(end < L, `${T.id} ${f.type}@${f.s} runs past the line`);
      if (!f.v) continue;
      for (let s = Math.floor(f.s); s <= end; s++) {
        const k = Math.abs(curvature(rows, s % n, 4));
        assert.ok(k < 1 / 19, `${T.id} ${f.type}@${f.s}: a bend of ${(1 / k).toFixed(0)} m at ${s}`);
      }
    }
  }
});

test('the take-off assist: a launch already in the window is left alone, short or long it is brought most of the way in', () => {
  const win = { lo: [20, 0.6], hi: [30, -2] }, vx = 15;
  const need = ([d, dy]) => { const t = d / vx; return (dy + 9.81 * 0.9 * t * t / 2) / t; };
  const lo = need(win.lo), hi = need(win.hi), mid = (lo + hi) / 2;
  assert.equal(mxAssistVy(mid, vx, win, JUMP_ASSIST), mid);
  const short = mxAssistVy(lo - 2, vx, win, JUMP_ASSIST), long = mxAssistVy(hi + 2, vx, win, JUMP_ASSIST);
  assert.ok(short > lo - 2 + 1.4 && short < lo + 0.3, `short ${short} (${lo})`);
  assert.ok(long < hi + 2 - 1.4 && long > hi - 0.4, `long ${long} (${hi})`);
  assert.equal(mxAssistVy(lo - 2, vx, win, 0), lo - 2, 'Realistic: none');
  assert.equal(mxAssistVy(5, vx, null, 1), 5, 'no jump: none');
});

test('casing the face of the landing is a jolt and most of the speed gone, not a fall; a huge case is', () => {
  const air = (extra = {}) => Object.assign({ pitch: 0.1, airT: 1.2, rot: 0, whip: 0, whipMax: 0, tr: {}, done: [], trickPts: 0 }, extra);
  const C = mxLand(air(), 0.75, -4, 14);
  assert.equal(C.grade, 'sketchy'); assert.ok(C.labels.includes('Cased') && C.speed < 14 * 0.65, JSON.stringify(C));
  assert.equal(mxLand(air(), 0.85, -7, 19).why, 'cased');
});

test('rivals ride into each jump at the speed it is built for', () => {
  for (const id of ['winnersh', 'hollowwood']) {
    const V = prepare(motoVenue(id)), T = MOTO_TRACKS[id];
    assert.equal(V.jumps.length, T.features.filter(f => f.v).length);
    for (const [k, v] of V.jumps) {
      assert.ok(Math.abs(V.JCAP[k] - v) < 1e-3 && V.JCAP[(k - 6 + V.n) % V.n] <= v + 1e-3, id + ' ' + k);
      assert.ok(V.JCAP[(k + 3) % V.n] > 1e8, 'free again past the lip');
    }
  }
});

test('every jump has a run at it: its lip at least 15 m of straight on from the bend before it, and from any whoops', () => {
  for (const T of Object.values(MOTO_TRACKS)) {
    const { rows } = centreline(T, 1), n = rows.length;
    for (const f of T.features) {
      if (!f.v) continue;
      const lip = f.s + jumpParts(f).up;
      let s = Math.floor(f.s); while (s > f.s - 80 && Math.abs(curvature(rows, ((s % n) + n) % n, 4)) < 1 / 19) s--;
      const bumps = T.features.filter(g => (g.type === 'whoops' || g.type === 'mound') && g.s + g.len <= f.s && g.s + g.len > f.s - 80).map(g => g.s + g.len);
      const from = Math.max(s, ...bumps);
      assert.ok(lip - from >= 15, `${T.id} ${f.type}@${f.s}: ${(lip - from).toFixed(1)} m to come up to ${f.v} m/s`);
    }
  }
});
