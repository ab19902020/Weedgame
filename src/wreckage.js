// (v1.5.5) An aircraft coming down on the town. Where it hits the ground it's a fireball and a burning wreck; where it
// hits a building, the building pays:
//   - a house, a bungalow, a shop, a block of garages (a small building: under BIG_AREA of floor and BIG_TOP high) is
//     flattened: the building's cut away whole (materials.js razeCut, U.rz*), it's a heap of brick, block, timber and
//     roof slates burning where it stood, the dust rolling out, and you can walk over it (tiles.js skips it);
//   - anything bigger (a block of flats, an office, a hotel) has a massive hole blown in it where the aircraft went
//     in (buildingDamage.js blast, again and again round the point of impact: up to some 7 m across and two storeys
//     high), every window along that front blown in and the floors behind alight.
// A flattened building stands again (the site cleared and rebuilt) once you're well away from it.
import * as THREE from 'three/webgpu';
import { U } from './env.js';
import { pointInRing } from './tiles.js';

export const BIG_AREA = 260, BIG_TOP = 13;
const MAX = 2, PILE_N = 140, CLEAR_AT = 900;
const rnd = (a, b) => a + Math.random() * (b - a);
const COLS = [[0.45, 0.2, 0.13], [0.52, 0.27, 0.17], [0.36, 0.17, 0.11], [0.62, 0.6, 0.56], [0.72, 0.7, 0.66], [0.3, 0.22, 0.15], [0.16, 0.15, 0.15], [0.08, 0.07, 0.07], [0.5, 0.36, 0.22]];

// the footprint's middle, axis (along its longest wall), half length and half width, and its floor area
export function footprint(P, s, n) {
  let best = 0, ax = 1, az = 0, area = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x0 = P[(s + i) * 2], z0 = P[(s + i) * 2 + 1], x1 = P[(s + j) * 2], z1 = P[(s + j) * 2 + 1];
    const L = Math.hypot(x1 - x0, z1 - z0); if (L > best) { best = L; ax = (x1 - x0) / L; az = (z1 - z0) / L; }
    area += x0 * z1 - x1 * z0;
  }
  let lo = [1e9, 1e9], hi = [-1e9, -1e9];
  for (let i = 0; i < n; i++) {
    const x = P[(s + i) * 2], z = P[(s + i) * 2 + 1], a = x * ax + z * az, b = -x * az + z * ax;
    lo = [Math.min(lo[0], a), Math.min(lo[1], b)]; hi = [Math.max(hi[0], a), Math.max(hi[1], b)];
  }
  const ma = (lo[0] + hi[0]) / 2, mb = (lo[1] + hi[1]) / 2;
  return { cx: ma * ax - mb * az, cz: ma * az + mb * ax, ax, az, hx: (hi[0] - lo[0]) / 2, hz: (hi[1] - lo[1]) / 2, area: Math.abs(area) / 2 };
}
// small enough to come down altogether
export const flattens = (f, top, base) => f.area < BIG_AREA && top - base < BIG_TOP;

