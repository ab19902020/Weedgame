// (v1.7.8) Breaking in: the numbers and rules behind it (breakIns.js does the work in the world, heist.js the banks).
// No three.js here, so the tests can use it.
//
//  - Which houses can be broken into: every house you can walk into (terraces, semis, detached houses, bungalows and
//    cottages), the cannabis grows among them included, but not the brothers' own home. Their doors are locked: you
//    kick them in, the front or the back.
//  - Who's in: a grow house has someone in three times in four (the gardener and, often, the muscle minding the crop),
//    and they fight: fists, a bat or a blade, now and then a pistol. An ordinary house has the family in about a third
//    of the time (more often at night); they hide, or run, and ring the police.
//  - What's to take in an ordinary house: cash in a drawer, jewellery, watches, a laptop, a games console, a phone. The
//    cash goes straight in your pocket; the goods you carry and sell to the same buyers who take the weed.
//  - Dying: everything you carry goes (the weed, the goods), and half the cash on you. Money in the bank is safe; the
//    phone's Bank app pays cash in from anywhere (just not with the police after you).
//  - The banks: rob one, and the moment anyone in there raises the alarm the police are sixty seconds out.
export const HOME_KINDS = new Set(['terrace', 'semi', 'detached', 'bungalow', 'cottage']);
// (v1.7.21) a house somebody lives in: one you break into, or one of the ordinary houses opened on the way (autoSites.js,
// whose doors aren't locked): its family may be in, seen through the windows, and they react to you
export const lived = s => breakable(s) || (!!s?.auto && HOME_KINDS.has(s.kind));
export const breakable = s => !!s && !s.brothersHome && !s.prison && !s.auto && (s.grow || HOME_KINDS.has(s.kind));   // (v1.7.19: the houses opened on the way, autoSites.js, aren't locked: you walk in)

