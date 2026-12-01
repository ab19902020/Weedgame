// The Chapter 1 opening's cutscenes (v0.70): "Last Orders" in The Shepherd's Crook pub, meeting Smudge at his
// terrace in Whitley, and the drop hand-overs. Played inside the real interiors (interiorPlan.js), blocked in each
// building's own plan coordinates and turned into the world with interiors.toWorld. The director drives cinematic
// camera shots with smooth FOV blending, gentle handheld breathing, slow push-ins, smooth tracking, camera jolts,
// and temporary interior key lights (removed cleanly when the cutscene ends).
import * as THREE from 'three/webgpu';

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);

// ---------------------------------------------------------------- the camera
export class Director {
  constructor(S) {
    this.S = S; this.shot = null; this.prev = null; this.blendT = 0; this.blendDur = 0;
    this.bounds = null; this.time = 0; this._shake = 0; this._shakeDur = 0;
    this._p = new THREE.Vector3(); this._l = new THREE.Vector3();
    this._curLook = null;
  }
  // a shot: { pos: [x,y,z] | () => [x,y,z], look: same, fov, drift }
  cut(shot) { this.shot = shot; this.prev = null; this._curLook = null; }
  blend(shot, secs = 1.5) { this.prev = this.eval(this.shot); this.shot = shot; this.blendT = 0; this.blendDur = Math.max(0.01, secs); }
  shake(amount = 0.08, dur = 0.45) { this._shake = Math.max(this._shake, amount); this._shakeDur = Math.max(this._shakeDur, dur); this._shakeT = 0; }
  eval(shot) {
    if (!shot) return null;
    const f = v => (typeof v === 'function' ? v() : v);
    return { pos: f(shot.pos), look: f(shot.look), fov: shot.fov || 48, drift: shot.drift ?? 0.016 };
  }
  clear() { this.shot = null; this.prev = null; this.bounds = null; this._curLook = null; this._shake = 0; }
  // keep the camera inside the room (interior scenes): local plan box with a margin
  clamp(p) {
    const b = this.bounds; if (!b) return p;
    const I = this.S.G.interiors, [lx, ly] = I.toLocal(b.site, p[0], p[2]);
    const cx = Math.max(b.x0 + 0.28, Math.min(b.x1 - 0.28, lx)), cy = Math.max(b.y0 + 0.28, Math.min(b.y1 - 0.28, ly));
    if (cx === lx && cy === ly) return p;
    const [x, z] = I.toWorld(b.site, cx, cy); return [x, p[1], z];
  }
  apply(dt, camera) {
    let s = this.eval(this.shot); if (!s) return false;
    this.time += dt;
    if (this.prev) {
      this.blendT += dt; const k = smooth(Math.min(1, this.blendT / this.blendDur)), a = this.prev;
      s = {
        pos: s.pos.map((v, i) => lerp(a.pos[i], v, k)),
        look: s.look.map((v, i) => lerp(a.look[i], v, k)),
        fov: lerp(a.fov || 48, s.fov || 48, k),
        drift: lerp(a.drift ?? 0.016, s.drift ?? 0.016, k),
      };
      if (k >= 1) this.prev = null;
    }
    const p = this.clamp(s.pos).slice();
    // Subtle handheld breathing so dialogue beats feel filmed rather than frozen
    const dr = s.drift || 0;
    if (dr > 0) {
      const t = this.time;
      p[0] += Math.sin(t * 0.73) * dr;
      p[1] += Math.sin(t * 1.12 + 1.4) * dr * 0.65;
      p[2] += Math.cos(t * 0.61 + 0.7) * dr;
    }
    // Brief camera jolt (tray spill, police ambush)
    if (this._shake > 0.001) {
      this._shakeT = (this._shakeT || 0) + dt;
      const decay = Math.max(0, 1 - this._shakeT / Math.max(0.05, this._shakeDur));
      const amp = this._shake * decay * decay;
      p[0] += Math.sin(this.time * 47) * amp;
      p[1] += Math.cos(this.time * 53) * amp * 0.8;
      p[2] += Math.sin(this.time * 41 + 2) * amp;
      if (decay <= 0) this._shake = 0;
    }
    // Smooth look target so tracking shots glide effortlessly when characters start/stop turning
    if (!this._curLook || dt <= 0) this._curLook = s.look.slice();
    else {
      const lk = 1 - Math.exp(-9 * dt);
      this._curLook[0] += (s.look[0] - this._curLook[0]) * lk;
      this._curLook[1] += (s.look[1] - this._curLook[1]) * lk;
      this._curLook[2] += (s.look[2] - this._curLook[2]) * lk;
    }
    camera.position.set(p[0], p[1], p[2]);
    camera.lookAt(this._l.set(this._curLook[0], this._curLook[1], this._curLook[2]));
    const fov = s.fov || 48;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    return true;
  }
}

