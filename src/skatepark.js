// (v1.1.4) Sonning Bay Skatepark: a concrete plaza on the sand west of Sonning Golden Sands, built from Meshy
// text-to-3D pieces (tools/props/meshy_game.py), each made on its own: a kidney bowl, a wooden mini ramp, a concrete
// mini pipe, a three-sided corner bank, a pyramid, a stair set, a kicker and two flat bars, plus a funbox with a
// grind ledge and the deck and bank up to the bowl's rim (made here). The plaza is a slab a little above the sand with
// a sloped apron all round, so you can roll (or walk, or ride a dirt bike) on and off it anywhere.
//
// The physics sees each piece through its riding surface: a height field sampled from the model from above (10 cm
// cells, skateparkFields.json), so the board rolls up the transitions, round the bowl and over the pyramid exactly
// where the model's surface is. tiles.extraDecks gets the plaza and the pieces (walking and driving on them); the
// walls are where the surface rises more than a step in a stride (blocked); the grind lines (the bars, the funbox's
// ledge, the coping) are lines boards.js snaps a grind to.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import FIELDS from './skateparkFields.json';

export const PARK = { name: 'Sonning Bay Skatepark', x: -4420, z: -6106, W: 70, D: 34, apron: 4 };
// pieces: local x (east) and z (south, towards the promenade; the sea is to the north), q = quarter turns
export const PIECES = [
  { id: 'bowl', x: -27, z: 7.0, q: 0 },
  { id: 'deck', x: -27, z: 1.0, q: 0, proc: { w: 11, d: 4, h: 2.2 } },            // the bowl's deck, its rim's height
  { id: 'bank', x: -27, z: -5.0, q: 0, proc: { w: 6, d: 8, h: 2.2, bank: 1 } },   // up to it from the plaza
  { id: 'stairs', x: -19.5, z: 0.75, q: 3 },                                     // down from the deck's east end
  { id: 'halfpipe', x: -8, z: 6, q: 0 },
  { id: 'minipipe', x: 6, z: 9, q: 1 },
  { id: 'corner', x: 26, z: 9, q: 2 },
  { id: 'pyramid', x: 22, z: -8, q: 0 },
  { id: 'funbox', x: 6, z: -7, q: 0, proc: { w: 5, d: 2.6, h: 0.6, ramps: 2.0 } },
  { id: 'kicker', x: -4, z: -9, q: 1 },
  { id: 'rail', x: -8, z: -3, q: 0 },
  { id: 'rail', x: 12, z: 1, q: 1 },
];
const CONCRETE = 0xb9b7b0, EDGE = 0x8f8d88;

// a height field: the surface's height in m above the piece's base at local (a, b), or null off it
function fieldOf(id) {
  const F = FIELDS[id]; if (!F) return null;
  if (!F.H) { const bin = atob(F.h), u = new Uint16Array(bin.length / 2); for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(2 * i) | bin.charCodeAt(2 * i + 1) << 8; F.H = u; }
  return F;
}
function sampleField(F, a, b) {
  const gx = (a - F.x0) / F.cell, gz = (b - F.z0) / F.cell;
  if (gx < 0 || gz < 0 || gx > F.nx - 1 || gz > F.nz - 1) return null;
  const i = Math.min(F.nx - 2, Math.floor(gx)), j = Math.min(F.nz - 2, Math.floor(gz)), fu = gx - i, fv = gz - j, H = F.H, nx = F.nx;
  const h00 = H[j * nx + i], h10 = H[j * nx + i + 1], h01 = H[(j + 1) * nx + i], h11 = H[(j + 1) * nx + i + 1];
  if (!h00 && !h10 && !h01 && !h11) return null;
  // (cells off the model are 0: a corner on the edge takes its neighbours' height, so the rim doesn't sag)
  const m = Math.max(h00, h10, h01, h11), v = k => (k ? k : m);
  const h = (v(h00) * (1 - fu) + v(h10) * fu) * (1 - fv) + (v(h01) * (1 - fu) + v(h11) * fu) * fv;
  return (h - 1) / 100;
}

