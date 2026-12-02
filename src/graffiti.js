// Urban street art & graffiti murals on bridge abutment/underpass walls and town-centre alleyways (v0.85).
// Procedurally painted onto cached transparent CanvasTextures (6 distinct Berkshire street-art styles) and
// streamed cleanly around G.focus so draw calls and memory stay tiny on mobile WebGPU / WebGL2.
import * as THREE from 'three/webgpu';

export const GRAFFITI_ZONES = [
  { id: 'reading',    x: -2400, z:  -480, r: 950 }, // Reading town centre & IDR underpasses
  { id: 'woodley',    x:  2200, z:   500, r: 750 }, // Woodley precinct & alleyways
  { id: 'caversham',  x: -2100, z: -1850, r: 650 }, // Caversham bridge & streets
  { id: 'earley',     x:  -650, z:  1350, r: 650 }, // Earley / London Road
  { id: 'wokingham',  x:  4400, z:  3100, r: 750 }, // Wokingham town centre
  { id: 'bracknell',  x:  8200, z:  4200, r: 850 }, // Bracknell town centre & underpasses
];

export const GRAFFITI_STYLES = [
  { text: 'GREEN COUNTY', sub: 'BERKSHIRE CREW', c1: '#38ff7a', c2: '#00e5ff', outline: '#0b0e12', accent: '#ffdd33', crown: true },
  { text: 'BERKS',        sub: '0118',           c1: '#ff2e93', c2: '#ffb800', outline: '#100814', accent: '#00f0ff', crown: true },
  { text: 'RDG 0118',     sub: 'UNDERGROUND',    c1: '#ff6a00', c2: '#ffee32', outline: '#120a06', accent: '#ff2a55', crown: false },
  { text: 'WOODLEY',      sub: 'STREET ART',     c1: '#a855f7', c2: '#22d3ee', outline: '#0e0818', accent: '#facc15', crown: false },
  { text: 'TRAP DAILY',   sub: 'FM 107.4',       c1: '#ff2244', c2: '#ff9900', outline: '#140608', accent: '#ffffff', crown: true },
  { text: 'NO LIMIT',     sub: 'UK · 24/7',      c1: '#00f5d4', c2: '#f15bb5', outline: '#091014', accent: '#fee440', crown: false },
];