// head height of an actor (seated people sit lower; human head eye level)
export const headOf = a => [a.x, (a.y ?? 0) + (a.pose === 'seated' ? 1.18 : 1.58) * (a.look?.h || 1), a.z];
// a close-up: in front of the actor (turned a touch to one side), at eye level, looking at the face
export function closeUp(a, dist = 1.32, side = 0.34, fov = 36) {
  return {
    fov, drift: 0.014,
    pos: () => { const [x, y, z] = headOf(a), h = a.heading, fx = Math.cos(h), fz = Math.sin(h); return [x + fx * dist - fz * side, y + 0.02, z + fz * dist + fx * side]; },
    look: () => { const [x, y, z] = headOf(a); return [x, y - 0.02, z]; },
  };
}
// over the shoulder: behind `from`, off their shoulder, framing `to` cleanly
export function overShoulder(from, to, back = 0.82, side = 0.42, fov = 40) {
  return {
    fov, drift: 0.015,
    pos: () => {
      const A = headOf(from), B = headOf(to);
      let dx = B[0] - A[0], dz = B[2] - A[2]; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
      return [A[0] - dx * back - dz * side, A[1] + 0.1, A[2] - dz * back + dx * side];
    },
    look: () => {
      const A = headOf(from), B = headOf(to);
      return [lerp(A[0], B[0], 0.82), B[1] - 0.04, lerp(A[2], B[2], 0.82)];
    },
  };
}
// cut to `start` and gently push in to `end` over `secs` (gives dialogue beats cinematic depth)
function pushShot(S, start, end, secs = 3.2) { S.dir.cut(start); S.dir.blend(end, secs); }

// Temporary interior fill/key lights for cutscenes (automatically removed by clearCast on scene exit)
function addRoomLight(S, name, pos, color, intensity, dist = 9) {
  const lt = new THREE.PointLight(color, intensity, dist, 1.6);
  lt.position.set(pos[0], pos[1], pos[2]);
  return S.prop(name, lt);
}

// ---------------------------------------------------------------- detailed cutscene props
function pintMesh() {
  const g = new THREE.Group();
  // Classic British nonic pint glass profile (narrow base, slight upper bulge, crisp rim)
  const pts = [
    new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.031, 0.0), new THREE.Vector2(0.035, 0.05),
    new THREE.Vector2(0.041, 0.105), new THREE.Vector2(0.045, 0.125), new THREE.Vector2(0.042, 0.15),
  ];
  const beer = new THREE.Mesh(
    new THREE.LatheGeometry(pts, 14),
    new THREE.MeshStandardMaterial({ color: 0xc88218, roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.88 })
  );
  const foam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.043, 0.024, 14),
    new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.92 })
  );
  foam.position.y = 0.158;
  g.add(beer, foam);
  return g;
}
export function makeTray() {
  const g = new THREE.Group(); g.name = 'tray of three pints';
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.45, metalness: 0.45 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x9aa2ab, roughness: 0.28, metalness: 0.8 });
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.195, 0.014, 24), baseMat);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.008, 6, 24), rimMat);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.009;
  g.add(tray, rim); g.userData.pints = [];
  for (let i = 0; i < 3; i++) {
    const p = pintMesh(), a = i * 2.1 + 0.3;
    p.position.set(Math.cos(a) * 0.088, 0.008, Math.sin(a) * 0.088);
    g.add(p); g.userData.pints.push(p);
  }
  return g;
}
export function makeBag() {
  const g = new THREE.Group(); g.name = "Smudge's holdall bag";
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.86, metalness: 0.05 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.72, metalness: 0.12 });
  const zipMat = new THREE.MeshStandardMaterial({ color: 0x9ca3ad, roughness: 0.35, metalness: 0.85 });
  // Rounded holdall/duffel cylinder lying along X
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.22, 6, 14), canvasMat);
  body.rotation.z = Math.PI / 2; body.scale.set(0.88, 1, 0.96); body.position.y = 0.11;
  g.add(body);
  // Twin webbing reinforcement straps & carry handles
  for (const sx of [-0.09, 0.09]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.011, 5, 16), trimMat);
    band.rotation.y = Math.PI / 2; band.position.set(sx, 0.11, 0);
    g.add(band);
  }
  for (const sz of [-0.055, 0.055]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.009, 5, 14, Math.PI), trimMat);
    handle.position.set(0, 0.185, sz);
    g.add(handle);
  }
  // Top zip strip
  const zip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.012, 0.016), zipMat);
  zip.position.set(0, 0.212, 0);
  g.add(zip);
  return g;
}
export function makeParcel() {
  const g = new THREE.Group(); g.name = 'drop parcel';
  const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.12), new THREE.MeshStandardMaterial({ color: 0x8f7454, roughness: 0.88 }));
  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.164, 0.025, 0.124), new THREE.MeshStandardMaterial({ color: 0xc2ab82, roughness: 0.5 }));
  g.add(wrap, tape);
  return g;
}

