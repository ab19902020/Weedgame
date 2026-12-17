import {bedAt} from './roomAccess.js';
import { aimingFromCar, assist } from './streetAssist.js';
import {quietDrive} from './propulsion.js';
// Cal Ward, the one playable character (the game had two brothers to swap between until v0.47; Cal has the
// fuller set of animations, his own standing idle and the better hold on a gun). Walking, running, driving,
// parking, and the third-person orbit camera. (`b` and `actor` stay arrays of one, `active` is always 0, so
// everything that asks for B.b[B.active] or B.actor[B.active] still works.)
import { lerpAngle } from './traffic.js';
import { pointInRing } from './tiles.js';
import { CAL } from './save.js';

const JACKETS = [0x314958, 0x765741, 0x294735, 0x653143], SKINS = [0xb48265, 0x895e46, 0xc39475];

import { HERO_CARS } from './heroCars.js';
import { cabinLayout } from './carInterior.js';
import { lightsWanted } from './lightsOn.js';
import { sightOf, ADS_TIME } from './optics.js';
import { groundUnder } from './carjack.js';
import * as Swim from './swim.js';
const SKY_PITCH = -Math.PI / 2 + 0.001; // Keep yaw defined when looking straight overhead.
export class Brothers {
  constructor(G, saved) {
    this.G = G;
    this.b = saved?.brothers?.length ? [saved.brothers[0]] : [{ ...CAL, x: 0, y: 0, z: 0, heading: 0, vehicle: null }];
    this.active = 0;
    this.cam = { yaw: saved?.camYaw ?? 0, pitch: 0.28, dist: 4.4, x: 0, y: 0, z: 0, lastUser: -10, fade: 0, foot: 0, car: 0, air: 0, cine: null };
    try { const m = JSON.parse(localStorage.getItem('greenCounty.camModes') || '{}'); this.cam.foot = m.foot | 0; this.cam.car = m.car | 0; this.cam.air = m.air | 0; } catch (e) { /* storage blocked */ }
    this.actor = [{ id: 'brother0', x: 0, y: 0, z: 0, heading: 0, speed: 0, phase: 0, look: this.lookFor(), visible: true, t: 0 }];
    this.vel = { x: 0, z: 0 };
    this.notice = null;
  }
  // (the crowd renderer's stand-in for him, at a distance: short crop, dark trousers, black shoes)
  lookFor() {
    const o = this.b[0].outfit || CAL.outfit;
    return { skin: SKINS[o.skin] ?? SKINS[0], hair: 0x2b1d14, top: JACKETS[o.jacket] ?? JACKETS[0], legs: 0x22252b, bald: o.hair === 1, bag: false, umbrella: 0x1a1a1a, h: 1.0,
      style: 1, female: false, face: 1, build: 0.38, shoe: 0, hood: false, cap: false, umbIdx: 0 };
  }
  get me() { return this.b[this.active]; }
  vehicleOf(b) { return b.vehicle ? this.G.traffic.byId.get(b.vehicle) : null; }
  // ------------------------------------------------------------------ per frame
  update(dt, input) {
    const G = this.G, me = this.me;
    this.stolenSweep(dt);
    const look = input.takeLook();
    // locked on to someone (combat.js targeting): the camera follows them, and a drag is a swipe to switch target
    // or move the aim to the head
    const lock = !me.vehicle && G.combat?.s?.[this.active]?.lock;
    if (lock && (look.dx || look.dy)) {
      const sw = G.combat.swipe && G.time - G.combat.swipe.t < 0.35 ? G.combat.swipe : (G.combat.swipe = { dx: 0, dy: 0, t: G.time });
      sw.dx += look.dx; sw.dy += look.dy;
    } else if (look.dx || look.dy) {
      // aiming (not locked): per-weapon sensitivity (ultra-fine when scoped on sniper 4x/8x)
      const aimNow = G.combat?.aiming?.(this.active), aw = aimNow ? G.combat.weapon(this.active) : null, ap = aw?.aimProfile;
      const A = G.aim || {}, mag = !!(ap?.scope || aw?.zoom);   // (v1.5.4: Settings › Aim & look, the ADS multipliers)
      const k = aimNow ? (ap ? (ap.scope && G.combat.scopeZoom === 2 ? (ap.sens2 || 0.11) : ap.sens) : (aw?.zoom ? 0.22 : 0.6)) * (mag ? A.scope ?? 1 : A.ads ?? 1) : 1;
      // (aiming, the view can tip further up: at people on a bridge or up a bank)
      this.cam.yaw += look.dx * 0.0062 * k; this.cam.pitch = Math.max(me.vehicle ? -0.25 : SKY_PITCH, Math.min(G.shipment?.active ? 1.38 : 1.1, this.cam.pitch + look.dy * 0.0045 * k)); this.cam.lastUser = G.time;
      // (v1.5.7) pulling down against the recoil uses up what would have settled back on its own
      const C0 = G.combat; if (C0?.recoilDebtP > 0 && look.dy > 0) C0.recoilDebtP = Math.max(0, C0.recoilDebtP - look.dy * 0.0045 * k);
      if (C0?.recoilDebtY && Math.sign(look.dx) === -Math.sign(C0.recoilDebtY)) { const d = look.dx * 0.0062 * k; C0.recoilDebtY = Math.abs(d) > Math.abs(C0.recoilDebtY) ? 0 : C0.recoilDebtY + d; }
    }
    const veh = this.vehicleOf(me);
    if(G.interiors?.homeTV?.seated){G.interiors.homeTV.updateSeat(dt);return;}
    if (G.breakIns?.holdStep(dt)) return;   // (v1.7.8: putting his boot through a door, breakIns.js)
    // held by the police (wanted.js): Tasered and down, hands up, being arrested, or wasted. No moving; in a car it
    // rolls to a stop under you
    if (G.wanted?.holding()) {
      const a = this.actor[this.active], H = G.wanted.hold;
      // This branch bypasses the normal on-foot camera and must leave scoped/first-person presentation.
      this.scopeActive = false; this.firstPerson = false; this.cam.aimBlend = 0;
      a.visible = true;
      const fov = this.cam.baseFov;
      if (fov && G.camera.fov !== fov) { G.camera.fov = fov; G.camera.updateProjectionMatrix(); }
      this.speedNow = 0; a.speed = 0; a.running = false; a.t += dt;
      if (veh) {
        G.carDyn.drive(veh, dt, { throttle: 0, brake: 0.6, steer: 0, handbrake: false, assists: 1 });
        me.x = veh.x; me.y = veh.y; me.z = veh.z; me.heading = veh.heading;
        this.followCam(dt, veh.x, veh.y + 1.5, veh.z, 8.5, null, 1, 0.3);
      } else {
        a.x = me.x; a.y = me.y; a.z = me.z; a.heading = me.heading; a.pose = H.kind === 'surrender' ? 'hands' : 'idle';
        this.followCam(dt, me.x, me.y + 1.55 - (a.down || 0) * 1.15, me.z, 4.8, null, 1, 0.45);
      }
      return;
    }
    // (v1.1.4) on a skateboard or a surfboard, boards.js moves him
    // (v1.4.9) at a boat's helm, boat.js does
    if (veh) this.drive(dt, input, veh); else if (G.parachute?.control(dt, input)) this.offFoot();   // (v1.5.5: or in the air on a parachute)
    else if (!G.boat?.control(dt, input) && !G.boards?.control(dt, input)) this.walk(dt, input);
    if (input.consume('camera')) this.cycleCamera(!!veh);
    if (input.consume('use')) {
      if (!veh && G.flight?.use()) { /* (v1.5.4) climbed into an aircraft, or the airfield's sales desk (flight.js) */ }
      else if (!veh && G.boat?.use()) { /* took the helm of a boat, or left it */ }
      else if (!veh && G.boards?.use()) { /* took, rode, stepped off or put down a board */ }
      else if (!veh && G.wanted?.canGiveUp() && !this.nearestVehicle()) G.wanted.giveUp();
      else if (!veh && G.houseGarages?.use()) { /* (v1.7.14) a garage door: GarageKey opens it (houseGarages.js) */ }
      else if (!veh && G.dealers?.use()) { /* (v1.3.4) a car for sale on a dealer's forecourt: its listing (dealers.js) */ }
      else if(!G.interiors?.use())this.toggleVehicle();
    }
    const a = this.actor[0]; a.look = this.lookFor(); a.visible = !me.vehicle;
  }
  walk(dt, input) {
    const G = this.G, me = this.me, a = this.actor[this.active];
    const ax = input.axis();
    const inMatch = !!G.shipment?.active;
    const matchAim = inMatch && G.combat.aiming(this.active);
    const run = (input.padRun || input.held.has('run')) && (!inMatch || (ax.y < -0.25 && !matchAim));
    // water: wade (slower the deeper it gets) and swim where it's over chest height
    const IN = G.interiors?.at(me);     // inside an enterable building (interiors.js)
    // (v1.6.8: indoors, a pool's water: Sonning House's, sonning.js)
    const inPool = IN?.waterAt ? IN.waterAt(me.x, me.z) : null;
    if (G.estate?.diving?.(this, dt)) return;   // (off the springboard, in the air)
    const lvl = IN ? inPool : G.tiles.waterLevel ? G.tiles.waterLevel(me.x, me.z) : null, gy0 = IN ? (inPool != null ? IN.floorAt(me.x, me.z, me.y) : me.y) : G.tiles.ground(me.x, me.z, me.y + 0.3);
    // (v1.6.2: out at sea past the streamed tiles there's no seabed to read: it's deep there, 20 m)
    const wdep = lvl != null ? (gy0 != null ? lvl - gy0 : 20) : 0;
    // (v1.6.2) in deep water he swims (swim.js: the crawl, Cross to swim hard, Circle to dive, under the water the
    // stick swims the way the camera looks); a fall into it takes him under
    if ((!IN || IN.waterAt) && Swim.enter(this, lvl, gy0, wdep)) { if (PKs(G)) G.parkour.stop(); Swim.step(this, dt, input, lvl, gy0, wdep); return; }
    const wade = me.swimming ? 0 : Math.max(0, Math.min(0.65, wdep * 0.55));
    if (me.drunk > 0) me.drunk = Math.max(0, me.drunk - dt / 150);   // wears off over a few minutes
    const tipsy = Math.max(0, Math.min(1, ((me.drunk || 0) - 2) / 7)), wob = tipsy * Math.sin(G.time * 1.3) * 0.45;
    // (v0.99.5) how he walks: crouched (parkour.js), limping when he's hurt (and a stagger, clutching himself, when
    // he's badly hurt), drunk, or, kept at a full push of the stick, a brisk walk; running is slower when he's hurt
    const PK = G.parkour, stick = Math.min(1, Math.hypot(ax.x, ax.y)), hp = me.hp ?? 100, hurtAgo = G.time - (G.wanted?.lastHurt ?? -99);
    if (run && PK?.crouch) PK.crouch = false;
    // (v1.5.5) down on one knee after a slide, until he moves off or stands
    // (he stays down a moment even with the stick held, then the stick takes him off in a crouch walk)
    const kneelHold = !!PK?.kneel && G.time - (PK.kneelAt ?? -9) < 0.45;
    if (PK && !kneelHold && (!PK.crouch || Math.hypot(ax.x, ax.y) > 0.2)) PK.kneel = false;
    this.briskT = !run && stick > 0.9 ? (this.briskT || 0) + dt : 0;
    // (v1.6.3) his own walk unless he's really hurt: the limp came on below half health and for four seconds after any
    // knock, and in a Shipment match (no healing there) it stayed on, so it read as his normal walk. Now a limp only
    // below 35 (the stagger below 18), and the brisk walk's clip (stiff, sped up 1.6 times) is gone: the walk, a touch
    // quicker. The run's quicker too, a proper run (5.4 m/s was barely more than a jog)
    const gait = me.swimming ? null : PK?.crouch ? 'crouch' : hp < 18 ? 'injured' : hp < 35 || (hurtAgo < 2.5 && hp < 50) ? 'limp' : tipsy > 0.35 ? 'drunk' : null;
    const walkV = { crouch: 0.85, injured: 0.85, limp: 1.1, drunk: 1.3 }[gait] ?? (this.briskT > 1.2 ? 1.85 : 1.7), runV = gait === 'injured' ? 3.4 : gait === 'limp' ? 4.6 : a.weaponOut ? 5.6 : 6.6;   // (v1.2.7: a touch slower with a weapon out)
    const matchWalk = PK?.crouch ? 1.45 : matchAim ? 2.05 : ax.y > 0.25 ? 2.75 : 3.35;
    const groundSpeed = inMatch ? (run ? 6.4 : matchWalk) : (run && wdep < 0.6 ? runV : walkV);
    const speed = (me.swimming ? (run ? 1.9 : 1.1) : groundSpeed * (1 - wade)) * stick * (kneelHold ? 0 : 1);
    a.gait = gait; a.kneel = !!PK?.kneel;
    const fx0 = -Math.cos(this.cam.yaw), fz0 = -Math.sin(this.cam.yaw), fx = fx0 * Math.cos(wob) - fz0 * Math.sin(wob), fz = fx0 * Math.sin(wob) + fz0 * Math.cos(wob);
    const dx = (-ax.y) * fx + ax.x * -fz, dz = (-ax.y) * fz + ax.x * fx;
    const l = Math.hypot(dx, dz);
    const tx = l > 0.01 ? dx / l * speed : 0, tz = l > 0.01 ? dz / l * speed : 0;
    const k = Math.min(1, dt * (PK?.air ? 1.2 : inMatch ? 17 : 8));   // (in the air, hardly any steering)
    this.vel.x += (tx - this.vel.x) * k; this.vel.z += (tz - this.vel.z) * k;
    let nx = me.x + this.vel.x * dt, nz = me.z + this.vel.z * dt;
    // a parkour move playing (a vault, a slide, a climb): it carries him (walls still stop him)
    if (!IN && !me.swimming && PK && !PK.s) PK.auto(dt, run);   // (v1.3.7: a vault or a push off a wall, on his own at a sprint)
    const pk = !IN && !me.swimming && PK?.s;
    if (pk) [nx, nz] = PK.move(dt, input, me, a);
    else if (PK?.s) PK.stop();
    // (v1.3.7) going over a low wall, a hedge or a fence: what he's vaulting doesn't stop him
    const cy = pk && PK.s?.clear != null && PK.s.t / PK.s.dur < PK.s.clearTo ? Math.max(me.y, PK.s.clear) : me.y;
    // (v1.6.5: 0.36 m, a touch more than his shoulders, so his swinging arms and the knee he leads with at a run stop at a
    // wall or a container's side instead of in it)
    const ordinary=IN?.plan?.items && IN.plan.levelAt && IN.site.kind!=='estate' && IN.site.kind!=='casino';
    const hopping=a.jumpTime>.12 && a.jumpTime<.56;
    [nx, nz] = IN ? IN.collide(nx, nz, 0.3, me.y,ordinary && (hopping||!!a.bedStep)) : this.collideCircle(nx, nz, 0.36, cy);
    // (v1.1.4) the skatepark's walls: the side of a ramp or the bowl, more than a step up (slide along it)
    const SP = IN ? null : G.skatepark;   // (null indoors, not false: false?.blocks() throws, and every frame inside a building did, a black screen)
    if (SP?.blocks(nx, nz, me.y)) { if (!SP.blocks(nx, me.z, me.y)) nz = me.z; else if (!SP.blocks(me.x, nz, me.y)) nx = me.x; else { nx = me.x; nz = me.z; } }
    // other people & vehicles
    if (!IN && !(pk && PK.s?.cars === false)) for (const v of G.traffic.list) {
      const ddx = nx - v.x, ddz = nz - v.z; if (ddx * ddx + ddz * ddz > 64 || me.y - (v.y || 0) > 1.6) continue;
      [nx, nz] = pushFromBox(nx, nz, 0.3, v);
    }
    // Stay on the loaded side of a streaming boundary. Open water has its own
    // surface; an outstanding mapped tile has neither a reliable roof nor a floor.
    if (!IN && !me.swimming && G.tiles.exists && !G.tiles.tileAt(nx, nz)) {
      const key = G.tiles.key(Math.floor(nx / 256), Math.floor(nz / 256));
      if (G.tiles.exists.has(key) || G.tiles.island?.isCoastTile(key)) {
        nx = me.x; nz = me.z;
      }
    }
    let raised=0;
    if(ordinary && (hopping || a.bedStep)){
      const [bx,by]=G.interiors.toLocal(IN.site,nx,nz);
      const bh=me.y-IN.floor0;
      raised=bedAt(IN.plan,bx,by,bh,.04);
      a.bedStep=!!bedAt(IN.plan,bx,by,bh,.315);
    }else a.bedStep=false;
    const gy = IN ? IN.floorAt(nx, nz, me.y)+raised : PK ? PK.floor(nx, nz, me.y) : G.tiles.ground(nx, nz, me.y + 0.3);
    if (PK && (PK.ownsHeight || (!IN && PK.vertical(me, gy, dt)))) {
      // (climbing, or in the air: parkour.js has his height)
    } else if (gy != null) { me.y = IN ? me.y + (gy - me.y) * Math.min(1, dt * 18) : gy; }
    const mv = Math.hypot(nx - me.x, nz - me.z);
    me.x = nx; me.z = nz;
    const sp = mv / Math.max(dt, 1e-3);
    // with a gun up the body faces the aim when standing, or when the aim is far off the way you're going (the
    // upper body twists the rest of the way, combat.js pose); otherwise it faces where you're going
    const aimH = G.combat?.aimHeading?.(this.active, sp > 0.6 ? Math.atan2(this.vel.z, this.vel.x) : null);
    if (pk) { /* the move faces him */ }
    else if (aimH != null) me.heading = lerpAngle(me.heading, aimH, Math.min(1, dt * 14));
    else if (sp > 0.2) me.heading = lerpAngle(me.heading, Math.atan2(this.vel.z, this.vel.x), Math.min(1, dt * 10));
    a.x = me.x; a.y = me.y; a.z = me.z; a.heading = me.heading; a.speed = sp; a.running = run && sp > 3;
    a.phase = (a.phase + sp * dt * (a.running ? 2.6 : 3.6)) % (Math.PI * 2);
    a.t += dt;
    a.pose = !IN && G.world.cur.rain > 0.35 && !a.running && !G.shelteredAt(me.x, me.y, me.z) ? 'umbrella' : 'walk';
    a.swimming = false; a.under = false; a.swimPitch = 0; me.under = false; a.wading = wdep > 0.25;   // (swimming: swim.js)
    if (this.swimS) { this.swimS.under = false; this.swimS.air = Math.min(1, this.swimS.air + dt * 0.3); me.air = this.swimS.air; }
    if (PK && !pk && !PK.air && a.act && !a.act.owner && !PK.s) a.act = null;   // (a fight move or a fall has its own owner)
    if (PK && input.consume('crouch') && !IN) PK.crouchKey();
    this.speedNow = sp;
    // splashes: a burst going in, then droplets with each stroke or stride, and a wake on the water shader
    const drops = (n, up, spread) => G.breakables?.debris.burst('drop', n, me.x + Math.cos(me.heading) * 0.35, lvl + 0.15, me.z + Math.sin(me.heading) * 0.35, this.vel.x * 0.3, up, this.vel.z * 0.3, spread);
    if (lvl != null && wdep > 0.25) {
      if (!this._inWater && sp > 1.2) { drops(26, 2.6, 1.4); G.audio?.play?.('water', me.x, lvl, me.z, 0.8); }
      this._splT = (this._splT || 0) - dt;
      if (sp > 0.4 && this._splT <= 0) {
        this._splT = me.swimming ? 0.55 : 0.4;
        drops(me.swimming ? 7 : 5, 1.4, 0.7);
        G.audio?.play?.('water', me.x, lvl, me.z, me.swimming ? 0.45 : 0.35);
      }
      G.U.wake.value.set(me.x, me.z, Math.min(1, 0.25 + sp * 0.5));
    } else if (G.U.wake.value.z > 0) G.U.wake.value.z = Math.max(0, G.U.wake.value.z - dt * 0.8);
    this._inWater = lvl != null && wdep > 0.25;
    // on foot, only re-centre behind the brother while the stick is pushed mostly forward
    const forward = ax.y < -0.55 && Math.abs(ax.x) < 0.35;
    const fm = this.cam.foot;
    // aiming: over the right shoulder, closer in and a little zoomed (the sniper's scope much more); locked on, the
    // camera swings round behind you to keep them in view
    const C = G.combat, aimK = C?.s?.[this.active]?.aim || 0, aiming = !!C?.aiming?.(this.active), w = aiming ? C.weapon(this.active) : null, L = C?.s?.[this.active]?.lock;
    const ap = w?.aimProfile;
    const isScoped = !!(aiming && ap?.scope);
    // (v1.5.0) in first person the gun comes up at its own pace (optics.js: a pistol quickest, a scope slowest),
    // evenly, eased where it's used; over the shoulder as before
    const fpView = fm === 1 && !me.vehicle, wNow = fpView ? C?.weapon?.(this.active) : null, sight = wNow ? sightOf(wNow) : null;
    if (fpView) { const T = sight?.ads || ADS_TIME[wNow?.hold] || 0.22; this.cam.aimBlend = Math.max(0, Math.min(1, (this.cam.aimBlend || 0) + (aiming ? dt : -dt * 1.25) / T)); }
    else this.cam.aimBlend = (this.cam.aimBlend || 0) + ((aiming ? 1 : 0) - (this.cam.aimBlend || 0)) * Math.min(1, dt * (isScoped ? 11 : 10));
    if (G.qaAds != null) this.cam.aimBlend = G.qaAds;   // (automated runs: the gun held part way up)
    const ab = this.cam.aimBlend, abE = fpView ? ab * ab * (3 - 2 * ab) : ab;
    // Vertical camera recoil kick on shot + smooth recovery
    if (C?.recoilKick > 0.0005) {
      const step = C.recoilKick * Math.min(1, dt * 22);
      this.cam.pitch = Math.max(SKY_PITCH, this.cam.pitch - step);
      C.recoilKick = Math.max(0, C.recoilKick - step);
    }
    if (Math.abs(C?.recoilYaw || 0) > 0.0002) { const step = C.recoilYaw * Math.min(1, dt * 20); this.cam.yaw += step; C.recoilYaw -= step; }
    // (v1.5.7) a moment after the last shot the view settles back most of the way to where it was aimed
    if (C && G.time - (C.s[this.active]?.sprayT ?? -9) > 0.13 && (C.recoilDebtP > 1e-4 || Math.abs(C.recoilDebtY || 0) > 1e-4)) {
      const k = 1 - Math.exp(-dt * 8), p = (C.recoilDebtP || 0) * k, y = (C.recoilDebtY || 0) * k;
      this.cam.pitch += p; this.cam.yaw -= y; C.recoilDebtP -= p; C.recoilDebtY -= y;
    }
    const targetFov = fpView && sight?.fov && !ap?.scope ? sight.fov : ap ? (ap.scope && C.scopeZoom === 2 ? (ap.fov2 || 8) : ap.fov) : (w?.zoom ? 16 : 48);
    const fov0 = this.cam.baseFov || (this.cam.baseFov = G.camera.fov);
    // (a scope in first person: the view holds while it comes up to the eye, then zooms as you go into it)
    const fovK = fpView && isScoped ? Math.max(0, Math.min(1, (ab - 0.55) / 0.45)) ** 2 : abE;
    const fovWant = ab > 0.002 || Math.abs(G.camera.fov - fov0) > 0.05 ? fov0 + (targetFov - fov0) * fovK : null;
    if (fovWant && Math.abs(G.camera.fov - fovWant) > 0.05) { G.camera.fov += (fovWant - G.camera.fov) * Math.min(1, dt * (isScoped ? 10 : 8)); G.camera.updateProjectionMatrix(); }
    // Call of Duty–style First-Person on-foot view (fm === 1) OR optical sniper scope
    const scopeActive = isScoped && ab > (fpView ? 0.7 : 0.16);   // (first person: as the eyepiece comes to the eye)
    const firstPerson = fm === 1 && !me.vehicle;
    this.scopeActive = scopeActive;
    this.firstPerson = firstPerson;
    const hideHero = firstPerson || scopeActive || (isScoped && ab > 0.05);
    const heroActor = this.actor[this.active];
    if (heroActor) {
      heroActor.visible = !hideHero;
      // Synchronously hide rigged 3D root on the same frame so Cal's face never glitches into the camera
      const rigSlot = G.people?.rigs?.active?.get?.(heroActor.id);
      if (rigSlot?.root) rigSlot.root.visible = !hideHero;
    }
    if (L) { const want = Math.atan2(me.z - L.z, me.x - L.x); this.cam.yaw = lerpAngle(this.cam.yaw, want, Math.min(1, dt * 7)); const dd = Math.hypot(L.x - me.x, L.z - me.z) || 1; this.cam.pitch += (Math.atan2(me.y + 1.6 - (L.y + 1.2), dd) * 0.6 + 0.12 - this.cam.pitch) * Math.min(1, dt * 5); this.cam.lastUser = G.time; }
    if (firstPerson || scopeActive) {
      const c = this.cam, lookYaw = c.yaw + Math.PI, cp = Math.cos(c.pitch), spP = Math.sin(c.pitch);
      const bobY = firstPerson && !scopeActive && sp > 0.3 ? Math.sin(a.phase * 2) * (a.running ? 0.030 : 0.014) : 0;
      // Slight +0.12 m forward eye clearance so nothing ever clips the near plane
      const low = G.shipment?.active && (G.parkour?.crouch || /^slide/.test(G.parkour?.s?.clip || ''));
      c.stanceDrop = (c.stanceDrop || 0) + ((low ? 0.52 : 0) - (c.stanceDrop || 0)) * Math.min(1, dt * 16);
      const ex = me.x + Math.cos(lookYaw) * 0.12, ey = me.y + (scopeActive ? 1.64 : 1.62) - c.stanceDrop + bobY, ez = me.z + Math.sin(lookYaw) * 0.12;
      c.x = ex; c.y = ey; c.z = ez;
      G.camera.position.set(ex, ey, ez);
      // (v0.89) a scope sways with the breathing; held breath steadies it (combat.scopeSway)
      const sw = C?.scopeSway?.(dt, scopeActive) || [0, 0];
      this.scopeSway = sw;
      const sy = lookYaw + sw[0], spS = Math.sin(c.pitch + sw[1]), cpS = Math.cos(c.pitch + sw[1]);
      G.camera.lookAt(ex + Math.cos(sy) * cpS * 20, ey - spS * 20, ez + Math.sin(sy) * cpS * 20);
      this.setNear(0.06);
      // Keep Cal's heading aligned with view direction in first-person
      me.heading = lookYaw;
    } else {
      // GTA 6–style tight over-the-shoulder third-person aiming (clear unobstructed sightline right past Cal's shoulder)
      const baseD = fm === 0 ? 4.2 : fm === 2 ? 7.2 : 12.5;
      const aimD = ap?.reticle === 'rifle' ? 1.78 : ap?.reticle === 'smg' ? 1.85 : 1.95;
      const dist = baseD * (1 - ab) + aimD * ab;
      const ty = me.y + 1.56 + (fm === 3 ? 0.55 : 0) * (1 - ab);
      // (v1.6.7) squared up in a fist fight: the camera comes down and round to a three-quarter view over Cal's
      // shoulder with whoever he's fighting in the frame, the pair centred between them, eased in and out
      const fo = !aiming && !me.vehicle && G.brawl?.fighters?.size ? this.fightFoe() : null, c = this.cam;
      c.fightK = (c.fightK || 0) + ((fo ? 1 : 0) - (c.fightK || 0)) * Math.min(1, dt * (fo ? 3 : 1.5));
      if (c.fightK > 0.01 && (fo || c.fightFoe)) {
        const F = fo || c.fightFoe, k = c.fightK * c.fightK * (3 - 2 * c.fightK); c.fightFoe = fo || (c.fightK > 0.02 ? c.fightFoe : null);
        const dx = F.x - me.x, dz = F.z - me.z, sep = Math.hypot(dx, dz) || 1, toF = Math.atan2(dz, dx);
        if (G.time - c.lastUser > 1.4) {
          // behind him and off to whichever side the camera's on already
          const side = Math.sin(c.yaw - (toF + Math.PI)) >= 0 ? 1 : -1, want = toF + Math.PI + side * 0.62;
          c.yaw = lerpAngle(c.yaw, want, Math.min(1, dt * 2.2 * k));
          c.pitch += (0.17 - c.pitch) * Math.min(1, dt * 2.5 * k);
        }
        const mx = me.x + dx * 0.42 * k, mz = me.z + dz * 0.42 * k, fty = ty - 0.22 * k, fd = dist + (Math.min(4.6, 2.9 + sep * 0.55) - dist) * k;
        this.followCam(dt, mx, fty, mz, fd, null, 0.7, null, 0);
      } else this.followCam(dt, me.x, ty, me.z, dist, sp > 0.5 && forward && !aiming ? me.heading : null, 0.7, fm === 0 || aiming ? null : [0.28, 0.2, 0.36, 0.85][fm], 0.66 * ab);
    }
    void aimK;
  }
  collideCircle(x, z, r, y) {
    const G = this.G;
    G.tiles.buildingsNear(x, z, r + 2, (P, s, n, top, base) => {
      if (y > top - 0.3 || (y != null && base > y + 1.7)) return;   // (over it, or under it: a bridge's parapet overhead)
      // inside? push to nearest edge
      let best = 1e9, bx = 0, bz = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const ax = P[(s + j) * 2], az = P[(s + j) * 2 + 1], cx = P[(s + i) * 2], cz = P[(s + i) * 2 + 1];
        const vx = cx - ax, vz = cz - az, L2 = vx * vx + vz * vz || 1;
        let t = ((x - ax) * vx + (z - az) * vz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const px = ax + vx * t, pz = az + vz * t, d = (px - x) ** 2 + (pz - z) ** 2;
        if (d < best) { best = d; bx = px; bz = pz; }
      }
      const inside = pointInRing(P, s, n, x, z);
      const d = Math.sqrt(best);
      if (inside) { const ux = bx - x, uz = bz - z, l = Math.hypot(ux, uz) || 1; x = bx + ux / l * r; z = bz + uz / l * r; this.hit = (this.hit || 0) + 1; }
      else if (d < r) { const ux = x - bx, uz = z - bz, l = d || 1; x = bx + ux / l * r; z = bz + uz / l * r; }
    });
    // hedges, fences and garden walls are breakables now (a car can go through them; people can't)
    if (G.breakables) [x, z] = G.breakables.pushOut(x, z, r, y ?? 0);
    if (G.estate) [x, z] = G.estate.pushOut(x, z, r, y);   // (v1.6.8: Sonning House's fence, gate, walls and garage: sonning.js)
    if (G.houseGarages) [x, z] = G.houseGarages.pushOut(x, z, r, y);   // (v1.7.14: the garages on the side of houses)
    return [x, z];
  }
  drive(dt, input, v) {
    const G = this.G, me = this.me;
    const c = input.driveControls(dt);
    const shooting=aimingFromCar(G,v);
    if(!shooting){v.aimCruise=null;v.windowSide=0;}
    // brake pedal: brakes while moving; held at a standstill it holds the car, then after a moment engages reverse
    // (so stopping at a junction never lurches backwards). The accelerator brakes a car that is rolling backwards.
    const u = v.ph ? v.ph.vx * Math.cos(v.heading) + v.ph.vz * Math.sin(v.heading) : (v.sp || 0);
    // Reverse carries on only while the press that engaged it is held: a fresh press while rolling backwards brakes.
    // the brake always wins: pressed while the accelerator is still held (a thumb on each, or sliding across),
    // it brakes at once instead of waiting for the gas to be let go
    if (c.brake > 0.05) c.gas = 0;
    const braking = c.brake > 0.05 && c.gas < 0.05;
    if (!braking) { this.stillT = 0; this.revHold = false; } else if (Math.abs(u) < 0.8) this.stillT = (this.stillT || 0) + dt;
    if (braking && this.stillT > 0.45) this.revHold = true;
    // (v1.4.3: a bike too: the rider's feet down, walking it back a step at a time, carPhysics.js)
    const reverse = braking && this.revHold;
    // carPhysics.js: tyre model, gearbox, assists and impulse collisions
    const ctl = { throttle: c.gas > 0.05 ? c.gas : reverse ? -c.brake : 0, brake: reverse ? 0 : c.brake, steer: c.steer, handbrake: input.padBrake || input.held.has('brake'), assists: input.assists ?? 1 };
    // (v1.3.5) a dirt bike: the rider's lean and the tricks (mxTricks.js); the number keys are its tricks, not weapons
    if (v.model === 'dirtbike') { ctl.lean = c.lean || 0; ctl.body = c.body || 0; ctl.clutch = !!c.clutch; ctl.tricks = c.tricks | 0; for (let n = 1; n <= 5; n++) input.pressed.delete('weapon' + n); }
    // (v0.93) drink-driving: from a few pints the wheel wanders under you, more the more you've had
    { const k = Math.max(0, Math.min(1, ((me.drunk || 0) - 2) / 7)); if (k > 0) { const t = G.time; ctl.steer = Math.max(-1, Math.min(1, ctl.steer + k * (0.32 * Math.sin(t * 0.9) + 0.14 * Math.sin(t * 3.7 + 1.3)) * Math.min(1, Math.abs(v.sp || 0) / 6))); } }
    if (G.qaDrive) Object.assign(ctl, G.qaDrive(v) || {});   // (automated runs: e.g. the racing driver at the wheel)
    if(shooting) assist(G,v,ctl,dt);
    if (G.fuel) ctl.throttle = G.fuel.drive(v, G.driveSeconds ?? dt, ctl.throttle);   // fuel.js: burns fuel; no throttle when dry
    // (v0.99.3) on fire: the engine coughs, catches, coughs and dies inside a couple of seconds, and won't go again. You
    // can coast, steer and brake it to a stop, and get out (vehicleFire.js)
    if (G.vfire && v.fire && !v.fire.out) { const k = G.vfire.engineK(v); ctl.throttle *= k; }
    if(v.spikeStop>0){
      v.spikeStop=Math.max(0,v.spikeStop-dt);ctl.throttle=0;ctl.brake=Math.max(ctl.brake,.58);
    }
    G.carDyn.drive(v, dt, ctl);
    const hit = G.carDyn.flush(v);
    if(v.model==='dirtbike' && v._mx?.crash>3.55 && !G.racing?.race?.V?.mx){
      // (v1.3.1) thrown off over the bars, the way it was going (falls.js 'bike': his bike_crash clip from the seat,
      // stretched for the speed), while the bike goes down and slides on its own
      const T=v._mx.thr, hd=T?.h??v.heading, speed=Math.max(3,T?.sp??hit), side=v._mx.side||1;
      v.player=false;if(!v.stolen)v.owner=v.owner||me.short;v.free=true;v.camInside=false;v._rigShown=false;
      me.vehicle=null;me.x=v.x;me.z=v.z;me.y=groundUnder(G,me.x,me.z,v.y+.3)??v.y;me.heading=hd;
      G.carjack?.knockDown(v,v.heading+side*.45,speed);
      G.wanted?.knock(.45,v.x-Math.cos(hd),v.z-Math.sin(hd),'bike',Math.max(.8,Math.min(2.6,speed*.2)));if(!v.stolen)G.save?.markVehicle?.(v);return;
    }
    if (hit > 2) this.cam.shake = Math.max(this.cam.shake || 0, Math.min(1, hit / 14));
    if (hit > 11) G.slowmo = Math.max(G.slowmo || 0, Math.min(0.3, 0.1 + (hit - 11) * 0.02));   // a big hit: the moment stretches
    // pedestrians
    { const e = this._sweepE ||= { v: null, x: 0, z: 0, speed: 0 }; e.v = v; e.x = v.x; e.z = v.z; e.speed = Math.abs(v.sp); G.events.emit('vehicleSweep', e); }   // (v1.4.8: one payload, reused)
    const ph = v.ph;
    v.brake = ph.brk > 0.05 || (ph.hb && Math.abs(v.sp) > 0.5);
    v.reversing = ph.gear < 0 && v.sp < -0.1;
    // (v0.99.4) the lights switch: Auto (on when it's dark, wet or foggy) -> On -> Full beam -> back to Auto
    if (input.consume('beam')) {
      v.lightMode = ((v.lightMode | 0) + 1) % 3; v.fullBeam = v.lightMode === 2;
      this.G.hud?.toast?.(['Lights: auto', 'Headlights on', 'Full beam'][v.lightMode], 1.1); this.G.haptics?.rumble?.(0.12, 0.15, 40);
    }
    // (v0.91) the underglow on and off: D-pad left on a pad, U on a keyboard (vehicles.js reads neonOff)
    if (input.consume('neon') && v.custom?.neon > 0) { v.neonOff = !v.neonOff; this.G.hud?.toast?.(v.neonOff ? 'Neon off' : 'Neon on', 1.2); this.G.haptics?.rumble?.(0.15, 0.2, 60); }
    // (v1.2.8: on at the first of dusk, by the same darkness the beams and glows go by, and kept on until it's clearly
    // lighter: lightsOn.js. It waited for daylight below 0.6 before, by when it had been dark a while)
    { const c = G.world.cur; v.lights = v.lightMode > 0 || v.fullBeam || lightsWanted(!!v.lights, G.U.night.value, Math.max(c.rain || 0, (c.snow || 0) * 1.33), c.fog || 0); }
    me.x = v.x; me.y = v.y; me.z = v.z; me.heading = v.heading;
    this.speedNow = Math.abs(v.sp);
    if (input.consume('horn')) G.events.emit('horn', { x: v.x, z: v.z, v });
    // (v0.98: a kart is low and short, so the chase view comes in close and down to it)
    const kart = v.model === 'kart';
    const big = v.model.startsWith('bus') ? 13 : v.model === 'van' ? 8.5 : kart ? 3.5 : v.model==='dirtbike'?5.4:7.2;
    let camY = v.y + (v.model.startsWith('bus') ? 3 : kart ? 0.7 : 1.5); const mh = Math.abs(v.sp) > 1 ? (v.sp > 0 ? v.heading : v.heading + Math.PI) : null;
    // (v1.6.1) on a dirt bike the view rides the dirt on its own springs: eased up and down over about a tenth of a
    // second, so whoops, ruts and braking bumps shake the bike under you, not the whole picture (a jump's still followed)
    if (v.model === 'dirtbike') { const c = this.cam; c.bikeY = c.bikeY == null || Math.abs(camY - c.bikeY) > 4 ? camY : c.bikeY + (camY - c.bikeY) * Math.min(1, dt * 9); camY = c.bikeY; } else this.cam.bikeY = null;
    const mode = shooting ? 0 : this.cam.car;
    const vel = Math.hypot(ph.vx, ph.vz);
    const mhv = mh != null && vel > 4 && v.sp > 0 ? lerpAngle(v.heading, Math.atan2(ph.vz, ph.vx), 0.55) : mh;
    v.camInside = mode === 3;
    if (v.player) { const look = this.lookFor(this.active); v.handSkin = look.skin; v.handCloth = look.top; }
    if (mode !== 3) v.seat = null;
    if(shooting){
      const orbit=this.cam;
      if(!orbit.windowAim) {
        const side=Math.sin(orbit.yaw-v.heading)>0?1:-1;
        if(Math.abs(Math.sin(orbit.yaw-v.heading))<.36) orbit.yaw=v.heading+side*1.78;
        orbit.pitch=.08;
      }
      orbit.lastUser=G.time;
      orbit.pitch=Math.max(-.4,Math.min(.45,orbit.pitch));
      this.followCam(dt,v.x,camY+.18,v.z,4.1,null,1,null,.3);
    } else if (mode === 3) this.driverCam(v, dt);
    else if (mode === 4) this.cineCam(dt, v);
    // (the chase cameras swing round behind the car quickly, so it turns when you steer rather than the view drifting
    // round after it: a lag of about a fifth of a second)
    else {
      // look-ahead (v0.56): the chase view aims a little ahead of the car along where it's going, more with speed, so
      // you see into the corner rather than at your own boot lid; eased so it never jerks
      const la = Math.min(3.2, Math.max(0, vel - 6) * 0.07), c = this.cam;
      c.lax = (c.lax || 0) + ((mh != null ? Math.cos(mhv ?? mh) * la : 0) - (c.lax || 0)) * Math.min(1, dt * 3);
      c.laz = (c.laz || 0) + ((mh != null ? Math.sin(mhv ?? mh) * la : 0) - (c.laz || 0)) * Math.min(1, dt * 3);
      // in a race the chase views sit higher behind the car, looking down the road over its roof (not the High view's
      // look down from above), eased in and out as the race starts and ends so the camera never jumps
      const rk = c.raceK = (c.raceK || 0) + ((G.racing?.race && mode < 2 ? 1 : 0) - (c.raceK || 0)) * Math.min(1, dt * 1.5);
      const lift = ((mode === 1 ? 0.4 : mode === 2 ? 1 : 0) + rk * (mode === 1 ? 1.1 : 1.0)) * (kart ? 0.45 : 1), far = [1, 1.65, 2.7][mode] * (1 + rk * (mode === 1 ? 0.05 : 0.2));
      // (v1.3.5) a dirt bike in the air: the view pulls back and up to frame the jump and the landing (mxFx.js camAir)
      const ak = v.model === 'dirtbike' && mode < 2 ? (G.mxFx?.camAir || 0) : 0;
      const pitch = [0.22, 0.3, 0.78][mode] + rk * (mode === 1 ? 0.05 : 0.1) + ak * 0.07;
      // (v1.4.1) R3 held: look behind (GTA V), the view swung round to the front of the car looking back down the road
      const back = !!G.input?.padLookBack, hd = back ? v.heading + Math.PI : mhv;
      // (held: the view put there at once whatever the right stick's done; let go, the chase view takes over again
      // straight away rather than after the stick's 1.4 s hold)
      if (back) { c.yaw = lerpAngle(c.yaw, v.heading, Math.min(1, dt * 18)); c.wasBack = true; } else if (c.wasBack) { c.wasBack = false; c.lastUser = -99; c.yaw = lerpAngle(c.yaw, (mhv ?? v.heading) + Math.PI, 0.6); }
      this.followCam(dt, v.x + c.lax, camY + lift + ak * 1.1, v.z + c.laz, big * far * (1 + Math.min(0.18, vel / 260)) * (1 + ak * 0.32), hd, back ? 40 : mode === 2 ? 3 : 3.6 + Math.min(2, vel / 20), pitch);
    }
    this.cam.windowAim=shooting;
    this.cameraFx(dt, vel, mode);
  }
  pushOff(x, z, v) { return pushFromBox(x, z, 0.3, v); }   // (v1.6.2: swim.js)
  setNear(n) {
    const cam = this.G.camera;
    if (Math.abs(cam.near - n) > 0.001) { cam.near = n; cam.updateProjectionMatrix(); }
  }
  // speed widens the field of view a little; hard impacts shake the camera
  cameraFx(dt, vel, mode) {
    const G = this.G, c = this.cam, cam = G.camera;
    c.baseFov = c.baseFov || cam.fov;
    const seated = mode === 3 && !!this.vehicleOf(this.me)?.seat;
    const rest = seated ? ((HERO_CARS[this.vehicleOf(this.me)?.model]?.driver && !HERO_CARS[this.vehicleOf(this.me)?.model]?.shell) || this.vehicleOf(this.me)?.def?.driver ? 67 : 65) : c.baseFov;
    // wider with speed (more again past 100 mph and on nitro), and the road's rumble through the camera at speed
    const veh = this.vehicleOf(this.me), boost = veh?.boost || 0, draft = veh?.draft || 0, slg = (veh?.sling || 0) * Math.min(1, (veh?.slingT || 0) / 0.6);   // (v1.6.1 slg: the tow's slingshot, racing.js)
    // the nitro's kick: a punch wider the moment it lights (on top of its steady widening), easing back in half a second
    if (boost > 0.05 && !(c.boostWas > 0.05)) c.nkick = 1;
    c.boostWas = boost; c.nkick = Math.max(0, (c.nkick || 0) - dt * 2.2);
    let want = rest + (mode === 3 ? 0.35 : 1) * (Math.min(10, Math.max(0, vel - 8) * 0.28) + Math.min(6, Math.max(0, vel - 45) * 0.25) + draft * 2.5 + slg * 5) + boost * (mode === 3 ? 8 : 12) + c.nkick * c.nkick * (mode === 3 ? 9 : 10);   // (v0.90: the nitro's punch in full, in the cockpit too)
    if (vel > 30 && mode !== 3) c.shake = Math.max(c.shake, Math.min(0.12, (vel - 30) * 0.0035) + boost * 0.08);
    // (v1.1) a kart: an inch off the floor at 40 mph feels fast, so the view widens from walking pace and the engine's
    // buzz and the floor's ripples come through the seat
    if (veh?.model === 'kart') {
      const kw = Math.min(11, Math.max(0, vel - 3) * 0.55) * (mode === 3 ? 0.7 : 1);
      want += kw; c.shake = Math.max(c.shake, 0.02 + Math.min(0.05, vel * 0.0022));
    }
    if (boost > 0.05) c.shake = Math.max(c.shake, (mode === 3 ? 0.07 : 0.1) * boost + c.nkick * 0.25);   // (the car shudders as the bottle dumps)
    if (Math.abs(cam.fov - want) > 0.05) { cam.fov += (want - cam.fov) * Math.min(1, dt * (c.nkick > 0.5 ? 9 : 2.5)); cam.updateProjectionMatrix(); }
    if (c.shake > 0.01) {
      const k = c.shake * 0.22, t = G.time * 37;
      cam.position.x += Math.sin(t * 1.3) * k; cam.position.y += Math.sin(t * 1.7 + 1) * k * 0.6; cam.position.z += Math.sin(t * 1.1 + 2) * k;
      c.shake *= Math.exp(-dt * 5);
    }
  }
  // ------------------------------------------------------------------ camera modes
  static CAR_MODES = ['Chase', 'Far chase', 'High', 'Driver', 'Cinematic'];
  static FOOT_MODES = ['Close', 'First person', 'Far', 'High'];
  cycleCamera(inCar) {
    const c = this.cam, names = inCar ? Brothers.CAR_MODES : Brothers.FOOT_MODES;
    if (inCar) c.car = (c.car + 1) % names.length; else c.foot = (c.foot + 1) % names.length;
    c.cine = null; c.lastUser = -10;
    try { localStorage.setItem('greenCounty.camModes', JSON.stringify({ foot: c.foot, car: c.car, air: c.air })); } catch (e) { /* storage blocked */ }   // (air: flying's, flight.js)
    this.G.hud.toast('Camera · ' + names[inCar ? c.car : c.foot], 1.6);
  }
  // from the driver's seat (right-hand drive). Clean, unobstructed sightline over the cowl with the wheel and live
  // dials framed neatly along the bottom edge, and g-force head motion + corner look-ahead.
  driverCam(v, dt = 1 / 60) {
    const c = this.cam, G = this.G, h = v.heading, fx = Math.cos(h), fz = Math.sin(h), rx = -Math.sin(h), rz = Math.cos(h);
    const bus = v.model.startsWith('bus'), bike = v.def.wheels === 2;
    // (v0.93: the backhoe's cab, def.driver. v1.7.13: a hero car's own seat only where it keeps its own cabin: the
    // Range Rover is a shell with the cabin every car gets (carInterior.js), and its old seat, measured to its own
    // wheel, put the eye a metre behind the new one, arms out straight and the view half sky)
    const Hd = (HERO_CARS[v.model] && !HERO_CARS[v.model].shell ? HERO_CARS[v.model].driver : null) || v.def.driver;
    const dragging = G.time - c.lastUser < 2.5, look = dragging ? c.yaw + Math.PI - h : 0;
    if (!dragging) c.yaw = h + Math.PI;
    if (!bike && !bus && !v.hasCabin) {
      const Lc = Hd ? null : G.cockpit ? G.cockpit.layout(v.model, v.def) : cabinLayout(v.model, v.def);
      const ex = Hd ? Hd.fwd : Lc.eyeX, ey = Hd ? Hd.eye : Lc.eye, ez = Hd ? Hd.side : Lc.driver;
      const ph = v.ph || {}, sp = Math.abs(v.sp || 0), hd = c.head ||= { x: 0, z: 0, y: 0, yaw: 0 }, k = Math.min(1, dt * 7);
      const clamp = (x, a) => Math.max(-a, Math.min(a, x));
      hd.x += (clamp(-(ph.ax || 0) * 0.0045, 0.045) - hd.x) * k;
      hd.z += (clamp(-(ph.ay || 0) * 0.004, 0.045) - hd.z) * k;
      hd.y += (clamp(-Math.abs(ph.ay || 0) * 0.001, 0.01) - hd.y) * k;
      const into = (v.sp || 0) < -0.5 ? 0 : clamp((v.steer || 0) * 0.32 + (ph.w || 0) * 0.1 * Math.min(1, sp / 8), 0.2);
      hd.yaw += (into - hd.yaw) * Math.min(1, dt * 3.8);
      const s = v.seat ||= {};
      const racing = !!G.racing?.race || !!G.cockpitRacing;
      // (v0.94: the eye back where a driver sits, about 0.6 m behind the rim, and looking a touch down the road, so the
      // top of the wheel, both hands and the dials sit in the lower third instead of clipped at the bottom edge)
      const fwdBoost = Hd ? 0 : Lc?.kind === 'sport' ? 0.06 : 0;
      // (v1.7.13: up to 6 cm higher where the roof allows, and looking less far down (dip below): the road the view
      // is for, the bonnet's line and the dash lower in the picture, the dials still seen through the wheel)
      const eyeLift = Hd ? 0 : Math.min(0.06, Math.max(0, (Lc.roofY - 0.11) - ey));
      s.x = ex + fwdBoost + hd.x; s.y = ey + eyeLift + hd.y; s.z = ez + hd.z; s.yaw = look + hd.yaw;
      s.ahead = 12;
      // (v1.4.4: a touch further down, so the dials sit whole above the bottom edge, seen through the wheel)
      s.dip = Hd ? (racing ? 0.8 : 1.05) : Lc?.kind === 'van' ? (racing ? 1.1 : 1.3) : Lc?.kind === 'suv' ? (racing ? 0.8 : 0.95) : Lc?.kind === 'sport' ? (racing ? 0.5 : 0.68) : (racing ? 0.75 : 0.95);
      // (v1.7.13) every car its own: looking down just far enough that the top of its wheel sits four fifths of the
      // way down the picture (a little lower in a race), the hands on it in sight and all the road over the dash
      // above it. (One look-down for every car of a kind left some with the wheel and hands off the bottom edge and
      // others with the dash over half the view)
      if (Lc?.wheel) {
        const W = Lc.wheel, tx = W.x - W.r * Math.sin(W.tilt), ty = W.y + W.r * Math.cos(W.tilt);
        const below = Math.atan2(s.y - ty, Math.max(0.15, tx - s.x)), half = (G.camera.fov || 60) * Math.PI / 360;
        const pitch = Math.max(-0.02, Math.min(0.16, below - Math.atan((racing ? 0.66 : 0.6) * Math.tan(half))));
        s.dip = s.ahead * Math.tan(pitch);
      }
      s.lock = 0.48;
      c.x = v.x + fx * s.x + rx * s.z; c.y = v.y + s.y; c.z = v.z + fz * s.x + rz * s.z;
      const lh = h + s.yaw;
      G.camera.position.set(c.x, c.y, c.z);
      G.camera.lookAt(c.x + Math.cos(lh) * s.ahead, c.y - s.dip - (v.pitch || 0) * s.ahead, c.z + Math.sin(lh) * s.ahead);
      s.px = c.x; s.py = c.y; s.pz = c.z;
      this.setNear(0.09);
      return;
    }
    v.seat = null;
    const eye = bike ? (v.model === "dirtbike" ? 1.64 : 1.46) : bus ? 2.3 : 1.8;
    const fwd = bus ? v.def.L / 2 - 1.2 : 0, side = bike ? 0 : bus ? 0.6 : 0.37;
    c.x = v.x + fx * fwd + rx * side; c.y = v.y + eye; c.z = v.z + fz * fwd + rz * side;
    const lh = h + look;
    G.camera.position.set(c.x, c.y, c.z);
    G.camera.lookAt(c.x + Math.cos(lh) * 20, c.y - 1.2 - (v.pitch || 0) * 20, c.z + Math.sin(lh) * 20);
    this.setNear(0.28);
  }
  // roadside cameras that hand over as the car passes
  cineCam(dt, v) {
    const c = this.cam, G = this.G, fx = Math.cos(v.heading), fz = Math.sin(v.heading);
    const far = !c.cine || Math.hypot(c.cine.x - v.x, c.cine.z - v.z) > 38 || ((c.cine.x - v.x) * fx + (c.cine.z - v.z) * fz) < -22;
    if (far) {
      const ahead = 16 + Math.min(24, Math.abs(v.sp || 0) * 1.6), sd = Math.random() < 0.5 ? -1 : 1;
      const x = v.x + fx * ahead - fz * sd * 7, z = v.z + fz * ahead + fx * sd * 7;
      const gy = G.tiles.ground(x, z, v.y + 2) ?? v.y;
      c.cine = { x, z, y: gy + (Math.random() < 0.3 ? 4.5 : 1.1) };
    }
    G.camera.position.set(c.cine.x, c.cine.y, c.cine.z);
    G.camera.lookAt(v.x, v.y + 0.9, v.z);
    c.x = c.cine.x; c.y = c.cine.y; c.z = c.cine.z;
    this.setNear(0.4);
  }
  // (v1.6.7) the on-foot view put aside while something else has the camera (a parachute): walk() keeps first
  // person, the scope and the aim on, and skipped it stayed as it was on the ground. Jumping from the plane in first
  // person, Cal was hidden from his own harness (combat.pose hides him from the first-person camera), the
  // first-person gun hung in front of a camera that was behind him, and the lens kept its aiming zoom. Back on
  // his feet, walk() puts it all back as the camera setting says
  offFoot() {
    const G = this.G, a = this.actor[this.active];
    if (this.firstPerson || this.scopeActive) { this.firstPerson = false; this.scopeActive = false; G.combat?.fpArms?.hide?.(); }
    this.cam.aimBlend = 0;
    if (a) { a.visible = true; const slot = G.people?.rigs?.active?.get?.(a.id); if (slot?.root) slot.root.visible = true; }
    const fov = this.cam.baseFov;
    if (fov && Math.abs(G.camera.fov - fov) > 0.01) { G.camera.fov += (fov - G.camera.fov) * 0.25; if (Math.abs(G.camera.fov - fov) < 0.05) G.camera.fov = fov; G.camera.updateProjectionMatrix(); }
  }
  // (v1.6.7) the nearest one squared up to him, close enough to frame (brawl.js)
  fightFoe() {
    const me = this.me; let best = null, bd = 5.5;
    for (const p of this.G.brawl.fighters) { if (p.dead || p.fall > 0.6) continue; const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  followCam(dt, tx, ty, tz, dist, moveHeading, rate = 1.6, pitchTarget = null, shoulder = 0) {
    const c = this.cam, G = this.G;
    const IN = !this.me.vehicle && G.interiors?.at(this.me);
    // indoors the near plane comes in to 10 cm: at 40 cm it reached through ceilings and walls the camera was close to
    if (IN) { if (moveHeading != null && G.time - c.lastUser > 1.4) c.yaw = lerpAngle(c.yaw, moveHeading + Math.PI, Math.min(1, dt * rate)); this.setNear(0.1); IN.camera(c, dt, tx, ty, tz, dist, shoulder); return; }   // (the casino takes your distance and shoulder: casino.js)
    if (moveHeading != null && G.time - c.lastUser > 1.4) c.yaw = lerpAngle(c.yaw, moveHeading + Math.PI, Math.min(1, dt * rate));
    if (pitchTarget != null && G.time - c.lastUser > 1.4) c.pitch += (pitchTarget - c.pitch) * Math.min(1, dt * 2);
    c.dist += (dist - c.dist) * Math.min(1, dt * (shoulder > 0.05 ? 8 : 3));
    // over the shoulder: the whole view slides to the right of the brother (the camera's right)
    if (shoulder) { const rx = Math.sin(c.yaw), rz = -Math.cos(c.yaw); tx += rx * shoulder; tz += rz * shoulder; }
    const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    let d = c.dist;
    // pull in when a building is between the target and the camera
    // (v1.7.10: or, driving or walking through a building the road passes under, out through its walls: the camera
    // stays inside with you, where the walls don't hide you)
    const pass = G.tiles.passageAt?.(tx, tz, ty - 1.5);
    for (let s = 0.8; s <= c.dist; s += 0.5) {
      const x = tx + Math.cos(c.yaw) * cp * s, y = ty + sp * s, z = tz + Math.sin(c.yaw) * cp * s;
      if (pass && s > 1.6 && !pointInRing(pass.P, pass.s, pass.n, x, z)) { d = Math.max(1.6, s - 0.5); break; }
      if (G.tiles.insideBuilding(x, z, y) || G.karting?.camOut(tx, tz, x, z) || G.estate?.camOut(tx, ty, tz, x, y, z)) { d = Math.max(0.8, s - 0.6); break; }   // (v0.98: or out through a kart hall's wall)
    }
    c.x = tx + Math.cos(c.yaw) * cp * d; c.y = ty + sp * d; c.z = tz + Math.sin(c.yaw) * cp * d;
    const gy = G.tiles.ground(c.x, c.z, c.y);
    if (gy != null && c.y < gy + 0.5) {
      const lift = gy + 0.5 - c.y;
      c.y += lift;
      // Terrain can lift the shoulder camera at steep elevation. Lift its sightline with it.
      if (!this.me.vehicle && c.pitch < 0) ty += lift;
    }
    // (v1.7.10) under a bridge or in a tunnel: the line from what's followed back to the camera is kept under what's
    // overhead (Tiles.ceiling: a deck's underside, a tunnel's roof), the camera brought down and the sightline with it,
    // so the view isn't lost inside the deck or the hill as you drive under; eased back up once you're out
    {
      const ref = Math.min(ty - 1, this.me.y ?? ty - 1.5), n = Math.min(40, Math.max(3, Math.ceil(d / 1.2)));
      const U = this._ceilU || (this._ceilU = new Float32Array(41));
      let any = false, tyCap = Infinity, wantRel = Infinity, wantDrop = 0;
      for (let i = 0; i <= n; i++) {
        const f = i / n, u = G.tiles.ceiling?.(tx + (c.x - tx) * f, tz + (c.z - tz) * f, ref);
        U[i] = u ?? Infinity;
        if (u != null) { any = true; if (f <= 0.25) tyCap = Math.min(tyCap, u - 0.45); }
      }
      if (any) {
        const ty2 = Math.max(ref + 0.7, Math.min(ty, tyCap));
        let rel = Infinity;
        for (let i = 1; i <= n; i++) if (U[i] < Infinity) rel = Math.min(rel, (U[i] - 0.35 - ty2) / Math.max(i / n, 0.15));
        wantDrop = ty - ty2; wantRel = ty2 + Math.max(rel, -1) - ty;
      }
      const free = c.y - ty;
      if (wantRel < free || c.ceilRel != null) {
        if (c.ceilRel == null) c.ceilRel = free;
        c.ceilRel += (Math.min(wantRel, free + 0.5) - c.ceilRel) * Math.min(1, dt * (wantRel < c.ceilRel ? 14 : 2.5));
        if (c.ceilRel >= free && wantRel >= free) c.ceilRel = null;
      }
      c.tyDrop = (c.tyDrop || 0) + (wantDrop - (c.tyDrop || 0)) * Math.min(1, dt * (wantDrop > (c.tyDrop || 0) ? 10 : 2.5));
      if (c.tyDrop > 0.005) ty -= c.tyDrop;
      if (c.ceilRel != null) c.y = Math.max(ref + 0.4, Math.min(c.y, ty + c.tyDrop + c.ceilRel));
    }
    G.estate?.camClamp(c, tx, ty, tz);   // (under Sonning House's ceiling in its garage)
    // (v1.6.2) swimming: the camera stays on its own side of the surface (swim.js)
    const W = c.water;
    if (W) { if (W.above != null && c.y < W.above) c.y = W.above; if (W.below != null && c.y > W.below) c.y = W.below; }
    G.camera.position.set(c.x, c.y, c.z);
    const sway = Math.max(0, Math.min(1, ((this.me.drunk || 0) - 2) / 7)) * 0.35;
    G.camera.lookAt(tx + Math.sin(G.time * 0.9) * sway, ty + Math.sin(G.time * 1.4) * sway * 0.4, tz + Math.cos(G.time * 0.7) * sway);
    this.setNear(0.4);
  }
  // ------------------------------------------------------------------ (v1.7.1) stolen cars
  // Only the cars you pay for are kept (a dealer's, Sonning House's, your own from the start). One you take off the
  // street, out of a dealer's or from its driver is yours only while you have it: walk away from it, or have it blown
  // up, and it's gone (and never saved: save.js)
  static ourCar(v, me) { return !!v.owner || /^(estate|cal-|leon-|kart)/.test(v.id || '') || v.model === 'kart' || !!v.racer; }
  stolenSweep(dt) {
    const G = this.G, me = this.me;
    if ((this._stT = (this._stT || 0) + dt) < 0.5) return; this._stT = 0;
    for (const v of [...G.traffic.list]) {
      if (!v.stolen || v.player || v.occupied) continue;
      const d = Math.hypot(v.x - me.x, v.z - me.z);
      const wreck = v.dead || v.burnt || v.fire?.exploded;
      if (wreck) { v._goneT = (v._goneT || 0) + 0.5; if (v._goneT < 25 && d < 90) continue; }
      else if (d < 60) continue;
      G.save?.taken?.delete?.(v.id);
      G.traffic.remove(v);
    }
  }
  // ------------------------------------------------------------------ actions
  nearestVehicle(maxD = 4.5) {
    const me = this.me; let best = null, bd = maxD;
    if (me.inside) return null;
    // a front door closer than any car wins the button
    const door = this.G.interiors?.prompt; if (door && door.act === 'enter') bd = Math.min(bd, door.d + 0.5);
    for (const v of this.G.traffic.list) {
      if (!v.parked || v.hidden || v.occupied || (v.forSale && !this.G.dealers?.raided?.(v))) continue;   // (v1.3.4: a dealer's car isn't yours till it's paid for; v1.7.1: unless the place has been broken into)
      if (this.G.houseGarages?.locked(v)) continue;   // (v1.7.14: nor one behind a shut garage door)
      // a brother's own car wins when it is within reach
      const d = Math.hypot(v.x - me.x, v.z - me.z) - v.def.W / 2 - (v.owner === me.short ? 3 : 0);
      if (d < bd) { bd = d; best = v; }
    }
    return best;
  }
  // (v1.4.6: into a given car: the one you've just bought at a dealer's, dealers.js)
  toggleVehicle(into = null) {
    this.G.parkour?.reset();
    const G = this.G, me = this.me, v = this.vehicleOf(me);
    if (v) {
      // (v0.99.3: out of a burning car even while it's still rolling: you bail out, it rolls to a stop)
      const bail = !!(v.fire && !v.fire.out && !v.fire.exploded);
      if (Math.abs(v.sp || 0) > (bail ? 11 : 2)) { G.hud.toast(bail ? 'Too fast to jump out — brake!' : 'Slow down to get out'); return; }
      v.windowSide=0;v.aimCruise=null;this.cam.windowAim=false;
      v.sp = 0; v.v = 0; v.player = false; v.parked = true; if (!v.stolen) v.owner = v.owner || me.short; v.fullBeam=false; v.lightMode=0; v.lights=false; v.brake = false; v.reversing = false; v.camInside = false; v.seat = null;
      if (v.ph) { v.ph.vx = v.ph.vz = v.ph.w = 0; v.ph.gear = 1; }
      v.parkedBy = me.short; v.parkedAt = G.world.time;
      const rx = -Math.sin(v.heading), rz = Math.cos(v.heading);
      me.x = v.x + rx * (v.def.W / 2 + 0.7); me.z = v.z + rz * (v.def.W / 2 + 0.7);
      me.y = G.tiles.ground(me.x, me.z, v.y + 0.5) ?? v.y; me.heading = v.heading + Math.PI / 2;
      me.vehicle = null;
      if(v.def.wheels !== 2 && !quietDrive(v.model)) G.audio?.play('Car_Engine_Turning_Off', v.x, v.y, v.z);
      if(v.def.wheels !== 2) G.audio?.play('Car_Door_Close', me.x, me.y, me.z);
      G.events.emit('parked', { v, by: me });
      G.hud.toast(v.stolen ? 'Stolen: it\u2019s not yours to keep. Walk away and it\u2019s gone' : `${me.short} parked on ${G.roadName(v.x, v.z) || 'the street'}`, v.stolen ? 2.6 : undefined);
      if (!v.stolen) G.save.markVehicle(v);
    } else {
      const n = into || this.nearestVehicle();
      if (!n) { G.hud.toast('No vehicle within reach'); return; }
      // (v0.99.3) not into one that's on fire, nor a burnt-out shell
      if (n.burning || n.burnt || n._air) { G.hud.toast(n.burnt && !n.burning ? 'It’s a burnt-out wreck' : 'It’s on fire — keep away!', 2); return; }
      const wasNpc = !n.owner && !n.free;
      if (n.forSale) G.dealers?.taken?.(n);   // (v1.7.1: off a dealer's lot without paying)
      if (!Brothers.ourCar(n, me)) { if (!n.stolen) G.hud.toast('Stolen: yours while you drive it. Buy one to keep it', 2.4); n.stolen = true; }
      else if (/^estate/.test(n.id)) n.owner ||= me.short;
      if(n.def.wheels !== 2) G.audio?.play('Car_Door_Open', n.x, n.y, n.z);
      if (n.parked) { if (G.audio?.engineStart) G.audio.engineStart(n); else G.audio?.play('Car_Engine_Start_Up', n.x, n.y, n.z); }
      n.parked = false; n.player = true; n.free = true; n.hidden = false;
      if(n.model==='dirtbike')n._mx=null;
      me.vehicle = n.id; n.sp = 0;
      G.carDyn.loose.delete(n); if (n.ph) { n.ph.vx = n.ph.vz = n.ph.w = 0; n.ph.gear = 1; n.ph.rpm = 900; }
      if (wasNpc) G.events.emit('tookVehicle', { v: n, by: me });
      if (!n.stolen) G.save.markVehicle(n); else n.free = true;
      this.cam.lastUser = -10;
    }
  }

}

// push a circle out of a vehicle's oriented box
function pushFromBox(x, z, r, v) {
  const c = Math.cos(v.heading), s = Math.sin(v.heading);
  const dx = x - v.x, dz = z - v.z;
  const lx = dx * c + dz * s, lz = -dx * s + dz * c;
  const hx = v.def.L / 2 + r, hz = v.def.W / 2 + r;
  if (Math.abs(lx) > hx || Math.abs(lz) > hz) return [x, z];
  const px = hx - Math.abs(lx), pz = hz - Math.abs(lz);
  let ox = 0, oz = 0;
  if (px < pz) ox = Math.sign(lx) * px; else oz = Math.sign(lz) * pz;
  return [x + ox * c - oz * s, z + ox * s + oz * c];
}
// (v1.6.2) a parkour move still going as he goes into the water
function PKs(G) { return !!G.parkour?.s; }
