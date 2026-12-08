// (v1.3.1) A police Taser shot, drawn properly: the officer's yellow Taser in his hand, a pop and a puff from the
// cartridge, two barbed darts flying out on their wires (the top one a touch high, the bottom one low, so they open
// out as they go), and on a hit the darts stuck in him, one in the chest and one in the thigh, staying in him as he
// locks up and goes down (his 'tased' clip, falls.js), the wires hanging slack in curves from the gun to him, with
// blue-white sparks and little arcs crackling at the barbs and at the cartridge's mouth while the five seconds of
// current run. A miss: the darts fly past and drop, the wires lying across the ground until he reels them in.
// wanted.js fires it (taser()) and steps it (effects()).
import * as THREE from 'three/webgpu';

const SEG = 22;             // points along each wire
const SPEED = 46;           // the darts' speed, m/s (a real one's about 55; a touch slower so you see them go)
const SHOCK = 2.9;          // seconds of crackle (his rigid shaking, the 'tased' clip's first part at its pace)
let tex = null;
// a soft round spark (drawn once)
function sparkTex() {
  if (tex) return tex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(200,230,255,0.95)'); r.addColorStop(0.45, 'rgba(90,150,255,0.45)'); r.addColorStop(1, 'rgba(40,80,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class TaserFx {
  constructor(G) { this.G = G; this.shots = []; }
  // the gun's muzzle (from), which way it points (dir), and where each dart ends up: hit -> in Cal (followed as he
  // moves: chest and thigh), else the two points on the ground (miss)
  fire(officer, from, hit, miss) {
    const G = this.G, grp = new THREE.Group(); G.scene.add(grp);
    const S = { t: 0, hit, officer, grp, from: from.clone(), darts: [], wires: [], sparks: [], arcs: [], miss, life: hit ? SHOCK + 2.2 : 1.6, gun: null };
    // the officer's Taser: a yellow body, a black grip and the cartridge on the front
    const gun = new THREE.Group();
    const yel = new THREE.MeshStandardMaterial({ color: 0xf2d21b, roughness: 0.5 }), blk = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.065, 0.17), yel); body.position.z = -0.02;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.05), blk); grip.position.set(0, -0.07, -0.07); grip.rotation.x = 0.25;
    const cart = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.07, 0.05), blk); cart.position.z = 0.085;
    gun.add(body, grip, cart); grp.add(gun); S.gun = gun;
    // the darts: a thin silver barb with a dark tail
    const dm = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.8, roughness: 0.3 });
    for (let i = 0; i < 2; i++) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.075, 6), dm); d.rotation.x = Math.PI / 2;
      const dg = new THREE.Group(); dg.add(d); grp.add(dg); S.darts.push(dg);
      // the wire: thin, dark copper, catching a little light
      const pos = new Float32Array(SEG * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const w = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x6b4a2c, transparent: true, opacity: 0.9 })); w.frustumCulled = false; grp.add(w); S.wires.push(w);
    }
    // sparks at each barb and at the cartridge's mouth, and a jagged arc at each barb
    const sm = () => new THREE.SpriteMaterial({ map: sparkTex(), color: 0xe4f1ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
    for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(sm()); s.visible = false; grp.add(s); S.sparks.push(s); }
    for (let i = 0; i < 3; i++) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 3), 3));
      const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xeaf4ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); l.frustumCulled = false; l.visible = false; grp.add(l); S.arcs.push(l);
    }
    // the cartridge's puff (the compressed gas) and its flash
    const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })); grp.add(puff); S.puff = puff;
    this.shots.push(S);
    this.sound(from, hit);
    return S;
  }
  // the pop of the cartridge, and on a hit the crackle of the current (made up here: clicks and a buzz)
  sound(p, hit) {
    const A = this.G.audio, C = A?.ctx; if (!C) { this.G.audio?.tap?.('metal', 0.55, 2.4); return; }
    try {
      const out = A.sfxBus || C.destination, cam = this.G.camera.position, d = Math.hypot(p.x - cam.x, p.z - cam.z), near = 1 / (1 + d * 0.12);
      const secs = hit ? SHOCK : 0.25, n = Math.floor(C.sampleRate * secs), buf = C.createBuffer(1, n, C.sampleRate), x = buf.getChannelData(0);
      // the pop: a short burst of noise
      for (let i = 0; i < Math.min(n, C.sampleRate * 0.03); i++) x[i] = (Math.random() * 2 - 1) * (1 - i / (C.sampleRate * 0.03));
      if (hit) {
        // the crackle: a fast, uneven train of clicks over a 19-pulse-a-second buzz
        let next = C.sampleRate * 0.05;
        for (let i = 0; i < n; i++) {
          const ph = (i / C.sampleRate) * 19 % 1;
          x[i] += (ph < 0.08 ? (Math.random() * 2 - 1) * 0.5 : 0) + Math.sin(i / C.sampleRate * 2 * Math.PI * 2400) * 0.04 * (ph < 0.3 ? 1 : 0.3);
          if (i >= next) { const L = 30 + Math.random() * 120; for (let j = 0; j < L && i + j < n; j++) x[i + j] += (Math.random() * 2 - 1) * (1 - j / L) * (0.5 + Math.random() * 0.5); next = i + C.sampleRate * (0.008 + Math.random() * 0.03); }
          if (i > n - C.sampleRate * 0.2) x[i] *= (n - i) / (C.sampleRate * 0.2);
        }
      }
      const s = C.createBufferSource(); s.buffer = buf;
      const bp = C.createBiquadFilter(); bp.type = 'highpass'; bp.frequency.value = 900;
      const g = C.createGain(); g.gain.value = 0.32 * near + 0.05;
      s.connect(bp); bp.connect(g); g.connect(out); s.start();
    } catch { this.G.audio?.tap?.('metal', 0.55, 2.4); }
  }
  // where the barbs are in him: chest and the front of the left thigh, a little out from the bone towards the
  // officer (from his posed skeleton, so they go down with him)
  stuck(S) {
    const G = this.G, slot = G.people?.rigs?.heroSlot, me = G.brothers.me, out = [V(), V()];
    const toward = V().set(S.officer.x - me.x, 0, S.officer.z - me.z).normalize();
    const b = slot?.body, chest = b?.getObjectByName('Spine02') || b?.getObjectByName('Spine01'), thigh = b?.getObjectByName('LeftUpLeg'), knee = b?.getObjectByName('LeftLeg');
    if (chest && thigh && knee && slot.root.visible !== false) {
      chest.getWorldPosition(out[0]).addScaledVector(toward, 0.13); out[0].y -= 0.04;
      thigh.getWorldPosition(out[1]).lerp(knee.getWorldPosition(V()), 0.45).addScaledVector(toward, 0.09);
    } else { out[0].set(me.x, me.y + 1.25, me.z).addScaledVector(toward, 0.15); out[1].set(me.x, me.y + 0.7, me.z).addScaledVector(toward, 0.12); }
    return out;
  }
  // the officer's hand: his right hand if he's drawn in full, else in front of his chest
  muzzle(S) {
    const G = this.G, o = S.officer, h = o.heading, slot = G.people?.rigs?.active?.get?.(o.id);
    const hand = slot?.body?.getObjectByName('RightHand') || slot?.body?.getObjectByName('hand_R') || slot?.body?.getObjectByName('R_Hand');
    const p = V();
    if (hand && slot.root.visible !== false) hand.getWorldPosition(p);
    else p.set(o.x + Math.cos(h) * 0.42 - Math.sin(h) * 0.16, (o.y || 0) + 1.3, o.z + Math.sin(h) * 0.42 + Math.cos(h) * 0.16);
    return p;
  }
  update(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const S = this.shots[i]; S.t += dt;
      if (S.t > S.life || (S.hit && S.t > 1 && this.G.falls?.cur?.phase === 'up') || S.officer.gone || S.officer.dead) { this.drop(S); this.shots.splice(i, 1); continue; }
      this.step(S);
    }
  }
  step(S) {
    const G = this.G, t = S.t, m = this.muzzle(S);
    const ends = S.hit ? this.stuck(S) : S.miss;
    // the gun in his hand, pointed along the first wire
    const aim = V().subVectors(ends[0], m).normalize(), mouth = m.clone().addScaledVector(aim, 0.13);
    S.gun.position.copy(m).addScaledVector(aim, 0.04); S.gun.lookAt(S.gun.position.clone().add(aim));
    // the puff and flash on firing
    const pk = Math.max(0, 1 - t / 0.35); S.puff.visible = pk > 0; S.puff.position.copy(mouth).addScaledVector(aim, 0.1 + t * 0.6); S.puff.scale.setScalar(0.12 + t * 0.9); S.puff.material.opacity = pk * 0.8;
    // the darts on their way (the top one high, the bottom low), then where they stuck or fell
    const L = S.darts.map((d, k) => ends[k].distanceTo(mouth)), fly = L.map(l => Math.min(1, t * SPEED / Math.max(0.5, l)));
    S.darts.forEach((d, k) => {
      const e = ends[k], f = fly[k];
      // a flight with a little drop that it made up for (the darts leave at a slight angle up)
      const p = mouth.clone().lerp(e, f); p.y += Math.sin(Math.PI * f) * 0.04 * L[k] / 5;
      if (!S.hit && f >= 1) p.y = e.y + 0.02;
      d.position.copy(p);
      const dir = f < 1 ? V().subVectors(e, mouth).normalize() : S.hit ? V().subVectors(e, mouth).normalize() : V(Math.cos(k), -0.15, Math.sin(k)).normalize();
      d.lookAt(p.clone().add(dir));
      // the wire: from the mouth to the dart, straight-ish in the air (a slight wave as it pays out), then slack
      // and sagging, swaying, and trembling with the current
      const w = S.wires[k], P = w.geometry.attributes.position, arr = P.array, len = mouth.distanceTo(p);
      const slack = f < 1 ? 0.015 * len : Math.min(1, (t - L[k] / SPEED) * 3) * (S.hit ? 0.05 + 0.03 * len : 0.0);
      const live = S.hit && t < SHOCK, sway = Math.sin(t * 2.1 + k) * 0.04 * len / 6;
      for (let j = 0; j < SEG; j++) {
        const u = j / (SEG - 1), q = mouth.clone().lerp(p, u);
        const sag = 4 * u * (1 - u);
        if (!S.hit && f >= 1) { q.y = Math.max(e.y + 0.01, q.y - sag * len * 0.5 * Math.min(1, (t - L[k] / SPEED) * 4)); }   // (a miss: the wire falls across the ground)
        else q.y -= sag * slack;
        q.x += sag * (sway + (f < 1 ? Math.sin(u * 18 - t * 40) * 0.01 : 0) + (live ? (Math.random() - 0.5) * 0.008 : 0));
        q.z += sag * (f < 1 ? Math.cos(u * 15 - t * 37) * 0.01 : 0);
        arr[j * 3] = q.x; arr[j * 3 + 1] = q.y; arr[j * 3 + 2] = q.z;
      }
      P.needsUpdate = true;
    });
    // the current: sparks and arcs at the barbs (once they're in) and at the cartridge's mouth
    const live = S.hit && fly[0] >= 1 && t < SHOCK;
    const at = [S.darts[0].position, S.darts[1].position, mouth];
    for (let k = 0; k < 3; k++) {
      const s = S.sparks[k], arc = S.arcs[k], on = live && Math.random() < 0.8 || (!S.hit && k === 2 && t < 0.25 && Math.random() < 0.5);
      s.visible = on; arc.visible = on && Math.random() < 0.7;
      if (on) { s.position.copy(at[k]); s.scale.setScalar((k === 2 ? 0.12 : 0.17) * (0.45 + Math.random())); s.material.rotation = Math.random() * 6.28; }
      if (arc.visible) {
        const A = arc.geometry.attributes.position, r = k === 2 ? 0.05 : 0.1;
        let q = at[k].clone();
        for (let j = 0; j < 6; j++) { A.array[j * 3] = q.x; A.array[j * 3 + 1] = q.y; A.array[j * 3 + 2] = q.z; q.add(V().set((Math.random() - 0.5) * r, (Math.random() - 0.5) * r, (Math.random() - 0.5) * r)); }
        A.needsUpdate = true;
      }
    }
    if (live && Math.random() < 0.25) G.haptics?.rumble?.(0.5 + Math.random() * 0.5, 0.8, 60);   // (pulses, not a drone)
  }
  drop(S) {
    S.grp.removeFromParent();
    const materials = new Set();
    S.grp.traverse(o => {
      if (!o.isSprite) o.geometry?.dispose?.(); // Sprites share their quad with the rest of the scene.
      if (o.material) materials.add(o.material);
    });
    for (const material of materials) material.dispose();
  }
  clear() { for (const S of this.shots) this.drop(S); this.shots.length = 0; }
}
