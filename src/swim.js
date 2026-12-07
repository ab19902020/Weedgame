// (v1.6.2) Swimming, laid out as GTA V's. On the top the stick swims the crawl (Meshy's Swim Forward, on Cal's rig),
// treading water when it's let go (Swim Idle); Cross held (Shift, the Run button) swims hard. Circle (Ctrl or Z, the
// Dive button) takes him under. Under the water the stick swims the way the camera looks, so look down and push to go
// deeper: a breaststroke and frog kick (Meshy text-to-motion), the body tipped along the way he goes. Square (Space,
// the Up button) swims straight up, Circle held straight down; let go of it all and he hangs there, drifting slowly up.
// He has LUNGS seconds of breath down there (fewer swimming hard); after that the water starts to hurt, and at the top
// he gasps it back. Falling in from a height (a jump off the harbour wall, a dive off a boat) takes him under, deeper
// the harder he hit the water.
// player.js walk() hands over to step() while he's in deep water; riggedPeople.js picks the clip (swim, swim_idle,
// swim_under) and turns him about his hips; underwater.js draws the world down there.
import { seaHeight } from './seaSwell.js';
import { lerpAngle } from './traffic.js';

export const LUNGS = 40;
// where his root (the soles of his feet, as the rig is built) sits under the surface: treading water upright his head
// is out, his chin on the water (the tread puts his Head bone 1.4 m up); swimming the crawl he lies along the top,
// his back and the back of his head just awash (the crawl's Head bone 0.63 m up, his hips 0.46)
export const TREAD_DEPTH = 1.25, CRAWL_DEPTH = 0.5;
const HIPS = 0.4;            // (the breaststroke's hips above his root)
const CHEST = 1.18;          // (treading water upright: the middle of him)
const mix = (a, b, k) => a + (b - a) * k;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

// the top of the water where he is: the sea's swell (the same waves its shader draws), or a lake or river, still
export function surfaceAt(G, x, z, lvl, depth = null) {
  if (lvl == null) return null;
  const sea = G.island && Math.abs(lvl - G.island.seaY) < 0.02;
  return sea ? lvl + seaHeight(x, z, G.U?.t?.value ?? G.time ?? 0, G.world?.cur?.rain || 0, depth) : lvl;
}

function state(B) { return B.swimS ||= { vy: 0, air: 1, under: false, pitch: 0, blend: 0, diveT: -9, splT: 0, bubT: 0, gasp: false, ty: null, hurtT: 0 }; }

// Is he swimming? Over deep water and in it (in the air above it he falls till he meets it). Coming in from a
// fall, he goes under with it.
// (v1.6.8) vyIn: coming in at this speed (a dive off Sonning House's springboard), else a fall's own
export function enter(B, lvl, gy0, wdep, vyIn = null) {
  const G = B.G, me = B.me, S = state(B), PK = G.parkour;
  if (lvl == null) return (me.swimming = false);
  const deep = me.swimming ? wdep > 1.05 : wdep > 1.3;
  if (!deep) { if (me.swimming) { S.under = false; S.vy = 0; } return (me.swimming = false); }
  if (me.swimming) return true;
  const top = surfaceAt(G, me.x, me.z, lvl, wdep);
  if (vyIn == null && me.y > top + 0.12 && !(me.y < top + 1.2 && !PK?.air)) return false;
  const vy = vyIn ?? (PK?.air ? PK.vy : 0);
  if (PK) PK.reset();
  const a = B.actor[B.active]; if (a.act && !a.act.owner) a.act = null;
  S.under = vy < -4.5; S.vy = S.under ? Math.max(-11, vy) * 0.5 : 0; S.diveT = S.under ? G.time : -9; S.blend = S.under ? 1 : 0;
  S.pitch = S.under ? -1.2 : 0;
  if (vy < -2.5) {   // a plunge: a burst of spray, the boom of it
    const k = Math.min(1, -vy / 14);
    G.breakables?.debris.burst('drop', Math.round(18 + k * 40), me.x, top + 0.1, me.z, B.vel.x * 0.3, 2 + k * 4, B.vel.z * 0.3, 1 + k);
    G.audio?.play?.('water', me.x, top, me.z, 0.6 + k * 0.4);
    G.underwater?.bubbles(me.x, top - 0.6, me.z, Math.round(10 + k * 20), 0.6);
  }
  me.y = Math.min(me.y, top - (S.under ? 0.9 : TREAD_DEPTH));
  return (me.swimming = true);
}

