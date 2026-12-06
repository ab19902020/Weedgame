// (v1.5.4) Loddon Vale Airfield's ground (found by tools/world/find_airfield.mjs: a flat open field east of Twyford,
// 1.3 m from one end to the other, no road, building, water or rail in it): the runway east-west along it, the apron,
// hangar, sales office, helipad and windsock on its south side. Kept here, with no imports, so the tile worker
// (tileWorker.js: no street dressing or trees on it), the grass (grass.js) and the game (airfield.js) share it.
export const AIRFIELD = {
  name: 'Loddon Vale Airfield', cx: 2180, cz: -4863,
  runway: { x0: 1805, x1: 2555, z0: -4878, z1: -4848 },    // 750 m x 30 m, headings 09 / 27
  apron: { x0: 2040, x1: 2300, z0: -4926, z1: -4880 },
  taxi: { x0: 2150, x1: 2170, z0: -4880, z1: -4878 },      // (the apron runs right up to the runway's edge)
  hangar: { x: 2070, z: -4908, w: 44, d: 30, h: 13 },      // the arch: its doors face north, onto the apron
  office: { x: 2125, z: -4921, w: 14, d: 8, h: 4.2 },
  heli: { x: 2270, z: -4903, r: 11 },
  sock: { x: 2320, z: -4888 },
  // where each aircraft stands (heading +x = east along the runway), and the sales desk's prompt spot
  stands: { lightplane: { x: 2150, z: -4900, h: Math.PI / 2 }, jet: { x: 2205, z: -4902, h: Math.PI / 2 }, heli: { x: 2270, z: -4903, h: 0 } },
  desk: { x: 2125, z: -4915.5 },
};
const A = AIRFIELD;
const inBox = (b, x, z, r) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r;
// on the airfield's hard standing (padded by r)? no grass, trees or street dressing there
export function onAirfield(x, z, r = 0) {
  if (Math.abs(x - A.cx) > 420 || Math.abs(z - A.cz) > 120) return false;
  if (inBox(A.runway, x, z, r + 4) || inBox(A.apron, x, z, r + 2)) return true;
  const H = A.hangar; if (Math.abs(x - H.x) < H.w / 2 + r + 2 && Math.abs(z - H.z) < H.d / 2 + r + 2) return true;
  return Math.hypot(x - A.heli.x, z - A.heli.z) < A.heli.r + r + 2;
}
// the hard surface under (x, z): 'runway', 'apron' or null (grass)
export function airfieldSurface(x, z) {
  if (inBox(A.runway, x, z, 0)) return 'runway';
  if (inBox(A.apron, x, z, 0) || Math.hypot(x - A.heli.x, z - A.heli.z) < A.heli.r) return 'apron';
  return null;
}
