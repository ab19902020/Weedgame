// The Chapter 1 opening's cutscenes (v0.60): "Last Orders" in the pub by Shepherd's Hill, and meeting Smudge at his
// house in Whitley. Both are played inside the real v0.54 interiors (the plans in interiorPlan.js: the pub's bar,
// staff spots, stools and tables; the terrace's hall and kitchen), blocked in each building's own plan coordinates
// and turned into the world with interiors.toWorld. The director below runs camera shots (a wide, close-ups and
// over-the-shoulders, cut or blended, each a fixed place or one that follows a character), the cast walk and pose,
// and each shot waits on its voiceover line (vo.js: the recording if there is one, otherwise the subtitle's timer).
// Hold Use (F / Enter, or hold the Skip chip) to skip: every wait and line resolves at once and the scene runs
// straight to its end state.
import * as THREE from 'three/webgpu';

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);

// ---------------------------------------------------------------- the camera
export class Director {
  constructor(S) { this.S = S; this.shot = null; this.prev = null; this.blendT = 0; this.blendDur = 0; this.bounds = null; this._p = new THREE.Vector3(); this._l = new THREE.Vector3(); }
  // a shot: { pos: [x,y,z] | () => [x,y,z], look: same, fov }
  cut(shot) { this.shot = shot; this.prev = null; }
  blend(shot, secs = 1.5) { this.prev = this.eval(this.shot); this.shot = shot; this.blendT = 0; this.blendDur = Math.max(0.01, secs); }
  eval(shot) { if (!shot) return null; const f = v => (typeof v === 'function' ? v() : v); return { pos: f(shot.pos), look: f(shot.look), fov: shot.fov }; }
  clear() { this.shot = null; this.prev = null; this.bounds = null; }
  // keep the camera inside the room (interior scenes): local plan box with a margin
  clamp(p) {
    const b = this.bounds; if (!b) return p;
    const I = this.S.G.interiors, [lx, ly] = I.toLocal(b.site, p[0], p[2]);
    const cx = Math.max(b.x0 + 0.25, Math.min(b.x1 - 0.25, lx)), cy = Math.max(b.y0 + 0.25, Math.min(b.y1 - 0.25, ly));
    if (cx === lx && cy === ly) return p;
    const [x, z] = I.toWorld(b.site, cx, cy); return [x, p[1], z];
  }
  apply(dt, camera) {
    let s = this.eval(this.shot); if (!s) return false;
    if (this.prev) {
      this.blendT += dt; const k = smooth(Math.min(1, this.blendT / this.blendDur)), a = this.prev;
      s = { pos: s.pos.map((v, i) => lerp(a.pos[i], v, k)), look: s.look.map((v, i) => lerp(a.look[i], v, k)), fov: s.fov };
      if (k >= 1) this.prev = null;
    }
    const p = this.clamp(s.pos);
    camera.position.set(p[0], p[1], p[2]);
    camera.lookAt(this._l.set(s.look[0], s.look[1], s.look[2]));
    const fov = s.fov || 50; if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    return true;
  }
}

// head height of an actor (seated people sit lower)
export const headOf = a => [a.x, (a.y ?? 0) + (a.pose === 'seated' ? 1.2 : 1.6) * (a.look?.h || 1), a.z];
// a close-up: in front of the actor (turned a touch to one side), at eye level, looking at the face
export function closeUp(a, dist = 1.35, side = 0.35, fov = 38) {
  return { fov, pos: () => { const [x, y, z] = headOf(a), h = a.heading, fx = Math.cos(h), fz = Math.sin(h); return [x + fx * dist - fz * side, y + 0.02, z + fz * dist + fx * side]; }, look: () => headOf(a) };
}
// over the shoulder: behind `from`, off their right shoulder, looking at `to`
export function overShoulder(from, to, back = 0.85, side = 0.42, fov = 42) {
  return { fov, pos: () => { const A = headOf(from), B = headOf(to); let dx = B[0] - A[0], dz = B[2] - A[2]; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; return [A[0] - dx * back - dz * side, A[1] + 0.12, A[2] - dz * back + dx * side]; }, look: () => { const A = headOf(from), B = headOf(to); return [lerp(A[0], B[0], 0.8), B[1] - 0.05, lerp(A[2], B[2], 0.8)]; } };
}

