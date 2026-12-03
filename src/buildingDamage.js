// (v1.2) Cars through walls. A hard enough hit on a building knocks a hole in its wall the size and shape of the
// crash (breachShape.js): low and bumper-high at 20-30 mph, as wide and tall as the car above that, when the car goes
// in. The façade is cut away in the building shader (materials.js, four breaches nearest the camera at a time); behind
// the hole this builds the broken edge of the wall (brick, block and plaster, as thick as a wall), the room the car
// has burst into (papered walls, a floor, a ceiling with its joists showing, a toppled chair, rubble) and lets the car
// drive into it (carPhysics.js asks pocketContact). A front door in the way comes off and is thrown as a door, panel
// and glass and all; windows in the hole burst into glass and their frames; the bricks themselves go in, the dust
// comes out.
import * as THREE from 'three/webgpu';
import { Fn, attribute, uv, vec3, float, fract, sin, floor, step, abs, mix, select } from 'three/tsl';
import { U } from './env.js';
import { jagHalfW, jagTop, outline, breachSize, pocketContact, FREE, THROUGH_SPEED } from './breachShape.js';

const SLOTS = 4, MAXB = 12, WALL_T = 0.3;
const h1 = Fn(([x]) => fract(sin(x.mul(12.9898)).mul(43758.5453)));

// the painted front door, the same colour the building shader gave it (same hash of the building's seed, on the GPU)
function doorMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.45, metalness: 0.05 });
  const seed = attribute('dSeed', 'float'), c = floor(h1(seed.add(5.5)).mul(5)), u = uv();
  const rgb = select(c.lessThan(1), vec3(0.04, 0.06, 0.16), select(c.lessThan(2), vec3(0.32, 0.04, 0.05), select(c.lessThan(3), vec3(0.02, 0.02, 0.02),
    select(c.lessThan(4), vec3(0.06, 0.16, 0.08), vec3(0.82, 0.82, 0.8)))));
  // its glazed panel (a broken one: dark, with a crazed edge) and a brass letter plate
  const glass = step(abs(u.x.sub(0.5)), 0.3).mul(step(0.61, u.y)).mul(step(u.y, 0.9));
  const plate = step(abs(u.x.sub(0.5)), 0.12).mul(step(abs(u.y.sub(0.47)), 0.02));
  m.colorNode = mix(mix(rgb, vec3(0.03, 0.035, 0.04), glass), vec3(0.55, 0.42, 0.16), plate);
  m.metalnessNode = plate.mul(0.8);
  return m;
}
// the room, the broken wall and the rubble: vertex colours
function roomMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0, vertexColors: true, side: THREE.DoubleSide });
  return m;
}

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const BRICK = [[0.36, 0.13, 0.08], [0.42, 0.18, 0.1], [0.3, 0.11, 0.07], [0.55, 0.42, 0.28]];
const BLOCK = [0.42, 0.41, 0.38], PLASTER = [0.74, 0.71, 0.64];
const PAPER = [[0.62, 0.56, 0.46], [0.5, 0.55, 0.56], [0.66, 0.6, 0.52], [0.46, 0.5, 0.42], [0.7, 0.66, 0.6]];
const FLOOR = [[0.3, 0.2, 0.12], [0.36, 0.25, 0.15], [0.28, 0.27, 0.3], [0.4, 0.33, 0.27]];
const SOFA = [[0.22, 0.2, 0.32], [0.38, 0.12, 0.1], [0.2, 0.26, 0.2], [0.45, 0.4, 0.33]];

// a little geometry builder: quads and boxes with a colour each, in the breach's own frame
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; }
  tri(a, b, c, col) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const p of [a, b, c]) { this.p.push(p[0], p[1], p[2]); this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2]); }
  }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  // a box centred at (x, y, z), size (w, h, d), turned ry about the vertical and rx about its own x (tumbled rubble)
  box(x, y, z, w, h, d, col, ry = 0, rx = 0) {
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    const P = (a, b, c) => { const b2 = b * cx - c * sx, c2 = b * sx + c * cx; return [x + a * cy + c2 * sy, y + b2, z - a * sy + c2 * cy]; };
    const W = w / 2, H = h / 2, D = d / 2;
    const v = [P(-W, -H, -D), P(W, -H, -D), P(W, H, -D), P(-W, H, -D), P(-W, -H, D), P(W, -H, D), P(W, H, D), P(-W, H, D)];
    const sh = k => col.map(q => q * k);
    this.quad(v[4], v[5], v[6], v[7], col); this.quad(v[1], v[0], v[3], v[2], sh(0.8));
    this.quad(v[0], v[4], v[7], v[3], sh(0.88)); this.quad(v[5], v[1], v[2], v[6], sh(0.88));
    this.quad(v[3], v[7], v[6], v[2], sh(1.08)); this.quad(v[0], v[1], v[5], v[4], sh(0.6));
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
}