// ---------------------------------------------------------------- the cast's looks (natural, grounded citizens)
export const LOOKS = {
  brian: { citizen: null, female: false, face: 3, h: 1.03, build: 0.62, top: 0xf0eee8, legs: 0x22252b, hair: 0x8b8984, style: 1, outfit: 3, cap: false, hood: false, bag: false, umbrella: 0, hiVis: false },
  terry: { citizen: null, female: false, face: 2, h: 1.0, build: 0.55, top: 0x1d2b4f, legs: 0x3b3f47, hair: 0x5b4636, style: 1, outfit: 5, top2: 0xe6e3dc, cap: false, hood: false, bag: false, umbrella: 0, hiVis: false },
  smudge: { citizen: null, female: false, face: 1, h: 0.98, build: 0.48, top: 0x2a2d33, legs: 0x1a1c20, hair: 0x18120e, style: 6, outfit: 4, cap: true, hood: true, bag: false, umbrella: 0, hiVis: false },
};

// ---------------------------------------------------------------- Scene 1: "Last Orders"
export async function lastOrders(S) {
  const G = S.G, I = G.interiors, s = I.byId.get(S.D.pub.site); if (!s) throw new Error('story pub site missing');
  const b = S.goInside(s), y0 = b.floor0, P = s.plan;
  const W = (lx, ly) => I.toWorld(s, lx, ly), face = (dx, dy) => Math.atan2(s.ax[1] * dx + s.ay[1] * dy, s.ax[0] * dx + s.ay[0] * dy);
  const at = (a, lx, ly) => { const [x, z] = W(lx, ly); a.x = x; a.z = z; };
  const angleTo = (a, o) => Math.atan2(o.z - a.z, o.x - a.x);
  const lookAt = (a, o) => { a.heading = angleTo(a, o); };
  S.dir.bounds = { site: s, x0: 0, y0: 0, x1: s.W, y1: s.D };
  const L = (lx, ly, h) => { const [x, z] = W(lx, ly); return [x, y0 + h, z]; };

  // Warm pub cutscene lighting (disposed automatically on clearCast)
  addRoomLight(S, 'pubKey', L(s.W * 0.48, s.D * 0.55, 2.7), 0xffdda8, 5.5, 11);
  addRoomLight(S, 'pubBar', L(s.W * 0.45, s.D - 1.6, 2.4), 0xffc878, 4.0, 7);

  // The cast: Dez behind the bar, Brian at the middle till, Terry at table six in his good jacket, watching regulars
  const st = P.staffSpots, tillY = st[1].y;
  const dez = S.hero; S.place(dez, ...W(st[0].x, st[0].y), y0, face(0, -1)); dez.pose = 'idle';
  const brian = S.cast('brian', LOOKS.brian, ...W(st[1].x, tillY), y0, face(0, -1));
  const terrySeat = P.seats.find(q => !q.stool && q.dy > 0) || P.seats[P.seats.length - 1];
  const terry = S.cast('terry', LOOKS.terry, ...W(terrySeat.x, terrySeat.y), y0 + 0.5 - 0.87 * LOOKS.terry.h, face(terrySeat.dx, terrySeat.dy)); terry.pose = 'seated';
  const regulars = [];
  for (const [k, q] of P.seats.filter(q => q.stool).filter((_, i) => i === 1 || i === 4).entries()) {
    const r = S.cast('regular' + k, null, ...W(q.x, q.y), 0, face(q.dx, q.dy)); r.y = y0 + 0.78 - 0.87 * (r.look.h || 1); r.pose = 'seated'; regulars.push(r);
  }
  const other = P.seats.find(q => !q.stool && q.dy > 0 && Math.abs(q.x - terrySeat.x) > 3);
  if (other) { const r = S.cast('regular2', null, ...W(other.x, other.y), 0, face(other.dx, other.dy)); r.y = y0 + 0.5 - 0.87 * (r.look.h || 1); r.pose = 'seated'; regulars.push(r); }
  const table = P.items.find(i => /table/.test(i.type) && Math.abs(i.x - terrySeat.x) < 0.6 && Math.abs(i.y - terrySeat.y) < 1.2) || { x: terrySeat.x, y: terrySeat.y + 0.62 };
  const tripL = [table.x + 0.78, table.y + 1.05], brianL = [table.x + 1.82, table.y + 2.15];
  const barEndL = [Math.max(1.0, st[0].x - 1.55), tillY - 2.2];

  // 1. Establishing dolly across The Shepherd's Crook (below the hanging pool lamp) as Brian bellows across the bar
  S.dir.cut({ fov: 48, drift: 0.01, pos: L(s.W - 1.1, 1.3, 1.88), look: L(s.W * 0.44, s.D - 2.3, 1.42) });
  S.dir.blend({ fov: 44, drift: 0.014, pos: L(s.W - 2.5, 2.3, 1.82), look: () => headOf(brian) }, 4.6);
  await S.fade(0, 0.75);
  await S.wait(0.8);
  brian.pose = 'point';
  S.turn(dez, angleTo(dez, brian), 0.35);
  await S.say('PUB_001');
  brian.pose = 'idle';

  // 2. Quick push-in on Dez flustered behind the bar
  pushShot(S, closeUp(dez, 1.55, -0.32, 38), closeUp(dez, 1.32, -0.22, 35), 2.4);
  await S.say('PUB_002');

  // 3. Carrying the tray of three pints out to Table 6 (smooth tracking shot + swaying tray)
  const tray = S.prop('tray', makeTray());
  S.carry(dez, tray, 0.42, 1.12, true);
  at(dez, ...barEndL); { const [x, z] = W(...tripL); lookAt(dez, { x, z }); }
  S.dir.cut({
    fov: 44, drift: 0.018,
    pos: L(0.85, Math.max(2.3, tripL[1] + 1.7), 1.85),
    look: () => { const h = headOf(dez); return [h[0], h[1] - 0.22, h[2]]; },
  });
  S.dir.blend({
    fov: 40, drift: 0.018,
    pos: L(Math.max(0.85, tripL[0] - 1.5), Math.max(1.8, tripL[1] + 1.35), 1.68),
    look: () => { const h = headOf(dez); return [h[0], h[1] - 0.18, h[2]]; },
  }, Math.max(1.5, S.walkTime(dez, [W(...tripL)], 1.25)));
  const walk = S.walk(dez, [W(...tripL)], 1.25);
  await S.wait(Math.max(0.5, S.walkTime(dez, [W(...tripL)], 1.25) - 1.6));

  // 4. The stumble and spill — camera jolts as three pints fly across Terry, regulars turn to stare
  const said = S.say('PUB_003');
  await walk;
  S.dir.cut(overShoulder(dez, terry, 0.92, 0.46, 42));
  await S.wait(0.75);
  S.dir.shake(0.075, 0.45);
  S.spill(tray, terry);
  terry.pose = 'hands';
  for (const r of regulars) S.turn(r, angleTo(r, terry), 0.55);
  await said;

  // 5. Brian strides round from the bar (animated walk, no teleport)
  at(brian, barEndL[0] + 0.5, barEndL[1]);
  lookAt(brian, dez);
  S.dir.cut({ fov: 44, drift: 0.016, pos: L(Math.min(s.W - 0.7, brianL[0] + 1.7), Math.max(0.9, brianL[1] - 1.4), 1.75), look: () => headOf(brian) });
  await Promise.all([
    S.walk(brian, [W(...brianL)], 1.45),
    S.turn(dez, angleTo(dez, { x: W(...brianL)[0], z: W(...brianL)[1] }), 0.6),
  ]);
  await S.turn(brian, angleTo(brian, dez), 0.3);

  // 6. The firing — shot/reverse-shot with subtle push-ins and natural gesturing
  pushShot(S, overShoulder(dez, brian, 0.86, 0.4, 41), overShoulder(dez, brian, 0.74, 0.36, 38), 3.4);
  brian.pose = 'talk'; await S.say('PUB_004'); brian.pose = 'idle';

  pushShot(S, overShoulder(brian, dez, 0.85, 0.4, 40), overShoulder(brian, dez, 0.75, 0.36, 37), 3.0);
  await S.say('PUB_005');

  pushShot(S, overShoulder(dez, brian, 0.82, 0.38, 39), overShoulder(dez, brian, 0.7, 0.34, 36), 3.5);
  brian.pose = 'talk'; await S.say('PUB_006'); brian.pose = 'idle';

  pushShot(S, closeUp(dez, 1.32, 0.28, 36), closeUp(dez, 1.18, 0.22, 34), 2.8);
  await S.say('PUB_007');

  pushShot(S, overShoulder(dez, brian, 0.78, 0.38, 38), closeUp(brian, 1.25, 0.28, 35), 3.2);
  const s8 = S.say('PUB_008'); await S.wait(1.4); brian.pose = 'point'; await s8;

  pushShot(S, closeUp(dez, 1.22, -0.24, 34), closeUp(dez, 1.08, -0.18, 32), 2.2);
  await S.say('PUB_009');

  const [exX, exZ] = W(P.exit.x, P.exit.y);
  S.turn(brian, angleTo(brian, { x: exX, z: exZ }), 0.45);
  pushShot(S, closeUp(brian, 1.35, 0.36, 36), closeUp(brian, 1.22, 0.3, 34), 2.4);
  brian.pose = 'point'; await S.say('PUB_010');

  // 7. Out the door, pub regulars watching him leave
  brian.pose = 'idle'; S.turn(brian, angleTo(brian, dez), 0.5); terry.pose = 'seated';
  S.dir.cut({ fov: 48, drift: 0.012, pos: L(s.W * 0.5 + 1.1, s.D - 3.0, 2.2), look: () => headOf(dez) });
  const out = S.walk(dez, [W(P.exit.x, P.exit.y + 0.6)], 1.15);
  await S.say('PUB_011');
  await Promise.race([out, S.wait(2.5)]);
  await S.fade(1, 0.8);
  S.clearCast(); S.goOutside(s);
}

