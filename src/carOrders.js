// (v1.7.14) Side job: stealing cars to order.
//
// Dex runs a lock-up that ships nice cars out of the country, and he takes orders. The Orders app on the phone (a new
// order comes in every few game hours, three at a time at most) shows what his buyers want, where there's one, what
// he'll pay and where it's to go. Take a job and the route's set:
//   - parked out the front of a house: a real car, kerbside outside somebody's house. Get in and drive it away; its
//     alarm may go off, and anyone who sees you take it rings it in (wanted.js crime: one star).
//   - in somebody's garage: one of the garages on the side of houses (houseGarages.js), the ordered car parked inside.
//     You need the GarageKey app to get the door up.
// Then drive it to the lock-up named on the order (one of the yards by the body shops round the county,
// garageSites.js), stop in the marked bay with no police on you, and Dex's lads take it off you. He pays the price on
// the order for a car in the state he wants it, less for every dent (carPhysics.js v.dmg: half off for a wreck). Wreck
// it, burn it, or let the order run out (a game day) and the job's gone.
import * as THREE from 'three/webgpu';
import { CATALOGUE } from './dealerData.js';
import { GARAGE_PLOTS } from './garageSites.js';
import { distanceLabel } from './navigation.js';
import { cash } from './food.js';

const DAY = 86400, EVERY = 5 * 3600, MAX = 3;
const NEAR = 260;                                         // the street car's put there when you're this close
const BAY_R = 6.5;                                        // how close to the lock-up's mark counts as there
const HOMES = new Set(['terrace', 'semi', 'detached', 'bungalow', 'cottage']);
const money = n => '£' + Math.round(n).toLocaleString('en-GB');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length) % a.length];
// what's ordered: the street's nicer cars (the everyday ones come out of the motors range) and the prestige range
const STREET = CATALOGUE.motors.filter(c => !/pickup|minivan|hatch2|compact/.test(c.model)).concat(CATALOGUE.prestige.filter(c => /porsche911|audittrs|bmwm3|jaguargt2|bentley|gclass|audir8/.test(c.model)));
const PRESTIGE = CATALOGUE.prestige.filter(c => c.model !== 'rangerover' && c.model !== 'hyperw16');
// what Dex pays for a car: about a tenth of what it's worth, never under £1,500 or over £45,000
export function orderPay(price) { return Math.round(Math.min(45000, Math.max(1500, price * 0.1)) / 50) * 50; }
// the state it's in (0..1) from its four damage zones, and what that does to the money
export function condition(v) { const d = v?.dmg || [0, 0, 0, 0]; return Math.max(0, 1 - (d[0] + d[1] + d[2] + d[3]) / 4); }
export function payFor(order, cond) { return Math.round(order.pay * (0.5 + 0.5 * Math.max(0, Math.min(1, cond))) / 10) * 10; }
// the lock-ups: the back of each body shop's yard (garageSites.js), a little off the road
export const DROPS = Object.entries(GARAGE_PLOTS).map(([id, p]) => ({ id, x: p.x + (p.roadX - p.x) * 0.35, z: p.z + (p.roadZ - p.z) * 0.35, name: `Dex's lock-up, ${p.street || p.area}`, area: p.area }));