// Deterministic integer hash for stable wall selection across streaming reloads
function hash2(x, z) {
  let h = (Math.imul(Math.round(x * 2), 374761393) ^ Math.imul(Math.round(z * 2), 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function inUrbanZone(x, z) {
  for (const zn of GRAFFITI_ZONES) {
    const dx = x - zn.x, dz = z - zn.z;
    if (dx * dx + dz * dz <= zn.r * zn.r) return true;
  }
  return false;
}

export class Graffiti {
  constructor(G) {
    this.G = G;
    this.group = new THREE.Group();
    this.group.name = 'graffiti';
    G.scene?.add?.(this.group);
    this.planeGeo = new THREE.PlaneGeometry(1, 1);
    this.mats = [];
    this.active = new Map(); // key -> { mesh, x, z }
    this.bridgeWalls = null;
    this._scanT = 0;
    this._lastX = 1e9;
    this._lastZ = 1e9;
    this._initMaterials();
  }

  _initMaterials() {
    if (typeof document === 'undefined') {
      for (const st of GRAFFITI_STYLES) {
        this.mats.push(new THREE.MeshBasicNodeMaterial({ color: st.c1, transparent: true, opacity: 0.92 }));
      }
      return;
    }
    for (let idx = 0; idx < GRAFFITI_STYLES.length; idx++) {
      const st = GRAFFITI_STYLES[idx];
      const c = document.createElement('canvas');
      c.width = 512; c.height = 256;
      const g = c.getContext('2d');
      g.clearRect(0, 0, 512, 256);

      // Soft spray-paint mist halo behind the piece
      const halo = g.createRadialGradient(256, 128, 22, 256, 128, 220);
      halo.addColorStop(0, st.accent + '66');
      halo.addColorStop(0.55, st.c2 + '33');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = halo;
      g.fillRect(0, 0, 512, 256);

      // Dynamic diagonal street-art swoosh / splatter dots
      g.save();
      g.translate(256, 132);
      g.rotate((idx % 2 === 0 ? -1 : 1) * 0.065);
      for (let d = 0; d < 28; d++) {
        const sx = ((d * 73 + idx * 41) % 420) - 210;
        const sy = ((d * 53 + idx * 29) % 160) - 80;
        const sr = 2 + (d % 5);
        g.fillStyle = d % 2 ? st.c1 : st.accent;
        g.globalAlpha = 0.75;
        g.beginPath();
        g.arc(sx, sy, sr, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;

      // Optional 3-point graffiti crown above the piece
      if (st.crown) {
        g.fillStyle = st.accent;
        g.strokeStyle = st.outline;
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(-46, -62);
        g.lineTo(-56, -96);
        g.lineTo(-20, -76);
        g.lineTo(0, -104);
        g.lineTo(20, -76);
        g.lineTo(56, -96);
        g.lineTo(46, -62);
        g.closePath();
        g.fill();
        g.stroke();
      }

      // 3D extruded wildstyle shadow + vibrant linear gradient fill + white highlights
      const fontSize = st.text.length > 9 ? 54 : 68;
      g.font = `900 italic ${fontSize}px Impact, "Arial Black", system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      for (let sh = 10; sh >= 1; sh -= 2) {
        g.fillStyle = st.outline;
        g.fillText(st.text, sh, sh);
      }
      const grad = g.createLinearGradient(0, -45, 0, 45);
      grad.addColorStop(0, st.c1);
      grad.addColorStop(1, st.c2);
      g.strokeStyle = st.outline;
      g.lineWidth = 14;
      g.strokeText(st.text, 0, 0);
      g.fillStyle = grad;
      g.fillText(st.text, 0, 0);
      g.strokeStyle = 'rgba(255,255,255,0.78)';
      g.lineWidth = 2.2;
      g.strokeText(st.text, -2, -3);

      // Spray-paint drips hanging off the bottom of letters
      for (let dr = 0; dr < 10; dr++) {
        const dx = -165 + dr * 36 + ((idx * 17 + dr * 11) % 14);
        const len = 14 + ((dr * 19 + idx * 7) % 34);
        g.fillStyle = dr % 2 ? st.c2 : st.c1;
        g.fillRect(dx, 26, 4.5, len);
        g.beginPath();
        g.arc(dx + 2.25, 26 + len, 3.2, 0, Math.PI * 2);
        g.fill();
      }

      // Secondary stencil tag underneath
      g.font = 'bold 20px system-ui, sans-serif';
      g.lineWidth = 5;
      g.strokeStyle = st.outline;
      g.strokeText(st.sub, 0, 62);
      g.fillStyle = st.accent;
      g.fillText(st.sub, 0, 62);
      g.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshStandardNodeMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.08,
        roughness: 0.85,
        metalness: 0.02,
        depthWrite: false,
      });
      mat.polygonOffset = true;
      mat.polygonOffsetFactor = -3;
      mat.polygonOffsetUnits = -3;
      this.mats.push(mat);
    }
  }

  _collectBridgeWalls() {
    const net = this.G.net;
    if (!net?.edges) return;
    this.bridgeWalls = [];
    for (const e of net.edges) {
      if (!e || (!e.bridge && !(e.layer > 0))) continue;
      const pts = e.pts;
      if (!pts || pts.length < 4) continue;
      const hw = (e.hw || 4.2) + 0.42;
      // Place graffiti murals on both abutment ends of each bridge / elevated flyover
      for (const endIdx of [0, pts.length - 2]) {
        const x0 = pts[endIdx], z0 = pts[endIdx + 1];
        const x1 = endIdx === 0 ? pts[2] : pts[endIdx - 2];
        const z1 = endIdx === 0 ? pts[3] : pts[endIdx - 1];
        const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1;
        // Outward side normal perpendicular to bridge direction
        const nx = -dz / l, nz = dx / l;
        for (const side of [-1, 1]) {
          const wx = x0 + nx * hw * side, wz = z0 + nz * hw * side;
          const h = hash2(wx, wz);
          if ((h % 100) > 62) continue; // ~62% of bridge abutments tagged
          this.bridgeWalls.push({
            key: `br_${Math.round(wx)}_${Math.round(wz)}`,
            x: wx, z: wz,
            nx: nx * side, nz: nz * side,
            w: 4.4, h: 2.1,
            style: h % this.mats.length,
          });
        }
      }
    }
  }

  _spawnMural(key, x, y, z, nx, nz, w, h, styleIdx) {
    if (this.active.has(key) || this.active.size >= 48) return;
    const mat = this.mats[styleIdx % this.mats.length];
    if (!mat) return;
    const mesh = new THREE.Mesh(this.planeGeo, mat);
    mesh.scale.set(w, h, 1);
    mesh.position.set(x + nx * 0.06, y, z + nz * 0.06);
    mesh.rotation.y = Math.atan2(nx, nz);
    mesh.renderOrder = 2;
    this.group.add(mesh);
    this.active.set(key, { mesh, x, z });
  }

  update(dt) {
    const G = this.G;
    const f = G.focus || G.brothers?.me;
    if (!f) return;
    if (!this.bridgeWalls && G.net?.edges) this._collectBridgeWalls();
    if ((this._scanT -= dt) > 0) return;
    this._scanT = 1.1;

    const fx = f.x, fz = f.z;
    // Prune murals further than 210 m away
    for (const [k, item] of this.active) {
      if (Math.hypot(item.x - fx, item.z - fz) > 210) {
        this.group.remove(item.mesh);
        this.active.delete(k);
      }
    }
    if (Math.hypot(fx - this._lastX, fz - this._lastZ) < 18 && this.active.size > 0) return;
    this._lastX = fx; this._lastZ = fz;

    // 1) Bridge underpass & abutment murals
    if (this.bridgeWalls) {
      for (const bw of this.bridgeWalls) {
        if (this.active.size >= 48) break;
        if (Math.hypot(bw.x - fx, bw.z - fz) > 165) continue;
        const gy = G.tiles?.heightAt?.(bw.x, bw.z) ?? G.tiles?.ground?.(bw.x, bw.z);
        if (gy == null) continue;
        this._spawnMural(bw.key, bw.x, gy + 1.55, bw.z, bw.nx, bw.nz, bw.w, bw.h, bw.style);
      }
    }

    // 2) Town-centre alleyway & side-wall building murals
    if (G.tiles?.buildingsNear && inUrbanZone(fx, fz)) {
      G.tiles.buildingsNear(fx, fz, 130, (P, s, n, top, base) => {
        if (this.active.size >= 48 || top - base < 3.0 || n < 3) return;
        // Compute polygon signed area to guarantee outward-facing wall normals
        let area2 = 0;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          area2 += P[(s + j) * 2] * P[(s + i) * 2 + 1] - P[(s + i) * 2] * P[(s + j) * 2 + 1];
        }
        const ccw = area2 > 0 ? 1 : -1;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          if (this.active.size >= 48) return;
          const ax = P[(s + j) * 2], az = P[(s + j) * 2 + 1];
          const bx = P[(s + i) * 2], bz = P[(s + i) * 2 + 1];
          const ex = bx - ax, ez = bz - az, len = Math.hypot(ex, ez);
          if (len < 4.5 || len > 24) continue;
          const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
          const h = hash2(mx, mz);
          if ((h % 100) >= 24) continue; // ~24% of qualifying urban alleyway walls
          // Outward normal in (x, z)
          const nx = (ccw * ez) / len, nz = (-ccw * ex) / len;
          const key = `bld_${Math.round(mx)}_${Math.round(mz)}`;
          const mw = Math.min(4.6, len * 0.68);
          this._spawnMural(key, mx, base + 1.50, mz, nx, nz, mw, 2.0, h % this.mats.length);
        }
      });
    }
  }
}
