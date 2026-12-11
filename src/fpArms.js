// (v0.91) Cal's arms in first person: the user's "Fps Arms Pack" arms (tools/characters/fparms_blender.py: the
// pack's skin, the sleeves in Cal's olive bomber jacket, bones named as Cal's own rig has them) holding the gun
// on foot in first person. Before this the gun floated on its own in front of the camera.
// The rig hangs from the camera, shoulders a little below and behind the eye, and each frame armIK.js lays the
// hands on the gun where combat.poseFirstPerson has put it: the right palm round the grip with the index finger
// on the trigger, the left under the handguard (or cupped round the right hand on a pistol, on the magazine in a
// reload). The same reach and curl as Cal's third-person arms, so the guns' grip and fore points serve both.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HeroArms } from './armIK.js';

const SHOULDERS = new THREE.Vector3(0, -0.2, -0.04);   // the rig's origin in camera space (m: right, up, back)
const SCALE = 1.14;                                    // (a touch long in the arm, as first-person arms always are)
const _flip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const _v = new THREE.Vector3(), _m = new THREE.Matrix4();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export class FpArms {
  constructor(G) { this.G = G; this.root = null; this.arms = null; this.state = 0; }
  load() {
    if (this.state) return; this.state = 1;
    new GLTFLoader().load('characters/fparms.glb', g => {
      const r = g.scene; r.scale.setScalar(SCALE);
      r.traverse(n => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; n.receiveShadow = false; } });
      r.updateMatrixWorld(true);
      this.arms = new HeroArms(r, { palm: new THREE.Vector3(0, -1, 0) });   // (palms down in the pack's rest pose)
      this.rest = []; r.traverse(n => { if (n.isBone) this.rest.push([n, n.quaternion.clone()]); });
      r.visible = false; this.G.scene.add(r); this.root = r; this.state = 2;
    }, undefined, e => { console.warn('First-person arms failed to load', e); this.state = 3; });
  }
  hide() { if (this.root && this.root.visible) this.root.visible = false; }
  // w: the weapon; s: combat's state for Cal (gun, gunQ, recoil, reloadT, pump); aim: 0 at the hip .. 1 aimed
  pose(w, s, aim) {
    if (this.state === 0) this.load();
    const r = this.root, arms = this.arms;
    if (!r || !arms?.ok || !s.gun || !w || w.melee || w.throwable) { this.hide(); return; }
    const cam = this.G.camera;
    for (const [b, q] of this.rest) b.quaternion.copy(q);
    r.position.copy(SHOULDERS).applyQuaternion(cam.quaternion).add(cam.position);
    r.quaternion.copy(cam.quaternion).multiply(_flip);
    r.visible = true; r.updateMatrixWorld(true);
    // the gun's frame (combat.poseFirstPerson: local Z the bore, Y up, X its left) and the camera's
    const gL = new THREE.Vector3(1, 0, 0).applyQuaternion(s.gunQ), gU = new THREE.Vector3(0, 1, 0).applyQuaternion(s.gunQ), gF = new THREE.Vector3(0, 0, 1).applyQuaternion(s.gunQ);
    const cR = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), cU = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), cF = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const at = v => s.gun.position.clone().addScaledVector(gL, v[0] * w.scale).addScaledVector(gU, v[1] * w.scale).addScaledVector(gF, v[2] * w.scale);
    // right hand round the grip, knuckles forward and a little across, palm to the gun's left, elbow down and out
    const grip = at(w.grip || [0, -0.05, 0]);
    const ga = _v.copy(gL).multiplyScalar((w.gripAxis || [0, -1, 0])[0]).addScaledVector(gU, (w.gripAxis || [0, -1, 0])[1]).addScaledVector(gF, (w.gripAxis || [0, -1, 0])[2]).normalize();
    const Fr = gF.clone().addScaledVector(ga, -gF.dot(ga)).normalize().multiplyScalar(0.94).addScaledVector(gL, 0.34).normalize(), Nr = gL.clone();
    const poleR = cU.clone().multiplyScalar(-0.85).addScaledVector(cR, 0.5).addScaledVector(cF, -0.2);
    const rT = arms.wristFor('R', grip, Fr, Nr); arms.reach('R', rT, Fr, Nr, poleR, 1);
    arms.curl('R', [0.35, 0.55, 0.35], [1.25, 1.35, 0.85], [0.35, 0.45, 0.4], 1);
    // left hand: under the handguard (slid back on a pump), or round the right hand on a pistol; to the magazine in a reload
    const reloading = s.reloadT > 0 ? Math.sin(clamp(1 - s.reloadT / (w.reload || 1.5), 0, 1) * Math.PI) : 0;
    let target, FL, NL;
    if (w.fore) {
      const back = w.pump && s.pump > 0 ? Math.sin(clamp(1 - s.pump / 0.55, 0, 1) * Math.PI) * 0.08 : 0;
      target = at(w.fore).addScaledVector(gF, -back).addScaledVector(gU, -0.016 * w.scale);
      FL = gL.clone().multiplyScalar(-0.8).addScaledVector(gF, 0.58).normalize(); NL = gU.clone();
    } else {
      const palm = arms.palm('R');
      target = palm.p.clone().addScaledVector(gL, 0.036).addScaledVector(gF, 0.018).addScaledVector(gU, -0.012);
      FL = gF.clone().multiplyScalar(0.55).addScaledVector(gU, -0.82).normalize(); NL = gL.clone().negate();
    }
    if (reloading > 0) target.lerp(at(w.grip || [0, 0, 0]).addScaledVector(gU, -0.09).addScaledVector(gF, 0.06), reloading);
    const poleL = cU.clone().multiplyScalar(-0.88).addScaledVector(cR, -0.4).addScaledVector(cF, -0.12);
    const lT = arms.wristFor('L', target, FL, NL); arms.reach('L', lT, FL, NL, poleL, 1);
    this.last = { rT, lT };   // (where the wrists were sent: tests compare)
    arms.curl('L', [1.0, 1.1, 0.7], [1.05, 1.15, 0.75], [0.3, 0.4, 0.3], 1);
    void aim; void _m;
  }
}

