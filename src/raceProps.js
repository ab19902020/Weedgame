// The race furniture (racing.js, raceFx.js), done the way the big open-world racers do it: virtual flags, not boxes.
//   checkpoint   (v1.7.5) a solid arch of light over the road, its number above it and a light strip across the road;
//                cyan for the next one, a thinner violet one for the one after; going through it the arch flashes
//                white and swells away from you, with a ring on the road (GateBurst)
//   start/finish chequered feather flags, a waving holographic banner over the road (START, FINISH, START · FINISH)
//                and a chequered strip painted across the tarmac
//   on screen    a flag waved across the screen: green at the lights, chequered at the finish
// All the cloth moves in the vertex shader (travelling waves out along it, more at the free edge), so a gate is a few
// meshes and three shared materials.
import * as THREE from 'three/webgpu';
import { float, vec3, uv, sin, cos, fract, abs, step, smoothstep, mix, max, min, sqrt, pow, clamp, positionLocal, texture, uniform } from 'three/tsl';
import { U } from './env.js';

const idx = (R, i) => R.loop ? ((i % R.n) + R.n) % R.n : Math.max(0, Math.min(R.n - 1, i));
export const FLAG_H = 6.2, FLAG_W = 1.9;

let GEO = null;
function geos() {
  if (GEO) return GEO;
  // the cloth: u from the pole (0) to the free edge (1), v from the foot (0) to the top (1), lying across the road
  // (z) so it faces the driver; the ripple pushes it along x
  const flag = new THREE.PlaneGeometry(1, 1, 14, 28); flag.translate(0.5, 0.5, 0); flag.rotateY(-Math.PI / 2);
  const banner = new THREE.PlaneGeometry(1, 1, 32, 4); banner.rotateY(-Math.PI / 2);
  const strip = new THREE.PlaneGeometry(1, 1); strip.rotateX(-Math.PI / 2);
  const pole = new THREE.CylinderGeometry(0.045, 0.06, 1, 8); pole.translate(0, 0.5, 0);
  const base = new THREE.CylinderGeometry(0.32, 0.4, 0.14, 16); base.translate(0, 0.07, 0);
  const ring = new THREE.PlaneGeometry(1, 1); ring.rotateX(-Math.PI / 2);
  // unit-radius arch geometries shared across every gate (scaled by road half-width in RaceGate.set, zero mid-race mesh rebuilds)
  const arch = new THREE.TorusGeometry(1, 0.085, 8, 40, Math.PI); arch.rotateY(Math.PI / 2);
  return (GEO = { flag, banner, strip, pole, base, ring, arch });
}
// the ripple, and how the folds catch the light
const ripple = (amp = 1) => {
  const u = uv().x, v = uv().y, t = U.t, free = pow(u, float(1.3));
  const ph = v.mul(2.4).add(u.mul(5.2)).sub(t.mul(3.3));
  const wave = sin(ph).mul(0.17).add(sin(v.mul(5.1).add(u.mul(2.3)).sub(t.mul(5.3))).mul(0.06)).mul(free).mul(amp);
  const shade = float(0.82).add(cos(ph).mul(0.22).mul(free));
  return { wave, shade };
};
// the feather shape: up the pole, the top curving over to the free edge, the foot cut on a slant
function feather() {
  const u = uv().x, v = uv().y;
  // (v0.56: the top sweeps over from a lower point and the cloth narrows towards the foot, a teardrop rather than a
  // tall panel, so a gate never reads as a box from down the road)
  const top = sqrt(max(float(0), float(1).sub(pow(max(float(0), v.sub(0.5).div(0.5)), float(2)))));
  const e = min(clamp(v.div(0.2), 0, 1), top).mul(float(0.72).add(v.mul(0.28)));
  const inside = float(1).sub(smoothstep(e.sub(0.022), e, u)).mul(smoothstep(0.0, 0.012, v));
  const rim = max(float(1).sub(smoothstep(0.0, 0.075, e.sub(u))), float(1).sub(smoothstep(0.0, 0.06, u)));
  return { inside, rim, u, v };
}

