// Contact ambient occlusion (v1.0): the soft darkening where the ground meets a wall, in alleys and yards and
// under a canopy, baked from the shelter raster (atmos.js: every roof and canopy's height in 1 m cells, 256 m round
// you) whenever that is rebuilt. Each cell's occlusion is how built-up the few metres round it are: the footprints,
// box-blurred twice (about a 6 m reach, a near-Gaussian falloff), so a wall's foot is darker than open ground, an
// inside corner or a narrow alley darker still. The shaders read it once (materials.js contactAO) and it darkens
// only the sky's light (aoNode), never the sun's: shadows stay the shadow map's.
export function blurBox(src, dst, N, r) {
  const tmp = new Float32Array(N * N), w = 1 / (2 * r + 1);
  for (let z = 0; z < N; z++) {   // along x
    const row = z * N; let s = 0;
    for (let x = -r; x <= r; x++) s += src[row + Math.min(N - 1, Math.max(0, x))];
    for (let x = 0; x < N; x++) {
      tmp[row + x] = s * w;
      s += src[row + Math.min(N - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < N; x++) {   // along z
    let s = 0;
    for (let z = -r; z <= r; z++) s += tmp[Math.min(N - 1, Math.max(0, z)) * N + x];
    for (let z = 0; z < N; z++) {
      dst[z * N + x] = s * w;
      s += tmp[Math.min(N - 1, z + r + 1) * N + x] - tmp[Math.max(0, z - r) * N + x];
    }
  }
  return dst;
}
// cover: absolute heights (-1000 where open); out: N*N bytes, 255 = open sky, darker = more occluded
export function bakeContactAO(cover, N, out, { r = 3, k = 0.85, floor = 0.4 } = {}) {
  const occ = new Float32Array(N * N);
  for (let i = 0; i < occ.length; i++) occ[i] = cover[i] > -999 ? 1 : 0;
  const a = blurBox(occ, new Float32Array(N * N), N, r), b = blurBox(a, a, N, r);
  for (let i = 0; i < out.length; i++) out[i] = Math.round(Math.max(floor, 1 - k * b[i]) * 255);
  return out;
}
