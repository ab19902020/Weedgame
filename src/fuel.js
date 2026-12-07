// Fuel: every car has a tank (or a battery, propulsion.js) that empties as you drive, a gauge beside the
// speedometer, and the engine cuts out when it's dry. The petrol stations (www/world/interiors.json 'fuel', the
// forecourt canopies by the map's fuel-station shops) get pump islands, and a canopy where the world doesn't
// already draw one: pull up beside a pump, stop and Fill up (or Charge). Paid from the brother's cash (food.js).
// Stranded, you can ask for a roadside top-up.
import {batteryCapacity,isElectric,energyUsed} from './propulsion.js';
import { parodySite } from './brandParody.js';
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { cash, spend } from './food.js';

const TANK = { rangerover: 90, sports: 65, coupe: 60, hothatch: 50, hatch: 45, saloon: 60, estate: 60, suv: 70, van: 75, police: 60, moped: 7, dirtbike: 9, motorcycle: 15, bicycle: 0, bmx: 0, bus: 0, busS: 0, ...batteryCapacity };
const price = v => isElectric(v.model) ? .55 : 1.45;
const unit = v => isElectric(v.model) ? 'kWh' : 'L';
const FILL_RATE = 0.14;   // tank fractions a second at the pump
export const tankOf = v => TANK[v.model] ?? TANK[v.def?.like] ?? 55;   // (the new cars: their fleet twin's, vehicles.js `like`)
// (v1.6.8) the user's Meshy petrol stations (tools/props/meshy_forecourt_blender.py: the kiosk cut away, the slab, the
// canopy and two pump islands kept), on the stations the map draws no canopy for. In the model's own units: its
// footprint (x0 x1 along its X, y0 y1 along Meshy's Y, the cut kiosk side at +Y), the canopy's top, and each island
// [x, y, length], lying along X
const FORECOURTS = {
  modern: { file: 'props/fuel/modern.glb', x0: -0.922, x1: 0.922, y0: -0.953, y1: 0.03, top: 0.5, islands: [[-0.465, -0.49, 0.48], [0.37, -0.523, 0.36]] },
  plain: { file: 'props/fuel/plain.glb', x0: -0.824, x1: 0.823, y0: -0.952, y1: 0.2, top: 0.624, islands: [[-0.15, -0.027, 0.83], [-0.22, -0.65, 0.81]] },
};
const ROOF = 5.4;   // the canopy's top, metres
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return ((h >>> 0) % 1000) / 1000; };

