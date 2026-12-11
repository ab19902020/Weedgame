// (v0.97) Everything the Road Atlas and the minimap can show, in one place: the categories of the map's legend (what
// each is called, its icon, how important it is, from which zoom it shows), and every point of interest the game has
// gathered into "blips" from the systems that own them (races, drone races, garages, banks and cash machines, shops,
// food, hotels, petrol, stations, bus stops, fishing lakes, beaches, farms, houses, missions, your cars).
// Plus the pure helpers the atlas's controls use: icons kept from piling on top of each other (the more important one
// wins and carries a count of what it hides), zooming about a point, picking what's under a finger or a cursor.
import { COASTAL_BEACHES, COASTAL_YARDS } from './island.js';
import { CASINO } from './casino.js';
import { ESTATE } from './sonning.js';
import { FARMS } from './farms.js';

// pri: the more important wins where icons would overlap, and is labelled sooner; minS: shown from this zoom (px a
// metre); label: named from this zoom; off: hidden until turned on in the legend; live: moves (rebuilt every frame)
export const CATS = [
  { key: 'story', label: 'Missions', icon: 'story', pri: 100, minS: 0, label0: 0 },
  { key: 'safe', label: 'Your places', icon: 'nice', pri: 95, minS: 0, label0: 0.02 },
  { key: 'races', label: 'Street races', icon: 'race', pri: 80, minS: 0, label0: 0.03 },
  { key: 'casino', label: 'Casino', icon: 'casino', pri: 78, minS: 0, label0: 0.03 },
  { key: 'karting', label: 'Karting', icon: 'kart', pri: 79, minS: 0, label0: 0.03 },
  { key: 'grow', label: 'Grow houses & buyers', icon: 'grow', pri: 76, minS: 0, label0: 0.03 },
  { key: 'theft', label: 'Garages & car orders', icon: 'garage', pri: 74, minS: 0, label0: 0.04 },
  { key: 'garage', label: 'Custom garages', icon: 'garage', pri: 72, minS: 0, label0: 0.04 },
  { key: 'dealers', label: 'Car dealers', icon: 'dealer', pri: 70, minS: 0, label0: 0.04 },
  { key: 'vehicles', label: 'Cars & police', icon: 'car', pri: 68, minS: 0, label0: 0.3, live: true },
  { key: 'drone', label: 'Drone races', icon: 'drone', pri: 62, minS: 0.02, label0: 0.06 },
  { key: 'banks', label: 'Banks', icon: 'bank', pri: 58, minS: 0.03, label0: 0.09 },
  { key: 'tech', label: 'TechZone', icon: 'gadget', pri: 52, minS: 0.03, label0: 0.09 },
  { key: 'hotels', label: 'Hotels & seaside dining', icon: 'hotel', pri: 50, minS: 0.02, label0: 0.04 },
  { key: 'beaches', label: 'Beaches', icon: 'beach', pri: 48, minS: 0, label0: 0.02 },
  { key: 'port', label: 'Container port', icon: 'port', pri: 49, minS: 0, label0: 0.03 },
  { key: 'fuel', label: 'Petrol stations', icon: 'fuel', pri: 46, minS: 0.03, label0: 0.12 },
  { key: 'fishing', label: 'Fishing lakes', icon: 'fish', pri: 44, minS: 0.025, label0: 0.08 },
  { key: 'shops', label: 'Shops', icon: 'shop', pri: 40, minS: 0.06, label0: 0.22 },
  { key: 'food', label: 'Takeaways & pubs', icon: 'food', pri: 38, minS: 0.06, label0: 0.22 },
  { key: 'farms', label: 'Farms', icon: 'farm', pri: 30, minS: 0.04, label0: 0.1 },
  { key: 'atm', label: 'Cash machines', icon: 'atm', pri: 22, minS: 0.2, label0: 0.9 },
  { key: 'other', label: 'Offices, churches & units', icon: 'office', pri: 16, minS: 0.14, label0: 0.4 },
  { key: 'houses', label: 'Houses', icon: 'home', pri: 12, minS: 0.18, label0: 0.5 },
];
export const CAT = Object.fromEntries(CATS.map(c => [c.key, c]));

