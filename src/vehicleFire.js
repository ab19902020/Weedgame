// Vehicles on fire, and blowing up.
//
// Put rounds into a car's bonnet (about seven from a pistol; a motorbike's engine and tank, about four) or smash it
// up badly enough and the engine smokes, a wisp from under the bonnet thickening and darkening, and then it catches.
// The fire starts in the engine bay, licking out round the bonnet and through the grille, and spreads back: through
// the bulkhead into the cabin (the windows glow orange from inside), then the whole car, black smoke pouring off it.
// The driver bails out and runs. Some seconds later the fuel tank goes: a white flash that lights up the street, a
// fireball rolling up into a column of black smoke, a ring of dust blown out over the ground, glass, panels and burning
// bits flung out in arcs, the windows of the cars around it shattering. The car itself is thrown into the air, spinning,
// and comes down a blackened shell on its rims, still burning. Anyone close is killed outright; further out they're
// knocked flat; the cars beside it are shoved and dented, and catch too if they're close enough (and go up in turn).
// Shooting a car that's already alight sets it off sooner. A hole in the tank (rounds into the back of the car) has
// it alight from the rear. Rounds into anything that isn't a car (a pedal bike) do nothing of the kind.
//
// The fire brigade comes to it (emergency.js): if they get the hose on it before it goes up, it doesn't; and they put
// out what's left of a car that has. Left alone, a wreck burns down and smoulders out over a couple of minutes.
// Fires, smoke and light: fireFx.js. Burnt shells: the car shaders (carModel.js, vehicles.js, heroCars.js).
import { armourK } from './carCustom.js';
import * as THREE from 'three/webgpu';
import { People } from './characters.js';
import { wheelPosts } from './vehicles.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const SMOKE_AT = 0.45, IGNITE_AT = 1;
const pedal = v => v.def?.prof === 'cycle' || v.def?.prof === 'scooter';   // (no petrol: they don't burn)
const bike = v => v.def?.wheels === 2;
const heavy = v => (v.def?.mass || 0) > 5000;