let MATS = null;
export function materials() {
  if (MATS) return MATS;
  const holo = strength => {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const { wave, shade } = ripple(), { inside, rim, u, v } = feather(), t = U.t;
    m.positionNode = positionLocal.add(vec3(wave, 0, 0));
    // chevrons running up the middle of the cloth (go through here), fine scan lines, a bright hem
    const c = fract(v.mul(3.2).sub(abs(u.sub(0.5)).mul(1.2)).sub(t.mul(0.85)));
    const band = smoothstep(0.0, 0.05, c).mul(float(1).sub(smoothstep(0.16, 0.24, c)));
    const mid = float(1).sub(smoothstep(0.3, 0.38, abs(u.sub(0.5)))).mul(smoothstep(0.2, 0.28, v)).mul(float(1).sub(smoothstep(0.62, 0.7, v)));
    const scan = sin(v.mul(140).sub(t.mul(5))).mul(0.5).add(0.5);
    const glow = band.mul(mid);
    const depth = smoothstep(0.0, 0.5, u).mul(0.25);   // (deeper colour away from the pole)
    m.colorNode = mix(vec3(0.3, 0.92, 1), vec3(0.08, 0.45, 1), depth.mul(2)).mul(shade).mul(float(1.25).add(rim.mul(2.2)).add(glow.mul(1.8))).mul(strength * 0.55 + 0.45);
    m.opacityNode = inside.mul(float(0.5).add(glow.mul(0.45)).add(rim.mul(0.6)).add(scan.mul(0.06))).mul(strength);   // (v0.56: a touch more solid, to read against a bright sky)
    return m;
  };
  const chequer = () => {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const { wave, shade } = ripple(), { inside, rim, u, v } = feather();
    m.positionNode = positionLocal.add(vec3(wave, 0, 0));
    const sq = abs(step(0.5, fract(u.mul(2))).sub(step(0.5, fract(v.mul(6.5)))));   // (squares about a metre: they hold up at a distance)
    const base = mix(vec3(0.015, 0.015, 0.02), vec3(0.98, 0.98, 0.96), sq);
    m.colorNode = mix(base.mul(shade), vec3(1.7, 1.3, 0.4), rim.mul(0.4));
    m.opacityNode = inside.mul(0.97);
    return m;
  };
  const pole = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(1.6, 1.9, 2.1), fog: false });
  const base = new THREE.MeshStandardNodeMaterial({ color: 0x1b1e22, roughness: 0.5, metalness: 0.5 });
  // the light strip across the road: a glowing band with chevrons sliding through it the way you're going
  const strip = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  strip.polygonOffset = true; strip.polygonOffsetFactor = -4; strip.polygonOffsetUnits = -4;
  // (v0.56: chevrons pointing the way you're going, sliding through, soft along their length and fading out towards
  // the flags, so it reads as light painted on the road, not a slab)
  { const u = uv().x, v = uv().y, t = U.t;
    const across = float(1).sub(smoothstep(0.1, 0.5, abs(u.sub(0.5))));
    const ch = fract(u.mul(2.2).sub(abs(v.sub(0.5)).mul(5.5)).sub(t.mul(1.1)));
    const chev = smoothstep(0.0, 0.12, ch).mul(float(1).sub(smoothstep(0.32, 0.5, ch)));
    const ends = smoothstep(0, 0.16, v).mul(float(1).sub(smoothstep(0.84, 1, v)));
    strip.colorNode = vec3(0.4, 1.4, 2.0).mul(chev.mul(0.7).add(0.45));
    strip.opacityNode = across.mul(chev.mul(0.55).add(0.22)).mul(ends); }
  // the arch over the road: a tube of light with pulses chasing up one side and down the other
  // ((v1.7.5) the arch over the road: one solid tube of light, opaque, so it costs one cheap draw and no overdraw;
  // bright enough to bloom, with pulses chasing up one side and down the other; it reads from down the road)
  const arch = (col, k) => { const m = new THREE.MeshBasicNodeMaterial({ fog: false });
    const u = uv().x, v = uv().y, run = fract(u.mul(10).sub(U.t.mul(1.4))), pulse = smoothstep(0.0, 0.2, run).mul(float(1).sub(smoothstep(0.35, 0.6, run))).mul(0.7).add(0.55);
    const lip = float(0.75).add(abs(v.sub(0.5)).mul(0.5));   // (a little lighter round the tube's edges, so it isn't flat)
    m.colorNode = vec3(...col).mul(pulse).mul(lip).mul(k); return m; };
  return (MATS = { bright: holo(1), dim: holo(0.45), chequer: chequer(), pole, base, strip, archNext: arch([0.05, 0.72, 1.25], 1.15), archAfter: arch([0.7, 0.2, 0.95], 0.75), archFin: arch([1.3, 0.8, 0.1], 1.15) });
}
// the chequered strip on the tarmac: its own material per gate (squares stay square whatever the road's width)
function chequerStrip(width) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  m.polygonOffset = true; m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -4;
  const W = uniform(width), u = uv().x, v = uv().y;
  const sq = abs(step(0.5, fract(u.mul(2))).sub(step(0.5, fract(v.mul(W).div(0.9)))));
  m.colorNode = mix(vec3(0.03, 0.03, 0.035), vec3(0.95, 0.95, 0.92), sq);
  m.opacityNode = float(0.92);
  m.userData.W = W;
  return m;
}
// the banner over the road: the words in the middle of a chequered band, on a dark glass ground
const BANNERS = new Map();
function bannerTexture(text) {
  if (BANNERS.has(text)) return BANNERS.get(text);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 160); grd.addColorStop(0, 'rgba(6,10,16,0.95)'); grd.addColorStop(1, 'rgba(6,10,16,0.88)');
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 160);
  for (const y of [0, 140]) for (let x = 0; x < 1024 / 20; x++) for (let r = 0; r < 2; r++) { g.fillStyle = (x + r) % 2 ? '#111' : '#f5f5f5'; g.fillRect(x * 20, y + r * 10, 20, 10); }
  g.font = 'italic 900 92px GCSans,system-ui, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(80,200,255,0.9)'; g.shadowBlur = 22; g.fillStyle = '#ffffff'; g.fillText(text, 512, 82);
  g.shadowBlur = 0; g.lineWidth = 3; g.strokeStyle = 'rgba(120,220,255,0.9)'; g.strokeRect(2, 22, 1020, 116);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  BANNERS.set(text, t); return t;
}
function bannerMaterial(text) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const u = uv().x, t = U.t, tx = texture(bannerTexture(text), uv());
  m.positionNode = positionLocal.add(vec3(sin(u.mul(9).sub(t.mul(2.2))).mul(0.07), 0, 0));
  m.colorNode = tx.rgb.mul(1.35);
  m.opacityNode = tx.a;
  return m;
}