export class Wreckage {
  constructor(G) {
    this.G = G; this.razed = []; this.fires = []; this.geo = null; this.mat = null;
    G.tiles.razed = new WeakMap();   // (tiles.js buildingsNear: the footprints that aren't there any more)
  }
  // an aircraft hitting at (x, y, z), going v, size k (1 a light plane, 1.4 the helicopter, 1.8 the jet)
  crash(x, y, z, v, k = 1) {
    const G = this.G, T = G.tiles;
    G.fireFx?.explosion?.(x, y + 1, z, 1.6 * k, 'fuel');
    setTimeout(() => G.fireFx?.explosion?.(x + rnd(-3, 3), y + 2, z + rnd(-3, 3), 0.8 * k, 'pop'), 450);
    G.audio?.explosion?.(x, y, z, 1);
    G.breakables?.debris?.burst?.('chunk', Math.round(20 * k), x, y + 1, z, v.x * 0.3, 6, v.z * 0.3, 6, [0.2, 0.2, 0.22]);
    G.breakables?.debris?.burst?.('plastic', Math.round(16 * k), x, y + 1, z, v.x * 0.3, 7, v.z * 0.3, 7, [0.75, 0.75, 0.78]);
    // the wreck burns on where it came down
    const gy = T.ground?.(x, z, y + 2) ?? y;
    this.fires.push({ x, y: gy, z, heading: 0, hx: 2.2 * k, hz: 2.2 * k, h: 3.2 * k, heat: 1.2, smoke: 1, dark: 0.04, embers: 1, light: 2.2, t: 0, life: 45 });
    // what it hit
    let hit = null;
    T.buildingsNear?.(x, z, 14, (P, s, n, top, base, meta, bi) => {
      if (n < 3 || y > top + 3 || !meta) return;
      const inside = pointInRing(P, s, n, x, z), f = footprint(P, s, n);
      // (the one it's inside first; otherwise the nearest, by how far outside its box the point is)
      const dx = x - f.cx, dz = z - f.cz, ox = Math.max(0, Math.abs(dx * f.ax + dz * f.az) - f.hx), oz = Math.max(0, Math.abs(-dx * f.az + dz * f.ax) - f.hz);
      const d = inside ? -1 : Math.hypot(ox, oz);
      if (d < 6 && (!hit || d < hit.d)) hit = { P, s, n, top, base, f, d, inside };
    });
    if (!hit) return null;
    if (flattens(hit.f, hit.top, hit.base)) { this.raze(hit, k); return 'flattened'; }
    this.hole(hit, x, y, z, k); return 'hole';
  }
  // a big building: a massive hole where it went in (blast after blast round the point of impact, each opening it up)
  hole(h, x, y, z, k) {
    const BD = this.G.buildingDamage; if (!BD) return;
    const f = h.f, hy = Math.max(h.base + 1.5, Math.min(h.top - 2, y));
    // (on the wall nearest the point of impact)
    const pts = [[0, 0], [1.6, 0], [-1.6, 0], [0, 2.4], [2.6, 1.2], [-2.6, 1.2], [0, -1.4]];
    for (const [a, b] of pts) BD.blast(x - f.az * a, hy + b, z + f.ax * a, 2.4 * Math.min(1.3, k));
  }
  // a small building: down it comes
  raze(h, k) {
    const G = this.G, T = G.tiles, f = h.f, ht = h.top - h.base;
    let set = T.razed.get(h.P); if (!set) T.razed.set(h.P, set = new Set()); set.add(h.s);
    // (a building can be more than one footprint: a back extension, a porch, a garage on the side; every one inside
    // the flattened area goes with it)
    const extra = [];
    T.buildingsNear(f.cx, f.cz, Math.max(f.hx, f.hz) + 2, (P, s, n, top) => {
      if (n < 3 || top > h.top + 1.5) return;
      let mx = 0, mz = 0; for (let i = 0; i < n; i++) { mx += P[(s + i) * 2]; mz += P[(s + i) * 2 + 1]; } mx /= n; mz /= n;
      const dx = mx - f.cx, dz = mz - f.cz;
      if (Math.abs(dx * f.ax + dz * f.az) < f.hx + 0.3 && Math.abs(-dx * f.az + dz * f.ax) < f.hz + 0.3) extra.push([P, s]);
    });
    for (const [P, s] of extra) { let q = T.razed.get(P); if (!q) T.razed.set(P, q = new Set()); q.add(s); }
    const R = { P: h.P, s: h.s, extra, f, base: h.base, top: h.top, pile: this.pile(f, h.base, ht), t: 0 };
    this.razed.push(R);
    while (this.razed.length > 6) this.clear(this.razed.shift());
    // the dust: it comes down in a cloud that rolls out over the street, the brick and the timber thrown out
    const D = G.breakables?.debris;
    for (let i = 0; i < 14; i++) {
      const a = rnd(-f.hx, f.hx), b = rnd(-f.hz, f.hz), px = f.cx + f.ax * a - f.az * b, pz = f.cz + f.az * a + f.ax * b;
      G.fireFx?.puff?.(px, h.base + rnd(0.5, ht), pz, rnd(-3, 3), rnd(0.5, 2.5), rnd(-3, 3), rnd(6, 10), rnd(2, 3.5), rnd(7, 11), 0.55, 0, 0.8, rnd(0, 0.6), 0.45);
    }
    if (D) for (let i = 0; i < 6; i++) {
      const a = rnd(-f.hx, f.hx), b = rnd(-f.hz, f.hz), px = f.cx + f.ax * a - f.az * b, pz = f.cz + f.az * a + f.ax * b;
      D.burst('brick', 14, px, h.base + rnd(1, ht), pz, rnd(-6, 6), rnd(2, 8), rnd(-6, 6), 2, COLS[i % 3]);
      D.burst('splinter', 8, px, h.base + rnd(1, ht), pz, rnd(-5, 5), rnd(3, 8), rnd(-5, 5), 3, [0.35, 0.25, 0.16]);
      D.burst('glass', 10, px, h.base + rnd(1, ht), pz, rnd(-6, 6), rnd(2, 5), rnd(-6, 6), 3);
    }
    G.breakables?.sound?.('brick', f.cx, f.cz, 1); G.breakables?.sound?.('glass', f.cx, f.cz, 1);
    G.haptics?.rumble?.(0.8, 0.9, 600);
    // and it burns: two fires in the rubble
    for (const o of [-0.4, 0.4]) this.fires.push({ x: f.cx + f.ax * f.hx * o, y: h.base + 0.6, z: f.cz + f.az * f.hx * o, heading: Math.atan2(f.az, f.ax), hx: f.hx * 0.35, hz: f.hz * 0.55, h: 3 * Math.min(1.4, k), heat: 1, smoke: 1, dark: 0.05, embers: 1, light: 1.6, t: 0, life: 60 });
    this.G.events?.emit?.('buildingBreach', { x: f.cx, z: f.cz, speed: 40, through: true, blast: true, player: false });
    this.slots();
    return R;
  }
  // the heap of rubble: brick, block, broken timbers and slates, piled highest in the middle, a few walls' stumps
  pile(f, base, ht) {
    if (!this.geo) { this.geo = new THREE.BoxGeometry(1, 1, 1); this.mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0 }); }
    const m = new THREE.InstancedMesh(this.geo, this.mat, PILE_N), o = new THREE.Object3D(), c = new THREE.Color();
    const hgt = Math.min(3.2, 0.9 + ht * 0.22), yaw = Math.atan2(f.az, f.ax), T = this.G.tiles;
    for (let i = 0; i < PILE_N; i++) {
      const wall = i < 24, u = wall ? (i % 2 ? 1 : -1) * rnd(0.85, 1) : rnd(-1, 1), w = wall ? rnd(-1, 1) : rnd(-1, 1);
      const [a, b] = i % 4 < 2 ? [u * f.hx, w * f.hz] : [w * f.hx, u * f.hz];
      const x = f.cx + f.ax * a - f.az * b, z = f.cz + f.az * a + f.ax * b, g = T.ground?.(x, z, base + 4) ?? base;
      const r = 1 - Math.max(Math.abs(a) / Math.max(1, f.hx), Math.abs(b) / Math.max(1, f.hz)) * 0.8;
      const beam = !wall && i % 7 === 0, slate = !wall && i % 5 === 0;
      const sx = wall ? rnd(1.2, 2.6) : beam ? rnd(2.5, 4.5) : slate ? rnd(0.8, 1.6) : rnd(0.5, 1.5);
      const sy = wall ? rnd(0.5, 1.6) : beam ? 0.18 : slate ? 0.06 : rnd(0.3, 0.9), sz = wall ? 0.3 : beam ? 0.18 : slate ? rnd(0.6, 1.2) : rnd(0.4, 1.2);
      o.position.set(x, g + (wall ? sy / 2 : rnd(0, hgt * r)), z);
      o.rotation.set(wall ? rnd(-0.15, 0.15) : rnd(-0.7, 0.7), -yaw + (wall ? (i % 4 < 2 ? 0 : Math.PI / 2) : rnd(0, Math.PI)), wall ? rnd(-0.12, 0.12) : rnd(-0.7, 0.7));
      o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      const col = beam ? [0.3, 0.2, 0.12] : slate ? [0.17, 0.17, 0.19] : COLS[i % COLS.length], dk = rnd(0.55, 1);
      m.setColorAt(i, c.setRGB(col[0] * dk, col[1] * dk, col[2] * dk));
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    this.G.scene.add(m);
    return m;
  }
  clear(R) {
    this.G.tiles.razed.get(R.P)?.delete(R.s);
    for (const [P, s] of R.extra || []) this.G.tiles.razed.get(P)?.delete(s);
    for (const s of R.sites || []) s.razed = s.gutted = false;   // (v1.7.21: a house rocketed flat: its door back: houseBlast.js)
    if (R.pile) { this.G.scene.remove(R.pile); R.pile.dispose(); }
    this.slots();
  }
  // the two flattened buildings nearest the camera, cut away in the building shader
  slots() {
    const cam = this.G.camera.position;
    const L = this.razed.slice().sort((a, b) => Math.hypot(a.f.cx - cam.x, a.f.cz - cam.z) - Math.hypot(b.f.cx - cam.x, b.f.cz - cam.z));
    for (let i = 0; i < MAX; i++) {
      const R = L[i];
      if (!R) { U.rzB[i].value.set(0, 0, 0, 0); continue; }
      U.rzA[i].value.set(R.f.cx, R.f.cz, R.f.ax, R.f.az); U.rzB[i].value.set(R.f.hx + 0.12, R.f.hz + 0.12, R.top + 1, 1);
    }
  }
  update(dt) {
    if (!this.razed.length && !this.fires.length) return;
    const G = this.G, cam = G.camera.position;
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const F = this.fires[i]; F.t += dt;
      const k = 1 - Math.max(0, (F.t - F.life * 0.6) / (F.life * 0.4));
      if (k <= 0) { this.fires.splice(i, 1); continue; }
      F.heat = 1.1 * k; F.smoke = Math.max(0.3, k);
      if (Math.hypot(F.x - cam.x, F.z - cam.z) < 600) G.fireFx?.burn?.(F, dt);
    }
    let moved = false;
    for (let i = this.razed.length - 1; i >= 0; i--) {
      const R = this.razed[i]; R.t += dt;
      if (R.t > 20 && Math.hypot(R.f.cx - cam.x, R.f.cz - cam.z) > CLEAR_AT) { this.clear(R); this.razed.splice(i, 1); moved = true; }
    }
    if (this.razed.length > MAX && (this._st = (this._st || 0) + dt) > 1) { this._st = 0; moved = true; }
    if (moved) this.slots();
  }
}
