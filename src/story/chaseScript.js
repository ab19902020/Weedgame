// The drop 6 police chase as a script (v0.60): no pursuit AI, just beats with authored triggers and tuning
// (www/data/story/chapter1_opening.json chase.tuning). This file is the logic alone, with no game objects, so the
// tests can run it: chase.js puts the cars on the road and feeds it what happened each frame.
//   beat 1  spotted: car 1 sets off from right behind you
//   beat 2  a little breathing room: once you've gone afterMetres, car 1 is held back (fallbackPace) for a few seconds
//   beat 3  car 2 cuts in from a side road (afterMetres more, or orSecs, whichever first)
//   beat 4  car 3 joins from another road: three at once, held for peakHold seconds
//   beat 5  escape: keep every car escape.distance away for escape.secs, or reach an escape zone (an alley, a back
//           lane) with escape.zoneMinGap on the nearest: they overshoot it. Then "You lost them".
// Busted: stopped (under bust.speed) with a car within bust.radius for bust.secs, or boxed in by two for boxedSecs.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// a police car's pace (a multiple of its speed limit for the road ahead) from its gap to you: it eases off when it's
// right on you (so it presses rather than rams) and pushes harder when it's dropped back, within minPace..maxPace,
// and up to farBoost when it's a long way back (gentle rubber-banding)
export function rubberPace(gap, R) {
  if (gap <= R.near) return R.minPace;
  if (gap >= R.far) return Math.min(R.farBoost ?? R.maxPace, R.maxPace + (gap - R.far) / 200 * ((R.farBoost ?? R.maxPace) - R.maxPace));
  const k = (gap - R.near) / (R.far - R.near);
  return R.minPace + (R.maxPace - R.minPace) * k;
}
// the police top speed: a little over the basic car's (policeCap x its top speed), never the police car's own
export const policeCap = (playerVmax, T) => playerVmax * (T.policeCap ?? 1.04);

// where car 2 (or 3) comes from: of the authored side roads, those ahead of you (or to the side) and between minDist
// and maxDist away, the one nearest idealDist; `exclude` are the ones (and roads) already used
export function chooseSpawn(options, me, S, exclude = new Set()) {
  const sp = Math.hypot(me.vx || 0, me.vz || 0), fx = sp > 1 ? me.vx / sp : Math.cos(me.heading || 0), fz = sp > 1 ? me.vz / sp : Math.sin(me.heading || 0);
  let best = null, bs = Infinity;
  for (const o of options) {
    if (exclude.has(o.id) || exclude.has(o.road)) continue;
    const dx = o.at[0] - me.x, dz = o.at[1] - me.z, d = Math.hypot(dx, dz);
    if (d < S.minDist || d > S.maxDist) continue;
    const dot = (dx * fx + dz * fz) / (d || 1);
    if (dot < S.aheadDot) continue;
    const score = Math.abs(d - S.idealDist) - dot * 40;
    if (score < bs) { bs = score; best = o; }
  }
  return best;
}

export class ChaseScript {
  constructor(T) { this.T = T; this.reset(); }
  reset() {
    this.beat = 1; this.t = 0; this.beatT = 0; this.metres = 0; this.mark = 0;
    this.fallback = 0; this.peakT = 0; this.escapeT = 0; this.bustT = 0; this.boxT = 0;
    this.state = 'chasing'; this.events = [];
    this.cars = 1;
  }
  // one frame: dt, how far you went (m), your speed (m/s), each police car's gap to you (m), whether you're in an
  // escape zone; returns this frame's events
  step(dt, { moved = 0, speed = 0, gaps = [], inZone = false, wrecked = false }) {
    const T = this.T, ev = this.events = [];
    if (this.state !== 'chasing') return ev;
    this.t += dt; this.beatT += dt; this.metres += moved;
    if (this.fallback > 0) this.fallback -= dt;
    const since = this.metres - this.mark;
    if (this.beat === 1 && since >= T.beat2.afterMetres) { this.go(2); this.fallback = T.beat2.fallbackSecs; ev.push('beat2'); }
    else if (this.beat === 2 && (since >= T.beat3.afterMetres || this.beatT >= T.beat3.orSecs)) { this.go(3); this.cars = 2; ev.push('beat3'); }
    else if (this.beat === 3 && (since >= T.beat4.afterMetres || this.beatT >= T.beat4.orSecs)) { this.go(4); this.cars = 3; ev.push('beat4'); }
    else if (this.beat === 4) { this.peakT += dt; if (this.peakT >= T.peakHold) { this.go(5); ev.push('peakDone'); } }
    // escape (only once the peak has been held)
    const near = gaps.length ? Math.min(...gaps) : Infinity;
    if (this.beat === 5) {
      if (inZone && near >= T.escape.zoneMinGap) { this.state = 'escaped'; ev.push('zone', 'escaped'); return ev; }
      if (near >= T.escape.distance) this.escapeT += dt; else this.escapeT = Math.max(0, this.escapeT - dt * 2);
      if (this.escapeT >= T.escape.secs) { this.state = 'escaped'; ev.push('escaped'); return ev; }
    }
    // busted: stopped with them on you
    const B = T.bust, close = gaps.filter(g => g < B.radius).length;
    if (speed < B.speed && close >= 1) { this.bustT += dt; if (close >= 2) this.boxT += dt; }
    else { this.bustT = Math.max(0, this.bustT - dt * 1.5); this.boxT = Math.max(0, this.boxT - dt * 1.5); }
    if (this.bustT >= B.secs || this.boxT >= B.boxedSecs) { this.state = 'busted'; ev.push('busted'); return ev; }
    if (wrecked) { this.state = 'wrecked'; ev.push('wrecked'); }
    return ev;
  }
  go(b) { this.beat = b; this.beatT = 0; this.mark = this.metres; }
  // straight to a beat (dev menu, tests): the cars that beat has, its clock from zero
  jumpTo(b) { this.go(b); this.cars = b >= 4 ? 3 : b >= 3 ? 2 : 1; if (b === 2) this.fallback = this.T.beat2.fallbackSecs; }
  get canEscape() { return this.beat === 5 && this.state === 'chasing'; }
  get clearT() { return this.escapeT; }
  // how close to busted, 0..1 (the HUD's warning bar)
  get pressure() { const B = this.T.bust; return clamp(Math.max(this.bustT / B.secs, this.boxT / B.boxedSecs), 0, 1); }
  // a police car's pace this frame: rubber-banded on its gap, held back in beat 2's breathing room (car 1), and
  // easing off after the peak so a clean getaway is possible
  pace(i, gap) {
    const T = this.T; let p = rubberPace(gap, T.rubber);
    if (i === 0 && this.beat === 2 && this.fallback > 0) p = Math.min(p, T.beat2.fallbackPace);
    if (this.beat === 5) p = Math.min(p, T.escape.afterPeakPace);
    return p;
  }
}