const HOMES = new Set(['terrace', 'semi', 'detached', 'bungalow', 'cottage']);
const KIND_NAME = { trap: 'Trap house', nice: 'Safe house', terrace: 'Terraced house', semi: 'Semi-detached house', detached: 'Detached house', bungalow: 'Bungalow',
  cottage: 'Cottage', warehouse: 'Warehouse', office: 'Offices', shop: 'Shop', pub: 'Pub', church: 'Church', mall: 'Shopping centre', food: 'Takeaway', gadget: 'TechZone',
  hotel: 'Hotel', restaurant: 'Restaurant', bank: 'Bank' };
// the legend category of a building you can go into
export function siteCat(s) {
  if (s.brothersHome || s.kind === 'trap' || s.kind === 'nice') return 'safe';
  if (s.kind === 'bank') return 'banks';
  if (s.kind === 'gadget') return 'tech';
  if (s.kind === 'shop' || s.kind === 'mall') return 'shops';
  if (s.kind === 'food' || s.kind === 'pub') return 'food';
  if (s.kind === 'hotel' || s.kind === 'restaurant') return 'hotels';
  if (HOMES.has(s.kind)) return 'houses';
  return 'other';
}
const km = m => m >= 1609 ? (m / 1609.34).toFixed(1) + ' mi' : Math.round(m * 1.0936) + ' yd';
const where = (...p) => p.filter(Boolean).join(', ');

