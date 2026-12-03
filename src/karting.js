// Karting (v0.98): Apex Karting's three indoor centres and its outdoor circuit, in the world where
// tools/world/place_karting.mjs found room for them (kartSites.js), with the layouts from kartTracks.js.
//
// Indoors (the UK's city karting halls: TeamSport Leeds, Birmingham and Crawley were the models) a big shed behind its
// car park: inside, a polished concrete floor, the track marked out between red-and-white barrier blocks, steel decks
// carrying it up ramps and over itself, LED strip lights under a trussed roof, a start gantry with its lights, and a
// timing screen. Outdoors (Buckmore Park, PF International) a kilometre of tarmac over the fields with kerbs, grass
// run-off and tyre walls, and a paddock with a clubhouse by the lane.
//
// The physics sees the halls through three hooks: decks (the floor, the ramps and bridges: tiles.extraDecks, so the
// karts drive up and over and the one below passes under), walls (the barriers: carPhysics gather), and the surface
// (polished concrete grips less than tarmac; off the outdoor track it's grass). Races are the town's races (racing.js)
// with the venue's line, a grid of eight karts in different liveries, no nitro and no closed streets. You get in at the
// door (G or D-pad down, or Race karts on the map); when it's over you're back outside by your car.
import * as THREE from 'three/webgpu';
import { KART_TRACKS, sampleTrack, gridSlots, radiusAt } from './kartTracks.js';
import { KART_SITES, kartLocal } from './kartSites.js';
import { KART_LIVERIES } from './kartModel.js';
import { prepare } from './racing.js';

export const KART_PRICE = { indoor: 25, outdoor: 35 };
export const KART_BRAND = 'APEX KARTING';
const WALL_T = 0.32;          // a barrier's half thickness for the physics
const BAR_OFF = 0.35;         // a barrier's centre beyond the track edge (indoors)
const OUT_RUNOFF = 5.5;       // outdoors: the tyre wall beyond the edge of the tarmac

// ------------------------------------------------------------------ geometry building
class Geo {
  constructor() { this.p = []; this.c = []; this.u = []; }
  tri(a, b, c, col, ua = [0, 0], ub = [0, 0], uc = [0, 0]) { this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.c.push(col.r, col.g, col.b); this.u.push(...ua, ...ub, ...uc); }
  // a quad a b c d (counter-clockwise seen from the front)
  quad(a, b, c, d, col, uv) { const U = uv || [[0, 0], [1, 0], [1, 1], [0, 1]]; this.tri(a, b, c, col, U[0], U[1], U[2]); this.tri(a, c, d, col, U[0], U[2], U[3]); }
  // an axis-aligned box (x0..x1, y0..y1, z0..z1)
  box(x0, y0, z0, x1, y1, z1, col, sides = 63) {
    const P = (x, y, z) => [x, y, z];
    if (sides & 1) this.quad(P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), col);   // top
    if (sides & 2) this.quad(P(x0, y0, z1), P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), col);   // bottom
    if (sides & 4) this.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), col);   // +z
    if (sides & 8) this.quad(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), col);   // -z
    if (sides & 16) this.quad(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), col);  // +x
    if (sides & 32) this.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), col);  // -x
  }
  // a box between two points on the ground plane (a beam, a post), w wide, from y0 to y1
  beam(ax, az, bx, bz, w, y0, y1, col) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, ux = dx / L * w / 2, uz = dz / L * w / 2, px = -uz, pz = ux;
    const c = [[ax + px, az + pz], [bx + px, bz + pz], [bx - px, bz - pz], [ax - px, az - pz]];
    this.quad([c[0][0], y1, c[0][1]], [c[1][0], y1, c[1][1]], [c[2][0], y1, c[2][1]], [c[3][0], y1, c[3][1]], col);
    for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], col); }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeVertexNormals(); return g;
  }
  mesh(mat, shadow = true) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
const C = h => new THREE.Color(h);
// (the generated quads face either way: every material is two-sided, lit from whichever side is seen)
const vmat = (o = {}) => new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, side: THREE.DoubleSide, ...o });
function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.userData.canvas = c; return t;
}
const hex = n => '#' + n.toString(16).padStart(6, '0');

