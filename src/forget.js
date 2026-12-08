// (v1.7.5) What you leave behind stops happening once you're well away from it.
//
// Before, everything you did stayed where you did it for the rest of the game, and in the save: a bike dropped at the
// motocross track was still lying there half an hour later, and ten buildings you'd set alight went on burning (fire
// engines driving out to them, the flames, the smoke and their lights all still being worked out) however far away
// you'd gone. Now, once a thing has been more than FAR metres from you for AWAY seconds without a break:
//   your own vehicles (Cal's car and bike, the estate's cars, anything you've bought) go back home: to where they
//     were first parked, or, for a bought one, a bay along the kerb beside Cal's car
//   anything else you'd driven and left (a dev spawn, a borrowed race car, a kart) is gone, from the save too
//   a burnt-out or burning vehicle is gone (Cal's car and bike, and the estate's cars, are back on the next load)
//   fires go out: buildings left burnt out, the fire board cleared, the crews and their engines gone
//   emergency calls still going out there end, and their vehicles go
// Come back within the minute and it's all still going on as you left it.
import { seatVehiclePose } from './drivingSurface.js';

export const FAR = 700, AWAY = 60;
const STEP = 2;

// your property: comes home rather than being cleared away
export const isProperty = v => !!(v.home || v.bought || v.estate || /^(cal-|leon-|estate|sale-)/.test(v.id || '') && (v.owner || /^(cal-|leon-)/.test(v.id)));

export class Forget {
  constructor(G) { this.G = G; this.t = 0; }
  // has o been far from (px, pz) for long enough? (k: seconds since the last look)
  gone(o, x, z, px, pz, k) {
    if ((x - px) ** 2 + (z - pz) ** 2 < FAR * FAR) { o._awayT = 0; return false; }
    o._awayT = (o._awayT || 0) + k;
    if (o._awayT < AWAY) return false;
    o._awayT = 0; return true;
  }
  update(dt) {
    if ((this.t += dt) < STEP) return;
    const k = this.t; this.t = 0;
    const G = this.G, me = G.brothers?.me;
    if (!me || G._needGround || G.traffic?.hold) return;
    const px = me.x, pz = me.z;
    let n = 0;
    // ---- vehicles you've had, and wrecks
    for (const v of [...G.traffic.list]) {
      if (v._reseat) this.reseat(v, px, pz);
      if (v.player || v.occupied || v.dead || v.racer || v.hidden || v.def?.air) continue;
      if (v.home && v.home.y == null && v.parked && Math.hypot(v.x - v.home.x, v.z - v.home.z) < 1.5 && Number.isFinite(v.y) && v.y !== 0) v.home.y = v.y;   // (its height, once it's been stood there)
      const wreck = v.burnt || v.burning || (v.fire && !v.fire.out) || v.fire?.exploded;
      if (!(v.free || v.owner || wreck)) continue;
      if (v.owner === 'Farmer' && !v.home) continue;   // (a farm's own: it stays on the farm)
      if (!this.gone(v, v.x, v.z, px, pz, k)) continue;
      this.vehicle(v, wreck); n++;
    }
    // ---- fires: the board (emergency.js), and buildings alight that nobody was called to (buildingDamage.js)
    const E = G.emergency;
    if (E) {
      for (const f of [...E.fires]) if (this.gone(f, f.x, f.z, px, pz, k)) { E.forgetFire?.(f); n++; }
      // calls still out there (a crew at a crash, an ambulance at a scene), the vehicle wherever it's got to
      for (const c of [...E.calls]) { const u = c.unit; if (u && !u.player && this.gone(c, u.x, u.z, px, pz, k)) { E.forgetCall?.(c); n++; } }
    }
    const BD = G.buildingDamage;
    for (const F of BD?.fires || []) if (!F.done && this.gone(F, F.cx, F.cz, px, pz, k)) { F.put = true; F.done = true; if (F.ef) F.ef = null; n++; }
    for (const b of BD?.list || []) if (b.fire > 0 && this.gone(b, b.cx, b.cz, px, pz, k)) b.fire = 0;
    if (n && G.save) G.save.dirty = true;
  }
  vehicle(v, wreck) {
    const G = this.G;
    if (!wreck && isProperty(v)) { this.home(v); return; }
    G.save?.taken?.delete?.(v.id);
    G.emergency && (G.emergency.wrecks = G.emergency.wrecks.filter(w => w !== v));
    G.carDyn?.loose?.delete?.(v);
    G.traffic.remove(v);
  }
  // back where it lives
  home(v) {
    const G = this.G;
    let H = v.home;
    if (!H) {
      // a bought one: the next free bay along the kerb from Cal's car, the other way from his bike
      const c = G.traffic.byId.get('cal-car'), base = c?.home || c; if (!base || !G.kerbPlace) return;
      for (let i = 0; i < 12 && !H; i++) {
        const d = -8 - i * 6.5, p = G.kerbPlace(base.x + Math.cos(base.heading) * d, base.z + Math.sin(base.heading) * d);
        if (!p || G.traffic.list.some(o => o !== v && Math.hypot(o.x - p.x, o.z - p.z) < 3.2)) continue;
        H = { x: p.x, z: p.z, heading: p.heading, y: null };
      }
      if (!H) return;
    } else if (Math.hypot(v.x - H.x, v.z - H.z) < 3) return;   // (it's home already)
    else if (G.traffic.list.some(o => o !== v && !o.dead && Math.hypot(o.x - H.x, o.z - H.z) < 2.5)) return;   // (something's in its spot: another time)
    Object.assign(v, { x: H.x, z: H.z, heading: H.heading, parked: true, sp: 0, v: 0, crashed: false, onSide: false, _air: false, target: null, brake: false, lights: false, alarmT: 0, _shuntT: 0 });
    if (v.ph) { v.ph.vx = v.ph.vz = v.ph.w = 0; if ('vy' in v.ph) v.ph.vy = 0; }
    if (v.vel) v.vel.x = v.vel.z = 0;
    G.carDyn?.loose?.delete?.(v);
    v.y = H.y ?? G.tiles?.ground?.(H.x, H.z) ?? v.y;
    v._reseat = H.y == null;   // (the ground there may not be loaded: it's seated on it when it is)
  }
  reseat(v, px, pz) {
    if (Math.hypot(v.x - px, v.z - pz) > 600) return;
    if (seatVehiclePose(this.G.tiles, v, v.def)) { v._reseat = false; if (v.home && v.home.y == null) v.home.y = v.y; }
  }
}
