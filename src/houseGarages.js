// (v1.7.14) Garages on the side of houses, with nice cars in them.
//
// Twelve houses round the map (detached houses, cottages, bungalows, the end of a semi) have a proper brick garage
// built on against one side wall: flush with the front, a pitched tiled roof, an up-and-over door facing the street
// and a block-paved drive out to the road (houseGarageSites.js, surveyed by tools/world/place_house_garages.mjs).
// Behind each door sits something worth having: one of the prestige cars (dealerData.js CATALOGUE.prestige), in its
// owner's colour. The garages are locked, and you can't kick an up-and-over door in.
//
// (v1.7.15) Getting in: there's no app that opens them any more (the 1.7.14 GarageKey app is gone, and what you paid
// for it is back in your bank). Three ways in:
//   - on one of Mick's jobs (mick.js: he rings you with a garage and the car he wants): he's had that door's fob
//     copied, so at the door Use opens it (or Open in the Garages app, standing or parked on its drive);
//   - a garage you've had a car out of on one of his jobs: you keep the fob (me.garageFobs), and can come back any time
//     for whatever's in there next, job or not;
//   - one you've found yourself: force the door (hold at it with Use: a few noisy seconds with a bar).
// A car that isn't on a job is yours to keep once you've driven it out (it's saved with your cars). Either way a
// neighbour who sees a door go up and a car come out that isn't theirs rings it in (wanted.js crime: one star), and
// one who hears a door being forced is likelier to. A garage that's been emptied gets a new car a couple of game days
// later. The phone's Garages app lists the doors you've fobs for, how far, and what's in them.
import * as THREE from 'three/webgpu';
import { HOUSE_GARAGES, GARAGE_W, GARAGE_D } from './houseGarageSites.js';
import { polyRoof } from './roofs.js';
import { CATALOGUE } from './dealerData.js';
import { distanceLabel } from './navigation.js';