// ------------------------------------------------------------------ a venue
export class KartVenue {
  constructor(G, id, site) {
    this.G = G; this.id = id; this.site = site; this.T = KART_TRACKS[id]; this.indoor = this.T.kind === 'indoor';
    const T = this.T, L = this.L = sampleTrack(T, 1);
    this.box = T.hall || T.area;
    this.dx = Math.cos(site.ang); this.dz = Math.sin(site.ang); this.nx = -this.dz; this.nz = this.dx;
    this.floorY = this.indoor ? site.yhi + 0.3 : 0;
    this.R = Math.hypot(this.box.W, this.box.D) / 2 + 60;
    this.name = T.name; this.price = this.indoor ? KART_PRICE.indoor : KART_PRICE.outdoor;
    // the samples in world coordinates
    const n = L.n; this.WX = new Float32Array(n); this.WZ = new Float32Array(n); this.WY = new Float32Array(n); this.WH = new Float32Array(n);
    for (let j = 0; j < n; j++) {
      const [x, z] = this.w(L.X[j], L.Z[j]); this.WX[j] = x; this.WZ[j] = z; this.WY[j] = this.floorY + L.Y[j];
      const c = Math.cos(L.H[j]), s = Math.sin(L.H[j]); this.WH[j] = Math.atan2(this.dz * c + this.nz * s, this.dx * c + this.nx * s);
    }
    // the door (indoors: the middle of the front, facing the road; outdoors: the paddock gate) and the car park
    const D = this.box.D;
    this.doorL = this.indoor ? [0, -D / 2 - 1.5] : [0, -D / 2 - 31];   // (outdoors: the clubhouse door, on the lane side)
    [this.doorX, this.doorZ] = this.w(...this.doorL);
    this.doorHeading = Math.atan2(-this.nz, -this.nx);   // (facing out, towards the road)
    this.parkL = this.indoor ? [-this.box.W / 2 + 10, -D / 2 - 9] : [-26, -D / 2 - 14];
    // samples hashed by 4 m cell, in local coordinates (surface, decks, the nearest point)
    this.cell = new Map();
    for (let j = 0; j < n; j++) { const k = this.key(L.X[j], L.Z[j]); let l = this.cell.get(k); if (!l) this.cell.set(k, l = []); l.push(j); }
    this.walls = [];          // [x1, z1, x2, z2, y] world, for the physics (built with the barriers)
    this.wallCell = new Map();
    this.buildWalls();
    this.built = null; this.terrainY = null;
  }
  key(lx, lz) { return Math.floor(lx / 4) * 4096 + Math.floor(lz / 4); }
  w(lx, lz) { const s = this.site; return [s.x + this.dx * lx + this.nx * lz, s.z + this.dz * lx + this.nz * lz]; }
  local(x, z) { return kartLocal(this, x, z); }
  get x() { return this.site.x; } get z() { return this.site.z; }
  // the track sample nearest local (a, b) at about height y above the floor (null if none within reach)
  nearest(a, b, y = null, reach = 1.5) {
    const L = this.L, ca = Math.floor(a / 4), cb = Math.floor(b / 4);
    let best = -1, bd = 1e9;
    for (let i = -reach; i <= reach; i++) for (let k = -reach; k <= reach; k++) {
      const l = this.cell.get((ca + i) * 4096 + cb + k); if (!l) continue;
      for (const j of l) {
        if (y != null && Math.abs(L.Y[j] - y) > 1.6) continue;
        const d = (L.X[j] - a) ** 2 + (L.Z[j] - b) ** 2; if (d < bd) { bd = d; best = j; }
      }
    }
    return best < 0 ? null : { j: best, d: Math.sqrt(bd) };
  }
  // the deck height at local (a, b) on sample j's segment if (a, b) is on the track's width there
  deckAt(j, a, b, pad) {
    const L = this.L, n = L.n, k = (j + 1) % n, p = (j - 1 + n) % n;
    for (const [i0, i1] of [[j, k], [p, j]]) {
      const vx = L.X[i1] - L.X[i0], vz = L.Z[i1] - L.Z[i0], l2 = vx * vx + vz * vz || 1, t = ((a - L.X[i0]) * vx + (b - L.Z[i0]) * vz) / l2;
      if (t < -0.05 || t > 1.05) continue;
      const tt = Math.max(0, Math.min(1, t)), d = Math.hypot(L.X[i0] + vx * tt - a, L.Z[i0] + vz * tt - b);
      if (d <= L.HW[i0] + pad) return L.Y[i0] + (L.Y[i1] - L.Y[i0]) * tt;
    }
    return null;
  }
  // tiles.extraDecks: the floor of the hall and the decks of the track over it (outdoors: the tarmac on the land)
  decks(x, z, out) {
    if (Math.abs(x - this.site.x) > this.R || Math.abs(z - this.site.z) > this.R) return;
    const [a, b] = this.local(x, z);
    if (this.indoor) {
      if (Math.abs(a) > this.box.W / 2 + 0.5 || Math.abs(b) > this.box.D / 2 + 0.5) return;
      out.push(this.floorY);
      const L = this.L, ca = Math.floor(a / 4), cb = Math.floor(b / 4), seen = this._seen || (this._seen = new Set()); seen.clear();
      for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) {
        const l = this.cell.get((ca + i) * 4096 + cb + k); if (!l) continue;
        for (const j of l) {
          if (L.Y[j] < 0.04 && L.Y[(j + 1) % L.n] < 0.04) continue;
          const y = this.deckAt(j, a, b, 0.45);
          if (y != null && y > 0.04) { const r = Math.round(y * 20); if (!seen.has(r)) { seen.add(r); out.push(this.floorY + y); } }
        }
      }
    } else if (this.terrainY) {
      const q = this.nearest(a, b, null, 1); if (!q || q.d > this.L.HW[q.j] + 1.2) return;
      const j = q.j, y = this.terrainY[j]; if (y != null) out.push(y + this.lateralY(j, a, b));
    }
  }
  // (outdoors) the tarmac's cross-fall: the ribbon follows the land across as well as along
  lateralY(j, a, b) { const S = this.slope; if (!S) return 0; const L = this.L, h = L.H[j], off = (a - L.X[j]) * -Math.sin(h) + (b - L.Z[j]) * Math.cos(h); return S[j] * Math.max(-L.HW[j] - 0.5, Math.min(L.HW[j] + 0.5, off)); }
  // ---------------------------------------------------------------- barriers (the physics' walls)
  // A barrier runs along each edge of the track, except where that would put it on another part of the track at the
  // same level (where two parts meet at a junction of the layout, or in a tight hairpin's mouth).
  barrierLines() {
    if (this._bl) return this._bl;
    const L = this.L, n = L.n, off = this.indoor ? BAR_OFF : OUT_RUNOFF, lines = [];
    for (const side of [1, -1]) {
      let cur = null;
      for (let j = 0; j <= n; j++) {
        const i = j % n, h = L.H[i], o = L.HW[i] + off, px = L.X[i] - Math.sin(h) * o * side, pz = L.Z[i] + Math.cos(h) * o * side;
        // clear of every other part of the track at this level (and of the track itself in a tight turn)
        let ok = true;
        const ca = Math.floor(px / 4), cb = Math.floor(pz / 4);
        for (let a = -2; a <= 2 && ok; a++) for (let b = -2; b <= 2 && ok; b++) {
          const l = this.cell.get((ca + a) * 4096 + cb + b); if (!l) continue;
          for (const k of l) {
            if (Math.abs(L.Y[k] - L.Y[i]) > 1.4) continue;
            const d = Math.hypot(L.X[k] - px, L.Z[k] - pz);
            if (d < L.HW[k] + 0.15) { ok = false; break; }
          }
        }
        // (and indoors, inside the hall's walls)
        if (this.indoor && (Math.abs(px) > this.box.W / 2 - 0.4 || Math.abs(pz) > this.box.D / 2 - 0.4)) ok = false;
        if (ok) { if (!cur) { cur = []; lines.push(cur); } cur.push([px, pz, L.Y[i], i]); }
        else cur = null;
      }
    }
    return (this._bl = lines.filter(l => l.length > 1));
  }
  buildWalls() {
    const lines = this.barrierLines();
    for (const l of lines) for (let k = 0; k + 1 < l.length; k++) {
      const [a1, b1, y1] = l[k], [a2, b2, y2] = l[k + 1], [x1, z1] = this.w(a1, b1), [x2, z2] = this.w(a2, b2);
      this.addWall(x1, z1, x2, z2, this.floorY + (y1 + y2) / 2);
    }
    // the hall's own walls (indoors), in case a kart gets over a barrier
    if (this.indoor) {
      const W = this.box.W / 2 - 0.15, D = this.box.D / 2 - 0.15, c = [[-W, -D], [W, -D], [W, D], [-W, D]];
      for (let i = 0; i < 4; i++) { const [x1, z1] = this.w(...c[i]), [x2, z2] = this.w(...c[(i + 1) % 4]); const L = Math.hypot(x2 - x1, z2 - z1), m = Math.ceil(L / 6);
        for (let k = 0; k < m; k++) this.addWall(x1 + (x2 - x1) * k / m, z1 + (z2 - z1) * k / m, x1 + (x2 - x1) * (k + 1) / m, z1 + (z2 - z1) * (k + 1) / m, this.floorY, 99); }
    }
  }
  addWall(x1, z1, x2, z2, y, tall = 1.4) {
    const P = new Float32Array([x1, z1, x2, z2]), w = { k: 'wall', P, s: 0, n: 2, T: WALL_T, y, tall };
    this.walls.push(w);
    const cx0 = Math.floor(Math.min(x1, x2) / 8), cx1 = Math.floor(Math.max(x1, x2) / 8), cz0 = Math.floor(Math.min(z1, z2) / 8), cz1 = Math.floor(Math.max(z1, z2) / 8);
    for (let a = cx0; a <= cx1; a++) for (let b = cz0; b <= cz1; b++) { const k = a * 65536 + b; let l = this.wallCell.get(k); if (!l) this.wallCell.set(k, l = []); l.push(w); }
  }
  // carPhysics gather: the barriers near a vehicle at its level
  gather(v, r, out) {
    if (Math.abs(v.x - this.site.x) > this.R || Math.abs(v.z - this.site.z) > this.R) return;
    const seen = this._ws || (this._ws = new Set()); seen.clear();
    for (let a = Math.floor((v.x - r) / 8); a <= Math.floor((v.x + r) / 8); a++) for (let b = Math.floor((v.z - r) / 8); b <= Math.floor((v.z + r) / 8); b++) {
      const l = this.wallCell.get(a * 65536 + b); if (!l) continue;
      for (const w of l) {
        if (seen.has(w)) continue; seen.add(w);
        const wy = this.indoor ? w.y : (this.terrainY ? null : null);
        if (wy != null && w.tall < 99 && (v.y < wy - 0.8 || v.y > wy + w.tall)) continue;
        out.push(w);
      }
    }
  }
  // carPhysics surface: grip and rolling resistance on this venue's ground (false if (v) isn't here)
  surface(v, ph) {
    if (Math.abs(v.x - this.site.x) > this.R || Math.abs(v.z - this.site.z) > this.R) return false;
    const [a, b] = this.local(v.x, v.z);
    if (this.indoor) {
      if (Math.abs(a) > this.box.W / 2 || Math.abs(b) > this.box.D / 2 || Math.abs(v.y - this.floorY) > 8) return false;
      const q = this.nearest(a, b, v.y - this.floorY), on = q && q.d < this.L.HW[q.j] + 0.2;
      // sealed, polished concrete: less bite than tarmac, so the karts slide (the tyres warm and it comes back a little)
      ph.surf = on ? 0.86 : 0.8; ph.crr = 0.016; ph.soft = false; ph.water = 0;
      return true;
    }
    const q = this.nearest(a, b, null, 2); if (!q || q.d > this.L.HW[q.j] + OUT_RUNOFF + 2) return false;
    const off = q.d - this.L.HW[q.j];
    const wet = this.G.world?.s?.wet || 0;
    if (off < 0.05) { ph.surf = 1.08 * (1 - wet * 0.3); ph.crr = 0.012; ph.soft = false; }
    else if (off < 0.9 && this.kerbAt?.[q.j]) { ph.surf = 0.95 * (1 - wet * 0.4); ph.crr = 0.02; ph.soft = false; }
    else { ph.surf = 0.5 * (1 - wet * 0.3); ph.crr = 0.07; ph.soft = true; }
    ph.water = 0;
    return true;
  }
  // ---------------------------------------------------------------- the race (racing.js)
  // the racing line every 4 m in world coordinates, eight checkpoints, the grid of eight
  race() {
    if (this._race) return this._race;
    const L = this.L, step = 4, m = Math.round(L.total / step), line = [];
    for (let k = 0; k < m; k++) {
      const j = (L.start + Math.round(k * step / L.ds)) % L.n;
      line.push([this.WX[j], this.terrainY ? this.terrainY[j] + 0.02 : this.WY[j], this.WZ[j], L.HW[j]]);
    }
    const slots = gridSlots(L, 8).map(([lx, lz, h, j]) => {
      const [x, z] = this.w(lx, lz), c = Math.cos(h), s = Math.sin(h);
      // (the slot's line index: how far behind the start, counted back round the line)
      const back = ((L.start - j) % L.n + L.n) % L.n, i = (m - Math.round(back * L.ds / step)) % m;
      return [x, z, Math.atan2(this.dz * c + this.nz * s, this.dx * c + this.nx * s), i];
    });
    const checkpoints = []; for (let k = 1; k <= 8; k++) checkpoints.push(Math.round(k * m / 8) % m);
    const laps = this.T.laps, prize = this.indoor ? 250 : 400;
    this._race = prepare({ id: 'kart-' + this.id, name: `${this.name} (karts)`, kind: 'circuit', loop: true, type: 'circuit', laps, line, checkpoints, grid: slots, start: 0, prize, kart: this, district: this.site.town });
    return this._race;
  }
}

// a flat mesh in the venue's group laid onto the land under it (a few cm over it), its height kept between lo and hi
function drape(v, mesh, lo, hi) {
  const G = v.G, p = mesh.geometry.attributes.position, m = new THREE.Matrix4().makeTranslation(mesh.position.x, mesh.position.y, mesh.position.z);
  const q = new THREE.Vector3();
  if (p.count < 50) { const g = mesh.geometry, n = 24; mesh.geometry = new THREE.PlaneGeometry(g.parameters.width, g.parameters.height, n, 8).rotateX(-Math.PI / 2); g.dispose(); return drape(v, mesh, lo, hi); }
  for (let i = 0; i < p.count; i++) {
    q.set(p.getX(i), 0, p.getZ(i)).applyMatrix4(m); const [x, z] = v.w(q.x, q.z);
    const y = G.tiles?.terrain?.(x, z) ?? lo; p.setY(i, Math.max(lo, Math.min(hi, y)) + 0.06 - mesh.position.y);
  }
  p.needsUpdate = true; mesh.geometry.computeVertexNormals();
}

