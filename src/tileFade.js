// (v1.7.2) Street tiles that fade in, not pop in. A tile streamed in while you're moving (above all from a fast jet,
// where a new ring of them arrives every second) used to appear whole in one frame; and high up the whole town was
// switched off at once at 450 m. Now each tile's meshes dissolve in over a fraction of a second in a fine screen-space
// dither (each pixel either drawn or not, so it costs nothing extra and needs no sorting), and the street detail
// dissolves out the same way climbing past ~400 m while the far map (farCity.js, droneSky.js) takes over beneath it.
//
// How much of a mesh is drawn is userData.tf (0..1) on the mesh times userData.tf on its parent (the tile's group:
// tiles.js sets it each frame while a tile is fading). Meshes that aren't a tile's carry neither, and draw in full.
// It is a per-object uniform: one shader for every tile, its value written just before each mesh draws.
import { uniform, interleavedGradientNoise, screenCoordinate } from 'three/tsl';

export const fadeOf = o => (o.userData.tf ?? 1) * (o.parent?.userData.tf ?? 1);

export function withTileFade(m) {
  const f = uniform(1).onObjectUpdate(({ object }) => fadeOf(object));
  const keep = f.greaterThan(interleavedGradientNoise(screenCoordinate.xy).mul(0.98).add(0.01));
  m.maskNode = m.maskNode ? m.maskNode.and(keep) : keep;
  return m;
}
