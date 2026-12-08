// (v1.2) Cars through walls. A hard enough hit on a building knocks a hole in its wall the size and shape of the
// crash (breachShape.js): low and bumper-high at 20-30 mph, as wide and tall as the car above that, when the car goes
// in. The façade is cut away in the building shader (materials.js, four breaches nearest the camera at a time); behind
// the hole this builds the broken edge of the wall (brick, block and plaster, as thick as a wall), the room the car
// has burst into (papered walls, a floor, a ceiling with its joists showing, a toppled chair, rubble) and lets the car
// drive into it (carPhysics.js asks pocketContact). A front door in the way comes off and is thrown as a door, panel
// and glass and all; windows in the hole burst into glass and their frames; the bricks themselves go in, the dust
// comes out.
import * as THREE from 'three/webgpu';
import { Fn, attribute, uv, vec3, float, fract, sin, floor, step, abs, mix, select, positionWorld } from 'three/tsl';
import { lightPool } from './materials.js';
import { U } from './env.js';
import { jagHalfW, jagTop, outline, breachSize, blastSize, inBreach, blastIn, cellHash, BRICK_L, BRICK_H, CELL_JIT, pocketContact, FREE, THROUGH_SPEED, META_N } from './breachShape.js';

const SLOTS = 4, MAXB = 14, WALL_T = 0.3;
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
// (v1.2.9) the inside of a room a blast opened: no sky gets in there (the standard material lit it with the sky's
// blue, and dark colours came out navy), only what daylight comes in through the hole, and the fire's light
function insideMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.colorNode = attribute('color', 'vec3').mul(mix(float(4.4), float(0.4), U.night).add(lightPool(positionWorld).mul(1.5)));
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
  // (v1.2.9) a triangle / quad with a colour at each corner
  triC(a, b, c, ca, cb, cc) {
    const n0 = this.n.length; this.tri(a, b, c, ca);
    const C = this.c; C.length = n0; for (const q of [ca, cb, cc]) C.push(q[0], q[1], q[2]);
  }
  quadC(a, b, c, d, ca, cb, cc, cd) { this.triC(a, b, c, ca, cb, cc); this.triC(a, c, d, ca, cc, cd); }
  // a flat panel from o along u and v, cut nu x nv, each corner coloured by col(point)
  panel(o, u, v, nu, nv, col) {
    const P = (i, j) => [o[0] + u[0] * i / nu + v[0] * j / nv, o[1] + u[1] * i / nu + v[1] * j / nv, o[2] + u[2] * i / nu + v[2] * j / nv];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      this.quadC(a, b, c, d, col(a), col(b), col(c), col(d));
    }
  }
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

// Clip room triangles in the wall's local frame. A depth measurement at the impact
// centre alone misses side walls, shallow wings and re-entrant corners.
function clipRoom(room, b) {
  const clipped = new Geo(), ring = [];
  for (let i = 0; i < b.n; i++) {
    const k = 2 * (b.s0 + i), x = b.P[k] - b.cx, z = b.P[k+1] - b.cz;
    ring.push(new THREE.Vector2(x*b.tx + z*b.tz, x*b.nx + z*b.nz));
  }
  const cut = (vertices, distance) => {
    const result = [];
    if (!vertices.length) return result;
    let prev = vertices.at(-1), dp = distance(prev);
    for (const v of vertices) {
      const dv = distance(v);
      if ((dv >= 0) !== (dp >= 0)) {
        const t = dp / (dp - dv);
        result.push(prev.map((a, i) => a + (v[i] - a) * t));
      }
      if (dv >= 0) result.push(v);
      prev = v; dp = dv;
    }
    return result;
  };
  const regions = THREE.ShapeUtils.triangulateShape(ring, []).map(ids => ids.map((id, j) => {
    const next = ids[(j+1)%3], a = ring[id], d = ring[next].clone().sub(a);
    const third = ring[ids[(j+2)%3]], side = Math.sign(d.x*(third.y-a.y) - d.y*(third.x-a.x));
    const exterior = Math.abs(id-next) === 1 || Math.abs(id-next) === ring.length-1;
    const inset = exterior ? 0.025*d.length() : 0;
    return v => side*(d.x*(v[2]-a.y) - d.y*(v[0]-a.x)) - inset;
  }));
  for (let k = 0; k < room.p.length; k += 9) {
    let tri = [k,k+3,k+6].map(i => [...room.p.slice(i,i+3), ...room.c.slice(i,i+3)]);
    if (b.wallTop) tri = cut(tri, v => b.wallTop - 0.03 - v[1]);
    for (const edges of regions) {
      let poly = tri;
      for (const distance of edges) poly = cut(poly, distance);
      for (let i=1; i+1<poly.length; i++) {
        const corners = [poly[0],poly[i],poly[i+1]];
        clipped.triC(...corners.map(v=>v.slice(0,3)), ...corners.map(v=>v.slice(3)));
      }
    }
  }
  return clipped;
}

export class BuildingDamage {
  constructor(G) {
    this.G = G; this.list = [];
    this.roomMat = roomMaterial(); this.doorMat = doorMaterial(); this.insideMat = null;
    this.doorGeo = null;
    G.tiles.listeners.push((ev, t) => {
      if (ev !== 'unload') return;
      const P = t.data?.buildings?.colPts;
      this.list = this.list.filter(b => { if (b.P !== P) return true; this.drop(b); return false; });
    });
  }
  // the breaches on one building (carPhysics.gather: the pockets a car can go into)
  forRing(P, s) { let out = null; for (const b of this.list) if (b.P === P && b.s0 === s && b.kind !== 2) (out || (out = [])).push(b); return out; }
  // is (x, y, z) in the opening of a hole, or the room behind it (a shot or a rocket goes on through: combat.js trace)
  inHole(x, y, z) {
    for (const b of this.list) {
      const dx = x - b.cx, dz = z - b.cz, ac = dx * b.nx + dz * b.nz; if (ac > 0.4 || ac < -(b.dIn - 0.3)) continue;
      if (inBreach(b, dx * b.tx + dz * b.tz, y - b.by)) return true;
    }
    return false;
  }

