// The opening day's weather and time (v0.60): sunny morning, clouds building to overcast, light rain, steady rain,
// dusk, night, driven by story progress rather than the clock. Each stage names a weather state from weather.js and
// an hour; going to a stage blends the sky, light, fog, cloud, rain and wet roads over `blend` seconds by moving the
// clock forward smoothly and handing World the new state with a blend as long as that move (the rain particles,
// puddles, street lights and headlights all follow World as they always do). In free roam none of this runs: World
// keeps its own weather and clock.

export const STAGE_ORDER = ['sunny', 'overcast', 'lightRain', 'steadyRain', 'dusk', 'night'];

// the clock time (unix s) for an hour on the same day as t, moved to the next day if that's before t (time only
// goes forwards)
export function targetTime(t, hour, local = d => [d.getHours(), d.getMinutes(), d.getSeconds()]) {
  const d = new Date(t * 1000), [h, m, s] = local(d), now = h + m / 60 + s / 3600;
  let dh = hour - now; if (dh < -0.01) dh += 24;
  return t + dh * 3600;
}
const smooth = k => k * k * (3 - 2 * k);

export class WeatherTimeline {
  constructor(world, stages) { this.world = world; this.stages = stages; this.cur = null; this.move = null; this.active = false; }
  // the chapter starts: a bright sunny morning, straight away (behind the fade), and the clock slowed right down so
  // the story, not the clock, moves the day on
  // (a save made mid-chapter already has the slow clock: then the speed to go back to is `scale0`, kept in the story's
  // own save, or the game's default)
  begin(stageId = 'sunny', instant = true, scale0 = null) {
    const W = this.world, slow = this.stages._scale ?? 1;
    if (!this.active) { this.saved = { scale: W.s.scale !== slow ? W.s.scale : (scale0 ?? 30) }; }
    this.active = true; W.s.scale = this.stages._scale ?? 1;
    this.go(stageId, instant);
  }
  // back to free roam: World's own weather and clock carry on from here
  end() {
    if (!this.active) return;
    const W = this.world; this.active = false; this.move = null;
    W.s.scale = this.saved?.scale ?? 30;
    W.force('auto');
  }
  go(stageId, instant = false) {
    const S = this.stages[stageId]; if (!S) return false;
    const W = this.world, seg = W.s.seg;
    const t1 = targetTime(W.s.t, S.hour);
    this.cur = stageId;
    if (instant) {
      W.s.t = t1; seg.start = Math.min(seg.start, t1);
      W.force(S.state); seg.blend = 1; seg.prev = S.state; seg.start = t1 - 10;
      W.s.wet = S.wet ?? W.s.wet; W.s.puddle = S.puddle ?? W.s.puddle;
      this.move = null; W.update(0);
      return true;
    }
    const blend = Math.max(1, S.blend ?? 20);
    this.move = { t0: W.s.t, t1, k: 0, dur: blend, wet0: W.s.wet, puddle0: W.s.puddle, wet1: S.wet, puddle1: S.puddle };
    W.force(S.state);
    // World blends over game seconds: as long as the clock's move, so the sky and the clock arrive together
    seg.blend = Math.max(8, t1 - W.s.t);
    return true;
  }
  update(dt) {
    if (!this.active || !this.move) return;
    const W = this.world, m = this.move;
    m.k = Math.min(1, m.k + dt / m.dur);
    const e = smooth(m.k), want = m.t0 + (m.t1 - m.t0) * e;
    if (want > W.s.t) W.s.t = want;
    if (m.wet1 != null) W.s.wet = Math.max(W.s.wet, m.wet0 + (m.wet1 - m.wet0) * e);
    if (m.puddle1 != null) W.s.puddle = Math.max(W.s.puddle, m.puddle0 + (m.puddle1 - m.puddle0) * e);
    if (m.k >= 1) this.move = null;
  }
  get blending() { return !!this.move; }
}