// ------------------------------------------------------------------ the venues' meshes
function buildIndoor(v) {
  const G = v.G, T = v.T, L = v.L, n = L.n, W = T.hall.W, D = T.hall.D, H = T.hall.H, F = v.floorY, base = Math.min(v.site.ylo, F) - 0.6;
  const grp = new THREE.Group(); grp.position.set(v.site.x, 0, v.site.z); grp.rotation.y = -v.site.ang;
  const acc = C(T.accent), acc2 = C(T.accent2);
  // --- the floor: polished concrete, a little sheen, the infield painted darker
  const floorTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#3a3d42'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const a = 0.03 + Math.random() * 0.05; g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${a})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 2 + Math.random() * 6); }
    // tyre marks
    g.strokeStyle = 'rgba(10,10,12,0.25)'; g.lineWidth = 7; for (let i = 0; i < 14; i++) { g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.bezierCurveTo(x + 80, y + 20, x + 120, y + 90, x + 200 * Math.random(), y + 200); g.stroke(); }
  }, true);
  floorTex.repeat.set(W / 12, D / 12);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ map: floorTex, color: 0x9aa0a8, roughness: 0.28, metalness: 0.05 }));
  fl.position.y = F; fl.receiveShadow = true; grp.add(fl);
  // --- the track: a ribbon with white edge lines, and red-and-white kerbs on the inside of the tight corners
  const trk = new Geo(), lines = new Geo(), kerbs = new Geo(), deck = new Geo(), walls = new Geo(), led = new Geo(), posts = new Geo();
  const tc = C(0x2a2d33), white = C(0xf4f4f4), red = C(0xd8201c), steel = C(0x41464d), under = C(0x24262a);
  const edge = (j, o, y = null) => { const h = L.H[j]; return [L.X[j] - Math.sin(h) * o, (y ?? F + L.Y[j]) + 0.006, L.Z[j] + Math.cos(h) * o]; };
  const curv = new Float32Array(n); for (let j = 0; j < n; j++) { const a = (j - 3 + n) % n, b = (j + 3) % n; const d = Math.atan2(Math.sin(L.H[b] - L.H[a]), Math.cos(L.H[b] - L.H[a])); curv[j] = d; }
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n, hw = L.HW[j], hk = L.HW[k];
    trk.quad(edge(j, -hw + 0.12), edge(k, -hk + 0.12), edge(k, hk - 0.12), edge(j, hw - 0.12), tc);
    lines.quad(edge(j, -hw, F + L.Y[j] + 0.008), edge(k, -hk, F + L.Y[k] + 0.008), edge(k, -hk + 0.12, F + L.Y[k] + 0.008), edge(j, -hw + 0.12, F + L.Y[j] + 0.008), white);
    lines.quad(edge(j, hw - 0.12, F + L.Y[j] + 0.008), edge(k, hk - 0.12, F + L.Y[k] + 0.008), edge(k, hk, F + L.Y[k] + 0.008), edge(j, hw, F + L.Y[j] + 0.008), white);
    // kerbs: inside of a bend tighter than about 9 m, on the track's edge
    const r = radiusAt(L, j, 3);
    if (r < 9) {
      const inside = curv[j] > 0 ? 1 : -1, s = inside, o0 = s * (hw - 0.55), o1 = s * (hw + 0.05), o2 = s * (hk - 0.55), o3 = s * (hk + 0.05);
      const col = Math.floor(L.S[j] / 1.2) % 2 ? red : white, y0 = F + L.Y[j] + 0.03, y1 = F + L.Y[k] + 0.03;
      const A = edge(j, Math.min(o0, o1), y0), B = edge(k, Math.min(o2, o3), y1), Cc = edge(k, Math.max(o2, o3), y1), Dd = edge(j, Math.max(o0, o1), y0);
      kerbs.quad(A, B, Cc, Dd, col);
    }
  }
  // --- decks: steel slabs under the raised track, solid sides down to the floor where it's low, pillars where it's high
  const lowRun = j => L.Y[j] > 0.04;
  const clearOfFloorTrack = (a, b) => { const q = v.nearest(a, b, 0, 1); return !q || q.d > L.HW[q.j] + 0.9; };
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n; if (!lowRun(j) && !lowRun(k)) continue;
    const hw = L.HW[j] + 0.5, hk = L.HW[k] + 0.5, yj = F + L.Y[j], yk = F + L.Y[k];
    // underside
    deck.quad(edge(k, -hk, yk - 0.4), edge(j, -hw, yj - 0.4), edge(j, hw, yj - 0.4), edge(k, hk, yk - 0.4), under);
    // the sides: a fascia 0.4 deep, or (low ramps) solid to the floor
    for (const s of [-1, 1]) {
      const a0 = edge(j, s * hw, yj), a1 = edge(k, s * hk, yk), lowJ = L.Y[j] < 2.1, bj = lowJ ? F : yj - 0.42, bk = lowJ ? F : yk - 0.42;
      const p0 = [a0[0], bj, a0[2]], p1 = [a1[0], bk, a1[2]];
      if (s > 0) deck.quad(p0, p1, a1, a0, lowJ ? C(T.floor).multiplyScalar(1.4) : steel); else deck.quad(p1, p0, a0, a1, lowJ ? C(T.floor).multiplyScalar(1.4) : steel);
    }
    // the deck's side walls: solid panels a metre high in the venue's colour, an LED strip along the top
    for (const s of [-1, 1]) {
      const a0 = edge(j, s * (hw - 0.1), yj), a1 = edge(k, s * (hk - 0.1), yk), t0 = [a0[0], yj + 1.0, a0[2]], t1 = [a1[0], yk + 1.0, a1[2]];
      if (s > 0) walls.quad(a0, a1, t1, t0, acc); else walls.quad(a1, a0, t0, t1, acc);
      if (s > 0) walls.quad(t1, a1, a0, t0, C(0x15161a)); else walls.quad(t0, a0, a1, t1, C(0x15161a));
      const l0 = [a0[0], yj + 1.0, a0[2]], l1 = [a1[0], yk + 1.0, a1[2]], l2 = [a1[0], yk + 1.07, a1[2]], l3 = [a0[0], yj + 1.07, a0[2]];
      led.quad(l0, l1, l2, l3, acc); led.quad(l1, l0, l3, l2, acc);
    }
    // pillars and cross-beams every 5 m where the deck is high
    if (L.Y[j] > 2.1 && Math.floor(L.S[j] / 5) !== Math.floor(L.S[k] / 5)) {
      for (const s of [-1, 1]) {
        const p = edge(j, s * (hw - 0.3), F);
        if (clearOfFloorTrack(p[0], p[2])) posts.box(p[0] - 0.18, F, p[2] - 0.18, p[0] + 0.18, F + L.Y[j] - 0.4, p[2] + 0.18, steel);
      }
      const a = edge(j, -hw, yj - 0.4), b = edge(j, hw, yj - 0.4);
      posts.beam(a[0], a[2], b[0], b[2], 0.3, yj - 0.75, yj - 0.4, steel);
    }
  }
  // --- barriers: plastic blocks, 1.5 m long, alternating the venue's colour and white; a reflective band along the top
  const bar = new Geo();
  for (const l of v.barrierLines()) {
    for (let k = 0; k + 1 < l.length; k++) {
      const [a1, b1, y1, i1] = l[k], [a2, b2, y2] = l[k + 1];
      const dx = a2 - a1, dz = b2 - b1, len = Math.hypot(dx, dz) || 1, px = -dz / len * 0.3, pz = dx / len * 0.3;
      const yb1 = F + y1, yb2 = F + y2, col = Math.floor(L.S[i1] / 1.5) % 2 ? acc : white, top = 0.78;
      const q = (o, y, a, b) => [a + px * o, y, b + pz * o];
      bar.quad(q(1, yb1, a1, b1), q(1, yb2, a2, b2), q(1, yb2 + top, a2, b2), q(1, yb1 + top, a1, b1), col);
      bar.quad(q(-1, yb2, a2, b2), q(-1, yb1, a1, b1), q(-1, yb1 + top, a1, b1), q(-1, yb2 + top, a2, b2), col);
      bar.quad(q(1, yb1 + top, a1, b1), q(1, yb2 + top, a2, b2), q(-1, yb2 + top, a2, b2), q(-1, yb1 + top, a1, b1), C(0xe6e6e6));
    }
  }
  const mats = { trk: vmat({ roughness: 0.32 }), lines: vmat({ roughness: 0.4 }), kerb: vmat({ roughness: 0.5 }), deck: vmat({ roughness: 0.55, metalness: 0.4 }), walls: vmat({ roughness: 0.35 }),
    led: vmat({ roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0 }), posts: vmat({ roughness: 0.45, metalness: 0.6 }), bar: vmat({ roughness: 0.42 }) };
  mats.led.emissiveNode = null; mats.led.emissive = acc.clone().multiplyScalar(1.6); mats.led.emissiveIntensity = 2.2;
  for (const [g, m, sh] of [[trk, mats.trk, false], [lines, mats.lines, false], [kerbs, mats.kerb, false], [deck, mats.deck, true], [walls, mats.walls, true], [led, mats.led, false], [posts, mats.posts, true], [bar, mats.bar, true]]) if (g.p.length) grp.add(g.mesh(m, sh));
  // --- the shed: walls, roof, trusses, lights
  const shell = new Geo(), inner = new Geo(), roofG = new Geo(), truss = new Geo(), lamps = new Geo();
  const clad = C(0xc9ced4), dark = C(0x16171b), Wh = W / 2, Dh = D / 2, top = F + H;
  const shq = (a, b, c, d, col, uv) => shell.quad(d, c, b, a, col, uv && [uv[3], uv[2], uv[1], uv[0]]);   // (wound to face out)
  // outside: profiled cladding (the stripes from the texture), from the ground up to the eaves
  shq([-Wh - 0.3, base, -Dh - 0.3], [Wh + 0.3, base, -Dh - 0.3], [Wh + 0.3, top, -Dh - 0.3], [-Wh - 0.3, top, -Dh - 0.3], clad, [[0, 0], [W / 1.2, 0], [W / 1.2, (top - base) / 6], [0, (top - base) / 6]]);
  shq([Wh + 0.3, base, Dh + 0.3], [-Wh - 0.3, base, Dh + 0.3], [-Wh - 0.3, top, Dh + 0.3], [Wh + 0.3, top, Dh + 0.3], clad, [[0, 0], [W / 1.2, 0], [W / 1.2, (top - base) / 6], [0, (top - base) / 6]]);
  shq([Wh + 0.3, base, -Dh - 0.3], [Wh + 0.3, base, Dh + 0.3], [Wh + 0.3, top, Dh + 0.3], [Wh + 0.3, top, -Dh - 0.3], clad, [[0, 0], [D / 1.2, 0], [D / 1.2, (top - base) / 6], [0, (top - base) / 6]]);
  shq([-Wh - 0.3, base, Dh + 0.3], [-Wh - 0.3, base, -Dh - 0.3], [-Wh - 0.3, top, -Dh - 0.3], [-Wh - 0.3, top, Dh + 0.3], clad, [[0, 0], [D / 1.2, 0], [D / 1.2, (top - base) / 6], [0, (top - base) / 6]]);
  // the roof: a shallow pitch along the hall's length
  const ridge = top + 1.6;
  roofG.quad([-Wh - 0.6, top, -Dh - 0.6], [Wh + 0.6, top, -Dh - 0.6], [Wh + 0.6, ridge, 0], [-Wh - 0.6, ridge, 0], C(0x5d646c));
  roofG.quad([Wh + 0.6, top, Dh + 0.6], [-Wh - 0.6, top, Dh + 0.6], [-Wh - 0.6, ridge, 0], [Wh + 0.6, ridge, 0], C(0x5d646c));
  for (const s of [-1, 1]) roofG.tri([s * (Wh + 0.6), top, -Dh - 0.6], [s * (Wh + 0.6), top, Dh + 0.6], [s * (Wh + 0.6), ridge, 0], clad);
  // inside: black walls with a band of the venue's colour, the ceiling, and roof trusses every 6 m with LED panels
  inner.quad([Wh, F, -Dh], [-Wh, F, -Dh], [-Wh, top, -Dh], [Wh, top, -Dh], dark); inner.quad([-Wh, F, Dh], [Wh, F, Dh], [Wh, top, Dh], [-Wh, top, Dh], dark);
  inner.quad([-Wh, F, -Dh], [-Wh, F, Dh], [-Wh, top, Dh], [-Wh, top, -Dh], dark); inner.quad([Wh, F, Dh], [Wh, F, -Dh], [Wh, top, -Dh], [Wh, top, Dh], dark);
  inner.quad([-Wh, top - 0.02, Dh], [Wh, top - 0.02, Dh], [Wh, top - 0.02, -Dh], [-Wh, top - 0.02, -Dh], C(0x1b1d22));
  for (const [y0, y1, c] of [[F + 2.6, F + 3.1, acc], [F + 3.3, F + 3.45, acc2]]) {
    led.p.length = 0; // (unused)
    inner.quad([Wh - 0.02, y0, -Dh + 0.02], [-Wh + 0.02, y0, -Dh + 0.02], [-Wh + 0.02, y1, -Dh + 0.02], [Wh - 0.02, y1, -Dh + 0.02], c);
    inner.quad([-Wh + 0.02, y0, Dh - 0.02], [Wh - 0.02, y0, Dh - 0.02], [Wh - 0.02, y1, Dh - 0.02], [-Wh + 0.02, y1, Dh - 0.02], c);
    inner.quad([-Wh + 0.02, y0, -Dh + 0.02], [-Wh + 0.02, y0, Dh - 0.02], [-Wh + 0.02, y1, Dh - 0.02], [-Wh + 0.02, y1, -Dh + 0.02], c);
    inner.quad([Wh - 0.02, y0, Dh - 0.02], [Wh - 0.02, y0, -Dh + 0.02], [Wh - 0.02, y1, -Dh + 0.02], [Wh - 0.02, y1, Dh - 0.02], c);
  }
  for (let x = -Wh + 3; x < Wh; x += 6) {
    truss.box(x - 0.12, top - 1.4, -Dh, x + 0.12, top - 1.1, Dh, C(0x2c3036));
    truss.box(x - 0.12, top - 0.35, -Dh, x + 0.12, top - 0.05, Dh, C(0x2c3036));
    for (let z = -Dh; z < Dh; z += 3) truss.beam(x, z, x, z + 3, 0.12, top - 1.2, top - 0.2, C(0x2c3036));
    for (let z = -Dh + 4; z < Dh - 2; z += 7) lamps.box(x + 1.2, top - 1.6, z, x + 1.9, top - 1.5, z + 2.6, C(0xffffff), 2);
  }
  const cladTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#bfc5cc'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#8f969e'); gr.addColorStop(0.5, '#d9dee3'); gr.addColorStop(1, '#8f969e'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); }
  }, true);
  const shellM = new THREE.MeshStandardNodeMaterial({ vertexColors: true, map: cladTex, roughness: 0.5, metalness: 0.2, side: THREE.FrontSide });
  const sm = shell.mesh(shellM, true); grp.add(sm);
  const rm = roofG.mesh(vmat({ roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide }), true); rm.castShadow = false; grp.add(rm);
  const im = inner.mesh(vmat({ roughness: 0.8, side: THREE.DoubleSide }), false); grp.add(im);
  grp.add(truss.mesh(vmat({ roughness: 0.5, metalness: 0.6 }), false));
  const lampM = vmat({ roughness: 0.2 }); lampM.emissive = new THREE.Color(0xf4f8ff); lampM.emissiveIntensity = 3.2;
  grp.add(lamps.mesh(lampM, false));
  // (the roof and walls cast no shadow: a shadow over the whole hall would leave it in the dark; it's lit by its lamps)
  sm.castShadow = false;
  hallDressing(v, grp, F, W, D, H);
  // --- the front: a glazed entrance under a canopy, the sign, the car park
  const front = new Geo(), glaze = new Geo();
  glaze.quad([7, F, -Dh - 0.45], [-7, F, -Dh - 0.45], [-7, F + 4.2, -Dh - 0.45], [7, F + 4.2, -Dh - 0.45], C(0xffffff));
  for (let x = -7; x <= 7.01; x += 2.33) front.box(x - 0.06, F, -Dh - 0.56, x + 0.06, F + 4.2, -Dh - 0.3, C(0x1d1f23));   // (the mullions)
  front.box(-7.2, F + 4.1, -Dh - 0.56, 7.2, F + 4.25, -Dh - 0.3, C(0x1d1f23));
  front.box(-8, F + 4.2, -Dh - 4, 8, F + 4.6, -Dh - 0.3, C(0x2a2d32));                 // the canopy
  front.box(-8, F + 4.15, -Dh - 4.02, 8, F + 4.22, -Dh - 3.96, acc);                   // (its lit edge)
  for (const x of [-7.6, 7.6]) front.box(x - 0.15, F, -Dh - 3.9, x + 0.15, F + 4.2, -Dh - 3.6, C(0x2a2d32));
  // the plinth up to the door, with steps down to the car park in front of the doors
  const rise = F - (v.site.ylo - 0.2), nst = Math.max(0, Math.ceil(rise / 0.17));
  front.box(-8, base, -Dh - 4.5, 8, F, -Dh - 0.3, C(0x9a9a96));
  for (let k = 1; k <= nst; k++) front.box(-5, base, -Dh - 4.5 - k * 0.32, 5, F - k * rise / nst, -Dh - 4.5 - (k - 1) * 0.32, C(k & 1 ? 0xa3a39f : 0x9a9a96));
  for (const x of [-5.1, 5.1]) front.beam(x, -Dh - 4.4, x, -Dh - 4.5 - nst * 0.32, 0.05, F + 0.95, F + 1.0, C(0xb8bcc2));   // (the handrails)
  // a band of the venue's colour round the building above the canopy, and dark corner fins
  for (const [a, b] of [[[-Wh - 0.36, -Dh - 0.36], [Wh + 0.36, -Dh - 0.36]], [[Wh + 0.36, -Dh - 0.36], [Wh + 0.36, Dh + 0.36]], [[Wh + 0.36, Dh + 0.36], [-Wh - 0.36, Dh + 0.36]], [[-Wh - 0.36, Dh + 0.36], [-Wh - 0.36, -Dh - 0.36]]])
    front.quad([a[0], F + 4.75, a[1]], [b[0], F + 4.75, b[1]], [b[0], F + 5.05, b[1]], [a[0], F + 5.05, a[1]], acc);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) front.box(sx * (Wh + 0.3) - 0.35, base, sz * (Dh + 0.3) - 0.35, sx * (Wh + 0.3) + 0.35, top + 0.1, sz * (Dh + 0.3) + 0.35, C(0x2a2d32));
  grp.add(front.mesh(vmat({ roughness: 0.5, metalness: 0.3 }), true));
  // the glass: the lit foyer behind it painted in (reception, a rack of helmets, a kart on show, the screens), darkened
  const foyer = canvasTex(1024, 320, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2b2620'); bg.addColorStop(0.55, '#5c4a36'); bg.addColorStop(1, '#3a3129'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let x = 40; x < w; x += 90) { const r = g.createRadialGradient(x, 18, 2, x, 18, 70); r.addColorStop(0, 'rgba(255,236,200,0.9)'); r.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = r; g.fillRect(x - 70, 0, 140, 110); }
    g.fillStyle = '#1a1a1d'; g.fillRect(560, 70, 300, 70);  // (the screens over the desk)
    g.fillStyle = hex(T.accent); for (let k = 0; k < 3; k++) g.fillRect(570 + k * 98, 80, 86, 50);
    g.fillStyle = '#e8e8e8'; for (let k = 0; k < 3; k++) for (let r = 0; r < 4; r++) g.fillRect(578 + k * 98, 86 + r * 11, 40 + (r * 13 % 30), 5);
    g.fillStyle = '#141416'; g.fillRect(520, 200, 380, 120); g.fillStyle = hex(T.accent); g.fillRect(520, 200, 380, 10);   // (the desk)
    g.fillStyle = '#2a2a2e'; g.fillRect(40, 120, 240, 12); g.fillRect(40, 190, 240, 12);   // (the helmet rack)
    const hc = ['#e33', '#fff', '#222', '#2a6ae0', '#f6c500', '#fff', '#e33', '#222'];
    for (let k = 0; k < 8; k++) for (let r = 0; r < 2; r++) { g.fillStyle = hc[(k + r * 3) % 8]; g.beginPath(); g.arc(62 + k * 29, 108 + r * 70, 13, Math.PI, 0); g.fill(); g.fillRect(49 + k * 29, 108 + r * 70, 26, 10); }
    g.fillStyle = '#111'; g.beginPath(); g.ellipse(390, 292, 26, 26, 0, 0, 7); g.ellipse(470, 292, 26, 26, 0, 0, 7); g.fill();   // (a kart on show)
    g.fillStyle = hex(T.accent2); g.fillRect(350, 250, 160, 30); g.fillStyle = '#ddd'; g.fillRect(405, 224, 40, 26);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, h - 18, w, 18);
  });
  const glassM = new THREE.MeshStandardNodeMaterial({ color: 0x9aa6b0, map: foyer, emissiveMap: foyer, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.05, metalness: 0.5 });
  grp.add(glaze.mesh(glassM, false));
  const sign = canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#0b0c10'; g.fillRect(0, 0, w, h);
    g.fillStyle = hex(T.accent); g.fillRect(0, h - 22, w, 22);
    g.font = 'bold 120px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = hex(T.accent); g.shadowBlur = 24; g.fillStyle = '#ffffff'; g.fillText(KART_BRAND, w / 2, h * 0.38);
    g.font = 'bold 64px Arial, sans-serif'; g.fillStyle = hex(T.accent2); g.fillText(T.name.toUpperCase(), w / 2, h * 0.74);
  });
  const signM = new THREE.MeshStandardNodeMaterial({ map: sign, emissiveMap: sign, emissive: 0xffffff, emissiveIntensity: 1.4, roughness: 0.4 });
  // (sized to sit between the colour band over the canopy and the eaves)
  const sH = Math.min(6, H - 5.6), sY = F + 5.25 + sH / 2;
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(sH * 4, sH), signM); sg.position.set(0, sY, -Dh - 0.4); sg.rotation.y = Math.PI; grp.add(sg);
  const sg2 = sg.clone(); sg2.position.set(0, sY, Dh + 0.4); sg2.rotation.y = 0; grp.add(sg2);
  // a totem by the road
  const tot = new THREE.Mesh(new THREE.BoxGeometry(2.4, 7, 0.5), new THREE.MeshStandardNodeMaterial({ color: 0x15161a, roughness: 0.5 }));
  tot.position.set(Wh - 6, (v.site.ylo + 3.5), -Dh - 18 + 1); grp.add(tot);
  const totS = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 5.6), new THREE.MeshStandardNodeMaterial({ map: canvasTex(128, 320, (g, w, h) => {
    g.fillStyle = '#0b0c10'; g.fillRect(0, 0, w, h); g.fillStyle = hex(T.accent); g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
    g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); g.font = 'bold 44px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('KARTING', 0, -16); g.fillStyle = hex(T.accent2); g.font = 'bold 30px Arial'; g.fillText(T.short.toUpperCase(), 0, 26); g.restore();
  }), emissive: 0xffffff, emissiveIntensity: 1.1 }));
  totS.position.set(Wh - 6, v.site.ylo + 3.8, -Dh - 18 + 0.7); totS.rotation.y = Math.PI; grp.add(totS);
  totS.material.emissiveMap = totS.material.map;
  // the car park: tarmac with bays, between the road and the door
  const park = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#34373b'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = '#e8e8e8'; g.lineWidth = 3; for (let x = 8; x < w; x += 26) { g.beginPath(); g.moveTo(x, 6); g.lineTo(x, 80); g.moveTo(x, h - 6); g.lineTo(x, h - 80); g.stroke(); }
  });
  const pk = new THREE.Mesh(new THREE.PlaneGeometry(W + 6, 17).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ map: park, roughness: 0.85 }));
  pk.receiveShadow = true; pk.position.set(0, 0, -Dh - 9.5); grp.add(pk);
  drape(v, pk, v.site.ylo - 0.2, F);
  // --- inside: the start gantry with its lights, the timing screen, the grid boxes, the start line
  const extra = startGantry(v, grp, F, acc);
  const scr = timingScreen(v, grp, F);
  grp.userData.drapeParts = [pk];
  return { grp, lights: extra, screen: scr };
}
// inside the hall, above the LED bands: big wall graphics every 16 m (the brand, a chequered flag, the lap-record
// board, the venue's name), and pennants in the venue's colours hanging from the roof trusses
function hallDressing(v, grp, F, W, D, H) {
  const T = v.T, a1 = hex(T.accent), a2 = hex(T.accent2), Wh = W / 2, Dh = D / 2, top = F + H;
  const tex = canvasTex(1024, 1024, (g) => {
    const tile = (col, row, draw) => { g.save(); g.translate(col * 512, row * 512); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); draw(); g.restore(); };
    const ground = () => { g.fillStyle = '#101115'; g.fillRect(0, 0, 512, 512); };
    // 0: the brand over speed chevrons
    tile(0, 0, () => { ground(); g.fillStyle = a1; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(40 + k * 70, 330); g.lineTo(90 + k * 70, 400); g.lineTo(40 + k * 70, 470); g.lineTo(70 + k * 70, 470); g.lineTo(120 + k * 70, 400); g.lineTo(70 + k * 70, 330); g.fill(); }
      g.font = 'italic bold 112px Arial Black, Arial'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText('APEX', 36, 170); g.font = 'italic bold 62px Arial Black, Arial'; g.fillStyle = a2; g.fillText('KARTING', 40, 250); });
    // 1: a chequered flag in a swoosh
    tile(1, 0, () => { ground(); g.save(); g.translate(256, 256); g.rotate(-0.18); for (let r = 0; r < 8; r++) for (let c = 0; c < 10; c++) { g.fillStyle = (r + c) & 1 ? '#f2f2f2' : '#141414'; const wv = Math.sin(c * 0.7) * 14; g.fillRect(-250 + c * 50, -200 + r * 50 + wv, 50, 50); } g.restore();
      g.fillStyle = a1; g.fillRect(0, 440, 512, 26); g.fillStyle = a2; g.fillRect(0, 474, 512, 12); });
    // 2: the lap-record board
    tile(0, 1, () => { ground(); g.strokeStyle = a1; g.lineWidth = 10; g.strokeRect(20, 20, 472, 472); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 60px Arial Black, Arial'; g.fillText('LAP RECORD', 256, 120);
      g.fillStyle = a2; g.font = 'bold 120px monospace'; const rec = (T.laps ? 22 + v.L.total / 14 : 30); g.fillText(rec.toFixed(1).padStart(4, '0') + 's', 256, 290); g.fillStyle = '#bbb'; g.font = 'bold 40px Arial'; g.fillText('BEAT IT. WIN IT.', 256, 400); });
    // 3: the venue's name, big, on a slant
    tile(1, 1, () => { ground(); g.save(); g.translate(256, 256); g.rotate(-0.12); g.fillStyle = a1; g.fillRect(-300, -70, 600, 140); g.fillStyle = '#fff'; g.font = 'italic bold 64px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T.short.toUpperCase(), 0, 4); g.restore();
      g.fillStyle = '#e8e8e8'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText('INDOOR · MULTI-LEVEL', 256, 420); });
  });
  const P = new Geo(), white = C(0xffffff);
  const L = v.L, j0 = L.start, scrX = L.X[j0], scrSouth = L.Z[j0] < 0;
  const y0 = F + 4.1, y1 = Math.min(top - 1.8, y0 + 4.2), w = (y1 - y0);
  const panel = (cx, cz, rx, rz, t) => {
    const u0 = (t % 2) * 0.5, v0 = 0.5 - Math.floor(t / 2) * 0.5;
    const a = [cx - rx * w / 2, y0, cz - rz * w / 2], b = [cx + rx * w / 2, y0, cz + rz * w / 2];
    P.quad(a, b, [b[0], y1, b[2]], [a[0], y1, a[2]], white, [[u0, v0], [u0 + 0.5, v0], [u0 + 0.5, v0 + 0.5], [u0, v0 + 0.5]]);
  };
  let t = 0;
  for (let x = -Wh + 10; x < Wh - 6; x += 16) {
    if (!(scrSouth && Math.abs(x - scrX) < 9)) panel(x, -Dh + 0.06, 1, 0, t++ % 4);
    if (!(!scrSouth && Math.abs(x - scrX) < 9)) panel(-x, Dh - 0.06, -1, 0, t++ % 4);
  }
  for (let z = -Dh + 12; z < Dh - 8; z += 16) { panel(-Wh + 0.06, z, 0, -1, t++ % 4); panel(Wh - 0.06, -z, 0, 1, t++ % 4); }
  const pm = new THREE.MeshStandardNodeMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.6, side: THREE.DoubleSide });
  grp.add(P.mesh(pm, false));
  // pennants: from every other truss, across the hall
  const pen = new Geo(), cols = [C(T.accent), C(T.accent2), C(0xf2f2f2)];
  let k = 0;
  for (let x = -Wh + 3; x < Wh; x += 12) for (let z = -Dh + 6; z < Dh - 4; z += 5.5) {
    const c = cols[k++ % 3], yt = top - 1.45, yb = yt - 1.9;
    pen.tri([x, yt, z - 0.55], [x, yt, z + 0.55], [x, yb, z], c);
    pen.box(x - 0.02, yt, z - 0.6, x + 0.02, yt + 0.04, z + 0.6, C(0x222222));
  }
  grp.add(pen.mesh(vmat({ roughness: 0.8 }), false));
}
// the start line (chequered), the grid boxes, and a gantry over the start with five lights
function startGantry(v, grp, F, acc) {
  const L = v.L, j = L.start, h = L.H[j], hw = L.HW[j], y = F + L.Y[j];
  const nx = -Math.sin(h), nz = Math.cos(h), ex = Math.cos(h), ez = Math.sin(h);
  const chq = canvasTex(256, 32, (g) => { for (let x = 0; x < 16; x++) for (let r = 0; r < 2; r++) { g.fillStyle = (x + r) % 2 ? '#111' : '#f4f4f4'; g.fillRect(x * 16, r * 16, 16, 16); } });
  const line = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, 0.6).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ map: chq, roughness: 0.5 }));
  line.position.set(L.X[j], y + 0.012, L.Z[j]); line.rotation.y = -h + Math.PI / 2; grp.add(line);
  // grid boxes
  const gb = new Geo(), wc = C(0xf0f0f0);
  for (const [lx, lz, hd] of gridSlots(L, 8)) {
    const cx = Math.cos(hd), cz = Math.sin(hd), px = -cz, pz = cx, yy = y + 0.011, a = 1.3, b = 0.85, t = 0.08;
    const P = (u, w) => [lx + cx * u + px * w, yy, lz + cz * u + pz * w];
    gb.quad(P(-a, -b), P(-a, b), P(-a + t, b), P(-a + t, -b), wc);
    gb.quad(P(-a, b - t), P(a, b - t), P(a, b), P(-a, b), wc);
    gb.quad(P(-a, -b), P(a, -b), P(a, -b + t), P(-a, -b + t), wc);
  }
  grp.add(gb.mesh(vmat({ roughness: 0.5 }), false));
  // the gantry
  const post = new THREE.MeshStandardNodeMaterial({ color: 0x1a1c20, roughness: 0.4, metalness: 0.6 }), span = hw + 1.0, top = y + 3.0;
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.0, 0.3), post); p.position.set(L.X[j] + nx * span * s, y + 1.5, L.Z[j] + nz * span * s); grp.add(p); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 0.3, 0.6, 0.4), post); beam.position.set(L.X[j], top, L.Z[j]); beam.rotation.y = -h + Math.PI / 2; grp.add(beam);
  const ban = canvasTex(512, 64, (g, w, hh) => { g.fillStyle = '#0b0c10'; g.fillRect(0, 0, w, hh); g.font = 'bold 40px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('START · FINISH', w / 2, hh / 2 + 2); });
  const bm = new THREE.MeshStandardNodeMaterial({ map: ban, emissiveMap: ban, emissive: 0xffffff, emissiveIntensity: 0.9 });
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(span * 2, 0.55), bm); b.position.set(L.X[j] - ex * 0.21 * s, top, L.Z[j] - ez * 0.21 * s); b.rotation.y = -h + (s > 0 ? -Math.PI / 2 : Math.PI / 2); grp.add(b); }
  // five pairs of lights facing the grid
  const lamps = [];
  for (let k = 0; k < 5; k++) {
    const m = new THREE.MeshStandardNodeMaterial({ color: 0x220000, emissive: 0x000000, roughness: 0.3 });
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 14).rotateX(Math.PI / 2), m);
    const o = (k - 2) * 0.42; l.position.set(L.X[j] + nx * o - ex * 0.25, top - 0.02, L.Z[j] + nz * o - ez * 0.25); l.rotation.y = -h - Math.PI / 2; grp.add(l); lamps.push(m);
  }
  void acc;
  return lamps;
}
// a big screen on the wall facing the start straight: the order, laps and best times while a race is on
function timingScreen(v, grp, F) {
  const L = v.L, j = L.start, T = v.T;
  const tex = canvasTex(512, 288, (g, w, h) => { g.fillStyle = '#05060a'; g.fillRect(0, 0, w, h); });
  const m = new THREE.MeshStandardNodeMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 1.2, roughness: 0.5 });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.5), m);
  // on the side wall nearest the start, facing in
  const Dh = T.hall ? T.hall.D / 2 : T.area.D / 2, onSouth = L.Z[j] < 0;
  scr.position.set(L.X[j], F + 6.2, onSouth ? -Dh + 0.08 : Dh - 0.08); scr.rotation.y = onSouth ? 0 : Math.PI;
  grp.add(scr);
  return { tex, draw: (race) => drawScreen(tex, v, race) };
}
function drawScreen(tex, v, race) {
  const c = tex.userData.canvas, g = c.getContext('2d'), w = c.width, h = c.height, T = v.T;
  g.fillStyle = '#05060a'; g.fillRect(0, 0, w, h);
  g.fillStyle = hex(T.accent); g.fillRect(0, 0, w, 34);
  g.font = 'bold 22px Arial'; g.fillStyle = '#05060a'; g.textBaseline = 'middle'; g.fillText(`${KART_BRAND} · ${T.name.toUpperCase()}`, 12, 17);
  if (!race) {
    g.fillStyle = '#ffffff'; g.font = 'bold 30px Arial'; g.fillText('NEXT SESSION', 18, 90);
    g.fillStyle = hex(T.accent2); g.font = 'bold 22px Arial'; g.fillText(`${v.L.total.toFixed(0)} m · ${T.laps} laps · arrive and drive £${v.price}`, 18, 130);
    g.fillStyle = '#9aa'; g.font = '18px Arial'; g.fillText('Lap record: ' + (v.record ? v.record.toFixed(2) + 's' : '—'), 18, 170);
  } else {
    const R = race, rk = R.ranked || R.racers;
    rk.slice(0, 8).forEach((r, i) => {
      const y = 50 + i * 29;
      g.fillStyle = r.player ? hex(T.accent2) : (i % 2 ? '#0f1117' : '#141720'); g.fillRect(6, y, w - 12, 27);
      g.fillStyle = r.player ? '#05060a' : '#fff'; g.font = 'bold 18px Arial';
      g.fillText(String(i + 1), 16, y + 14); g.fillText((r.name || '').toUpperCase().slice(0, 12), 50, y + 14);
      g.font = '16px Arial'; g.fillText(`L${Math.min(R.V.laps, (r.lap || 0) + 1)}`, 300, y + 14);
      const best = r.player ? R.best : null; g.fillText(best ? best.toFixed(2) : '', 380, y + 14);
      const L = KART_LIVERIES[(r.v?.livery ?? 0) % KART_LIVERIES.length]; g.fillStyle = hex(L.body); g.fillRect(w - 30, y + 5, 16, 17);
    });
  }
  tex.needsUpdate = true;
}
// the outdoor circuit: tarmac on the land, kerbs, grass run-off, tyre walls, the paddock
function buildOutdoor(v) {
  const G = v.G, T = v.T, L = v.L, n = L.n;
  const grp = new THREE.Group(); grp.position.set(v.site.x, 0, v.site.z); grp.rotation.y = -v.site.ang;
  const tY = v.terrainY, S = v.slope;
  const yAt = (j, o) => tY[j] + S[j] * Math.max(-L.HW[j] - 0.5, Math.min(L.HW[j] + 0.5, o));
  const groundAt = (j, o) => { const h = L.H[j], [x, z] = v.w(L.X[j] - Math.sin(h) * o, L.Z[j] + Math.cos(h) * o); return G.tiles.terrain(x, z) ?? yAt(j, o); };
  const edge = (j, o, dy = 0.0, y = null) => { const h = L.H[j]; return [L.X[j] - Math.sin(h) * o, (y ?? yAt(j, o)) + dy, L.Z[j] + Math.cos(h) * o]; };
  const trk = new Geo(), lines = new Geo(), kerbs = new Geo(), grass = new Geo(), tyres = new Geo();
  const tar = C(0x3b3e43), white = C(0xf2f2f2), red = C(0xd8201c), green = C(0x4f7d33);
  v.kerbAt = new Uint8Array(n);
  const curv = new Float32Array(n); for (let j = 0; j < n; j++) { const a = (j - 4 + n) % n, b = (j + 4) % n; curv[j] = Math.atan2(Math.sin(L.H[b] - L.H[a]), Math.cos(L.H[b] - L.H[a])); }
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n, hw = L.HW[j], hk = L.HW[k];
    // the tarmac, five strips across so it follows the land's cross-fall
    const cuts = [-1, -0.5, 0, 0.5, 1];
    for (let c = 0; c < 4; c++) trk.quad(edge(j, cuts[c] * hw, 0.04), edge(k, cuts[c] * hk, 0.04), edge(k, cuts[c + 1] * hk, 0.04), edge(j, cuts[c + 1] * hw, 0.04), tar);
    for (const s of [-1, 1]) {
      const a0 = s * (hw - 0.15), a1 = s * hw, b0 = s * (hk - 0.15), b1 = s * hk;
      const q = s > 0 ? [edge(j, a0, 0.047), edge(k, b0, 0.047), edge(k, b1, 0.047), edge(j, a1, 0.047)] : [edge(j, a1, 0.047), edge(k, b1, 0.047), edge(k, b0, 0.047), edge(j, a0, 0.047)];
      lines.quad(...q, white);
      // the grass verge from the edge out to the tyre wall, sloping down to the land
      const g0 = s * hw, g1 = s * (hw + OUT_RUNOFF + 1.5), k0 = s * hk, k1 = s * (hk + OUT_RUNOFF + 1.5);
      const gq = [edge(j, g0, 0.03), edge(k, k0, 0.03), [...edge(k, k1, 0, groundAt(k, k1) + 0.05)], [...edge(j, g1, 0, groundAt(j, g1) + 0.05)]];
      if (s > 0) grass.quad(gq[0], gq[1], gq[2], gq[3], green); else grass.quad(gq[1], gq[0], gq[3], gq[2], green);
    }
    // kerbs where the corner tightens past 25 m: the inside at the apex and the outside on the way out
    const r = radiusAt(L, j, 4);
    if (r < 26) {
      v.kerbAt[j] = 1;
      const s = curv[j] > 0 ? 1 : -1, col = Math.floor(L.S[j] / 1.5) % 2 ? red : white;
      for (const side of [s, -s]) {
        if (side === -s && r > 16) continue;
        const o0 = side * hw, o1 = side * (hw + 0.85), p0 = side * hk, p1 = side * (hk + 0.85);
        const q = [edge(j, Math.min(o0, o1), 0.07), edge(k, Math.min(p0, p1), 0.07), edge(k, Math.max(p0, p1), 0.07), edge(j, Math.max(o0, o1), 0.07)];
        kerbs.quad(...q, col);
      }
    }
  }
  // tyre walls: stacks of tyres behind a red-and-white belt along the barrier lines
  for (const l of v.barrierLines()) for (let k = 0; k + 1 < l.length; k++) {
    const [a1, b1, , i1] = l[k], [a2, b2, , i2] = l[k + 1];
    const dx = a2 - a1, dz = b2 - b1, len = Math.hypot(dx, dz) || 1, px = -dz / len * 0.32, pz = dx / len * 0.32;
    const [wx1, wz1] = v.w(a1, b1), [wx2, wz2] = v.w(a2, b2), y1 = (G.tiles.terrain(wx1, wz1) ?? tY[i1]), y2 = (G.tiles.terrain(wx2, wz2) ?? tY[i2]);
    const col = Math.floor(L.S[i1] / 2) % 2 ? red : white, hgt = 0.8;
    const q = (o, y, a, b) => [a + px * o, y, b + pz * o];
    tyres.quad(q(1, y1 - 0.1, a1, b1), q(1, y2 - 0.1, a2, b2), q(1, y2 + hgt, a2, b2), q(1, y1 + hgt, a1, b1), col);
    tyres.quad(q(-1, y2 - 0.1, a2, b2), q(-1, y1 - 0.1, a1, b1), q(-1, y1 + hgt, a1, b1), q(-1, y2 + hgt, a2, b2), col);
    tyres.quad(q(1, y1 + hgt, a1, b1), q(1, y2 + hgt, a2, b2), q(-1, y2 + hgt, a2, b2), q(-1, y1 + hgt, a1, b1), C(0x1a1a1c));
  }
  for (const [g, m, sh] of [[trk, vmat({ roughness: 0.85 }), false], [lines, vmat({ roughness: 0.6 }), false], [kerbs, vmat({ roughness: 0.55 }), false], [grass, vmat({ roughness: 0.95 }), false], [tyres, vmat({ roughness: 0.6 }), true]]) if (g.p.length) grp.add(g.mesh(m, sh));
  // the start gantry (as indoors) and the grid; the screen on a board by the start
  const lights = startGantry(v, grp, 0, C(T.accent));
  // (the gantry was built at the floor's height: lift it onto the land)
  const j = L.start, y0 = tY[j];
  for (const c of grp.children.slice(-12)) if (c.isMesh && c.position.y < 5) c.position.y += y0;
  // the paddock: a clubhouse, a covered kart park, a car park by the lane
  const D = T.area.D, py = (() => { const [x, z] = v.w(0, -D / 2 - 14); return G.tiles.terrain(x, z) ?? y0; })();
  // the clubhouse: two storeys, the lounge upstairs glazed on both sides with a balcony over the track; the door, a
  // canopy and the sign on the lane side; flags by the door; a covered kart park beside it with racks of tyres
  const Z0 = -D / 2, zf = Z0 - 20, zb = Z0 - 30, club = new Geo(), wall = C(0xeeeae2), dark = C(0x2a2e34), roof = C(0x2f3439);
  club.box(-14, py - 1, zb, 14, py + 3.4, zf, wall);                                     // the ground floor
  club.box(-14.6, py + 3.4, zb - 0.6, 14.6, py + 3.7, zf + 2.6, dark);                   // the first floor's slab and the balcony
  for (const x of [-14, -7, 0, 7, 14]) club.box(x - 0.1, py + 3.7, zf + 2.45, x + 0.1, py + 4.7, zf + 2.6, C(0xb8bcc2));   // (balcony posts)
  club.box(-14.5, py + 4.6, zf + 2.45, 14.5, py + 4.7, zf + 2.6, C(0xb8bcc2));          // (and its rail)
  club.box(-13.4, py + 3.7, zb + 0.2, -13, py + 6.8, zf - 0.2, wall); club.box(13, py + 3.7, zb + 0.2, 13.4, py + 6.8, zf - 0.2, wall);   // the lounge's end walls
  club.box(-15.2, py + 6.8, zb - 1.4, 15.2, py + 7.15, zf + 3.4, roof);                 // the roof, out over the balcony
  club.box(-15.2, py + 6.62, zf + 3.36, 15.2, py + 6.82, zf + 3.42, C(T.accent));       // (its lit edge)
  // the lane side: a canopy over the door, the door, a band of windows
  club.box(-4, py + 2.8, zb - 3, 4, py + 3.05, zb, dark); club.box(-4, py + 2.74, zb - 3.02, 4, py + 2.82, zb - 2.96, C(T.accent));
  for (const x of [-3.8, 3.8]) club.box(x - 0.1, py - 0.5, zb - 2.95, x + 0.1, py + 2.8, zb - 2.75, dark);
  club.box(-1.6, py - 0.2, zb - 0.06, 1.6, py + 2.5, zb - 0.02, C(0x1d2024));          // the door frame
  // the kart park: a slab under a roof on posts, tyre racks along the back
  club.box(18, py - 0.5, zb, 40, py + 0.15, Z0 - 14, C(0x55595e));
  for (const x of [18, 29, 40]) for (const z of [zb, Z0 - 14]) club.box(x - 0.12, py, z - 0.12, x + 0.12, py + 3.4, z + 0.12, C(0x30343a));
  club.box(17, py + 3.4, zb - 1, 41, py + 3.6, Z0 - 13, C(T.accent));
  for (let x = 19.5; x < 39; x += 2.2) for (let k = 0; k < 4; k++) club.box(x - 0.45, py + 0.15 + k * 0.24, zb + 0.6, x + 0.45, py + 0.37 + k * 0.24, zb + 1.5, C(0x17181a));
  // flagpoles by the door
  for (const x of [-9, -7, 7, 9]) club.box(x - 0.05, py - 0.5, zb - 5, x + 0.05, py + 8, zb - 4.9, C(0xd8dadc));
  grp.add(club.mesh(vmat({ roughness: 0.6 }), true));
  const flagT = [T.accent, 0xf2f2f2, T.accent2, 0x111111], fl = new Geo();
  [-9, -7, 7, 9].forEach((x, k) => { const c = C(flagT[k]); for (let i = 0; i < 4; i++) { const x0 = x + 0.05 + i * 0.4, x1 = x0 + 0.4, d0 = Math.sin(i * 0.9) * 0.12, d1 = Math.sin((i + 1) * 0.9) * 0.12; fl.quad([x0, py + 6.6, zb - 4.95 + d0], [x1, py + 6.6, zb - 4.95 + d1], [x1, py + 7.9, zb - 4.95 + d1], [x0, py + 7.9, zb - 4.95 + d0], c); } });
  grp.add(fl.mesh(vmat({ roughness: 0.9 }), false));
  // the glazing: the lounge upstairs (both sides) and the ground floor's track-side windows, lit from within
  const lounge = canvasTex(1024, 256, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2d2822'); bg.addColorStop(0.6, '#6a5640'); bg.addColorStop(1, '#3a3129'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let x = 50; x < w; x += 110) { const r = g.createRadialGradient(x, 14, 2, x, 14, 60); r.addColorStop(0, 'rgba(255,236,200,0.9)'); r.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = r; g.fillRect(x - 60, 0, 120, 90); }
    for (let x = 60; x < w - 40; x += 150) { g.fillStyle = '#1b1a19'; g.fillRect(x, 170, 90, 10); g.fillRect(x + 40, 180, 10, 60); g.fillStyle = '#2b2a28'; g.fillRect(x - 22, 160, 18, 70); g.fillRect(x + 94, 160, 18, 70); }
    g.fillStyle = hex(T.accent); g.fillRect(0, 108, w, 6); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, h - 14, w, 14);
  });
  const gl = new Geo(), glassW = C(0xffffff);
  gl.quad([-13, py + 3.75, zf - 0.3], [13, py + 3.75, zf - 0.3], [13, py + 6.75, zf - 0.3], [-13, py + 6.75, zf - 0.3], glassW);    // (upstairs, to the track: +z)
  gl.quad([13, py + 3.75, zb + 0.3], [-13, py + 3.75, zb + 0.3], [-13, py + 6.75, zb + 0.3], [13, py + 6.75, zb + 0.3], glassW);    // (upstairs, to the lane: -z)
  gl.quad([-12, py + 0.4, zf + 0.04], [12, py + 0.4, zf + 0.04], [12, py + 2.9, zf + 0.04], [-12, py + 2.9, zf + 0.04], glassW);
  for (const x of [-12, -6.5, -3, 3, 6.5]) gl.quad([x + 3, py + 0.5, zb - 0.04], [x, py + 0.5, zb - 0.04], [x, py + 2.4, zb - 0.04], [x + 3, py + 2.4, zb - 0.04], glassW);
  grp.add(gl.mesh(new THREE.MeshStandardNodeMaterial({ color: 0x9aa6b0, map: lounge, emissiveMap: lounge, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.05, metalness: 0.5, side: THREE.DoubleSide }), false));
  // mullions over the upstairs glass
  const mul = new Geo(); for (let x = -13; x <= 13.01; x += 2.6) for (const z of [zf - 0.36, zb + 0.24]) mul.box(x - 0.05, py + 3.7, z, x + 0.05, py + 6.8, z + 0.12, dark);
  grp.add(mul.mesh(vmat({ roughness: 0.5, metalness: 0.4 }), false));
  const sign = canvasTex(1024, 192, (g, w, h) => { g.fillStyle = '#0b0c10'; g.fillRect(0, 0, w, h); g.fillStyle = hex(T.accent); g.fillRect(0, h - 16, w, 16); g.font = 'bold 84px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = hex(T.accent); g.shadowBlur = 18; g.fillStyle = '#fff'; g.fillText(`${KART_BRAND} · ${T.name.toUpperCase()}`, w / 2, h / 2 - 6); });
  const sgM = new THREE.MeshStandardNodeMaterial({ map: sign, emissiveMap: sign, emissive: 0xffffff, emissiveIntensity: 0.9 });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(16, 3), sgM);
  sg.position.set(0, py + 8.7, zb - 1.0); sg.rotation.y = Math.PI; grp.add(sg);                // (on the roof's edge, to the lane)
  const sgb = new THREE.Mesh(new THREE.PlaneGeometry(16, 3), sgM); sgb.position.set(0, py + 8.7, zb - 0.9); grp.add(sgb);   // (its back, to the track)
  const post = new Geo(); for (const x of [-6, 6]) post.box(x - 0.12, py + 7.15, zb - 1.05, x + 0.12, py + 7.3, zb - 0.85, dark);
  post.box(-8.1, py + 7.15, zb - 1.0, 8.1, py + 7.25, zb - 0.9, dark); grp.add(post.mesh(vmat({ roughness: 0.5 }), false));
  const scr = timingScreen(v, grp, py - 3);
  scr.tex && (grp.children.at(-1).position.set(-24, py + 3.4, -D / 2 - 18), grp.children.at(-1).rotation.y = Math.PI);
  return { grp, lights, screen: scr };
}