  // (v1.2.2) a rocket or a grenade going off at (x, y, z) beside a building blows a hole in its wall: round and ragged,
  // at the height it hit (down to the ground if it was low, and then a car can get in), scorched black round its edge,
  // every window along that front blown in, the room behind it alight for a while. Another one on the same spot opens it
  // further. power: 1 a rocket.
  blast(x, y, z, power = 1) {
    const G = this.G, now = G.time || performance.now() / 1000, cand = [];
    G.tiles.buildingsNear(x, z, 4, (P, s, n, top, base, meta, bi) => {
      if (n < 3 || !meta || y > top + 0.3 || y < base - 1.5) return;
      const f = edgeFrame(P, s, n, x, z, 2.2); if (f && f.d < 3.2) cand.push({ P, s, n, top, base, meta, bi, f });
    });
    cand.sort((a, b) => a.f.d - b.f.d);
    const made = [];
    for (const c of cand.slice(0, 2)) {
      const f = c.f, sz = blastSize(power, f.d); if (!sz) continue;
      const mo = c.bi * META_N, M = c.meta, fh = M[mo + 1] > 2 ? M[mo + 1] : 2.7, cls = M[mo];
      const by = c.base, wallTop = M[mo + 8] > 1.5 ? M[mo + 8] : c.top - by;
      let hw = Math.min(sz.hw, f.EL / 2 - 0.15); if (hw < 0.5) continue;
      let al = Math.max(f.lo + hw + 0.15, Math.min(f.hi - hw - 0.15, f.al));
      if (y - by > wallTop + 0.6) continue;   // (on the roof: no wall there)
      const yc = Math.max(0.5, y - by);
      let v0 = yc - sz.hh / 2, v1 = Math.min(wallTop - 0.25, yc + sz.hh / 2);
      if (v1 - v0 < 0.8) continue;
      // the same spot again: one bigger hole
      const old = this.list.find(o => o.P === c.P && o.s0 === c.s && o.edge === f.bj && Math.abs((f.ax + f.tx * al - o.cx) * o.tx + (f.az + f.tz * al - o.cz) * o.tz) < o.hw + hw * 0.7
        && v0 < (o.y0 || 0) + o.hh + 0.4 && v1 > (o.y0 || 0) - 0.4);
      let l0 = al - hw, l1 = al + hw;
      if (old) {
        const oAl = (old.cx - f.ax) * f.tx + (old.cz - f.az) * f.tz;
        l0 = Math.min(l0, oAl - old.hw); l1 = Math.max(l1, oAl + old.hw); v0 = Math.min(v0, old.y0 || 0); v1 = Math.max(v1, (old.y0 || 0) + old.hh);
        this.drop(old, true); this.list.splice(this.list.indexOf(old), 1);
      }
      hw = Math.min((l1 - l0) / 2 + 0.15, f.EL / 2 - 0.15, 3.6);
      al = Math.max(f.lo + hw + 0.15, Math.min(f.hi - hw - 0.15, (l0 + l1) / 2));
      const ground = v0 < 0.55, cx = f.ax + f.tx * al, cz = f.az + f.tz * al;
      if (ground) v1 = Math.min(wallTop - 0.25, Math.max(v1, sz.hh * 1.05));   // (one to the ground: a doorway's height at least)
      const b = Object.assign(old || {}, { P: c.P, s0: c.s, n: c.n, edge: f.bj, cx, cz, by, nx: f.wnx, nz: f.wnz, tx: f.tx, tz: f.tz, hw, hh: ground ? v1 : v1 - v0, y0: ground ? 0 : v0,
        kind: ground ? 3 : 2, blast: true, wallTop, s: old ? old.s : Math.random(), fh, cls, born: now, dIn: f.dIn(cx, cz), fire: Math.max(old?.fire || 0, 22 + Math.random() * 14) });
      b.door = old?.door || null;
      b.through = ground && hw > 1.05 && b.hh > 1.75;
      b.hwIn = Math.max(0.3, b.hw - 0.12);
      b.D = b.through ? Math.max(0.4, Math.min(3.4, b.dIn - 0.45)) : 0.3;
      this.list.push(b);
      while (this.list.length > MAXB) this.drop(this.list.shift());
      // the front door, if the blast took the ground floor round it
      if (ground && M[mo + 2] && !b.door) {
        const dX = M[mo + 2], dZ = M[mo + 3], dAl = (dX - cx) * f.tx + (dZ - cz) * f.tz, dAc = (dX - cx) * f.wnx + (dZ - cz) * f.wnz;
        if (Math.abs(dAc) < 0.35 && Math.abs(dAl) < hw + 0.4) { b.door = { al: dAl, hw: 0.5, h: 2.1 }; this.throwDoor(b, dX, dZ, M[mo + 6], { ph: { vx: -f.wnx * 9, vz: -f.wnz * 9 } }, 14); }
      }
      this.blowOut(b, x, y, z, c.top, !!old);
      this.build(b);
      made.push(b);
    }
    // (v1.2.3) and the building's alight: the room behind the hole first, then window by window through the house
    for (const b of made) this.ignite(b.P, b.s0, b.n, b, power);
    if (made.length) { this.slots(); G.events?.emit?.('buildingBreach', { x, z, speed: 30, through: made.some(b => b.through), blast: true, player: false }); }
    return made;
  }
  // what a blast throws out of a wall: brick and block, out and up, the windows along that front, the room's contents
  blowOut(b, x, y, z, top, again) {
    const G = this.G, D = G.breakables?.debris; if (!D) return;
    const cy = b.by + (b.y0 || 0) + b.hh / 2, nB = Math.min(90, Math.round(b.hw * b.hh * 12 + 20));
    for (let k = 0; k < nB; k++) {
      const a = rnd(-b.hw, b.hw), yy = b.by + (b.y0 || 0) + rnd(0, b.hh), sp = Math.random() < 0.4 ? -rnd(2, 7) : rnd(3, 11);
      D.burst(Math.random() < 0.7 ? 'brick' : Math.random() < 0.5 ? 'chunk' : 'rubble', 1, b.cx + b.tx * a, yy, b.cz + b.tz * a, b.nx * sp + b.tx * rnd(-3, 3), rnd(1.5, 7), b.nz * sp + b.tz * rnd(-3, 3), 1.4,
        Math.random() < 0.65 ? pick(BRICK) : Math.random() < 0.5 ? BLOCK : PLASTER);
    }
    D.burst('grit', 80, b.cx, cy, b.cz, b.nx * 6, 3, b.nz * 6, 5, [0.2, 0.18, 0.16]);
    // every window along this front for several metres either side, blown out
    if (!again) for (let k = -3; k <= 3; k++) {
      const a = k * 2.2, wx = b.cx + b.tx * a, wz = b.cz + b.tz * a;
      for (let fl = 0; fl < 3; fl++) {
        const wy = b.by + fl * b.fh + b.fh * 0.6; if (wy > top - 0.5) break;
        const fall = 1 - Math.min(1, Math.hypot(a, wy - cy) / 9); if (fall <= 0.05) continue;
        D.burst('glass', Math.round(8 + 22 * fall), wx, wy, wz, b.nx * (3 + 6 * fall), 2.5, b.nz * (3 + 6 * fall), 3);
      }
    }
    D.burst('trim', 2, b.cx, cy, b.cz, b.nx * 5, 4, b.nz * 5, 3, [0.62, 0.6, 0.57]);
    D.burst('splinter', 12, b.cx, cy, b.cz, b.nx * 7, 4, b.nz * 7, 4, [0.35, 0.25, 0.16]);
    D.burst('plastic', 10, b.cx, cy, b.cz, b.nx * 6, 4, b.nz * 6, 4, pick(SOFA));
    // a high one takes some of the roof with it
    if ((b.y0 || 0) + b.hh > top - b.by - 1.6) D.burst('chip', 30, b.cx, top - 0.3, b.cz, b.nx * 4, 6, b.nz * 4, 4, [0.12, 0.08, 0.06]);
    for (let k = 0; k < 6; k++) G.tyreFx?.puff(b.cx + b.tx * rnd(-b.hw, b.hw) + b.nx * 0.5, cy + rnd(-0.8, 0.8), b.cz + b.tz * rnd(-b.hw, b.hw) + b.nz * 0.5, b.nx * rnd(1, 4), b.nz * rnd(1, 4), 0);
    G.breakables.sound('brick', b.cx, b.cz, 1); G.breakables.sound('glass', b.cx, b.cz, 1);
  }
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
    const M = c.meta, bi = c.bi, mo = M && bi != null && M.length >= (bi + 1) * META_N ? bi * META_N : -1;
    const fh = mo >= 0 && M[mo + 1] > 2 ? M[mo + 1] : 2.7, cls = mo >= 0 ? M[mo] : 0, shop = (cls % 64) >= 32;
    let hh = Math.min(sz.hh, Math.max(1.2, fh - 0.2));
    // a hit on a hole already there opens it further
    let b = this.list.find(o => o.kind !== 2 && o.P === Q && o.s0 === s0 && o.edge === bj && Math.abs(((cx - o.cx) * o.tx + (cz - o.cz) * o.tz)) < o.hw + hw + 0.3);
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
      b = { P: Q, s0, n, edge: bj, cx, cz, by, nx: wnx, nz: wnz, tx, tz, hw, hh, s: seed, door: null, fh, cls, wallTop: mo >= 0 ? M[mo+8] : undefined, born: now, dIn };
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

