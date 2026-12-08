// (v1.6.6) The cannabis grows: thirty of the houses you can walk into have every bedroom on the top floor (in a
// bungalow, every bedroom) given over to plants under lights, with one person in there tending them. They're found
// from the air with the drone's thermal camera (thermal.js: the grow lights make the top of the house glow), cut down,
// bagged up and sold (growHouses.js). This picks the thirty: a spread of the kinds of house (detached, semis,
// terraces, bungalows, cottages) and of the districts, the same ones every game. No three.js here (the tests use it).
export const GROW_COUNT = 30;
export const GROW_QUOTA = { detached: 8, semi: 7, terrace: 7, bungalow: 5, cottage: 3 };
const hash = n => { let h = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return (h ^ h >>> 16) >>> 0; };

// the ids of the grow houses among the sites (interiors.json); sets s.grow on each
export function markGrowSites(sites) {
  const pool = sites.filter(s => GROW_QUOTA[s.kind] && !(s.id === 2 && s.district === 'Woodley'))   // (not the brothers' own home)
    .sort((a, b) => hash(a.id) - hash(b.id));
  const used = new Map(), out = [], left = { ...GROW_QUOTA };
  // round by round: a district gets a second grow only once every district with a house left has had one
  for (let round = 0; out.length < GROW_COUNT && round < 6; round++) {
    for (const s of pool) {
      if (out.length >= GROW_COUNT) break;
      if (s.grow || !left[s.kind]) continue;
      const d = s.district || '?';
      if ((used.get(d) || 0) > round) continue;
      s.grow = true; out.push(s.id); left[s.kind]--; used.set(d, (used.get(d) || 0) + 1);
    }
  }
  // short of a kind (a world with fewer cottages): whatever houses are left
  for (const s of pool) { if (out.length >= GROW_COUNT) break; if (!s.grow) { s.grow = true; out.push(s.id); } }
  return out;
}

// where the plants go in a room (the plan's own units, metres): rows on a grid, clear of the walls, of the doorway and
// of a path from the door into the room; door: [x, y] of the doorway's middle on the room's edge
export function plantSpots(r, door, gap = 0.78, maxN = 20) {
  // (a big room: spaced wider, so a house is never more than about sixty plants to draw)
  for (let g = gap; g < 3; g += 0.08) { const o = spots(r, door, g); if (o.length <= maxN) return o; }
  return spots(r, door, 3).slice(0, maxN);
}
function spots(r, door, gap) {
  const m = 0.42, out = [];
  const w = r.x1 - r.x0, d = r.y1 - r.y0;
  const nx = Math.max(1, Math.floor((w - 2 * m) / gap) + 1), ny = Math.max(1, Math.floor((d - 2 * m) / gap) + 1);
  const sx = nx > 1 ? (w - 2 * m) / (nx - 1) : 0, sy = ny > 1 ? (d - 2 * m) / (ny - 1) : 0;
  // the path in: from the doorway straight across the room (on the axis away from the wall the door is in)
  const onX = door && (Math.abs(door[1] - r.y0) < 0.05 || Math.abs(door[1] - r.y1) < 0.05);   // door in a y-wall: the path runs along y
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = nx > 1 ? r.x0 + m + i * sx : (r.x0 + r.x1) / 2, y = ny > 1 ? r.y0 + m + j * sy : (r.y0 + r.y1) / 2;
    if (door) {
      if (Math.hypot(x - door[0], y - door[1]) < 1.05) continue;
      if (onX ? Math.abs(x - door[0]) < 0.5 : Math.abs(y - door[1]) < 0.5) continue;
    }
    out.push([x, y]);
  }
  return out;
}

// a bag's price at the buyer (each bag is two plants' worth)
export const BAG_PRICE = 400, PLANTS_PER_BAG = 2, CARRY_MAX = 24, REGROW_DAYS = 3;
