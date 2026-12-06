// The sea's swell where (x, z) is, in metres above or below its level at time t: the same three wave trains the
// sea's shader draws (island.js IslandOcean), lower over the shallows as it is there. (v1.6.2: out of boat.js, for
// the swimmer and the camera under the water too, without the boats' models)
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const ss = (a, b, v) => { const k = clamp01((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export function seaHeight(x, z, t, rain = 0, depth = null) {
  const p1 = x * 0.085 + z * 0.052 + t * 1.05, p2 = -x * 0.048 + z * 0.105 + t * 1.35, p3 = x * 0.16 - z * 0.11 + t * 1.75;
  let amp = 0.52 + rain * 0.55;
  if (depth != null) {
    const shoal = ss(0.35, 2.3, depth) * (1 - ss(2.8, 7, depth));
    amp *= 0.14 + 0.86 * ss(-0.15, 1.8, depth) + shoal * 0.16;
  }
  return (Math.sin(p1) * 0.55 + Math.sin(p2) * 0.3 + Math.sin(p3) * 0.15 + Math.sin(p1 * 2) * 0.1) * amp;
}
