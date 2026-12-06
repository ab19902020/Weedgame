// (v1.5.5) Bailing out. In the air (30 m and more above the ground), Exit is Bail out (flight.js bail): Cal goes over
// the side (out of the jet, up on the ejection seat) and falls, and the aircraft flies on without him (flight.js
// derelict) until it comes down: a plane glides on and down, a helicopter with the collective dropped falls, and where
// it hits it's a fireball and, on a building, the building pays (wreckage.js).
//
// Him: the leap out (Meshy's Leap, bail_out), then the free fall (Meshy's Free Fall, skydive), steered with the stick
// (forward to track away, sideways to slide across) at up to ~55 m/s. Use or Jump pulls the cord (and at 70 m it opens
// itself); the canopy cracks open over a second (a hard jolt), and then he's flying a ram-air square: the stick turns
// it and, pushed on, speeds it up and steepens the glide, pulled back flares it (slow and flat). He lands on whatever's
// under him (a roof will do) on his feet at a walk, rolling out of it at a run; in the water he swims. Hit the ground in
// free fall and that's the end of him.
import * as THREE from 'three/webgpu';

const G0 = 9.81, TERMINAL = 55, KDRAG = G0 / (TERMINAL * TERMINAL), AUTO_OPEN = 70, LINES = 6.4;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerpA = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
const _v = new THREE.Vector3(), _a = new THREE.Vector3();

// the canopy: a seven-cell ram-air square, arched across its span (the tips drooping), its chord along +x (the leading
// edge forward), red and white cells, top and bottom skins and the cell ribs, the lines down to his shoulders
function canopy() {
  const SPAN = 9, CHORD = 3.2, R = 7.6, TH = 0.36, NU = 28, NV = 6, cols = [[0.82, 0.08, 0.06], [0.95, 0.95, 0.93], [0.1, 0.1, 0.12]];
  const P = [], C = [], I = [];
  const at = (u, v, top) => {
    const th = u * (SPAN / 2) / R, z = Math.sin(th) * R, y = Math.cos(th) * R - R;
    const x = (0.5 - v) * CHORD, prof = Math.sin(Math.PI * Math.min(1, v * 1.15)) * TH * (top ? 1 : 0.25) * (v < 0.15 ? v / 0.15 : 1);   // (thick at the nose, thin to the tail)
    return [x, y + (top ? prof : -prof * 0.3), z];
  };
  for (const top of [true, false]) {
    const base = P.length / 3;
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
      const u = i / NU * 2 - 1, v = j / NV, p = at(u, v, top); P.push(...p);
      const cell = Math.min(6, Math.floor((u + 1) / 2 * 7)), col = cols[cell === 3 ? 2 : cell % 2], k = top ? 1 : 0.72;
      C.push(col[0] * k, col[1] * k, col[2] * k);
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const a = base + i * (NV + 1) + j, b = a + NV + 1;
      if (top) I.push(a, b, a + 1, b, b + 1, a + 1); else I.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeVertexNormals();
  const mat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: THREE.DoubleSide, transparent: true });
  const grp = new THREE.Group(), skin = new THREE.Mesh(g, mat); skin.castShadow = true; grp.add(skin);
  // the lines: from the cells' bottom skin, front and back, down to the two risers on his harness
  const L = [];
  for (let i = 0; i <= 7; i++) {
    const u = i / 7 * 2 - 1;
    for (const v of [0.12, 0.6, 0.95]) { const p = at(u, v, false); L.push(p[0], p[1], p[2], 0.05, -LINES + 0.2, u < 0 ? -0.24 : 0.24); }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(L, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a2a2a, transparent: true, opacity: 0.8 }));
  grp.add(lines);
  grp.rotation.order = 'YXZ'; grp.visible = false;
  return { grp, mat, lines };
}