// One frame of it: moving him, his breath, the camera
export function step(B, dt, input, lvl, gy0, wdep) {
  const G = B.G, me = B.me, a = B.actor[B.active], S = state(B), cam = B.cam;
  const ax = input.axis(), stick = Math.min(1, Math.hypot(ax.x, ax.y));
  const fast = !!(input.padRun || input.held.has('run'));
  const up = input.held.has('brake') || input.held.has('jump') || !!input.padUp;
  const down = input.held.has('crouch') || !!input.padDive;
  const dive = input.consume('dive') | input.consume('crouch');
  if (me.drunk > 0) me.drunk = Math.max(0, me.drunk - dt / 150);
  // (v1.6.8) indoors (Sonning House's pool): the house's own floor and walls
  const IN = G.interiors?.at?.(me);
  const floorAt = IN ? (x, z) => IN.floorAt(x, z, me.y) + 0.15 : (x, z) => { const g = G.tiles.ground(x, z, me.y + 0.3); return (g ?? lvl - 20) + 0.15; };
  // ---- the way he swims: the stick, the way the camera faces
  const fx = -Math.cos(cam.yaw), fz = -Math.sin(cam.yaw);
  let tx = 0, ty = 0, tz = 0;
  if (!S.under) {
    const sp = (fast ? 2.6 : 1.45) * stick;
    const dx = -ax.y * fx + ax.x * -fz, dz = -ax.y * fz + ax.x * fx, l = Math.hypot(dx, dz);
    if (l > 0.01) { tx = dx / l * sp; tz = dz / l * sp; }
    if (dive || down) {   // a duck dive: head down, under
      S.under = true; S.vy = -2.6; S.diveT = G.time; S.gasp = false;
      const top = surfaceAt(G, me.x, me.z, lvl, wdep);
      G.breakables?.debris.burst('drop', 14, me.x, top + 0.1, me.z, B.vel.x * 0.3, 1.6, B.vel.z * 0.3, 0.8);
      G.audio?.play?.('water', me.x, top, me.z, 0.5);
      G.underwater?.bubbles(me.x, top - 0.5, me.z, 12, 0.4);
    }
  } else {
    // (the camera's resting tilt looks a little down: level with it, he swims level)
    const p = cam.pitch - 0.12, cp = Math.cos(p), spn = Math.sin(p), sp = fast ? 2.9 : 1.7;
    let dx = -ax.y * fx * cp + ax.x * -fz, dy = ax.y * spn, dz = -ax.y * fz * cp + ax.x * fx;
    dy += (up ? 1 : 0) - (down ? 1 : 0);
    const l = Math.hypot(dx, dy, dz);
    if (l > 0.05) { const m = Math.min(1, l) * sp / l; tx = dx * m; ty = dy * m; tz = dz * m; }
    else ty = 0.22;   // (let go: drifting slowly up)
    if (G.time - S.diveT < 0.55) ty = Math.min(ty, -1.6);   // (the duck dive carries him down a moment)
  }
  const k = ease(S.under ? 2.4 : 3.2, dt);   // (water: slow to get going, a glide to a stop)
  B.vel.x += (tx - B.vel.x) * k; B.vel.z += (tz - B.vel.z) * k;
  if (S.under) S.vy += (ty - S.vy) * ease(2.2, dt);
  let nx = me.x + B.vel.x * dt, nz = me.z + B.vel.z * dt;
  [nx, nz] = IN ? IN.collide(nx, nz, 0.32, me.y) : B.collideCircle(nx, nz, 0.32, me.y);
  // boats and cars in the water push him off
  if (!IN) for (const v of G.traffic.list) {
    const ddx = nx - v.x, ddz = nz - v.z; if (ddx * ddx + ddz * ddz > 64 || me.y - (v.y || 0) > 1.6) continue;
    [nx, nz] = B.pushOff(nx, nz, v);
  }
  const mv = Math.hypot(nx - me.x, nz - me.z), hs = mv / Math.max(dt, 1e-3);
  me.x = nx; me.z = nz;
  const top = surfaceAt(G, me.x, me.z, lvl, wdep), floor = floorAt(me.x, me.z);
  S.top = top;
  // how much he's swimming (0 treading water or hanging still, 1 swimming)
  const s3 = Math.hypot(hs, S.under ? S.vy : 0);
  S.blend += ((s3 > 0.35 ? 1 : 0) - S.blend) * ease(2.6, dt);
  if (!S.under) {
    const want = Math.max(floor - 0.1, top - mix(TREAD_DEPTH, CRAWL_DEPTH, S.blend));
    me.y += (want - me.y) * ease(5, dt);
    S.vy = 0;
  } else {
    me.y += S.vy * dt;
    if (me.y < floor) { me.y = floor; if (S.vy < 0) S.vy = 0; }
    // his head breaks the surface: back on the top (with a gasp if he was short of breath)
    const surfY = top - mix(TREAD_DEPTH + 0.05, CRAWL_DEPTH + 0.12, S.blend);
    if (me.y >= surfY && S.vy > -0.1 && !down && G.time - S.diveT > 0.8) {
      S.under = false; me.y = Math.min(me.y, surfY);
      G.breakables?.debris.burst('drop', 10, me.x, top + 0.1, me.z, 0, 1.2, 0, 0.6);
      G.audio?.play?.('water', me.x, top, me.z, 0.4);
      if (S.air < 0.6) G.audio?.gasp?.(1 - S.air);
    }
  }
  // tipped along the way he swims under the water (nose down in the dive)
  const pitchWant = S.under && S.blend > 0.15 ? Math.max(-1.35, Math.min(1.2, Math.atan2(S.vy, Math.max(0.25, hs)))) : 0;
  S.pitch += (pitchWant - S.pitch) * ease(G.time - S.diveT < 0.6 ? 7 : 3.2, dt);
  if (hs > 0.2) me.heading = lerpAngle(me.heading, Math.atan2(B.vel.z, B.vel.x), Math.min(1, dt * (S.under ? 4 : 6)));
  // ---- his breath
  if (S.under) {
    S.air = Math.max(0, S.air - dt / LUNGS * (fast ? 1.7 : 1));
    if (S.air <= 0 && G.wanted && !G.wanted.hold) {
      me.hp = Math.max(0, (me.hp ?? 100) - dt * 11); G.wanted.lastHurt = G.time; G.wanted.hitFlash = Math.min(0.6, (G.wanted.hitFlash || 0) + dt * 0.8);
      if ((S.hurtT -= dt) <= 0) { S.hurtT = 1.1; G.haptics?.rumble?.(0.5, 0.3, 140); G.underwater?.bubbles(me.x, me.y + 1.4, me.z, 8, 0.25); }
      if (me.hp <= 0) G.wanted.wasted?.(null);
    }
  } else S.air = Math.min(1, S.air + dt * 0.3);
  me.air = S.air; me.under = S.under;
  // ---- the figure
  a.x = me.x; a.y = me.y; a.z = me.z; a.heading = me.heading; a.speed = hs; a.running = fast && hs > 1.8;
  a.phase = (a.phase + hs * dt * 2.6) % (Math.PI * 2); a.t += dt;
  a.pose = 'swim'; a.swimming = true; a.wading = false; a.under = S.under; a.gait = null; a.kneel = false; a.jumpTime = 0;
  a.swimSpeed = s3; a.swimPitch = S.pitch * Math.min(1, S.blend * 1.5); a.swimFast = fast;
  if (a.act && !a.act.owner) a.act = null;
  B.speedNow = hs;
  // ---- splashes and the wake on the top; bubbles under it
  if (!S.under) {
    S.splT -= dt;
    if (hs > 0.4 && S.splT <= 0) {
      S.splT = fast ? 0.32 : 0.55;
      G.breakables?.debris.burst('drop', fast ? 9 : 6, me.x + Math.cos(me.heading) * 0.5, top + 0.12, me.z + Math.sin(me.heading) * 0.5, B.vel.x * 0.3, 1.4, B.vel.z * 0.3, 0.7);
      G.audio?.play?.('water', me.x, top, me.z, fast ? 0.5 : 0.4);
    }
    G.U.wake.value.set(me.x, me.z, Math.min(1, 0.25 + hs * 0.5));
  } else {
    if (G.U.wake.value.z > 0) G.U.wake.value.z = Math.max(0, G.U.wake.value.z - dt * 0.8);
    if ((S.bubT -= dt) <= 0) {
      S.bubT = (fast ? 0.35 : 0.7) + Math.random() * 0.8;
      const h = me.heading, up1 = S.blend > 0.5 ? HIPS + 0.25 : CHEST + 0.4;
      G.underwater?.bubbles(me.x + Math.cos(h) * (S.blend > 0.5 ? 0.75 : 0.1), me.y + up1, me.z + Math.sin(h) * (S.blend > 0.5 ? 0.75 : 0.1), 2 + (Math.random() * 4 | 0), 0.12);
    }
  }
  B._inWater = true;
  // ---- the camera
  const fm = cam.foot;
  B.firstPerson = fm === 1; B.scopeActive = false; cam.aimBlend = 0;
  if (cam.baseFov && Math.abs(G.camera.fov - cam.baseFov) > 0.05) { G.camera.fov += (cam.baseFov - G.camera.fov) * Math.min(1, dt * 8); G.camera.updateProjectionMatrix(); }
  a.visible = fm !== 1;
  const rig = G.people?.rigs?.active?.get?.(a.id); if (rig?.root) rig.root.visible = fm !== 1;
  const body = S.under ? me.y + mix(CHEST, HIPS, S.blend) : top + 0.32;
  S.ty = S.ty == null ? body : S.ty + (body - S.ty) * ease(6, dt);
  if (fm === 1) {
    // his eyes: at the top, just out of the water; under it, at his head
    const lookYaw = cam.yaw + Math.PI, h = me.heading, cpp = Math.cos(cam.pitch), spp = Math.sin(cam.pitch);
    const ex = me.x + Math.cos(h) * (S.under ? 0.55 * S.blend : 0.1), ey = S.under ? S.ty + 0.18 : top + 0.16, ez = me.z + Math.sin(h) * (S.under ? 0.55 * S.blend : 0.1);
    cam.x = ex; cam.y = ey; cam.z = ez;
    G.camera.position.set(ex, ey, ez);
    G.camera.lookAt(ex + Math.cos(lookYaw) * cpp * 20, ey - spp * 20, ez + Math.sin(lookYaw) * cpp * 20);
    B.setNear(0.08);
    if (!S.under) me.heading = lerpAngle(me.heading, lookYaw, Math.min(1, dt * 4));
  } else {
    const baseD = fm === 0 ? 4.2 : fm === 2 ? 6.6 : 10.5;
    const forward = ax.y < -0.55 && Math.abs(ax.x) < 0.35;
    // (the camera stays on its own side of the surface: above it while he swims on the top, below it when he's under)
    cam.water = S.under ? { below: top - 0.28 } : { above: top + 0.32 };
    B.followCam(dt, me.x, S.ty, me.z, S.under ? baseD * 0.85 : baseD, hs > 0.5 && forward ? me.heading : null, 0.7, S.under ? null : [0.24, 0.2, 0.36, 0.85][fm]);
    cam.water = null;
  }
}