export class Skatepark {
  constructor(G) {
    this.G = G; this.P = PARK; this.built = false; this.group = null; this.y = null;
    this.c = 1; this.s = 0;   // (the plaza isn't turned)
    this.pieces = PIECES.map(p => {
      const q = ((p.q % 4) + 4) % 4, F = p.proc ? null : fieldOf(p.id);
      // the piece's footprint in its own frame
      let hw, hd;
      if (F) { hw = Math.max(-F.x0, F.x0 + (F.nx - 1) * F.cell); hd = Math.max(-F.z0, F.z0 + (F.nz - 1) * F.cell); }
      else { hw = p.proc.w / 2; hd = p.proc.d / 2 + (p.proc.ramps || 0); if (p.proc.ramps) { hw = p.proc.w / 2 + p.proc.ramps; hd = p.proc.d / 2; } }
      const ex = q % 2 ? hd : hw, ez = q % 2 ? hw : hd;
      return { ...p, q, F, hw, hd, ex, ez };
    });
    this.lines = this.grindLines();
  }
  // world <-> plaza frame
  local(x, z) { return [x - this.P.x, z - this.P.z]; }
  world(a, b) { return [this.P.x + a, this.P.z + b]; }
  // (v1.2.8: no array made: every ground query in the county asks this)
  near(x, z, pad = 0) { const P = this.P; return Math.abs(x - P.x) < P.W / 2 + P.apron + pad && Math.abs(z - P.z) < P.D / 2 + P.apron + pad; }
  // a piece's own frame from the plaza's (quarter turns: q=1 turns its +x to the plaza's +z)
  pieceLocal(p, a, b) {
    const da = a - p.x, db = b - p.z;
    switch (p.q) { case 1: return [db, -da]; case 2: return [-da, -db]; case 3: return [-db, da]; default: return [da, db]; }
  }
  pieceToPlaza(p, u, v) {
    switch (p.q) { case 1: return [p.x - v, p.z + u]; case 2: return [p.x - u, p.z - v]; case 3: return [p.x + v, p.z - u]; default: return [p.x + u, p.z + v]; }
  }
  // a made piece's surface (the bowl's deck, the bank up to it, the funbox)
  procHeight(p, u, v) {
    const P = p.proc;
    if (P.bank) { if (Math.abs(u) > P.w / 2 || Math.abs(v) > P.d / 2) return null; return P.h * (v + P.d / 2) / P.d; }   // rises to +v
    if (P.ramps) {
      if (Math.abs(v) > P.d / 2) return null;
      const au = Math.abs(u); if (au <= P.w / 2) return P.h;
      if (au <= P.w / 2 + P.ramps) return P.h * (1 - (au - P.w / 2) / P.ramps);
      return null;
    }
    if (Math.abs(u) > P.w / 2 || Math.abs(v) > P.d / 2) return null;
    return P.h;
  }
  // the height of what's under (x, z): the plaza, the pieces on it, the apron down to the sand; null off it
  heightAt(x, z) {
    if (this.y == null) return null;
    const [a, b] = this.local(x, z), P = this.P, hw = P.W / 2, hd = P.D / 2;
    const ox = Math.max(0, Math.abs(a) - hw), oz = Math.max(0, Math.abs(b) - hd);
    if (ox > P.apron || oz > P.apron) return null;
    if (ox > 0 || oz > 0) {
      const t = Math.max(ox, oz) / P.apron, g = this.G.tiles.terrain(x, z);
      if (g == null) return null;
      return this.y + (g - this.y) * t;
    }
    let h = this.y;
    for (const p of this.pieces) {
      if (p.id === 'rail' || Math.abs(a - p.x) > p.ex || Math.abs(b - p.z) > p.ez) continue;   // (a bar is for grinding, not rolling on)
      const [u, v] = this.pieceLocal(p, a, b), s = p.F ? sampleField(p.F, u, v) : this.procHeight(p, u, v);
      if (s != null && this.y + s > h) h = this.y + s;
    }
    return h;
  }
  // tiles.extraDecks
  decks(x, z, out) { if (!this.near(x, z)) return; const h = this.heightAt(x, z); if (h != null) out.push(h); }
  // on foot: a wall (the surface ahead more than a step above your feet) stops you
  blocks(x, z, y, step = 0.55) { if (!this.near(x, z)) return false; const h = this.heightAt(x, z); return h != null && h > y + step; }
  // the lines a board grinds: [x0, z0, y0, x1, z1, y1] in world space
  grindLines() {
    const L = [];
    const add = (p, u0, v0, h0, u1, v1, h1) => { const [a0, b0] = this.pieceToPlaza(p, u0, v0), [a1, b1] = this.pieceToPlaza(p, u1, v1); const [x0, z0] = this.world(a0, b0), [x1, z1] = this.world(a1, b1); L.push({ x0, z0, y0: h0, x1, z1, y1: h1, kind: p.id }); };
    for (const p of this.pieces) {
      if (p.id === 'rail') add(p, -1.7, 0, 0.45, 1.7, 0, 0.45);
      if (p.id === 'funbox') for (const v of [-1.3, 1.3]) add(p, -2.5, v, 0.6, 2.5, v, 0.6);
      if (p.id === 'deck') add(p, -5.5, -2, 2.2, 5.5, -2, 2.2);   // (the deck's front edge, over the bank)
    }
    // the coping: where a piece's field reaches its top along each side (the mini ramp's and the mini pipe's lips)
    for (const p of this.pieces) {
      if (p.id !== 'halfpipe' && p.id !== 'minipipe') continue;
      const F = p.F; let top = 0; for (const h of F.H) top = Math.max(top, h); top = (top - 1) / 100;
      for (const side of [-1, 1]) {
        // the lip: the first cell from the middle out whose height is within 4 cm of the top
        let lip = null;
        for (let k = 0; k < F.nx / 2; k++) { const u = side * k * F.cell, h = sampleField(F, u, 0); if (h != null && h > top - 0.04) { lip = u; break; } }
        if (lip != null) add(p, lip, F.z0 + 0.4, top, lip, F.z0 + (F.nz - 1) * F.cell - 0.4, top);
      }
    }
    for (const l of L) { l.dx = l.x1 - l.x0; l.dz = l.z1 - l.z0; l.len = Math.hypot(l.dx, l.dz); l.ux = l.dx / l.len; l.uz = l.dz / l.len; }
    return L;
  }
  // the nearest grind line to (x, z, y): within r across and dy above; {l, t (0..1), d, y}
  grindNear(x, z, y, r = 0.4, dyMax = 0.5) {
    let best = null;
    for (const l of this.lines) {
      const px = x - l.x0, pz = z - l.z0, t = (px * l.ux + pz * l.uz) / l.len;
      if (t < 0.02 || t > 0.98) continue;
      const cx = l.x0 + l.dx * t, cz = l.z0 + l.dz * t, d = Math.hypot(x - cx, z - cz), ly = this.y + l.y0 + (l.y1 - l.y0) * t;
      if (d > r || y < ly - 0.15 || y > ly + dyMax) continue;
      if (!best || d < best.d) best = { l, t, d, y: ly };
    }
    return best;
  }
  // ---------------------------------------------------------------- building
  update() {
    const G = this.G, cam = G.camera.position;
    const d = Math.hypot(cam.x - this.P.x, cam.z - this.P.z);
    if (!this.built && d < 600) this.build();
    else if (this.built && d > 900) this.unbuild();
    this.hook();
  }
  // the plaza and the pieces as decks, added to the tiles' deck sources once (tiles.js addDecks; v1.2.8, see karting.js)
  hook() {
    const T = this.G.tiles; if (!T || this._hooked) return;
    this._hooked = true;
    const fn = (x, z, out) => { this.decks(x, z, out); return out; };
    if (T.addDecks) T.addDecks(fn);
    else { const prev = T.extraDecks; T.extraDecks = (x, z, out) => { if (prev) prev(x, z, out); return fn(x, z, out); }; }
  }
  build() {
    const G = this.G, T = G.tiles, P = this.P;
    // the slab sits just over the highest sand under it (once the land there has loaded)
    let top = -1e9;
    for (let a = -P.W / 2; a <= P.W / 2; a += 2) for (let b = -P.D / 2; b <= P.D / 2; b += 2) { const g = T.terrain(P.x + a, P.z + b); if (g == null) return; top = Math.max(top, g); }
    this.y = top + 0.12; this.built = true;
    const g = this.group = new THREE.Group(); g.name = 'skatepark'; G.scene.add(g);
    g.add(this.slabMesh());
    const loader = new GLTFLoader();
    for (const p of this.pieces) {
      const [a, b] = [p.x, p.z], [x, z] = this.world(a, b);
      if (p.proc) { const m = this.procMesh(p); m.position.set(x, this.y, z); m.rotation.y = -p.q * Math.PI / 2; g.add(m); continue; }
      loader.load(`props/skatepark/${p.id}.glb`, gl => {
        if (!this.built) return;
        const o = gl.scene; o.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
        o.position.set(x, this.y, z); o.rotation.y = -p.q * Math.PI / 2; g.add(o);
      }, undefined, e => console.warn('skatepark piece', p.id, e));
    }
    g.add(this.signMesh());
    G.hud?.toast?.(`${P.name}: boards at the gate (G / D-pad down to take one)`, 4);
  }
  unbuild() {
    if (!this.group) return;
    this.G.scene.remove(this.group);
    this.group.traverse(n => { if (n.isMesh) { n.geometry.dispose(); } });
    this.group = null; this.built = false;
  }
  // the slab and its apron: a concrete plate on the sand, its edge sloping down to the sand all round
  slabMesh() {
    const T = this.G.tiles, P = this.P, pos = [], col = [], c0 = new THREE.Color(CONCRETE), c1 = new THREE.Color(EDGE);
    const quad = (a, b, c, d, cc) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) col.push(cc.r, cc.g, cc.b); };
    const hw = P.W / 2, hd = P.D / 2, y = this.y, A = P.apron;
    quad([P.x - hw, y, P.z - hd], [P.x - hw, y, P.z + hd], [P.x + hw, y, P.z + hd], [P.x + hw, y, P.z - hd], c0);
    // the apron, in 2 m strips round the edge, down to the sand (a little into it)
    const sand = (x, z) => (T.terrain(x, z) ?? y) - 0.05;
    const edge = (x0, z0, x1, z1, nx, nz) => {
      const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2);
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0, bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
        quad([ax, y, az], [ax + nx * A, sand(ax + nx * A, az + nz * A), az + nz * A], [bx + nx * A, sand(bx + nx * A, bz + nz * A), bz + nz * A], [bx, y, bz], c1);
      }
    };
    edge(P.x - hw, P.z - hd, P.x + hw, P.z - hd, 0, -1); edge(P.x + hw, P.z + hd, P.x - hw, P.z + hd, 0, 1);
    edge(P.x + hw, P.z - hd, P.x + hw, P.z + hd, 1, 0); edge(P.x - hw, P.z + hd, P.x - hw, P.z - hd, -1, 0);
    // the corners
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const cx = P.x + sx * hw, cz = P.z + sz * hd;
      quad([cx, y, cz], [cx + sx * A, sand(cx + sx * A, cz), cz], [cx + sx * A, sand(cx + sx * A, cz + sz * A), cz + sz * A], [cx, y, cz + sz * A].map((v, i) => i === 1 ? sand(cx, cz + sz * A) : v), c1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }));
    m.receiveShadow = true; return m;
  }
  // the made pieces: the bowl's deck (a block with steel coping on its edge), the bank up to it, the funbox
  procMesh(p) {
    const P = p.proc, g = new THREE.Group(), mat = new THREE.MeshStandardNodeMaterial({ color: CONCRETE, roughness: 0.9 }), steel = new THREE.MeshStandardNodeMaterial({ color: 0x9aa0a6, roughness: 0.35, metalness: 0.8 });
    const add = (geo, m = mat) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    if (P.bank) {
      // a wedge: rising along +z from 0 to h
      const s = new THREE.Shape([new THREE.Vector2(-P.d / 2, 0), new THREE.Vector2(P.d / 2, 0), new THREE.Vector2(P.d / 2, P.h)]);
      const geo = new THREE.ExtrudeGeometry(s, { depth: P.w, bevelEnabled: false }); geo.translate(0, 0, -P.w / 2); geo.rotateY(-Math.PI / 2);
      add(geo);
    } else if (P.ramps) {
      add(new THREE.BoxGeometry(P.w, P.h, P.d).translate(0, P.h / 2, 0));
      for (const sd of [-1, 1]) {
        const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(P.ramps, 0), new THREE.Vector2(0, P.h)]);
        const geo = new THREE.ExtrudeGeometry(s, { depth: P.d, bevelEnabled: false }); geo.translate(0, 0, -P.d / 2);
        const o = add(geo); o.position.x = sd * P.w / 2; if (sd < 0) o.rotation.y = Math.PI;
      }
      // the grind ledges: angle iron along both long edges
      for (const v of [-1, 1]) add(new THREE.BoxGeometry(P.w, 0.05, 0.06).translate(0, P.h - 0.02, v * (P.d / 2 - 0.02)), steel);
    } else {
      add(new THREE.BoxGeometry(P.w, P.h, P.d).translate(0, P.h / 2, 0));
      add(new THREE.CylinderGeometry(0.035, 0.035, P.w, 8).rotateZ(Math.PI / 2).translate(0, P.h, -P.d / 2), steel);
    }
    return g;
  }
  // a sign at the gate (the south side, by the promenade)
  signMesh() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#1d2a33'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#f2c230'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.fillText('SONNING BAY', 256, 60);
    x.fillStyle = '#ffffff'; x.font = 'bold 36px sans-serif'; x.fillText('SKATEPARK', 256, 108);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group();
    // (two faces back to back, so it reads the right way round from either side)
    const mat = new THREE.MeshBasicNodeMaterial({ map: t });
    for (const r of [0, Math.PI]) { const board = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), mat); board.position.y = 2.6; board.rotation.y = r; g.add(board); }
    for (const s of [-1.8, 1.8]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.1, 8), new THREE.MeshStandardNodeMaterial({ color: 0x333333 })); post.position.set(s, 1.55, -0.02); g.add(post); }
    const [x0, z0] = this.world(0, this.P.D / 2 + 1.2); g.position.set(x0, this.y, z0); g.rotation.y = Math.PI;
    return g;
  }
}