const hash = (n, salt = 0) => { let h = Math.imul((n | 0) ^ 0x9e3779b9 ^ salt, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- doors
export const DOOR_FIX_DAYS = 2;            // a kicked-in door is boarded and then mended this many game days on
export const KICK_AT = 0.36;               // s into the kick that the foot lands on the door
// how many kicks a door takes: a cheap terrace door often goes first time, a detached house's oak door holds longer
export function kicksFor(s, back = false, r = Math.random) {
  const tough = { detached: 0.55, cottage: 0.5, semi: 0.4, terrace: 0.3, bungalow: 0.35 }[s?.kind] ?? 0.4;
  return 1 + (r() < tough * (back ? 0.6 : 1) ? 1 : 0) + (r() < tough * 0.25 ? 1 : 0);
}

// ---------------------------------------------------------------- who's in
export const GROW_EMPTY = 0.25;            // a grow house nobody's in, one time in four
// the people in a grow house when you kick the door: [] (nobody), or a list of { role, weapon }. Rolled again each
// time the house grows back (visit: how many times it's been stripped), so the same house isn't always the same
export function growCrew(id, visit = 0) {
  const r = mulberry(Math.floor(hash(id, 0x6a09 + visit * 977) * 4294967296));
  if (r() < GROW_EMPTY) return [];
  const crew = [{ role: 'grower', weapon: r() < 0.3 ? 'bat' : null }];
  if (r() < 0.65) crew.push({ role: 'muscle', weapon: r() < 0.28 ? 'pistol' : r() < 0.55 ? 'bat' : 'knife' });
  if (r() < 0.22) crew.push({ role: 'muscle', weapon: r() < 0.5 ? 'knife' : null });
  return crew;
}
// an ordinary house: is anybody home? (by the hour: 0-24)
export function residentsHome(id, visit, hour) {
  const night = hour < 6.5 || hour > 22 ? 1 : hour > 18 ? 0.5 : 0;
  const r = mulberry(Math.floor(hash(id, 0x3c6e + visit * 613) * 4294967296));
  if (r() > 0.3 + night * 0.3) return 0;
  return r() < 0.55 ? 1 : 2;
}
// what an occupant's weapon does to you when it lands (melee: brawl.js; the pistol: a shot)
export const WEAPON_HIT = { null: 1, knife: 1.7, bat: 1.45, pistol: 1 };
export const PISTOL = { range: 16, hit: 0.42, dmg: [10, 16], gap: [0.75, 1.6] };

// ---------------------------------------------------------------- what's to take
// the kinds of thing in a house, each with where it's found and what a buyer gives for it
export const LOOT = {
  cash: { name: 'Cash', where: ['drawers', 'bedside', 'kitchen', 'desk'], value: [40, 420], cash: true },
  jewellery: { name: 'Jewellery box', where: ['dresser', 'bedside', 'drawers', 'wardrobe'], value: [180, 1400] },
  watch: { name: 'Watch', where: ['bedside', 'dresser', 'drawers'], value: [120, 2600] },
  laptop: { name: 'Laptop', where: ['desk', 'living', 'bed'], value: [150, 520] },
  console: { name: 'Games console', where: ['living', 'tv'], value: [110, 260] },
  phone: { name: 'Phone', where: ['bedside', 'kitchen', 'living'], value: [60, 340] },
  handbag: { name: 'Designer handbag', where: ['wardrobe', 'hall'], value: [90, 900] },
  tablet: { name: 'Tablet', where: ['living', 'bed', 'desk'], value: [80, 300] },
};
export const SEARCH_SECS = 2.2;
export const CARRY_GOODS = 12;             // goods you can carry at once (the rucksack's full)
export const FENCE_RATE = 0.55;            // a buyer gives a bit over half what a thing's worth
// what a search of one spot turns up: a list (often nothing, sometimes two things). where: the spot's kind
export function searchFind(where, r = Math.random, nice = 0) {
  const out = [];
  const pool = Object.entries(LOOT).filter(([, L]) => L.where.includes(where));
  if (!pool.length || r() < 0.3 - nice * 0.1) return out;
  const n = r() < 0.18 + nice * 0.12 ? 2 : 1;
  for (let k = 0; k < n; k++) {
    const [key, L] = pool[Math.floor(r() * pool.length)];
    const v = Math.round((L.value[0] + (L.value[1] - L.value[0]) * Math.pow(r(), 1.6) * (1 + nice * 0.6)) / 5) * 5;
    out.push({ key, name: L.name, value: v, cash: !!L.cash });
  }
  return out;
}
// the furniture in a house a search turns over, and the kind of spot each is
export const SEARCH_SPOT = { wardrobe: 'wardrobe', drawers: 'drawers', dressing: 'dresser', bedside: 'bedside', desk: 'desk', tvunit: 'living', sofa: 'living', sofaL: 'living',
  units: 'kitchen', wallunits: 'kitchen', coathooks: 'hall', console: 'hall', shelves: 'desk' };
// what the prompt calls each
export const SPOT_NAME = { wardrobe: 'the wardrobe', drawers: 'the drawers', dressing: 'the dressing table', bedside: 'the bedside table', desk: 'the desk', tvunit: 'the TV unit', sofa: 'down the sofa', sofaL: 'down the sofa',
  units: 'the kitchen cupboards', wallunits: 'the kitchen cupboards', coathooks: 'the coats', console: 'the hall table', shelves: 'the shelves' };

// ---------------------------------------------------------------- dying
// what goes when you die: everything carried, and half the cash on you (to the penny)
export function deathLoss(cash) { const c = Math.max(0, +cash || 0); const lost = Math.round(c * 50) / 100; return { lost, left: Math.round((c - lost) * 100) / 100 }; }

// ---------------------------------------------------------------- the banks
export const POLICE_SECS = 60;             // from the alarm to the police at the door
export const ALARM_REACT = { staff: 2.6, guard: 1.8, customer: 5.5, manager: 3.2 };   // s to reach a button or dial 999
export const CLEAR_DIST = 220;             // further than this from the bank (and unseen) when they get there: away
export const SEE_R = 22;                   // how far someone in a branch sees what you're doing
