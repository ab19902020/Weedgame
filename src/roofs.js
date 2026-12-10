// (v1.7.21) Roofs that aren't the map's own buildings: Sonning House (sonning.js) and the garages on the sides of
// houses (houseGarages.js), modelled on their own and missing from the tiles' footprints. Before, the rain fell
// through them, the birds flew through them and the grass grew up through their floors. Each is a footprint
// (P: x, z pairs, n points) with its roof's height, and its bounding box: atmos.js paints them into the rain's shelter
// map, wildlife.js lifts the birds over them and keeps them from landing in them, grass.js grows none inside them.
import { pointInRing } from './tiles.js';

export function polyRoof(pts, top) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
  return { P: new Float32Array(pts), n: pts.length / 2, top, x0, z0, x1, z1 };
}
export const rectRoof = (x0, z0, x1, z1, top) => polyRoof([x0, z0, x1, z0, x1, z1, x0, z1], top);
// every one of them in the game now
export function allRoofs(G) {
  const a = G.estate?.roofs?.() || [], b = G.houseGarages?.roofs?.() || [];
  return b.length ? a.concat(b) : a;
}
// the roof over (x, z): its height, or null
export function roofAt(G, x, z) {
  for (const r of allRoofs(G)) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && pointInRing(r.P, 0, r.n, x, z)) return r.top;
  return null;
}