export class BuildingDamage {
  constructor(G) {
    this.G = G; this.list = [];
    this.roomMat = roomMaterial(); this.doorMat = doorMaterial();
    this.doorGeo = null;
    G.tiles.listeners.push((ev, t) => {
      if (ev !== 'unload') return;
      const P = t.data?.buildings?.colPts;
      this.list = this.list.filter(b => { if (b.P !== P) return true; this.drop(b); return false; });
    });
  }
  // the breaches on one building (carPhysics.gather: the pockets a car can go into)
  forRing(P, s) { let out = null; for (const b of this.list) if (b.P === P && b.s0 === s) (out || (out = [])).push(b); return out; }
  pocket(list, x, z) {
    let best = null;
    for (const b of list) { const r = pocketContact(b, x, z); if (r === FREE) return FREE; if (r && (!best || r[2] < best[2])) best = r; }
    return best;
  }

  // a car (v) hit the building c (carPhysics candidate: P, s, n, base, top, meta, bi) at (x, z), closing at `speed`
  // along (nx, nz). Returns { pass } — the share of its speed into the wall the car keeps, going on through the hole —
  // or null if the wall held.
  hit(v, x, z, speed, nx, nz, c) {
    const G = this.G, now = G.time || performance.now() / 1000;
    if (speed < 8 || now - (v._bdT || -9) < 0.25) return null;
    const Q = c.P, s0 = c.s, n = c.n;
    // the wall that was hit: the outline's edge nearest the contact
    let bj = -1, bd = 1e9, bt = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ax = Q[(s0 + j) * 2], az = Q[(s0 + j) * 2 + 1], ex = Q[(s0 + i) * 2] - ax, ez = Q[(s0 + i) * 2 + 1] - az, L2 = ex * ex + ez * ez || 1;
      let t = ((x - ax) * ex + (z - az) * ez) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(ax + ex * t - x, az + ez * t - z); if (d < bd) { bd = d; bj = j; bt = t; }
    }
    if (bj < 0) return null;
    const ax = Q[(s0 + bj) * 2], az = Q[(s0 + bj) * 2 + 1], bx = Q[(s0 + (bj + 1) % n) * 2], bz = Q[(s0 + (bj + 1) % n) * 2 + 1];
    const EL = Math.hypot(bx - ax, bz - az); if (EL < 1.4) return null;
    // the wall's outward normal (away from the inside of the outline)
    let wnx = (bz - az) / EL, wnz = -(bx - ax) / EL;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (inRing(Q, s0, n, mx + wnx * 0.3, mz + wnz * 0.3)) { wnx = -wnx; wnz = -wnz; }
    const tx = wnz, tz = -wnx;                                // along the wall (breachShape.js's frame)
    const fx = Math.cos(v.heading), fz = Math.sin(v.heading);
    const cosA = Math.abs(fx * wnx + fz * wnz);
    const def = v.def || {}, W = def.W || 1.8, L = def.L || 4.4, H = def.H || 1.5;
    const sz = breachSize(W, L, H, cosA, speed); if (!sz) return null;
    v._bdT = now;
    // centre on the wall, kept off its ends
    // (along from a, in the t direction: t may run b to a) — where the car's middle meets the wall on a square hit, the
    // contact on a glancing one
    const eAl = ((x - ax) * tx + (z - az) * tz) * (1 - cosA) + ((v.x - ax) * tx + (v.z - az) * tz) * cosA;
    const tSign = Math.sign((bx - ax) * tx + (bz - az) * tz) || 1;
    const lo = Math.min(0, tSign * EL), hi = Math.max(0, tSign * EL);
    let hw = Math.min(sz.hw, EL / 2 - 0.15); if (hw < 0.5) return null;
    let al = Math.max(lo + hw + 0.15, Math.min(hi - hw - 0.15, eAl));
    const cx = ax + tx * al, cz = az + tz * al;
    const base = c.base ?? v.y ?? 0;
    const gy = G.tiles.ground(cx + wnx * 0.7, cz + wnz * 0.7, (v.y ?? base) + 1);
    const by = gy != null && Math.abs(gy - base) < 2.5 ? Math.min(gy, base + 0.3) : base;
    // how far in the building goes from there (the pocket can't run out of the far side)
    let dIn = 30;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      if (j === bj) continue;
      const px = Q[(s0 + j) * 2], pz = Q[(s0 + j) * 2 + 1], qx = Q[(s0 + i) * 2], qz = Q[(s0 + i) * 2 + 1];
      const r = rayHit(cx - wnx * 0.05, cz - wnz * 0.05, -wnx, -wnz, px, pz, qx, qz); if (r != null) dIn = Math.min(dIn, r);
    }
    const M = c.meta, bi = c.bi, mo = M && bi != null && M.length >= (bi + 1) * 8 ? bi * 8 : -1;
    const fh = mo >= 0 && M[mo + 1] > 2 ? M[mo + 1] : 2.7, cls = mo >= 0 ? M[mo] : 0, shop = (cls % 64) >= 32;
    let hh = Math.min(sz.hh, Math.max(1.2, fh - 0.2));
    // a hit on a hole already there opens it further
    let b = this.list.find(o => o.P === Q && o.s0 === s0 && o.edge === bj && Math.abs(((cx - o.cx) * o.tx + (cz - o.cz) * o.tz)) < o.hw + hw + 0.3);
    const seed = Math.random();
    if (b) {
      const oAl = (b.cx - ax) * tx + (b.cz - az) * tz, l0 = Math.min(oAl - b.hw, al - hw), l1 = Math.max(oAl + b.hw, al + hw);
      const nhw = Math.min((l1 - l0) / 2, EL / 2 - 0.15), nal = Math.max(lo + nhw + 0.15, Math.min(hi - nhw - 0.15, (l0 + l1) / 2));
      const dAl = nal - oAl;
      if (b.door) b.door.al -= dAl;
      Object.assign(b, { cx: ax + tx * nal, cz: az + tz * nal, hw: nhw, hh: Math.max(b.hh, hh) });
      hw = nhw; al = nal; hh = b.hh;
      this.drop(b, true);
    } else {
      b = { P: Q, s0, edge: bj, cx, cz, by, nx: wnx, nz: wnz, tx, tz, hw, hh, s: seed, door: null, fh, cls, born: now, dIn };
      this.list.push(b);
      if (this.list.length > MAXB) this.drop(this.list.shift());
    }
    // the pocket: in as far as the room goes, as wide as the hole (if the car fits through it)
    b.through = b.through || sz.through;
    b.hwIn = Math.max(0.3, b.hw - 0.12);
    b.D = b.through ? Math.max(0.4, Math.min(3.4, b.dIn - 0.45)) : 0.3;
    // the front door, if the hole takes it
    const shards = { glass: 0, frame: 0 };
    if (mo >= 0 && M[mo + 2] && !b.door) {
      const dX = M[mo + 2], dZ = M[mo + 3];
      const dAl = (dX - b.cx) * tx + (dZ - b.cz) * tz, dAc = (dX - b.cx) * wnx + (dZ - b.cz) * wnz;
      if (Math.abs(dAc) < 0.35 && Math.abs(dAl) < b.hw + 0.4 && b.hh > 0.9) {
        b.door = { al: dAl, hw: 0.5, h: 2.1 };
        this.throwDoor(b, dX, dZ, M[mo + 6], v, speed);
      }
    }
    // glass: the windows in the hole (a house's ground-floor windows sit 0.38-0.78 of the storey up, about half its
    // length is window); a shop's whole front is glass
    const front = mo >= 0 ? M[mo + 7] : -1;
    if (shop && front === bj) { shards.glass = 90; shards.frame = 4; }
    else {
      const wb = 0.38 * fh, wt = 0.78 * fh, over = Math.max(0, Math.min(b.hh, wt) - wb) / (wt - wb);
      const lit = Math.min(1, (2 * hw) / 2.8) * over;
      if (lit > 0.15 && Math.random() < 0.35 + lit) { shards.glass = Math.round(18 + 40 * lit); shards.frame = 2; }
    }
    this.burst(b, v, speed, shards, al, hw, hh);
    this.build(b);
    this.slots();
    return { pass: b.through && W < 2 * b.hwIn + 0.25 ? Math.min(0.6, 0.25 + (speed - THROUGH_SPEED) * 0.02) : 0, b };
  }

  // the bricks go in, the dust comes out; glass and window frames; sounds
  burst(b, v, speed, shards, al, hw, hh) {
    const G = this.G, D = G.breakables?.debris; if (!D) return;
    const vx = v.ph?.vx || 0, vz = v.ph?.vz || 0;
    const nB = Math.min(70, Math.round(hw * hh * 14 + speed * 0.8));
    for (let k = 0; k < nB; k++) {
      const a = rnd(-hw, hw), y = rnd(0.1, hh), p = [b.cx + b.tx * a, b.by + y, b.cz + b.tz * a];
      const inward = Math.random() < 0.72, k1 = inward ? rnd(0.25, 0.6) : rnd(0.05, 0.2);
      const out = inward ? -rnd(0.5, 2) : rnd(1, 3.5);
      const col = Math.random() < 0.7 ? pick(BRICK) : Math.random() < 0.5 ? BLOCK : PLASTER;
      D.burst(Math.random() < 0.8 ? 'brick' : 'rubble', 1, p[0], p[1], p[2], vx * k1 + b.nx * out, rnd(0.5, 2.5), vz * k1 + b.nz * out, 1.1, col);
    }
    D.burst('grit', Math.min(60, Math.round(speed * 2.5)), b.cx, b.by + hh * 0.5, b.cz, b.nx * 2, 1.5, b.nz * 2, 2.4, PLASTER);
    D.burst('rubble', 14, b.cx, b.by + 0.3, b.cz, b.nx * 1.2, 0.8, b.nz * 1.2, 1.4, BLOCK);
    if (shards.glass) {
      D.burst('glass', shards.glass, b.cx, b.by + hh * 0.7, b.cz, b.nx * 2.5 + vx * 0.15, 2, b.nz * 2.5 + vz * 0.15, 2.8);
      D.burst('trim', shards.frame, b.cx, b.by + hh * 0.6, b.cz, b.nx * 2, 2.2, b.nz * 2, 1.4, (b.cls % 64) >= 32 ? [0.05, 0.05, 0.055] : [0.82, 0.81, 0.78]);
      G.breakables.sound('glass', b.cx, b.cz, 1);
    }
    // the dust: a plume out of the hole, drifting
    for (let k = 0, m = Math.min(10, 3 + Math.round(speed / 3)); k < m; k++) {
      const a = rnd(-hw, hw);
      G.tyreFx?.puff(b.cx + b.tx * a + b.nx * 0.4, b.by + rnd(0.2, hh), b.cz + b.tz * a + b.nz * 0.4, b.nx * rnd(0.5, 2) + rnd(-0.5, 0.5), b.nz * rnd(0.5, 2) + rnd(-0.5, 0.5), 0);
    }
    G.breakables.sound('brick', b.cx, b.cz, Math.min(1, speed / 16));
    G.breakables.sound('thud', b.cx, b.cz, 1);
    G.events?.emit?.('buildingBreach', { x: b.cx, z: b.cz, speed, through: b.through, player: !!v.player });
  }

  // the door comes off its hinges and is thrown, spinning, into the hall (with its frame's splinters)
  throwDoor(b, x, z, seed, v, speed) {
    const G = this.G, Bk = G.breakables; if (!Bk) return;
    if (!this.doorGeo) this.doorGeo = new THREE.BoxGeometry(0.9, 2.02, 0.055);
    const g = this.doorGeo.clone();
    g.setAttribute('dSeed', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(seed), 1));
    const m = new THREE.Mesh(g, this.doorMat); m.castShadow = true;
    m.position.set(x - b.nx * 0.08, b.by + 1.04, z - b.nz * 0.08);
    m.rotation.y = Math.atan2(b.nx, b.nz);
    G.scene.add(m);
    const vx = v.ph?.vx || 0, vz = v.ph?.vz || 0, k = 0.55 + Math.random() * 0.3;
    const vel = new THREE.Vector3(vx * k, 1.2 + speed * 0.06, vz * k);
    const w = new THREE.Vector3(b.tx, 0, b.tz).multiplyScalar(rnd(4, 9) * (Math.random() < 0.5 ? -1 : 1)).add(new THREE.Vector3(0, rnd(-3, 3), 0));
    const corners = []; for (const X of [-0.45, 0.45]) for (const Y of [-1.01, 1.01]) for (const Z of [-0.028, 0.028]) corners.push(new THREE.Vector3(X, Y, Z));
    const o = { t: { data: { ox: 0, oz: 0 } }, e: { S: { snd: 'wood' } }, kind: 'toss', mesh: m, v: vel, w, corners, age: 0, rest: 0, keep: true };
    Bk.moving.push(o);
    b.doorMesh = m;
    Bk.debris.burst('splinter', 9, x, b.by + 1, z, vx * 0.3 - b.nx, 1.5, vz * 0.3 - b.nz, 2, [0.85, 0.84, 0.8]);
    Bk.debris.burst('glass', 16, x, b.by + 1.55, z, vx * 0.3, 1.5, vz * 0.3, 2.2);
    Bk.sound('wood', x, z, 1);
  }

  // the broken edge of the wall, the room behind it, its rubble
  build(b) {
    const g = new Geo(), hw = b.hw, s = b.s;
    // the wall's broken edge, in from the face as thick as a wall: brick on the outside, block and plaster within
    const pts = outline(b, 0.11);
    for (let k = 0; k + 1 < pts.length; k++) {
      const [a0, y0] = pts[k], [a1, y1] = pts[k + 1];
      const j0 = 0.04 * Math.sin(k * 2.3 + s * 30), j1 = 0.04 * Math.sin((k + 1) * 2.3 + s * 30);
      const mid = -WALL_T * 0.45;
      g.quad([a0, y0, 0.0], [a1, y1, 0.0], [a1 + j1, y1 + j1 * 0.5, mid], [a0 + j0, y0 + j0 * 0.5, mid], pick(BRICK));
      g.quad([a0 + j0, y0 + j0 * 0.5, mid], [a1 + j1, y1 + j1 * 0.5, mid], [a1, y1, -WALL_T], [a0, y0, -WALL_T], k % 3 ? BLOCK : PLASTER);
    }
    // the room: back wall, sides, floor, ceiling (and its joists where the ceiling's come down)
    const Dv = Math.max(1.0, Math.min(4.2, b.dIn - 0.2)), Wr = hw + 0.9, yC = Math.max(b.hh + 0.12, Math.min(3.0, b.fh - 0.1));
    const paper = pick(PAPER), dark = paper.map(q => q * 0.72), flo = pick(FLOOR);
    const z0 = -WALL_T, z1 = -Dv;
    g.quad([-Wr, 0, z1], [Wr, 0, z1], [Wr, yC, z1], [-Wr, yC, z1], paper);
    g.quad([-Wr, 0, z0], [-Wr, 0, z1], [-Wr, yC, z1], [-Wr, yC, z0], dark);
    g.quad([Wr, 0, z1], [Wr, 0, z0], [Wr, yC, z0], [Wr, yC, z1], dark);
    g.quad([-Wr, 0.02, z0], [Wr, 0.02, z0], [Wr, 0.02, z1], [-Wr, 0.02, z1], flo);
    g.quad([-Wr, yC, z1], [Wr, yC, z1], [Wr, yC, z0], [-Wr, yC, z0], PLASTER.map(q => q * 0.8));
    // the inside face of the wall round the hole (seen from in the room), a plain plastered band
    g.quad([-Wr, 0, z0], [-hw * 1.05, 0, z0], [-hw * 1.05, yC, z0], [-Wr, yC, z0], paper);
    g.quad([hw * 1.05, 0, z0], [Wr, 0, z0], [Wr, yC, z0], [hw * 1.05, yC, z0], paper);
    g.quad([-hw * 1.05, b.hh * 1.12, z0], [hw * 1.05, b.hh * 1.12, z0], [hw * 1.05, yC, z0], [-hw * 1.05, yC, z0], paper);
    // skirting, a picture knocked askew, a light switch
    g.box(0, 0.06, z1 + 0.012, Wr * 2, 0.12, 0.02, [0.85, 0.84, 0.8]);
    g.box(rnd(-hw * 0.6, hw * 0.6), 1.55, z1 + 0.02, 0.55, 0.4, 0.03, [0.15, 0.12, 0.1], 0, 0);
    if (b.hh > 1.4) {
      // the ceiling's plaster down in a strip by the wall, the joists above it showing; one hanging
      for (let k = -2; k <= 2; k++) g.box(k * 0.42 + rnd(-0.05, 0.05), yC - 0.09, -WALL_T - 0.6, 0.06, 0.16, 1.2, [0.32, 0.22, 0.13]);
      g.box(rnd(-0.5, 0.5), yC - 0.5, -WALL_T - 0.35, 0.06, 0.12, 1.1, [0.36, 0.25, 0.15], rnd(-0.5, 0.5), 0.7);
    }
    // the furniture the car met: a chair or sofa tipped over, a cabinet
    const so = pick(SOFA);
    g.box(rnd(-hw, hw) * 0.7, 0.4, z1 + 0.6 + Math.random() * 0.4, rnd(0.9, 1.7), 0.8, 0.8, so, rnd(-0.5, 0.5), rnd(0, 0.5));
    g.box(Wr - 0.35, 0.45, z1 + 0.35, 0.6, 0.9, 0.5, [0.3, 0.22, 0.15], rnd(-0.2, 0.2));
    // rubble: a spill of brick and block over the threshold and on into the room
    for (let k = 0; k < 26; k++) {
      const a = rnd(-hw * 1.1, hw * 1.1), z = -rnd(-0.6, Math.min(Dv - 0.3, 2.4)) * Math.sqrt(Math.random()), sz = rnd(0.08, 0.3);
      g.box(a, sz * 0.3, z, sz * rnd(1, 1.8), sz * rnd(0.5, 0.9), sz, Math.random() < 0.6 ? pick(BRICK) : Math.random() < 0.5 ? BLOCK : PLASTER, rnd(0, 3), rnd(-0.4, 0.4));
    }
    // a sill of broken courses still standing across the hole's foot, if the car didn't go through
    if (!b.through) for (let k = 0; k < 6; k++) g.box(rnd(-hw * 0.8, hw * 0.8), 0.1, -WALL_T / 2, rnd(0.2, 0.4), 0.2, WALL_T, pick(BRICK), rnd(-0.2, 0.2));
    const m = g.mesh(this.roomMat);
    m.matrixAutoUpdate = false;
    m.matrix.makeBasis(new THREE.Vector3(b.tx, 0, b.tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b.nx, 0, b.nz)).setPosition(b.cx, b.by, b.cz);
    m.matrixWorldNeedsUpdate = true;
    m.receiveShadow = true;
    this.G.scene.add(m);
    b.mesh = m;
  }
  drop(b, keepDoor = false) {
    if (b.mesh) { b.mesh.removeFromParent(); b.mesh.geometry.dispose(); b.mesh = null; }
    if (!keepDoor && b.doorMesh) { b.doorMesh.removeFromParent(); b.doorMesh.geometry.dispose(); b.doorMesh = null; }
  }

  // the four breaches nearest the camera go to the building shader (the others' rooms are hidden behind their walls)
  slots() {
    const cam = this.G.camera?.position;
    const L = cam ? [...this.list].sort((p, q) => Math.hypot(p.cx - cam.x, p.cz - cam.z) - Math.hypot(q.cx - cam.x, q.cz - cam.z)) : this.list;
    const N = Math.min(SLOTS, L.length);
    for (const b of this.list) if (b.mesh) b.mesh.visible = false;
    for (let i = 0; i < SLOTS; i++) {
      const b = L[i];
      if (i >= N) { U.bdA[i].value.set(0, -1e5, 0, 0); continue; }
      U.bdA[i].value.set(b.cx, b.by, b.cz, b.hw);
      U.bdB[i].value.set(b.nx, b.nz, b.hh, b.s);
      U.bdC[i].value.set(b.door ? b.door.al : 0, b.door ? b.door.hw : 0, b.door ? b.door.h : 0, b.through ? 1 : 0);
      if (b.mesh) b.mesh.visible = true;
    }
    U.bdN.value = N;
  }
  update() {
    if (!this.list.length) return;
    if ((this._k = (this._k || 0) + 1) % 20 === 0) this.slots();
  }
}

function inRing(P, s, n, x, z) {
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = P[(s + i) * 2], zi = P[(s + i) * 2 + 1], xj = P[(s + j) * 2], zj = P[(s + j) * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
// distance along the ray (ox, oz) + t (dx, dz) to the segment p-q, or null
function rayHit(ox, oz, dx, dz, px, pz, qx, qz) {
  const ex = qx - px, ez = qz - pz, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) return null;
  const t = ((px - ox) * ez - (pz - oz) * ex) / den, u = ((px - ox) * dz - (pz - oz) * dx) / den;
  return t > 0 && u >= 0 && u <= 1 ? t : null;
}
export { jagHalfW, jagTop };
