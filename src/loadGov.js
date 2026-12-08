// (v1.7.4) The heavy-scene governor. A five-star chase with cars alight, a helicopter overhead and officers on foot is
// the most the game ever asks of a phone, and until now the only thing that gave way was the resolution: the picture
// went soft just when the action was best, and the phone ran hot all the same. This sheds the work you notice least,
// first, before the resolution has to:
//   · the background crowd: fewer passers-by and fewer ordinary cars about (peds.js / traffic.js loadScale; they are
//     never taken away in view, just not replaced as they leave), the way a city empties round a big police operation
//   · fire and smoke: fewer, denser particles (fireFx.js, G.fxLoad)
//   · the sun's shadow map redrawn a frame less often while you're on foot (main.js, G.shadowSlack)
// How much (shed, 0..1) comes from two things: how heavy the scene is (stars, how much is burning) and how the phone is
// coping (the frame-time controller already at its lowest resolution and still over budget, or the phone warm:
// Android's thermal headroom). It rises in a second or two and falls back over half a minute, so it doesn't flicker.

const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

// the scene's own weight, 0..1: from three stars up, and from half a dozen fire sources (two cars alight) up
export function sceneWeight(stars = 0, fires = 0) {
  return clamp(clamp((stars - 2) / 3, 0, 1) * 0.55 + clamp((fires - 6) / 18, 0, 1) * 0.6, 0, 1);
}
// how hard-pressed the phone is, 0..1: the resolution at its floor and frames still over, and the thermal headroom
// (0.5 warm, 0.9 about to throttle)
export function pressure(floored = false, headroom = null) {
  const heat = headroom == null || !(headroom >= 0) ? 0 : clamp((headroom - 0.5) / 0.4, 0, 1);
  return Math.max(floored ? 1 : 0, heat);
}
// what the shed level does, as plain numbers (unit-tested)
export function shedPlan(shed) {
  const s = clamp(shed, 0, 1);
  return { crowd: 1 - 0.4 * s, traffic: 1 - 0.35 * s, fx: 1 - 0.45 * s, shadowSlack: s > 0.55 ? 1 : 0 };
}

export class LoadGov {
  constructor(G) { this.G = G; this.shed = 0; this.weight = 0; this.press = 0; this.plan = shedPlan(0); }
  update(dt) {
    const G = this.G; if (!dt) return;
    const W = G.wanted, stars = W?.level || 0, fires = G.fireFx?.crowd || 0;
    this.weight = sceneWeight(stars, fires);
    // (pressure: held at its peak for a while, then let go slowly)
    const p = pressure(!!G._resFloored, G.thermalGov?.headroom ?? null);
    this.press = p > this.press ? this.press + (p - this.press) * Math.min(1, dt * 1.5) : Math.max(p, this.press - dt / 30);
    // (a heavy scene on its own sheds a little; a heavy scene on a phone that's struggling or hot sheds the lot)
    const want = G.lab?.loadGov === false ? 0 : clamp(this.weight * 0.45 + this.press * (0.55 + this.weight * 0.45), 0, 1);
    this.shed += (want - this.shed) * Math.min(1, dt * (want > this.shed ? 0.8 : 0.06));
    const P = this.plan = shedPlan(this.shed);
    if (G.peds) G.peds.loadScale = P.crowd;
    if (G.traffic) G.traffic.loadScale = P.traffic;
    G.fxLoad = P.fx;
    G.shadowSlack = P.shadowSlack;
  }
}