// (v1.7.13) Cal's arms on the steering wheel from the driver's seat: the same first-person arms (his olive bomber's
// sleeves and real hands), in every car, in place of the cabins' own drawn arms (carInterior.js: tubes coloured from
// his look, which weren't his jacket's colour; heroCars.js: a few boxes). The cabin says where each hand holds the rim
// (a point for the palm, the way its knuckles point, the way the palm faces) and where his shoulders are; each hand is
// laid there and its fingers closed round the rim, so the arms turn the wheel with it, push-pull and all.
export class DriveArms {
  constructor(G) { this.G = G; this.root = null; this.arms = null; this.state = 0; this.used = false; }
  load() {
    if (this.state) return; this.state = 1;
    // (no page to load from, a test's: the cabin keeps its own drawn arms)
    if (typeof location === 'undefined') { this.state = 3; return; }
    new GLTFLoader().load('characters/fparms.glb', g => {
      const r = g.scene;
      r.traverse(n => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; n.receiveShadow = false; } });
      r.updateMatrixWorld(true);
      this.arms = new HeroArms(r, { palm: new THREE.Vector3(0, -1, 0) });
      this.rest = []; r.traverse(n => { if (n.isBone) this.rest.push([n, n.quaternion.clone()]); });
      r.visible = false; this.G.scene.add(r); this.root = r; this.state = 2;
    }, undefined, e => { console.warn('Driving arms failed to load', e); this.state = 3; });
  }
  get ready() { if (this.state === 0) this.load(); return this.state === 2 && !!this.arms?.ok; }
  hide() { if (this.root && this.root.visible) this.root.visible = false; }
  // o: { eye, fwd, up (world), scale, hands: [right, left] each { p, F, N, pole } (world: palm centre, knuckles' way,
  // palm's facing, the elbow's way) }
  pose(o) {
    if (!this.ready) return false;
    const r = this.root, arms = this.arms;
    for (const [b, q] of this.rest) b.quaternion.copy(q);
    const fwd = _v.copy(o.fwd).normalize(), up = new THREE.Vector3().copy(o.up).addScaledVector(fwd, -o.up.dot(fwd)).normalize(), left = new THREE.Vector3().crossVectors(up, fwd);
    r.quaternion.setFromRotationMatrix(_m.makeBasis(left, up, fwd));
    r.scale.setScalar(o.scale || 1);
    r.position.copy(o.eye).addScaledVector(up, -0.2 * (o.scale || 1)).addScaledVector(fwd, 0.03);
    r.visible = true; r.updateMatrixWorld(true);
    ['R', 'L'].forEach((s, k) => {
      const h = o.hands[k]; if (!h) return;
      const T = arms.wristFor(s, h.p, h.F, h.N);
      arms.reach(s, T, h.F, h.N, h.pole, 1);
      // round the rim: (v1.7.19) each finger laid round the rim's tube itself (armIK grip), the thumb hooked round the
      // inside; before, the same fixed bend for every joint left the fingers splayed over the top of it
      if (h.rimR > 0) {
        // Loosen the thumb and open the outer joints while sliding to a new hold.
        const release = h.release || 0;
        arms.grip(s, h.rimC, h.rimT, h.rimR + 0.0105 + release * 0.007,
          (h.thumb ?? 0.55) * (1 - 0.46 * release), 1 - 0.36 * release);
      }
      else arms.curl(s, [1.15, 1.3, 0.85], [1.2, 1.35, 0.9], [0.55, 0.75, 0.55], 1);
    });
    this.used = true;
    return true;
  }
}
