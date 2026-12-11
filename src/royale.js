// (v1.7.22) Drop Zone: a last-squad-standing battle royale over one of the county's towns.
//
// Fifty go up in the drop plane, solo, in pairs or in fours (the other forty-nine, and your own squad, are
// soldiers run by the game). The plane crosses the town; you jump when you like (or are pushed out at the far side)
// and come down on the parachute (parachute.js). Everyone starts with a pistol and a knife and nothing else: every
// house and building you can go into has a loot crate inside its front door with a weapon in it (and now and then a
// med kit or a vest). Every gun has endless ammunition. A ring of static closes in on the town in stages; outside it
// you lose health, faster each stage. The last squad standing wins.
//
// The soldiers near you (within 150 m, a dozen at most) are real: the Shipment soldier (shipment.js makeBody),
// walking the streets, seeing you along a clear line, firing at you (wanted.hurt), shot and blown up by you
// (combat.js rayHit / shotByPlayer / blast, as Trevor's guards are). The rest of the field is played out on paper:
// they move about the town, pick up better guns over time, and fight whoever they meet; the kill feed says who.
//
// While it's on the streets are cleared (traffic and the people on the pavements are put away, as for a race), the
// police take no notice (wanted.js crime), the houses are empty (breakIns.js people) and health doesn't come back
// by itself (wanted.js health): a med kit does that. When it's over you're put back where you started, with your
// own guns and full health.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { BY_KEY } from './weaponsData.js';
import { confirmMissionBail, clearStaleRemand } from './missionBail.js';

const N = 50;                       // everyone in the match, you included
const R0 = 650;                     // the first ring's radius (m)
const PLANE_AGL = 420, PLANE_SPEED = 72, PLANE_OVER = 320;   // the drop plane: height over the town, speed, how far past the ring it starts and ends
const NEAR = 150, BODIES = 12;      // soldiers within this of you are real ones, this many at most
// the ring's stages: wait, then close over `shrink` seconds to `r` (of R0); damage a second outside it
const PHASES = [
  { wait: 75, shrink: 50, r: 0.6, dps: 1.5 },
  { wait: 55, shrink: 40, r: 0.34, dps: 3 },
  { wait: 45, shrink: 35, r: 0.17, dps: 5 },
  { wait: 35, shrink: 30, r: 0.075, dps: 8 },
  { wait: 25, shrink: 25, r: 0.015, dps: 12 },
  { wait: 20, shrink: 20, r: 0, dps: 18 },
];
export const MODES = { solo: { size: 1, name: 'Solo' }, duo: { size: 2, name: 'Duo' }, squad: { size: 4, name: 'Squad' } };
// what the soldiers carry: picked up as the match goes on (dmg a round, gap between rounds, rounds a burst)
const TIERS = [
  { key: 'pistol', dmg: 9, gap: 0.5, burst: 1, range: 45, acc: 0.42, snd: 'pistol', power: 1 },
  { key: 'smg', dmg: 7, gap: 0.09, burst: 5, range: 40, acc: 0.3, snd: 'uzi', power: 1.8 },
  { key: 'shotgun', dmg: 30, gap: 0.95, burst: 1, range: 16, acc: 0.6, snd: 'shotgun', power: 2.1 },
  { key: 'ak', dmg: 11, gap: 0.11, burst: 4, range: 80, acc: 0.3, snd: 'ak', power: 2.6 },
  { key: 'sniper', dmg: 46, gap: 1.7, burst: 1, range: 150, acc: 0.36, snd: 'sniper', power: 3 },
];
// in the crates: the weapons by how rare they are, and the kit
export const LOOT = [
  { k: 'heavy', w: 10, r: 0 }, { k: 'sawnoff', w: 9, r: 0 }, { k: 'uzi', w: 9, r: 0 },
  { k: 'smg', w: 7, r: 1 }, { k: 'shotgun', w: 7, r: 1 }, { k: 'grenade', w: 6, r: 1 },
  { k: 'ak', w: 5, r: 2 }, { k: 'carbine', w: 5, r: 2 }, { k: 'sticky', w: 4, r: 2 },
  { k: 'sniper', w: 3, r: 3 }, { k: 'rpg', w: 2, r: 4 },
];
export const RARITY = [['Common', '#c9d1d9'], ['Uncommon', '#5fd16b'], ['Rare', '#4aa3ff'], ['Epic', '#b06bff'], ['Legendary', '#ffb52e']];
const START_KIT = ['knife', 'pistol'];
// cars left about the town to drive (yours while you drive them; gone when the match is over)
const CAR_MODELS = ['hatch', 'saloon', 'estate', 'suv', 'van', 'hothatch', 'pickup', 'offroad', 'compact', 'sedan', 'wagon', 'hatch2', 'suv2', 'dirtbike', 'motorcycle'];
const CAR_PAINTS = [0x2b3a4a, 0x8a1c1c, 0xd9d9d9, 0x1d1d1d, 0x3f5e2b, 0x1f4f8f, 0xc9a227, 0x6b6b6b, 0x5a2d6e, 0xb85c1e];
const N_CARS = 18;
const NAMES = ['Rook', 'Kestrel', 'Havoc', 'Brick', 'Jinx', 'Sparrow', 'Tank', 'Moth', 'Diesel', 'Nomad', 'Rusty', 'Flint', 'Vex', 'Badger', 'Cobalt', 'Wren',
  'Gully', 'Pike', 'Mags', 'Bodge', 'Nettle', 'Ferret', 'Tallow', 'Dusk', 'Clay', 'Rivet', 'Smudge', 'Quill', 'Hollis', 'Moss', 'Grit', 'Sable', 'Tinker',
  'Juno', 'Banjo', 'Crumb', 'Fennel', 'Oaky', 'Pebble', 'Ruck', 'Scout', 'Thorn', 'Wick', 'Yarrow', 'Zed', 'Bramble', 'Cinder', 'Dodger', 'Ember', 'Fable'];
const ALLY_TINT = 0x9fc4ff;
const TEAM_TINTS = [0xd9a066, 0x9aa77c, 0xc77d7d, 0x8c8c8c, 0xb8a37a, 0x7d9c9a, 0xa58fb5, 0xc2b38e];
const ALLY_COL = '#58a6ff', ENEMY_COL = '#ff5a4a';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const pick = (A, r = Math.random) => A[Math.floor(r() * A.length)];
const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _w = new THREE.Vector3();
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// a small seeded random (the same crate holds the same thing however often its house is built)
export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
// what's in a crate: a weapon (rarer the luckier), and one time in two a med kit or a vest besides
export function crateLoot(seed) {
  const r = rng(seed * 2654435761 + 7), tot = LOOT.reduce((a, l) => a + l.w, 0);
  let x = r() * tot, w = LOOT[0];
  for (const l of LOOT) if ((x -= l.w) < 0) { w = l; break; }
  const out = [{ k: w.k, r: w.r }];
  const e = r(); if (e < 0.3) out.push({ k: 'medkit' }); else if (e < 0.5) out.push({ k: 'vest' });
  return out;
}
// the ring's stages laid out from the first centre: each next centre somewhere inside the last ring
export function planRing(cx, cz, r = Math.random) {
  const out = []; let x = cx, z = cz, rad = R0;
  for (const P of PHASES) {
    const nr = R0 * P.r, a = r() * Math.PI * 2, m = r() * Math.max(0, rad - nr) * 0.85;
    const nx = x + Math.cos(a) * m, nz = z + Math.sin(a) * m;
    out.push({ ...P, from: { x, z, r: rad }, to: { x: nx, z: nz, r: nr } });
    x = nx; z = nz; rad = nr;
  }
  return out;
}
// teams of `size` making up `n` in all; team 0 is yours
export function makeTeams(size, n = N) {
  const teams = []; for (let i = 0, t = 0; i < n; t++) { const k = Math.min(size, n - i); teams.push({ id: t, size: k, alive: k, place: 0 }); i += k; }
  return teams;
}

