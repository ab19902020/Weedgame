// (v1.7.19) The F1 car from the driver's seat. Its own model's cockpit is a rough shape seen close up, with no
// steering wheel, so from the seat there was nothing but the nose and a blotchy lump. Now, as an F1 onboard shows it:
//  * the wheel: a flat-bottomed carbon "butterfly" with a grip each side, rotaries and coloured buttons, paddles
//    behind, and its display live (the rev lights across the top, the gear big in the middle, the speed, DRS and the
//    ERS battery), turning with the front wheels (less lock than a road car's)
//  * the cockpit's front over your legs in carbon, the tub's sides by your shoulders, and the halo over your head with
//    its centre pillar in front of you, as every F1 car has
//  * Cal's hands on the grips (fpArms.js DriveArms, the fingers closed round them: armIK grip)
// Built once, in the car's frame (+x ahead, +y up, +z right), from the driver's eye (MODELS[..].driver).
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const WHEEL = { fwd: 0.42, down: 0.26, tilt: 0.24 };   // the wheel's centre from the eye, and its lean back at the top
const LOCK = 4, MAXW = 1.45;                           // wheel turns per radian of front-wheel steer, and its stop: an F1's turns
                                                       // about a quarter each way, the hands never leaving the grips
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

function tubeAlong(pts, r, seg = 40) {
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, seg, r, 12, false);
}