const NUMS = new Map();
function numTex(n) {
  if (NUMS.has(n)) return NUMS.get(n);
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  // ((v1.7.5) on a cyan disc with a white rim, the way the sat nav shows it: a white number alone was lost on the sky)
  g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill();
  g.beginPath(); g.arc(64, 64, 50, 0, Math.PI * 2); g.fillStyle = '#0a9fd8'; g.fill();
  g.font = 'italic 900 72px GCSans,system-ui, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = 'rgba(0,30,50,0.85)'; g.strokeText(String(n), 64, 68); g.fillStyle = '#ffffff'; g.fillText(String(n), 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; NUMS.set(n, t); return t;
}
// Pre-build checkpoint number textures and banner texture during race setup so zero canvases are allocated mid-race
export function prewarmRaceNums(maxN = 32) {
  for (let i = 1; i <= maxN; i++) numTex(i);
  bannerTexture('FINISH');
}
// ------------------------------------------------------------------ a gate: the flags, poles, strip, and a banner
export class RaceGate {
  constructor(scene, defaultBanner = 'FINISH') {
    const G = geos(), M = materials();
    this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    this.flags = [-1, 1].map(s => { const f = new THREE.Mesh(G.flag, M.bright); f.renderOrder = 4; f.userData.s = s; this.group.add(f); return f; });
    this.poles = [-1, 1].map(() => { const p = new THREE.Mesh(G.pole, M.pole); this.group.add(p); return p; });
    this.bases = [-1, 1].map(() => { const b = new THREE.Mesh(G.base, M.base); this.group.add(b); return b; });
    // ((v1.7.5) a checkpoint is now an arch of light, a number over it and a strip across the road: no feather flags,
    // pools of light or beams any more (all see-through, layered over each other, and dear on a phone mid-race); the
    // flags stay for a start or a finish, where they're chequered and you're meant to stop and look)
    this.arch = new THREE.Mesh(G.arch, M.archNext); this.group.add(this.arch);
    // (never culled: a handful of vertices, and it means the shaders are built on the grid while the gates are still
    // behind the camera, not the moment the lights go green)
    this.num = new THREE.Sprite(new THREE.SpriteMaterial({ map: numTex(1), transparent: true, depthWrite: false, fog: false })); this.num.renderOrder = 6; this.group.add(this.num);
    this.strip = new THREE.Mesh(G.strip, M.strip); this.strip.renderOrder = 3; this.group.add(this.strip);
    this.chqMat = chequerStrip(10);
    this.arch.frustumCulled = this.num.frustumCulled = this.strip.frustumCulled = false;
    this.banner = null;
    if (defaultBanner) {
      this.banner = new THREE.Mesh(G.banner, bannerMaterial(defaultBanner));
      this.banner.userData.words = defaultBanner; this.banner.renderOrder = 5; this.banner.visible = false;
      this.group.add(this.banner);
    }
    this.kind = null;
  }
  // kind: 'next' | 'after' | 'finish' | 'start' (with the banner's words)
  // k: how much bigger the flags are drawn (the next one grows with distance so it reads from far off)
  set(R, i, kind, words, y = R.Y[i], k = 1) {
    const M = materials(), g = this.group, a = idx(R, i - 1), b = idx(R, i + 1);
    const hd = Math.atan2(R.Z[b] - R.Z[a], R.X[b] - R.X[a]), w = Math.max(7.5, (R.HW[i] || 4) * 2 + 1.6);
    g.position.set(R.X[i], y, R.Z[i]); g.rotation.set(0, -hd, 0); g.visible = true;
    const chq = kind === 'finish' || kind === 'start', h = (kind === 'after' ? FLAG_H * 0.86 : FLAG_H) * k;
    this.flags.forEach((f, j) => {
      const s = f.userData.s;
      f.material = chq ? M.chequer : kind === 'after' ? M.dim : M.bright;
      f.position.set(0, 0.25, s * w / 2); f.scale.set(1, h, s * FLAG_W * k);
      this.poles[j].position.set(0, 0, s * w / 2); this.poles[j].scale.set(k, h + 0.5, k);
      this.bases[j].position.set(0, 0, s * w / 2);
      f.visible = this.poles[j].visible = this.bases[j].visible = chq;
    });
    // the strip across the road: light for a checkpoint, chequers for a start or finish
    if (chq) {
      this.chqMat.userData.W.value = w; this.strip.material = this.chqMat; this.strip.scale.set(1.8, 1, w); this.strip.position.set(0, 0.14, 0);
    } else { this.strip.material = M.strip; this.strip.scale.set(kind === 'after' ? 0.9 : 2.4, 1, w); this.strip.position.set(0, 0.15, 0); }
    this.strip.visible = kind !== 'after';
    // the arch: scaled smoothly from shared unit geometry (zero mid-race geometry rebuilds)
    const showArch = kind === 'next' || kind === 'after' || kind === 'finish';
    this.arch.visible = showArch; this.num.visible = showArch && kind !== 'finish';
    if (showArch) {
      const r = w / 2;
      this.arch.material = kind === 'finish' ? M.archFin : kind === 'after' ? M.archAfter : M.archNext;
      this.arch.position.y = 0.05; this.arch.scale.set(r, r * (kind === 'after' ? 0.9 : 1), r);
      this.num.position.set(0, r * (kind === 'after' ? 0.9 : 1) + 1.9 * k, 0); this.num.scale.setScalar((kind === 'after' ? 2.2 : 3.6) * k); this.num.material.opacity = kind === 'after' ? 0.6 : 1;
    }
    // the banner over the road
    if (chq && words) {
      if (!this.banner || this.banner.userData.words !== words) {
        if (this.banner) { this.group.remove(this.banner); this.banner.material.dispose(); }
        this.banner = new THREE.Mesh(geos().banner, bannerMaterial(words)); this.banner.userData.words = words; this.banner.renderOrder = 5; this.group.add(this.banner);
      }
      this.banner.visible = true; this.banner.scale.set(1, 1.3, w - 0.2); this.banner.position.set(0, 4.7, 0);   // (low enough to read from the grid, high enough for a van)
    } else if (this.banner) this.banner.visible = false;
    this.kind = kind;
  }
  setNumber(n) { if (this._n !== n) { this._n = n; this.num.material.map = numTex(n); this.num.material.needsUpdate = true; } }
  hide() { this.group.visible = false; }
  dispose(scene) { scene.remove(this.group); this.chqMat?.dispose(); this.banner?.material.dispose(); }
}