export class Fuel {
  constructor(G) {
    this.G = G; this.stations = []; this.near = new Map(); this.filling = null; this.rescue = null; this.ready = false;
    this.group = new THREE.Group(); this.group.name = 'fuel stations'; G.scene.add(this.group);
    const M = (c, o = {}) => new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.55, ...o });
    this.mats = { plinth: M(0xb9b6ae, { roughness: 0.9 }), pump: M(0xf2f1ec), band: M(0x2f6f4a), charger: M(0x197381), dark: M(0x2a2c30), screen: new THREE.MeshBasicNodeMaterial({ color: 0x9fe0b0 }),
      roof: M(0xf4f4f2, { roughness: 0.4 }), fascia: M(0x2f6f4a, { roughness: 0.4 }), column: M(0xd8d8d4), hose: M(0x1a1a1a) };
    this.geo = { box: new THREE.BoxGeometry(1, 1, 1) };
  }
  load(list) {
    for (const s of list) {
      parodySite(s);   // Big Pump, Shill, Ozzo... (brandParody.js)
      // the canopy's axes: u along the long side, v across it
      const c = Math.cos(s.ang), sn = Math.sin(s.ang);
      s.u = s.long === 'u' ? [c, sn] : [-sn, c]; s.v = [-s.u[1], s.u[0]];
      // pump islands spaced along the long side, each lying across it, a lane each side
      const n = Math.max(1, Math.min(4, Math.round(s.L / 6.2))), len = Math.max(2.6, Math.min(4.6, s.D - 1.4));
      s.islands = [];
      for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * s.L - s.L / 2; s.islands.push({ x: s.x + s.u[0] * a, z: s.z + s.u[1] * a, len }); }
      s.title = s.name;
      if (s.draw) this.forecourt(s);
    }
    this.stations = list; this.ready = true;
  }
  // a Meshy forecourt laid on a station: its long side (the model's X) along the station's, scaled to a real canopy's
  // height and no bigger than the site, its open side (away from the cut kiosk) to the nearer road; the station's
  // islands become the model's own, each with its own axis
  forecourt(s) {
    const F = FORECOURTS[s.L / s.D > 1.3 ? 'modern' : 'plain'], w = F.x1 - F.x0, d = F.y1 - F.y0;
    const k = Math.min(ROOF / F.top, s.L / w, s.D / d), cx = (F.x0 + F.x1) / 2, cy = (F.y0 + F.y1) / 2;
    const net = this.G.net, road = (x, z) => net?.nearest?.(x, z, 80)?.d ?? 80;
    // (the kiosk's edge, +Y, goes on whichever side of the site is further from the road)
    const back = (sg) => road(s.x - sg * s.v[0] * s.D * 0.45, s.z - sg * s.v[1] * s.D * 0.45);
    const flip = back(-1) > back(1);
    const ex = flip ? [-s.u[0], -s.u[1]] : [s.u[0], s.u[1]], ey = flip ? [s.v[0], s.v[1]] : [-s.v[0], -s.v[1]];
    const at = (bx, by) => [s.x + k * ((bx - cx) * ex[0] + (by - cy) * ey[0]), s.z + k * ((bx - cx) * ex[1] + (by - cy) * ey[1])];
    s.model = { F, k, ex, rot: -Math.atan2(ex[1], ex[0]), pos: at(0, 0) };
    s.islands = F.islands.map(([x, y, len]) => { const [ix, iz] = at(x, y); return { x: ix, z: iz, len: len * k, ax: ex }; });
  }
  // ---------------------------------------------------------------- the tank
  level(v) {
    if (v.fuel == null) v.fuel = v.owner ? 1 : .85 + .15 * hash(v.id);
    return v.fuel;
  }
  hasTank(v) { return tankOf(v) > 0; }
  // called while you drive: burns fuel with distance and throttle; returns the throttle allowed (0 when dry)
  drive(v, dt, throttle) {
    if (!this.hasTank(v)) return throttle;
    const electric = isElectric(v.model);
    v.fuel = Math.max(0,this.level(v)-energyUsed(v.model,dt,v.sp||0,throttle));
    if (v.fuel <= 0) {
      if (!v.dryWarn) this.G.hud?.toast?.(v.model==='ebike' ? 'Battery empty · pedal power only' : electric ? 'Battery empty · request a charge' : 'Out of petrol · request fuel',4);
      v.dryWarn = true;
      return v.model==='ebike' ? throttle : 0;
    }
    if (v.fuel < .1 && !v.lowWarn) { v.lowWarn=true; this.G.hud?.toast?.(electric?'Low battery · find a charging forecourt':'Low fuel · find a petrol station',4); }
    if (v.fuel > .12) v.lowWarn=v.dryWarn=false;
    return throttle;
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    if (!this.ready) return;
    const G = this.G, B = G.brothers, me = B.me, v = B.vehicleOf(me);
    if ((this._nearT = (this._nearT || 0) - dt) <= 0) { this._nearT = 0.7; this.refreshNear(me); }
    this.ui();
    // which pump you're at (in a car, stopped, beside an island)
    this.at = null;
    if (v && this.hasTank(v) && Math.abs(v.sp || 0) < 0.8) {
      for (const s of this.stations) {
        if (Math.hypot(s.x - v.x, s.z - v.z) > s.L / 2 + 12) continue;
        for (const isl of s.islands) {
          const ax = isl.ax || s.v, dx = v.x - isl.x, dz = v.z - isl.z, along = dx * ax[0] + dz * ax[1], across = dx * ax[1] - dz * ax[0];
          if (Math.abs(along) < isl.len / 2 + 2.2 && Math.abs(across) > 0.8 && Math.abs(across) < 4.2) { this.at = s; break; }
        }
        if (this.at) break;
      }
    }
    // filling
    const f = this.filling;
    if (f) {
      if (!v || v !== f.v || Math.abs(v.sp || 0) > 0.8 || !this.at) this.stopFill('stopped');
      else {
        const T = tankOf(v), add = Math.min(1 - v.fuel, FILL_RATE * dt), cost = add * T * price(v);
        const total=f.cost+cost;
        const charge=(Math.round(total*100)-Math.round(f.cost*100))/100;
        if (!spend(me,charge)) this.stopFill('cash');
        else { v.fuel += add; f.litres += add * T; f.cost += cost; if (v.fuel >= 1-1e-9) { v.fuel = 1; this.stopFill('full'); } }
      }
    }
    // a mate on his way with a can
    if (this.rescue && G.time >= this.rescue.at) { const rv = this.rescue.v; rv.fuel = Math.max(rv.fuel || 0, 0.12); this.rescue = null; G.hud?.toast?.(isElectric(rv.model)?'Mobile charge delivered · 12% battery':'Fuel delivered · 12% tank', 5); }
  }
  stopFill(why) {
    const f = this.filling; if (!f) return; this.filling = null;
    const me = this.G.brothers.me;
    if (f.litres > 0.05) this.G.hud?.toast?.(`${why === 'full' ? 'Full' : why === 'cash' ? 'Out of cash' : 'Stopped'}: ${f.litres.toFixed(1)} ${unit(f.v)}, £${f.cost.toFixed(2)}. ${me.short} has £${cash(me).toFixed(2)}.`, 4);
  }
  press() {
    const G = this.G, me = G.brothers.me, v = G.brothers.vehicleOf(me); if (!v) return;
    if (this.filling) { this.stopFill('stopped'); return; }
    if (this.at) { if (this.level(v) >= 0.995) { G.hud?.toast?.('Already full.'); return; } this.filling = { v, litres: 0, cost: 0 }; return; }
    if (v.fuel <= 0 && !this.rescue) {
      if (!spend(me, 20)) { G.hud?.toast?.('Roadside assistance costs £20.'); return; }
      this.rescue = { v, at: G.time + 25 };
      G.hud?.toast?.('Roadside assistance requested · £20', 5);
    }
  }
  // the fuel gauge by the speedometer and the Fill up button
  ui() {
    const G = this.G, me = G.brothers.me, v = G.brothers.vehicleOf(me), sp = document.getElementById('speedo');
    if (!this.gaugeEl && sp) {
      this.gaugeEl = document.createElement('span'); this.gaugeEl.id = 'fuelGauge'; this.gaugeEl.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M4 3h9v18H4zM6 5v5h5V5zM14 8h2l3 3v7a2 2 0 0 1-4 0v-4h-1v-2h3v6h0V11.8L15.2 10H14z"/></svg><span class="fg-bar"><i></i></span>';
      sp.insertBefore(this.gaugeEl, sp.querySelector('i'));   // (the HUD writes the gear into the last element)
      this.btn = document.createElement('button'); this.btn.id = 'fuelBtn'; this.btn.hidden = true; this.btn.onclick = () => this.press();
      (document.getElementById('hud') || document.body).appendChild(this.btn);
    }
    if (!this.gaugeEl) return;
    const tank = v && this.hasTank(v);
    this.gaugeEl.hidden = !tank;
    if (tank) { const lv = this.level(v); this.gaugeEl.dataset.power = isElectric(v.model) ? 'EV' : 'Fuel'; this.gaugeEl.title = this.gaugeEl.dataset.power + ' ' + Math.round(lv * 100) + '%'; this.gaugeEl.querySelector('.fg-bar i').style.width = Math.round(lv * 100) + '%'; this.gaugeEl.classList.toggle('low', lv < 0.12); }
    let text = '';
    if (tank && this.filling) text = `${isElectric(v.model)?'Charging':'Filling'} · ${this.filling.litres.toFixed(1)} ${unit(v)} · £${this.filling.cost.toFixed(2)} · Stop`;
    else if (tank && this.at) { const need = (1 - v.fuel) * tankOf(v); text = v.fuel >= .995 ? `${this.at.title} · Full` : `${isElectric(v.model)?'Charge':'Fill up'} · ${need.toFixed(1)} ${unit(v)} · £${(need * price(v)).toFixed(2)}`; }
    else if (tank && v.fuel <= 0) text = this.rescue ? 'Assistance on its way…' : 'Request roadside top-up (£20)';
    if (this.btn.dataset.t !== text) { this.btn.dataset.t = text; this.btn.textContent = text; this.btn.hidden = !text; this.btn.classList.toggle('on', !!this.filling); }
  }
  // ---------------------------------------------------------------- the stations near you
  refreshNear(me) {
    for (const s of this.stations) {
      const d = Math.hypot(s.x - me.x, s.z - me.z), have = this.near.get(s.id);
      if (d < 260 && !have) { const g = this.build(s); if (g) this.near.set(s.id, g); }
      else if (d > 300 && have) { this.group.remove(have); this.near.delete(s.id); }
    }
  }
  build(s) {
    const T = this.G.tiles, y0 = T.ground(s.x, s.z); if (y0 == null) return null;
    const grp = new THREE.Group(), box = (w, h, d, x, y, z, rot, mat) => { const m = new THREE.Mesh(this.geo.box, mat); m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.y = rot; m.castShadow = true; m.receiveShadow = true; grp.add(m); return m; };
    if (s.model) {
      // (the Meshy forecourt: its own canopy and pumps, laid on the ground at the site's middle)
      const M = s.model;
      (this._fc ||= {})[M.F.file] ||= new Promise(ok => new GLTFLoader().load(M.F.file, g => { g.scene.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } }); ok(g.scene); }, undefined, () => ok(null)));
      this._fc[M.F.file].then(src => {
        if (!src) return;
        const o = src.clone(true); o.scale.setScalar(M.k); o.rotation.y = M.rot;
        o.position.set(M.pos[0], (T.ground(M.pos[0], M.pos[1]) ?? y0) + 0.03, M.pos[1]); grp.add(o);
      });
      this.group.add(grp);
      return grp;
    }
    const rot = -Math.atan2(s.v[1], s.v[0]);   // an island's length runs along v
    for (const isl of s.islands) {
      const g = T.ground(isl.x, isl.z) ?? y0;
      box(isl.len, 0.16, 1.1, isl.x, g + 0.08, isl.z, rot, this.mats.plinth);
      for (const k of [-0.28, 0.28]) {
        const px = isl.x + s.v[0] * isl.len * k, pz = isl.z + s.v[1] * isl.len * k;
        box(0.75, 1.85, 0.5, px, g + 0.16 + 0.925, pz, rot, this.mats.pump);
        box(0.77, 0.22, 0.52, px, g + 0.16 + 1.72, pz, rot, k>0?this.mats.charger:this.mats.band);
        for (const side of [-1, 1]) {
          box(0.42, 0.26, 0.02, px + s.u[0] * side * 0.26, g + 1.35, pz + s.u[1] * side * 0.26, rot, this.mats.screen);
          box(0.06, 0.35, 0.08, px + s.u[0] * side * 0.27 + s.v[0] * 0.25, g + 1.0, pz + s.u[1] * side * 0.27 + s.v[1] * 0.25, rot, this.mats.hose);
        }
      }
      // bollards at the island's ends
      for (const k of [-0.5, 0.5]) box(0.16, 0.8, 0.16, isl.x + s.v[0] * isl.len * k, g + 0.16 + 0.4, isl.z + s.v[1] * isl.len * k, rot, this.mats.band);
    }
    // the canopy, where the world doesn't already have one
    if (s.draw) {
      const H = 4.9, roofRot = -Math.atan2(s.u[1], s.u[0]);
      box(s.L, 0.35, s.D, s.x, y0 + H, s.z, roofRot, this.mats.roof);
      for (const side of [-1, 1]) box(s.L + 0.1, 0.7, 0.08, s.x + s.v[0] * side * s.D / 2, y0 + H + 0.05, s.z + s.v[1] * side * s.D / 2, roofRot, this.mats.fascia);
      for (const isl of s.islands) box(0.35, H, 0.35, isl.x, y0 + H / 2, isl.z, roofRot, this.mats.column);
    }
    this.group.add(grp);
    return grp;
  }
}
