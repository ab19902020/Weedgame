// (v1.6.8) A UFO: the user's Meshy saucer (www/props/ufo.glb, 14 m across, made game ready by
// tools/props/meshy_prop_blender.py). Only ever over one place, Barkham Wood (the woodland between Arborfield and
// Barkham, WOOD below), and only at night: be within sight of the wood after dark and before long it drops out of the
// sky over the trees, hangs there turning slowly with a pale beam down into the wood, then is gone straight up in a
// few seconds. It comes back every few minutes while you're there.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const HOVER = 26, ARRIVE = 6, LEAVE = 4.5, ALT = 70;
// the wood: its middle and how far it reaches (world metres); it shows to anyone within SEE of the middle
export const WOOD = { name: 'Barkham Wood', x: -1540, z: 3420, r: 380, see: 1300 };
const FIRST = [20, 60], AGAIN = [150, 330];   // seconds of night near the wood before it comes, and between visits
const rnd = ([a, b]) => a + Math.random() * (b - a);
const smooth = t => t * t * (3 - 2 * t);

export class Ufo {
  constructor(G) {
    this.G = G; this.obj = null; this.loading = false; this.cur = null;
    this.wait = rnd(FIRST);   // night seconds near the wood before the first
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
  // how far you are from the wood's middle
  near() { const me = this.G.brothers?.me; return me ? Math.hypot(me.x - WOOD.x, me.z - WOOD.z) : 1e9; }
  // over the trees somewhere in the wood (not right on top of you: 60 m off at least, so you see it come)
  spawn() {
    const G = this.G, me = G.brothers?.me; if (!me) return false;
    let fall = null;
    for (let k = 0; k < 24; k++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * WOOD.r, x = WOOD.x + Math.cos(a) * r, z = WOOD.z + Math.sin(a) * r;
      if (Math.hypot(x - me.x, z - me.z) < 60) continue;
      const g = G.tiles?.ground?.(x, z) ?? G.tiles?.terrain?.(x, z); if (g == null) continue;
      if (G.tiles?.landcover?.(x, z) !== 5) { fall ||= { x, z, g }; continue; }   // (the trees themselves, if their tile's in)
      this.cur = { x, z, g, t: 0, spin: Math.random() * 6 }; return true;
    }
    if (fall) { this.cur = { ...fall, t: 0, spin: Math.random() * 6 }; return true; }
    return false;
  }
  update(dt) {
    const G = this.G; if (!dt) return;
    const night = G.U?.night?.value ?? 0;
    if (!this.cur) {
      if (night < 0.6 || G.racing?.race || G.brothers?.me?.inside || this.near() > WOOD.see) return;
      this.wait -= dt;
      if (this.wait < 15) this.load();
      if (this.wait <= 0 && this.obj) { if (this.spawn()) this.wait = rnd(AGAIN); else this.wait = 10; }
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
  now() { this.load(); const go = () => { if (!this.obj) return setTimeout(go, 300); this.spawn(); }; go(); }
}