// the blips that stay put (rebuilt every few seconds while the atlas is open: races are generated as the game goes,
// banks and shops arrive with the interiors)
export function staticBlips(G) {
  const out = [], add = b => { if (Number.isFinite(b.x) && Number.isFinite(b.z)) out.push(b); };
  // buildings you can go into
  if (G.interiors?.ready) for (const s of G.interiors.sites) {
    if (s.kiosk) continue;   // (a petrol station's shop: the station stands for it)
    if (s.auto) continue;   // (v1.7.19: the ordinary houses and shops opened on the way, autoSites.js: not each on the map)
    if (s.buyableHome) continue;   // (v1.8.1: shown via G.buyableHomes.blips() with price, garage & fast travel)
    const cat = siteCat(s), big = cat === 'safe' || s.kind === 'mall' || s.kind === 'hotel' || s.kind === 'restaurant';
    add({ id: 'site' + s.id, cat, icon: s.brothersHome && s.kind !== 'trap' ? 'nice' : s.kind, x: s.dx, z: s.dz, name: s.title || s.name || KIND_NAME[s.kind] || 'Building',
      sub: where(KIND_NAME[s.kind], s.street, s.district), big });
  }
  // street races (racing.js) and drone races (droneRace.js): start them from here
  const RC = G.racing;
  if (RC?.ready) for (const V of RC.all()) {
    const type = RC.typeOf(V), len = V.total ? (V.total * (V.laps || 1) / 1000).toFixed(1) + ' km' : '';
    const kind = { circuit: 'Circuit', sprint: 'Sprint', drag: 'Drag race', timeattack: 'Time attack', p2p: 'A to B' }[type] || 'Race';
    add({ id: 'race' + V.id, cat: 'races', icon: 'race', x: V.X[V.start], z: V.Z[V.start], name: V.name,
      sub: [kind + (V.loop && V.laps > 1 ? ' · ' + V.laps + ' laps' : ''), len, V.prize ? '£' + V.prize.toLocaleString('en-GB') + ' prize' : '', V.custom ? 'your race' : ''].filter(Boolean).join(' · '),
      act: { label: 'Start race', run: () => { G.hud.toggleMap(false); RC.quickStart(V); } } });
  }
  // (v1.6.8) Sonning House (sonning.js): yours, or for sale
  add({ id: 'sonning', cat: 'safe', icon: 'nice', x: ESTATE.gateX, z: ESTATE.gateZ, name: ESTATE.name, big: true, sub: G.estate?.owned ? 'Your house · the gate opens from your phone · garage for ten' : 'For sale · £' + ESTATE.price.toLocaleString('en-GB') + ' · gated, on the Thames',
    act: { label: 'Set route', run: () => { G.hud.toggleMap(false); G.hud.nav?.set?.({ x: ESTATE.gateX + 10, z: ESTATE.gateZ, name: ESTATE.name }); } } });
  add({id:'kiln-crown',cat:'casino',icon:'casino',...CASINO,big:true,sub:'Rose Kiln Lane · Reading South',act:{label:'Test casino floor',run:()=>{G.hud.toggleMap(false);G.casino.enter();}}});
  // (v0.98) the karting centres (karting.js): there and into a kart from here
  // (v1.7.16) Silverstone Circuit (circuit.js): its gate on Forest Road; the Grand Prix from here
  for (const k of G.circuit?.list() || []) add({ id: 'gp' + k.id, cat: 'races', icon: 'race', x: k.x, z: k.z, name: 'Silverstone Circuit', big: true,
    sub: ['Grand Prix circuit', (k.length / 1000).toFixed(2) + ' km a lap', k.laps + ' laps in F1 cars', '£' + k.prize.toLocaleString() + ' to win'].join(' · '),
    act: { label: 'Race the Grand Prix', run: () => { G.hud.toggleMap(false); G.circuit.quick(); } } });
  for (const k of G.karting?.list() || []) add({ id: 'kart' + k.id, cat: 'karting', icon: 'kart', x: k.x, z: k.z, name: 'Apex Karting · ' + k.name, big: true,
    sub: [k.indoor ? 'Indoor karting' : 'Outdoor circuit', k.town, Math.round(k.length) + ' m · ' + k.laps + ' laps', '£' + k.price + ' a session'].filter(Boolean).join(' · '),
    act: { label: 'Race karts', run: () => { G.hud.toggleMap(false); G.karting.quick(k.id); } } });
  const DR = G.droneRace;
  if (DR && G.net) for (const c of DR.list || []) {
    const best = (G.brothers?.me?.droneRaces || {})[c.id]?.best;
    add({ id: 'drone' + c.id, cat: 'drone', icon: 'drone', x: c.wp[0][0], z: c.wp[0][1], name: c.name,
      sub: [c.kind === 'circuit' ? c.laps + ' laps' : 'Sprint to ' + (c.to || 'the next town'), c.prize ? '£' + c.prize + ' prize' : '', best ? 'best ' + Math.floor(best / 60) + ':' + String((best % 60).toFixed(1)).padStart(4, '0') : ''].filter(Boolean).join(' · '),
      act: { label: 'Fly race', run: () => { const why = G.drone?.canDeploy?.(); if (why && why !== 'Already flying') { G.hud.toast(why); return; } G.hud.toggleMap(false); DR.start(c.id); } } });
  }
  // (v1.3.4) the car dealers (dealers.js): prestige showrooms, approved used, back-street lots
  for (const b of G.houseGarages?.blips?.() || []) add(b);
  for (const b of G.carOrders?.blips?.() || []) add(b);
  for (const b of G.trevor?.blips?.() || []) add(b);   // (v1.7.15: Trevor's container, or his van)   // (v1.7.14: the car you're after, or the lock-up it's going to)   // (v1.7.14: the house garages, once you've the GarageKey app)
  for (const d of G.dealers?.list() || []) add({ id: 'dealer' + d.id, cat: 'dealers', icon: { prestige: 'dealer', motors: 'dealer2', lot: 'dealer3' }[d.tier], x: d.x, z: d.z, name: d.name,
    sub: where(d.kind, d.street, d.area), big: d.tier === 'prestige' });
  for (const g of G.garage?.sites || []) add({ id: 'garage' + g.name, cat: 'garage', icon: 'garage', x: g.x, z: g.z, name: g.name, sub: 'Custom garage · paint, wheels, tuning', big: true });
  for (const a of G.atms?.atms || []) add({ id: 'atm' + a.id, cat: 'atm', icon: 'atm', x: a.x, z: a.z, name: 'Cash machine', sub: a.site?.name ? 'at ' + a.site.name : 'Cash machine' });
  if (G.fuel?.ready) for (const st of G.fuel.stations) add({ id: 'fuel' + (st.name || st.title) + st.x, cat: 'fuel', icon: 'fuel', x: st.x, z: st.z, name: st.title || st.name || 'Petrol station', sub: 'Petrol station · fuel, snacks' });
  // (v1.3.1) the trains and buses run, but their stations and stops aren't marked on the maps
  for (const l of G.fishing?.index || []) add({ id: 'lake' + (l.id ?? l.name), cat: 'fishing', icon: 'fish', x: l.peg1?.x ?? l.x, z: l.peg1?.z ?? l.z, name: l.name, sub: where('Fishing lake', l.place) });
  for (const y of COASTAL_YARDS) add({ id: 'port' + y.id, cat: 'port', icon: 'port', x: y.cx, z: y.cz, name: y.name, sub: 'Container port · the ship, the cranes and the container yard', big: true });
  for (const b of COASTAL_BEACHES) add({ id: 'beach' + b.name, cat: 'beaches', icon: 'beach', x: b.x, z: b.z, name: b.name, sub: 'Sandy beach', big: true });
  // (v1.6.6) the grow houses the drone's thermal camera has found, and the buyers (growHouses.js)
  for (const b of G.grow?.blips?.() || []) add(b);
  for (const b of G.buyableHomes?.blips?.() || []) add(b);
  for (const f of FARMS) add({ id: 'farm' + f[0], cat: 'farms', icon: 'farm', x: f[1], z: f[2], name: f[0] + ' Farm', sub: 'Farm · a backhoe in the yard' });
  return out;
}
// the blips that move, or come and go: your cars and the taxi you called (v1.3.4: not the police, shown on the
// minimap only when they're chasing you and close, nor the cash trucks: neither is tracked round the county)
export function liveBlips(G) {
  const out = [];
  for (const v of G.traffic?.list || []) {
    if (v.hidden) continue;
    const taxi = v === G.taxis?.job?.v, mine = v.owner || v.free || v.kerb;
    if (v.kind === 'police') continue;
    if (taxi) out.push({ id: 'v' + v.id, cat: 'vehicles', icon: 'car', x: v.x, z: v.z, name: v.kerb ? 'Your Kerb ride' : 'Your taxi', sub: v.plate || '', accent: '#1fa36a' });
    else if (mine) out.push({ id: 'v' + v.id, cat: 'vehicles', icon: 'car', x: v.x, z: v.z, name: v.owner ? v.owner + '’s car' : 'Your car', sub: v.def?.name || v.model || '' });
  }
  return out;
}