  // (v1.2.2) a car that's gone in through the hole b hits the room's far side hard enough: it goes on through the house
  // and out of its back wall (a terrace's, a semi's: not a deep block's). The pocket becomes a tunnel from the hole in
  // the front to a new one in the back. Returns the share of its speed it keeps, or 0 if the house held.
  // (minSpeed: in a race the player's car goes on through at 9 m/s; otherwise it takes a really fast one)
  punchOut(b, v, speed, minSpeed = 16) {
    if (b.out || !b.through || b.kind === 2 || speed < minSpeed || !(b.dIn > 1.2 && b.dIn < 16) || !b.n) return 0;
    const G = this.G, Q = b.P, s0 = b.s0, n = b.n;
    const ex = b.cx - b.nx * (b.dIn + 0.02), ez = b.cz - b.nz * (b.dIn + 0.02);
    const f = edgeFrame(Q, s0, n, ex, ez); if (!f || f.bj === b.edge || f.d > 0.3) return 0;
    const W = v.def?.W || 1.8, hw = Math.min(b.hw, f.EL / 2 - 0.15); if (2 * (hw - 0.12) < W + 0.25) return 0;
    const al = Math.max(f.lo + hw + 0.15, Math.min(f.hi - hw - 0.15, f.al)), cx = f.ax + f.tx * al, cz = f.az + f.tz * al;
    const gy = G.tiles.ground(cx + f.wnx * 0.7, cz + f.wnz * 0.7, b.by + 1.5), by = gy != null && Math.abs(gy - b.by) < 1.2 ? Math.min(gy, b.by + 0.2) : b.by;
    const e = { P: Q, s0, n, edge: f.bj, cx, cz, by, nx: f.wnx, nz: f.wnz, tx: f.tx, tz: f.tz, hw, hh: b.hh, s: Math.random(), door: null, fh: b.fh, cls: b.cls, wallTop: b.wallTop,
      born: G.time || 0, dIn: f.dIn(cx, cz), through: true, exit: true, kind: b.kind === 3 ? 3 : undefined };
    e.hwIn = Math.max(0.3, hw - 0.12); e.D = e.dIn + 0.5;
    b.D = b.dIn + 0.5; b.tunnel = true; b.out = e; e.out = b;
    this.list.push(e);
    while (this.list.length > MAXB) { const o = this.list.shift(); this.drop(o); if (o.out && o.out !== e && o.out !== b) o.out.out = null; }
    this.drop(b, true); this.build(b);
    this.burst(e, v, speed, { glass: Math.random() < 0.6 ? 30 : 0, frame: 2 }, 0, hw, e.hh);
    this.build(e); this.slots();
    return Math.min(0.75, 0.45 + (speed - minSpeed) * 0.02);
  }

  // (v1.2.3) a building catches fire (a rocket through its wall, or the one next door well alight)
  ignite(P, s, n, b = null, power = 1, at = null) {
    const G = this.G; this.fires ||= [];
    let F = this.fires.find(f => f.P === P && f.s === s);
    if (!F) {
      if (!n || n < 3) return null;
      let base = b?.by, wallTop = b?.wallTop, fh = b?.fh, top = null;
      if (base == null || !wallTop) {
        const x0 = P[s * 2], z0 = P[s * 2 + 1];
        G.tiles.buildingsNear(x0, z0, 2, (Q, s2, n2, tp, bs, meta, bi) => { if (Q === P && s2 === s) { base = bs; top = tp; const mo = bi * META_N; fh = meta?.[mo + 1] > 2 ? meta[mo + 1] : 2.7; wallTop = meta?.[mo + 8] > 1.5 ? meta[mo + 8] : tp - bs; return false; } });
        if (base == null) return null;
      }
      if (top == null) G.tiles.buildingsNear(P[s * 2], P[s * 2 + 1], 2, (Q, s2, n2, tp) => { if (Q === P && s2 === s) { top = tp; return false; } });
      F = new BuildingFire(P, s, n, base, wallTop, fh || 2.7, top ?? base + wallTop + 2);
      this.fires.push(F);
      if (this.fires.length > 4) { const i = this.fires.findIndex(f => f.done); this.fires.splice(i >= 0 ? i : 0, 1); }
      // a 999 call: on the fire brigade's board (emergency.js), every one, the one it spread to as well
      const E = G.emergency;
      if (E?.report) {
        const fx = b ? b.cx + b.nx * 1.5 : at ? at[0] : F.cx, fz = b ? b.cz + b.nz * 1.5 : at ? at[1] : F.cz;
        try { F.ef = E.report('bfire', F, fx, fz, { label: 'building fire', fy: F.base + 1.4, gy: F.base }); } catch (e) { /* (no road near: it burns) */ }
      }
    }
    if (b) { const p = F.light(b.cx - b.nx * 0.5, b.by + (b.y0 || 0) + b.hh / 2, b.cz - b.nz * 0.5, 0.55 * power); if (p) p.blast = true; }
    else if (at) F.light(at[0], at[2], at[1], 0.3);
    return F;
  }
  updateFires(dt) {
    if (!this.fires?.length) { if (U.bFire.value.w > 0) { U.bFire.value.set(0, -1e5, 0, 0); U.bFireHeat.value = 0; } return; }
    const G = this.G, cam = G.camera?.position, Fx = G.fireFx;
    let nearest = null, nd = 1e9;
    for (let fi = this.fires.length - 1; fi >= 0; fi--) {
      const F = this.fires[fi]; F.t += dt;
      if (F.done) {
        // (burnt out: only its soot left, until you're well away)
        const dc = cam ? Math.hypot(F.cx - cam.x, F.cz - cam.z) : 0;
        if (dc > 450) { this.fires.splice(fi, 1); continue; }
        if (dc < nd) { nd = dc; nearest = F; }
        continue;
      }
      // the brigade's jet (emergency.js firefight: call.heat runs down as they knock it down; it aims at the worst window)
      const ef = F.ef;
      if (ef && (ef.heat ?? 1) <= 0) F.put = true;            // (out: it stays out)
      const doused = F.put ? 0 : ef ? Math.max(0, Math.min(1, ef.heat ?? 1)) : 1;
      // spread, every second or so
      if ((F.spreadT -= dt) <= 0) {
        F.spreadT = 0.8 + Math.random() * 0.6;
        for (const p of F.spots) {
          if (p.heat < 0.55 || p.burnt > 0.6) continue;
          for (const q of F.spots) {
            if (q === p || q.heat > 0.05 || q.burnt > 0.3) continue;
            const d = Math.hypot(q.x - p.x, q.z - p.z), up = q.fl - p.fl;
            const reach = up === 0 ? 3.3 : up === 1 ? 2.2 : up === -1 ? 1.4 : 0;
            if (d < reach && Math.random() < (up === 1 ? 0.22 : up === 0 ? 0.13 : 0.04) * doused) q.heat = 0.12;
          }
        }
        // the roof, once the top floor's going
        const topF = Math.max(...F.spots.map(p => p.fl)), topS = F.spots.filter(p => p.fl === topF), lit = topS.filter(p => p.heat > 0.5).length / Math.max(1, topS.length);
        if (!F.roof && lit > 0.4) F.roof = { heat: 0.1, src: { x: F.cx, y: F.base + F.wallTop - 0.1, z: F.cz, heading: 0, hx: Math.min(4, F.r * 0.4), hz: Math.min(3, F.r * 0.3), h: 2.0, embers: 1.4, smokeRate: 2.0, density: 0.92, size: 1.0, rate: 0.6, glow: 0.35, light: 3, reach: 26 } };
        // next door: a building well alight sets the one beside it going
        const all = F.spots.filter(p => p.heat > 0.5).length / Math.max(1, F.spots.length);
        if (all > 0.55 && Math.random() < 0.06 * doused && this.fires.filter(f => !f.done).length < 4) {
          let other = null;
          G.tiles.buildingsNear(F.cx, F.cz, F.r + 4, (Q, s2, n2, tp, bs, meta) => { if (other || (Q === F.P && s2 === F.s) || !meta || n2 < 3) return; if (this.fires.some(f => f.P === Q && f.s === s2)) return; const f = edgeFrame(Q, s2, n2, F.cx, F.cz, 1.4); if (f && f.d < F.r + 2.5) other = [Q, s2, n2, f]; });
          if (other) { const [Q, s2, n2, f] = other; this.ignite(Q, s2, n2, null, 1, [f.ax + f.tx * f.al, f.az + f.tz * f.al, F.base + 1]); }
        }
      }
      // each window: catching, burning, burning down to smoke
      let live = 0, worst = null, wk = 0;
      for (const p of F.spots) {
        if (p.heat <= 0) continue;
        if (p.burnt < 1) {
          p.life -= dt;
          const target = p.life > 0 ? 1 : 0;
          p.heat += (target * doused - p.heat) * Math.min(1, dt * (target ? 0.09 : 0.06));
          if (p.life <= 0 && p.heat < 0.05) { p.burnt = 1; p.heat = 0; }
        }
        if (doused < 0.05) p.heat = Math.max(0, p.heat - dt * 0.3);
        if (p.heat > 0.02) live++;
        if (p.heat > wk) { wk = p.heat; worst = p; }
      }
      if (F.roof) { const R = F.roof; R.heat += ((live > F.spots.length * 0.25 ? 1 : 0) * doused - R.heat) * Math.min(1, dt * 0.05); }
      F.char = Math.min(1, F.char + dt * wk * 0.012);
      // (the worst two windows: one for each crew; emergency.js)
      if (ef && worst) ef.aims = F.spots.filter(p => p.heat > 0.05).sort((p, q) => q.heat - p.heat).slice(0, 2).map(p => [p.x + p.nx * 0.3, p.y + 0.6, p.z + p.nz * 0.3]);
      if (!live && (!F.roof || F.roof.heat < 0.02) && F.t > 20) { F.out = (F.out || 0) + dt; if (F.out > 40) { F.done = true; continue; } }
      if (!cam) continue;
      const dc = Math.hypot(F.cx - cam.x, F.cz - cam.z);
      if (dc < nd) { nd = dc; nearest = F; }
      if (dc > 320 || !Fx) continue;
      // the flames: the hottest dozen windows (and the roof) near the camera
      const order = F.spots.filter(p => p.heat > 0.03 || (p.burnt && p.smokeT !== 0)).sort((a, b) => b.heat - a.heat).slice(0, dc < 120 ? 14 : 7);
      for (const p of order) {
        const S = p.src, k = p.heat, fl = 0.85 + 0.15 * Math.sin(F.t * 8 + p.x);
        // (out of the window, just outside it, and up the wall; the glow inside comes from the shader)
        Object.assign(S, { x: p.x + p.nx * 0.22, y: p.y + 0.25, z: p.z + p.nz * 0.22, heading: Math.atan2(-p.nx, p.nz), hx: 0.45, hz: 0.08, h: 0.7 + 0.8 * k,
          heat: k * fl * 0.8, rate: 0.55, glow: 0.25, smoke: k > 0.03 ? 0.45 + k * 0.6 : Math.max(0, 0.5 - (p.cool = (p.cool || 0) + dt) / 60), dark: k > 0.2 ? 0.04 : 0.45, embers: 0.8, size: 0.55 + k * 0.3, density: 0.88, smokeRate: 0.7,
          light: p === worst ? 2.2 : 0, reach: 18 });
        if (k <= 0.03 && S.smoke <= 0.01) p.smokeT = 0;
        Fx.burn(S, dt);
      }
      if (F.roof && F.roof.heat > 0.02) { const S = F.roof.src; S.heat = F.roof.heat * (0.9 + 0.1 * Math.sin(F.t * 5)); S.smoke = 0.6 + F.roof.heat * 1.4; S.dark = 0.03; Fx.burn(S, dt); }
      else if (live && wk > 0.3) {
        // smoke pouring up off the roof all the same
        const S = F.roofSmoke ||= { x: F.cx, y: F.top, z: F.cz, hx: F.r * 0.3, hz: F.r * 0.3, h: 1, heat: 0, dark: 0.05, smokeRate: 1.6, density: 0.85 };
        S.smoke = wk; Fx.burn(S, dt);
      }
    }
    if (nearest) {
      const heat = nearest.done ? 0 : Math.max(...nearest.spots.map(p => p.heat), nearest.roof?.heat || 0);
      U.bFire.value.set(nearest.cx, nearest.cz, nearest.r + 0.8, nearest.char); U.bFireHeat.value = heat;
    }
  }

