// (v1.4.9) The boat's wake, painted into the sea: a 256 m square of 2 m cells that follows the boat you're driving
// (boat.js paints its track into it each frame: the white water churned up behind the props, the two arms of the V
// spreading out behind it), read by the sea's shader (island.js IslandOcean) as foam, so it's lit, broken up and
// coloured as the surf is. (A mesh of its own laid on the water didn't sit right in the sea's transparency.)
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';

export const WAKE_N = 128, WAKE_CELL = 2, WAKE_SIZE = WAKE_N * WAKE_CELL;
export const WAKE = {
  data: new Uint8Array(WAKE_N * WAKE_N * 4),
  tex: null,
  origin: uniform(new THREE.Vector2(1e9, 1e9)),   // the square's corner (x, z) in the world
  on: false,
};
WAKE.tex = new THREE.DataTexture(WAKE.data, WAKE_N, WAKE_N, THREE.RGBAFormat);
WAKE.tex.generateMipmaps = false; WAKE.tex.needsUpdate = true;

// foam v (0..1) round (x, z), r metres across its edge (a soft disc), kept at the most any splat gave a cell
export function wakeSplat(x, z, r, v) {
  const D = WAKE.data, o = WAKE.origin.value, cx = (x - o.x) / WAKE_CELL - 0.5, cz = (z - o.y) / WAKE_CELL - 0.5, rc = Math.max(0.75, r / WAKE_CELL);
  const i0 = Math.max(0, Math.floor(cx - rc)), i1 = Math.min(WAKE_N - 1, Math.ceil(cx + rc)), j0 = Math.max(0, Math.floor(cz - rc)), j1 = Math.min(WAKE_N - 1, Math.ceil(cz + rc));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const d = Math.hypot(i - cx, j - cz) / rc; if (d >= 1) continue;
    const k = (j * WAKE_N + i) * 4, w = Math.round(255 * v * (1 - d * d));
    if (w > D[k]) D[k] = w;
  }
}
