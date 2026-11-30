// Dez's head (v0.60): Desmond "Dez" Udderton is a cow. While the Chapter 1 opening is on, the hero rig wears a
// cow's head built from simple shapes (white with black patches, a pink muzzle, ears and stubby horns), set on the
// rig's head bone each frame (app.js onHero) and turned with the body. It's a mask over the human head, not a new
// rig: the body, clips and animations are Cal's.
import * as THREE from 'three/webgpu';

export function makeCowHead() {
  const g = new THREE.Group(); g.name = 'dez cow head';
  const white = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.85 });
  const black = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.8 });
  const pink = new THREE.MeshStandardMaterial({ color: 0xe8a3a6, roughness: 0.7 });
  const horn = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.5 });
  const eye = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2, metalness: 0.1 });
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  const sph = new THREE.SphereGeometry(1, 20, 14), cone = new THREE.ConeGeometry(1, 1, 12), box = new THREE.BoxGeometry(1, 1, 1);
  // +z is forward (the way he faces), +y up; sizes in metres
  add(sph, white, 0, 0.02, 0, 0.15, 0.16, 0.17);                 // skull
  add(sph, white, 0, -0.05, 0.11, 0.12, 0.11, 0.13);             // face, down towards the muzzle
  add(sph, pink, 0, -0.085, 0.2, 0.11, 0.06, 0.075);             // muzzle (the upper lip)
  // the lower jaw, hinged under the face so it drops as he talks (lip sync, v0.69), and the dark of the mouth behind
  add(sph, black, 0, -0.118, 0.205, 0.085, 0.03, 0.06);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.11, 0.1); g.add(jaw); g.userData.jaw = jaw;
  { const m = new THREE.Mesh(sph, pink); m.position.set(0, -0.02, 0.1); m.scale.set(0.095, 0.04, 0.07); m.castShadow = true; jaw.add(m); }
  add(sph, black, 0.035, -0.09, 0.27, 0.018, 0.012, 0.01);       // nostrils
  add(sph, black, -0.035, -0.09, 0.27, 0.018, 0.012, 0.01);
  add(sph, eye, 0.075, 0.04, 0.13, 0.024, 0.028, 0.02);          // eyes
  add(sph, eye, -0.075, 0.04, 0.13, 0.024, 0.028, 0.02);
  add(sph, black, 0.08, 0.08, 0.05, 0.08, 0.07, 0.09);           // patches
  add(sph, black, -0.06, 0.12, -0.06, 0.07, 0.05, 0.07);
  add(sph, white, 0.17, 0.06, -0.01, 0.07, 0.025, 0.04, 0, 0, -0.35);   // ears
  add(sph, white, -0.17, 0.06, -0.01, 0.07, 0.025, 0.04, 0, 0, 0.35);
  add(sph, pink, 0.18, 0.058, 0.005, 0.045, 0.012, 0.025, 0, 0, -0.35);
  add(sph, pink, -0.18, 0.058, 0.005, 0.045, 0.012, 0.025, 0, 0, 0.35);
  add(cone, horn, 0.09, 0.17, -0.02, 0.025, 0.08, 0.025, 0, 0, -0.5);   // horns
  add(cone, horn, -0.09, 0.17, -0.02, 0.025, 0.08, 0.025, 0, 0, 0.5);
  add(box, black, 0, 0.165, 0.02, 0.06, 0.03, 0.05);                     // a tuft
  return g;
}

// keep the head on the rig's head bone, facing the body's way (the bone's own axes depend on the rig)
const _p = new THREE.Vector3();
export class CowHead {
  constructor(scene) { this.scene = scene; this.g = null; this.on = false; this.mouth = 0; }
  set(on) { this.on = on; if (this.g) this.g.visible = on; }
  // around the people draw: hidden unless the rig was posed this frame (in a car, far off, the drone up)
  begin() { this.posed = false; }
  end() { if (this.g && !this.posed) this.g.visible = false; }
  pose(slot, a) {
    if (!this.on || !slot?.head || slot.role !== 'cal') { if (this.g && !this.posed) this.g.visible = false; return; }
    this.posed = true;
    if (!this.g) { this.g = makeCowHead(); this.scene.add(this.g); }
    slot.head.getWorldPosition(_p);
    this.g.position.set(_p.x, _p.y + 0.06, _p.z);
    this.g.rotation.set(0, Math.PI / 2 - a.heading, 0);
    this.g.userData.jaw.rotation.x = this.mouth * 0.42;   // (story.js sets mouth from Dez's line playing)
    this.g.visible = slot.root.visible !== false && a.visible !== false;
  }
}