export class CarOrders {
  constructor(G) {
    this.G = G; this._t = 2; this.markers = new Map(); this.note = null;
    G.events?.on?.('tookVehicle', e => this.took(e.v));
  }
  get me() { return this.G.brothers.me; }
  get S() { const me = this.me; return (me.orders ||= { list: [], active: null, done: 0, earned: 0, next: 0, seq: 0 }); }
  get active() { const S = this.S; return S.list.find(o => o.id === S.active) || null; }
  // ---------------------------------------------------------------- new orders
  fill() {
    const G = this.G, S = this.S, now = G.world.time;
    S.list = S.list.filter(o => o.id === S.active || o.until > now);
    if (S.list.length >= MAX || now < S.next) return;
    S.next = now + EVERY * (0.6 + Math.random() * 0.8);
    const o = Math.random() < 0.5 ? this.garageOrder() : this.streetOrder();
    if (!o) return;
    S.list.push(o);
    G.hud.toast(`Dex: “${o.line}” · Orders app`, 4);
    G.haptics?.tick?.();
  }
  base(c, kind) {
    const S = this.S, drop = null;
    return { id: 'o' + (++S.seq), model: c.model, name: c.name, paint: pick(c.paints), pay: orderPay(c.price), kind, until: this.G.world.time + DAY, drop, stage: 'open' };
  }
  garageOrder() {
    const H = this.G.houseGarages; if (!H) return null;
    const busy = new Set(this.S.list.map(o => o.garage)), me = this.me;
    const free = H.list.filter(g => !busy.has(g.id) && Math.hypot(g.x - me.x, g.z - me.z) > 300);
    if (!free.length) return null;
    const g = pick(free), c = pick(PRESTIGE), o = this.base(c, 'garage');
    o.garage = g.id; o.where = `In a garage on ${g.street || g.area}, ${g.area}`; o.x = g.doorX; o.z = g.doorZ;
    o.drop = this.dropFor(o.x, o.z); o.pay = Math.round(o.pay * 1.15 / 50) * 50;
    o.line = `${c.name}. There's one in a garage on ${g.street || g.area}. ${money(o.pay)}`;
    return o;
  }
  streetOrder() {
    const G = this.G, I = G.interiors, net = G.net, me = this.me;
    if (!I?.sites?.length || !net) return null;
    const homes = I.sites.filter(s => HOMES.has(s.kind) && !s.brothersHome && s.door && Math.hypot(s.door.x - me.x, s.door.z - me.z) > 400 && Math.hypot(s.door.x - me.x, s.door.z - me.z) < 3500);
    for (let tries = 0; tries < 12 && homes.length; tries++) {
      const s = pick(homes), n = net.nearest(s.door.x, s.door.z, 30, e => !net.dead[e] && (net.flags[e] & 16) && !/motorway|trunk|primary/.test(net.clsName(e)) && !net.layer[e]);
      if (!n) continue;
      const hw = (net.width[n.e] || 7) / 2, side = n.side || 1, off = Math.max(0.9, hw - 1.15);
      // kerbside on the house's side of the road, facing the way the traffic on that side goes
      const nx = n.dz, nz = -n.dx, sx = Math.sign((s.door.x - n.x) * nx + (s.door.z - n.z) * nz) || side;
      const x = n.x + nx * sx * off, z = n.z + nz * sx * off, heading = Math.atan2(n.dz, n.dx) + (sx > 0 ? Math.PI : 0);
      if (G.houseGarages?.list.some(g => Math.hypot(g.x - x, g.z - z) < 12)) continue;
      const c = pick(STREET), o = this.base(c, 'street');
      o.x = x; o.z = z; o.y = n.y; o.heading = heading; o.street = G.roadName?.(x, z) || s.street || ''; o.area = s.district || '';
      o.where = `Parked outside a house on ${o.street || 'a side street'}${o.area ? ', ' + o.area : ''}`;
      o.drop = this.dropFor(x, z);
      o.line = `I need a ${c.name}. One sits outside a house on ${o.street || 'a side street'}. ${money(o.pay)}`;
      return o;
    }
    return null;
  }
  // a lock-up a decent drive from where the car is (1.2 km at least, the nearest of those)
  dropFor(x, z) {
    const ds = DROPS.map(d => ({ d, k: Math.hypot(d.x - x, d.z - z) })).sort((a, b) => a.k - b.k);
    const far = ds.find(q => q.k > 1200) || ds[ds.length - 1];
    return far && { x: far.d.x, z: far.d.z, name: far.d.name, area: far.d.area };
  }
  // ---------------------------------------------------------------- taking one on
  accept(id) {
    const G = this.G, S = this.S, o = S.list.find(q => q.id === id); if (!o) return;
    if (S.active && S.active !== id) this.drop(this.active, 'swapped');
    S.active = id; o.stage = 'find';
    if (o.kind === 'garage') {
      const g = G.houseGarages?.byId.get(o.garage);
      if (g) {
        g.order = { model: o.model, name: o.name, paint: o.paint };
        // a different car sat in there already: the ordered one takes its place
        if (g.car && !g.car.player && g.car.model !== o.model) { G.traffic.remove(g.car); g.car = null; }
      }
    }
    G.hud.nav.set({ x: o.x, z: o.z, name: o.name });
    G.hud.banner(`Order: ${o.name} · ${o.where}`, 'mission', 4);
    if (o.kind === 'garage' && !G.houseGarages?.owned) G.hud.toast('You’ll need the GarageKey app to get that door up', 3);
    G.save?.now?.();
  }
  drop(o, why = 'cancel') {
    if (!o) return;
    const G = this.G, S = this.S;
    if (o.kind === 'garage') { const g = G.houseGarages?.byId.get(o.garage); if (g?.order) { g.order = null; if (g.car && !g.car.player) { G.traffic.remove(g.car); g.car = null; } } }
    if (o.car && !o.car.player && G.traffic.byId.has(o.car.id)) G.traffic.remove(o.car);
    o.car = null;
    S.list = S.list.filter(q => q !== o); if (S.active === o.id) S.active = null;
    if (why !== 'swapped') G.hud.nav?.set?.(null);
    this.clearMarker(o.id);
  }
  // the street car, put there once you're near (and taken away again if you go off)
  place(o) {
    const G = this.G;
    if (o.car && !o.car.dead && G.traffic.byId.has(o.car.id)) return;
    const y = G.tiles.ground(o.x, o.z, (o.y ?? 0) + 1) ?? o.y ?? 0;
    const v = G.traffic.add({ id: 'order-' + o.id, kind: 'parked', model: o.model, paint: o.paint, x: o.x, y, z: o.z, heading: o.heading, parked: true });
    if (v) { v.orderId = o.id; o.car = v; }
  }
  // someone's got into a car: is it the order?
  took(v) {
    const o = this.active; if (!o || !v) return;
    const mine = v.orderId === o.id || (o.kind === 'garage' && v.garaged === o.garage && v.model === o.model);
    if (!mine) return;
    v.orderId = o.id; o.car = v; o.stage = 'deliver';
    const G = this.G;
    if (o.kind === 'street') {
      if (Math.random() < 0.55 && G.combat?.alarms) { v.alarmT = 14; G.combat.alarms.add(v); G.hud.toast('The alarm’s gone off!', 2); }
      G.wanted?.crime?.(v.x, v.z, 1, `a car stolen on ${o.street || 'a side street'}`, 35, 8, 'theft');
    }
    if (o.drop) G.hud.nav.set({ x: o.drop.x, z: o.drop.z, name: o.drop.name });
    G.hud.banner(`Got it. Take it to ${o.drop?.name || 'the lock-up'} · keep it clean`, 'mission', 4);
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G, me = this.me; if (!me) return;
    if ((this._t -= dt) <= 0) { this._t = 1; this.fill(); }
    const o = this.active;
    const car = G.brothers.vehicleOf(me), px = car ? car.x : me.x, pz = car ? car.z : me.z;
    if (!o) { this.markersOff(); return; }
    if (G.world.time > o.until && o.stage !== 'deliver') { G.hud.toast('Dex: “Too slow. Forget that one.”', 3); this.drop(o, 'late'); return; }
    if (o.kind === 'street' && o.stage === 'find') {
      const d = Math.hypot(o.x - px, o.z - pz);
      if (d < NEAR) this.place(o);
      else if (o.car && d > NEAR + 160 && !o.car.player) { G.traffic.remove(o.car); o.car = null; }
    }
    // the car's gone: burnt, wrecked, or (in a garage that's somebody else's now) not there
    if (o.stage === 'deliver' && o.car && (o.car.dead || o.car.burnt || o.car.burning || !G.traffic.byId.has(o.car.id))) { G.hud.banner('Order lost: the car’s gone', 'pursuit', 3); this.drop(o, 'lost'); return; }
    // at the lock-up in it
    if (o.stage === 'deliver' && car && car === o.car && o.drop) {
      const d = Math.hypot(o.drop.x - car.x, o.drop.z - car.z);
      if (d < BAY_R) {
        if (G.wanted?.level > 0) { if (!this._hot) { this._hot = true; G.hud.toast('Dex: “Not with the police on you. Lose them first.”', 3); } }
        else if (Math.abs(car.sp || 0) < 1.5) this.deliver(o, car);
        else if (!this._slow) { this._slow = true; G.hud.toast('Stop in the bay', 1.6); }
      } else { this._hot = false; this._slow = false; }
    }
    this.markersFor(o);
  }
  deliver(o, car) {
    const G = this.G, me = this.me, S = this.S, cond = condition(car), pay = payFor(o, cond);
    // out of it, and it's taken in
    G.brothers.toggleVehicle?.();
    if (G.brothers.vehicleOf(me)) return;   // (couldn't get out: try again next frame)
    G.traffic.remove(car);
    me.cash = Math.round((cash(me) + pay) * 100) / 100;
    S.done = (S.done || 0) + 1; S.earned = (S.earned || 0) + pay;
    o.car = null; this.drop(o, 'done');
    G.hud.banner(`Order delivered: ${o.name} · ${money(pay)}${cond < 0.98 ? ` (${Math.round(cond * 100)}% condition)` : ''}`, 'mission', 5);
    G.audio?.play?.('cash', me.x, me.y, me.z);
    G.save?.now?.();
  }
  // ---------------------------------------------------------------- the marks in the world: a soft column of light
  markersFor(o) {
    const want = o.stage === 'deliver' ? (o.drop && { k: 'drop', x: o.drop.x, z: o.drop.z, col: 0xffd24a }) : { k: 'find', x: o.x, z: o.z, col: 0x5ad1ff };
    const cur = this.markers.get(o.id);
    if (cur && (!want || cur.k !== want.k)) this.clearMarker(o.id);
    if (!want) return;
    let m = this.markers.get(o.id);
    if (!m) {
      const geo = new THREE.CylinderGeometry(1.6, 1.6, 26, 24, 1, true).translate(0, 13, 0);
      const mat = new THREE.MeshBasicNodeMaterial({ color: want.col, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      const ring = new THREE.Mesh(new THREE.RingGeometry(BAY_R - 0.5, BAY_R, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: want.col, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
      const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat)); if (want.k === 'drop') g.add(ring);
      g.traverse(n => { n.frustumCulled = false; });
      this.G.scene.add(g); m = { k: want.k, g }; this.markers.set(o.id, m);
    }
    const y = this.G.tiles.ground(want.x, want.z) ?? 0;
    m.g.position.set(want.x, y + 0.06, want.z);
    m.g.visible = !(o.stage === 'find' && o.car?.player);
  }
  clearMarker(id) { const m = this.markers.get(id); if (!m) return; m.g.removeFromParent(); m.g.traverse(n => { if (n.isMesh) { n.geometry.dispose(); n.material.dispose(); } }); this.markers.delete(id); }
  markersOff() { for (const id of [...this.markers.keys()]) this.clearMarker(id); }
  // ---------------------------------------------------------------- the map
  blips() {
    const o = this.active; if (!o) return [];
    if (o.stage === 'deliver' && o.drop) return [{ id: 'order-drop', cat: 'theft', icon: 'garage', x: o.drop.x, z: o.drop.z, name: o.drop.name, sub: `Deliver the ${o.name}`, big: true }];
    return [{ id: 'order-car', cat: 'theft', icon: 'car', x: o.x, z: o.z, name: o.name, sub: o.where, big: true }];
  }
  // ---------------------------------------------------------------- the Orders app (phone.js)
  phoneAct(arg) {
    const [a, id] = String(arg).split(':');
    if (a === 'take') this.accept(id);
    else if (a === 'drop') this.drop(this.S.list.find(o => o.id === id), 'cancel');
    else if (a === 'route') { const o = this.active; if (o) { const t = o.stage === 'deliver' ? o.drop : o; this.G.hud.nav.set({ x: t.x, z: t.z, name: t.name || o.name }); this.G.phone?.toggle?.(false); } }
  }
  phone() {
    const G = this.G, S = this.S, me = this.me, now = G.world.time, act = this.active;
    const left = o => { const h = Math.max(0, (o.until - now) / 3600); return h >= 1 ? `${Math.floor(h)} h left` : `${Math.round(h * 60)} min left`; };
    const card = o => {
      const d = Math.hypot(o.x - me.x, o.z - me.z), on = o.id === S.active;
      const needKey = o.kind === 'garage' && !G.houseGarages?.owned;
      return `<div class="phRace${on ? ' on' : ''}"><b>${esc(o.name)} · ${money(o.pay)}</b><span>${esc(o.where)} · ${distanceLabel(d)} · ${on && o.stage === 'deliver' ? 'take it to ' + esc(o.drop?.name || 'the lock-up') : left(o)}</span>
        ${needKey ? '<span class="phNote warn">Needs the GarageKey app</span>' : ''}
        <div class="phSeg">${on ? `<button data-act="orders" data-arg="route:${o.id}">Route</button><button data-act="orders" data-arg="drop:${o.id}">Drop it</button>` : `<button data-act="orders" data-arg="take:${o.id}">Take the job</button>`}</div></div>`;
    };
    return `<div class="phApp-head orders"><b>Orders</b><span>Dex · ${S.done || 0} delivered · ${money(S.earned || 0)} earned</span></div>
      <div class="phQuote"><p class="phLine">Cars to order. Find it, take it, get it to the lock-up on the order without a scratch and with nobody on your tail. Dents cost you.</p></div>
      ${S.list.length ? S.list.map(card).join('') : '<p class="phNote">Nothing on just now. Dex will message when a buyer wants something.</p>'}
      ${act ? '' : '<p class="phNote">Take one job at a time. The garage jobs pay more, but you need the GarageKey app for the door.</p>'}`;
  }
}
