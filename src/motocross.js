// (v1.3.1) The motorbike venues (motoTracks.js): Hollow Wood Scramble in the woods east of Wokingham, Winnersh
// Supercross, Smallmead Speedway. Each is built in Blender (tools/racing/moto_blender.py -> props/moto/<id>.glb) from the
// same rows the bikes ride on (world/moto/<id>.json: the track's surface across each metre of it, jumps, berms and
// banking included), so what you see is what you land on. Loaded when you come within 650 m, let go beyond 1 km (not
// while you're racing there). Ridden free or raced (racing.js: each venue's line, grid, laps and riders).
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MOTO_TRACKS } from './motoTracks.js';
import { MOTO_SITES } from './motoSites.js';
import { motoVenue } from './motoPlots.js';
import { prepare } from './racing.js';

const CELL = 8, NEAR = 650, FAR = 1000;
// grip on each dirt (a scrambler's knobblies; anything else slithers about), rolling resistance
const SURF = { loam: [0.82, 0.035], clay: [0.86, 0.03], shale: [0.66, 0.045] };
const WALL_T = 0.3;

class MotoVenue {
  constructor(G, id) {
    this.G = G; this.id = id; this.T = MOTO_TRACKS[id]; this.site = MOTO_SITES[id];
    this.V = prepare(motoVenue(id));
    this.group = null; this.data = null; this.loading = false; this.walls = [];
  }
  get ready() { return !!(this.group && this.data); }
  async load() {
    if (this.loading || this.group) return; this.loading = true;
    try {
      const [J, gltf] = await Promise.all([
        fetch(`world/moto/${this.id}.json`).then(r => r.json()),
        new GLTFLoader().loadAsync(`props/moto/${this.id}.glb`),
      ]);
      if (!this.loading) return;   // (let go while it loaded)
      this.index(J);
      const g = gltf.scene, s = this.site;
      g.name = this.T.name; g.position.set(s.x, J.y0, s.z); g.rotation.y = -s.ang;
      g.traverse(o => {
        if (!o.isMesh) return;
        const flat = /track|floor|infield|ground|pad/.test(o.name + (o.material?.name || ''));
        o.receiveShadow = true; o.castShadow = !flat;
        const m = o.material; if (m?.map) { m.map.anisotropy = 8; m.map.needsUpdate = true; }
      });
      g.updateMatrixWorld(true);
      this.group = g; this.G.scene.add(g);
      this.buildWalls();
      // the race venue's heights from the track's own (the same object: the phone, the map and racing hold it)
      const ci = (J.off.length - 1) >> 1;
      Object.assign(this.V, prepare(motoVenue(this.id, i => this.Y[i * this.K + ci])));
      this.V._gy = null;
    } catch (e) { console.warn('moto venue', this.id, e); }
    this.loading = false;
  }
  dispose() {
    this.loading = false;
    if (!this.group) return;
    this.G.scene.remove(this.group);
    this.group.traverse(n => { if (n.isMesh) { n.geometry?.dispose(); const m = n.material; if (m) { m.map?.dispose(); m.dispose(); } } });
    this.group = null; this.data = null; this.walls = []; this.wallCell = null;
  }
  // the rows in a grid of cells (each row's segment in every cell its skirt reaches)
  index(J) {
    const n = J.rows.length, K = J.off.length, Y = new Float32Array(n * K);
    for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) Y[i * K + k] = J.y0 + J.y[i][k] / 100;
    const X = new Float32Array(n), Z = new Float32Array(n);
    for (let i = 0; i < n; i++) { X[i] = J.rows[i][0]; Z[i] = J.rows[i][1]; }
    const grid = new Map(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, pad = Math.max(J.skirt[i], J.skirt[j]) + 0.5;
      const a0 = Math.floor((Math.min(X[i], X[j]) - pad) / CELL), a1 = Math.floor((Math.max(X[i], X[j]) + pad) / CELL);
      const b0 = Math.floor((Math.min(Z[i], Z[j]) - pad) / CELL), b1 = Math.floor((Math.max(Z[i], Z[j]) + pad) / CELL);
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const k = a * 65536 + b; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); }
      x0 = Math.min(x0, X[i] - pad); x1 = Math.max(x1, X[i] + pad); z0 = Math.min(z0, Z[i] - pad); z1 = Math.max(z1, Z[i] + pad);
    }
    this.n = n; this.K = K; this.Y = Y; this.X = X; this.Z = Z; this.off = J.off; this.skirt = J.skirt; this.grid = grid;
    this.box = [x0, x1, z0, z1]; this.data = J;
  }
  // the nearest row segment to (x, z): its row, how far along it (0-1), and the offset across (+ right)
  nearest(x, z) {
    const B = this.box; if (!B || x < B[0] || x > B[1] || z < B[2] || z > B[3]) return null;
    const l = this.grid.get(Math.floor(x / CELL) * 65536 + Math.floor(z / CELL)); if (!l) return null;
    const { X, Z, n } = this; let best = null, bd = 1e18;
    for (const i of l) {
      const j = (i + 1) % n, ex = X[j] - X[i], ez = Z[j] - Z[i], L2 = ex * ex + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((x - X[i]) * ex + (z - Z[i]) * ez) / L2)), rx = x - X[i] - ex * t, rz = z - Z[i] - ez * t, d = rx * rx + rz * rz;
      if (d < bd) { bd = d; const L = Math.sqrt(L2); best = { i, j, t, off: (-ez * rx + ex * rz) / L, d: Math.sqrt(d) }; }
    }
    return best;
  }
  lat(i, k) { return k === 0 ? -this.skirt[i] : k === this.K - 1 ? this.skirt[i] : this.off[k]; }
  heightAt(x, z) {
    const q = this.nearest(x, z); if (!q) return null;
    const { i, j, t, off } = q, sk = this.skirt[i] * (1 - t) + this.skirt[j] * t;
    if (Math.abs(off) > sk) return null;
    const K = this.K, at = r => {
      let k = 0; while (k < K - 2 && off > this.lat(r, k + 1)) k++;
      const a = this.lat(r, k), b = this.lat(r, k + 1), f = Math.max(0, Math.min(1, (off - a) / (b - a || 1)));
      return [this.Y[r * K + k] * (1 - f) + this.Y[r * K + k + 1] * f, k];
    };
    const [ya, ka] = at(i), [yb] = at(j), y = ya * (1 - t) + yb * t;
    // (the skirt's foot runs under the ground: the ground, where it's higher)
    if (ka === 0 || ka === K - 2) { const g = this.G.tiles.terrain?.(x, z); if (g != null && g > y) return g; }
    return y;
  }
  onTrack(x, z, pad = 0) { const q = this.nearest(x, z); return !!q && Math.abs(q.off) < this.T.hw + pad; }
  // the speedway's board fence round the outside; the supercross's tuff blocks either side of the lanes
  buildWalls() {
    const kind = this.T.kind; if (kind === 'enduro') return;
    const { X, Z, n, K } = this, hw = this.T.hw, sides = kind === 'speedway' ? [[hw + 0.5, 1.3]] : [[hw + 0.45, 0.62], [-hw - 0.45, 0.62]];
    this.wallCell = new Map();
    const step = kind === 'speedway' ? 2 : 2;
    for (const [o, tall] of sides) {
      let prev = null;
      for (let s = 0; s <= n; s += step) {
        const i = s % n, j = (i + 1) % n, h = Math.atan2(Z[j] - Z[i], X[j] - X[i]), x = X[i] - Math.sin(h) * o, z = Z[i] + Math.cos(h) * o;
        const g = this.G.tiles.terrain?.(x, z), y = g ?? this.Y[i * K + (o < 0 ? 1 : K - 2)];
        // (a tuff block line broken where it would cross the track elsewhere: the start straight's gate, a hairpin's mouth)
        const cut = kind === 'supercross' && this.crosses(x, z, i);
        const p = cut ? null : [x, z, y];
        if (prev && p) this.addWall(prev[0], prev[1], p[0], p[1], Math.min(prev[2], p[2]), tall);
        prev = p;
      }
    }
  }
  crosses(x, z, i) {
    const l = this.grid.get(Math.floor(x / CELL) * 65536 + Math.floor(z / CELL)); if (!l) return false;
    const { X, Z, n } = this, hw = this.T.hw;
    for (const k of l) { const di = Math.min(Math.abs(k - i), n - Math.abs(k - i)); if (di < 12) continue; if (Math.hypot(X[k] - x, Z[k] - z) < hw + 0.2) return true; }
    return false;
  }
  addWall(x1, z1, x2, z2, y, tall) {
    const w = { k: 'wall', P: new Float32Array([x1, z1, x2, z2]), s: 0, n: 2, T: WALL_T, y, tall };
    this.walls.push(w);
    const a0 = Math.floor(Math.min(x1, x2) / CELL), a1 = Math.floor(Math.max(x1, x2) / CELL), b0 = Math.floor(Math.min(z1, z2) / CELL), b1 = Math.floor(Math.max(z1, z2) / CELL);
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const k = a * 65536 + b; let l = this.wallCell.get(k); if (!l) this.wallCell.set(k, l = []); l.push(w); }
  }
  gather(v, r, out) {
    if (!this.wallCell || !this.box) return;
    const B = this.box; if (v.x < B[0] - r || v.x > B[1] + r || v.z < B[2] - r || v.z > B[3] + r) return;
    const seen = this._ws || (this._ws = new Set()); seen.clear();
    for (let a = Math.floor((v.x - r) / CELL); a <= Math.floor((v.x + r) / CELL); a++) for (let b = Math.floor((v.z - r) / CELL); b <= Math.floor((v.z + r) / CELL); b++) {
      const l = this.wallCell.get(a * 65536 + b); if (!l) continue;
      for (const w of l) { if (seen.has(w)) continue; seen.add(w); if (v.y > w.y + w.tall || v.y < w.y - 1.5) continue; out.push(w); }
    }
  }
}

