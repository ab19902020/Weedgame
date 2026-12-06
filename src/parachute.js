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
import { attribute, float, abs, pow } from 'three/tsl';

const G0 = 9.81, TERMINAL = 55, KDRAG = G0 / (TERMINAL * TERMINAL), AUTO_OPEN = 70;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerpA = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Matrix4();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
// a bone turned about an axis in the world, on top of its clip
function turnBone(bone, axis, ang) {
  if (!bone?.parent || Math.abs(ang) < 1e-4) return;
  bone.parent.getWorldQuaternion(_q1); _q2.setFromAxisAngle(axis, ang);
  bone.quaternion.premultiply(_q3.copy(_q1).invert().multiply(_q2).multiply(_q1));
}

// ---------------------------------------------------------------- (v1.6.1) the rig, as a real one is
// A seven-cell ram-air canopy: a wing 9 m across and 3.2 m front to back, arched across its span, its cells pillowed
// between the ribs (the top skin bulging up, the bottom down) with their mouths open along the front; a stabiliser
// hanging off each end; the trailing edge pulled down by the brakes. Under it, 32 lines from the bottom skin's
// load-bearing ribs (A and B to the front risers, C and D to the rear) through the slider's four grommets to the four
// risers, and from the risers' links the webbing down to the three-rings on his harness at the shoulders; the brake
// lines fanning from the trailing edge into a cascade and down to the toggles in his hands; the pilot chute trailing
// on its bridle off the top skin; the container on his back. Before (v1.5.5) the lines were single-pixel strokes to
// two points in the air near his shoulders, his hands held nothing and the canopy rolled the wrong way in a turn.
const SPAN = 9, CHORD = 3.2, ARC = 7.4, CELLS = 7, TC = 0.16, LINES = 6.3, RISER = 0.5, CONF_X = 0.35, VB0 = 0.07, SLIDER = 0.38, BRAKE = 0.62;
const COLS = [[0.78, 0.07, 0.05], [0.94, 0.94, 0.92], [0.78, 0.07, 0.05], [0.07, 0.08, 0.1], [0.78, 0.07, 0.05], [0.94, 0.94, 0.92], [0.78, 0.07, 0.05]];
// the wing's section along the chord (v: 0 the leading edge, 1 the trailing edge): half its thickness, and its camber
const thick = v => 5 * TC * CHORD * Math.max(0, 0.2969 * Math.sqrt(v) - 0.126 * v - 0.3516 * v * v + 0.2843 * v ** 3 - 0.1036 * v ** 4);
const camber = v => 0.03 * CHORD * Math.sin(Math.PI * clamp(v, 0, 1));
export const topH = v => camber(v) + thick(v), botH = v => camber(v) - 0.55 * thick(v);
// 0 at each rib, 1 midway between two (a cell is two half-cells: a loaded rib, an unloaded one)
export const pillow = u => Math.sin(Math.PI * (((u + 1) / 2 * CELLS * 2) % 1));
// a point on the wing in the canopy's frame (x forward, the leading edge +; y up; z across, + to his right): u -1..1
// across the span, v along the chord, h off the chord line, then bent round the arc
export function wingPoint(u, v, h, out = new THREE.Vector3()) {
  const th = u * (SPAN / 2) / ARC, r = ARC + h;
  return out.set((0.5 - v) * CHORD, r * Math.cos(th) - ARC, r * Math.sin(th));
}
// the brakes: how far down the trailing edge is pulled at (u, v), the left toggle on u < 0 (more at the tips)
export const brakeAt = (u, v, bl, br) => (u < 0 ? bl : br) * (0.3 + 0.7 * smooth(0, 1, Math.abs(u))) * BRAKE * smooth(0.55, 1, v) ** 1.4;
const skinTop = (u, v) => topH(v) + pillow(u) * (0.03 + 0.12 * thick(v));
const skinBot = (u, v) => botH(v) - pillow(u) * 0.035 * smooth(VB0, 0.3, v);