export class Royale {
  constructor(G) {
    this.G = G; this.active = false; this.state = null; this.mode = 'solo';
    this.bots = []; this.pool = new Map(); this.crates = new Map(); this.drops = new Map(); this._dropSeq = 1;
    if (typeof addEventListener === 'function') addEventListener('keydown', e => { if (this.active && (e.key === 'h' || e.key === 'H') && !e.repeat && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) this.heal(); });
  }
  // (save.js) a save in the middle of a match keeps where you were before it, with your own guns
  saveAs(b) { const S = this.saved; return S ? { ...b, x: S.x, y: S.y, z: S.z, heading: S.h, weapon: S.weapon, hp: 100, inside: S.inside, vehicle: null } : { ...b }; }
  stats() { const me = this.G.brothers?.me || (this._me ||= {}); return (me.royale ||= { played: 0, wins: 0, kills: 0, best: 0 }); }
  // ---------------------------------------------------------------- starting
  canStart() {
    const G = this.G, me = G.brothers.me;
    if (this.active) return 'A match is already on';
    if (G.wanted?.level > 0 || G.wanted?.hold) return 'Lose the police first';
    if (me.vehicle) return 'Get out of the vehicle first';
    if (G.racing?.race || G.shipment?.active || G.parachute?.state || G.drone?.active || G.heist?.active) return 'Finish what you’re doing first';
    if (!G.shipment?.loadSoldier) return 'Not ready yet';
    return null;
  }
  arenas() {
    const D = this.G.manifest?.districts || [];
    return D.filter(d => d.kind === 'district' || d.kind === 'suburb');
  }
  async start(mode = this.mode, arena = null, opts = {}) {
    const G = this.G, me = G.brothers.me;
    clearStaleRemand(G);
    const why = this.canStart();
    if (why) { G.hud?.toast?.(why, 2.5); return false; }
    this.mode = MODES[mode] ? mode : 'solo';
    try { await G.shipment.loadSoldier(); } catch (e) { G.hud?.toast?.('Drop Zone: couldn’t load the soldiers', 3); return false; }
    this.loadPlane();
    const A = this.arenas(), at = arena ? A.find(d => d.name === arena) : null, st0 = this.stats(), recent = st0.recent ||= [];
    // (somewhere different each time: not one of the last few towns)
    const fresh = A.filter(q => !recent.includes(q.name)), d0 = at || pick(fresh.length ? fresh : A.length ? A : [{ name: 'Woodley', x: -2365.8, z: -2133.1 }]);
    recent.push(d0.name); while (recent.length > Math.min(5, Math.max(0, A.length - 1))) recent.shift();
    // and the ring off the town's middle by a different amount each match
    const oa = Math.random() * Math.PI * 2, om = Math.random() * Math.min(260, (d0.r || 800) * 0.35);
    const d = { name: d0.name, x: d0.x + Math.cos(oa) * om, z: d0.z + Math.sin(oa) * om };
    const size = MODES[this.mode].size;
    // Preserve original county return point across Play Again restarts
    if (!opts.keepSaved || !this.saved) {
      this.saved = { x: me.x, y: me.y, z: me.z, h: me.heading, weapon: me.weapon || null, hp: me.hp ?? 100, inside: me.inside || null };
    }
    this.arena = { name: d.name, x: d.x, z: d.z };
    this.ring = planRing(d.x, d.z);
    this.zone = { x: d.x, z: d.z, r: R0, phase: -1, t: 0, dps: 0.5 };
    this.teams = makeTeams(size);
    this.me = { team: 0, kills: 0, alive: true, armour: 0, medkits: 0, owned: new Set(START_KIT), placed: 0, by: null };
    this.feed = []; this.opened = new Set(); this.t = 0; this.result = null;
    this.chutes = new Map();
    // the bots: the rest of your squad first, then everyone else
    this.bots = [];
    let id = 0;
    const names = [...NAMES].sort(() => Math.random() - 0.5);
    for (const T of this.teams) for (let k = 0; k < T.size; k++) {
      if (T.id === 0 && k === 0) continue;   // (you)
      this.bots.push({ id: id++, team: T.id, ally: T.id === 0, name: names[id % names.length], hp: 100, alive: true, dead: false, tier: 0, kills: 0,
        x: 0, z: 0, y: 0, heading: 0, air: true, airState: 'plane', jumpAt: 1e9, dropX: d.x, dropZ: d.z, chuteY: 160, fallV: 23, chuteV: 8.6, glideV: 11,
        goal: null, body: null, fireT: 0, burst: 0, firedT: 0, hitT: 0, react: 0, sees: false, sd: 1e9,
        target: null, thinkT: Math.random() * 0.3, crouch: false, speed: 0, stuck: 0, deadT: 0, armour: 0 });
    }
    // the plane's line: across the town through somewhere near its middle
    const a = Math.random() * Math.PI * 2, off = (Math.random() - 0.5) * R0 * 0.6, dx = Math.cos(a), dz = Math.sin(a);
    const cx = d.x - dz * off, cz = d.z + dx * off, L = R0 + PLANE_OVER;
    const gy = G.tiles.terrain?.(d.x, d.z) ?? G.tiles.ground?.(d.x, d.z) ?? 40;
    this.plane = { x0: cx - dx * L, z0: cz - dz * L, dx, dz, h: a, len: 2 * L, s: 0, y: gy + PLANE_AGL, x: cx - dx * L, z: cz - dz * L, jumped: false };
    // (v1.8.3) Every enemy squad actually jumps out of the plane along its flight path and parachutes down in real time!
    for (const T of this.teams) {
      if (T.id === 0) continue;
      const jumpFrac = 0.16 + Math.random() * 0.62; // jump while the plane crosses over the drop zone
      const jDist = jumpFrac * this.plane.len;
      const jx = this.plane.x0 + dx * jDist, jz = this.plane.z0 + dz * jDist;
      const jumpT = jDist / PLANE_SPEED;
      const side = (Math.random() < 0.5 ? -1 : 1) * (80 + Math.random() * 240);
      const fwd = (Math.random() - 0.3) * 160;
      let tx = jx - dz * side + dx * fwd, tz = jz + dx * side + dz * fwd;
      const dr = Math.hypot(tx - d.x, tz - d.z);
      if (dr > R0 * 0.84) { const k = (R0 * 0.84) / dr; tx = d.x + (tx - d.x) * k; tz = d.z + (tz - d.z) * k; }
      for (const b of this.bots) if (b.team === T.id) {
        b.jumpAt = Math.max(1.2, jumpT + (Math.random() - 0.5) * 1.4);
        b.x = jx; b.z = jz; b.y = this.plane.y - 4;
        b.dropX = tx + (Math.random() - 0.5) * 32;
        b.dropZ = tz + (Math.random() - 0.5) * 32;
        b.chuteY = gy + 115 + Math.random() * 45;
        b.fallV = 21 + Math.random() * 5;
        b.chuteV = 7.8 + Math.random() * 1.8;
        b.glideV = 9.5 + Math.random() * 4.5;
      }
    }
    // the world stood down (and a few cars left about the town to use)
    if (!this.cleared) this.clearStreets();
    this.planCars();
    if (G.phone?.open) G.phone.toggle(false);
    me.inside = null; me.hp = 100; me.swimming = false;
    // Position over the arena immediately so tiles stream in smoothly during the 5-second preload!
    me.x = this.plane.x0; me.z = this.plane.z0; me.y = this.plane.y - 6; me.heading = this.plane.h;
    G.wanted.hold = { kind: 'match', t: 0 };
    this.active = true;
    const preloadSec = opts.preload ?? 5.0;
    this.preloadMax = preloadSec;
    this.preloadT = preloadSec;
    this.state = preloadSec > 0 ? 'preload' : 'plane';
    this.loadout(true);
    this.buildHud(); this.buildZone();
    if (this.hud?.preload) {
      this.hud.preload.hidden = this.state !== 'preload';
      this.hud.preloadArena.textContent = `${d.name} · ${MODES[this.mode].name}`;
    }
    const st = this.stats(); st.played++;
    if (this.state === 'plane') {
      G.hud?.banner?.(`Drop Zone · ${MODES[this.mode].name} · ${d.name}`, 'pursuit', 4);
      G.hud?.toast?.('Jump when you like: Jump, or the JUMP button. Watch for enemy parachutes!', 5);
    }
    G.events?.emit?.('royaleStart', { mode: this.mode, arena: d.name });
    return true;
  }
  clearStreets() {
    const G = this.G, C = this.cleared = { hidden: [], peds: [] };
    G.traffic.hold = true; G.peds.hold = true; G.peds.noCross = true;
    for (const o of G.traffic.list) if (!o.hidden && !o.player) { o.hidden = true; o.raceHidden = true; C.hidden.push(o); }
    const PL = G.peds.list; for (let i = PL.length - 1; i >= 0; i--) { C.peds.push(PL[i]); PL.splice(i, 1); }
    for (const c of [...(G.emergency?.calls || [])]) G.emergency.end?.(c, true);
  }
  // spots by the kerb across the town for the cars, each put there once you're near enough for its street to be in
  planCars() {
    const G = this.G, net = G.net, A = this.arena, out = []; this.cars = out;
    if (!net?.nearest) return;
    for (let i = 0; i < 80 && out.length < N_CARS; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R0 * 0.92, x = A.x + Math.cos(a) * r, z = A.z + Math.sin(a) * r;
      const n = net.nearest(x, z, 140, e => (net.flags[e] & 16) && !/motorway|trunk/.test(net.classes[net.cls[e]])); if (!n) continue;
      const side = Math.random() < 0.5 ? 1 : -1, w = net.width[n.e] / 2, o = Math.max(0.8, w - 1.1);
      const px = n.x + n.dz * side * o, pz = n.z - n.dx * side * o;
      if (out.some(c => Math.hypot(c.x - px, c.z - pz) < 45)) continue;
      out.push({ x: px, z: pz, h: Math.atan2(n.dz, n.dx) + (side < 0 ? Math.PI : 0), model: pick(CAR_MODELS), paint: pick(CAR_PAINTS), v: null, id: 'br-car-' + i + '-' + (Date.now() % 1e6) });
    }
  }
  placeCars() {
    const G = this.G, me = G.brothers.me, T = G.tiles;
    for (const c of this.cars || []) {
      if (c.v || c.gone || Math.hypot(c.x - me.x, c.z - me.z) > 280 || T.terrain?.(c.x, c.z) == null) continue;
      const y = T.ground?.(c.x, c.z, (T.terrain(c.x, c.z) ?? 0) + 2) ?? T.terrain(c.x, c.z);
      const v = G.traffic.add({ id: c.id, kind: 'parked', model: c.model, paint: c.paint, x: c.x, y, z: c.z, heading: c.h, parked: true, noSave: true });
      if (v) { v.brCar = true; c.v = v; } else c.gone = true;
    }
  }
  clearCars() {
    const G = this.G, me = G.brothers.me;
    for (const c of this.cars || []) {
      const v = c.v; if (!v || v.dead) continue;
      if (G.traffic.byId.get(me.vehicle) === v) { v.player = false; me.vehicle = null; }
      if (G.traffic.byId.has(v.id)) G.traffic.remove(v);
    }
    this.cars = [];
  }
  restoreStreets() {
    const G = this.G, C = this.cleared; if (!C) return;
    for (const o of C.hidden) if (!o.dead) { o.hidden = false; o.raceHidden = false; }
    for (const p of C.peds) if (!p.gone && !G.peds.list.includes(p)) G.peds.list.push(p);
    G.traffic.hold = false; G.peds.hold = false; G.peds.noCross = false;
    this.cleared = null;
  }
  // ---------------------------------------------------------------- your guns
  owns(key) { return !this.active || !key || this.me.owned.has(key); }
  loadout(first) {
    const G = this.G, C = G.combat;
    G.hud?.buildWheel?.();
    if (first) C?.select?.('pistol');
    this.drawLoad();
  }
  give(item) {
    const G = this.G, me = G.brothers.me, M = this.me;
    if (item.k === 'medkit') { M.medkits++; G.hud?.toast?.(`Med kit (${M.medkits}): H or the + button to use it`, 2.5); this.drawLoad(); return 'a med kit'; }
    if (item.k === 'vest') { M.armour = 60; G.hud?.toast?.('Vest on: it takes the next 60 damage', 2.5); this.drawLoad(); return 'a vest'; }
    const w = BY_KEY[item.k]; if (!w) return null;
    const had = M.owned.has(item.k); M.owned.add(item.k);
    G.hud?.buildWheel?.(); G.combat?.select?.(item.k); this.drawLoad();
    return (had ? 'another ' : '') + w.name + ' (' + RARITY[item.r ?? 0][0] + ')';
  }
  heal() {
    const G = this.G, me = G.brothers.me, M = this.me;
    if (!this.active || !M.alive || !M.medkits || (me.hp ?? 100) >= 100) return;
    M.medkits--; me.hp = Math.min(100, (me.hp ?? 100) + 60);
    G.audio?.tap?.('tile', 0.2, 2.2); G.hud?.toast?.(`Patched up: ${Math.round(me.hp)} health`, 1.8); this.drawLoad();
  }
  // (wanted.js hurt) the vest takes it first
  absorb(dmg) {
    const M = this.me; if (!M?.armour) return dmg;
    const t = Math.min(M.armour, dmg); M.armour -= t; if (M.armour <= 0) { M.armour = 0; this.G.hud?.toast?.('Your vest’s done', 1.6); }
    this._loadT = 0; return dmg - t;
  }
  // ---------------------------------------------------------------- the crates in the houses
  lootable(s) { return s && !s.razed && !s.prison && s.kind !== 'casino' && s.kind !== 'estate' && !s.brothersHome && this.inArena(s.dx ?? s.o?.[0], s.dz ?? s.o?.[1]); }
  inArena(x, z) { const A = this.arena; return A && x != null && Math.hypot(x - A.x, z - A.z) < R0 + 60; }
  // (v1.7.23) the crate's in one of the rooms (a bedroom first, else a living room, dining room, kitchen...), never in
  // the hall, on a landing or in a corridor: on clear floor near a wall, off the stairs and out of the doorways
  crateSpot(b) {
    const s = b.site, P = b.plan, I = this.G.interiors, h = Math.atan2(s.ax[1], s.ax[0]);
    const R = rng(((typeof s.id === 'number' ? s.id : [...String(s.id)].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)) >>> 0) * 7 + 3);
    const NO = /^(hall|landing|corridor|stair|lobby|porch|bath|wc|toilet|lift|concourse|cell|holding|vault|entrance|foyer)/;
    const rank = r => /^(bed|study|bedsit)/.test(r.name) ? 3 : /^(living|lounge|dining|kitchen|office|sitting|family|games|den)/.test(r.name) ? 2 : 1;
    const rooms = [];
    for (const lv of P.levels || []) for (const r of lv.rooms) if (!NO.test(r.name) && !NO.test(r.kind || '') && r.x1 - r.x0 >= 1.7 && r.y1 - r.y0 >= 1.7) rooms.push(r);
    rooms.sort((p, q) => rank(q) - rank(p) || R() - 0.5);
    const top = rooms.length ? rank(rooms[0]) : 0;
    const best = rooms.filter(r => rank(r) === top), rest = rooms.filter(r => rank(r) !== top);
    const pickFrom = best.length ? best[Math.floor(R() * best.length)] : null;
    for (const r of pickFrom ? [pickFrom, ...best.filter(q => q !== pickFrom), ...rest] : rest) {
      const lv = P.levels[r.lv], fh = lv.h, gaps = [];
      for (const w of lv.walls) for (const o of w.open) if (o.bot < 0.3) { const m = (o.a + o.b) / 2; gaps.push(w.o === 'h' ? [m, w.c] : [w.c, m]); }
      const spots = [];
      for (let y = r.y0 + 0.45; y <= r.y1 - 0.45; y += 0.25) for (let x = r.x0 + 0.5; x <= r.x1 - 0.5; x += 0.25) {
        const edge = Math.min(x - r.x0, r.x1 - x, y - r.y0, r.y1 - y); if (edge > 0.85) continue;   // against a wall
        if (gaps.some(([gx, gy]) => Math.hypot(x - gx, y - gy) < 1.25)) continue;
        if ((P.stairs || []).some(st => (st.lv === r.lv || st.lv + 1 === r.lv) && x > st.x0 - 0.7 && x < st.x1 + 0.7 && y > st.y0 - 0.9 && y < st.y1 + 0.9)) continue;
        const [cx, cy] = P.collide(x, y, 0.55, fh + 0.05); if (Math.hypot(cx - x, cy - y) > 0.01) continue;
        spots.push([x, y]);
      }
      if (!spots.length) continue;
      const [lx, ly] = spots[Math.floor(R() * spots.length)], [x, z] = I.toWorld(s, lx, ly);
      return { x, z, y: b.floor0 + fh, h, room: r.name };
    }
    const ex = P.exit?.x ?? s.doorX ?? s.W / 2, ey = (P.exit?.y ?? 0.75) + 1.05, [x, z] = I.toWorld(s, ex, ey);
    return { x, z, y: b.floor0, h, room: 'hall' };
  }
  crateMesh() {
    const g = new THREE.Group();
    const M = this._crateMat ||= {
      box: new THREE.MeshStandardNodeMaterial({ color: 0x3d4a2f, roughness: 0.72, metalness: 0.15 }),
      band: new THREE.MeshStandardNodeMaterial({ color: 0x1b1f17, roughness: 0.5, metalness: 0.45 }),
      glow: new THREE.MeshBasicNodeMaterial({ color: 0xffd04a, transparent: true, opacity: 0.9 }),
      halo: new THREE.MeshBasicNodeMaterial({ color: 0xffe47a, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
    };
    const box = new THREE.Mesh(this._crateGeo ||= new THREE.BoxGeometry(0.8, 0.46, 0.5), M.box); box.position.y = 0.23; g.add(box);
    for (const x of [-0.3, 0.3]) { const b = new THREE.Mesh(this._bandGeo ||= new THREE.BoxGeometry(0.06, 0.48, 0.52), M.band); b.position.set(x, 0.23, 0); g.add(b); }
    const lid = new THREE.Mesh(this._lidGeo ||= new THREE.BoxGeometry(0.66, 0.03, 0.36), M.glow); lid.position.y = 0.48; g.add(lid); g.userData.glow = lid;
    // (v1.7.26) glowing animated loot halo + beacon ring for clear visibility in rooms
    const halo = new THREE.Mesh(this._haloGeo ||= new THREE.RingGeometry(0.45, 0.68, 24), M.halo);
    halo.rotation.x = -Math.PI / 2; halo.position.y = 0.03; g.add(halo); g.userData.halo = halo;
    const beacon = new THREE.Mesh(this._beaconGeo ||= new THREE.OctahedronGeometry(0.11, 0), M.glow);
    beacon.position.y = 0.78; g.add(beacon); g.userData.beacon = beacon;
    return g;
  }
  syncCrates(dt) {
    const G = this.G, I = G.interiors; if (!I?.built) return;
    for (const b of I.built.values()) {
      const s = b.site; if (this.crates.has(s.id) || this.opened.has(s.id) || !this.lootable(s)) continue;
      const p = this.crateSpot(b), m = this.crateMesh(); m.position.set(p.x, p.y, p.z); m.rotation.y = -p.h; G.scene.add(m);
      this.crates.set(s.id, { m, p, b, s });
    }
    const t = G.time || 0, pulse = 0.58 + 0.38 * Math.sin(t * 5.2), bob = 0.76 + 0.09 * Math.sin(t * 3.4);
    for (const [id, c] of this.crates) {
      const live = I.built.get(id) === c.b;
      c.m.visible = live && !this.opened.has(id);
      if (c.m.userData.glow) c.m.userData.glow.material.opacity = pulse;
      if (c.m.userData.halo) { c.m.userData.halo.material.opacity = 0.25 + 0.3 * Math.sin(t * 4); c.m.userData.halo.rotation.z = t * 1.1; }
      if (c.m.userData.beacon) { c.m.userData.beacon.position.y = bob; c.m.userData.beacon.rotation.y = t * 2.2; }
    }
  }
  // (interiors.js) inside a building: the crate at your feet
  promptIn(IN, me) {
    if (!this.active || !this.me?.alive) return null;
    const c = this.crates.get(IN.site.id); if (!c || this.opened.has(IN.site.id)) return null;
    if (Math.hypot(me.x - c.p.x, me.z - c.p.z) > 1.5 || Math.abs(me.y - c.p.y) > 1.2) return null;
    return { text: 'Open the loot crate', act: 'royaleLoot', site: IN.site };
  }
  act(p) {
    if (p?.act !== 'royaleLoot' || !this.active) return false;
    const id = p.site.id; if (this.opened.has(id)) return true;
    this.opened.add(id);
    const c = this.crates.get(id); if (c) c.m.visible = false;
    const got = crateLoot(typeof id === 'number' ? id : [...String(id)].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7)).map(i => this.give(i)).filter(Boolean);
    const G = this.G; G.audio?.play?.('Car_Trunk_Open', G.brothers.me.x, G.brothers.me.y + 1, G.brothers.me.z, 0.2);
    G.hud?.banner?.('Found ' + got.join(' and '), 'clear', 3);
    return true;
  }
  // ---------------------------------------------------------------- the plane
  loadPlane() {
    if (this.planeM || this._planeLoading) return; this._planeLoading = true;
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load('props/airliner.glb', g => {
      const m = g.scene; m.visible = false;
      // a drab transport: the airliner's shape in olive, no airline's paint
      const mat = new THREE.MeshStandardNodeMaterial({ color: 0x55603f, roughness: 0.7, metalness: 0.2 });
      m.traverse(n => { if (n.isMesh) { n.material = mat; n.frustumCulled = false; n.castShadow = false; } });
      this.planeM = m; this.G.scene.add(m);
    }, undefined, () => { this._planeLoading = false; });
  }
  planeStep(dt) {
    const G = this.G, P = this.plane, me = G.brothers.me;
    P.s += PLANE_SPEED * dt; P.x = P.x0 + P.dx * P.s; P.z = P.z0 + P.dz * P.s;
    if (this.planeM) { const m = this.planeM; m.visible = P.s < P.len + 900; m.position.set(P.x, P.y, P.z); m.rotation.set(0, -P.h + Math.PI, 0); }
    if (P.s > P.len + 1200 && this.planeM) this.planeM.visible = false;
    if (this.state !== 'plane') return;
    me.x = P.x; me.z = P.z; me.y = P.y - 6; me.heading = P.h;
    const over = Math.hypot(P.x - this.arena.x, P.z - this.arena.z) < R0 + 80;
    if (this.hud) this.hud.jump.hidden = !over;
    if (over && (G.input?.consume?.('jump') || G.input?.consume?.('use') || this._jumpReq)) this.jump();
    else if (P.s >= P.len - 40) this.jump();
    this._jumpReq = false;
  }
  jump() {
    const G = this.G, P = this.plane, me = G.brothers.me;
    if (this.state !== 'plane') return;
    this.state = 'drop'; G.wanted.hold = null; if (this.hud) this.hud.jump.hidden = true;
    const p = new THREE.Vector3(P.x - P.dx * 18, P.y - 4, P.z - P.dz * 18), v = new THREE.Vector3(P.dx * 24, -2, P.dz * 24);
    G.parachute?.start?.(p, v, P.h, 'plane');
    G.hud?.toast?.('Steer with the stick. Watch the sky for enemy parachutes!', 3.5);
    // your squad visibly jumps right out of the plane beside you and deploys blue parachutes
    let k = 0;
    for (const b of this.bots) if (b.ally && b.alive) {
      const a = (k++ / 3) * Math.PI * 2 + 0.6;
      b.air = true; b.airState = 'skydive'; b.followDrop = true;
      b.x = P.x - P.dx * 16 + Math.cos(a) * 6;
      b.z = P.z - P.dz * 16 + Math.sin(a) * 6;
      b.y = P.y - 4 - k * 1.5;
      b.dropX = b.x + P.dx * 40 + Math.cos(a) * 14;
      b.dropZ = b.z + P.dz * 40 + Math.sin(a) * 14;
      b.chuteY = (G.tiles.terrain?.(b.x, b.z) ?? 40) + 125;
      b.heading = P.h;
    }
  }
  // the view from the open ramp: behind and above the plane (and smooth aerial overview during 5s preload)
  view() {
    if ((this.state !== 'plane' && this.state !== 'preload') || !this.plane) return;
    const G = this.G, P = this.plane, B = G.brothers, a = B.actor[B.active], cam = G.camera;
    if (a) a.visible = false;
    const yaw = B.cam?.yaw ?? P.h, pitch = clamp(B.cam?.pitch ?? 0.3, -0.2, 1.1);
    const dist = 95, cx = P.x - Math.cos(yaw + Math.PI) * dist * Math.cos(pitch), cz = P.z - Math.sin(yaw + Math.PI) * dist * Math.cos(pitch);
    cam.position.set(cx, P.y + 18 + Math.sin(pitch) * dist * 0.6, cz);
    cam.lookAt(P.x, P.y, P.z);
  }
  // ---------------------------------------------------------------- the ring
  buildZone() {
    if (this.wall) return;
    const geo = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true);
    const mat = new THREE.MeshBasicNodeMaterial({ color: 0x7a5cff, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, fog: false });
    this.wall = new THREE.Mesh(geo, mat); this.wall.frustumCulled = false; this.wall.renderOrder = 5;
    this.G.scene.add(this.wall);
  }
  zoneStep(dt) {
    const Z = this.zone; Z.t += dt;
    if (Z.phase < 0) { if (this.state === 'live' || this.t > (this.plane.len / PLANE_SPEED) + 10) { Z.phase = 0; Z.t = 0; this.announce(0); } }
    else if (Z.phase < this.ring.length) {
      const P = this.ring[Z.phase];
      Z.dps = P.dps;
      if (Z.t > P.wait && Z.t - dt <= P.wait) this.G.hud?.banner?.(this.outside(this.G.brothers.me.x, this.G.brothers.me.z) || this.toSafe(this.G.brothers.me.x, this.G.brothers.me.z).d > 0 ? 'The ring is closing: get inside the white circle' : 'The ring is closing', 'pursuit', 3);
      if (Z.t > P.wait) {
        const f = clamp((Z.t - P.wait) / P.shrink, 0, 1);
        Z.x = P.from.x + (P.to.x - P.from.x) * f; Z.z = P.from.z + (P.to.z - P.from.z) * f; Z.r = P.from.r + (P.to.r - P.from.r) * f;
        if (f >= 1) { Z.phase++; Z.t = 0; if (Z.phase < this.ring.length) this.announce(Z.phase); }
      }
    }
    if (this.wall) { const gy = this.G.tiles.terrain?.(Z.x, Z.z) ?? this.plane.y - PLANE_AGL; this.wall.position.set(Z.x, gy + 150, Z.z); this.wall.scale.set(Math.max(0.5, Z.r), 520, Math.max(0.5, Z.r)); this.wall.material.opacity = 0.16 + 0.06 * Math.sin(this.G.time * 2); }
  }
  announce(k) {
    const P = this.ring[k]; if (!P) return;
    this.G.hud?.banner?.(k === 0 ? `The ring closes in ${P.wait} s` : `Ring ${k + 1}: closing in ${P.wait} s`, 'pursuit', 3);
  }
  nextRing() { const Z = this.zone; return Z.phase >= 0 && Z.phase < this.ring.length ? this.ring[Z.phase].to : { x: Z.x, z: Z.z, r: Z.r }; }
  outside(x, z) { const Z = this.zone; return Z.phase >= 0 && Math.hypot(x - Z.x, z - Z.z) > Z.r; }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    if (!this.active || !dt) return;
    const G = this.G, me = G.brothers.me;
    // (v1.8.3) Smooth 5-second preload countdown before the plane run begins so arena tiles & GPU settle with zero lag
    if (this.state === 'preload') {
      this.preloadT = Math.max(0, this.preloadT - dt);
      me.x = this.plane.x0; me.z = this.plane.z0; me.y = this.plane.y - 6; me.heading = this.plane.h;
      if (this.planeM) { this.planeM.visible = true; this.planeM.position.set(this.plane.x0, this.plane.y, this.plane.z0); this.planeM.rotation.set(0, -this.plane.h + Math.PI, 0); }
      if (this.hud?.preload) {
        this.hud.preload.hidden = false;
        this.hud.preloadCount.textContent = String(Math.max(1, Math.ceil(this.preloadT)));
        const pct = Math.round((1 - this.preloadT / Math.max(0.1, this.preloadMax || 5)) * 100);
        this.hud.preloadBar.style.width = `${clamp(pct, 0, 100)}%`;
      }
      if (this.preloadT <= 0) {
        this.state = 'plane';
        if (this.hud?.preload) this.hud.preload.hidden = true;
        G.hud?.banner?.(`Drop Zone · ${MODES[this.mode].name} · ${this.arena.name}`, 'pursuit', 4);
        G.hud?.toast?.('Jump when you like: Jump, or the JUMP button. Watch for enemy parachutes!', 5);
      }
      return;
    }
    this.t += dt;
    this.planeStep(dt);
    this.zoneStep(dt);
    if (this.state === 'drop' && !G.parachute?.state && this.me.alive) this.landed();
    // you, outside the ring
    if (this.me.alive && (this.state === 'live' || this.state === 'drop')) {
      const out = this.outside(me.x, me.z);
      if (out) { me.hp = Math.max(0, (me.hp ?? 100) - this.zone.dps * dt); G.wanted.lastHurt = G.time; if (me.hp <= 0) G.wanted.wasted('the static'); }
      if (this.hud) this.hud.static.style.opacity = out ? 0.55 + 0.15 * Math.sin(G.time * 6) : 0;
      // a med kit by itself when you're low and nobody's hit you for a few seconds
      if (this.me.medkits && (me.hp ?? 100) < 35 && G.time - (G.wanted.lastHurt || 0) > 4) this.heal();
    }
    this.botsStep(dt);
    this.vehicleHitsStep(dt);
    this.syncCrates(dt);
    this.syncDrops(dt);
    if ((this._carT = (this._carT || 0) - dt) <= 0) { this._carT = 1; this.placeCars(); }
    this.hudStep(dt);
    // the end
    if (this.state !== 'over') {
      const alive = this.teams.filter(T => T.alive > 0);
      if (alive.length <= 1) this.finish(alive[0]?.id === 0);
    } else if ((this.overT += dt) > 0.5 && !this.result?.shown) this.showResult();
  }
  landed() {
    const G = this.G, me = G.brothers.me;
    this.state = 'live';
    // Allies still gliding steer to touch down right near you
    let k = 0;
    for (const b of this.bots) if (b.ally && b.alive && b.air) {
      const a = (k++ / 3) * Math.PI * 2 + 0.5;
      b.dropX = me.x + Math.cos(a) * 6; b.dropZ = me.z + Math.sin(a) * 6;
      b.followDrop = false;
    }
    G.hud?.toast?.('Down. Find a house: there’s a crate inside every door', 3);
  }
  // (v1.8.3) Lightweight 3D WebGPU parachute canopy + diver visual for airborne Drop Zone bots
  makeChuteMesh(b) {
    const g = new THREE.Group();
    const tint = b.ally ? 0x3b8eff : TEAM_TINTS[b.team % TEAM_TINTS.length];
    const canopyMat = new THREE.MeshStandardNodeMaterial({ color: tint, roughness: 0.72, metalness: 0.05, side: THREE.DoubleSide });
    const lineMat = new THREE.MeshBasicNodeMaterial({ color: 0xdddddd });
    const diverMat = new THREE.MeshStandardNodeMaterial({ color: 0x22262c, roughness: 0.8 });
    const canopy = new THREE.Mesh(this._chuteDomeGeo ||= new THREE.SphereGeometry(2.6, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.48), canopyMat);
    canopy.scale.set(1.35, 0.7, 0.9);
    canopy.position.y = 4.4;
    g.add(canopy);
    const rigGeo = this._chuteLineGeo ||= new THREE.CylinderGeometry(0.018, 0.018, 3.6, 4);
    for (const [lx, lz] of [[-1.6, -0.7], [1.6, -0.7], [-1.6, 0.7], [1.6, 0.7]]) {
      const ln = new THREE.Mesh(rigGeo, lineMat);
      ln.position.set(lx * 0.45, 2.5, lz * 0.45);
      ln.rotation.z = lx > 0 ? -0.35 : 0.35;
      ln.rotation.x = lz > 0 ? 0.18 : -0.18;
      g.add(ln);
    }
    const diver = new THREE.Mesh(this._chuteDiverGeo ||= new THREE.CapsuleGeometry(0.28, 1.15, 4, 6), diverMat);
    diver.position.y = 0.7;
    g.add(diver);
    g.userData = { canopy, diver };
    this.G.scene?.add?.(g);
    return g;
  }
  removeChute(b) {
    const m = this.chutes?.get(b.id);
    if (!m) return;
    this.G.scene?.remove?.(m);
    this.chutes.delete(b.id);
  }
  // ---------------------------------------------------------------- the others
  botsStep(dt) {
    const G = this.G, me = G.brothers.me, T = G.tiles, P = this.plane;
    const cam = G.camera?.position || me;
    // (v1.8.3) Real-time plane jump, skydive, parachute deployment, and visible canopies for all bots!
    for (const b of this.bots) {
      if (!b.alive || !b.air) continue;
      if (b.airState === 'plane') {
        if (!b.ally && P && this.t >= b.jumpAt) {
          b.airState = 'skydive';
          // Jump from the plane's exact current world position
          b.x = P.x + (Math.random() - 0.5) * 6;
          b.z = P.z + (Math.random() - 0.5) * 6;
          b.y = P.y - 4;
          b.heading = Math.atan2(b.dropZ - b.z, b.dropX - b.x);
        } else {
          continue;
        }
      }
      // Follow player horizontally while allies are skydiving alongside you
      if (b.ally && b.followDrop && me) {
        const a = (b.id * 2.1);
        b.dropX = me.x + Math.cos(a) * 10;
        b.dropZ = me.z + Math.sin(a) * 10;
      }
      const gy = T.ground?.(b.x, b.z, (T.terrain?.(b.x, b.z) ?? 40) + 2) ?? T.terrain?.(b.x, b.z) ?? 40;
      if (b.airState === 'skydive' && b.y <= Math.max(gy + 95, b.chuteY)) b.airState = 'chute';
      const vDrop = b.airState === 'chute' ? b.chuteV : b.fallV;
      const vHoriz = b.airState === 'chute' ? b.glideV : b.glideV * 1.25;
      b.y -= vDrop * dt;
      const dx = b.dropX - b.x, dz = b.dropZ - b.z, dd = Math.hypot(dx, dz);
      if (dd > 1.5) {
        const step = Math.min(dd, vHoriz * dt);
        b.x += (dx / dd) * step;
        b.z += (dz / dd) * step;
        b.heading = Math.atan2(dz, dx);
      }
      // Touchdown!
      if (b.y <= gy + 0.2) {
        b.y = gy; b.air = false; b.airState = 'ground'; b.followDrop = false;
        this.removeChute(b);
        continue;
      }
      // Render visible 3D parachute/diver within 950 m of camera so player sees enemies dropping across the sky
      const distCam = Math.hypot(b.x - cam.x, b.z - cam.z);
      if (distCam < 950) {
        let cm = this.chutes.get(b.id);
        if (!cm) { cm = this.makeChuteMesh(b); this.chutes.set(b.id, cm); }
        cm.visible = true;
        cm.position.set(b.x, b.y, b.z);
        const sway = b.airState === 'chute' ? Math.sin((G.time || 0) * 1.7 + b.id) * 0.14 : 0;
        cm.rotation.set(sway * 0.5, -b.heading + Math.PI * 0.5, sway);
        const open = b.airState === 'chute';
        if (cm.userData.canopy) {
          cm.userData.canopy.visible = open;
          cm.userData.canopy.scale.set(1.35, 0.7, 0.9);
        }
        // Show rigging lines only when canopy is deployed
        for (let ci = 1; ci < cm.children.length - 1; ci++) cm.children[ci].visible = open;
      } else {
        this.removeChute(b);
      }
    }
    // which are real: the nearest within NEAR, and your squad
    if ((this._pickT = (this._pickT || 0) - dt) <= 0) {
      this._pickT = 0.5;
      const near = this.bots.filter(b => !b.air && (b.alive || b.body) && Math.hypot(b.x - me.x, b.z - me.z) < (b.body ? NEAR + 20 : NEAR))
        .sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z)).slice(0, BODIES);
      const want = new Set(near);
      for (const b of this.bots) if (b.body && (!want.has(b) || (b.dead && b.deadT > 25))) this.unbody(b);
      let made = 0;
      for (const b of near) if (!b.body && b.alive && made < 2) { this.embody(b); made++; }
    }
    // a second at a time, the rest of the field played out on paper
    if ((this._simT = (this._simT || 0) - dt) <= 0) { this._simT = 1; this.paper(1); }
    for (const b of this.bots) if (b.body) this.botStep(b, dt);
  }
  embody(b) {
    const G = this.G, T = G.tiles, tint = b.ally ? ALLY_TINT : TEAM_TINTS[b.team % TEAM_TINTS.length];
    const L = this.pool.get(tint); let body = L?.pop();
    if (!body) { body = G.shipment.makeBody(-1, tint); if (b.ally) this.tagBody(body); }
    else G.scene.add(body.root);
    body.root.visible = true; b.body = body; body.cur = null; b.animAt = -9;
    // on the street, not in a wall or a river
    let y = T.ground?.(b.x, b.z, (T.terrain?.(b.x, b.z) ?? b.y) + 1.5);
    if (!this.clear(b.x, b.z)) for (let r = 2; r < 60; r += 3) { let ok = false; for (let a = 0; a < 12; a++) { const x = b.x + Math.cos(a * 0.5236) * r, z = b.z + Math.sin(a * 0.5236) * r; if (this.clear(x, z)) { b.x = x; b.z = z; ok = true; break; } } if (ok) break; }
    y = T.ground?.(b.x, b.z, (T.terrain?.(b.x, b.z) ?? b.y) + 1.5);
    b.y = y ?? T.terrain?.(b.x, b.z) ?? b.y;
    G.shipment.play(b, 'idle', 0);
    this.pose(b);
  }
  tagBody(body) {
    const t = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.G.shipment.tagTex(), color: ALLY_COL, depthTest: false, transparent: true }));
    t.scale.set(0.35, 0.35, 1); t.position.y = 2.05; t.renderOrder = 10; body.root.add(t); body.tag = t;
  }
  unbody(b) {
    const B = b.body; if (!B) return;
    this.G.scene.remove(B.root); B.mixer.stopAllAction(); B.cur = null;
    if (B.gunFree) this.G.shipment.holster?.(b);
    const tint = b.ally ? ALLY_TINT : TEAM_TINTS[b.team % TEAM_TINTS.length];
    const L = this.pool.get(tint) || []; L.push(B); this.pool.set(tint, L);
    b.body = null;
  }
  clear(x, z) {
    const T = this.G.tiles;
    if (T.bodyClear && !T.bodyClear(x, z, 0.5)) return false;
    const g = T.ground?.(x, z, (T.terrain?.(x, z) ?? 0) + 1.5), w = T.waterLevel?.(x, z);
    return !(w != null && g != null && w > g + 0.3);
  }
  pose(b) {
    const R = b.body.root;
    R.position.set(b.x, b.y - (b.crouch ? 0.0 : 0), b.z); R.rotation.set(0, Math.atan2(Math.cos(b.heading), Math.sin(b.heading)), 0);
  }
  // (v1.8.3) Exact solid-wall line of sight: every building wall, interior wall, and terrain hill blocks sight & bullets!
  sight(ax, ay, az, bx, by, bz) {
    const T = this.G.tiles;
    if (T?.rayBlocked) return !T.rayBlocked(ax, ay, az, bx, by, bz);
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz);
    for (let t = 0.35; t < L - 0.35; t += 0.65) {
      const x = ax + dx / L * t, y = ay + dy / L * t, z = az + dz / L * t;
      if (T?.insideBuilding?.(x, z, y)) return false;
      const g = T?.terrain?.(x, z); if (g != null && y < g + 0.08) return false;
    }
    return true;
  }
  // the player as the soldiers see him
  player() {
    const G = this.G, me = G.brothers.me, P = this._P ||= {};
    P.x = me.x; P.z = me.z; P.y = me.y; P.crouch = !!G.parkour?.crouch; P.speed = G.brothers.speedNow || 0; P.moving = P.speed > 1.2;
    P.alive = this.me.alive && this.state === 'live' && !G.parachute?.state; P.inside = !!G.interiors?.at?.(me); P.team = 0;
    return P;
  }
  // the nearest enemy a soldier can see: you or another of them
  look(b) {
    const P = this.player(); let best = null, bd = 1e9;
    const W = TIERS[b.tier], range = Math.max(55, W.range * 1.2);
    if (!b.ally && P.alive && !P.inside) {
      const d = Math.hypot(P.x - b.x, P.z - b.z);
      if (d < range * (P.crouch ? 0.7 : 1) && this.sight(b.x, b.y + 1.6, b.z, P.x, P.y + (P.crouch ? 0.9 : 1.4), P.z)) { best = P; bd = d; }
    }
    for (const o of this.bots) {
      if (o === b || !o.body || !o.alive || o.team === b.team) continue;
      const d = Math.hypot(o.x - b.x, o.z - b.z); if (d >= bd || d > range) continue;
      if (this.sight(b.x, b.y + 1.6, b.z, o.x, o.y + 1.4, o.z)) { best = o; bd = d; }
    }
    b.sd = bd; return best;
  }
  botStep(b, dt) {
    const G = this.G, Sh = G.shipment, me = G.brothers.me;
    b.body.mixer.update(dt);
    if (b.dead) { b.deadT += dt; return; }
    // Never let a bot remain trapped inside a building footprint once its tile streams in
    if (!this.clear(b.x, b.z)) {
      for (let r = 1.5; r <= 30; r += 2.5) {
        let moved = false;
        for (let a = 0; a < 8; a++) {
          const nx = b.x + Math.cos(a * 0.785) * r, nz = b.z + Math.sin(a * 0.785) * r;
          if (this.clear(nx, nz)) { b.x = nx; b.z = nz; b.y = G.tiles.ground?.(nx, nz, b.y + 1.5) ?? b.y; moved = true; break; }
        }
        if (moved) break;
      }
    }
    b.hitT = Math.max(0, b.hitT - dt); b.firedT = Math.max(0, b.firedT - dt);
    if ((b.thinkT -= dt) <= 0) { b.thinkT = 0.25; const t = this.look(b); if (t && t !== b.target) { b.target = t; b.react = 0.35 + Math.random() * 0.4; } else if (!t) b.target = null; }
    let sp = 0, tx = null, tz = null, run = false;
    const tg = b.target;
    if (tg) {
      const d = b.sd, W = TIERS[b.tier];
      b.heading += clamp(wrap(Math.atan2(tg.z - b.z, tg.x - b.x) - b.heading), -8 * dt, 8 * dt);
      if ((b.react -= dt) <= 0 && (b.fireT -= dt) <= 0) {
        if (b.burst <= 0) b.burst = W.burst + Math.floor(Math.random() * 2);
        this.fire(b, tg); b.burst--; b.fireT = b.burst > 0 ? W.gap : W.gap + 0.45 + Math.random() * 0.7;
      }
      b.crouch = d > 25 && (b.id % 3 === 0);
      if (d > W.range * 0.85) { tx = tg.x; tz = tg.z; run = true; b.crouch = false; }
    } else {
      b.crouch = false;
      // your squad keeps with you; the others roam the town, and make for the ring when it closes
      if (b.ally) {
        const d = Math.hypot(me.x - b.x, me.z - b.z);
        if (d > 7) { const a = b.id * 1.7; tx = me.x + Math.cos(a) * 4; tz = me.z + Math.sin(a) * 4; run = d > 14; }
      } else {
        if (!b.goal || Math.hypot(b.goal.x - b.x, b.goal.z - b.z) < 3 || this.outside(b.goal.x, b.goal.z)) b.goal = this.goalFor(b);
        tx = b.goal.x; tz = b.goal.z; run = this.outside(b.x, b.z);
      }
    }
    if (tx != null) sp = this.walk(b, tx, tz, run ? 4.3 : 1.9, dt, !tg);
    b.speed = sp;
    Sh.anim(b, sp, b.crouch);
    this.pose(b);
  }
  goalFor(b) {
    const N = this.nextRing(), a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * Math.max(10, N.r * 0.8);
    return { x: N.x + Math.cos(a) * r, z: N.z + Math.sin(a) * r };
  }
  // a step towards (tx, tz), round anything in the way
  walk(b, tx, tz, sp, dt, turn) {
    const T = this.G.tiles, dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz); if (d < 0.5) return 0;
    let h = Math.atan2(dz, dx), step = Math.min(d, sp * dt), ok = false;
    for (const off of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 2.8, -2.8]) {
      const hh = h + off * (b.id % 2 ? 1 : -1), nx = b.x + Math.cos(hh) * step, nz = b.z + Math.sin(hh) * step;
      const g = T.ground?.(nx, nz, b.y + 1.0);
      if (g == null || g > b.y + 0.7 || !this.clear(nx, nz)) continue;
      b.x = nx; b.z = nz; b.y = g; h = hh; ok = true; break;
    }
    if (!ok) { if ((b.stuck += dt) > 1.5) { b.stuck = 0; b.goal = null; } return 0; }
    b.stuck = 0;
    if (turn) b.heading += clamp(wrap(h - b.heading), -6 * dt, 6 * dt);
    return sp;
  }
  // a soldier fires at you or another of them — ALWAYS re-verifies solid-wall sightline before firing!
  fire(b, tg) {
    const G = this.G, W = TIERS[b.tier], me = G.brothers.me, isMe = tg === this._P;
    if (isMe && G.interiors?.at?.(me)) { b.target = null; return; }
    const Rf = b.body?.rifle; let o;
    if (Rf) { Rf.updateWorldMatrix(true, false); o = _o.set(0, 0, 0.345).applyMatrix4(Rf.matrixWorld); } else o = _o.set(b.x, b.y + 1.4, b.z);
    const ty = isMe ? me.y + (tg.crouch ? 0.8 : 1.2) : tg.y + 1.2, d = Math.hypot(tg.x - b.x, tg.z - b.z);
    // Solid-wall check on every single bullet: never shoot through a building, garden wall, or hill!
    if (!this.sight(o.x, o.y, o.z, tg.x, ty, tg.z)) { b.target = null; return; }
    let p = clamp(W.acc * (1.15 - d / W.range), 0.04, 0.6) * (isMe && tg.moving ? 0.7 : 1) * (isMe && tg.crouch ? 0.85 : 1);
    const hit = Math.random() < p, miss = hit ? 0 : 0.6 + Math.random() * 1.4, ma = Math.random() * Math.PI * 2;
    _d.set(tg.x + Math.cos(ma) * miss - o.x, ty + (hit ? 0 : (Math.random() - 0.3) * 0.8) - o.y, tg.z + Math.sin(ma) * miss - o.z);
    const L = _d.length(); _d.divideScalar(L || 1);
    // Bright tracer streak & crisp muzzle flash so you immediately see where shots come from
    G.combat?.fx?.tracer?.(o, _d, L + (hit ? 0 : 6));
    G.combat?.fx?.flash?.(o, _d, 0.34);
    const cam = G.camera?.position; if (cam && Math.hypot(o.x - cam.x, o.z - cam.z) < 300) G.combat?.sample?.(W.snd, o.x, o.y, o.z, 0.75, 0.97 + Math.random() * 0.06);
    b.firedT = 1.5;
    if (!hit) return;
    const dmg = W.dmg * (Math.random() < 0.08 ? 2 : 1) * (0.85 + Math.random() * 0.3);
    if (isMe) { this.me.lastBy = b; G.wanted?.hurt?.(dmg, o.x, o.z, b.name); }
    else this.damage(tg, dmg, false, b);
  }
  // ---------------------------------------------------------------- on paper
  paper(dt) {
    const B = this.bots, me = this.G.brothers.me;
    for (const b of B) {
      if (!b.alive || b.air) continue;
      if (this.outside(b.x, b.z)) { b.hp -= this.zone.dps * dt; if (b.hp <= 0) { this.kill(b, null, false); continue; } }
      if (b.body) continue;
      // better guns as they go through the houses
      if (b.tier < TIERS.length - 1 && Math.random() < 0.012 * dt * (b.tier + 1 < 3 ? 2 : 1)) b.tier++;
      // about the town (and back inside the ring)
      if (b.ally) { b.x += (me.x - b.x) * 0.3; b.z += (me.z - b.z) * 0.3; continue; }
      if (!b.goal || Math.hypot(b.goal.x - b.x, b.goal.z - b.z) < 5 || this.outside(b.goal.x, b.goal.z)) b.goal = this.goalFor(b);
      const dx = b.goal.x - b.x, dz = b.goal.z - b.z, d = Math.hypot(dx, dz), sp = this.outside(b.x, b.z) ? 4.2 : 2.2;
      if (d > 0.1) { const s = Math.min(d, sp * dt); b.x += dx / d * s; b.z += dz / d * s; }
    }
    // fights between those who meet out of your sight
    for (const b of B) {
      if (!b.alive || b.air || b.body) continue;
      for (const o of B) {
        if (o === b || !o.alive || o.air || o.team === b.team || o.body) continue;
        const d = Math.hypot(o.x - b.x, o.z - b.z); if (d > 55 || Math.random() > 0.12 * dt) continue;
        const pb = TIERS[b.tier].power * (0.4 + b.hp / 100) * Math.random(), po = TIERS[o.tier].power * (0.4 + o.hp / 100) * Math.random();
        const [w, l] = pb >= po ? [b, o] : [o, b];
        l.hp -= 45 + Math.random() * 70; w.hp -= Math.random() * 35;
        if (l.hp <= 0) this.kill(l, w, Math.random() < 0.25);
        if (w.hp <= 0) this.kill(w, l, false);
        break;
      }
    }
  }
  // ---------------------------------------------------------------- hits
  targets() { return this.active ? this.bots.filter(b => b.body && !b.ally && !b.dead) : null; }
  rayHit(o, d, maxT, seg) {
    if (!this.active) return null;
    let best = null, bt = maxT;
    for (const b of this.bots) {
      if (!b.body || b.dead || b.ally) continue;
      const dx = b.x - o.x, dz = b.z - o.z; if (dx * dx + dz * dz > (bt + 1) ** 2) continue;
      const k = b.crouch ? 0.72 : 1, gy = b.y;
      const body = seg(o, d, _a.set(b.x, gy + 0.25, b.z), _b.set(b.x, gy + 1.3 * k, b.z), 0.28);
      const head = seg(o, d, _a.set(b.x, gy + 1.48 * k, b.z), _b.set(b.x, gy + 1.66 * k, b.z), 0.13);
      const hf = head != null && (body == null || head < body), t = hf ? head : body;
      if (t != null && t < bt) { bt = t; best = { t, s: b, head: hf }; }
    }
    return best;
  }
  shotByPlayer(b, w, head, p, d) {
    if (b.dead) return;
    this.G.combat.fx.puff(p, _w.set(-d.x * 0.6, 0.3, -d.z * 0.6), [0.42, 0.02, 0.02], 0.85, 0.05, 0.32, 0.55);
    this.damage(b, (w.damage || 30) * (head ? (w.headMult || 2.5) : 1), head, 'me');
  }
  blast(pos, radius, dmg) {
    if (!this.active) return;
    for (const b of this.bots) { if (!b.alive || b.air || b.ally) continue; const dd = Math.hypot(b.x - pos.x, b.y + 1 - pos.y, b.z - pos.z); if (dd < radius) this.damage(b, dmg * (1 - dd / radius) * 1.1 + 25, false, 'me'); }
  }
  damage(b, dmg, head, by) {
    const G = this.G;
    if (b.armour) { const t = Math.min(b.armour, dmg); b.armour -= t; dmg -= t; }
    b.hp -= dmg; b.hitT = 0.35;
    if (by === 'me') { const C = G.combat; C.hitMarkerT = 0.22; C.hitMarkerCrit = head || b.hp <= 0; G.audio?.tap?.('tile', head || b.hp <= 0 ? 0.24 : 0.15, head ? 2.6 : 1.9); }
    if (b.hp <= 0) { this.kill(b, by, head); return; }
    if (by === 'me' && b.body) { b.target = this.player(); b.react = 0.2; }
    if (b.body && Math.random() < 0.5) G.shipment.play(b, 'hit', 0.05, true);
  }
  // (v1.8.2) Vehicle roadkill: running over enemy soldiers in Drop Zone kills or knocks them down cleanly
  vehicleHitsStep(dt) {
    if (!this.active || this.state !== 'live') return;
    const G = this.G, list = G.traffic?.list;
    if (!list?.length) return;
    const myCar = G.brothers?.vehicleOf?.(G.brothers?.me) || null;
    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      if (!v || v.dead || v.hidden) continue;
      const vx = v.ph?.vx ?? Math.cos(v.heading || 0) * (v.v || 0);
      const vz = v.ph?.vz ?? Math.sin(v.heading || 0) * (v.v || 0);
      const sp = Math.hypot(vx, vz);
      if (sp < 2.2) continue;
      const fx = Math.cos(v.heading || 0), fz = Math.sin(v.heading || 0);
      const rx = -fz, rz = fx;
      const hx = ((v.def?.L || 4.4) * 0.5) + 0.6;
      const hz = ((v.def?.W || 1.9) * 0.5) + 0.5;
      const byMe = v === myCar || (myCar && v.id != null && v.id === myCar.id) || !!v.player;
      for (const b of this.bots) {
        if (!b.alive || b.dead || b.air) continue;
        if (b.ally && byMe) continue;
        const dx = b.x - v.x, dz = b.z - v.z;
        if (dx * dx + dz * dz > (hx + 1.5) ** 2) continue;
        if (Math.abs((v.y || 0) - (b.y || 0)) > 2.6) continue;
        const lx = dx * fx + dz * fz;
        const lz = dx * rx + dz * rz;
        if (Math.abs(lx) > hx || Math.abs(lz) > hz) continue;
        // Solid hit! Push soldier out of the bonnet and apply lethal/heavy impact damage
        const push = Math.min(3.5, 0.9 + sp * 0.16);
        const dirX = vx / sp, dirZ = vz / sp;
        b.x += dirX * push;
        b.z += dirZ * push;
        if (b.body) this.pose(b);
        G.combat?.fx?.puff?.(_a.set(b.x, (b.y || 0) + 0.9, b.z), _w.set(dirX * 1.4, 0.8, dirZ * 1.4), [0.45, 0.02, 0.02], 1.0, 0.08, 0.45, 0.65);
        G.audio?.play?.('crash', b.x, (b.y || 0) + 0.8, b.z, Math.min(0.65, 0.25 + sp * 0.03));
        if (byMe) G.haptics?.rumble?.(0.5, 0.35, 130);
        const dmg = sp >= 5.5 ? 500 : sp * 20;
        b._roadkill = true;
        this.damage(b, dmg, false, byMe ? 'me' : null);
      }
    }
  }
  // (v1.8.2) Fallen soldiers drop their weapons & supplies on the ground as glowing pickups
  dropWeapon(b) {
    const G = this.G;
    if (!b || b.air) return null;
    const me = G.brothers?.me;
    if (!b.body && me && Math.hypot(b.x - me.x, b.z - me.z) > 130) return null;
    const tierKey = TIERS[Math.min(TIERS.length - 1, b.tier || 0)]?.key || 'pistol';
    const fallbackPool = ['uzi', 'smg', 'shotgun', 'ak', 'carbine', 'heavy', 'sniper'];
    const key = tierKey === 'pistol' ? fallbackPool[(b.id * 7 + 3) % fallbackPool.length] : tierKey;
    const lootMeta = LOOT.find(l => l.k === key) || { k: key, r: Math.min(4, (b.tier || 0) + 1) };
    const rarity = RARITY[lootMeta.r] || RARITY[1];
    const extra = (b.id % 3 === 0) ? 'medkit' : (b.id % 3 === 1) ? 'vest' : null;

    const g = new THREE.Group();
    const colHex = parseInt(rarity[1].replace('#', ''), 16);
    const ringMat = new THREE.MeshBasicNodeMaterial({ color: colHex, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    const gunMat = new THREE.MeshStandardNodeMaterial({ color: 0x262a30, roughness: 0.4, metalness: 0.65 });
    const glowMat = new THREE.MeshBasicNodeMaterial({ color: colHex, transparent: true, opacity: 0.9 });
    const ring = new THREE.Mesh(this._dropRingGeo ||= new THREE.RingGeometry(0.32, 0.52, 20), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
    const gunBody = new THREE.Mesh(this._dropGunGeo ||= new THREE.BoxGeometry(0.68, 0.14, 0.12), gunMat);
    gunBody.position.y = 0.42; g.add(gunBody);
    const accent = new THREE.Mesh(this._dropGemGeo ||= new THREE.BoxGeometry(0.45, 0.05, 0.14), glowMat);
    accent.position.y = 0.46; g.add(accent);
    g.userData = { ring, gunBody, accent };
    const gy = G.tiles?.ground?.(b.x, b.z, (b.y || 0) + 1.5) ?? b.y ?? 0;
    g.position.set(b.x, gy, b.z);
    G.scene?.add?.(g);

    const id = this._dropSeq++;
    const drop = { id, x: b.x, y: gy, z: b.z, key, r: lootMeta.r, extra, m: g, t: 0 };
    this.drops.set(id, drop);
    return drop;
  }
  syncDrops(dt) {
    if (!this.drops.size) return;
    const G = this.G, me = G.brothers?.me, t = G.time || 0;
    const onFoot = me && !me.vehicle && this.me?.alive;
    for (const [id, d] of this.drops) {
      d.t += dt;
      if (d.m) {
        const bob = 0.42 + 0.08 * Math.sin(t * 3.8 + id);
        if (d.m.userData.gunBody) { d.m.userData.gunBody.position.y = bob; d.m.userData.gunBody.rotation.y = t * 2.1 + id; }
        if (d.m.userData.accent) { d.m.userData.accent.position.y = bob + 0.05; d.m.userData.accent.rotation.y = t * 2.1 + id; }
        if (d.m.userData.ring) d.m.userData.ring.material.opacity = 0.45 + 0.35 * Math.sin(t * 4.5 + id);
      }
      if (onFoot && Math.hypot(me.x - d.x, me.z - d.z) < 1.85 && Math.abs((me.y || 0) - d.y) < 2.2) {
        const got = [];
        const g1 = this.give({ k: d.key, r: d.r }); if (g1) got.push(g1);
        if (d.extra) { const g2 = this.give({ k: d.extra }); if (g2) got.push(g2); }
        G.scene?.remove?.(d.m);
        this.drops.delete(id);
        G.audio?.tap?.('tile', 0.22, 1.8);
        if (got.length) G.hud?.toast?.('Picked up ' + got.join(' & '), 2.5);
      } else if (d.t > 120) {
        G.scene?.remove?.(d.m);
        this.drops.delete(id);
      }
    }
  }
  kill(b, by, head) {
    const G = this.G; if (!b.alive) return;
    b.alive = false; b.dead = true; b.hp = 0; b.deadT = 0; b.target = null;
    if (b.body) G.shipment.play(b, Math.random() < 0.5 ? 'death' : 'death_back', 0.12, true);
    const T = this.teams[b.team]; T.alive--;
    const byMe = by === 'me', killer = byMe ? 'You' : by?.name || null;
    const roadkill = !!b._roadkill; b._roadkill = false;
    if (byMe) { this.me.kills++; this.stats().kills++; G.hud?.toast?.(`${roadkill ? 'Roadkill! You ran over ' : head ? 'Headshot! You eliminated ' : 'You eliminated '}${b.name}`, 2); }
    else if (by && by.kills != null) by.kills++;
    this.log(killer ? `${killer} ${roadkill ? '🚗' : head ? '⌖' : '›'} ${b.name}` : `${b.name} was taken by the static`, byMe ? 'me' : b.ally ? 'ally' : null);
    this.dropWeapon(b);
    if (T.alive <= 0) this.teamOut(T);
  }
  teamOut(T) {
    T.place = this.teams.filter(q => q.alive > 0).length + 1;
    if (T.id !== 0 && this.mode !== 'solo') this.log(`Squad ${T.id + 1} is out (#${T.place})`, null);
  }
  // (wanted.js wasted) you're down
  playerDied(by) {
    const G = this.G, me = G.brothers.me, M = this.me; if (!M.alive) return true;
    M.alive = false; M.by = by;
    G.wanted.hold = { kind: 'match', t: 0 };
    G.falls?.reset?.(); G.falls?.start?.('dead', M.lastBy?.x ?? me.x + 1, M.lastBy?.z ?? me.z);
    G.hud?.bigText?.('ELIMINATED', 'wasted');
    const T = this.teams[0]; T.alive--;
    this.log(`${M.lastBy?.name && by === M.lastBy.name ? M.lastBy.name + ' › ' : ''}You${by === 'the static' ? ' were taken by the static' : ''}`, 'me');
    if (M.lastBy?.kills != null && by === M.lastBy.name) M.lastBy.kills++;
    if (T.alive <= 0) { this.teamOut(T); this.finish(false); }
    else { G.hud?.toast?.('Your squad fights on without you…', 3); this.fastForward(); }
    return true;
  }
  // you're out but your squad isn't: the rest of it played out on paper
  fastForward() {
    for (const b of this.bots) if (b.body) this.unbody(b);
    for (let i = 0; i < 3000; i++) {
      this.t += 1; this.zoneStep(1);
      for (const b of this.bots) if (b.alive && b.air && this.t > b.landAt) b.air = false;
      for (const b of this.bots) if (b.ally && b.alive && b.air) b.air = false;
      this.paperAll(1);
      if (this.teams.filter(T => T.alive > 0).length <= 1) break;
    }
    const alive = this.teams.filter(T => T.alive > 0);
    this.finish(alive[0]?.id === 0);
  }
  paperAll(dt) {
    // (with you gone: your squad roams like everyone else)
    for (const b of this.bots) if (b.ally) b.ally = false, b._wasAlly = true;
    this.paper(dt);
    for (const b of this.bots) if (b._wasAlly) b.ally = true, b._wasAlly = false;
  }
  finish(won) {
    if (this.state === 'over') return;
    const G = this.G, T0 = this.teams[0];
    if (won) T0.place = 1;
    else if (!T0.place) T0.place = this.teams.filter(q => q.alive > 0).length + 1;
    this.state = 'over'; this.overT = 0;
    const st = this.stats(); if (won) st.wins++; st.best = st.best ? Math.min(st.best, T0.place) : T0.place;
    this.result = { won, place: T0.place, teams: this.teams.length, kills: this.me.kills, shown: false, squadKills: this.me.kills + this.bots.filter(b => b.team === 0).reduce((a, b) => a + b.kills, 0) };
    if (won) G.hud?.bigText?.(this.mode === 'solo' ? 'LAST ONE STANDING' : 'LAST SQUAD STANDING', 'busted');
    G.wanted.hold = { kind: 'match', t: 0 };
    G.save?.now?.();
  }
  showResult() {
    const R = this.result, H = this.hud; if (!R || !H) return; R.shown = true;
    const M = MODES[this.mode];
    H.end.innerHTML = `<div class="rhCard"><small>Drop Zone · ${esc(M.name)} · ${esc(this.arena.name)}</small>
      <h2>${R.won ? (this.mode === 'solo' ? 'Last one standing' : 'Last squad standing') : 'Eliminated'}</h2>
      <b class="rhPlace">#${R.place}<span> of ${R.teams}${this.mode === 'solo' ? '' : ' squads'}</span></b>
      <p>${R.kills} kill${R.kills === 1 ? '' : 's'}${this.mode === 'solo' ? '' : ` · squad ${R.squadKills}`} · ${mmss(this.t)} survived</p>
      <div class="rhBtns"><button data-r="again">Play again</button><button data-r="leave">Back to the county</button></div></div>`;
    H.end.hidden = false; H.el.classList.add('over');
  }
  // ---------------------------------------------------------------- the end
  end(restarting = false) {
    if (!this.active) return;
    const G = this.G, me = G.brothers.me, S = this.saved;
    for (const b of this.bots) {
      if (b.body) this.unbody(b);
      this.removeChute(b);
    }
    if (this.chutes) { for (const m of this.chutes.values()) G.scene?.remove?.(m); this.chutes.clear(); }
    for (const L of this.pool.values()) for (const B of L) { G.scene.remove(B.root); B.root.traverse?.(n => { if (n.isSprite) n.material.dispose(); }); }
    this.pool.clear(); this.bots = [];
    this.clearCars();
    for (const c of this.crates.values()) G.scene.remove(c.m);
    this.crates.clear();
    for (const d of this.drops.values()) G.scene.remove(d.m);
    this.drops.clear();
    if (this.wall) { G.scene.remove(this.wall); this.wall.geometry.dispose(); this.wall.material.dispose(); this.wall = null; }
    if (this.planeM) this.planeM.visible = false;
    G.parachute?.cancel?.();
    G.falls?.reset?.();
    this.active = false; this.state = null;
    G.wanted.hold = null; G.wanted.lastHurt = -99;
    me.hp = 100; me.inside = null; me.swimming = false;
    if (this.hud) { this.hud.el.remove(); this.hud = null; }
    if (restarting) {
      // Skip teleporting back to county and restoring/re-hiding all traffic & peds -> eliminates Play Again lag spike!
      return;
    }
    this.restoreStreets();
    G.hud?.buildWheel?.();
    G.combat?.select?.(S?.weapon || null);
    // back where you were (at the door, if you were indoors): not the nearest road a teleport puts you on
    if (S) {
      let x = S.x, z = S.z; const site = S.inside != null ? (G.interiors?.byId?.get(S.inside) || G.interiors?.auto?.resolve?.(S.inside)) : null;
      if (site) { x = site.dx ?? x; z = site.dz ?? z; }
      me.x = x; me.z = z; me.y = 0; me.heading = S.h; if (G.brothers.cam) G.brothers.cam.yaw = S.h + Math.PI; G._needGround = true;
      G.hud?.fade?.(G.districtName?.(x, z) || '');
    }
    G.events?.emit?.('royaleEnd', this.result || {});
  }
  // ---------------------------------------------------------------- the screen
  log(t, cls) { this.feed.unshift({ t, cls, at: this.t }); this.feed.length = Math.min(this.feed.length, 5); this._feedDirty = true; }
  buildHud() {
    if (this.hud) this.hud.el.remove();
    const el = document.createElement('div'); el.id = 'royaleHud';
    el.innerHTML = `<div class="rhStatic"></div><div class="rhTop"><div class="rhAlive"><b>50</b><span>alive</span></div><div class="rhKills"><b>0</b><span>kills</span></div><div class="rhZone"></div></div>
      <div class="rhSafe"><i class="rhArrow">&#10148;</i><div><b></b><span></span></div></div><div class="rhFeed"></div><div class="rhTeam"></div><div class="rhLoad"></div><button class="rhHeal" hidden>+</button><button class="rhJump" hidden>JUMP</button>
      <div class="rhPreload" hidden><div class="rhCard"><small>DROP ZONE · PRELOADING ARENA</small><h2 class="rhPreArena">Preparing drop…</h2><b class="rhPreCount">5</b><div class="rhPreTrack"><i class="rhPreBar"></i></div><p>Streaming terrain &amp; boarding the drop plane…</p></div></div>
      <div class="rhEnd" hidden></div>`;
    document.body.append(el);
    const q = s => el.querySelector(s);
    this.hud = { el, alive: q('.rhAlive b'), kills: q('.rhKills b'), zone: q('.rhZone'), feed: q('.rhFeed'), team: q('.rhTeam'), load: q('.rhLoad'), heal: q('.rhHeal'), jump: q('.rhJump'), end: q('.rhEnd'), static: q('.rhStatic'), safe: q('.rhSafe'), safeB: q('.rhSafe b'), safeS: q('.rhSafe span'), arrow: q('.rhArrow'), preload: q('.rhPreload'), preloadArena: q('.rhPreArena'), preloadCount: q('.rhPreCount'), preloadBar: q('.rhPreBar') };
    const stop = e => { e.preventDefault(); e.stopPropagation(); };
    this.hud.jump.addEventListener('pointerdown', e => { stop(e); this._jumpReq = true; });
    this.hud.heal.addEventListener('pointerdown', e => { stop(e); this.heal(); });
    this.hud.end.addEventListener('pointerdown', e => {
      const r = e.target.closest('button')?.dataset.r; if (!r) return; stop(e);
      const mode = this.mode, arena = null;
      if (r === 'again') {
        this.end(true);
        setTimeout(() => this.start(mode, arena, { preload: 5.0, keepSaved: true }), 120);
      } else {
        this.end(false);
      }
    });
  }
  drawLoad() {
    const H = this.hud; if (!H) return;
    const M = this.me, cur = this.G.brothers.me.weapon;
    H.load.innerHTML = [...M.owned].map(k => { const w = BY_KEY[k], r = LOOT.find(l => l.k === k)?.r ?? 0; return `<i class="${k === cur ? 'on' : ''}" style="--rc:${RARITY[r][1]}">${esc(w?.name || k)}</i>`; }).join('')
      + (M.armour ? `<i class="vest">Vest ${Math.ceil(M.armour)}</i>` : '') + (M.medkits ? `<i class="med">Med kit ×${M.medkits}</i>` : '');
    H.heal.hidden = !M.medkits; H.heal.textContent = '+' + (M.medkits > 1 ? M.medkits : '');
    this._loadW = cur;
  }
  hudStep(dt) {
    const H = this.hud; if (!H) return;
    if ((this._hudT = (this._hudT || 0) - dt) > 0 && !this._feedDirty) return;
    this._hudT = 0.2;
    const G = this.G, Z = this.zone, alive = this.bots.filter(b => b.alive).length + (this.me.alive ? 1 : 0);
    H.alive.textContent = alive; H.kills.textContent = this.me.kills;
    let z = '';
    if (this.state === 'plane') z = 'Over the drop zone: jump when you like';
    else if (Z.phase < 0) z = 'The ring forms soon';
    else if (Z.phase < this.ring.length) { const P = this.ring[Z.phase]; z = Z.t < P.wait ? `Ring closes in ${mmss(P.wait - Z.t)}` : `Ring closing · ${mmss(P.wait + P.shrink - Z.t)}`; }
    else z = 'Final ring';
    const me = G.brothers.me, out = this.state !== 'plane' && this.outside(me.x, me.z);
    if (out) { const dz = Math.hypot(me.x - Z.x, me.z - Z.z) - Z.r; z += ` · OUTSIDE THE RING ${Math.round(dz)} m`; }
    H.zone.textContent = z; H.zone.classList.toggle('out', out);
    // (v1.7.23) in or out, plainly, under the minimap: how far to the safe zone and which way (as the minimap turns)
    if (this.state === 'plane' || Z.phase < 0 && this.state !== 'live') { H.safe.className = 'rhSafe plane'; H.safeB.textContent = 'Safe zone marked white'; H.safeS.textContent = 'on the map'; H.arrow.style.visibility = 'hidden'; }
    else {
      const S = this.toSafe(me.x, me.z), safe = S.d <= 0, cls = out ? 'out' : safe ? 'in' : 'warn';
      H.safe.className = 'rhSafe ' + cls;
      H.safeB.textContent = out ? 'Outside the ring' : safe ? 'In the safe zone' : 'Outside the next ring';
      H.safeS.textContent = safe ? (Z.phase < this.ring.length ? 'Stay inside the white circle' : 'Final ring') : `${Math.round(S.d)} m to safety` + (out ? ` · -${Math.round(Z.dps || 1)} hp/s` : '');
      H.arrow.style.visibility = safe ? 'hidden' : 'visible';
      if (!safe) H.arrow.style.transform = `rotate(${(Math.atan2(S.uz, S.ux) + (G.hud?._miniRot || 0)) * 180 / Math.PI}deg)`;
    }
    if (this._feedDirty) { this._feedDirty = false; H.feed.innerHTML = this.feed.map(f => `<div class="${f.cls || ''}">${esc(f.t)}</div>`).join(''); }
    if (this.mode !== 'solo') H.team.innerHTML = `<div class="me"><span>You</span><em style="width:${this.me.alive ? Math.max(0, me.hp ?? 100) : 0}%"></em></div>` + this.bots.filter(b => b.ally).map(b => `<div class="${b.alive ? '' : 'down'}"><span>${esc(b.name)}</span><em style="width:${b.alive ? Math.max(0, b.hp) : 0}%"></em></div>`).join('');
    if (this._loadW !== me.weapon || this._loadT === 0) { this._loadT = 1; this.drawLoad(); }
  }
  // (hud.js drawMini) the ring and the next one, your squad, and anyone firing near you
  // (v1.7.23) the minimap pulls out in a match so the ring's on it: the whole drop zone from the plane and under the
  // parachute, a quarter of a kilometre round you on the ground (more in a car); null when there's no match (hud.js)
  miniScale(S, me) {
    if (!this.active) return null;
    const R = S / 2, air = this.state === 'plane' || this.G.parachute?.active || me.y - (this.G.tiles.terrain?.(me.x, me.z) ?? me.y) > 25;
    if (air) { const A = this.arena; return R / (Math.round(clamp(Math.hypot(me.x - A.x, me.z - A.z) + R0 * 0.75, 500, 1500) / 150) * 150); }
    return R / (me.vehicle ? 340 : 250);
  }
  // the safe zone (the next ring) as a direction and a distance from you: 0 when you're in it
  toSafe(x, z) {
    const N = this.nextRing(), dx = N.x - x, dz = N.z - z, d = Math.hypot(dx, dz);
    return { N, d: Math.max(0, d - N.r), ux: d > 0.01 ? dx / d : 0, uz: d > 0.01 ? dz / d : 0 };
  }
  // (hud.js drawMini) the ring and the next one, the static outside it shaded, the way to the safe zone, your squad,
  // and anyone firing near you; drawn in the world's metres
  drawMini(c, me, scale, reach = 250) {
    if (!this.active) return;
    const Z = this.zone, px = 1 / scale, big = reach * 3;
    const cur = Z.phase >= 0 ? { x: Z.x, z: Z.z, r: Math.max(1, Z.r) } : { x: this.arena.x, z: this.arena.z, r: R0 };
    // outside the ring: the static, shaded
    c.save();
    c.beginPath(); c.rect(me.x - big, me.z - big, big * 2, big * 2); c.arc(cur.x, cur.z, cur.r, 0, Math.PI * 2, true);
    c.fillStyle = 'rgba(126,72,255,0.34)'; c.fill('evenodd');
    // the ring: a dark edge under a bright one
    c.beginPath(); c.arc(cur.x, cur.z, cur.r, 0, Math.PI * 2);
    c.lineWidth = 6 * px; c.strokeStyle = 'rgba(30,10,70,0.55)'; c.stroke();
    c.lineWidth = 3 * px; c.strokeStyle = '#9b7bff'; c.stroke();
    // the next ring, white
    const S = this.toSafe(me.x, me.z), N = S.N;
    if (N && N.r < cur.r - 0.5) { c.beginPath(); c.arc(N.x, N.z, Math.max(1, N.r), 0, Math.PI * 2); c.lineWidth = 2.4 * px; c.strokeStyle = '#ffffff'; c.stroke(); }
    // the way to it when you're out of it: a dashed line to its edge, and an arrow on the rim if that's off the map
    if (S.d > 1 && this.state !== 'plane') {
      const ex = me.x + S.ux * S.d, ez = me.z + S.uz * S.d, out = this.outside(me.x, me.z);
      c.beginPath(); c.moveTo(me.x, me.z); c.lineTo(ex, ez); c.lineWidth = 2.2 * px; c.setLineDash?.([7 * px, 5 * px]); c.strokeStyle = out ? '#ff5a4a' : '#ffd04a'; c.stroke(); c.setLineDash?.([]);
      if (S.d > reach * 0.86) {
        const k = reach * 0.84, ax = me.x + S.ux * k, az = me.z + S.uz * k, L = 11 * px, Wd = 7 * px, nx = -S.uz, nz = S.ux;
        c.beginPath(); c.moveTo(ax + S.ux * L, az + S.uz * L); c.lineTo(ax - S.ux * L * 0.4 + nx * Wd, az - S.uz * L * 0.4 + nz * Wd); c.lineTo(ax - S.ux * L * 0.4 - nx * Wd, az - S.uz * L * 0.4 - nz * Wd); c.closePath();
        c.fillStyle = out ? '#ff5a4a' : '#ffd04a'; c.fill(); c.lineWidth = 1.6 * px; c.strokeStyle = '#140a28'; c.stroke();
      }
    }
    if (this.state === 'plane' || (this.plane && this.plane.s < this.plane.len)) {
      const P = this.plane; c.beginPath(); c.moveTo(P.x0, P.z0); c.lineTo(P.x0 + P.dx * P.len, P.z0 + P.dz * P.len); c.lineWidth = 1.5 * px; c.setLineDash?.([8 * px, 6 * px]); c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke(); c.setLineDash?.([]);
      c.beginPath(); c.arc(P.x, P.z, 5 * px, 0, 7); c.fillStyle = '#ffd04a'; c.fill();
    }
    for (const b of this.bots) {
      if (!b.alive || b.air) continue;
      if (b.ally) { c.beginPath(); c.arc(b.x, b.z, 4 * px, 0, 7); c.fillStyle = ALLY_COL; c.fill(); c.lineWidth = 1.2 * px; c.strokeStyle = '#0b1016'; c.stroke(); }
      else if (b.body && b.firedT > 0) { c.beginPath(); c.arc(b.x, b.z, 3.6 * px, 0, 7); c.fillStyle = ENEMY_COL; c.fill(); }
    }
    c.restore();
  }
  // (hud.js: the full map) the same on the big map, in its pixels (X, Z: world to screen; s: px a metre)
  drawMap(c, X, Z, s) {
    if (!this.active) return;
    const Zn = this.zone, me = this.G.brothers.me;
    const cur = Zn.phase >= 0 ? { x: Zn.x, z: Zn.z, r: Math.max(1, Zn.r) } : { x: this.arena.x, z: this.arena.z, r: R0 };
    c.save();
    c.beginPath(); c.rect(-1e4, -1e4, 3e4, 3e4); c.arc(X(cur.x), Z(cur.z), cur.r * s, 0, Math.PI * 2, true);
    c.fillStyle = 'rgba(126,72,255,0.28)'; c.fill('evenodd');
    c.beginPath(); c.arc(X(cur.x), Z(cur.z), cur.r * s, 0, Math.PI * 2); c.lineWidth = 6; c.strokeStyle = 'rgba(30,10,70,0.5)'; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#9b7bff'; c.stroke();
    const S = this.toSafe(me.x, me.z), N = S.N;
    if (N.r < cur.r - 0.5) { c.beginPath(); c.arc(X(N.x), Z(N.z), N.r * s, 0, Math.PI * 2); c.lineWidth = 2.5; c.strokeStyle = '#ffffff'; c.stroke(); }
    if (S.d > 1 && this.state !== 'plane') { c.beginPath(); c.moveTo(X(me.x), Z(me.z)); c.lineTo(X(me.x + S.ux * S.d), Z(me.z + S.uz * S.d)); c.lineWidth = 2.5; c.setLineDash([8, 6]); c.strokeStyle = this.outside(me.x, me.z) ? '#ff5a4a' : '#ffd04a'; c.stroke(); c.setLineDash([]); }
    if (this.state === 'plane' || (this.plane && this.plane.s < this.plane.len)) {
      const P = this.plane; c.beginPath(); c.moveTo(X(P.x0), Z(P.z0)); c.lineTo(X(P.x0 + P.dx * P.len), Z(P.z0 + P.dz * P.len)); c.lineWidth = 2; c.setLineDash([10, 7]); c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke(); c.setLineDash([]);
      c.beginPath(); c.arc(X(P.x), Z(P.z), 6, 0, 7); c.fillStyle = '#ffd04a'; c.fill();
    }
    for (const b of this.bots) if (b.alive && b.ally && !b.air) { c.beginPath(); c.arc(X(b.x), Z(b.z), 5, 0, 7); c.fillStyle = ALLY_COL; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#0b1016'; c.stroke(); }
    c.restore();
  }
  // (threats.js) whoever's shooting at you
  threats(out) {
    if (!this.active) return;
    for (const b of this.bots) if (b.body && b.alive && b.target === this._P && b.firedT > 0) out.push({ x: b.x, y: b.y, z: b.z, kind: 'soldier', aim: true });
  }
  // ---------------------------------------------------------------- the phone app
  phone() {
    const st = this.stats(), m = this.mode, A = this.arenas(), pickA = this.arenaPick || 'random';
    const on = this.active;
    return `<div class="phApp-head royale"><b>Drop Zone</b><span>${st.played} played · ${st.wins} won · ${st.kills} kills${st.best ? ' · best #' + st.best : ''}</span></div>
      <div class="phQuote"><p class="phLine">Fifty go up in the drop plane over one of the towns. Jump when you like. You start with a pistol and a knife: every house and building you can go in has a loot crate inside its door, and every gun has endless rounds. There are cars about to drive. The ring of static closes in; the last squad standing wins.</p></div>
      ${on ? `<div class="phRace on"><b>A match is on</b><span>${esc(this.arena?.name || '')} · ${MODES[m].name}</span><div class="phSeg"><button data-act="royale" data-arg="quit">Leave the match</button></div></div>` : `
      <p class="phNote">Squad</p>
      <div class="phSeg">${Object.entries(MODES).map(([k, M]) => `<button class="${k === m ? 'on' : ''}" data-act="royale" data-arg="mode:${k}">${M.name}${M.size > 1 ? ' · ' + M.size : ''}</button>`).join('')}</div>
      <p class="phNote">Where</p>
      <div class="phSeg"><button class="${pickA === 'random' ? 'on' : ''}" data-act="royale" data-arg="arena:random">Anywhere</button><button class="${pickA === 'near' ? 'on' : ''}" data-act="royale" data-arg="arena:near">Nearest town</button></div>
      <div class="phSeg"><button data-act="royale" data-arg="go">Board the plane</button></div>`}
      <p class="phNote">${A.length} towns it can drop over, a different one each match, the ring somewhere new each time. Cars are left about the town to drive. Teams of ${MODES[m].size}: the rest of your squad are with you.</p>`;
  }
  phoneAct(arg) {
    const G = this.G, [k, v] = String(arg).split(':');
    if (k === 'mode' && MODES[v]) { this.mode = v; return; }
    if (k === 'arena') { this.arenaPick = v; return; }
    if (k === 'quit') { G.phone?.toggle?.(false); confirmMissionBail(G, { title: 'Leave Drop Zone?', body: 'Forfeit this battle royale match and return to Berkshire?' }, () => this.end()); return; }
    if (k === 'go') {
      let arena = null;
      if (this.arenaPick === 'near') { const me = G.brothers.me, last = this.stats().recent?.slice(-1)[0], near = this.arenas().sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z)).filter(q => q.name !== last).slice(0, 3); arena = pick(near)?.name || null; }
      G.phone?.toggle?.(false); this.start(this.mode, arena);
    }
  }
}
