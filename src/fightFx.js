// (v1.6.7) What a blow looks like when it lands in a fist fight: a white-hot flash at the contact point with streaks
// out from it, a spray of sweat and spit thrown along the blow, a ring of air for the heavy ones, dust kicked up where
// someone hits the floor, a punch-in of the lens and a moment's hit-stop (app.js G.hitstop). Pooled sprites, nothing
// made per blow.
import * as THREE from 'three/webgpu';

const N_FLASH = 4, N_DROP = 48, N_DUST = 10, N_RING = 3;
function radial(stops, size = 64) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [t, col] of stops) g.addColorStop(t, col);
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  return c;
}
// a flash with four to six streaks out of it (a comic-book impact star, soft enough to read as light)
function starTex() {
  const S = 128, c = radial([[0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,246,220,0.95)'], [0.42, 'rgba(255,200,140,0.25)'], [1, 'rgba(255,160,90,0)']], S), x = c.getContext('2d');
  x.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 7; k++) {
    const a = k / 7 * Math.PI * 2 + (k % 2) * 0.2, L = S * (k % 2 ? 0.34 : 0.48), w = k % 2 ? 3 : 5;
    x.save(); x.translate(S / 2, S / 2); x.rotate(a);
    const g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,220,170,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(0, -w); x.lineTo(L, 0); x.lineTo(0, w); x.fill(); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function ringTex() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const g = x.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.72, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const _v = new THREE.Vector3();
export class FightFx {
  constructor(G) {
    this.G = G; this.live = false;
    if (typeof document === 'undefined') { this.ok = false; return; }
    this.ok = true;
    const add = (map, n, o) => Array.from({ length: n }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, ...o }));
      s.visible = false; s.frustumCulled = false; s.renderOrder = 7; G.scene.add(s); return { s, t: 9, life: 1 };
    });
    const dot = new THREE.CanvasTexture(radial([[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']], 32)); dot.colorSpace = THREE.SRGBColorSpace;
    const puff = new THREE.CanvasTexture(radial([[0, 'rgba(255,255,255,0.55)'], [0.6, 'rgba(255,255,255,0.22)'], [1, 'rgba(255,255,255,0)']], 64)); puff.colorSpace = THREE.SRGBColorSpace;
    this.flash = add(starTex(), N_FLASH, { blending: THREE.AdditiveBlending, depthTest: false });
    this.drops = add(dot, N_DROP, { color: 0xdfe8ee, opacity: 0.85 });
    this.dust = add(puff, N_DUST, { color: 0xb7ab97 });
    this.rings = add(ringTex(), N_RING, { blending: THREE.AdditiveBlending, color: 0xfff4e0 });
    this.fi = this.di = this.ui = this.ri = 0;
  }
  // a blow landed at p (world), travelling along d (unit, horizontal mostly); k: 0.5 a jab .. 1 a heavy, kick or counter
  hit(p, d, k = 0.6, o = {}) {
    if (!this.ok) return;
    const G = this.G; this.live = true;
    const F = this.flash[this.fi++ % N_FLASH]; F.s.position.copy(p).addScaledVector(d, -0.06); F.t = 0; F.life = 0.09 + 0.07 * k; F.size = 0.42 + 0.5 * k; F.s.material.rotation = Math.random() * 6.28; F.s.visible = true;
    // the spray: thrown on along the blow, fanned, a little up, falling
    const n = Math.round(6 + 10 * k);
    for (let j = 0; j < n; j++) {
      const D = this.drops[this.di++ % N_DROP], sp = (1.6 + Math.random() * 2.8) * (0.7 + k * 0.6);
      D.s.position.copy(p); D.t = 0; D.life = 0.35 + Math.random() * 0.3; D.size = 0.012 + Math.random() * 0.02;
      D.v = new THREE.Vector3(d.x + (Math.random() - 0.5) * 0.9, d.y + 0.25 + Math.random() * 0.6, d.z + (Math.random() - 0.5) * 0.9).normalize().multiplyScalar(sp);
      D.s.visible = true;
    }
    if (k >= 0.8 || o.ring) {
      const R = this.rings[this.ri++ % N_RING]; R.s.position.copy(p); R.t = 0; R.life = 0.22; R.size = 0.25; R.grow = 1.6 + k; R.s.visible = true;
    }
    // the lens punches in on it, and the world catches for a moment (app.js G.hitstop)
    const cam = G.camera, me = G.brothers?.me;
    if (cam && me && !G.brothers.firstPerson && Math.hypot(p.x - me.x, p.z - me.z) < 4) {
      cam.fov = Math.max(20, cam.fov - (1.2 + 2.6 * k)); cam.updateProjectionMatrix();
      G.hitstop = Math.max(G.hitstop || 0, 0.035 + 0.06 * k);
    }
  }
  // someone hit the floor hard at (x, y, z): a ring of dust round them
  dustAt(x, y, z, k = 1) {
    if (!this.ok) return; this.live = true;
    for (let j = 0; j < 5; j++) {
      const U = this.dust[this.ui++ % N_DUST], a = Math.random() * 6.28, r = 0.2 + Math.random() * 0.35;
      U.s.position.set(x + Math.cos(a) * r, y + 0.12, z + Math.sin(a) * r); U.t = 0; U.life = 0.7 + Math.random() * 0.5; U.size = (0.35 + Math.random() * 0.3) * k;
      U.v = new THREE.Vector3(Math.cos(a) * 0.9, 0.35 + Math.random() * 0.3, Math.sin(a) * 0.9); U.s.visible = true;
    }
  }
  // someone sent down by a blow: dust as they hit the floor (peds.js a.fall past most of the way down)
  watchFall(p) { if (this.ok) { (this.falls ||= new Map()).set(p, 0); this.live = true; } }
  update(dt) {
    if (this.falls?.size) for (const [p, t] of this.falls) {
      if ((p.fall || 0) > 0.82 || (p.dead && t > 0.5)) { this.dustAt(p.x, p.y || 0, p.z, 1); this.G.audio?.play?.('kick', p.x, (p.y || 0) + 0.2, p.z, 0.35); this.falls.delete(p); }
      else if (t > 2.5) this.falls.delete(p); else this.falls.set(p, t + dt);
    }
    if (!this.ok || !this.live) return;
    let any = false;
    for (const F of this.flash) if (F.s.visible) { any = true; F.t += dt; const u = F.t / F.life; if (u >= 1) { F.s.visible = false; continue; } F.s.scale.setScalar(F.size * (0.6 + 0.6 * Math.sqrt(u))); F.s.material.opacity = 1 - u * u; }
    for (const D of this.drops) if (D.s.visible) {
      any = true; D.t += dt; const u = D.t / D.life; if (u >= 1) { D.s.visible = false; continue; }
      D.v.y -= 9.8 * dt; D.v.multiplyScalar(Math.exp(-dt * 1.5)); D.s.position.addScaledVector(D.v, dt);
      // stretched a little along its flight, as a streak would read at speed
      D.s.scale.set(D.size * (1 + Math.min(2, D.v.length() * 0.25)), D.size, 1); D.s.material.opacity = 0.85 * (1 - u);
    }
    for (const U of this.dust) if (U.s.visible) {
      any = true; U.t += dt; const u = U.t / U.life; if (U.t >= U.life) { U.s.visible = false; continue; }
      U.v.multiplyScalar(Math.exp(-dt * 3)); U.s.position.addScaledVector(U.v, dt); U.s.scale.setScalar(U.size * (0.6 + u * 1.4)); U.s.material.opacity = 0.5 * (1 - u) * Math.min(1, u * 8);
    }
    for (const R of this.rings) if (R.s.visible) { any = true; R.t += dt; const u = R.t / R.life; if (u >= 1) { R.s.visible = false; continue; } R.s.scale.setScalar(R.size + R.grow * u); R.s.material.opacity = 0.7 * (1 - u); }
    this.live = any || !!this.falls?.size;
  }
}
// where a blow on someone lands: their head (a face shot) or their middle, a little on the side it came from
export function contactPoint(p, dir, head, side = 0, out = _v) {
  const h = p.look?.h || 1, dx = Math.cos(dir), dz = Math.sin(dir);
  return out.set(p.x - dx * 0.17 - dz * side * 0.06, (p.y || 0) + (head ? 1.6 : 1.15) * h, p.z - dz * 0.17 + dx * side * 0.06);
}