// ------------------------------------------------------------------ through a checkpoint: a ring of light across the road
export class GateBurst {
  constructor(scene) {
    const m = this.mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    m.polygonOffset = true; m.polygonOffsetFactor = -8; m.polygonOffsetUnits = -8;
    this.age = uniform(1); this.col = uniform(new THREE.Color(0.3, 1.1, 1.6));
    const r = uv().sub(0.5).length().mul(2), a = this.age;
    const edge = smoothstep(a.sub(0.07), a, r).mul(float(1).sub(smoothstep(a, a.add(0.04), r)));
    m.colorNode = this.col; m.opacityNode = edge.mul(float(1).sub(a)).mul(1.4).mul(float(1).sub(smoothstep(0.98, 1.0, r)));   // (a ring of light only: the old faint fill read as a disc over the road)
    this.mesh = new THREE.Mesh(geos().ring, m); this.mesh.renderOrder = 6; this.mesh.visible = false; scene.add(this.mesh);
    // ((v1.7.5) the arch you just went through: it flashes white and swells up and away as it fades, so you know you got
    // it without looking anywhere but the road; only drawn for the half second after a pass)
    // (blended, not added: added light all but vanishes against a bright sky)
    const am = this.archMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    const ag = this.age;
    am.colorNode = mix(vec3(2.2, 2.4, 2.6), this.col.mul(1.3), smoothstep(0.05, 0.5, ag));
    am.opacityNode = pow(float(1).sub(ag), float(1.3)).mul(0.95);
    this.arch = new THREE.Mesh(geos().arch, am); this.arch.renderOrder = 6; this.arch.visible = false; scene.add(this.arch);
    this.mesh.frustumCulled = this.arch.frustumCulled = false;   // (only up for half a second; and warmed on the grid at the car, off screen)
    this.t = 1; this._r = 1;
  }
  fire(x, y, z, size, gold, hd = null, r = 0) {
    this.mesh.position.set(x, y + 0.2, z); this.mesh.scale.set(size, 1, size); this.t = 0; this.mesh.visible = true; this.col.value.setRGB(...(gold ? [1.6, 1.15, 0.3] : [0.3, 1.1, 1.6]));
    this.arch.visible = hd != null && r > 0;
    if (this.arch.visible) { this._r = r; this.arch.position.set(x, y + 0.05, z); this.arch.rotation.set(0, -hd, 0); this.arch.scale.setScalar(r); }
  }
  update(dt) {
    if (this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / 0.65); this.age.value = this.t;
    if (this.arch.visible) { const g = 1 + 0.45 * (1 - (1 - this.t) ** 3); this.arch.scale.set(this._r * g, this._r * g, this._r * g); }
    if (this.t >= 1) this.mesh.visible = this.arch.visible = false;
  }
}