export class Motocross {
  constructor(G) {
    this.G = G;
    this.list = Object.keys(MOTO_SITES).filter(id => MOTO_TRACKS[id]).map(id => new MotoVenue(G, id));
    this.venues = this.list.map(m => m.V);
    G.tiles.addDecks?.((x, z, out) => { const y = this.heightAt(x, z); if (y != null) out.push(y); });
  }
  of(V) { return V && this.list.find(m => m.V === V || m.V.id === V.id) || null; }
  // is this venue's track built and its heights in (a race can start there)
  ready(V) { return !!this.of(V)?.ready; }
  // (any venue built: the old single-venue flag)
  get group() { return this.list.find(m => m.group)?.group || null; }
  update() {
    const G = this.G, p = G.brothers?.me; if (!p) return;
    const racing = G.racing?.race?.V;
    for (const m of this.list) {
      const d = Math.hypot(p.x - m.site.x, p.z - m.site.z);
      if (d < NEAR && !m.group) m.load();
      else if (d > FAR && (m.group || m.loading) && racing !== m.V) m.dispose();
    }
  }
  heightAt(x, z) {
    for (const m of this.list) if (m.data) { const y = m.heightAt(x, z); if (y != null) return y; }
    return null;
  }
  venueAt(x, z, pad = 0) { for (const m of this.list) if (m.data && m.onTrack(x, z, pad)) return m; return null; }
  gather(v, r, out) { for (const m of this.list) m.gather(v, r, out); }
  surface(v, ph) {
    const m = this.venueAt(v.x, v.z, 2.5); if (!m) return false;
    const wet = this.G.world?.s?.wet || 0, snow = this.G.world?.s?.snowCover || 0, [mu, crr] = SURF[m.T.surface] || SURF.loam;
    ph.surf = (v.model === 'dirtbike' ? mu : mu * 0.7) * (1 - 0.32 * wet) * (1 - 0.36 * snow);
    ph.crr = v.model === 'dirtbike' ? crr : crr * 1.9; ph.soft = true; ph.water = 0;
    return true;
  }
}
