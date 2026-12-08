// (v1.4.9) The waves coming in to the shore, shared by the sea (island.js IslandOcean) and the sand (materials.js
// terrainMaterial) so the two agree on where the water is.
//
// A set of waves rolls in every SWASH_T seconds. Each one travels in along the depth (its front reaches deeper water
// first: phase = t / T + depth * K), stands up as the bottom shelves (a crest that grows and steepens from about
// 2.5 m deep), breaks (a white lip from about 1.6 m) and comes in as a bore of white water. At the waterline it runs
// up the sand, quick and thin, and drains back slower, leaving the sand dark and wet behind it, a line of foam at
// its furthest. Along the shore the timing drifts (swashJitter), so the waves don't land all down the beach at once,
// and their size swells and falls through a set (swashSize).
import { float, sin, fract, smoothstep, pow, max } from 'three/tsl';

export const SWASH_T = 9;       // s between waves
export const SWASH_K = 0.62;    // waves per metre of depth (a wave every 1.6 m deeper: some 20 m apart near the shore)
export const SWASH_R = 0.5;     // m: the height above the sea a big one runs up the sand
// the drift in the timing along the shore (cycles), the same in every shader that asks
export const swashJitter = xz => sin(xz.x.mul(0.011).add(xz.y.mul(0.007))).mul(0.35)
  .add(sin(xz.x.mul(-0.006).add(xz.y.mul(0.017)).add(1.3)).mul(0.3))
  .add(sin(xz.x.add(xz.y).mul(0.023)).mul(0.15));
// how big this wave is: through a set of about seven, the middle ones biggest (0.55..1)
export const swashSize = (t, xz) => sin(t.div(SWASH_T * 7).mul(6.2832).add(xz.x.mul(0.0021))).mul(0.225).add(0.775);
// the phase at the waterline (cycles: the whole part counts the waves, the fraction is how far through this one)
export const swashPhase = (t, xz) => t.div(SWASH_T).add(swashJitter(xz));
// the water's height above the sea, up the sand, f through the wave: up fast (a fifth of the cycle), back slower
export const swashRun = (f, size) => smoothstep(0, 0.2, f).mul(pow(float(1).sub(smoothstep(0.2, 0.9, f)), 1.4)).mul(size).mul(SWASH_R);
// the sand still wet: up to the last wave's furthest, drying over the rest of the cycle
export const swashWetTo = (f, size) => max(swashRun(f, size), size.mul(SWASH_R).mul(float(1).sub(smoothstep(0.35, 1.0, f).mul(0.55))));
// out in the water: how far behind the nearest wave front this point is (0 at the front, cycles, seaward)
export const swashFront = (t, xz, depth) => fract(swashPhase(t, xz).add(depth.mul(SWASH_K)));
// the same on the CPU, for what's thrown up off the rocks (seaSpray.js)
export const swashJitterJS = (x, z) => Math.sin(x * 0.011 + z * 0.007) * 0.35 + Math.sin(-x * 0.006 + z * 0.017 + 1.3) * 0.3 + Math.sin((x + z) * 0.023) * 0.15;
export const swashSizeJS = (t, x) => Math.sin(t / (SWASH_T * 7) * 6.2832 + x * 0.0021) * 0.225 + 0.775;
export const swashFrontJS = (t, x, z, depth) => { const f = t / SWASH_T + swashJitterJS(x, z) + depth * SWASH_K; return f - Math.floor(f); };