export class Parachute {
  constructor(G) { this.G = G; this.state = null; this.v = new THREE.Vector3(); this.c = null; this.t = 0; this.id = 1e6; this.open = 0; this.bank = 0; this.h = 0; }
  get active() { return !!this.state; }
  // out of an aircraft at p, going v, its heading h ('jet': on the ejection seat)
  start(p, v, h, kind) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[B.active];
    if (!this.c) { this.c = canopy(); G.scene.add(this.c.grp); }
    this.state = 'leap'; this.t = 0; this.h = h; this.lastG = G.tiles.terrain(p.x, p.z) ?? null; this.open = 0; this.bank = 0; this.kind = kind;
    this.v.copy(v);
    me.x = p.x; me.y = p.y; me.z = p.z; me.heading = h; me.swimming = false; me.vehicle = null;
    if (a) { a.visible = true; a.x = me.x; a.y = me.y; a.z = me.z; a.heading = h; a.act = { clip: kind === 'jet' ? 'skydive' : 'bail_out', scale: 1.2, start: kind === 'jet' ? 0 : 0.4, id: ++this.id, owner: 'chute' }; }
    G.parkour?.reset?.();
    G.hud?.toast?.('Bailed out! Use or Jump to pull the cord (it opens itself at 70 m)', 3.5);
    G.haptics?.rumble?.(0.6, 0.8, 300);
  }
  // the ground under him (a roof will do), and water over it; where the world hasn't streamed in yet, the last ground
  // he knew (or the sea's level, out at sea)
  ground(x, z, y) {
    const G = this.G, T = G.tiles, g = T.ground(x, z, y + 1) ?? T.terrain(x, z), w = T.waterLevel?.(x, z);
    if (g == null) { const sea = G.island?.isSea?.(x, z); return { g: sea ? -1e9 : this.lastG ?? -1e9, w: sea ? G.island.seaY ?? 12 : null }; }
    this.lastG = g;
    return { g, w: w != null && w > g ? w : null };
  }
  // (player.js) while he's in the air on this: it moves him; false when he isn't
  control(dt, input) {
    if (!this.state) { if (this.drop) this.pose(dt); return false; }   // (landed: the canopy still coming down behind him)
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[B.active], v = this.v;
    this.t += dt;
    const ax = input.axis(), yaw = B.cam.yaw, fx = -Math.cos(yaw), fz = -Math.sin(yaw);
    const pull = input.consume('use') || input.consume('jump');
    const here = this.ground(me.x, me.z, me.y), floor = here.w != null ? Math.max(here.w, here.g) : here.g, agl = me.y - floor;
    if (this.state === 'leap' && this.t > (this.kind === 'jet' ? 0.2 : 0.75)) { this.state = 'fall'; if (a) a.act = { clip: 'skydive', scale: 1, start: 0, id: ++this.id, owner: 'chute' }; }
    if (this.state === 'leap' || this.state === 'fall') {
      // gravity and the air (terminal velocity belly down), and the stick: track forward, slide sideways
      const sp = v.length(), drag = Math.min(40, KDRAG * sp * sp);
      if (sp > 0.01) v.addScaledVector(_v.copy(v).divideScalar(sp), -drag * dt);
      v.y -= G0 * dt;
      const tx = (-ax.y) * fx + ax.x * -fz, tz = (-ax.y) * fz + ax.x * fx;
      if (this.state === 'fall') { v.x += tx * 7 * dt; v.z += tz * 7 * dt; const hs = Math.hypot(v.x, v.z); if (hs > 22 && Math.hypot(tx, tz) > 0.1) { v.x *= 22 / hs; v.z *= 22 / hs; } }
      this.h = lerpA(this.h, Math.atan2(fz, fx), Math.min(1, dt * 2));
      if (this.state === 'fall' && (pull || agl < AUTO_OPEN)) this.deploy(agl < AUTO_OPEN && !pull);
    } else if (this.state === 'canopy') {
      // the canopy flying: a forward speed and a sink rate the stick sets (pushed on: faster, steeper; pulled back: the
      // flare), turned by the stick, carried by the wind; opening, it brakes him hard from the free fall
      this.open = Math.min(1, this.open + dt / 1.1);
      const push = clamp(-ax.y, -1, 1), fwd = push >= 0 ? 10 + push * 4 : 10 + push * 5.5, sink = push >= 0 ? 4.6 + push * 2.4 : 4.6 + push * 2.6;
      this.h += clamp(ax.x, -1, 1) * 0.85 * dt * (0.4 + 0.6 * this.open);
      this.bank += (clamp(ax.x, -1, 1) * 0.35 - this.bank) * Math.min(1, dt * 3);
      const W = G.U?.wind?.value, wx = W ? W.x * 0.6 : 0, wz = W ? W.y * 0.6 : 0;
      const k = Math.min(1, dt * (this.open < 1 ? 3.5 : 2));
      v.x += (Math.cos(this.h) * fwd + wx - v.x) * k; v.z += (Math.sin(this.h) * fwd + wz - v.z) * k; v.y += (-sink - v.y) * k;
    }
    // where that takes him: into a wall, he stops against it; down to the ground (or a roof, or the water), he's down
    let nx = me.x + v.x * dt, nz = me.z + v.z * dt, ny = me.y + v.y * dt;
    if (G.tiles.insideBuilding?.(nx, nz, ny - 0.5)) { const roof = this.ground(nx, nz, ny + 3); if (roof.g > ny + 0.6) { nx = me.x; nz = me.z; v.x *= -0.2; v.z *= -0.2; } }
    const dn = this.ground(nx, nz, Math.max(ny, me.y)), fl = dn.w != null ? Math.max(dn.w, dn.g) : dn.g;
    me.x = nx; me.z = nz; me.y = ny; me.heading = this.h;
    if (ny <= fl) { me.y = fl; this.land(dn.w != null && dn.w >= dn.g); }
    this.pose(dt);
    if (!this.state) return true;
    // the camera: behind him, further back under the canopy, looking down a little in the free fall
    const cv = this.state === 'canopy';
    B.followCam(dt, me.x, me.y + (cv ? 2.6 : 1), me.z, cv ? 10.5 : 6.5, this.h, cv ? 1.6 : 2.2, cv ? 0.22 : 0.42);
    B.speedNow = v.length();
    return true;
  }
  deploy(auto) {
    const G = this.G, a = G.brothers.actor[G.brothers.active];
    this.state = 'canopy'; this.open = 0;
    this.h = Math.atan2(this.v.z, this.v.x) || this.h;
    if (a) a.act = null;
    G.audio?.whoosh?.(); G.haptics?.rumble?.(0.9, 0.7, 350);
    G.hud?.toast?.(auto ? 'The canopy\'s opened itself. Stick to steer: forward to speed up, back to flare' : 'Canopy open. Stick to steer: forward to speed up, back to flare', 3);
  }
  land(water) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[B.active], v = this.v, falling = this.state !== 'canopy';
    const hs = Math.hypot(v.x, v.z), down = -v.y;
    this.drop = this.state === 'canopy' ? { t: 0, x: me.x, y: me.y, z: me.z } : null;
    this.state = null;
    if (a) { a.act = null; a.tiltX = 0; a.bank = 0; }
    if (water) { me.swimming = true; G.hud?.toast?.(falling && down > 30 ? 'Into the water from a height' : 'Down in the water', 2); if (falling && down > 40) G.wanted?.wasted?.(null); return; }
    if (falling && down > 20) { me.hp = 0; G.haptics?.crash?.(10); G.wanted?.wasted?.(null); return; }
    G.haptics?.hit?.(false);
    if (hs > 6.5 && G.parkour?.path) G.parkour.path('land_roll', 1.25, this.h, { from: 2.1 });
    B.vel && (B.vel.x = B.vel.z = 0);
  }
  // Cal and the canopy: in the free fall, the skydive clip, belly to the ground; under the canopy, hanging in the
  // harness (arms up to the toggles: poseArms), the canopy over him banking into the turn
  pose(dt) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[B.active], C = this.c;
    if (a && this.state) {
      a.visible = true; a.x = me.x; a.y = me.y; a.z = me.z; a.heading = this.h; a.speed = 0; a.speedNow = 0; a.gaitSpeed = 0; a.running = false; a.t += dt;
      a.pose = 'idle';
      a.tiltX = 0; a.bank = this.state === 'canopy' ? this.bank * 0.6 : 0;
    }
    if (!C) return;
    if (this.state === 'canopy') {
      const o = this.open, s = 0.25 + 0.75 * (1 - (1 - o) ** 3);
      C.grp.visible = true; C.mat.opacity = 1; C.lines.material.opacity = 0.8;
      C.grp.scale.set(s, 0.6 + 0.4 * s, s);
      // (the risers, LINES - 0.2 under the canopy as it's scaled, come down to his shoulders)
      const up = 1.55 + (LINES - 0.2) * (0.6 + 0.4 * s);
      C.grp.position.set(me.x - Math.sin(this.bank) * Math.sin(this.h) * up * 0.5, me.y + up * Math.cos(this.bank), me.z + Math.sin(this.bank) * Math.cos(this.h) * up * 0.5);
      C.grp.rotation.set(-this.bank, -this.h, 0.12, 'YXZ');
    } else if (this.drop) {
      // landed: the canopy collapses down behind him and is gone
      const D = this.drop; D.t += dt;
      const k = Math.min(1, D.t / 2.4);
      C.grp.position.y = Math.max(D.y + 0.3, C.grp.position.y - dt * (2 + k * 6));
      C.grp.scale.y = Math.max(0.15, C.grp.scale.y - dt * 0.5);
      C.mat.opacity = 1 - k; C.lines.material.opacity = 0.8 * (1 - k);
      if (k >= 1) { C.grp.visible = false; this.drop = null; }
    } else C.grp.visible = false;
  }
  // (app.js onHero) under the canopy, his hands up on the toggles either side above his head
  poseArms(slot, a, arms) {
    if (this.state !== 'canopy' || !arms?.ok || a.id !== 'brother' + this.G.brothers.active) return;
    slot.body.updateMatrixWorld(true);
    const h = this.h, fwd = _v.set(Math.cos(h), 0, Math.sin(h)), side = new THREE.Vector3(-Math.sin(h), 0, Math.cos(h));
    const sh = _a.set(a.x, a.y + 1.45, a.z);
    for (const s of ['L', 'R']) {
      const sg = s === 'R' ? 1 : -1, pull = (s === 'R' ? Math.max(0, this.bank) : Math.max(0, -this.bank)) * 0.9;
      const t = sh.clone().addScaledVector(side, sg * 0.32).addScaledVector(fwd, 0.08).add(new THREE.Vector3(0, 0.62 - pull * 0.35, 0));
      const F = new THREE.Vector3(0, 1, 0), N = side.clone().multiplyScalar(-sg);
      arms.reach(s, arms.wristFor(s, t, F, N), F, N, side.clone().multiplyScalar(sg).add(new THREE.Vector3(0, -0.3, 0)), 1);
      arms.curl(s, [1.1, 1.2, 0.8], [1.1, 1.2, 0.8], [0.5, 0.6, 0.5], 1);
    }
  }
  // (crashed, arrested, or a load) out of it at once
  cancel() { if (this.state) { this.state = null; const a = this.G.brothers.actor[this.G.brothers.active]; if (a) a.act = null; } if (this.c) this.c.grp.visible = false; this.drop = null; }
}