// ---------------------------------------------------------------- Part 1: meeting Smudge (Whitley)
export async function smudge(S) {
  const G = S.G, I = G.interiors, s = I.byId.get(S.D.whitley.site); if (!s) throw new Error('Smudge site missing');
  await S.fade(1, 0.35);
  const b = S.goInside(s), y0 = b.floor0, P = s.plan;
  const W = (lx, ly) => I.toWorld(s, lx, ly);
  const L = (lx, ly, h) => { const [x, z] = W(lx, ly); return [x, y0 + h, z]; };
  const angleTo = (a, o) => Math.atan2(o.z - a.z, o.x - a.x);
  const rooms = P.levels[0].rooms, kit = rooms.find(r => r.name === 'kitchen') || rooms[rooms.length - 1];
  const table = P.items.find(i => i.type === 'table' && i.x > kit.x0 && i.x < kit.x1 && i.y > kit.y0 && i.y < kit.y1) || { x: (kit.x0 + kit.x1) / 2, y: (kit.y0 + kit.y1) / 2 };
  S.dir.bounds = { site: s, x0: kit.x0, y0: kit.y0, x1: kit.x1, y1: kit.y1 };

  // Moody overhead kitchen bulb + cool doorway fill for sharp character definition
  addRoomLight(S, 'kitKey', L(table.x, table.y, 2.35), 0xffe6bd, 5.0, 8);
  addRoomLight(S, 'kitFill', L(kit.x0 + 0.5, kit.y0 + 0.5, 1.9), 0xa8c8e8, 2.2, 6);

  // Smudge on the far side of the kitchen table, Dez enters from the hall
  const smL = [Math.min(kit.x1 - 0.5, table.x + 0.55), Math.min(kit.y1 - 0.45, table.y + 0.7)];
  const dzL = [Math.max(kit.x0 + 0.5, table.x - 0.6), Math.max(kit.y0 + 0.45, table.y - 0.75)];
  const sm = S.cast('smudge', LOOKS.smudge, ...W(...smL), y0, 0);
  const dez = S.hero; S.place(dez, ...W(P.exit.x, Math.min(kit.y0 - 0.3, P.exit.y + 2.2)), y0, 0);
  sm.heading = angleTo(sm, dez);
  const bag = S.prop('bag', makeBag());
  { const [x, z] = W(table.x + 0.28, table.y + 0.14); bag.position.set(x, y0 + 0.76, z); bag.rotation.y = sm.heading + 0.4; }

  // 1. Establishing shot as Dez walks into the kitchen
  S.dir.cut({ fov: 50, drift: 0.014, pos: L(kit.x1 - 0.35, kit.y1 - 0.35, 1.95), look: () => headOf(dez) });
  await S.fade(0, 0.65);
  await S.walk(dez, [W(...dzL)], 1.2);
  await Promise.all([S.turn(dez, angleTo(dez, sm), 0.35), S.turn(sm, angleTo(sm, dez), 0.35)]);

  // 2. Tense sizing-up exchange with gentle push-ins
  pushShot(S, overShoulder(dez, sm, 0.82, 0.38, 42), overShoulder(dez, sm, 0.7, 0.34, 38), 2.8);
  sm.pose = 'talk'; await S.say('SMUDGE_001'); sm.pose = 'idle';

  pushShot(S, closeUp(dez, 1.26, 0.28, 36), closeUp(dez, 1.14, 0.22, 34), 2.5);
  await S.say('SMUDGE_002');

  // 3. The holdall bag slid across the table — tight table-level shot pushing in on the bag
  S.dir.cut({ fov: 44, drift: 0.012, pos: L(kit.x0 + 0.38, kit.y1 - 0.36, 1.65), look: () => [bag.position.x, bag.position.y + 0.08, bag.position.z] });
  S.dir.blend({ fov: 38, drift: 0.012, pos: L(kit.x0 + 0.48, kit.y1 - 0.55, 1.48), look: () => [bag.position.x, bag.position.y + 0.08, bag.position.z] }, 2.6);
  const s3 = S.say('SMUDGE_003'); sm.pose = 'point';
  {
    const [x0, z0] = W(table.x + 0.28, table.y + 0.14), [x1, z1] = W(table.x - 0.28, table.y - 0.18);
    await S.tween(1.35, k => { const e = smooth(k); bag.position.set(lerp(x0, x1, e), y0 + 0.76, lerp(z0, z1, e)); bag.rotation.y = sm.heading + 0.4 + e * 0.25; });
  }
  sm.pose = 'idle'; await s3;

  // 4. Smudge's rules, Dez grabs the bag, Smudge waves him off
  pushShot(S, overShoulder(dez, sm, 0.78, 0.38, 39), closeUp(sm, 1.22, 0.26, 35), 3.4);
  sm.pose = 'talk'; await S.say('SMUDGE_004'); sm.pose = 'idle';

  S.carry(dez, bag, 0.28, 0.82, true);
  pushShot(S, closeUp(dez, 1.28, -0.28, 36), closeUp(dez, 1.15, -0.22, 34), 2.6);
  await S.say('SMUDGE_005');

  pushShot(S, overShoulder(dez, sm, 0.84, 0.38, 40), overShoulder(dez, sm, 0.96, 0.42, 43), 2.2);
  sm.pose = 'point'; await S.say('SMUDGE_006');
  await S.fade(1, 0.7);
  S.clearCast(); S.goOutside(s);
}