// ------------------------------------------------------------------ the venues together
export class Karting {
  constructor(G) {
    this.G = G;
    this.venues = Object.entries(KART_SITES).filter(([id]) => KART_TRACKS[id]).map(([id, s]) => new KartVenue(G, id, s));
    this.byId = new Map(this.venues.map(v => [v.id, v]));
    this.offer = null; this.session = null; this.hooked = false; this._near = null; this.hall = 0;
  }
  // the physics' hooks, chained after whatever's there (stations.js puts its platforms in extraDecks)
  // (stations.js sets extraDecks once its platforms are built, which may be later: then it's wrapped again)
  hook() {
    const T = this.G.tiles; if (!T || (this._fn && T.extraDecks === this._fn)) return;
    const prev = T.extraDecks;
    T.extraDecks = this._fn = (x, z, out) => { if (prev) prev(x, z, out); for (const v of this.venues) v.decks(x, z, out); return out; };
  }
  gather(v, r, out) { for (const ve of this.venues) ve.gather(v, r, out); }
  surface(v, ph) { if (v.model !== 'kart' && !this.session) { for (const ve of this.venues) if (ve.indoor && ve.surface(v, ph)) return true; return false; } for (const ve of this.venues) if (ve.surface(v, ph)) return true; return false; }
  // the chase camera (player.js): from inside a hall, a point beyond its walls or roof is out of bounds
  camOut(tx, tz, x, z) {
    const h = this.hallVenue; if (!h) return false;
    const [a, b] = h.local(tx, tz); if (Math.abs(a) > h.box.W / 2 || Math.abs(b) > h.box.D / 2) return false;
    const [c, d] = h.local(x, z); return Math.abs(c) > h.box.W / 2 - 0.4 || Math.abs(d) > h.box.D / 2 - 0.4;
  }
  venueAt(x, z, pad = 0) { for (const v of this.venues) { const [a, b] = v.local(x, z); if (Math.abs(a) < v.box.W / 2 + pad && Math.abs(b) < v.box.D / 2 + pad) return v; } return null; }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G; if (!G.tiles || !G.brothers) return;
    this.hook();
    const me = G.brothers.me, cam = G.camera.position;
    // build the venues near you (and the outdoor one's tarmac once the land under it has loaded), drop the far ones
    for (const v of this.venues) {
      const d = Math.hypot(cam.x - v.site.x, cam.z - v.site.z);
      if (!v.built && d < 700) this.build(v);
      else if (v.built && d > 950) this.unbuild(v);
    }
    // at a door, stopped: a session is offered
    const car = G.brothers.vehicleOf(me), R = G.racing?.race;
    this.offer = null;
    if (!R && !this.session && me.inside == null) {
      for (const v of this.venues) {
        const dd = Math.hypot(me.x - v.doorX, me.z - v.doorZ), inPark = (() => { const [a, b] = v.local(me.x, me.z); return v.indoor ? Math.abs(a) < v.box.W / 2 && b < -v.box.D / 2 && b > -v.box.D / 2 - 18 : Math.abs(a) < 45 && b < -v.box.D / 2 - 6 && b > -v.box.D / 2 - 36; })();
        if ((dd < 9 || inPark) && Math.abs(car?.sp || 0) < 3) { this.offer = v; break; }
      }
      if (this.offer && this._offered !== this.offer) { this._offered = this.offer; G.hud?.toast?.(`${KART_BRAND} · ${this.offer.name}: race karts for £${this.offer.price} (G / D-pad down, or the button)`, 4); }
      if (!this.offer) this._offered = null;
    }
    // a session: the race's lights on the gantry, the timing screen
    const S = this.session;
    if (S && S.v.built) {
      const lamps = S.v.built.lights;
      if (R && R.V.kart === S.v) {
        const lit = R.state === 'countdown' ? Math.max(0, Math.min(5, Math.floor((R.t + 4) / 0.75))) : 0, go = R.state !== 'countdown' && R.t < 3;
        lamps.forEach((m, k) => { const on = go || k < lit; m.emissive.setHex(!on ? 0x000000 : go ? 0x22ff44 : 0xff1a10); m.emissiveIntensity = on ? 3 : 0; m.color.setHex(on ? (go ? 0x0a4a12 : 0x4a0a08) : 0x220000); });
      }
      S.scrT = (S.scrT || 0) - dt; if (S.scrT <= 0) { S.scrT = 0.5; S.v.built.screen?.draw(R && R.V.kart === S.v ? R : null); }
    }
    // indoors, the hall's acoustic (audio.js): how far inside a hall the camera is
    const hv = this.venueAt(cam.x, cam.z, -1), inHall = hv && hv.indoor && cam.y < hv.floorY + hv.T.hall.H ? 1 : 0;
    this.hall += (inHall - this.hall) * Math.min(1, dt * 3);
    this.hallVenue = hv && hv.indoor ? hv : null;
  }
  build(v) {
    const G = this.G;
    if (!v.indoor) {
      // the land under the track: wait for every tile it crosses
      for (let j = 0; j < v.L.n; j += 20) if (!G.tiles.tileAt(v.WX[j], v.WZ[j])) return;
      const n = v.L.n, ty = new Float32Array(n), sl = new Float32Array(n);
      for (let j = 0; j < n; j++) {
        const h = v.L.H[j], ux = -Math.sin(h), uz = Math.cos(h), hw = v.L.HW[j];
        const at = o => { const [x, z] = v.w(v.L.X[j] + ux * o, v.L.Z[j] + uz * o); return G.tiles.terrain(x, z) ?? 0; };
        const l = at(-hw), c = at(0), r = at(hw), mid = Math.max(c, (l + r) / 2);
        ty[j] = mid; sl[j] = (r - l) / (2 * hw);
      }
      // (eased along the track over ±6 m, and never below the land at the centre)
      const sm = new Float32Array(n);
      for (let j = 0; j < n; j++) { let a = 0; for (let k = -6; k <= 6; k++) a += ty[((j + k) % n + n) % n]; sm[j] = Math.max(a / 13, ty[j] - 0.02); }
      v.terrainY = sm; v.slope = sl;
      for (let j = 0; j < n; j++) v.WY[j] = sm[j];
      v._race = null;
    }
    const B = v.indoor ? buildIndoor(v) : buildOutdoor(v);
    G.scene.add(B.grp);
    // (the car park drapes onto the land)
    v.built = B;
    B.screen?.draw(null);
  }
  unbuild(v) {
    if (this.session?.v === v) return;
    this.G.scene.remove(v.built.grp);
    v.built.grp.traverse(o => { if (o.isMesh) { o.geometry.dispose(); const m = o.material; for (const k of ['map', 'emissiveMap']) m[k]?.dispose?.(); m.dispose?.(); } });
    v.built = null;
  }
  // ---------------------------------------------------------------- a session: in at the door, eight karts, out again
  async enter(v = this.offer) {
    const G = this.G, B = G.brothers, me = B.me; if (!v || this.session || G.racing?.race) return;
    if (G.wanted?.level) { G.hud.toast('Lose the police first'); return; }
    if (me.inside != null) { G.hud.toast('Go outside first'); return; }
    const cash = me.cash ?? 1500; if (cash < v.price) { G.hud.toast(`£${v.price} for a session: you're short`); return; }
    me.cash = cash - v.price;
    // your car (if you came in one) parked up in the car park; you, in a kart on the grid
    let mine = B.vehicleOf(me);
    if (mine && mine.model !== 'kart') {
      const [px, pz] = v.w(...v.parkL), hd = Math.atan2(v.nz, v.nx);
      mine.x = px; mine.z = pz; mine.heading = hd; mine.sp = mine.v = 0; if (mine.ph) { mine.ph.vx = mine.ph.vz = mine.ph.w = 0; }
      mine.player = false; mine.parked = true; mine.owner = mine.owner || me.short; mine.lights = false; mine.brake = false;
      me.vehicle = null; G.save?.markVehicle?.(mine);
    } else mine = null;
    if (!v.built) this.build(v);
    const R = v.race(), slot = R.grid[5];
    const kart = G.traffic.add({ id: 'kart-me-' + Date.now(), kind: 'parked', model: 'kart', paint: KART_LIVERIES[0].body, x: slot[0], y: v.WY[0], z: slot[1], heading: slot[2], parked: true, free: true, persistent: true });
    kart.parked = false; kart.player = true; kart.free = true; kart.hidden = false; kart.livery = 0; kart.fuel = 1; kart.noSave = true;
    if (!v.indoor) kart.tune = 'kartOut';
    me.vehicle = kart.id; G.carDyn.ph(kart);
    this.session = { v, kart, mine, t0: performance.now() };
    G.teleport?.(slot[0], slot[1], slot[2]);
    // (teleport puts you on the nearest road: back onto the grid)
    G.racing.placeCar(kart, slot[0], slot[1], slot[2], R.line[slot[3]]?.[1]);
    B.cam.yaw = slot[2] + Math.PI;
    G.hud.fade?.(`${KART_BRAND} · ${v.name}`);
    G.audio?.engineStart?.(kart);
    const t0 = performance.now();
    await new Promise(res => { const c = () => (!G._needGround && G.tiles.pending.size === 0 && v.built) || performance.now() - t0 > 12000 ? res() : setTimeout(c, 120); c(); });
    if (!this.session || B.vehicleOf(me) !== kart) return;
    if (!v.built) this.build(v);
    if (!v.built) { G.hud.toast('The track isn\'t ready: try again in a moment'); me.cash += v.price; this.leave(); return; }
    G.racing.placeCar(kart, slot[0], slot[1], slot[2], v.race().line[slot[3]]?.[1]);
    G.racing.start(v.race());
  }
  // racing.js: the race is over (or abandoned): out of the kart, back at the door, your car where you left it
  leave() {
    const G = this.G, S = this.session; if (!S) return;
    this.session = null;
    const B = G.brothers, me = B.me, v = S.v;
    if (G.traffic.byId.has(S.kart.id)) G.traffic.remove(S.kart);
    G.vehicleRenderer?.props?.drop?.(S.kart.id);
    me.vehicle = null;
    const out = v.indoor ? 9 : 8;   // (indoors: down the steps, onto the car park; outdoors: clear of the door canopy)
    me.x = v.doorX - v.nx * out; me.z = v.doorZ - v.nz * out; me.heading = v.doorHeading;
    me.y = G.tiles.ground(me.x, me.z) ?? me.y; B.cam.yaw = me.heading + Math.PI;
    G.hud.fade?.(`${KART_BRAND} · ${v.name}`);
    S.v.built?.screen?.draw(null);
  }
  // the map and the phone: every venue with its door
  list() { return this.venues.map(v => ({ id: v.id, name: v.name, x: v.doorX, z: v.doorZ, indoor: v.indoor, price: v.price, length: v.L.total, laps: v.T.laps, town: v.site.town })); }
  // from the map: there and into a kart
  async quick(id) {
    const v = this.byId.get(id); if (!v) return;
    const G = this.G; if (G.racing?.race) G.racing.end('abandoned');
    this.offer = v; return this.enter(v);
  }
}