// keep icons from piling up: items (screen x, y, r, pri) most important first; one that would overlap one already
// kept is folded into it (kept.hid: how many it stands for). Returns the kept ones, in drawing order (least first).
export function declutter(items, gap = 0.82) {
  const kept = [], cell = 40, grid = new Map(), key = (i, j) => i * 100003 + j;
  items.sort((a, b) => b.pri - a.pri);
  for (const it of items) {
    const i = Math.floor(it.sx / cell), j = Math.floor(it.sy / cell); let hit = null;
    for (let di = -1; di <= 1 && !hit; di++) for (let dj = -1; dj <= 1 && !hit; dj++) for (const k of grid.get(key(i + di, j + dj)) || []) {
      if (Math.hypot(k.sx - it.sx, k.sy - it.sy) < (k.r + it.r) * gap) { hit = k; break; }
    }
    if (hit && !it.keep) { hit.hid = (hit.hid || 0) + 1; (hit.under ||= []).push(it); continue; }
    it.hid = 0; it.under = null; kept.push(it);
    const g = grid.get(key(i, j)); g ? g.push(it) : grid.set(key(i, j), [it]);
  }
  return kept.reverse();
}
// the view zoomed by f about the screen point (sx, sy): the world under it stays under it
export function zoomAbout(V, f, sx, sy, W, H, min = 0.018, max = 3) {
  const s = Math.max(min, Math.min(max, V.s * f)), wx = V.x + (sx - W / 2) / V.s, wz = V.z + (sy - H / 2) / V.s;
  return { x: wx - (sx - W / 2) / s, z: wz - (sy - H / 2) / s, s };
}
// what's under (sx, sy): the nearest drawn icon within its radius plus tol px (the more important wins a near tie)
export function pick(drawn, sx, sy, tol) {
  let best = null, bd = Infinity;
  for (const d of drawn) {
    const dist = Math.hypot(d.sx - sx, d.sy - sy), lim = d.r + tol; if (dist > lim) continue;
    const score = dist - d.pri * 0.04;
    if (score < bd) { bd = score; best = d; }
  }
  return best;
}
export { km as distanceText };