// ---------------------------------------------------------------- a drop's hand-over (cinematic kerbside two-shot)
export function handoverShot(car, person, tight = false) {
  return {
    fov: tight ? 38 : 45,
    drift: 0.016,
    pos: () => {
      const h = car.heading, fx = Math.cos(h), fz = Math.sin(h), lx = Math.sin(h), lz = -Math.cos(h);
      const fwd = tight ? 3.8 : 5.0, off = tight ? 3.1 : 4.0, up = tight ? 1.75 : 2.15;
      return [car.x + fx * fwd - lx * off, (car.y || 0) + up, car.z + fz * fwd - lz * off];
    },
    look: () => {
      const h = car.heading, lx = Math.sin(h), lz = -Math.cos(h);
      return [lerp(car.x + lx * 0.45, person.x, 0.52), (car.y || 0) + 1.18, lerp(car.z + lz * 0.45, person.z, 0.52)];
    },
  };
}
// Dramatic angle looking back down the street as the police car rolls up behind on the final drop
export function ambushShot(car, person) {
  return {
    fov: 42,
    drift: 0.022,
    pos: () => {
      const h = car.heading, fx = Math.cos(h), fz = Math.sin(h), lx = Math.sin(h), lz = -Math.cos(h);
      return [car.x + fx * 4.4 + lx * 2.8, (car.y || 0) + 1.55, car.z + fz * 4.4 + lz * 2.8];
    },
    look: () => {
      const h = car.heading, fx = Math.cos(h), fz = Math.sin(h);
      return [lerp(car.x - fx * 6, person.x, 0.3), (car.y || 0) + 1.2, lerp(car.z - fz * 6, person.z, 0.3)];
    },
  };
}