  // the bricks go in, the dust comes out; glass and window frames; sounds
  burst(b, v, speed, shards, al, hw, hh) {
    const G = this.G, D = G.breakables?.debris; if (!D) return;
    const vx = v.ph?.vx || 0, vz = v.ph?.vz || 0;
    const nB = Math.min(70, Math.round(hw * hh * 14 + speed * 0.8));
    for (let k = 0; k < nB; k++) {
      const a = rnd(-hw, hw), y = rnd(0.1, hh), p = [b.cx + b.tx * a, b.by + y, b.cz + b.tz * a];
      const inward = Math.random() < 0.72, k1 = inward ? rnd(0.25, 0.6) : rnd(0.05, 0.2);
      const out = (inward ? -rnd(0.5, 2) : rnd(1, 3.5)) * (b.exit ? -1 : 1);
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
    if (b.blast) return this.buildBlast(b);
    const g = new Geo(), hw = b.hw, s = b.s;
    // the wall's broken edge, in from the face as thick as a wall: brick on the outside, block and plaster within
    const pts = outline(b, 0.11), closed = b.kind === 2, soot = b.blast ? 0.42 : 1;
    const burnt = c => c.map(q => q * soot);
    for (let k = 0; k + 1 < pts.length + (closed ? 1 : 0); k++) {
      const [a0, y0] = pts[k], [a1, y1] = pts[(k + 1) % pts.length];
      const j0 = 0.04 * Math.sin(k * 2.3 + s * 30), j1 = 0.04 * Math.sin((k + 1) * 2.3 + s * 30);
      const mid = -WALL_T * 0.45;
      g.quad([a0, y0, 0.0], [a1, y1, 0.0], [a1 + j1, y1 + j1 * 0.5, mid], [a0 + j0, y0 + j0 * 0.5, mid], k % 4 || !b.blast ? pick(BRICK) : burnt(pick(BRICK)));
      g.quad([a0 + j0, y0 + j0 * 0.5, mid], [a1 + j1, y1 + j1 * 0.5, mid], [a1, y1, -WALL_T], [a0, y0, -WALL_T], k % 3 ? BLOCK : PLASTER);
    }
    // the room: back wall, sides, floor, ceiling (and its joists where the ceiling's come down). A hole up the wall opens
    // on the storey it's in (yF its floor); a blast leaves it blackened
    const y0h = b.y0 || 0, storey = closed ? Math.floor((y0h + b.hh * 0.5) / b.fh) * b.fh : 0;
    const yF = closed ? Math.min(storey, y0h - 0.25) : 0;
    let Dv = b.tunnel ? Math.max(1.0, b.dIn) : Math.max(1.0, Math.min(4.2, b.dIn - 0.2)), Wr = hw + 0.9, yC = Math.max(y0h + b.hh + 0.12, closed ? storey + b.fh - 0.1 : Math.min(3.0, b.fh - 0.1));
    if (b.wallTop) yC = Math.max(y0h + b.hh + 0.05, Math.min(yC, b.wallTop - 0.05));
    const paper = burnt(pick(PAPER)), dark = paper.map(q => q * 0.72), flo = burnt(pick(FLOOR));
    const z0 = -WALL_T, z1 = -Dv;
    const room = new Geo();
    if (!b.exit) {
    if (!b.tunnel) room.quad([-Wr, yF, z1], [Wr, yF, z1], [Wr, yC, z1], [-Wr, yC, z1], paper);
    room.quad([-Wr, yF, z0], [-Wr, yF, z1], [-Wr, yC, z1], [-Wr, yC, z0], dark);
    room.quad([Wr, yF, z1], [Wr, yF, z0], [Wr, yC, z0], [Wr, yC, z1], dark);
    room.quad([-Wr, yF + 0.02, z0], [Wr, yF + 0.02, z0], [Wr, yF + 0.02, z1], [-Wr, yF + 0.02, z1], flo);
    room.quad([-Wr, yC, z1], [Wr, yC, z1], [Wr, yC, z0], [-Wr, yC, z0], burnt(PLASTER.map(q => q * 0.8)));
    // the inside face of the wall round the hole (seen from in the room), a plain plastered band
    const hwB = hw * (b.blast ? 1.25 : 1.05), yTop = y0h + b.hh * 1.15;
    room.quad([-Wr, yF, z0], [-hwB, yF, z0], [-hwB, yC, z0], [-Wr, yC, z0], paper);
    room.quad([hwB, yF, z0], [Wr, yF, z0], [Wr, yC, z0], [hwB, yC, z0], paper);
    if (yTop < yC) room.quad([-hwB, yTop, z0], [hwB, yTop, z0], [hwB, yC, z0], [-hwB, yC, z0], paper);
    if (closed && y0h - 0.15 > yF) room.quad([-hwB, yF, z0], [hwB, yF, z0], [hwB, y0h - 0.15, z0], [-hwB, y0h - 0.15, z0], paper);
    // skirting, a picture knocked askew, a light switch
    room.box(0, yF + 0.06, z1 + 0.012, Wr * 2, 0.12, 0.02, [0.85, 0.84, 0.8].map(q => q * soot));
    room.box(rnd(-hw * 0.6, hw * 0.6), yF + 1.55, z1 + 0.02, 0.55, 0.4, 0.03, [0.15, 0.12, 0.1], 0, 0);
    if (b.hh > 1.4) {
      // the ceiling's plaster down in a strip by the wall, the joists above it showing; one hanging
      for (let k = -2; k <= 2; k++) room.box(k * 0.42 + rnd(-0.05, 0.05), yC - 0.09, -WALL_T - 0.6, 0.06, 0.16, 1.2, burnt([0.32, 0.22, 0.13]));
      room.box(rnd(-0.5, 0.5), yC - 0.5, -WALL_T - 0.35, 0.06, 0.12, 1.1, burnt([0.36, 0.25, 0.15]), rnd(-0.5, 0.5), 0.7);
    }
    // the furniture: a chair or sofa tipped over, a cabinet (a blast's are charred)
    const so = burnt(pick(SOFA));
    room.box(rnd(-hw, hw) * 0.7, yF + 0.4, z1 + 0.6 + Math.random() * 0.4, rnd(0.9, 1.7), 0.8, 0.8, so, rnd(-0.5, 0.5), rnd(0, 0.5));
    room.box(Wr - 0.35, yF + 0.45, z1 + 0.35, 0.6, 0.9, 0.5, burnt([0.3, 0.22, 0.15]), rnd(-0.2, 0.2));
    }
    // rubble: a spill of brick and block over the threshold and on into the room (out on the ground, through an exit)
    for (let k = 0; k < 26; k++) {
      const a = rnd(-hw * 1.1, hw * 1.1), z = -rnd(closed ? 0.35 : -0.6, Math.min(Dv - 0.3, 2.4)) * Math.sqrt(Math.random()), sz = rnd(0.08, 0.3);
      g.box(a, yF + sz * 0.3, b.exit ? -z * 1.4 : Math.min(z, closed ? -0.35 : 1), sz * rnd(1, 1.8), sz * rnd(0.5, 0.9), sz, Math.random() < 0.6 ? pick(BRICK) : Math.random() < 0.5 ? BLOCK : PLASTER, rnd(0, 3), rnd(-0.4, 0.4));
    }
    // (v1.2.3) the heap outside: what the wall dropped at its own foot, bricks and lumps of block piled highest against
    // it and spilling out across the pavement (more off a blast); half bricks, whole ones, broken block, plaster
    if (!b.exit || true) {
      const nH = b.blast ? 60 : b.through ? 30 : 16, reach = b.blast ? 2.8 : 1.6, yb = closed ? 0 : 0;
      for (let k = 0; k < nH; k++) {
        const a = rnd(-hw * 1.25, hw * 1.25), d = reach * Math.pow(Math.random(), 1.6), sz = rnd(0.07, 0.26), pile = Math.max(0, 1 - d / reach) * (1 - Math.abs(a) / (hw * 1.3));
        const whole = Math.random() < 0.35;
        g.box(a, yb + sz * 0.25 + pile * rnd(0, 0.35), d + 0.06, whole ? 0.215 : sz * rnd(1, 1.8), whole ? 0.065 : sz * rnd(0.45, 0.85), whole ? 0.1 : sz,
          Math.random() < 0.62 ? (b.blast && Math.random() < 0.4 ? pick(BRICK).map(q => q * 0.45) : pick(BRICK)) : Math.random() < 0.5 ? BLOCK : PLASTER, rnd(0, 3.1), rnd(-0.5, 0.5));
      }
    }
    // a sill of broken courses still standing across the hole's foot, if the car didn't go through
    if (!b.through && !closed) for (let k = 0; k < 6; k++) g.box(rnd(-hw * 0.8, hw * 0.8), 0.1, -WALL_T / 2, rnd(0.2, 0.4), 0.2, WALL_T, pick(BRICK), rnd(-0.2, 0.2));
    const inside = clipRoom(room, b);
    // Preserve the crash room's original lighting and its single draw call.
    for (const key of ['p','n','c']) for (const v of inside[key]) g[key].push(v);
    this.place(b, g);
  }
  place(b, g, gi = null) {
    const m = g.mesh(this.roomMat);
    if (gi && gi.p.length) { const mi = gi.mesh(this.insideMat ||= insideMaterial()); mi.matrixAutoUpdate = false; m.add(mi); }
    m.matrixAutoUpdate = false;
    m.matrix.makeBasis(new THREE.Vector3(b.tx, 0, b.tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b.nx, 0, b.nz)).setPosition(b.cx, b.by, b.cz);
    m.matrixWorldNeedsUpdate = true;
    m.receiveShadow = true;
    this.G.scene.add(m);
    b.mesh = m;
  }
  // (v1.2.9) a hole a rocket or a grenade blew. Before, its edge was a sawtooth ribbon of brick and white plaster
  // round a smooth curve, and behind it a bright, bare box: it read as paper cut out of the house. Now the wall is
  // built as it is, brick by brick round the hole (the same bricks the building shader cuts out: breachShape.js), in
  // its layers: the outer leaf of brick, the cavity with its insulation, the inner leaf of block, the plaster, or two
  // leaves of brick in an old solid wall; the odd brick hanging loose over the hole; all of it blackened at the edge.
  // Behind it the room, dim and sooted (darker into its corners and towards its ceiling), floorboards charred, the
  // furniture burnt, a doorway out at the back, the ceiling down in places with its joists showing; and where the hole
  // crosses a floor, the floor itself broken off across it, joists snapped and sticking out, a room above and below.
  buildBlast(b) {
    const g = new Geo(), s = b.s, y0 = b.y0 || 0, hw = b.hw, hh = b.hh, fh = b.fh || 2.7;
    const R = (i, j, salt) => cellHash(i, j, s * 7.3 + salt);
    const wallTop = (b.wallTop || 6);
    const brick0 = BRICK[Math.floor(s * 97) % 3], cavity = s > 0.38;
    const door = (al, vy) => b.door && Math.abs(al - b.door.al) < b.door.hw && vy > -0.2 && vy < b.door.h;
    // ---- the wall's leaves round the hole: each laid on its own grid, a cell gone if its middle is in the hole.
    // vy here is up from the foot of the wall (b.by)
    const leaf = (L, H, shift, salt, z0, depth, colOf, inner) => {
      const st = c => (c & 1) ? L / 2 : 0;
      const cellOf = (al, vy) => { const c = Math.floor((vy - y0) / H), k = Math.floor((al - shift + st(c)) / L); return [k, c]; };
      const centre = (k, c) => [(k + 0.5) * L - st(c) + shift, y0 + (c + 0.5) * H];
      const gone = (k, c) => { const [ca, cv] = centre(k, c); return door(ca, cv) || blastIn(b, ca, cv - y0, (cellHash(k, c, s + salt) - 0.5) * CELL_JIT); };
      const goneAt = (al, vy) => { const [k, c] = cellOf(al, vy); return gone(k, c); };
      const aMax = hw * 1.5 + 0.4, c0 = Math.floor(((b.kind === 3 ? 0 : Math.max(0, y0 - 0.5)) - y0) / H), c1 = Math.ceil((Math.min(wallTop - 0.05, y0 + hh * 1.3 + 0.4) - y0) / H);
      const edges = [];
      for (let c = c0; c < c1; c++) for (let k = Math.floor((-aMax - shift) / L); k * L - shift < aMax; k++) {
        if (gone(k, c)) continue;
        const [ca, cv] = centre(k, c);
        if (cv < 0.02 || cv > wallTop) continue;
        const e = gone(k - 1, c) || gone(k + 1, c) || goneAt(ca - L / 4, cv + H) || goneAt(ca + L / 4, cv + H) || goneAt(ca - L / 4, cv - H) || goneAt(ca + L / 4, cv - H);
        if (!e) continue;
        const h = R(k, c, salt), hangs = goneAt(ca, cv - H) && !goneAt(ca, cv + H);
        // the odd one over the hole hanging loose: dropped a little, turned, pushed out
        const loose = hangs && h > 0.72, dy = loose ? -0.012 - h * 0.02 : 0, rz = loose ? (h - 0.86) * 0.9 : 0, out = loose ? 0.015 + h * 0.03 : 0;
        g.box(ca, cv + dy, z0 - depth / 2 + out, L - 0.012, H - 0.01, depth, colOf(h, ca, cv, inner), rz * 0.3, rz);
        edges.push([ca, cv, h]);
      }
      return edges;
    };
    // how sooted a bit of the edge is: blacker over the top of the hole (the flames came out there) than below it
    const sootAt = (cv, h) => 0.28 + 0.5 * h * h + (cv > y0 + hh * 0.55 ? -0.12 : 0.1);
    const brickCol = (h, ca, cv) => { const k = sootAt(cv, h), base = h > 0.85 ? BRICK[3] : brick0; return base.map(q => q * (0.82 + h * 0.3) * k); };
    // the outer leaf: the shader cuts the façade on this same grid (breachShape.js inBreach)
    const outer = leaf(BRICK_L, BRICK_H, 0, 0, 0, 0.1, brickCol);
    // the mortar the bricks were laid in, behind them
    for (const [ca, cv] of outer) g.box(ca, cv, -0.06, BRICK_L, BRICK_H, 0.075, [0.36, 0.34, 0.31].map(q => q * 0.6));
    let zIn;
    if (cavity) {
      // the cavity and the insulation in it (mineral wool, yellow, singed), patchy where it's been blown out
      for (const [ca, cv, h] of outer) if (h > 0.22) g.box(ca + (h - 0.5) * 0.03, cv, -0.135, BRICK_L + 0.03, BRICK_H + 0.012, 0.07, [0.62, 0.5, 0.22].map(q => q * (0.22 + h * 0.3)));
      // the inner leaf: breeze block, its own courses, the hole in it a little smaller
      leaf(0.44, 0.215, 0.11, 3.1, -0.17, 0.1, h => BLOCK.map(q => q * (0.28 + h * 0.25)));
      zIn = -0.27;
    } else {
      // an old solid wall: a second leaf of brick, laid half a brick along
      leaf(BRICK_L, BRICK_H, BRICK_L * 0.25, 5.7, -0.1, 0.11, (h, ca, cv) => brick0.map(q => q * (0.6 + h * 0.3) * sootAt(cv, h) * 1.3));
      zIn = -0.21;
    }
    // ---- the rooms: each storey the hole opens on
    const Dv = Math.max(1.2, Math.min(4.4, (b.dIn || 4) - 0.25)), Wr = hw * 1.35 + 0.8, top = y0 + hh;
    const storeys = [];
    for (let k = 0; k * fh < wallTop - 0.3; k++) { const a = k * fh, c = Math.min(wallTop - 0.1, (k + 1) * fh); if (c > y0 + 0.1 && a < top - 0.1) storeys.push([a, c, k]); }
    const gi = new Geo();
    for (const [yF, yTop, k] of storeys) this.blastRoom(gi, b, yF + (k ? 0.02 : 0.03), yTop - (yTop < wallTop - 0.15 ? 0.24 : 0.02), Wr, Dv, zIn, k);
    // the floor between two of them, broken off across the hole: boards, joists snapped and sticking out, the ceiling
    // under it hanging in tatters
    for (let i = 1; i < storeys.length; i++) {
      const ys = storeys[i][0];
      for (let a = -Wr + 0.2, j = 0; a < Wr; a += 0.4, j++) {
        const h = R(j, i, 9.1), inH = Math.abs(a) < hw * 1.05;
        const back = inH ? 0.25 + h * 0.8 : 0;     // (how far the boards have gone back from the wall)
        gi.box(a + 0.2, ys - 0.11, zIn - Dv / 2 - back / 2 + 0.05, 0.05, 0.2, Dv - back, [0.3, 0.21, 0.13].map(q => q * (inH ? 0.45 : 0.8)));   // a joist
        if (inH && h > 0.35) gi.box(a + 0.2 + (h - 0.6) * 0.1, ys - 0.11 - (h - 0.5) * 0.15, zIn - back + 0.35 * h, 0.05, 0.18, 0.7 * h, [0.22, 0.15, 0.09], 0, (h - 0.5) * 0.7);   // snapped, pointing out
        gi.box(a, ys + 0.01, zIn - Dv / 2 - back / 2 + 0.05, 0.4, 0.025, Dv - back, [0.33, 0.24, 0.15].map(q => q * (inH ? 0.35 : 0.7)));   // the boards
        gi.box(a, ys - 0.23, zIn - Dv / 2 - back / 2 - 0.1, 0.4, 0.012, Dv - back - 0.2, PLASTER.map(q => q * 0.3));   // the ceiling below
        if (inH && h < 0.45) gi.box(a + 0.1, ys - 0.45, zIn - back - 0.2, 0.35, 0.012, 0.6, PLASTER.map(q => q * 0.25), 0.2, 0.9 + h);   // a sheet of it hanging down
      }
    }
    // ---- outside: what came out of the wall lies at its foot, and dust over the ground round it
    const nH = 70, reach = 3.2, gy = -y0 * 0;
    for (let k = 0; k < nH; k++) {
      const a = rnd(-hw * 1.4, hw * 1.4), d = reach * Math.pow(Math.random(), 1.7), sz = rnd(0.06, 0.24), pile = Math.max(0, 1 - d / reach) * (1 - Math.abs(a) / (hw * 1.5));
      const whole = Math.random() < 0.45, col = Math.random() < 0.7 ? brick0.map(q => q * (Math.random() < 0.35 ? 0.45 : rnd(0.8, 1.1))) : Math.random() < 0.6 ? BLOCK : PLASTER;
      g.box(a, gy + sz * 0.25 + pile * rnd(0, 0.3), d + 0.08, whole ? 0.215 : sz * rnd(1, 1.7), whole ? 0.065 : sz * rnd(0.45, 0.8), whole ? 0.1 : sz, col, rnd(0, 3.1), rnd(-0.4, 0.4));
    }
    this.place(b, g, clipRoom(gi, b));
  }
  // one room behind the hole: floor yF, ceiling yC, half width Wr, depth Dv (back from the wall's inside face z0)
  blastRoom(g, b, yF, yC, Wr, Dv, z0, storey) {
    const s = b.s + storey * 0.37, R = k => cellHash(k, storey, s * 11.1), hw = b.hw, y0 = b.y0 || 0;
    const z1 = z0 - Dv, H = yC - yF;
    const paper = PAPER[Math.floor(R(1) * PAPER.length)], floorC = FLOOR[Math.floor(R(2) * FLOOR.length)];
    // dim inside, darker into the corners and up towards the ceiling, the soot thickest up there and near the hole
    const lightAt = p => {
      const dWall = Math.min(Wr - Math.abs(p[0]), yC - p[1], p[1] - yF + 0.5, p[2] - z1 + 0.3);
      const ao = 0.55 + 0.45 * Math.min(1, Math.max(0, dWall) / 0.7);
      const deep = 1 - 0.45 * Math.min(1, (z0 - p[2]) / Math.max(Dv, 1));
      const sootUp = 1 - 0.62 * Math.min(1, Math.max(0, (p[1] - yF) / H) ** 0.8);
      const nearHole = 1 - 0.5 * Math.max(0, 1 - Math.hypot(p[0] / (hw + 1.2), (p[1] - y0 - b.hh / 2) / (b.hh + 1)));
      return 0.42 * ao * deep * sootUp * nearHole;
    };
    const walls = (base) => p => base.map(q => q * lightAt(p));
    // back wall (a doorway out of the room in it), side walls, ceiling
    const dA = (R(3) - 0.5) * Math.max(0, Wr * 2 - 1.6), dW = 0.45, dH = Math.min(2.0, H - 0.1);
    g.panel([-Wr, yF, z1], [dA - dW + Wr, 0, 0], [0, H, 0], 3, 4, walls(paper));
    g.panel([dA + dW, yF, z1], [Wr - dA - dW, 0, 0], [0, H, 0], 3, 4, walls(paper));
    g.panel([dA - dW, yF + dH, z1], [dW * 2, 0, 0], [0, H - dH, 0], 1, 1, walls(paper));
    // (the doorway: the hall beyond it dark, its lining and architrave)
    g.quad([dA - dW, yF, z1 - 1.2], [dA + dW, yF, z1 - 1.2], [dA + dW, yF + dH, z1 - 1.2], [dA - dW, yF + dH, z1 - 1.2], [0.02, 0.018, 0.016]);
    g.quad([dA - dW, yF, z1], [dA - dW, yF, z1 - 1.2], [dA - dW, yF + dH, z1 - 1.2], [dA - dW, yF + dH, z1], paper.map(q => q * 0.12));
    g.quad([dA + dW, yF, z1 - 1.2], [dA + dW, yF, z1], [dA + dW, yF + dH, z1], [dA + dW, yF + dH, z1 - 1.2], paper.map(q => q * 0.12));
    g.quad([dA - dW, yF + 0.01, z1], [dA + dW, yF + 0.01, z1], [dA + dW, yF + 0.01, z1 - 1.2], [dA - dW, yF + 0.01, z1 - 1.2], floorC.map(q => q * 0.15));
    for (const sx of [-1, 1]) g.box(dA + sx * (dW + 0.035), yF + dH / 2, z1 + 0.012, 0.07, dH, 0.025, [0.5, 0.48, 0.44].map(q => q * 0.45));
    g.box(dA, yF + dH + 0.035, z1 + 0.012, dW * 2 + 0.14, 0.07, 0.025, [0.5, 0.48, 0.44].map(q => q * 0.45));
    g.panel([-Wr, yF, z0], [0, 0, -Dv], [0, H, 0], 4, 4, walls(paper.map(q => q * 0.85)));
    g.panel([Wr, yF, z1], [0, 0, Dv], [0, H, 0], 4, 4, walls(paper.map(q => q * 0.85)));
    g.panel([-Wr, yC, z1], [Wr * 2, 0, 0], [0, 0, Dv], 4, 3, walls(PLASTER.map(q => q * 0.7)));
    // the inside face of the front wall, either side of and above / below the hole (the hole cut out of it in plaster)
    const fw = p => paper.map(q => q * lightAt(p) * 0.9);
    for (let y = yF; y < yC - 0.01; y += 0.215) for (let a = -Wr; a < Wr - 0.01; a += 0.22) {
      const y1 = Math.min(yC, y + 0.215), a1 = Math.min(Wr, a + 0.22), ym = (y + y1) / 2, am = (a + a1) / 2;
      if (inBreach(b, am, ym) || inBreach(b, am * 0.9, ym) || (b.kind === 2 && blastIn(b, am * 0.92, ym - y0, 0.02))) continue;
      const P = [[a1, y, z0 - 0.005], [a, y, z0 - 0.005], [a, y1, z0 - 0.005], [a1, y1, z0 - 0.005]];
      g.quadC(P[0], P[1], P[2], P[3], fw(P[0]), fw(P[1]), fw(P[2]), fw(P[3]));
    }
    // floorboards along the room, charred towards the hole, a few gone
    for (let a = -Wr, j = 0; a < Wr - 0.01; a += 0.15, j++) {
      const h = R(20 + j), near = Math.max(0, 1 - Math.abs(a) / (hw + 0.6)), a1 = Math.min(Wr, a + 0.145);
      if (storey && near > 0.3 && h < 0.3) continue;
      const k = (0.75 + h * 0.35) * (1 - near * 0.65), c = floorC.map(q => q * k);
      const P = [[a, yF, z0], [a1, yF, z0], [a1, yF, z1], [a, yF, z1]];
      g.quadC(P[0], P[1], P[2], P[3], ...P.map(p => c.map(q => q * lightAt(p) * 1.4)));
    }
    if (yF > 0.5) g.quad([-Wr, yF - 0.03, z1], [Wr, yF - 0.03, z1], [Wr, yF - 0.03, z0], [-Wr, yF - 0.03, z0], [0.02, 0.018, 0.016]);
    // skirting
    g.box(0, yF + 0.06, z1 + 0.012, Wr * 2, 0.12, 0.02, [0.8, 0.79, 0.75].map(q => q * 0.35));
    // the ceiling down by the wall, the joists showing over it; a sheet of plasterboard hanging; the light on its flex
    if (H > 1.8) {
      for (let k = -3; k <= 3; k++) g.box(k * 0.4 + (R(30 + k) - 0.5) * 0.06, yC + 0.02, z0 - 0.7, 0.05, 0.16, 1.4, [0.26, 0.18, 0.11].map(q => q * 0.5));
      g.quad([-hw - 0.3, yC + 0.1, z0 - 1.4], [hw + 0.3, yC + 0.1, z0 - 1.4], [hw + 0.3, yC + 0.1, z0], [-hw - 0.3, yC + 0.1, z0], [0.03, 0.025, 0.02]);
      g.box((R(4) - 0.5) * hw, yC - 0.4, z0 - 1.2, 0.9, 0.012, 0.8, PLASTER.map(q => q * 0.22), R(5) - 0.5, 0.75 + R(6) * 0.4);
      const lx = (R(7) - 0.5) * Wr * 0.6, lz = z0 - Dv * 0.55;
      g.box(lx, yC - 0.3, lz, 0.012, 0.6, 0.012, [0.05, 0.05, 0.05]); g.box(lx, yC - 0.63, lz, 0.07, 0.09, 0.07, [0.2, 0.18, 0.15]);
    }
    // the furniture, burnt: a sofa (seat, back, arms) on its side or still standing, a cabinet, a chair over
    const fx = (R(8) - 0.5) * Wr, fz = z1 + 0.55, so = SOFA[Math.floor(R(9) * SOFA.length)].map(q => q * 0.14), tip = R(10) > 0.6 ? 0.5 : 0;
    g.box(fx, yF + 0.22, fz, 1.7, 0.44, 0.8, so, 0, tip); g.box(fx, yF + 0.55, fz - 0.33, 1.7, 0.5, 0.18, so.map(q => q * 0.8), 0, tip);
    for (const sx of [-1, 1]) g.box(fx + sx * 0.8, yF + 0.35, fz, 0.16, 0.6, 0.8, so.map(q => q * 0.9), 0, tip);
    g.box(Wr - 0.3, yF + 0.42, z1 + 0.3, 0.55, 0.84, 0.45, [0.25, 0.17, 0.1].map(q => q * 0.4));
    const cx = -Wr + 0.6 + R(11) * 0.6, cz = z0 - 0.9 - R(12) * 0.8;
    g.box(cx, yF + 0.22, cz, 0.45, 0.06, 0.45, [0.3, 0.2, 0.12].map(q => q * 0.45), R(13) * 3, 1.3);
    // a picture on the back wall, knocked askew
    g.box((R(14) - 0.5) * Wr, yF + 1.55, z1 + 0.03, 0.55, 0.4, 0.03, [0.12, 0.1, 0.08], 0, 0);
    // rubble blown in across the floor, thickest inside the hole
    for (let k = 0; k < 34; k++) {
      const h = R(40 + k), h2 = R(80 + k), a = (h - 0.5) * 2 * (hw + 0.5), z = z0 - 0.1 - Math.pow(h2, 1.6) * Math.min(Dv - 0.3, 2.6), sz = 0.06 + h * h2 * 0.2;
      g.box(a, yF + sz * 0.3, z, sz * 1.5, sz * 0.6, sz, h2 < 0.6 ? BRICK[k % 3].map(q => q * 0.55) : h2 < 0.85 ? BLOCK.map(q => q * 0.5) : PLASTER.map(q => q * 0.45), h * 3, (h2 - 0.5) * 0.8);
    }
  }
  drop(b, keepDoor = false) {
    if (b.mesh) { b.mesh.removeFromParent(); b.mesh.geometry.dispose(); for (const c of b.mesh.children) c.geometry?.dispose(); b.mesh = null; }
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
      U.bdA[i].value.set(b.cx, b.by + (b.y0 || 0), b.cz, b.hw);
      U.bdB[i].value.set(b.nx, b.nz, b.hh, b.s);
      // (kind: 0 a car's low hole, 1 one it went through, 2 a blast's round hole up the wall, 3 a blast's down to the ground)
      U.bdC[i].value.set(b.door ? b.door.al : 0, b.door ? b.door.hw : 0, b.door ? b.door.h : 0, b.kind === 2 ? 2 : b.kind === 3 ? 3 : b.through ? 1 : 0);
      if (b.mesh) b.mesh.visible = true;
    }
    U.bdN.value = N;
  }
  update(dt = 1 / 60) {
    this.updateFires(dt);
    if (!this.list.length) return;
    if ((this._k = (this._k || 0) + 1) % 20 === 0) this.slots();
    // a blasted room burns for a while, its smoke pouring out of the hole
    const F = this.G.fireFx; if (!F) return;
    for (const b of this.list) {
      if (!(b.fire > 0)) continue;
      b.fire -= dt;
      const y0h = b.y0 || 0, yF = b.kind === 2 ? Math.min(Math.floor((y0h + b.hh * 0.5) / b.fh) * b.fh, y0h - 0.25) : 0, d = Math.min(1.4, Math.max(0.6, b.dIn * 0.35));
      const src = b._src || (b._src = {});
      Object.assign(src, { x: b.cx - b.nx * d, y: b.by + yF + 0.05, z: b.cz - b.nz * d, heading: Math.atan2(b.tz, b.tx), hx: b.hw * 0.7, hz: 0.5, h: 1.1,
        heat: Math.min(1, b.fire / 8) * 0.85, smoke: Math.min(1, b.fire / 6) });
      F.burn(src, dt);
    }
  }
}

