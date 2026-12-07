// (v1.6.8) Now and then on a clear-ish night, a UFO: the user's Meshy saucer (www/props/ufo.glb, 14 m across, made game
// ready by tools/props/meshy_prop_blender.py). It drops out of the sky a few hundred metres off, hangs over the fields
// turning slowly with a pale beam down to the ground, then is gone straight up in a few seconds. Rare: the first some
// minutes into a night, then a long while between.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const HOVER = 26, ARRIVE = 6, LEAVE = 4.5, ALT = 70;
const smooth = t => t * t * (3 - 2 * t);

export class Ufo {
  constructor(G) {
    this.G = G; this.obj = null; this.loading = false; this.cur = null;
    this.wait = 240 + Math.random() * 300;   // night seconds before the first
  }
  load() {
    if (this.loading) return; this.loading = true;
    new GLTFLoader().load('props/ufo.glb', g => {
      const o = new THREE.Group(), m = g.scene;
      m.traverse(n => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; if (n.material?.emissiveMap) n.material.emissiveIntensity = 2.2; } });
      o.add(m);
      // the beam: an open cone from its belly to the ground, brightest at the top
      const cone = new THREE.CylinderGeometry(2.6, 15, 1, 28, 1, true); cone.translate(0, -0.5, 0);
      const bm = new THREE.MeshBasicNodeMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      this.beam = new THREE.Mesh(cone, bm); this.beam.frustumCulled = false; o.add(this.beam);
      // a glow under it that the beam comes from
      this.under = new THREE.Mesh(new THREE.CircleGeometry(3.4, 24).rotateX(Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: 0xc8f6ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: false }));
      this.under.position.y = 0.4; o.add(this.under);
      o.visible = false; this.G.scene.add(o); this.obj = o;
    }, undefined, e => { this.loading = false; console.warn('ufo', e); });
  }
  // somewhere a few hundred metres off, over open ground
  spawn(force = false) {
    const G = this.G, me = G.brothers?.me; if (!me) return false;
    for (let k = 0; k < 12; k++) {
      const a = Math.random() * Math.PI * 2, r = 230 + Math.random() * 200, x = me.x + Math.cos(a) * r, z = me.z + Math.sin(a) * r;
      const g = G.tiles?.ground?.(x, z); if (g == null) continue;
      if (!force && G.tiles?.landcover?.(x, z) === 4) continue;   // (not over water)
      this.cur = { x, z, g, t: 0, spin: Math.random() * 6 };
      return true;
    }
    return false;
  }
  update(dt) {
    const G = this.G; if (!dt) return;
    const night = G.U?.night?.value ?? 0;
    if (!this.cur) {
      if (night < 0.6 || G.racing?.race || G.brothers?.me?.inside) return;
      this.wait -= dt;
      if (this.wait < 15) this.load();
      if (this.wait <= 0 && this.obj) { if (this.spawn()) this.wait = 900 + Math.random() * 1200; else this.wait = 30; }
      return;
    }
    const C = this.cur, o = this.obj; if (!o) return;
    C.t += dt; C.spin += dt * 0.6;
    const T = C.t, end = ARRIVE + HOVER + LEAVE;
    let y, beam = 0, dx = 0;
    if (T < ARRIVE) { const u = smooth(T / ARRIVE); y = C.g + ALT + (1 - u) * 600; }
    else if (T < ARRIVE + HOVER) { const h = T - ARRIVE; y = C.g + ALT + Math.sin(h * 0.9) * 1.2; beam = Math.min(1, h / 2, (HOVER - h) / 1.5) * (0.75 + 0.25 * Math.sin(h * 13)); }
    else { const u = (T - ARRIVE - HOVER) / LEAVE; y = C.g + ALT + u * u * 1400; dx = u * u * 300; }
    o.visible = true; o.position.set(C.x + dx, y, C.z); o.rotation.set(Math.sin(T * 0.7) * 0.05, C.spin, Math.cos(T * 0.6) * 0.05);
    const h = Math.max(1, y - C.g);
    this.beam.visible = beam > 0.02; this.beam.scale.set(1, h, 1); this.beam.material.opacity = 0.16 * beam;
    this.under.material.opacity = 0.35 + 0.6 * Math.max(beam, night * 0.5);
    if (T > end) { this.cur = null; o.visible = false; }
  }
  // (devMenu) one now
  now() { this.load(); const go = () => { if (!this.obj) return setTimeout(go, 300); this.spawn(true); }; go(); }
}