// ---------------------------------------------------------------- props
function pintMesh() {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.035, 0.15, 12), new THREE.MeshStandardMaterial({ color: 0xc98a1c, roughness: 0.25, transparent: true, opacity: 0.85 }));
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.025, 12), new THREE.MeshStandardMaterial({ color: 0xf6efe0, roughness: 0.9 }));
  glass.position.y = 0.075; head.position.y = 0.16; g.add(glass, head); return g;
}
export function makeTray() {
  const g = new THREE.Group(); g.name = 'tray of three pints';
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.015, 20), new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.35, metalness: 0.7 }));
  g.add(tray); g.userData.pints = [];
  for (let i = 0; i < 3; i++) { const p = pintMesh(), a = i * 2.1; p.position.set(Math.cos(a) * 0.09, 0.008, Math.sin(a) * 0.09); g.add(p); g.userData.pints.push(p); }
  return g;
}
export function makeBag() {
  const g = new THREE.Group(); g.name = "Smudge's bag";
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.22), new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.9 }));
  m.position.y = 0.1; g.add(m);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 6, 16, Math.PI), m.material); strap.position.y = 0.2; g.add(strap);
  return g;
}

// ---------------------------------------------------------------- the cast's looks
export const LOOKS = {
  brian: { h: 1.02, top: 0xf2f2ee, legs: 0x22252b, hair: 0x8d8d8d, cap: false, hood: false, bag: false, umbrella: 0, hiVis: false },
  terry: { h: 1.0, top: 0x1d2a4d, legs: 0x3b3f47, hair: 0x5b4636, cap: false, hood: false, bag: false, umbrella: 0, hiVis: false },
  smudge: { h: 0.97, top: 0x2d2f33, legs: 0x1c1d20, hair: 0x18120e, cap: true, hood: true, bag: false, umbrella: 0, hiVis: false },
};