export class F1Cockpit {
  constructor(G, driveArms) { this.G = G; this.arms = driveArms; this.grp = null; this.seen = false; this.frame = 0; }
  build(def) {
    const E = def.driver || { fwd: 0, side: 0, eye: 0.95 };
    const grp = new THREE.Group(); grp.matrixAutoUpdate = false; grp.name = 'f1-cockpit';
    const std = o => new THREE.MeshStandardNodeMaterial({ roughness: 0.5, metalness: 0.1, ...o });
    const carbon = std({ color: 0x15171b, roughness: 0.38, metalness: 0.35 }), grip = std({ color: 0x0c0c0d, roughness: 0.95 }), alu = std({ color: 0x9aa0a8, roughness: 0.3, metalness: 0.9 });
    const btn = c => std({ color: c, roughness: 0.4, emissive: c, emissiveIntensity: 0.25 });
    // ---- the wheel (built about its own centre: x towards the driver's face is -x, y up, z right)
    const wheel = new THREE.Group();
    const shape = new THREE.Shape(); const w = 0.135, top = 0.07, bot = -0.065;
    shape.moveTo(-w + 0.03, bot); shape.lineTo(w - 0.03, bot); shape.quadraticCurveTo(w, bot, w, bot + 0.03); shape.lineTo(w, top - 0.035);
    shape.quadraticCurveTo(w, top, w - 0.035, top); shape.lineTo(0.05, top); shape.quadraticCurveTo(0.03, top - 0.012, 0, top - 0.012); shape.quadraticCurveTo(-0.03, top - 0.012, -0.05, top);
    shape.lineTo(-w + 0.035, top); shape.quadraticCurveTo(-w, top, -w, top - 0.035); shape.lineTo(-w, bot + 0.03); shape.quadraticCurveTo(-w, bot, -w + 0.03, bot);
    const body = new THREE.ExtrudeGeometry(shape, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 10 });
    body.translate(0, 0, -0.014); body.rotateY(-Math.PI / 2);   // (its face towards -x, the driver)
    wheel.add(new THREE.Mesh(body, carbon));
    // the grips: a rubber handle each side, a touch outward at the top
    this.grips = [];
    for (const sd of [1, -1]) {
      const g = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.085, 6, 14), grip);
      g.position.set(-0.004, 0.0, sd * (w + 0.008)); g.rotation.x = sd * 0.16; wheel.add(g);
      this.grips.push({ c: V(-0.004, 0, sd * (w + 0.008)), t: V(0, Math.cos(0.16), sd * Math.sin(0.16)).normalize() });
    }
    // the display in the middle, rotaries and buttons round it, the paddles behind
    const cv = this.cv = Object.assign(document.createElement('canvas'), { width: 256, height: 144 });
    const tex = this.tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.0495), new THREE.MeshBasicNodeMaterial({ map: tex, toneMapped: false }));
    scr.position.set(-0.0215, 0.012, 0); scr.rotation.y = -Math.PI / 2; wheel.add(scr);
    const rot = new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 16).rotateZ(Math.PI / 2);
    for (const [y, z] of [[-0.032, -0.07], [-0.032, 0.07], [-0.045, -0.03], [-0.045, 0.03]]) { const m = new THREE.Mesh(rot, alu); m.position.set(-0.024, y, z); wheel.add(m); }
    const bG = new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 12).rotateZ(Math.PI / 2);
    [[0.04, -0.075, 0xe8262a], [0.04, 0.075, 0x1f8bff], [0.018, -0.083, 0xf2c200], [0.018, 0.083, 0x22c55e], [-0.008, -0.088, 0xffffff], [-0.008, 0.088, 0xff7a00], [0.052, -0.04, 0x9b5cff], [0.052, 0.04, 0x22c55e]]
      .forEach(([y, z, c]) => { const m = new THREE.Mesh(bG, btn(c)); m.position.set(-0.022, y, z); wheel.add(m); });
    for (const sd of [1, -1]) { const p = new THREE.Mesh(new RoundedBoxGeometry(0.006, 0.07, 0.05, 2, 0.003), alu); p.position.set(0.03, 0.025, sd * 0.085); wheel.add(p); }
    // the column, into the cockpit's front
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.3, 14).rotateZ(Math.PI / 2).translate(0.16, 0, 0), carbon); wheel.add(col);
    const piv = new THREE.Group(); piv.position.set(E.fwd + WHEEL.fwd, E.eye - WHEEL.down, E.side || 0); piv.rotation.set(0, 0, -WHEEL.tilt);
    const turn = new THREE.Group(); turn.add(wheel); piv.add(turn); grp.add(piv);
    // ---- the cockpit's front over your legs (a carbon cowl round the wheel's column) and the tub's sides
    const ex = E.fwd, ey = E.eye, ez = E.side || 0, parts = [];
    {
      const cowl = new THREE.CylinderGeometry(0.3, 0.3, 0.55, 28, 1, true, -Math.PI / 2 - 1.05, 2.1).rotateZ(Math.PI / 2);
      cowl.scale(1, 0.55, 1).translate(ex + 0.78, ey - 0.47, ez); parts.push(cowl);
      for (const sd of [1, -1]) {
        // the tub's top edge by each shoulder: a rounded rail from beside the wheel back past you
        parts.push(tubeAlong([V(ex + 0.62, ey - 0.38, ez + sd * 0.27), V(ex + 0.3, ey - 0.34, ez + sd * 0.33), V(ex - 0.05, ey - 0.3, ez + sd * 0.35), V(ex - 0.35, ey - 0.27, ez + sd * 0.34)], 0.045, 24));
      }
    }
    // ---- the halo: the centre pillar in front of you up to the hoop round over your head
    {
      parts.push(tubeAlong([V(ex + 0.72, ey - 0.33, ez), V(ex + 0.62, ey - 0.1, ez), V(ex + 0.5, ey + 0.06, ez), V(ex + 0.36, ey + 0.13, ez)], 0.024, 24));
      for (const sd of [1, -1]) parts.push(tubeAlong([V(ex + 0.36, ey + 0.13, ez), V(ex + 0.2, ey + 0.15, ez + sd * 0.2), V(ex - 0.05, ey + 0.13, ez + sd * 0.3), V(ex - 0.3, ey + 0.04, ez + sd * 0.32), V(ex - 0.42, ey - 0.22, ez + sd * 0.3)], 0.026, 30));
    }
    const shell = new THREE.Mesh(mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g)), carbon); parts.forEach(g => g.dispose());
    grp.add(shell);
    grp.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; } });
    this.G.scene.add(grp);
    this.grp = grp; this.piv = piv; this.turn = turn; this.def = def; this.wa = 0; this.wv = 0;
  }
  // called for your F1 car while you're in the seat (carInterior.js place), with its sprung body matrix
  place(v, bodyM, steer) {
    if (!this.grp || this.def !== v.def) { if (this.grp) { this.G.scene.remove(this.grp); this.grp.traverse(o => o.geometry?.dispose()); } this.build(v.def); }
    const g = this.grp; g.visible = true; this.seen = true;
    g.matrix.copy(bodyM); g.matrixWorldNeedsUpdate = true;
    // the wheel: through a spring as a hand turns it, with an F1's lock (a quarter of a turn each way)
    const now = performance.now() / 1000, dt = Math.min(0.1, Math.max(0, now - (this.t || now))); this.t = now;
    const want = Math.max(-MAXW, Math.min(MAXW, (steer || 0) * LOCK));
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let i = 0; i < n; i++) { this.wv += (180 * (want - this.wa) - 2 * Math.sqrt(180) * this.wv) * h; this.wa += this.wv * h; }
    this.turn.rotation.x = this.wa;
    g.updateMatrixWorld(true);
    // Cal's hands round the grips: the palm behind and outside each, the knuckles forward, the fingers closed round it
    const o = this._o ||= { eye: new THREE.Vector3(), fwd: new THREE.Vector3(), up: new THREE.Vector3(), scale: 1, hands: [0, 1].map(() => ({ p: new THREE.Vector3(), F: new THREE.Vector3(), N: new THREE.Vector3(), pole: new THREE.Vector3(), rimC: new THREE.Vector3(), rimT: new THREE.Vector3(), rimR: 0.021, thumb: 0.9 })) };
    o.eye.copy(this.G.camera.position);
    o.fwd.set(1, 0, 0).transformDirection(bodyM); o.up.set(0, 1, 0).transformDirection(bodyM);
    const W = this.turn.matrixWorld, wq = _q.setFromRotationMatrix(_m.extractRotation(W));
    for (let k = 0; k < 2; k++) {
      const G0 = this.grips[k], sd = k ? -1 : 1, H = o.hands[k];   // (grips[0] is the right, +z)
      H.rimC.copy(G0.c).applyMatrix4(W); H.rimT.copy(G0.t).applyQuaternion(wq);
      // Roll each wrist with the physical grip and brace the outside elbow under lock.
      const brace = Math.max(0, -sd * this.wa / MAXW);
      H.p.set(-0.03, -0.004, sd * 0.024).add(G0.c).applyMatrix4(W);
      H.F.set(1, 0.08, -sd * 0.25).normalize().applyQuaternion(wq);
      H.N.set(0.25, 0, -sd).normalize().applyQuaternion(wq);
      H.pole.set(-0.2, -0.7 + 0.14*brace, sd * (0.7 + 0.09*brace)).transformDirection(bodyM);
    }
    this.arms.pose(o);
    if ((this.frame++ & 3) === 0) this.draw(v);
  }
  // the wheel's display: the rev lights, the gear, the speed, DRS and the battery
  draw(v) {
    const c = this.cv.getContext('2d'), W = this.cv.width, H = this.cv.height, ph = v.ph || {};
    c.fillStyle = '#05070a'; c.fillRect(0, 0, W, H);
    const rpm = Math.max(0, Math.min(1, (ph.rpm || 0) / 15000)), lit = Math.round(rpm * 15);
    for (let i = 0; i < 15; i++) { c.fillStyle = i < lit ? (i < 5 ? '#22e06b' : i < 10 ? '#ff2a2a' : '#7a5cff') : '#1a1d22'; c.beginPath(); c.arc(14 + i * 16.3, 12, 6, 0, 7); c.fill(); }
    const gear = ph.gear == null ? 'N' : ph.gear < 0 ? 'R' : ph.gear === 0 ? 'N' : String(ph.gear);
    c.fillStyle = '#ffffff'; c.font = 'bold 76px Inter, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(gear, W / 2, 80);
    c.font = 'bold 26px Inter, Arial, sans-serif'; c.textAlign = 'left'; c.fillStyle = '#cfe3ff'; c.fillText(String(Math.round(Math.abs(v.sp || 0) * 3.6)), 10, 62);
    c.font = '600 12px Inter, Arial, sans-serif'; c.fillStyle = '#8899aa'; c.fillText('KPH', 10, 84);
    const R = this.G.racing?.race, me = R?.me;
    // DRS: lit when it may open (amber), open (green)
    c.textAlign = 'right'; c.font = 'bold 20px Inter, Arial, sans-serif';
    c.fillStyle = me?.drsOpen ? '#22e06b' : me?.drsAvail ? '#ffb21f' : '#2a2f36'; c.fillText('DRS', W - 10, 62);
    // the battery
    const ers = me?.ers ?? 1; c.fillStyle = '#1a1d22'; c.fillRect(10, H - 22, W - 20, 10); c.fillStyle = me?.ersOn ? '#fff27a' : '#ffc21f'; c.fillRect(10, H - 22, (W - 20) * ers, 10);
    c.font = '600 11px Inter, Arial, sans-serif'; c.fillStyle = '#8899aa'; c.textAlign = 'right'; c.fillText(R?.state === 'racing' ? `P${R.place} · L${Math.min(R.V.laps, me.lap + 1)}/${R.V.laps}` : 'ERS', W - 10, 86);
    c.fillStyle = '#9ab6ce'; c.font = 'bold 12px Inter, Arial, sans-serif'; c.textAlign = 'left';
    c.fillText(Math.round(ph.rpm || 0) + ' RPM', 10, 108);
    c.textAlign = 'right'; c.fillStyle = me?.ersOn ? '#fff27a' : '#ffc21f';
    c.fillText(Math.round(ers * 100) + '%', W-10, 108);
    c.strokeStyle = '#080b11'; c.lineWidth = 2;
    for (let i=1; i<10; i++) { const x=10+i*(W-20)/10; c.beginPath(); c.moveTo(x,H-22); c.lineTo(x,H-12); c.stroke(); }
    this.tex.needsUpdate = true;
  }
  finish() { if (!this.seen && this.grp?.visible) this.grp.visible = false; this.seen = false; }
}