function canopyMesh() {
  const P = [], C = [], M = [], I = [], NC = 8, NV = 16;
  const put = (u, v, h, col, k, kind) => { const p = wingPoint(u, v, h); if (kind < 2) p.x += pillow(u) * 0.05 * (1 - smooth(0, 0.12, v)); P.push(p.x, p.y, p.z); C.push(col[0] * k, col[1] * k, col[2] * k); M.push(u, v, kind); return P.length / 3 - 1; };
  const vs = (v0, j) => v0 + (1 - v0) * (1 - Math.cos(Math.PI * j / NV)) / 2;
  for (let c = 0; c < CELLS; c++) {
    const col = COLS[c], u0 = -1 + 2 * c / CELLS, u1 = -1 + 2 * (c + 1) / CELLS;
    // the top skin and the bottom skin (its own vertices each cell, so the colours meet sharp at the ribs)
    for (const top of [true, false]) {
      const base = P.length / 3, v0 = top ? 0 : VB0;
      // (a little darker down each rib's seam, where the cells pinch in, so they read as cells from a way off)
      for (let i = 0; i <= NC; i++) { const u = u0 + (u1 - u0) * i / NC, pk = pillow(u); for (let j = 0; j <= NV; j++) { const v = vs(v0, j); put(u, v, top ? skinTop(u, v) : skinBot(u, v), col, top ? 0.84 + 0.16 * pk : 0.74 * (0.88 + 0.12 * pk), top ? 0 : 1); } }
      for (let i = 0; i < NC; i++) for (let j = 0; j < NV; j++) { const a = base + i * (NV + 1) + j, b = a + NV + 1; if (top) I.push(a, b, a + 1, b, b + 1, a + 1); else I.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    // the cell's mouth: the dark of its inside, a little back from the front
    { const base = P.length / 3, v = 0.12;
      for (let i = 0; i <= NC; i++) { const u = u0 + (u1 - u0) * i / NC; put(u, v, skinBot(u, v), [0.05, 0.05, 0.06], 1, 3); put(u, v, skinTop(u, v), [0.05, 0.05, 0.06], 1, 3); }
      for (let i = 0; i < NC; i++) { const a = base + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  }
  // the ribs, between the skins (the ends close the wing; the rest show in the mouths)
  for (let k = 0; k <= CELLS * 2; k++) {
    const u = -1 + k / CELLS, col = COLS[Math.min(CELLS - 1, Math.floor(k / 2))], base = P.length / 3;
    for (let j = 0; j <= NV; j++) { const v = vs(0.12, j); put(u, v, skinBot(u, v), col, 0.62, 2); put(u, v, skinTop(u, v), col, 0.62, 2); }
    for (let j = 0; j < NV; j++) { const a = base + j * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  // the stabilisers: a panel hanging off each end, its point the slider's stop
  for (const u of [-1, 1]) {
    const col = COLS[u < 0 ? 0 : CELLS - 1], a = put(u, 0.14, skinBot(u, 0.14), col, 0.85, 4), b = put(u, 0.9, skinBot(u, 0.9), col, 0.85, 4);
    const c = put(u, 0.62, skinBot(u, 0.62) - 0.75, col, 0.85, 4), d = put(u, 0.4, skinBot(u, 0.4) - 0.95, col, 0.85, 4);
    I.push(a, d, c, a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeVertexNormals();
  g.attributes.position.setUsage(THREE.DynamicDrawUsage);
  // (which vertices the brakes move: those aft of 55% of the chord)
  const aft = []; for (let i = 0; i < M.length / 3; i++) if (M[i * 3 + 1] > 0.55) aft.push(i);
  return { g, base: Float32Array.from(P), meta: Float32Array.from(M), aft: Uint32Array.from(aft) };
}

// the lines, risers, toggles and slider: strips in the world built each frame (MAXQ quads), each turned to face the
// camera, never thinner than about a pixel (thinner than that, fainter instead, so they don't crawl)
const MAXQ = 80;
class Strips {
  constructor(scene) {
    const g = this.g = new THREE.BufferGeometry(), n = MAXQ * 4;
    const mk = (name, k) => { const a = new THREE.BufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    this.pos = mk('position', 3); this.nrm = mk('normal', 3); this.col = mk('color', 3); this.ln = mk('lnA', 2);
    const I = new Uint16Array(MAXQ * 6); for (let q = 0; q < MAXQ; q++) I.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 2, q * 4 + 1, q * 4 + 3], q * 6);
    g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(0, 0);
    const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, transparent: true, depthWrite: false });
    const ln = attribute('lnA', 'vec2');
    m.opacityNode = ln.y.mul(float(1).sub(pow(abs(ln.x), float(4))));
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.visible = false;
    scene.add(this.mesh); this.n = 0; this.fade = 1;
  }
  begin(cam, pix) { this.n = 0; this.cam = cam; this.pix = pix; }
  // a line from p to q, `w` metres wide, colour rgb
  line(p, q, w, r, g, b, alpha = 1) {
    if (this.n >= MAXQ) return; const c = this.cam;
    const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, mx = (p.x + q.x) / 2 - c.x, my = (p.y + q.y) / 2 - c.y, mz = (p.z + q.z) / 2 - c.z;
    let sx = dy * mz - dz * my, sy = dz * mx - dx * mz, sz = dx * my - dy * mx; const sl = Math.hypot(sx, sy, sz); if (sl < 1e-9) return;
    sx /= sl; sy /= sl; sz /= sl;
    const ml = Math.hypot(mx, my, mz) || 1, i = this.n++ * 4, P = this.pos.array, N = this.nrm.array, C = this.col.array, L = this.ln.array;
    for (let e = 0; e < 2; e++) {
      const o = e ? q : p, d = Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z), wd = Math.max(w, d * this.pix * 1.4), al = alpha * this.fade * Math.min(1, (w / wd) ** 0.6);
      for (let f = 0; f < 2; f++) {
        const k = i + e * 2 + f, sg = f ? 0.5 : -0.5;
        P[k * 3] = o.x + sx * wd * sg; P[k * 3 + 1] = o.y + sy * wd * sg; P[k * 3 + 2] = o.z + sz * wd * sg;
        N[k * 3] = -mx / ml; N[k * 3 + 1] = -my / ml; N[k * 3 + 2] = -mz / ml;
        C[k * 3] = r; C[k * 3 + 1] = g; C[k * 3 + 2] = b; L[k * 2] = f ? 1 : -1; L[k * 2 + 1] = al;
      }
    }
  }
  // a flat four-cornered piece (the slider), facing `up`
  quad(a, b, c, d, up, r, g, bl) {
    if (this.n >= MAXQ) return; const i = this.n++ * 4, P = this.pos.array, N = this.nrm.array, C = this.col.array, L = this.ln.array;
    [a, b, d, c].forEach((o, e) => { const k = i + e; P[k * 3] = o.x; P[k * 3 + 1] = o.y; P[k * 3 + 2] = o.z; N[k * 3] = up.x; N[k * 3 + 1] = up.y; N[k * 3 + 2] = up.z; C[k * 3] = r; C[k * 3 + 1] = g; C[k * 3 + 2] = bl; L[k * 2] = 0; L[k * 2 + 1] = this.fade; });
  }
  end() {
    for (const a of [this.pos, this.nrm, this.col, this.ln]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4 * a.itemSize); a.needsUpdate = true; }
    this.g.setDrawRange(0, this.n * 6); this.mesh.visible = this.n > 0;
  }
  hide() { this.n = 0; this.g.setDrawRange(0, 0); this.mesh.visible = false; }
}

function buildRig(scene) {
  const cm = canopyMesh();
  const mat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, side: THREE.DoubleSide, transparent: true });
  const grp = new THREE.Group(), skin = new THREE.Mesh(cm.g, mat); skin.castShadow = true; grp.add(skin);
  grp.rotation.order = 'YXZ'; grp.visible = false; scene.add(grp);
  // the pilot chute: a small dome, black with a white crown
  const pg = new THREE.SphereGeometry(0.42, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
  { const n = pg.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const y = pg.attributes.position.getY(i), k = y > 0.36 ? 0.9 : 0.06; C.set([k, k, k * 1.02], i * 3); } pg.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
  const pc = new THREE.Mesh(pg, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, transparent: true }));
  pc.visible = false; scene.add(pc);
  // the container on his back: the main on top of the reserve, a dark pack with a lighter trim
  const cg = new THREE.Group(), cmat = new THREE.MeshStandardNodeMaterial({ color: 0x1d232c, roughness: 0.8 }), tmat = new THREE.MeshStandardNodeMaterial({ color: 0x8a1410, roughness: 0.7 });
  const box = (w, h, d, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(0, y, z); b.castShadow = true; cg.add(b); };
  box(0.36, 0.5, 0.15, 0, 0, cmat); box(0.37, 0.05, 0.16, 0.2, 0, tmat); box(0.3, 0.12, 0.05, -0.1, 0.09, cmat);
  cg.visible = false; scene.add(cg);
  return { grp, mat, skin, cm, pc, cg, strips: new Strips(scene), bl: -1, br: -1 };
}