// ---------------------------------------------------------------- Scene 1: "Last Orders"
export async function lastOrders(S) {
  const G = S.G, I = G.interiors, s = I.byId.get(S.D.pub.site); if (!s) throw new Error('story pub site missing');
  const b = S.goInside(s), y0 = b.floor0, P = s.plan;
  const W = (lx, ly) => I.toWorld(s, lx, ly), face = (dx, dy) => Math.atan2(s.ax[1] * dx + s.ay[1] * dy, s.ax[0] * dx + s.ay[0] * dy);
  const at = (a, lx, ly) => { const [x, z] = W(lx, ly); a.x = x; a.z = z; };
  const lookAt = (a, o) => { a.heading = Math.atan2(o.z - a.z, o.x - a.x); };
  S.dir.bounds = { site: s, x0: 0, y0: 0, x1: s.W, y1: s.D };
  const L = (lx, ly, h) => { const [x, z] = W(lx, ly); return [x, y0 + h, z]; };
  // the cast: Dez behind the bar, Brian at the middle till, Terry at table six in his good jacket, two regulars
  const st = P.staffSpots, tillY = st[1].y;
  const dez = S.hero; S.place(dez, ...W(st[0].x, st[0].y), y0, face(0, -1)); dez.pose = 'idle';
  const brian = S.cast('brian', LOOKS.brian, ...W(st[1].x, tillY), y0, face(0, -1));
  const terrySeat = P.seats.find(q => !q.stool && q.dy > 0) || P.seats[P.seats.length - 1];
  const terry = S.cast('terry', LOOKS.terry, ...W(terrySeat.x, terrySeat.y), y0 + 0.5 - 0.87 * LOOKS.terry.h, face(terrySeat.dx, terrySeat.dy)); terry.pose = 'seated';
  for (const [k, q] of P.seats.filter(q => q.stool).filter((_, i) => i === 1 || i === 4).entries()) {
    const r = S.cast('regular' + k, null, ...W(q.x, q.y), 0, face(q.dx, q.dy)); r.y = y0 + 0.78 - 0.87 * (r.look.h || 1); r.pose = 'seated';
  }
  const other = P.seats.find(q => !q.stool && q.dy > 0 && Math.abs(q.x - terrySeat.x) > 3);
  if (other) { const r = S.cast('regular2', null, ...W(other.x, other.y), 0, face(other.dx, other.dy)); r.y = y0 + 0.5 - 0.87 * (r.look.h || 1); r.pose = 'seated'; }
  const table = P.items.find(i => /table/.test(i.type) && Math.abs(i.x - terrySeat.x) < 0.6 && Math.abs(i.y - terrySeat.y) < 1.2) || { x: terrySeat.x, y: terrySeat.y + 0.62 };
  // where Dez trips: beside table six, on the bar side; where Brian squares up to him
  const tripL = [table.x + 0.75, table.y + 1.05], brianL = [table.x + 1.85, table.y + 2.2];
  await S.fade(0, 0.6);
  // a wide of the whole room from the front corner, pushing in slowly as Brian bellows
  S.dir.cut({ fov: 52, pos: L(s.W - 1.0, 0.7, 2.7), look: L(s.W * 0.42, s.D - 2.4, 1.2) });
  S.dir.blend({ fov: 50, pos: L(s.W - 2.2, 1.7, 2.45), look: L(s.W * 0.42, s.D - 2.2, 1.3) }, 5);
  await S.wait(1.4);
  brian.pose = 'point';
  await S.say('PUB_001');
  brian.pose = 'idle';
  S.dir.cut(closeUp(dez, 1.5, -0.3));
  await S.say('PUB_002');
  // the tray of three pints, and the walk out to table six
  const tray = S.prop('tray', makeTray());
  S.carry(dez, tray, 0.42, 1.12);
  at(dez, Math.max(1, st[0].x - 1.6), tillY - 2.3); { const [x, z] = W(...tripL); lookAt(dez, { x, z }); }
  S.dir.cut({ fov: 46, pos: L(0.8, Math.max(2.5, tripL[1] + 1.8), 2.0), look: () => { const h = headOf(dez); return [h[0], h[1] - 0.25, h[2]]; } });
  const walk = S.walk(dez, [W(...tripL)], 1.25);
  await S.wait(Math.max(0.5, S.walkTime(dez, [W(...tripL)], 1.25) - 1.6));
  // the stumble: over his shoulder at Terry, the tray goes, three pints over the good jacket
  const said = S.say('PUB_003');
  await walk;
  S.dir.cut(overShoulder(dez, terry, 0.95, 0.45, 44));
  await S.wait(1.0);
  S.spill(tray, terry);
  terry.pose = 'hands';
  await said;
  // Brian's come round the bar: the firing, over the shoulder both ways and close-ups for the reactions
  at(brian, ...brianL); lookAt(brian, dez); lookAt(dez, brian);
  S.dir.cut(overShoulder(dez, brian)); await S.say('PUB_004');
  S.dir.cut(overShoulder(brian, dez)); await S.say('PUB_005');
  S.dir.cut(overShoulder(dez, brian)); await S.say('PUB_006');
  S.dir.cut(closeUp(dez, 1.3, 0.3)); await S.say('PUB_007');
  S.dir.cut(overShoulder(dez, brian, 0.8, 0.4, 40));
  const s8 = S.say('PUB_008'); await S.wait(1.6); brian.pose = 'point'; brian.heading = face(0, -1) * 0.25 + brian.heading * 0.75; await s8;
  S.dir.cut(closeUp(dez, 1.2, -0.25, 34)); await S.say('PUB_009');
  lookAt(brian, (() => { const [x, z] = W(P.exit.x, P.exit.y); return { x, z }; })());
  S.dir.cut(closeUp(brian, 1.4, 0.4)); await S.say('PUB_010');
  // and out the door, the room watching him go; fade to the car park
  brian.pose = 'idle'; lookAt(brian, dez); terry.pose = 'seated';
  S.dir.cut({ fov: 50, pos: L(s.W * 0.5 + 1.2, s.D - 3.0, 2.3), look: () => headOf(dez) });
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
  const rooms = P.levels[0].rooms, kit = rooms.find(r => r.name === 'kitchen') || rooms[rooms.length - 1];
  const table = P.items.find(i => i.type === 'table' && i.x > kit.x0 && i.x < kit.x1 && i.y > kit.y0 && i.y < kit.y1) || { x: (kit.x0 + kit.x1) / 2, y: (kit.y0 + kit.y1) / 2 };
  S.dir.bounds = { site: s, x0: kit.x0, y0: kit.y0, x1: kit.x1, y1: kit.y1 };
  // Smudge on the far side of the kitchen table, Dez comes in from the hall to the near side
  const smL = [Math.min(kit.x1 - 0.5, table.x + 0.55), Math.min(kit.y1 - 0.45, table.y + 0.7)], dzL = [Math.max(kit.x0 + 0.5, table.x - 0.6), Math.max(kit.y0 + 0.45, table.y - 0.75)];
  const smudge = S.cast('smudge', LOOKS.smudge, ...W(...smL), y0, 0);
  const dez = S.hero; S.place(dez, ...W(P.exit.x, Math.min(kit.y0 - 0.3, P.exit.y + 2.2)), y0, 0);
  smudge.heading = Math.atan2(dez.z - smudge.z, dez.x - smudge.x);
  const bag = S.prop('bag', makeBag()); { const [x, z] = W(table.x + 0.3, table.y + 0.15); bag.position.set(x, y0 + 0.76, z); }
  S.dir.cut({ fov: 54, pos: L(kit.x1 - 0.35, kit.y1 - 0.35, 2.05), look: L((kit.x0 + kit.x1) / 2 - 0.8, kit.y0 + 0.4, 1.1) });
  await S.fade(0, 0.6);
  await S.walk(dez, [W(...dzL)], 1.2);
  dez.heading = Math.atan2(smudge.z - dez.z, smudge.x - dez.x); smudge.heading = Math.atan2(dez.z - smudge.z, dez.x - smudge.x);
  S.dir.cut(overShoulder(dez, smudge, 0.8, 0.38, 42)); await S.say('SMUDGE_001');
  S.dir.cut(closeUp(dez, 1.2, 0.3)); await S.say('SMUDGE_002');
  // the bag, slid across the table
  S.dir.cut({ fov: 46, pos: L(kit.x0 + 0.35, kit.y1 - 0.35, 1.9), look: L(table.x, table.y, 0.8) });
  const s3 = S.say('SMUDGE_003'); smudge.pose = 'point';
  { const [x0, z0] = W(table.x + 0.3, table.y + 0.15), [x1, z1] = W(table.x - 0.3, table.y - 0.2); await S.tween(1.4, k => bag.position.set(lerp(x0, x1, smooth(k)), y0 + 0.76, lerp(z0, z1, smooth(k)))); }
  smudge.pose = 'idle'; await s3;
  S.dir.cut(overShoulder(dez, smudge, 0.8, 0.38, 40)); await S.say('SMUDGE_004');
  S.carry(dez, bag, 0.25, 0.8);
  S.dir.cut(closeUp(dez, 1.25, -0.3)); await S.say('SMUDGE_005');
  S.dir.cut(overShoulder(dez, smudge)); smudge.pose = 'point'; await S.say('SMUDGE_006');
  await S.fade(1, 0.7);
  S.clearCast(); S.goOutside(s);
}

// ---------------------------------------------------------------- a drop's hand-over (in the car, a short shot)
// the recipient walks up the pavement to the passenger window; the camera sits out in the road looking back at
// the car and the window
export function handoverShot(car, person) {
  return {
    fov: 48,
    pos: () => { const h = car.heading, fx = Math.cos(h), fz = Math.sin(h), lx = Math.sin(h), lz = -Math.cos(h); return [car.x + fx * 5.2 - lx * 4.2, (car.y || 0) + 2.3, car.z + fz * 5.2 - lz * 4.2]; },
    look: () => { const h = car.heading, lx = Math.sin(h), lz = -Math.cos(h); return [lerp(car.x + lx * 0.4, person.x, 0.5), (car.y || 0) + 1.05, lerp(car.z + lz * 0.4, person.z, 0.5)]; },
  };
}