// (v1.2.3) A building on fire. It starts where the rocket went in and spreads: along each floor from window to
// window, faster upwards than down; a floor well alight lights the one above it, and once the top floor is going the
// roof catches, flames through it and a column of black smoke. Each window that's caught glows orange from inside,
// then flames pour out of it and lick up the wall; after a couple of minutes of that a window burns down to smoke.
// The wall soots black over it (materials.js, U.bFire), a building that's well alight sets the one beside it going,
// and the fire brigade are called (emergency.js: the jet on the worst window, knocking it down).
const FIRE_STEP = 2.6;
class BuildingFire {
  constructor(P, s, n, base, wallTop, fh, top) {
    Object.assign(this, { P, s, n, base, wallTop, fh, top, t: 0, spots: [], roof: null, char: 0, ef: null, spreadT: 4 });
    let cx = 0, cz = 0, a = 0;
    for (let i = 0; i < n; i++) { cx += P[(s + i) * 2]; cz += P[(s + i) * 2 + 1]; }
    cx /= n; cz /= n; let r = 0;
    for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(P[(s + i) * 2] - cx, P[(s + i) * 2 + 1] - cz));
    Object.assign(this, { cx, cz, r });
    const floors = Math.max(1, Math.round(wallTop / fh));
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ax = P[(s + j) * 2], az = P[(s + j) * 2 + 1], bx = P[(s + i) * 2], bz = P[(s + i) * 2 + 1], L = Math.hypot(bx - ax, bz - az);
      if (L < 1.8) continue;
      let nx = (bz - az) / L, nz = -(bx - ax) / L;
      if (inRing(P, s, n, (ax + bx) / 2 + nx * 0.3, (az + bz) / 2 + nz * 0.3)) { nx = -nx; nz = -nz; }
      const m = Math.max(1, Math.round(L / FIRE_STEP));
      for (let k = 0; k < m; k++) {
        const f = (k + 0.5) / m, x = ax + (bx - ax) * f, z = az + (bz - az) * f;
        for (let fl = 0; fl < floors; fl++) this.spots.push({ x, z, nx, nz, fl, y: base + fl * fh + Math.min(0.9, fh * 0.33), heat: 0, burnt: 0, life: 70 + Math.random() * 70, src: {} });
      }
    }
    if (this.spots.length > 60) { this.spots.sort(() => Math.random() - 0.5); this.spots.length = 60; }
  }
  // catch at the window nearest (x, y, z)
  light(x, y, z, k = 0.35) {
    let best = null, bd = 1e9;
    for (const p of this.spots) { if (p.burnt > 0.9) continue; const d = Math.hypot(p.x - x, p.z - z) + Math.abs(p.y - y) * 0.8; if (d < bd) { bd = d; best = p; } }
    if (best) best.heat = Math.max(best.heat, k);
    return best;
  }
}
// the wall of the outline P (s, n) nearest (x, z): its ends, its length, its outward normal and the wall's own frame
// (breachShape.js), how far along it (x, z) is, its distance, and how deep the building is behind a point on it
// (minL: walls shorter than that — a bay's sides, a porch's — are passed over for the next nearest)
function edgeFrame(Q, s0, n, x, z, minL = 1.4) {
  let bj = -1, bd = 1e9;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const ax = Q[(s0 + j) * 2], az = Q[(s0 + j) * 2 + 1], ex = Q[(s0 + i) * 2] - ax, ez = Q[(s0 + i) * 2 + 1] - az, L2 = ex * ex + ez * ez || 1;
    if (L2 < minL * minL) continue;
    let t = ((x - ax) * ex + (z - az) * ez) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const d = Math.hypot(ax + ex * t - x, az + ez * t - z); if (d < bd) { bd = d; bj = j; }
  }
  if (bj < 0) return null;
  const ax = Q[(s0 + bj) * 2], az = Q[(s0 + bj) * 2 + 1], bx = Q[(s0 + (bj + 1) % n) * 2], bz = Q[(s0 + (bj + 1) % n) * 2 + 1];
  const EL = Math.hypot(bx - ax, bz - az); if (EL < 1.4) return null;
  let wnx = (bz - az) / EL, wnz = -(bx - ax) / EL;
  if (inRing(Q, s0, n, (ax + bx) / 2 + wnx * 0.3, (az + bz) / 2 + wnz * 0.3)) { wnx = -wnx; wnz = -wnz; }
  const tx = wnz, tz = -wnx, tSign = Math.sign((bx - ax) * tx + (bz - az) * tz) || 1;
  const dIn = (cx, cz) => {
    let r0 = 30;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      if (j === bj) continue;
      const r = rayHit(cx - wnx * 0.05, cz - wnz * 0.05, -wnx, -wnz, Q[(s0 + j) * 2], Q[(s0 + j) * 2 + 1], Q[(s0 + i) * 2], Q[(s0 + i) * 2 + 1]); if (r != null) r0 = Math.min(r0, r);
    }
    return r0;
  };
  return { bj, ax, az, bx, bz, EL, wnx, wnz, tx, tz, lo: Math.min(0, tSign * EL), hi: Math.max(0, tSign * EL), al: (x - ax) * tx + (z - az) * tz, d: bd, dIn };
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