// ------------------------------------------------------------------ a flag waved across the screen
export class ScreenFlag {
  constructor() { this.t = -1; this.kind = null; this.cv = null; }
  prepare() {
    if (this.cv) return;
    const cv = this.cv = document.createElement('canvas'); cv.id = 'raceFlag';
    Object.assign(cv.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: 9, display: 'none' });
    document.body.append(cv);
  }
  wave(kind) {
    this.prepare();
    this.cv.style.display = '';
    this.kind = kind; this.t = 0;
  }
  update(dt) {
    const cv = this.cv; if (!cv || this.t < 0) return;
    this.t += dt; const T = this.t, life = this.kind === 'green' ? 1.7 : 2.8;
    const W = Math.round(innerWidth / 1.25), H = Math.round(innerHeight / 1.25);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
    if (T > life) { this.t = -1; cv.style.display = 'none'; return; }
    // swung in from the right on its pole, waved, then away; the cloth shaded by how each fold faces the light
    const inn = Math.min(1, T / 0.3), out = Math.max(0, (T - (life - 0.45)) / 0.45), ease = 1 - (1 - inn) ** 3;
    const fw = Math.min(W * 0.3, H * 0.62), fh = fw * 0.64;
    const px = W * 0.66 + (1 - ease) * W * 0.45 + out * W * 0.3, py = H * 0.2 + (1 - ease) * H * 0.1;
    const tilt = -0.18 + Math.sin(T * 5.2) * 0.06;   // (the pole swung as it's waved)
    g.save(); g.globalAlpha = 1 - out; g.translate(px, py); g.rotate(tilt);
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = fw * 0.06; g.shadowOffsetY = fw * 0.02;
    g.strokeStyle = '#2a2d31'; g.lineWidth = Math.max(3, fw * 0.028); g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, -fh * 0.06); g.lineTo(0, fh * 1.55); g.stroke();
    g.fillStyle = '#d9b44a'; g.beginPath(); g.arc(0, -fh * 0.08, fw * 0.03, 0, 7); g.fill();
    g.shadowColor = 'transparent';
    const cols = 24, rows = 16, cw = fw / cols, rh = fh / rows, k = 0.55, sp = 10.5;
    const P = (c, r) => { const f = c / cols; return [c * cw * (1 - 0.06 * f), r * rh + Math.sin(c * k - T * sp + r * 0.1) * fh * 0.09 * f + f * f * fh * 0.08]; };
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const a = P(c, r), b = P(c + 1, r), d = P(c + 1, r + 1), e = P(c, r + 1);
      const f = c / cols, slope = Math.cos(c * k - T * sp) * f, sh = 0.72 + 0.3 * slope + 0.1 * (1 - r / rows);
      let col;
      if (this.kind === 'green') col = [24, 190, 78];
      else col = ((c >> 1) + (r >> 1)) % 2 ? [20, 20, 22] : [240, 240, 236];
      const spec = Math.max(0, slope - 0.55) * 160;
      g.fillStyle = `rgb(${Math.min(255, col[0] * sh + spec) | 0},${Math.min(255, col[1] * sh + spec) | 0},${Math.min(255, col[2] * sh + spec) | 0})`;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] + 0.7, b[1]); g.lineTo(d[0] + 0.7, d[1] + 0.7); g.lineTo(e[0], e[1] + 0.7); g.closePath(); g.fill();
    }
    g.restore();
  }
}