export const OLD_APP_PRICE = 15000;     // (v1.7.14's GarageKey app: refunded)
const FORCE_T = 4.5;                    // seconds at the door to force it
const DAY = 86400, RESTOCK = 2 * DAY;
const WALL = 0.22, H = 2.55, DOOR_W = 2.7, DOOR_H = 2.12, PITCH = 0.95, EAVE = 0.22;
const NEAR = 260, FAR = 420;            // build a garage (and its car) within NEAR m; take it down past FAR
const OPEN_R = 9;                       // how near the door the app reaches (m)
const money = n => '£' + Math.round(n).toLocaleString('en-GB');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const smooth = t => t * t * (3 - 2 * t);
const hash = (s, salt = 0) => { let h = 2166136261 ^ salt; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
// the cars kept in them: the prestige range, the hypercar only now and then
export const GARAGE_CARS = CATALOGUE.prestige.filter(c => c.model !== 'rangerover');
export function garageCarFor(id, round) {
  const r = hash(id, round * 7919 + 13), pool = r < 0.04 ? GARAGE_CARS : GARAGE_CARS.filter(c => c.model !== 'hyperw16');
  const c = pool[Math.floor(hash(id, round * 104729 + 7) * pool.length) % pool.length];
  return { ...c, paint: c.paints[Math.floor(hash(id, round * 31 + 3) * c.paints.length) % c.paints.length] };
}

// ---------------------------------------------------------------- the look: canvas textures, made once
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function tex(c, rx = 1, ry = 1) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; }
let MATS = null;
function mats() {
  if (MATS) return MATS;
  const brick = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, w, h);   // mortar
    const bh = 256 / 12, bw = 256 / 3.6;
    for (let r = 0; r < 12; r++) for (let k = -1; k < 5; k++) {
      const x = k * bw + (r % 2) * bw / 2, s = Math.random();
      g.fillStyle = `rgb(${150 + s * 40 | 0},${70 + s * 22 | 0},${52 + s * 16 | 0})`;
      g.fillRect(x + 1.5, r * bh + 1.5, bw - 3, bh - 3);
      g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x + 1.5, r * bh + bh - 4, bw - 3, 2.5);
    }
  });
  const tiles = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#3c3a39'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 10; r++) for (let k = -1; k < 9; k++) {
      const x = k * 32 + (r % 2) * 16, y = r * 25.6, s = Math.random();
      g.fillStyle = `rgb(${88 + s * 26 | 0},${60 + s * 14 | 0},${50 + s * 10 | 0})`; g.fillRect(x + 1, y + 1, 30, 22);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 1, y + 20, 30, 3.6);
    }
  });
  const door = canvas(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f1f1ee'); gr.addColorStop(1, '#dcdcd8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // the vertical ribs of a steel up-and-over door
    for (let x = 6; x < w; x += 14) { g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x + 2, 0, 1.5, h); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, w, 4); g.fillRect(0, h - 5, w, 5);
    // the handle and the lock
    g.fillStyle = '#8d9196'; g.fillRect(w / 2 - 18, h * 0.86, 36, 7); g.beginPath(); g.arc(w / 2, h * 0.86 - 9, 5, 0, 7); g.fill();
  });
  const pave = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#6d6a66'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let k = 0; k < 9; k++) {
      const x = k * 32 + (r % 2) * 16, y = r * 16, s = Math.random();
      g.fillStyle = `rgb(${136 + s * 30 | 0},${118 + s * 24 | 0},${104 + s * 18 | 0})`; g.fillRect(x + 1, y + 1, 30, 14);
    }
  });
  const conc = canvas(128, 128, (g, w, h) => { g.fillStyle = '#9a9894'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const s = Math.random(); g.fillStyle = `rgba(${s > 0.5 ? 255 : 0},${s > 0.5 ? 255 : 0},${s > 0.5 ? 255 : 0},0.05)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.fillStyle = 'rgba(30,26,20,0.25)'; g.beginPath(); g.ellipse(64, 70, 26, 18, 0.3, 0, 7); g.fill(); });   // (an oil stain)
  const S = o => new THREE.MeshStandardNodeMaterial(o);
  MATS = {
    brick: S({ map: tex(brick, 1, 1), roughness: 0.88 }),
    tiles: S({ map: tex(tiles, 1, 1), roughness: 0.8, side: THREE.DoubleSide }),
    door: S({ map: tex(door), roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide }),
    pave: S({ map: tex(pave, 1, 1), roughness: 0.85 }),
    conc: S({ map: tex(conc), roughness: 0.9 }),
    inner: S({ color: 0xd8d4cc, roughness: 0.95, side: THREE.DoubleSide }),
    trim: S({ color: 0xf3f2ee, roughness: 0.5 }),
    shelf: S({ color: 0x6f7378, roughness: 0.6, metalness: 0.4 }),
    box: S({ color: 0xb08a5a, roughness: 0.9 }),
    tyre: S({ color: 0x1c1c1c, roughness: 0.92 }),
    strip: new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0xf2f6ff).multiplyScalar(1.4) }),
  };
  return MATS;
}
// a box whose brick is laid at its real size (1 repeat = 1.7 m along, 0.9 m up)
function boxUV(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const sx = ax > 0.5 ? d : w, sy = ay > 0.5 ? d : h;
    uv.setXY(i, uv.getX(i) * sx / 1.7, uv.getY(i) * sy / 0.9);
  }
  return g;
}

export class HouseGarages {
  constructor(G) {
    this.G = G; this.list = HOUSE_GARAGES.map(g => ({ ...g, fx: Math.cos(g.face), fz: Math.sin(g.face), bx: -Math.cos(g.face), bz: -Math.sin(g.face), door: 0, want: 0, built: null, car: null, shutT: 0 }));
    this.byId = new Map(this.list.map(g => [g.id, g]));
    this.group = new THREE.Group(); this.group.name = 'house garages'; G.scene.add(this.group);
    this.prompt = null; this._t = 0;
    // the garage floors are surfaces to walk and drive on (tiles.js addDecks)
    G.tiles?.addDecks?.((x, z, out) => { for (const g of this.list) if (g.built && this.inside(g, x, z, 0.05)) out.push(g.y); });
  }
  get me() { return this.G.brothers.me; }
  // the doors you've a fob for (Mick's jobs), and Mick's job on the go
  get fobs() { const me = this.me; return (me.garageFobs ||= {}); }
  known(g) { return !!this.fobs[g?.id]; }
  learn(id) { if (id && !this.fobs[id]) { this.fobs[id] = 1; this.G.save?.now?.(); } }
  onJob(g) { const o = this.G.carOrders?.active; return !!o && o.kind === 'garage' && o.garage === g.id; }
  access(g) { return this.known(g) || this.onJob(g); }
  // (v1.7.14 saves) the GarageKey app bought: refunded once, into the bank
  refund() { const me = this.me; if (!me?.garageKey) return; delete me.garageKey; me.bank = Math.round(((me.bank || 0) + OLD_APP_PRICE) * 100) / 100; this.G.hud?.toast?.(`GarageKey has gone from the phone: ${money(OLD_APP_PRICE)} back in your bank`, 5); this.G.save?.now?.(); }
  // garage-local coordinates of world (x, z): a across (along the house front), b back from the middle
  local(g, x, z) { const dx = x - g.x, dz = z - g.z; return [dx * g.ux + dz * g.uz, dx * g.bx + dz * g.bz]; }
  world(g, a, b) { return [g.x + g.ux * a + g.bx * b, g.z + g.uz * a + g.bz * b]; }
  inside(g, x, z, pad = 0) { const [a, b] = this.local(g, x, z); return Math.abs(a) < GARAGE_W / 2 - WALL + pad && Math.abs(b) < GARAGE_D / 2 - WALL + pad; }
  // the state kept in the save: when each garage was emptied (game time)
  get state() { const me = this.me; return (me.garages ||= {}); }
  stocked(g) { const t = this.state[g.id]; return t == null || this.G.world.time - t > RESTOCK; }
  // which car it has: a new one each time it's restocked (from when it was last emptied)
  round(g) { const t = this.state[g.id]; return t == null ? 0 : Math.floor(t / 3600); }
  carIn(g) { return g.order || garageCarFor(g.id, this.round(g)); }
  // ---------------------------------------------------------------- building one
  build(g) {
    const M = mats(), o = new THREE.Group(), W = GARAGE_W, D = GARAGE_D, hw = W / 2, hd = D / 2;
    o.position.set(g.x, g.y, g.z);
    // local +x along the house front (ux, uz), +z back (bx, bz): rotation about y by atan2(-uz, ux)
    o.rotation.y = Math.atan2(-g.uz, g.ux);
    const add = (geo, m, x, y, z, ry = 0, shadow = true) => { const ms = new THREE.Mesh(geo, m); ms.position.set(x, y, z); ms.rotation.y = ry; ms.castShadow = shadow; ms.receiveShadow = true; o.add(ms); return ms; };
    // the slab (sunk into the ground where it falls away) and its floor
    add(boxUV(W, 0.8, D), M.brick, 0, -0.4, 0, 0, false);
    add(new THREE.PlaneGeometry(W - 2 * WALL, D - 2 * WALL).rotateX(-Math.PI / 2), M.conc, 0, 0.005, 0, 0, false);
    // the walls: the sides, the back, the piers either side of the door and the lintel over it
    add(boxUV(WALL, H, D), M.brick, -hw + WALL / 2, H / 2, 0);
    add(boxUV(WALL, H, D), M.brick, hw - WALL / 2, H / 2, 0);
    add(boxUV(W, H, WALL), M.brick, 0, H / 2, hd - WALL / 2);
    const pier = (W - DOOR_W) / 2;
    add(boxUV(pier, H, WALL), M.brick, -hw + pier / 2, H / 2, -hd + WALL / 2);
    add(boxUV(pier, H, WALL), M.brick, hw - pier / 2, H / 2, -hd + WALL / 2);
    add(boxUV(DOOR_W, H - DOOR_H, WALL), M.brick, 0, (H + DOOR_H) / 2, -hd + WALL / 2);
    // white door frame
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.07, DOOR_H, 0.05), M.trim, s * (DOOR_W / 2 - 0.035), DOOR_H / 2, -hd - 0.01, 0, false);
    add(new THREE.BoxGeometry(DOOR_W, 0.07, 0.05), M.trim, 0, DOOR_H - 0.035, -hd - 0.01, 0, false);
    // the gables, front and back, and the roof: a pitch from the side walls up to a ridge running front to back
    const gable = new THREE.Shape([new THREE.Vector2(-hw, 0), new THREE.Vector2(hw, 0), new THREE.Vector2(0, PITCH)]);
    const gg = new THREE.ShapeGeometry(gable); { const uv = gg.attributes.uv, p = gg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 1.7, p.getY(i) / 0.9); }
    for (const z of [-hd + 0.001, hd - 0.001]) add(gg, M.brick, 0, H, z, z < 0 ? Math.PI : 0, false);
    const slope = Math.hypot(hw + EAVE, PITCH + EAVE * PITCH / hw), ang = Math.atan2(PITCH, hw);
    for (const s of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(slope, 0.05, D + EAVE * 2), M.tiles);
      { const uv = r.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * slope / 1.6, uv.getY(i) * (D + EAVE * 2) / 1.3); }
      // from the eave (beyond the wall) up to the ridge over the middle
      r.position.set(s * (hw + EAVE) / 2, H + (PITCH - EAVE * PITCH / hw) / 2 + 0.03, 0);
      r.rotation.z = -s * ang; r.castShadow = true; r.receiveShadow = true; o.add(r);
    }
    // a ceiling inside (the roof void hidden), the fascia boards
    add(new THREE.PlaneGeometry(W - 2 * WALL, D - 2 * WALL).rotateX(Math.PI / 2), M.inner, 0, H - 0.02, 0, 0, false);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.04, 0.16, D + EAVE * 2), M.trim, s * (hw + EAVE - 0.02), H - 0.04, 0, 0, false);
    // inside: the strip light, a steel shelf with boxes along the back wall, a stack of tyres
    add(new THREE.BoxGeometry(0.1, 0.05, 1.3), M.strip, 0, H - 0.06, 0.4, 0, false);
    const sx = -hw + WALL + 0.25;
    for (const y of [0.05, 0.75, 1.45]) add(new THREE.BoxGeometry(0.42, 0.03, 1.8), M.shelf, sx, y + 0.3, hd - WALL - 1.1, 0, false);
    for (const [y, z, w] of [[1.05, 1.6, 0.36], [1.05, 1.15, 0.3], [1.75, 1.4, 0.34], [0.35, 1.5, 0.38]]) add(new THREE.BoxGeometry(0.34, w * 0.8, w), M.box, sx, y + 0.3 + w * 0.4, hd - WALL - z, 0, false);
    const tyre = new THREE.TorusGeometry(0.31, 0.11, 8, 18).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i++) add(tyre, M.tyre, hw - WALL - 0.45, 0.11 + i * 0.22, hd - WALL - 0.5, 0, false);
    // the door: hung from a pivot at the lintel, swung up and back under the ceiling when it opens (pose())
    const pivot = new THREE.Group(); pivot.position.set(0, DOOR_H, -hd + WALL * 0.5); o.add(pivot);
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W - 0.08, DOOR_H - 0.04), M.door);
    leaf.position.set(0, -(DOOR_H - 0.04) / 2, -0.04); leaf.castShadow = true; leaf.receiveShadow = true; pivot.add(leaf);
    // the drive: block paving out to the road, laid on the ground
    const drive = this.driveGeo(g); if (drive) { const m = new THREE.Mesh(drive, M.pave); m.receiveShadow = true; this.group.add(m); g.driveMesh = m; }
    this.group.add(o);
    g.built = { o, pivot };
    this.pose(g);
  }
  driveGeo(g) {
    const T = this.G.tiles; if (!T?.ground) return null;
    const pos = [], uv = [], idx = [], n = Math.max(2, Math.ceil(g.drive / 0.8) + 1), hw = 1.55;
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * (g.drive + 0.3);
      for (const a of [-hw, hw]) {
        const [x, z] = this.world(g, a, -GARAGE_D / 2 - s);
        const y = (i === 0 ? g.y : (T.ground(x, z, g.y) ?? g.y)) + 0.035;
        pos.push(x, y, z); uv.push(a / 1.1, s / 1.1);
      }
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    // facing up whichever way the strip runs
    if (geo.attributes.normal.getY(0) < 0) { idx.reverse(); geo.setIndex(idx); geo.computeVertexNormals(); }
    return geo;
  }
  unbuild(g) {
    if (!g.built) return;
    g.built.o.removeFromParent(); g.built.o.traverse(m => { if (m.isMesh) m.geometry.dispose(); });
    if (g.driveMesh) { g.driveMesh.removeFromParent(); g.driveMesh.geometry.dispose(); g.driveMesh = null; }
    g.built = null;
    // the car stays only if somebody's moved it
    const v = g.car; if (v && v.parked && !v.player && !v.stolen && v.garaged === g.id) this.G.traffic.remove(v);
    g.car = null;
  }
  // the door at its opening (0 shut .. 1 up under the ceiling)
  pose(g) {
    if (!g.built) return;
    const t = smooth(g.door), P = g.built.pivot;
    // the bottom swings out and up while the top runs back along its track
    P.rotation.x = -t * Math.PI / 2 * 0.98;
    P.position.z = -GARAGE_D / 2 + WALL * 0.5 + t * (DOOR_H - 0.15);
    P.position.y = DOOR_H + t * 0.06;
  }
  // ---------------------------------------------------------------- the car in it
  park(g) {
    if (g.car && !g.car.dead && this.G.traffic.byId.has(g.car.id)) return;
    g.car = null;
    if (!this.stocked(g) && !g.order) return;
    const c = this.carIn(g);
    const [x, z] = this.world(g, 0, 0.35), heading = Math.atan2(-g.bz, -g.bx);   // nose to the door
    const v = this.G.traffic.add({ id: 'hg-car-' + g.id, kind: 'parked', model: c.model, paint: c.paint, x, y: g.y, z, heading, parked: true });
    if (!v) return;
    v.garaged = g.id; v.listing = c; g.car = v;
  }
  // ---------------------------------------------------------------- the door
  canOpen(g) { return this.access(g) && g.door < 0.98; }
  open(g, on = true, forced = false) {
    if (!g) return false;
    if (on && !forced && !this.access(g)) { this.G.hud.toast('Locked. You could force it', 2.2); return false; }
    if (on && g.want === 1) return false;
    g.want = on ? 1 : 0; g.shutT = 0;
    if (on) {
      this.G.audio?.play?.('Garage_Door', g.doorX, g.y + 1, g.doorZ);
      this.G.haptics?.tick?.();
      if (!forced) this.G.hud.toast(`Opening the garage on ${g.street || g.area}`, 2.2);
      // the neighbours notice a door going up that isn't theirs (only if a car comes out: taken())
      g.openedAt = this.G.time;
    }
    return true;
  }
  // the nearest garage to (x, z), and how far its door is
  nearest(x, z) {
    let best = null, bd = 1e9;
    for (const g of this.list) { const d = Math.hypot(g.doorX - x, g.doorZ - z); if (d < bd) { bd = d; best = g; } }
    return best && { g: best, d: bd };
  }
  // ---------------------------------------------------------------- the Use button at a door (hud.js, player.js)
  promptAt() {
    const G = this.G, me = this.me; if (!me || me.inside || me.vehicle) return null;
    const n = this.nearest(me.x, me.z); if (!n || n.d > 2.6 || !n.g.built) return null;
    const [a, b] = this.local(n.g, me.x, me.z); if (b > -GARAGE_D / 2 + 0.1 || Math.abs(a) > DOOR_W / 2 + 0.6) return null;   // (only outside, in front of the door)
    if (n.g.door > 0.5) return n.g.car ? null : { text: 'Close garage', g: n.g, act: 'shut' };   // (with a car in it, Use is for the car)
    if (n.g.want === 1) return null;
    if (this.access(n.g)) return { text: this.onJob(n.g) ? 'Open garage (Mick’s fob)' : 'Open garage (your fob)', g: n.g, act: 'open' };
    if (this.forcing?.g === n.g) return { text: `Forcing the door… ${Math.round(this.forcing.t / FORCE_T * 100)}%`, g: n.g, act: 'force' };
    return { text: 'Force the garage door', g: n.g, act: 'force' };
  }
  use() {
    const p = this.promptAt(); if (!p) return false;
    if (p.act === 'shut') this.open(p.g, false);
    else if (p.act === 'force') this.force(p.g);
    else this.open(p.g, true);
    return true;
  }
  // (v1.7.15) a door you've no fob for: a few seconds with a bar under it, standing at it (Use starts it, walking off
  // stops it). Noisy: anyone near by may ring it in, car or no car
  force(g) {
    if (this.forcing?.g === g) return;
    this.forcing = { g, t: 0, x: this.me.x, z: this.me.z };
    this.G.hud.toast('Forcing the door: stay put', 2);
  }
  forceStep(dt) {
    const F = this.forcing; if (!F) return;
    const G = this.G, me = this.me, g = F.g;
    if (me.vehicle || Math.hypot(me.x - F.x, me.z - F.z) > 0.9 || !g.built || g.door > 0.5) { this.forcing = null; if (!g.built || g.door <= 0.5) G.hud.toast('Stopped forcing the door', 1.4); return; }
    const was = F.t; F.t += dt;
    // the bar: a scrape and a clank every second or so
    if (Math.floor(was * 1.3) !== Math.floor(F.t * 1.3)) { G.audio?.tap?.('metal', 0.5, 0.7 + Math.random() * 0.3); G.haptics?.rumble?.(0.4, 0.25, 120); }
    if (F.t < FORCE_T) return;
    this.forcing = null; g.forced = true;
    this.open(g, true, true);
    G.hud.toast(`The door’s given. Whatever’s in there is yours if you’re quick`, 3);
    if (Math.random() < 0.55) G.wanted?.crime?.(g.doorX, g.doorZ, 1, `a garage broken into on ${g.street || g.area}`, 45, 10, 'theft');
  }
  // a car in a shut garage can't be got into (player.js nearestVehicle)
  locked(v) { const g = v?.garaged && this.byId.get(v.garaged); return !!g && g.door < 0.6 && !v.player; }
  // ---------------------------------------------------------------- walls: people (player.js collideCircle) and cars (carPhysics gather)
  segs(g) {
    const hw = GARAGE_W / 2, hd = GARAGE_D / 2, p = (GARAGE_W - DOOR_W) / 2;
    const L = [[-hw, -hd, -hw, hd], [hw, -hd, hw, hd], [-hw, hd, hw, hd], [-hw, -hd, -hw + p, -hd], [hw - p, -hd, hw, -hd]];
    if (g.door < 0.75) L.push([-hw + p, -hd, hw - p, -hd]);
    return L;
  }
  // (v1.7.21) the roofs of the ones standing, for the rain, the birds and the grass (roofs.js)
  roofs() {
    const out = this._roofs ||= []; out.length = 0;
    const hw = GARAGE_W / 2 + EAVE, hd = GARAGE_D / 2 + EAVE;
    for (const g of this.list) {
      if (!g.built) continue;
      const pts = []; for (const [a, b] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]) pts.push(...this.world(g, a, b));
      out.push(polyRoof(pts, g.y + H + PITCH));
    }
    return out;
  }
  pushOut(x, z, r, y) {
    for (const g of this.list) {
      if (!g.built || Math.abs(x - g.x) > 9 || Math.abs(z - g.z) > 9) continue;
      if (y != null && (y > g.y + H + PITCH || y < g.y - 1.5)) continue;
      let [a, b] = this.local(g, x, z);
      for (const [ax, az, bx, bz] of this.segs(g)) { const q = outOfSeg(a, b, r, ax, az, bx, bz, WALL / 2); if (q) { a = q[0]; b = q[1]; } }
      [x, z] = this.world(g, a, b);
    }
    return [x, z];
  }
  gather(v, r, c) {
    const pool = this._cp ||= []; let n = 0;
    for (const g of this.list) {
      if (!g.built || Math.abs(v.x - g.x) > r + 6 || Math.abs(v.z - g.z) > r + 6) continue;
      if (v.y > g.y + H + 0.5 || v.y < g.y - 2) continue;
      for (const [ax, az, bx, bz] of this.segs(g)) {
        const [x0, z0] = this.world(g, ax, az), [x1, z1] = this.world(g, bx, bz);
        const o = pool[n] || (pool[n] = { k: 'wall', P: new Float64Array(4), s: 0, T: 0.2 }); n++;
        o.P[0] = x0; o.P[1] = z0; o.P[2] = x1; o.P[3] = z1; o.T = WALL / 2; c.push(o);
      }
    }
  }
  // (wanted.js) shut away in a garage: out of sight of the police
  hiding(x, z) { for (const g of this.list) if (g.built && this.inside(g, x, z) && g.door < 0.4) return true; return false; }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G, me = this.me; if (!me) return;
    const car = G.brothers.vehicleOf(me), px = car ? car.x : me.x, pz = car ? car.z : me.z;
    if ((this._t -= dt) <= 0) {
      this._t = 0.5;
      for (const g of this.list) {
        const d = Math.hypot(g.x - px, g.z - pz);
        if (!g.built && d < NEAR && G.tiles?.tileAt?.(g.x, g.z)) { this.build(g); this.park(g); }
        else if (g.built && d > FAR) this.unbuild(g);
        else if (g.built) this.park(g);
      }
    }
    for (const g of this.list) {
      if (!g.built) continue;
      // shuts by itself a while after it's been opened, once nobody's in the way
      if (g.want === 1) {
        g.shutT += dt;
        const inWay = this.inside(g, px, pz, 1.2) || Math.hypot(g.doorX - px, g.doorZ - pz) < 4 || (g.car && !g.car.dead && Math.hypot(g.car.x - g.doorX, g.car.z - g.doorZ) < 3.5);
        if (inWay) g.shutT = Math.min(g.shutT, 20);
        if (g.shutT > 45) g.want = 0;
      }
      const was = g.door;
      g.door += Math.sign(g.want - g.door) * Math.min(Math.abs(g.want - g.door), dt / 3.2);
      if (g.door !== was) this.pose(g);
      // the car's gone out of it: stolen, and the neighbours may see
      const v = g.car;
      if (v && (v.player || v.dead || !G.traffic.byId.has(v.id) || !this.inside(g, v.x, v.z, 0.6))) {
        if (!this.state[g.id] || this.G.world.time - this.state[g.id] > RESTOCK) this.state[g.id] = G.world.time;
        if (v.player && !g.reported) {
          g.reported = true;
          G.wanted?.crime?.(g.doorX, g.doorZ, 1, `a car stolen from a garage on ${g.street || g.area}`, 40, 8, 'theft');
          G.events?.emit?.('garageTheft', { g, v });
          // (v1.7.15) not on a job: yours to keep (saved with your cars, player.js / save.js)
          if (!v.orderId && !this.onJob(g)) {
            v.stolen = false; v.owner = me.short; v.free = true; G.save?.markVehicle?.(v);
            G.hud.banner(`${v.listing?.name || 'The car'}: yours now. Nobody’s getting this one back`, 'mission', 4);
          }
        }
        v.garaged = null; g.car = null; g.order = null; g.forced = false;
        G.save?.now?.();
      }
      if (!g.car && this.stocked(g)) g.reported = false;
    }
    this.forceStep(dt);
    if (this.me.garageKey) this.refund();
    this.prompt = this.promptAt();
  }
  // ---------------------------------------------------------------- the map (mapBlips.js): the doors you've a fob for
  blips() {
    return this.list.filter(g => this.known(g)).map(g => ({ id: 'hgar' + g.id, cat: 'theft', icon: 'garage', x: g.doorX, z: g.doorZ, name: `Garage · ${g.street || g.area}`, sub: this.stocked(g) || g.order ? `${this.carIn(g).name} inside` : 'Empty for now' }));
  }
  // ---------------------------------------------------------------- the Garages app (phone.js): the fobs you've got
  phoneAct(arg) {
    const G = this.G, me = this.me;
    if (arg === 'open' || arg === 'shut') {
      const car = G.brothers.vehicleOf(me), x = car ? car.x : me.x, z = car ? car.z : me.z, n = this.nearest(x, z);
      if (!n || n.d > OPEN_R + (car ? 8 : 0) || !n.g.built) { this.note = 'No garage door in range. Stand at one.'; return; }
      if (arg === 'open' && !this.access(n.g)) { this.note = 'You’ve no fob for that door.'; return; }
      this.open(n.g, arg === 'open'); this.note = null; return;
    }
    if (arg?.startsWith('route:')) {
      const g = this.byId.get(arg.slice(6)); if (!g) return;
      G.hud.nav.set({ x: g.doorX, z: g.doorZ, name: `Garage · ${g.street || g.area}` });
      G.hud.toast(`Route set: ${g.street || g.area} · ${distanceLabel(Math.hypot(g.doorX - me.x, g.doorZ - me.z))}`);
      G.phone?.toggle?.(false);
    }
  }
  phone() {
    const G = this.G, me = this.me, note = this.note; this.note = null;
    const car = G.brothers.vehicleOf(me), x = car ? car.x : me.x, z = car ? car.z : me.z, n = this.nearest(x, z), inRange = n && n.g.built && n.d <= OPEN_R + (car ? 8 : 0) && this.access(n.g);
    const rows = this.list.filter(g => this.known(g) || this.onJob(g)).map(g => ({ g, d: Math.hypot(g.doorX - x, g.doorZ - z) })).sort((a, b) => a.d - b.d);
    return `<div class="phApp-head garagekey"><b>Garages</b><span>${rows.length} fob${rows.length === 1 ? '' : 's'}${inRange ? ' · door in range' : ''}</span></div>
      <div class="phQuote">${inRange ? `<small>Nearest door</small><strong>${esc(n.g.street || n.g.area)}</strong><div class="phFacts"><span>${Math.round(n.d)} m</span><span>${n.g.door > 0.5 ? 'Open' : 'Shut'}</span></div>
        <div class="phSeg"><button data-act="garagekey" data-arg="open" class="${n.g.want ? 'on' : ''}">Open</button><button data-act="garagekey" data-arg="shut" class="${n.g.want ? '' : 'on'}">Close</button></div>`
        : `<p class="phLine">${rows.length ? 'Walk or drive up to one of these doors and press Open.' : 'No fobs yet. Do a job for Mick and you keep the fob for that garage. Find one yourself and you can always force the door.'}</p>`}
      ${note ? `<p class="phNote warn">${esc(note)}</p>` : ''}</div>
      ${rows.length ? `<h4 class="phH">Your fobs</h4><div class="phList">${rows.map(({ g, d }) => { const c = this.stocked(g) || g.order ? this.carIn(g) : null;
        return `<button class="phRow" data-act="garagekey" data-arg="route:${g.id}"><span>${esc(g.street || g.area)}<small>${esc(g.area)} · ${distanceLabel(d)} · ${c ? esc(c.name) : 'empty for now'}${this.onJob(g) && !this.known(g) ? ' · Mick’s job' : ''}</small></span><em>${NAV_PIN}</em></button>`; }).join('')}</div>` : ''}`;
  }
}
const NAV_PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 4L3 11l7 2.5L12.5 21z"/></svg>';
// a circle out of a thin wall (ax, az)-(bx, bz) of half thickness T
function outOfSeg(x, z, r, ax, az, bx, bz, T) {
  const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
  let t = ((x - ax) * ex + (z - az) * ez) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz), R = r + T;
  if (d >= R) return null;
  if (d > 1e-4) return [px + (x - px) / d * R, pz + (z - pz) / d * R];
  const L = Math.sqrt(L2); return [px - ez / L * R, pz + ex / L * R];
}