const V3 = () => new THREE.Vector3();
const T = { f: V3(), r0: V3(), up: V3(), rt: V3(), hl: V3(), hr: V3(), hm: V3(), conf: V3(), bk: V3(), bu: V3(), br: V3(), sp: V3(), p: V3(), q: V3(), cl: V3(), cr: V3(),
  pc: V3(), pm: V3(), top: V3(), cas: V3(), te: V3(), tg: V3(), d: V3(), links: [V3(), V3(), V3(), V3()], avg: [V3(), V3(), V3(), V3()], sc: [V3(), V3(), V3(), V3()],
  att: Array.from({ length: 32 }, V3), tgl: [V3(), V3()], Y: new THREE.Vector3(0, 1, 0) };
const ROWS = [0.08, 0.3, 0.55, 0.8], TE_U = [0.3, 0.48, 0.66, 0.84, 1];

export class Parachute {
  constructor(G) { this.G = G; this.state = null; this.v = new THREE.Vector3(); this.c = null; this.t = 0; this.id = 1e6; this.open = 0; this.bank = 0; this.h = 0; this.brL = 0; this.brR = 0; this.flare = 0; this.hands = 0; }
  get active() { return !!this.state; }
  // out of an aircraft at p, going v, its heading h ('jet': on the ejection seat)
  start(p, v, h, kind) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[B.active];
    if (!this.c) this.c = buildRig(G.scene);
    this.state = 'leap'; this.t = 0; this.h = h; this.lastG = G.tiles.terrain(p.x, p.z) ?? null; this.open = 0; this.bank = 0; this.kind = kind;
    this.brL = this.brR = this.flare = 0; this.drop = null;
    const C = this.c; C.mat.opacity = 1; C.pc.material.opacity = 1; C.grp.visible = false; C.pc.visible = false; C.strips.hide(); C.cg.visible = true;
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
      // (v1.6.1) the toggles: the stick's turn pulls that side's down, pulling back pulls both (the flare); the trailing
      // edge goes down with them and his hands with the toggles
      const turn = clamp(ax.x, -1, 1), flare = Math.max(0, -push), kb = Math.min(1, dt * 7);
      this.brL += (clamp(flare + Math.max(0, -turn), 0, 1) - this.brL) * kb;
      this.brR += (clamp(flare + Math.max(0, turn), 0, 1) - this.brR) * kb;
      this.flare += (flare - this.flare) * kb;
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
    // the camera: behind him, further back under the canopy (the whole of it in view over him, the lines down to
    // him), looking down a little in the free fall
    const cv = this.state === 'canopy';
    B.followCam(dt, me.x, me.y + (cv ? 3.3 : 1), me.z, cv ? 12.5 : 6.5, this.h, cv ? 1.6 : 2.2, cv ? 0.16 : 0.42);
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
    this.drop = this.state === 'canopy' ? { t: 0, x: me.x, y: me.y, z: me.z, h: this.h } : null;
    this.state = null;
    if (!this.drop && this.c) this.c.cg.visible = false;
    if (a) { a.act = null; a.tiltX = 0; a.bank = 0; }
    if (water) { me.swimming = true; G.hud?.toast?.(falling && down > 30 ? 'Into the water from a height' : 'Down in the water', 2); if (falling && down > 40) G.wanted?.wasted?.(null); return; }
    if (falling && down > 20) { me.hp = 0; G.haptics?.crash?.(10); G.wanted?.wasted?.(null); return; }
    G.haptics?.hit?.(false);
    if (hs > 6.5 && G.parkour?.path) G.parkour.path('land_roll', 1.25, this.h, { from: 2.1 });
    B.vel && (B.vel.x = B.vel.z = 0);
  }
  // Cal in the air: in the free fall, the skydive clip, belly to the ground; under the canopy, hanging in the harness
  // (his hands up on the toggles: rig), swung out with the canopy into the turn. Then everything placed from where he
  // is (place); rig() places it again from his bones once his clip's on him this frame
  pose(dt) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[B.active], C = this.c;
    if (a && this.state) {
      a.visible = true; a.x = me.x; a.y = me.y; a.z = me.z; a.heading = this.h; a.speed = 0; a.speedNow = 0; a.gaitSpeed = 0; a.running = false; a.t += dt;
      a.pose = this.state === 'canopy' ? 'hang' : 'idle';   // (riggedPeople: his idle clip, however fast he's going)
      a.tiltX = 0; a.bank = this.state === 'canopy' ? this.bank : 0;
    }
    if (!C) return;
    if (this.drop) {
      // landed: the canopy comes down past him and settles, the lines going slack, and then it's gone (packed away)
      const D = this.drop; D.t += dt;
      const k = Math.min(1, D.t / 2.4);
      C.grp.position.y = Math.max(D.y + 0.25, C.grp.position.y - dt * (2 + k * 7));
      C.grp.position.x += Math.cos(D.h) * dt * 2.2 * (1 - k); C.grp.position.z += Math.sin(D.h) * dt * 2.2 * (1 - k);
      C.grp.scale.y = Math.max(0.12, C.grp.scale.y - dt * 0.7); C.grp.scale.z = Math.max(0.55, C.grp.scale.z - dt * 0.2);
      C.mat.opacity = 1 - smooth(0.55, 1, k); C.pc.visible = false;
      if (k >= 1) { C.grp.visible = false; C.cg.visible = false; C.strips.hide(); this.drop = null; return; }
    }
    this.place(null);
  }
  // (app.js onHero, after his clip and before he's drawn) the rig on his own bones: the harness's three-rings at his
  // shoulders, the container on his upper back, his hands on the toggles
  rig(slot, a, arms) {
    if (!this.c || !(this.state || this.drop) || a.id !== 'brother' + this.G.brothers.active) return;
    const g = n => slot.body.getObjectByName(n);
    const K = slot.chute ||= { cl: g('L_Clavicle'), cr: g('R_Clavicle'), ul: g('L_Upperarm'), ur: g('R_Upperarm'), nk: g('Neck'), s2: g('Spine02'), hp: g('Hips'),
      leg: [[g('LeftUpLeg'), g('LeftLeg'), g('LeftFoot')], [g('RightUpLeg'), g('RightLeg'), g('RightFoot')]] };
    if (!(K.cl && K.cr && K.ul && K.ur && K.nk && K.s2 && K.hp)) return;
    slot.root.updateMatrixWorld(true);
    this.place(K, arms?.ok ? arms : null, slot);
  }
  // everything placed for this frame: the container, and under the canopy the canopy, its lines through the slider to
  // the risers and down to the harness, the brake lines to the toggles in his hands, the pilot chute on its bridle
  place(K, arms, slot) {
    const G = this.G, C = this.c, me = G.brothers.me, st = this.state, t = T, h = this.h, b = st === 'canopy' ? this.bank : 0;
    t.f.set(Math.cos(h), 0, Math.sin(h)); t.r0.set(-Math.sin(h), 0, Math.cos(h));
    // the line of the lines: up from him, swung out with him in a turn (to his right in a right turn)
    t.up.set(0, Math.cos(b), 0).addScaledVector(t.r0, Math.sin(b));
    t.rt.copy(t.r0).multiplyScalar(Math.cos(b)); t.rt.y -= Math.sin(b);
    if (K) {
      K.cl.getWorldPosition(t.cl); K.cr.getWorldPosition(t.cr); K.ul.getWorldPosition(t.hl); K.ur.getWorldPosition(t.hr);
      K.nk.getWorldPosition(t.p); K.hp.getWorldPosition(t.q); K.s2.getWorldPosition(t.sp);
      t.bu.subVectors(t.p, t.q).normalize();
      t.br.subVectors(t.hr, t.hl); t.br.addScaledVector(t.bu, -t.br.dot(t.bu)).normalize();
      t.bk.crossVectors(t.br, t.bu).normalize();
      // (the three-rings: on the harness's main lift web, between the collarbone and the shoulder, a little up)
      t.hl.lerp(t.cl, 0.45).addScaledVector(t.bu, 0.05).addScaledVector(t.bk, 0.02);
      t.hr.lerp(t.cr, 0.45).addScaledVector(t.bu, 0.05).addScaledVector(t.bk, 0.02);
      // hanging in the harness: his legs down from the leg straps, a little bent at the hip and the knee, the feet
      // hanging, swinging a little; brought up in front of him in the flare, ready for the ground
      if (st === 'canopy') {
        const w = Math.min(1, this.open * 1.6), fl = this.flare, sw = Math.sin(this.t * 1.3) * 0.05;
        for (let q = 0; q < 2; q++) {
          const [th, sh, ft] = K.leg[q], k = q ? 0.82 : 1;
          turnBone(th, t.br, w * ((0.34 + 0.42 * fl) * k + sw));
          turnBone(sh, t.br, -w * (0.52 + 0.12 * fl) * k);
          turnBone(ft, t.br, -w * 0.4);
        }
      }
    } else {
      t.bu.copy(t.up); t.br.copy(t.rt); t.bk.copy(t.f).negate();
      t.sp.set(me.x, me.y, me.z).addScaledVector(t.up, 1.28);
      t.hl.set(me.x, me.y, me.z).addScaledVector(t.up, 1.47).addScaledVector(t.rt, -0.16);
      t.hr.set(me.x, me.y, me.z).addScaledVector(t.up, 1.47).addScaledVector(t.rt, 0.16);
    }
    // the container, on his upper back
    const cg = C.cg;
    if (st || this.drop) { cg.visible = true; cg.position.copy(t.sp).addScaledVector(t.bk, 0.15).addScaledVector(t.bu, -0.03); _m.makeBasis(t.br, t.bu, t.bk); cg.quaternion.setFromRotationMatrix(_m); }
    if (st !== 'canopy' && !this.drop) { C.grp.visible = false; C.pc.visible = false; C.strips.hide(); return; }
    const S = C.strips, cam = G.camera;
    S.begin(cam.position, 2 * Math.tan((cam.fov || 60) * Math.PI / 360) / Math.max(240, (typeof innerHeight !== 'undefined' ? innerHeight : 720)));
    t.hm.addVectors(t.hl, t.hr).multiplyScalar(0.5);
    if (this.drop) {
      // landed: the lines from the settling canopy to his harness, going slack and fading
      const k = Math.min(1, this.drop.t / 1.2); S.fade = 1 - k;
      C.grp.updateMatrixWorld(true);
      if (k < 1) for (let q = 0; q < 8; q++) { wingPoint(-1 + 2 * q / 7, 0.4, skinBot(-1 + 2 * q / 7, 0.4), t.p).applyMatrix4(C.grp.matrixWorld); S.line(t.p, t.hm, 0.012, 0.34, 0.34, 0.36, 0.8); }
      S.end(); return;
    }
    S.fade = 1;
    const o = this.open, out = smooth(0.04, 0.32, o), e = smooth(0.28, 1, o);   // (the bag out to line stretch, then the canopy filling)
    t.conf.copy(t.hm).addScaledVector(t.up, RISER);
    // the canopy: small and bunched as the bag comes off, then spreading out from the middle cells with a snivel
    const sx = 0.3 + 0.7 * e, sz = 0.1 + 0.9 * e + Math.sin(o * 26) * 0.05 * e * (1 - e), sy = 0.45 + 0.55 * e, up = LINES * (0.12 + 0.88 * out);
    const grp = C.grp; grp.visible = true;
    grp.scale.set(sx, sy, sz);
    grp.position.copy(t.conf).addScaledVector(t.up, up).addScaledVector(t.f, -CONF_X * sx);
    grp.rotation.set(b, -h, -0.05 + this.flare * 0.1, 'YXZ');
    grp.updateMatrixWorld(true);
    // the brakes on the trailing edge
    const bl = this.brL, br = this.brR;
    if (Math.abs(bl - C.bl) + Math.abs(br - C.br) > 0.004) {
      C.bl = bl; C.br = br; const P = C.cm.g.attributes.position, A = P.array, B = C.cm.base, M = C.cm.meta;
      for (const i of C.cm.aft) A[i * 3 + 1] = B[i * 3 + 1] - brakeAt(M[i * 3], M[i * 3 + 1], bl, br);
      P.needsUpdate = true;
    }
    // the risers' links: front and rear, each side
    const L = t.links;
    L[0].copy(t.conf).addScaledVector(t.f, 0.09).addScaledVector(t.rt, -0.2); L[1].copy(t.conf).addScaledVector(t.f, -0.09).addScaledVector(t.rt, -0.2);
    L[2].copy(t.conf).addScaledVector(t.f, 0.09).addScaledVector(t.rt, 0.2); L[3].copy(t.conf).addScaledVector(t.f, -0.09).addScaledVector(t.rt, 0.2);
    // the lines' tops on the bottom skin, at each load-bearing rib (A and B to the front riser, C and D to the rear)
    for (const a of t.avg) a.set(0, 0, 0);
    for (let k = 0; k < 8; k++) {
      const u = -1 + 2 * k / 7;
      for (let j = 0; j < 4; j++) {
        const v = ROWS[j], p = wingPoint(u, v, skinBot(u, v) - brakeAt(u, v, bl, br), t.att[k * 4 + j]).applyMatrix4(grp.matrixWorld);
        t.avg[(u < 0 ? 0 : 2) + (j < 2 ? 0 : 1)].add(p);
      }
    }
    // the slider: down the lines as the canopy fills, to sit just over the links; its grommets where each riser's
    // lines bunch
    const sh = SLIDER + (up - SLIDER) * (1 - e) * 0.92;
    for (let g = 0; g < 4; g++) { t.avg[g].multiplyScalar(1 / 8); t.sc[g].subVectors(t.avg[g], L[g]).normalize().multiplyScalar(sh).add(L[g]); }
    for (let k = 0; k < 8; k++) for (let j = 0; j < 4; j++) { const u = -1 + 2 * k / 7; S.line(t.att[k * 4 + j], t.sc[(u < 0 ? 0 : 2) + (j < 2 ? 0 : 1)], 0.01, 0.36, 0.36, 0.38, 0.95); }
    for (let g = 0; g < 4; g++) S.line(t.sc[g], L[g], 0.018, 0.3, 0.3, 0.32, 1);
    S.quad(t.sc[0], t.sc[2], t.sc[3], t.sc[1], t.up, 0.11, 0.12, 0.14);
    // the risers: webbing from each link down to the three-ring on his harness
    for (let g = 0; g < 4; g++) S.line(L[g], g < 2 ? t.hl : t.hr, 0.045, 0.05, 0.05, 0.056, 1);
    // his hands on the toggles at the rear risers, pulled down with the brakes (the flare: both to his hips)
    for (let q = 0; q < 2; q++) {
      const sg = q ? 1 : -1, brk = q ? br : bl;
      t.tgl[q].copy(L[q ? 3 : 1]).addScaledVector(t.up, -0.06 - brk * 0.95).addScaledVector(t.rt, sg * 0.03).addScaledVector(t.f, 0.05);
    }
    if (arms && slot && st === 'canopy') {
      for (let q = 0; q < 2; q++) {
        const s = q ? 'R' : 'L', sg = q ? 1 : -1, F = t.up, N = _a.copy(t.rt).multiplyScalar(-sg);
        arms.reach(s, arms.wristFor(s, t.tgl[q], F, N), F, N, _b.copy(t.rt).multiplyScalar(sg).addScaledVector(t.Y, -0.3), 1);
        arms.curl(s, [1.1, 1.2, 0.8], [1.1, 1.2, 0.8], [0.5, 0.6, 0.5], 1);
      }
      slot.root.updateMatrixWorld(true);
      for (let q = 0; q < 2; q++) t.tgl[q].copy(arms.palm(q ? 'R' : 'L').p);
    }
    // the brake lines: from the trailing edge into a cascade each side, then one line down to the toggle
    for (let q = 0; q < 2; q++) {
      const sg = q ? 1 : -1; t.te.set(0, 0, 0);
      for (const uu of TE_U) { const u = uu * sg; wingPoint(u, 1, botH(1) - brakeAt(u, 1, bl, br), t.p).applyMatrix4(grp.matrixWorld); t.te.add(t.p); }
      t.te.multiplyScalar(1 / TE_U.length); t.cas.copy(t.te).lerp(L[q ? 3 : 1], 0.3);
      for (const uu of TE_U) { const u = uu * sg; wingPoint(u, 1, botH(1) - brakeAt(u, 1, bl, br), t.p).applyMatrix4(grp.matrixWorld); S.line(t.p, t.cas, 0.008, 0.82, 0.4, 0.12, 0.9); }
      S.line(t.cas, t.tgl[q], 0.009, 0.82, 0.4, 0.12, 1);
      t.d.subVectors(t.cas, t.tgl[q]).normalize(); t.p.copy(t.tgl[q]).addScaledVector(t.d, 0.12);
      S.line(t.tgl[q], t.p, 0.034, 0.95, 0.72, 0.08, 1);   // (the toggle)
    }
    // the pilot chute: out first off his back, dragging the bag and the lines out above him; then trailing on its
    // bridle off the middle of the top skin, half collapsed
    wingPoint(0, 0.42, skinTop(0, 0.42), t.top).applyMatrix4(grp.matrixWorld);
    t.pc.copy(t.conf).addScaledVector(t.up, up + 2.4).addScaledVector(t.f, -0.6);
    t.pm.copy(t.top).addScaledVector(t.f, -2.5).addScaledVector(t.up, 0.35 + Math.sin(this.t * 7.3) * 0.12).addScaledVector(t.rt, Math.sin(this.t * 5.1) * 0.15);
    t.pc.lerp(t.pm, e);
    t.p.copy(o < 0.3 ? t.conf : t.top).lerp(t.pc, 0.5).addScaledVector(t.up, -0.2 * e);
    S.line(o < 0.3 ? t.conf : t.top, t.p, 0.022, 0.92, 0.92, 0.9, 1); S.line(t.p, t.pc, 0.022, 0.92, 0.92, 0.9, 1);
    const pc = C.pc; pc.visible = true; pc.position.copy(t.pc);
    pc.quaternion.setFromUnitVectors(t.Y, t.d.subVectors(t.pc, t.p).normalize());
    pc.scale.set(1 - 0.35 * e, 1 - 0.55 * e, 1 - 0.35 * e);
    S.end();
  }
  // (crashed, arrested, or a load) out of it at once
  cancel() {
    if (this.state) { this.state = null; const a = this.G.brothers.actor[this.G.brothers.active]; if (a) a.act = null; }
    const C = this.c; if (C) { C.grp.visible = false; C.pc.visible = false; C.cg.visible = false; C.strips.hide(); }
    this.drop = null;
  }
}