// (v0.90) the ground a burning bit can set alight (wildlifeSpecies.js LC): grass, woodland, farmland, park, garden, pitch,
// allotment, scrub, cemetery, brownfield
const FLAMMABLE = new Set([0, 5, 6, 7, 11, 13, 14, 15, 16, 18]);
export class VehicleFires {
  constructor(G) {
    this.G = G; this.list = new Set(); this.marks = []; this.scanT = 0; this.smokeT = 0;
    this._e = new THREE.Euler(); this._q = new THREE.Quaternion(); this._c = new THREE.Vector3();
  }
  // ---------------------------------------------------------------- what sets them off
  // a round into a vehicle (combat.js). zone: 0 front, 1 rear, 2/3 sides
  shot(v, zone, w, by) {
    if (!v?.def || pedal(v) || v.burnt) return;
    if (v.armoured) { this.G.cashVans?.shot?.(v, zone, w); return; }   // (an armoured cash van: cashVans.js)
    const k = (w?.damage ?? 30) / 30;
    if (v.burning) { if (v.fire && !v.fire.exploded) v.fire.fuse = Math.max(0.15, v.fire.fuse - 0.55 * k); v.fire && (v.fire.by ||= by); return; }
    // the engine: under the bonnet (on a bike, it and the tank are most of what you can hit)
    if (zone === 0 || bike(v)) v.eng = Math.min(1.2, (v.eng || 0) + (bike(v) ? 0.13 : heavy(v) ? 0.035 : 0.075) * k);   // (half: twice the shots to set it going)
    // the tank: low down at the back
    if (zone === 1 && !bike(v)) v.tank = Math.min(1, (v.tank || 0) + 0.06 * k);
    if (by) v.lastHitBy = by;
    // (the one you're in takes a bit more, and gives you longer to get out)
    if ((v.eng || 0) >= (v.player ? 1.15 : IGNITE_AT)) this.ignite(v, { by, fuse: v.player ? rnd(11, 14) : bike(v) ? rnd(4.5, 6.5) : heavy(v) ? rnd(14, 18) : rnd(8.5, 12) });
    else if ((v.tank || 0) >= 1) this.ignite(v, { by, from: 'rear', fuse: rnd(7, 10) });
  }
  // a vehicle catches fire. o: { by (who's to blame), fuse (s until the tank goes; Infinity: it won't), from
  // ('front' the engine, 'rear' the tank), quiet (no 999 call) }
  ignite(v, o = {}) {
    if (!v?.def || pedal(v) || v.burnt || v.burning || v.dead) return false;
    const F = v.fire = { t: 0, heat: 0.18, spread: 0, fuse: o.fuse ?? rnd(10, 14), from: o.from || 'front', by: o.by ?? v.lastHitBy ?? null, exploded: false, post: 0, cool: 0, srcs: null, bail: v.player || v.parked ? null : rnd(0.6, 1.4) };
    v.burning = true; v.smoking = true;
    if (!v.player) Object.assign(v, { crashed: !v.parked, v: 0, brake: true, hazard: false });
    this.list.add(v);
    if (v.player) { this.G.hud.banner('Your car’s on fire — the engine’s dying. Get out and run before it goes up!', 'pursuit', 5); this.G.haptics?.rumble?.(0.8, 0.6, 400); }
    if (!o.quiet) this.G.emergency?.vehicleFire?.(v);
    // people further off stop to look (and get their phones out); anyone close runs
    this.G.peds?.disturb?.(v.x, v.z, 45, 'fire'); this.G.peds?.disturb?.(v.x, v.z, 14, 'blaze');
    return true;
  }
  // (v0.99.3) how much of the engine's left, 0..1, for a car on fire: it stutters (catching and cutting out a few times,
  // weaker each time) and dies in about two seconds, and stays dead (v.engineK, which the engine's sound follows too)
  engineK(v) {
    const F = v.fire; if (!F || F.out) return v.engineK ?? 1;
    const t = F.t, life = 2.2;
    if (t >= life || F.exploded) { v.engineK = 0; v.engineDead = true; return 0; }
    const fade = 1 - t / life, cough = t < 0.4 || Math.sin(t * 17) > 0.15 - t * 0.35 ? 1 : 0.1;
    return (v.engineK = Math.max(0, fade * cough));
  }
  // a hose on it (emergency.js): it doesn't go up while they're cooling it, and it's out when the heat's gone
  douse(v, dt, takes) {
    const F = v.fire; if (!F) return 0;
    F.cool = 0.4;
    F.heat = Math.max(0, F.heat - dt / takes);
    if (F.heat <= 0 && !F.out) this.out(v);
    return F.heat;
  }
  out(v) {
    const F = v.fire; if (!F) return;
    F.out = true; F.heat = 0; F.smoulder = F.smoulder ?? 30;
    v.burning = false; v.doused = true;   // (once it's out, it stays out)
    if (F.exploded || F.t > 6) this.char(v);
  }
  char(v) {
    if (v.burnt) return;
    Object.assign(v, { burnt: true, paint: 0x231f1c, lights: false, fullBeam: false, siren: false, lightsOnly: false, alarmT: 0, brake: false, hazard: false, ind: 0 });
    v.dmg = (v.dmg || [0, 0, 0, 0]).map(d => Math.max(d, 0.55));
    v.flat = [1, 1, 1, 1];
    if (!v.owner && !v.free && this.G.emergency && !this.G.emergency.wrecks.includes(v)) this.G.emergency.wrecks.push(v);
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G;
    // (v1.2.3) the blown-off wheels' tyres, burning where they lie
    if (this.wheelFires?.length) for (let k = this.wheelFires.length - 1; k >= 0; k--) {
      const f = this.wheelFires[k]; f.t -= dt;
      if (f.t <= 0 || !f.m.parent) { this.wheelFires.splice(k, 1); continue; }
      const p = f.m.position; Object.assign(f.src, { x: p.x, y: p.y - 0.2, z: p.z, heat: Math.min(0.6, f.t / 4) * 0.9, smoke: Math.min(1, f.t / 3) });
      G.fireFx?.burn(f.src, dt);
    }
    if ((this.scanT -= dt) <= 0) { this.scanT = 0.5; this.scan(0.5); }
    // smoking engines (not yet alight)
    if ((this.smokeT -= dt) <= 0) {
      this.smokeT = 0.1; const cam = G.camera.position;
      for (const v of G.traffic.list) {
        const e = v.eng || 0;
        if ((e < SMOKE_AT && !(v.smokeT > 0)) || v.burning || v.burnt || v.hidden || pedal(v)) continue;
        if ((v.x - cam.x) ** 2 + (v.z - cam.z) ** 2 > 110 * 110) continue;
        const S = v._smk || (v._smk = { heat: 0 }), k = clamp((e - SMOKE_AT) / (IGNITE_AT - SMOKE_AT), 0, 1);
        this.pose(v, S, bike(v) ? 0 : v.def.L / 2 - v.def.L * 0.16, v.def.H * 0.62, v.def.L * 0.12, v.def.W * 0.3);
        // (white-grey at first, steam and hot oil, going grey and then darker as it gets near to catching)
        S.heat = 0; S.smoke = 0.55 + k * 0.9 + (v.smokeT > 0 ? 0.4 : 0); S.dark = 0.8 - k * 0.48; S.h = 0.6; S.density = 0.6 + k * 0.28; S.smokeRate = 1;
        G.fireFx.burn(S, 0.1);
      }
    }
    for (const v of [...this.list]) {
      const F = v.fire;
      if (!F || v.dead || !G.traffic.byId.has(v.id)) { this.list.delete(v); continue; }
      F.t += dt;
      if (F.bail != null && F.t >= F.bail) { F.bail = null; this.bailOut(v); }
      if (!F.out && (F.scare = (F.scare || 0) - dt) <= 0) { F.scare = 1.5; G.peds?.disturb?.(v.x, v.z, 13, 'blaze'); }   // (nobody hangs about next to it)
      if (v._air) this.fly(v, dt);
      if (!F.out) {
        if (F.cool > 0) F.cool -= dt;
        else if (!F.exploded) {
          // taking hold: hotter, and spreading back from where it started
          F.heat = Math.min(1, F.heat + dt * 0.11);
          F.spread = Math.min(1, F.spread + dt / Math.max(7, Math.min(F.fuse === Infinity ? 24 : F.fuse * 0.85, 24)));
          F.fuse -= dt;
          // (v0.99.3) engulfed: the paint blisters and burns off and the glass goes before the tank does
          if (!v.burnt && F.spread > 0.8 && F.t > 7) { this.char(v); v.burning = true; }
          if (v.player && F.fuse < 3.2 && !F.warned) { F.warned = true; G.hud.banner('It’s going to blow!', 'pursuit', 2.5); }
          if (F.fuse <= 0) this.explode(v);
          else if (F.fuse === Infinity && F.t > 150) this.out(v);   // (a fire that won't go up burns itself out)
        } else {
          // the wreck burns on, then down, then out
          F.post += dt;
          F.heat = F.post < 25 ? 1 : Math.max(0, 1 - (F.post - 25) / 95);
          if (F.heat <= 0) this.out(v);
        }
      } else if ((F.smoulder -= dt) <= 0) { this.list.delete(v); v.fire = null; v.smoking = false; continue; }
      this.draw(v, F, dt);
    }
    if (this.after?.length) this.afterFx(dt);
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const m = this.marks[i], cam = G.camera.position;
      if (Math.hypot(m.position.x - cam.x, m.position.z - cam.z) > 420) { G.scene.remove(m); m.geometry.dispose(); this.marks.splice(i, 1); }
    }
  }
  // badly damaged vehicles catch: a wrecked engine goes up; a car smashed in all round smokes for a few seconds first
  scan(dt) {
    const G = this.G, f = G.focus;
    for (const v of G.traffic.list) {
      if (v.burning || v.burnt || v.doused || !v.dmg || pedal(v) || v.hidden) continue;
      if (v.racer && G.racing?.race) continue;   // (no car catches fire mid-race)
      if (Math.hypot(v.x - f.x, v.z - f.z) > 260) continue;
      const d = v.dmg, total = d[0] + d[1] + d[2] + d[3], e = v.eng || 0;
      // (the one you're driving: only once the engine's completely gone)
      if (v.player) { if (e >= 1.15) this.ignite(v, { fuse: rnd(12, 15), by: null }); continue; }
      if (e >= IGNITE_AT) { this.ignite(v, { fuse: bike(v) ? rnd(5, 7) : rnd(11, 15) }); continue; }
      if (total < 3.6) { v.smokeT = 0; continue; }
      v.smoking = true; v.smokeT = (v.smokeT || 0) + dt;
      if (v.smokeT >= 16) this.ignite(v, { fuse: rnd(12, 16) });
    }
  }
  // a burn source on the vehicle: at local (ax along it, up above the ground under it), half extents hx, hz
  pose(v, S, ax, up, hx, hz) {
    const c = Math.cos(v.heading), s = Math.sin(v.heading), base = (v.y || 0) - (v.onRoof ? v.def.H : 0);
    S.x = v.x + c * ax; S.z = v.z + s * ax; S.y = base + up; S.heading = v.heading; S.hx = hx; S.hz = hz;
    return S;
  }
  draw(v, F, dt) {
    const G = this.G, L = v.def.L, W = v.def.W, H = v.def.H, B = bike(v);
    const cam = G.camera.position; if ((v.x - cam.x) ** 2 + (v.z - cam.z) ** 2 > 260 * 260) return;
    const S = F.srcs || (F.srcs = [{}, {}, {}, {}]);
    const heat = F.out ? 0 : F.heat, k = F.exploded ? 1 : F.spread, rear = F.from === 'rear';
    const steam = F.out || F.cool > 0;
    if (B) {
      // a bike: it's all one fire, the tank and the engine together
      this.pose(v, S[0], 0, v.onSide ? 0.15 : 0.45, L * 0.3, 0.3);
      Object.assign(S[0], { heat, h: 1.1, smoke: heat * 0.9 + (steam ? 0.5 : 0), dark: steam ? 0.6 : 0.05, embers: 1, rate: 0.9, size: 0.9 });
      G.fireFx.burn(S[0], dt);
    } else {
      // engine bay, cabin, boot (the far end from where it started catches last), and once the tank's gone a pool of
      // burning fuel under it all
      const ends = [L / 2 - L * 0.15, -L * 0.03, -L / 2 + L * 0.15];
      if (rear) ends.reverse();
      const w = [1, smooth((k - 0.22) / 0.35), smooth((k - 0.58) / 0.35)];
      for (let j = 0; j < 3; j++) {
        const s = this.pose(v, S[j], ends[j], j === 1 ? H * 0.42 : H * 0.5, L * (j === 1 ? 0.17 : 0.13), W * 0.36);
        const hj = heat * w[j];
        Object.assign(s, { heat: hj, h: (j === 1 ? 1.25 : 0.95) * (heavy(v) ? 1.5 : 1) * (F.exploded ? 1.1 : 1), smoke: hj * 1.1 + (steam && w[j] > 0.1 ? 0.45 : 0), dark: steam ? 0.6 : F.exploded ? 0.02 : 0.06,
          embers: 0.8, rate: 1, size: 1, density: 0.85, smokeRate: j === 1 ? 1.3 : 1 });
        if (hj > 0.01 || s.smoke > 0.01) G.fireFx.burn(s, dt);
      }
      const pool = F.exploded ? heat * (F.post < 30 ? 1 : 0.6) : rear ? heat * 0.5 : 0;
      if (pool > 0.02) {
        const s = this.pose(v, S[3], -L * 0.08, 0.04, L * 0.34, W * 0.36);   // (v0.90: under the car, not spread round it)
        Object.assign(s, { heat: pool * 0.7, h: 0.6, smoke: pool * 0.3, dark: 0.03, embers: 0.3, rate: 0.8, size: 0.85 });
        G.fireFx.burn(s, dt);
      }
    }
    // the fire's light on everything round it, flickering
    if (heat > 0.02) {
      const t = G.fireFx.time, fl = 0.8 + 0.12 * Math.sin(t * 13.7 + v.x) + 0.08 * Math.sin(t * 31.3 + v.z);
      G.fireFx.light(v.x, (v.y || 0) + (B ? 0.9 : H * 0.9), v.z, 1, 0.5, 0.15, (1.6 + 1.3 * k) * heat * fl * (heavy(v) ? 1.4 : 1), 9 + 6 * k);
    }
  }
  // the driver (or rider) gets out and runs
  bailOut(v) {
    const G = this.G;
    if (v.player || v.law || v.parked) return;   // (a parked car's empty, or it's the other brother sat in it)
    // (out of the driver's door, on the right)
    const h = v.heading, B = bike(v), sx = -Math.sin(h), sz = Math.cos(h), off = B ? 0.7 : v.def.W / 2 + 0.45;
    const x = v.x + sx * off + Math.cos(h) * (B ? 0 : v.def.L * 0.08), z = v.z + sz * off + Math.sin(h) * (B ? 0 : v.def.L * 0.08);
    const net = G.net, w = net.nearest(x, z, 40, e => net.walkable(e));
    const p = { id: 'p' + (G.peds.nextId++), x, y: v.y, z, heading: Math.atan2(sz, sx), look: People.randomLook(Math.random), speed: 1.3, speedNow: 0, mode: 'walk', t: 0, phase: 0, alpha: 1, visible: true,
      h: w ? w.e * 2 : v.h, s: w ? w.s : v.s, sideSign: w?.side || 1, lane: 0 };
    p.y = G.tiles.ground(x, z, v.y + 1) ?? v.y;
    p.reactT = 9 + Math.random() * 4; p.reactHeading = Math.atan2(v.z - z, v.x - x); p.reactPose = 'flee';
    G.peds.list.push(p);
    v.occupied = false; v.driverOut = true;
    if (B) { G.carjack?.knockDown?.(v, h + Math.PI / 2, 2); v.onSide = true; }
    G.audio?.play?.('Car_Door_Open', v.x, v.y + 1, v.z, 0.5);
  }
  // ---------------------------------------------------------------- the explosion
  // from: the blast that set it off (a rocket, a grenade, the car next to it), if not its own tank
  explode(v, by = null, from = null) {
    if (!v?.def || pedal(v) || v.dead) return;
    if (v.armoured) { this.G.cashVans?.blast?.(v); return; }
    let F = v.fire;
    if (!F) {
      // Direct detonation (e.g. RPG / grenade) on an un-ignited vehicle: initialize fire state safely
      if (!this.ignite(v, { by, fuse: 0, quiet: true })) return;
      F = v.fire;
    }
    const G = this.G, B = bike(v), k = B ? 0.7 : heavy(v) ? 1.45 : 1;
    if (!F || F.exploded) return;
    if (by && !F.by) F.by = by;
    F.exploded = true; F.heat = 1; F.spread = 1; F.post = 0; F.bail = null;
    const x = v.x, z = v.z, y = G.tiles.ground(x, z, (v.y || 0) + 1) ?? v.y ?? 0;
    const back = F.from === 'rear' ? -0.6 : 0.3, cx = x + Math.cos(v.heading) * back, cz = z + Math.sin(v.heading) * back;
    this.debris(v, x, y, z, k);
    if (!B) this.wheelsOff(v, y, from);
    // in it: that's that
    const wasPlayer = v.player, me = G.brothers?.me;
    if (wasPlayer || me?.vehicle === v.id) G.wanted?.hurt?.(1000, x, z, F.by && F.by !== 'player' ? F.by : null);
    this.char(v);
    // (v0.99.3) and the shell's blown about: the panels bowed out, the roof and ends crumpled
    v.dmg = v.dmg.map(d => Math.max(d, 0.72 + Math.random() * 0.28));
    if (!wasPlayer) {
      G.carDyn?.loose?.delete(v);
      Object.assign(v, { crashed: !v.parked, occupied: false, v: 0 });
      this.launch(v, k, from);
    }
    this.boom(cx, y + (B ? 0.4 : v.def.H * 0.45), cz, k, F.by, v, (B ? 2.2 : heavy(v) ? 5.5 : 3.6) * (0.9 + Math.random() * 0.2));
    // (v0.89) and after the bang: a tyre or the fuel lines going too, burning fuel spreading under the wreck, and
    // burning bits thrown out that trail smoke and keep burning where they land
    this.after ||= [];
    const pops = B ? 1 : 1 + Math.floor(Math.random() * 3);
    // (v0.99.3: t counts up from minus the delay: they were all going off with the main blast)
    for (let i = 0; i < pops; i++) this.after.push({ kind: 'pop', t: -(rnd(0.35, 2.2) + i * 0.4), v, lx: rnd(-0.45, 0.45) * v.def.L, lz: rnd(-0.5, 0.5) * v.def.W, k: rnd(0.25, 0.45) });
    // the fuel left in the tank and the lines going a beat after the first blast: a second, rolling fireball out of the wreck
    if (!B) this.after.push({ kind: 'pop', t: -rnd(0.22, 0.34), v, lx: (F.from === 'rear' ? 0.3 : -0.3) * v.def.L, lz: 0, k: 0.75 * k });
    // (v0.90: no pool of burning fuel spread over the road round it: the wreck burns, the tarmac doesn't)
    const nChunks = B ? 1 : 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < nChunks; i++) {
      const a = Math.random() * Math.PI * 2, sp = rnd(5, 12) * (from ? 1.3 : 1);
      this.after.push({ kind: 'chunk', t: 0, life: rnd(6, 12), x, y: y + 1, z, vx: Math.cos(a) * sp, vy: rnd(6, 12), vz: Math.sin(a) * sp, air: true, src: { heat: 0.7, hx: 0.25, hz: 0.25, h: 0.6, smoke: 0.9, dark: 0.03, embers: 0.6, light: 0.25, size: 0.6 } });
    }
    if ((v.law || v.kind === 'police') && F.by === 'player') G.events?.emit?.('copShot', {});
  }
  // a fuel tank (or a petrol pump) going up at (x, y, z): the fireball, the blast, the bang, the scorch on the ground
  boom(x, y, z, k = 1, by = null, src = null, mark = 3.6 * k) {
    const G = this.G, gy = G.tiles.ground(x, z, y + 1) ?? y - 0.5;
    G.fireFx.explosion(x, y, z, k, 'fuel');
    this.blast(x, gy + 0.8, z, k, by, src);
    this.scorch(x, gy, z, mark, src?.heading ?? Math.random() * 6.28);
    G.audio?.explosion?.(x, y + 0.5, z, k);
    const cam = G.camera.position, d = Math.hypot(x - cam.x, z - cam.z);
    G.brothers.cam.shake = Math.max(G.brothers.cam.shake || 0, clamp(1.35 - d / 45, 0, 1.1) * Math.min(1.2, k));
    if (d < 120) G.haptics?.rumble?.(clamp(1.1 - d / 90, 0.15, 1), clamp(1 - d / 110, 0.1, 0.9), 350 + 450 * clamp(1 - d / 80, 0, 1));
    G.peds?.disturb?.(x, z, 140, 'blaze');
    G.events?.emit?.('explosion', { x, y: gy, z, by, v: src });
  }
  // what flies: glass, bits of trim and plastic, a number plate, panels (the bonnet, a door) and lumps of the engine
  debris(v, x, y, z, k) {
    const D = this.G.breakables?.debris; if (!D) return;
    // (the panels in their paint, scorched; the bits of the engine black)
    const B = bike(v), h = B ? 0.6 : v.def.H * 0.55, paint = new THREE.Color(v.paint ?? 0x777777), pc = [paint.r * 0.3 + 0.02, paint.g * 0.3 + 0.02, paint.b * 0.3 + 0.02];
    if (!B) D.burst('glass', Math.round(70 * k), x, y + v.def.H * 0.7, z, 0, 4, 0, 7);
    D.burst('trim', B ? 2 : 4, x, y + h, z, 0, 8, 0, 6);
    D.burst('plastic', Math.round(16 * k), x, y + h, z, 0, 7, 0, 7);
    D.burst('chip', Math.round(24 * k), x, y + h, z, 0, 8, 0, 8, pc);
    D.burst('panel', B ? 1 : 3, x, y + h + 0.3, z, 0, 10, 0, 5, pc);
    D.burst('chunk', B ? 3 : 7, x, y + h, z, 0, 7, 0, 6);
    D.burst('plate', B ? 1 : 2, x, y + h * 0.6, z, 0, 6, 0, 5);
    D.spark(Math.round(46 * k), x, y + h, z, 0, 7, 0, 12);
  }
  // (v1.2.3) one to three of its wheels torn off by the blast (more off a rocket), flung out spinning, the tyre alight,
  // bouncing and rolling away down the road; the shell comes down tilted on to the corner it's lost
  wheelsOff(v, y, from = null) {
    const G = this.G, Bk = G.breakables; if (!Bk?.moving || !G.scene || !v.def) return;
    let posts; try { posts = wheelPosts(v); } catch (e) { return; }
    const nW = posts.length / 3; if (nW < 3) return;
    const want = Math.min(nW, (from ? 2 : 1) + Math.floor(Math.random() * 2)), order = [...Array(nW).keys()].sort(() => Math.random() - 0.5);
    this.wheelParts();
    const c = Math.cos(v.heading), s = Math.sin(v.heading), r = v.def.wr || 0.32, tw = v.def.tyre || 0.22;
    this.wheelFires ||= [];
    let sagR = 0, sagP = 0;
    for (const i of order.slice(0, want)) {
      v.lostW = (v.lostW || 0) | (1 << i);
      const lx = posts[i * 3], lz = posts[i * 3 + 1];
      sagP += Math.sign(lx) * 0.07; sagR += Math.sign(lz) * 0.09;
      const wx = v.x + c * lx - s * lz, wz = v.z + s * lx + c * lz;
      // out from the car's middle (and away from a rocket), up, fast
      let ox = wx - v.x, oz = wz - v.z; const ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol;
      if (from) { const fx = v.x - from.x, fz = v.z - from.z, fl = Math.hypot(fx, fz) || 1; ox = ox * 0.5 + fx / fl * 0.8; oz = oz * 0.5 + fz / fl * 0.8; }
      const sp = rnd(7, 15) * (from ? 1.3 : 1);
      const m = new THREE.Mesh(this.wheelGeo, this.wheelMat); m.castShadow = true;
      m.scale.set(r, r, tw); m.position.set(wx, y + r + 0.05, wz); m.rotation.y = -v.heading;
      G.scene.add(m);
      // (the sixteen most recent lie about; older ones go)
      (this.looseWheels ||= []).push(m); while (this.looseWheels.length > 16) this.looseWheels.shift().removeFromParent();
      const corners = []; for (let q = 0; q < 10; q++) { const a = q / 10 * Math.PI * 2; for (const zz of [-0.5, 0.5]) corners.push(new THREE.Vector3(Math.cos(a), Math.sin(a), zz)); }
      const vel = new THREE.Vector3(ox * sp, rnd(6, 11), oz * sp);
      const w = new THREE.Vector3(rnd(-6, 6), rnd(-4, 4), rnd(-14, 14));
      Bk.moving.push({ t: { data: { ox: 0, oz: 0 } }, e: { S: { snd: 'thud' } }, kind: 'toss', mesh: m, v: vel, w, corners, age: 0, rest: 0, keep: true });
      this.wheelFires.push({ m, t: rnd(6, 14), src: { heat: 0.55, hx: r * 0.7, hz: tw * 0.7, h: 0.7, smoke: 0.9, dark: 0.04, embers: 0.5, light: 0.25, size: 0.55 } });
      G.breakables?.debris?.spark?.(10, wx, y + r, wz, ox * 4, 3, oz * 4, 4);
    }
    v.sagR = sagR; v.sagP = sagP;
    // (a car that's got its wheels and wasn't thrown: let it drop on to the hub now)
    if (v.player) { v.roll = (v.roll || 0) + sagR; v.pitch = (v.pitch || 0) + sagP; }
  }
  // thrown up and spun by the blast; it comes down on its wheels (a bike on its side)
  launch(v, k, from = null) {
    // (about 2 m up for a car, a little more for a motorbike, a bus or a fire engine barely off the ground; a rocket
    // hit throws it higher, away from the blast, tipping it over the side away from it)
    const B = bike(v), m = v.def.mass || 1500, hitK = from ? 1.35 : 1, up = clamp(8.4 - m / 650, 3.2, 7) * (0.88 + Math.random() * 0.24) * hitK;
    let a = Math.random() * Math.PI * 2, lat = rnd(0.4, 1.6);
    if (from) { a = Math.atan2(v.z - from.z, v.x - from.x) + rnd(-0.35, 0.35); lat = rnd(2.5, 5.5); }
    this._e.set(v.roll || 0, -v.heading, v.pitch || 0, 'YXZ'); this._q.setFromEuler(this._e); this._c.set(0, v.def.H * 0.45, 0).applyQuaternion(this._q);
    // the blast's direction in the car's own frame: pushed from the side, it rolls; from an end, it pitches
    const rel = a - v.heading, side = Math.sin(rel), end = Math.cos(rel), spin = from ? rnd(2.2, 4.2) : 1;
    v._air = { cx: v.x + this._c.x, cy: (v.y || 0) + this._c.y, cz: v.z + this._c.z, vx: Math.cos(a) * lat, vy: up, vz: Math.sin(a) * lat,
      wp: from ? -end * spin : rnd(-0.8, 0.8), wr: from ? side * spin * (B ? 1.6 : 1) : rnd(-1.3, 1.3) * (B ? 1.6 : 1), wy: rnd(-0.9, 0.9), bounces: 0, settle: 0, hit: !!from };
    v.onSide = false; v.onRoof = false;
  }
  fly(v, dt) {
    const A = v._air, G = this.G, hc = v.def.H * 0.45, B = bike(v);
    if (A.settle > 0) {
      // down: easing on to its wheels (a bike on to its side), still turning about its middle
      A.settle -= dt; const e = 1 - Math.exp(-dt * 10);
      const want = B ? A.side * 1.42 : A.rest === 'roof' ? A.side * Math.PI : A.rest === 'side' ? A.side * Math.PI / 2 : 0, g = G.tiles.ground(A.cx, A.cz, A.cy + 1) ?? (A.cy - hc);
      // (the centre's height above the ground for how it lies: half the height on its wheels or roof, half the width on its side)
      const rest = A.rest === 'side' ? v.def.W * 0.5 : hc;
      v.roll += (want + (A.rest ? 0 : v.sagR || 0) - v.roll) * e; v.pitch += ((A.rest ? 0 : v.sagP || 0) - v.pitch) * e;
      A.cy += (g + (A.rest === 'side' ? rest : hc * Math.abs(Math.cos(want))) + (B ? 0.05 : 0) - A.cy) * e;
      this.place(v, A, hc);
      if (A.settle <= 0) { v.roll = want + (A.rest ? 0 : v.sagR || 0); v.pitch = A.rest ? 0 : v.sagP || 0; this.place(v, A, hc); v._air = null; if (B) { v.onSide = true; v.fallenBike = true; } if (A.rest === 'roof') v.onRoof = true; if (A.rest === 'side') v.onSide = true; }
      return;
    }
    A.vy -= 9.81 * dt; A.vx *= Math.exp(-0.4 * dt); A.vz *= Math.exp(-0.4 * dt);
    A.cx += A.vx * dt; A.cy += A.vy * dt; A.cz += A.vz * dt;
    v.pitch = (v.pitch || 0) + A.wp * dt; v.roll = (v.roll || 0) + A.wr * dt; v.heading += A.wy * dt;
    this.place(v, A, hc);
    const g = G.tiles.ground(A.cx, A.cz, A.cy + 1) ?? (A.cy - 5);
    if (A.vy < 0 && A.cy - hc * 0.85 <= g) {
      A.cy = g + hc * 0.85;
      const hard = -A.vy;
      G.audio?.shot?.('thud', A.cx, A.cz, clamp(hard / 8, 0.3, 1), g + 0.5);
      G.audio?.crash?.(A.cx, A.cz, clamp(hard / 10, 0.25, 0.8));
      G.breakables?.debris?.spark?.(12, A.cx, g + 0.2, A.cz, A.vx, 1, A.vz, 3);
      G.breakables?.debris?.burst?.('glass', 8, A.cx, g + 0.5, A.cz, A.vx, 1, A.vz, 2);
      for (let j = 0; j < 4; j++) G.fireFx.puff(A.cx + rnd(-1.5, 1.5), g + 0.3, A.cz + rnd(-1.5, 1.5), rnd(-2, 2), rnd(0.3, 1), rnd(-2, 2), 2.5, 1, 3, 0.55, 0, 0.5, 0, 2);
      const cam = G.camera.position, d = Math.hypot(A.cx - cam.x, A.cz - cam.z);
      G.brothers.cam.shake = Math.max(G.brothers.cam.shake || 0, clamp(0.5 - d / 60, 0, 0.5));
      A.bounces++;
      if (hard > 3.5 && A.bounces < 3) { A.vy = hard * 0.28; A.wp *= -0.4; A.wr *= -0.35; A.wy *= 0.5; A.vx *= 0.6; A.vz *= 0.6; }
      else {
        // (angles wrapped to the nearest turn, so it settles the short way round)
        const tw = Math.PI * 2, wrap = a => a - tw * Math.round(a / tw);
        v.roll = wrap(v.roll); v.pitch = wrap(v.pitch);
        A.settle = 0.55; A.side = Math.sign(v.roll) || 1;
        // (v0.89) it comes to rest the way it landed: on its wheels, on its side, or on its roof
        const r = Math.abs(v.roll);
        A.rest = B || !A.hit ? null : r > 2.2 ? 'roof' : r > 0.9 ? 'side' : null;   // (its own tank going up drops it back on its wheels; a rocket can flip it)
      }
    }
  }
  // the vehicle's origin (the ground under its wheels) from where its middle is and how it's turned
  place(v, A, hc) {
    this._e.set(v.roll, -v.heading, v.pitch, 'YXZ'); this._q.setFromEuler(this._e); this._c.set(0, hc, 0).applyQuaternion(this._q);
    v.x = A.cx - this._c.x; v.y = A.cy - this._c.y; v.z = A.cz - this._c.z;
  }
  // the blast on everything round it: people, Cal, other vehicles, street furniture
  blast(x, y, z, k, by, src) {
    const G = this.G, R = 10 * k, kill = 4.2 * k;
    // people (snapshot list so deaths/bails never mutate during iteration)
    for (const p of [...(G.peds?.list || [])]) {
      if (p.carried || p.gone) continue;
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d > R || Math.abs((p.y || 0) - y) > 6) continue;
      const dir = Math.atan2(dz, dx);
      if (d < kill) {
        G.peds.hurt(p, dir, 'shot', 1000, { lethal: true, big: true, zone: 'torso', s: 1.4, push: 2.6 * (1.3 - d / kill), by, how: 'explosion' });
      } else G.peds.hurt(p, dir, 'down', 25 + 70 * (1 - (d - kill) / (R - kill)), { push: 2.2 * (1 - d / R) + 0.6, by, how: 'explosion' });
    }
    // you
    const me = G.brothers?.me, inCar = me?.vehicle && me.vehicle !== src?.id;
    if (me && me.vehicle !== src?.id) {
      const d = Math.hypot(me.x - x, me.z - z);
      if (d < R && Math.abs((me.y || 0) - y) < 6) {
        const dmg = 135 * Math.pow(1 - d / R, 1.3) * (inCar ? 0.35 : 1);
        if (dmg > 1) G.wanted?.hurt?.(dmg, x, z, by && by !== 'player' ? by : null);
        if (!inCar && d < 7 * k && me.hp > 0) G.wanted?.knock?.(1.2 + (1 - d / (7 * k)) * 1.2, x, z, d < 2.5 * k ? 'close' : 'blast', 1.1 - d / (7 * k));
      }
    }
    // other vehicles: shoved away, dented on the side facing it, their glass in; close ones catch (and go up in turn)
    for (const o of [...(G.traffic?.list || [])]) {
      if (o === src || o.dead || o.hidden || !o.def) continue;
      const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz), RV = 8.5 * k; if (d > RV || Math.abs((o.y || 0) - y) > 5) continue;
      const f = 1 - d / RV, nx = dx / (d || 1), nz = dz / (d || 1);
      if (!o.dmg) o.dmg = [0, 0, 0, 0];
      const c = Math.cos(o.heading), s = Math.sin(o.heading), lx = -(nx * c + nz * s), lz = -(-nx * s + nz * c);
      const zone = Math.abs(lx) / o.def.L > Math.abs(lz) / o.def.W ? (lx > 0 ? 0 : 1) : (lz > 0 ? 3 : 2);
      o.dmg[zone] = Math.min(1, o.dmg[zone] + f * 0.9 * armourK(o));
      if (pedal(o)) { if (!o.fallenBike && !o.player) G.carjack?.knockDown?.(o, Math.atan2(nz, nx), 6 * f); continue; }
      o.eng = Math.min(1.2, (o.eng || 0) + f * 0.75);
      if (f > 0.25 && !o.burnt) G.breakables?.debris?.burst?.('glass', Math.round(10 + 20 * f), o.x, (o.y || 0) + o.def.H * 0.7, o.z, nx * 3, 1.5, nz * 3, 2);
      if (!o.burnt && (o.parked || o.kind === 'parked') && !o.player && !(o.alarmT > 0) && G.combat?.alarms) { o.alarmT = 14; G.combat.alarms.add(o); }
      if (o.player && o.ph) { o.ph.vx += nx * 9 * f; o.ph.vz += nz * 9 * f; o._kick = [rnd(-1, 1) * f * 6, (nx * -Math.sin(o.heading) + nz * Math.cos(o.heading)) * f * 8]; }
      else if (!o._air && G.carDyn?.makeLoose && !o.burnt && (o.def.mass || 1500) < 5000) {
        const ph = G.carDyn.makeLoose(o), push = 11 * f * Math.sqrt(1500 / (o.def.mass || 1500));
        ph.vx += nx * push; ph.vz += nz * push; ph.w += rnd(-1, 1) * 1.8 * f; o._kick = [rnd(-1, 1) * f * 6, f * 8];
        if (!o.parked) { o.crashed = true; o.v = 0; }
      }
      // (to its near end, about: a car parked nose to tail with it is 3-4 m off)
      const dn = Math.max(0, d - (o.def.L || 4) * 0.4);
      if (!o.burning && !o.burnt && (dn < 4.6 * k || (dn < 6 * k && Math.random() < 0.5) || o.eng >= 1)) this.ignite(o, { by, fuse: rnd(3, 6.5), quiet: true });
    }
    this.props(x, y, z, k);
  }
  // street furniture: bins and benches thrown, fence panels blown down, lamp lanterns blown out, leaves off the trees
  props(x, y, z, k) {
    const Br = this.G.breakables; if (!Br?.gather) return;
    const list = this._props || (this._props = []); list.length = 0;
    Br.gather(x, z, y, 9 * k, list);
    for (const c of list) {
      const e = c.b; if (!e || e.broken) continue;
      const ex = e.ax != null ? (e.ax + e.bx) / 2 : e.x, ez = e.az != null ? (e.az + e.bz) / 2 : e.z;
      const dx = ex - x, dz = ez - z, d = Math.hypot(dx, dz), nx = dx / (d || 1), nz = dz / (d || 1), f = 1 - d / (9 * k);
      if (f <= 0) continue;
      try {
        if (e.kind === 2 || e.kind === 3 || e.kind === 4 || e.kind === 8) { if (f > 0.25) { e.broken = true; Br.prop(e, nx, nz, 5 + 12 * f, 4 + 8 * f, ex, ez); Br.sound?.(e.S.snd, ex, ez, 0.6); } }
        else if (e.kind === 20) { if (f > 0.3) Br.shoot(e, { x: e.x, y: e.y + e.h - 0.4, z: e.z }, { x: nx, y: 0, z: nz }); }
        else if (e.kind === 7 || e.kind === 10 || e.kind === 22) { if (f > 0.6) { e.broken = true; Br.prop(e, nx, nz, 6, 3, ex, ez); } }
        else if (e.kind === 9) { if (f > 0.72) { e.broken = true; Br.prop(e, nx, nz, 9, 6, ex, ez); Br.sound?.('brick', ex, ez, 0.7); } }
        else if (e.kind === 21 || e.kind === 23) Br.bump?.(e, 8 * f + 4);
      } catch (err) { console.warn('blast prop', err); }
    }
  }
  // a blackened patch on the road where it went up
  // the explosion's aftermath (v0.89): secondary pops, the burning fuel pool, burning bits flying and burning down
  afterFx(dt) {
    const G = this.G, L = this.after;
    for (let i = L.length - 1; i >= 0; i--) {
      const e = L[i];
      e.t += dt;
      if (e.kind === 'pop') {
        if (e.t < 0) continue;
        const v = e.v, c = Math.cos(v.heading), sn = Math.sin(v.heading), x = v.x + c * e.lx - sn * e.lz, z = v.z + sn * e.lx + c * e.lz, y = (v.y || 0) + 0.6;
        G.fireFx.explosion(x, y, z, e.k, e.fx || 'pop');
        G.audio?.explosion?.(x, y, z, e.k * 0.6);
        const cam = G.camera.position, d = Math.hypot(x - cam.x, z - cam.z);
        G.brothers.cam.shake = Math.max(G.brothers.cam.shake || 0, clamp(0.5 - d / 60, 0, 0.4));
        if (d < 60) G.haptics?.rumble?.(0.5, 0.35, 160);
        L.splice(i, 1); continue;
      }
      if (e.kind === 'chunk' && e.air) {
        e.vy -= 9.81 * dt; e.vx *= Math.exp(-0.3 * dt); e.vz *= Math.exp(-0.3 * dt);
        e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
        // a trail: flame on it and a thread of smoke behind
        if ((e._tr = (e._tr || 0) - dt) <= 0) { e._tr = 0.045; G.fireFx.puff?.(e.x, e.y, e.z, 0, 0.6, 0, 2.2, 0.25, 1.2, 0.05, 0.6, 0.7, 0, 1); G.fireFx.flame?.(1, e.x, e.y, e.z, 0, 0.5, 0, 0.35, 0.35, 0.15, 1, 3, 1.4, 1, 0); }
        const g = G.tiles.ground(e.x, e.z, e.y + 1);
        if (g != null && e.y <= g + 0.1 && e.vy < 0) {
          e.air = false; e.y = g; e.t = 0; G.breakables?.debris?.spark?.(8, e.x, g + 0.1, e.z, e.vx * 0.2, 1, e.vz * 0.2, 3);
          // (v0.90) where it lands decides whether anything burns: on grass, scrub, woodland or a garden the bit sets a
          // small patch going for a while; on tarmac, paving, concrete or water it just smokes and goes out
          const lc = G.tiles.landcover?.(e.x, e.z);
          e.soft = FLAMMABLE.has(lc);
          if (!e.soft) { e.life = 1.2; e.src.heat = 0; e.src.embers = 0.2; }
          else { e.life = rnd(5, 9); e.src.hx = e.src.hz = 0.45; }
        }
        continue;
      }
      // burning on the ground: a fuel pool or a fallen bit, dying down over its life
      const life = e.life || 8, k = Math.max(0, 1 - e.t / life);
      if (k <= 0) { L.splice(i, 1); continue; }
      const S = e.src; S.x = e.x; S.y = e.y; S.z = e.z; S.heading = e.heading || 0;
      S.heat = e.kind === 'chunk' && !e.soft ? 0 : 0.7 * Math.min(1, k * 1.6); S.smoke = e.kind === 'chunk' && !e.soft ? 0.35 * k : S.heat * 0.8;
      const cam = G.camera.position;
      if ((e.x - cam.x) ** 2 + (e.z - cam.z) ** 2 < 160 * 160) G.fireFx.burn(S, dt);
    }
  }
  wheelParts() {
    if (!this.wheelGeo) {
      // tyre: a fat cylinder; the rim inside it, wider and paler; turned so its axle runs across the car (z)
      const tyre = new THREE.CylinderGeometry(1, 1, 1, 22, 1); tyre.rotateX(Math.PI / 2);
      const rim = new THREE.CylinderGeometry(0.64, 0.64, 1.06, 14, 1); rim.rotateX(Math.PI / 2);
      const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.toNonIndexed ? g.toNonIndexed() : g; };
      const parts = [col(tyre, [0.03, 0.028, 0.026]), col(rim, [0.16, 0.1, 0.07])];
      const pos = [], nor = [], cl = [];
      for (const g of parts) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); cl.push(...g.attributes.color.array); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
      this.wheelGeo = g; this.wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.2 });
    }
  }
  scorchMat() {
    if (!this._scorchMat) {
      const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(8,7,6,0.92)'); r.addColorStop(0.45, 'rgba(14,12,10,0.75)'); r.addColorStop(0.8, 'rgba(20,18,16,0.3)'); r.addColorStop(1, 'rgba(20,18,16,0)');
      g.fillStyle = r; g.fillRect(0, 0, 128, 128);
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, d = 30 + Math.random() * 34, s = 4 + Math.random() * 9; g.beginPath(); g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, s, 0, 6.283); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fill(); }
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const m = this._scorchMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: 0xffffff });
      m.polygonOffset = true; m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -4;
    }
    return this._scorchMat;
  }
  // (v1.7.4) a blown-off wheel and a scorch mark, for app.js to draw behind the loading screen so their shaders are
  // built then and not as the first car goes up
  warmMeshes() {
    if (typeof document === 'undefined') return [];
    this.wheelParts();
    const w = new THREE.Mesh(this.wheelGeo, this.wheelMat); w.castShadow = true; w.scale.setScalar(0.05);
    const g = new THREE.PlaneGeometry(0.1, 0.1); g.rotateX(-Math.PI / 2);
    const sc = new THREE.Mesh(g, this.scorchMat()); sc.position.y = 0.1; sc.renderOrder = 2;
    return [w, sc];
  }
  scorch(x, y, z, size, heading) {
    const G = this.G;
    if (typeof document === 'undefined') return;
    this.scorchMat();
    const geo = new THREE.PlaneGeometry(size, size * 0.8); geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, this._scorchMat); mesh.position.set(x, y + 0.025, z); mesh.rotation.y = -heading + Math.random() * 0.6; mesh.renderOrder = 2;
    G.scene.add(mesh); this.marks.push(mesh);
    if (this.marks.length > 10) { const old = this.marks.shift(); G.scene.remove(old); old.geometry.dispose(); }
  }
  // ---------------------------------------------------------------- for others
  // the burning vehicle nearest (x, z) within r (audio.js: the roar and crackle of it)
  nearest(x, z, r = 60) {
    let best = null, bd = r;
    for (const v of this.list) { if (!v.burning) continue; const d = Math.hypot(v.x - x, v.z - z); if (d < bd) { bd = d; best = v; } }
    return best;
  }
}
