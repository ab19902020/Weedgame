// Hand-made car models (GLB) for Cal's own vehicles: the Range Rover. Prepared by
// tools/vehicles/prepare-car.mjs into one body mesh plus four wheels centred on their axles.
//
// Each car on the road gets its own clone (there are only a few): the body follows the sprung pose from
// VehicleRenderer (pitch and roll from acceleration), the wheels follow the ground pose, roll with the
// distance travelled and the fronts steer. The body material is the model's baked PBR texture set, plus:
// headlights with DRLs, tail and brake lights, reversing lights, indicators and the high-level brake light
// lit per pixel where the texture shows a lens; clearcoat where the texture is glossy; crumple, dents and
// broken lamps from the damage zones; and the dark glasshouse areas of the texture shaded as tinted glass.
import { markDynamic } from './sunShadow.js';
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { texture, uv, uniform, vec3, vec4, float, mix, step, smoothstep, abs, max, min, positionGeometry, positionLocal, positionWorld, normalGeometry, normalWorld, cameraPosition, normalize, pow, sin, fract, floor, dot, frontFacing } from 'three/tsl';
import { U } from './env.js';
import { burntShell } from './burntShell.js';
import { lightPool } from './materials.js';
import { PAINT_FINISHES, WHEEL_PAINTS, WINDOW_TINTS, paintMix } from './carCustom.js';
import { measureKit } from './bodyKits.js';

// model space: +Z forward, +Y up, +X the car's left, 0.978 units long. The game's car frame is +X forward.
// the hero models' sizes as the traffic knows them (vehicles.js MODELS), for measuring their bodies
const MODELS_DIM = { rangerover: { L: 4.95, W: 2.02, H: 1.9, wb: 2.91, wr: 0.42, wx: 0.12, plateY: { f: 0.67, r: 0.945 } } };   // (plateY: over its own painted plates)
export const HERO_CARS = {
  rangerover: {
    file: 'vehicles/rangerover.glb', scale: 5.06,
    // (v1.1.3) the outer shell only: the model's own seats, dashboard and steering wheel are left out (a custom
    // interior comes later); from the driver's seat it has the cabin every other car gets (carInterior.js)
    shell: true,
    // driver's eye (right-hand drive), metres in the car frame. The seat's headrest is behind
    // z ≈ −0.55 m; the wheel centre is 0.11 m ahead and 0.85 m up. Eyes sit in front of the
    // headrest, a little above the rim, so the wheel and the hands land in the lower third.
    driver: { fwd: -0.22, side: 0.41, eye: 1.265 },
    // lamp regions (model units) — headlights under the bonnet line, tail clusters on the rear corners
    head: { z: 0.425, x0: 0.112, x1: 0.206, y0: 0.172, y1: 0.228 },
    tail: { z: -0.425, x0: 0.143, x1: 0.212, y0: 0.158, y1: 0.262 },
    // glasshouse: windscreen (z from the scuttle to the roof), tailgate window and side windows; inside
    // these the model's dark texture is shaded as tinted, glossy glass
    screen: { z0: 0.055, z1: 0.25, y0: 0.255, x: 0.172 }, backlight: { z: -0.4, y0: 0.282, y1: 0.372, x: 0.158 },
    sides: { x: 0.118, y0: 0.268, y1: 0.374, z0: -0.425, z1: 0.17 },
  },
};

// how far the steering wheel turns per radian of front-wheel steer (about three turns lock to lock)
const STEER_RATIO = 12;
// the dash, wheel and seats sit this far lower in the shell so the scuttle meets the glass
const CABIN_DROP = 0.03;
const hash = p => fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))).mul(43758.5453));

// the hero cars' shadow stand-in in units of the car's length, height and width (x forward): the lower body from the
// sills to the waistline, the glasshouse from the A pillars to the tailgate, both a little inside the panels
export function heroShadowGeometry() {
  const lower = new THREE.BoxGeometry(0.94, 0.4, 0.9).translate(0, 0.15 + 0.2, 0);
  const upper = new THREE.BoxGeometry(0.6, 0.36, 0.78).translate(-0.12, 0.55 + 0.18, 0);
  const g = new THREE.BufferGeometry(), pos = [], idx = [];
  for (const b of [lower, upper]) { const o = pos.length / 3; pos.push(...b.attributes.position.array); for (const i of b.index.array) idx.push(i + o); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return g;
}

export class HeroCars {
  constructor(scene) {
    this.scene = scene;
    this.assets = new Map();
    this.active = new Map();
    this.seen = new Set();
  }
  // whether a hand-made model brings its own cabin (false for a shell: carInterior.js builds one)
  hasCabin(model) { return !HERO_CARS[model]?.shell; }
  // a hand-made model's measured body for its body kits (null until it has loaded)
  kitFit(model) { return this.assets.get(model)?.kitFit || null; }
  load(model) {
    if (!this.assets.has(model)) {
      this.assets.set(model, null);
      new GLTFLoader().load(HERO_CARS[model].file, g => this.assets.set(model, this.prepare(model, g)), undefined, e => console.warn('Car model failed', model, e));
    }
    const a = this.assets.get(model);
    return a && !a.uploading ? a : null;   // (v1.4.8: and its textures up on the GPU: upload)
  }
  // (v1.4.8) a model's textures (2048 square, several per car) went up to the GPU all at once on the frame its first car
  // was drawn. They go up one a frame as soon as it has loaded (app.js frame), the car drawn once they're all up (until
  // then the instanced stand-in, as while it was loading)
  upload(renderer) {
    const q = this._up; if (!q?.length || !renderer?.initTexture) return;
    const [tex, parts] = q.shift();
    try { renderer.initTexture(tex); } catch (e) { console.warn('car texture', e); }
    parts.uploading--;
  }
  // one-time: find parts, keep the source textures for per-car materials, build the glass geometry
  prepare(model, gltf) {
    const C = HERO_CARS[model], parts = { wheels: {}, cabin: [] };
    gltf.scene.traverse(n => {
      if (!n.isMesh) return;
      const keyName = n.name.startsWith('wheel_') ? n.name : n.parent?.name?.startsWith('wheel_') ? n.parent.name : '';
      if (keyName) {
        const node = n.name.startsWith('wheel_') ? n : n.parent;
        parts.wheels[keyName.slice(6)] = { geo: n.geometry, mat: n.material, pos: node.position.clone() };
      } else if (C.shell && (n.name === 'steering' || n.parent?.name === 'steering' || n.name.startsWith('cabin') || n.parent?.name?.startsWith('cabin'))) {
        // (a shell: its interior isn't drawn)
      } else if (n.name === 'steering' || n.parent?.name === 'steering') {
        const node = n.name === 'steering' ? n : n.parent;
        parts.steering = { geo: n.geometry, mat: n.material, pos: node.position.clone() };
      } else if (n.name === 'body' || n.parent?.name === 'body') parts.body = { geo: n.geometry, mat: n.material };
      else if (n.name.startsWith('cabin') || n.parent?.name?.startsWith('cabin')) parts.cabin.push({ geo: n.geometry, mat: n.material });
    });
    parts.wheelMat = wheelMaterial(parts.wheels.fl.mat);
    // (v0.89) the body measured in the car frame (model turned a quarter round y and scaled), for fitted body kits
    if (parts.body) {
      const src = parts.body.geo.attributes.position.array, out = new Float32Array(src.length), k = C.scale;
      for (let i = 0; i < src.length; i += 3) { out[i] = src[i + 2] * k; out[i + 1] = src[i + 1] * k; out[i + 2] = -src[i] * k; }
      parts.kitFit = measureKit(out, MODELS_DIM[model] || { L: 4.95, W: 2.02, H: 1.9, wb: 2.91, wr: 0.42, wx: 0.12 }, parts.body.geo.index?.array);
    }
    // (v1.4.8) its textures, for upload
    const seen = new Set(), mats = [parts.body?.mat, parts.steering?.mat, ...parts.cabin.map(c => c.mat), ...Object.values(parts.wheels).map(w => w.mat)];
    for (const m of mats.flat()) if (m) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap']) { const t = m[k]; if (t?.isTexture && t.image && !seen.has(t)) seen.add(t); }
    if (seen.size) { parts.uploading = seen.size; (this._up ||= []).push(...[...seen].map(t => [t, parts])); }
    return parts;
  }
  create(model, parts) {
    const C = HERO_CARS[model];
    const body = new THREE.Group(), ground = new THREE.Group();
    body.matrixAutoUpdate = ground.matrixAutoUpdate = false;
    const mBody = new THREE.Group(), mGround = new THREE.Group();
    for (const m of [mBody, mGround]) { m.rotation.y = Math.PI / 2; m.scale.setScalar(C.scale); }
    body.add(mBody); ground.add(mGround);
    const state = {
      brake: uniform(0), lights: uniform(0), reverse: uniform(0), indL: uniform(0), indR: uniform(0),
      camIn: uniform(0), dmg: uniform(new THREE.Vector4()), paint: uniform(new THREE.Vector3(1, 1, 1)),
      burnt: uniform(0), burning: uniform(0),
      sec: uniform(new THREE.Vector4(0, 0, 0, 0)),
      pearl: uniform(new THREE.Vector4(0, 0, 0, 0)),
      fin: uniform(new THREE.Vector4(0.28, 0.24, 0.45, 0.18)),
      cust: uniform(new THREE.Vector4(0, 0, 0, 0)),
      wCol: uniform(new THREE.Vector4(0.58, 0.60, 0.63, 0)),
      ext: uniform(new THREE.Vector4(0, 0, 0, 0)),   // (v0.88) livery id, paint finish id
    };
    const mesh = new THREE.Mesh(parts.body.geo, bodyMaterial(parts.body.mat, C, state));
    // (85,000 triangles: culled to the view like anything else, and kept out of the shadow pass, where a plain
    // box the car's size casts its shadow instead)
    if (!parts.body.geo.boundingSphere) parts.body.geo.computeBoundingSphere();
    parts.body.geo.boundingSphere.radius *= 1.15;   // (the damage shader moves panels a little)
    // (v0.69.2) the body doesn't take the sun's shadow map: the only caster near it is its own stand-in below, which
    // sits inside the body and was shading the bonnet, boot and flanks with stripes of acne (and, on the presets that
    // redraw the map every other frame, a copy of it a metre behind the moving car). The instanced cars do the same.
    mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = true;
    mBody.add(mesh);
    const cabin = [];
    for (const c of parts.cabin) {
      const cm = new THREE.Mesh(c.geo, cabinMaterial(c.mat));
      cm.castShadow = true; cm.receiveShadow = false; cm.frustumCulled = false;   // (inside the stand-in: it would be black)
      cm.position.y = -CABIN_DROP;
      mBody.add(cm); cabin.push(cm);
    }
    let column = null;
    if (parts.steering) {
      const piv = new THREE.Group(); piv.position.copy(parts.steering.pos); piv.position.y -= CABIN_DROP;
      const sm = new THREE.Mesh(parts.steering.geo, cabinMaterial(parts.steering.mat));
      sm.castShadow = true; sm.frustumCulled = false;
      piv.add(sm);
      const hands = driverHands();
      piv.add(hands);
      mBody.add(piv); column = piv;
    }
    const wMat = wheelMaterial(parts.wheels.fl.mat, state);
    const wheels = {};
    for (const [k, w] of Object.entries(parts.wheels)) {
      const piv = new THREE.Group(); piv.position.copy(w.pos);
      const wm = new THREE.Mesh(w.geo, wMat); wm.castShadow = true;
      piv.add(wm); mGround.add(piv); wheels[k] = { piv, mesh: wm };
    }
    // the shadow caster: an invisible stand-in the shape of the car (on the ground group, so it doesn't sway): a lower
    // body to the waistline and a narrower glasshouse on top, set back from the nose (v0.69.2: it was one box the full
    // height of the roof from bumper to bumper, which cast a brick-shaped shadow with no bonnet or windows)
    const shadowBox = new THREE.Mesh(this.shadowGeo ||= heroShadowGeometry(), this.shadowMat ||= Object.assign(new THREE.MeshBasicNodeMaterial({ colorWrite: false, depthWrite: false }), { name: 'heroCarShadow' }));
    shadowBox.castShadow = true; shadowBox.receiveShadow = false; shadowBox.frustumCulled = false; shadowBox.renderOrder = -1;
    ground.add(shadowBox);
    this.scene.add(markDynamic(body), markDynamic(ground));   // (v1.7.5: the moving shadow map, sunShadow.js)
    return { model, body, ground, wheels, wMat, column, cabin, state, mesh, shadowBox };
  }
  // Cal's arms to the hero cabin's wheel: the hands' holds (driverHands: each on the rim, +y out from the wheel's
  // middle, +z toward the bonnet), his eye where the camera is, the car's own forward (+z) and up
  ownArms(c, hands, bodyM) {
    const D = this.G?.cockpit?.driveArms; if (!D?.ready) return false;
    c.column.updateMatrixWorld(true);
    const o = this._af ||= { eye: new THREE.Vector3(), fwd: new THREE.Vector3(), up: new THREE.Vector3(), scale: 1, hands: [0, 1].map(() => ({ p: new THREE.Vector3(), F: new THREE.Vector3(), N: new THREE.Vector3(), pole: new THREE.Vector3(), rimC: new THREE.Vector3(), rimT: new THREE.Vector3(), rimR: 0.017 })) };
    o.eye.copy(this.G.camera.position);
    o.fwd.set(0, 0, 1).transformDirection(bodyM); o.up.set(0, 1, 0).transformDirection(bodyM);
    const left = new THREE.Vector3().crossVectors(o.up, o.fwd).normalize();
    // (children[0] is on the car's left, +x: the left hand; DriveArms wants the right first)
    for (let k = 0; k < 2; k++) {
      const h = hands.children[k ? 0 : 1], m = h.matrixWorld, out = o.hands[k], side = k ? 1 : -1;
      const radial = new THREE.Vector3(0, 1, 0).transformDirection(m), toward = new THREE.Vector3(0, 0, 1).transformDirection(m);
      out.F.copy(toward).multiplyScalar(0.9).addScaledVector(radial, 0.25).normalize();
      out.N.copy(radial).negate();
      out.p.setFromMatrixPosition(m).addScaledVector(radial, 0.024).addScaledVector(toward, -0.02);
      out.pole.copy(o.up).multiplyScalar(-0.75).addScaledVector(left, side * 0.6).addScaledVector(o.fwd, -0.25);
      // (v1.7.19) the rim under the hand, for the fingers to close round it (armIK grip)
      out.rimC.setFromMatrixPosition(m); out.rimT.crossVectors(radial, toward).normalize();
    }
    return D.pose(o);
  }
  // called by VehicleRenderer for each visible hero car with its ground and sprung body matrices
  // far off (the instanced SUV stands in, vehicles.js): keep this car's meshes and materials, just hidden
  hide(v) {
    const id = v.id || v.model, c = this.active.get(id); if (!c) return;
    this.seen.add(id); c.body.visible = c.ground.visible = false;
  }
  place(v, groundM, bodyM, d2 = 0) {
    const parts = this.load(v.model); if (!parts) return;
    const id = v.id || v.model + ':' + this.seen.size;
    let c = this.active.get(id);
    // (v1.4.8) one of this model that went out of view earlier, kept with its materials built: no new shaders to make
    // (a new body material is a full shader graph to build: a hitch each time a hero car came into view)
    if (!c) { c = this.spare?.get(v.model)?.pop() || this.create(v.model, parts); this.active.set(id, c); }
    this.seen.add(id);
    c.body.visible = c.ground.visible = true;
    // the cabin (seats, dash, wheel) only close to or inside it, and never in the shadow pass (the body casts it);
    // the body's own shadow only inside the sun's shadow box
    const near = d2 < 12 * 12 || !!v.camInside;
    for (const m of c.cabin) { m.visible = near; m.castShadow = false; }
    if (c.column) c.column.visible = near;
    // the box casts the shadow (inside the sun's shadow box only); sized to the car once
    if (!c.shadowSized && v.def) { c.shadowBox.scale.set(v.def.L, v.def.H || 1.8, v.def.W); c.shadowBox.position.set(0, 0, 0); c.shadowSized = true; }
    // (only where the other cars cast sun shadows too, High: on Low and Medium every car has just its contact shadow)
    c.shadowBox.castShadow = this.castShadows !== false;
    c.shadowBox.visible = c.shadowBox.castShadow && d2 < 110 * 110;
    for (const w of Object.values(c.wheels)) { w.mesh.castShadow = false; w.mesh.frustumCulled = true; }
    c.body.matrix.copy(bodyM); c.ground.matrix.copy(groundM);
    c.body.matrixWorldNeedsUpdate = c.ground.matrixWorldNeedsUpdate = true;
    const spin = v.spin || 0, steer = v.player ? (v.steer || 0) : (v.steerVis || 0);
    for (const [k, w] of Object.entries(c.wheels)) w.mesh.rotation.set(spin, k[0] === 'f' ? -steer : 0, 0, 'YXZ');
    // column is model +Z (toward the bonnet): left lock is counterclockwise from the driver's seat.
    // The hands are on the same pivot, so they turn with the wheel.
    if (c.column) {
      c.column.rotation.z = -steer * STEER_RATIO;
      const hands = c.column.children.find(n => n.name === 'hands');
      if (hands) {
        // (v1.7.13) from the driver's seat, Cal's own arms on the wheel (fpArms.js DriveArms, through the cabin code's
        // carInterior.js): his jacket's sleeves and his hands, not these blocks, which are only until they've loaded
        let own = false;
        if (v.camInside && v.player) own = this.ownArms(c, hands, bodyM);
        hands.visible = !!v.camInside && !own;
        if (v.camInside && !own && v.handSkin != null) {
          hands.userData.skin.color.setHex(v.handSkin);
          hands.userData.cloth.color.setHex(v.handCloth);
        }
      }
    }
    const s = c.state, blink = (performance.now() / 666) % 1 < 0.5 ? 1 : 0;
    s.camIn.value = v.camInside ? 1 : 0;
    const paint = this._tmpC ||= new THREE.Color();
    paint.setHex(v.paint == null ? 0xffffff : v.paint);
    s.paint.value.set(paint.r, paint.g, paint.b);
    if (v.custom) {
      const cu = v.custom;
      const f = PAINT_FINISHES[cu.finish || 0] || PAINT_FINISHES[0];
      paint.setHex(cu.secondary ?? 0x121316);
      s.sec.value.set(paint.r, paint.g, paint.b, cu.twoTone || 0);
      paint.setHex(cu.pearl ?? 0x2ef2ff);
      s.pearl.value.set(paint.r, paint.g, paint.b, cu.finish === 2 ? 1 : 0);
      s.fin.value.set(f.rough, f.metal, f.coat, f.coatRough);
      s.cust.value.set(1, WINDOW_TINTS[cu.tint || 0]?.val ?? 0, 0, 0);
      s.ext.value.set(cu.stripe || 0, cu.finish || 0, 0, 0);
      const wp = WHEEL_PAINTS[cu.wheel || 0];
      // (v1.2.6) the body-colour and two-tone rims take the car's own colours
      if (wp && wp.mode === 3) { paint.setHex(v.paint ?? 0xffffff); s.wCol.value.set(paint.r, paint.g, paint.b, 1); }
      else if (wp && wp.mode === 4) { paint.setHex(cu.secondary ?? 0x121316); s.wCol.value.set(paint.r, paint.g, paint.b, 1); }
      else if (wp && cu.wheel > 0) s.wCol.value.set(wp.rgb[0], wp.rgb[1], wp.rgb[2], 1);
      else s.wCol.value.set(0.58, 0.60, 0.63, 0);
    } else {
      s.sec.value.set(0, 0, 0, 0);
      s.pearl.value.set(0, 0, 0, 0);
      s.fin.value.set(0.28, 0.24, 0.45, 0.18);   // (its first value: a reused car may have been a customised one)
      s.cust.value.set(0, 0, 0, 0);
      s.ext.value.set(0, 0, 0, 0);
      s.wCol.value.set(0.58, 0.60, 0.63, 0);
    }
    s.brake.value = v.brake ? 1 : 0; s.lights.value = v.lights ? (v.fullBeam ? 1.45 : 1) : 0; s.reverse.value = v.reversing ? 1 : 0;
    s.indL.value = (v.ind === 1 || v.hazard) && blink ? 1 : 0; s.indR.value = (v.ind === 2 || v.hazard) && blink ? 1 : 0;
    const d = v.dmg || [0, 0, 0, 0]; s.dmg.value.set(d[0], d[1], d[2], d[3]);
    s.burnt.value = v.burnt ? 1 : 0; s.burning.value = v.burning ? 1 : 0;
  }
  finish() {
    for (const [id, c] of this.active) if (!this.seen.has(id)) {
      // (v1.4.8) kept for the next of the model to come along (a couple of each), hidden: place() sets everything again
      const sp = (this.spare ||= new Map()), list = sp.get(c.model) || (sp.set(c.model, []), sp.get(c.model));
      if (list.length < 2) { c.body.visible = c.ground.visible = false; list.push(c); this.active.delete(id); continue; }
      this.scene.remove(c.body, c.ground);
      c.mesh.material.dispose();
      for (const m of c.cabin) m.material.dispose();
      if (c.column) {
        const seen = new Set();
        c.column.traverse(o => { if (o.material && !seen.has(o.material)) { seen.add(o.material); o.material.dispose(); } });
      }
      this.active.delete(id);
    }
    this.seen.clear();
  }
}

function driverHands() {
  // model units, on the steering pivot: +Y up the wheel, +X the car's left, +Z toward the bonnet.
  // High ten-and-two so the knuckles sit in the driver's view. They turn with the wheel.
  const g = new THREE.Group(); g.name = 'hands';
  const skin = new THREE.MeshStandardNodeMaterial({ color: 0xb48265, roughness: 0.55 });
  const cloth = new THREE.MeshStandardNodeMaterial({ color: 0x314958, roughness: 0.82 });
  g.userData.skin = skin; g.userData.cloth = cloth;
  const R = 0.043, a = 0.95;
  for (const sign of [1, -1]) {
    const h = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.007, 0.010), skin);
    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.006, 0.014), skin);
    fingers.position.set(0, 0.003, 0.008); fingers.rotation.x = -1.05;
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.005, 0.011), skin);
    thumb.position.set(-sign * 0.009, -0.001, -0.002); thumb.rotation.z = -sign * 0.4;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.009, 0.032), cloth);
    arm.position.set(-sign * 0.002, -0.016, -0.006); arm.rotation.x = 1.05; arm.rotation.z = -sign * 0.35;
    h.add(palm, fingers, thumb, arm);
    for (const o of h.children) o.frustumCulled = false;
    h.position.set(sign * Math.sin(a) * R, Math.cos(a) * R, -0.008);
    h.rotation.z = -sign * a;
    g.add(h);
  }
  g.visible = false;
  return g;
}

function cabinMaterial(src) {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide });
  m.envMapIntensity = 0.25;
  m.colorNode = src.map ? texture(src.map, uv()).rgb.mul(1.12) : vec3(src.color?.r ?? 0.4, src.color?.g ?? 0.4, src.color?.b ?? 0.4);
  if (src.metalnessMap) {
    const rm = texture(src.metalnessMap, uv());
    m.roughnessNode = rm.g.max(0.42);
    m.metalnessNode = rm.b.min(0.18);
  } else if (src.roughnessMap) {
    m.roughnessNode = texture(src.roughnessMap, uv()).g.max(0.42);
    m.metalnessNode = float(0.05);
  } else {
    m.roughnessNode = float(0.58);
    m.metalnessNode = float(0.05);
  }
  if (src.normalMap) m.normalMap = src.normalMap;
  return m;
}

function wheelMaterial(src, s = null) {
  const m = new THREE.MeshStandardNodeMaterial();
  const base = texture(src.map, uv()).rgb;
  if (s) {
    const lum = base.dot(vec3(0.3, 0.59, 0.11));
    const isRim = smoothstep(0.18, 0.36, lum);
    m.colorNode = mix(base, s.wCol.xyz.mul(lum.mul(1.4).clamp(0.45, 1.35)), isRim.mul(s.wCol.w));
  } else {
    m.colorNode = base;
  }
  if (src.metalnessMap) { const rm = texture(src.metalnessMap, uv()); m.roughnessNode = rm.g; m.metalnessNode = rm.b; }
  if (src.normalMap) { m.normalMap = src.normalMap; }
  return m;
}

function bodyMaterial(src, C, s) {
  // double-sided: from inside (driver's view) and through any gap the inside of the shell reads as a dark
  // cabin interior instead of letting you see straight through the car
  const m = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide });
  const back = float(1).sub(float(frontFacing));
  const p = positionGeometry, ax = abs(p.x);
  const base = texture(src.map, uv()).rgb;
  const rm = src.metalnessMap ? texture(src.metalnessMap, uv()) : vec4(1, 0.5, 0, 1);
  const lum = base.dot(vec3(0.3, 0.59, 0.11)), sat = max(max(base.r, base.g), base.b).sub(min(min(base.r, base.g), base.b));
  const d = s.dmg;
  // damage zones in model units (+Z front): front, rear, left (+X), right (-X)
  const zF = smoothstep(0.27, 0.49, p.z), zR = smoothstep(-0.27, -0.49, p.z), zL = smoothstep(0.12, 0.21, p.x), zRt = smoothstep(-0.12, -0.21, p.x);
  const dm = d.x.mul(zF).add(d.y.mul(zR)).add(d.z.mul(zL)).add(d.w.mul(zRt)).clamp(0, 1);
  const n0 = hash(floor(p.mul(vec3(900, 260, 900)))), n1 = hash(floor(p.mul(23)).add(3.1));   // n0: fine streaks; n1: panel-sized dents
  m.positionNode = positionLocal.add(vec3(
    d.z.mul(zL).mul(-0.024).add(d.w.mul(zRt).mul(0.024)),
    d.x.mul(zF).add(d.y.mul(zR)).mul(n1.sub(0.4)).mul(0.012),
    d.x.mul(zF.mul(zF)).mul(-0.06).add(d.y.mul(zR.mul(zR)).mul(0.055))).mul(float(0.6).add(n1.mul(0.8))));
  // lamps: inside each region, only where the texture shows a lens (bright, or red at the back)
  const H = C.head, T = C.tail;
  const inHead = step(H.z, p.z).mul(step(H.x0, ax)).mul(step(ax, H.x1)).mul(step(H.y0, p.y)).mul(step(p.y, H.y1));
  const headLens = inHead.mul(smoothstep(0.28, 0.55, lum));
  const inTail = step(p.z, T.z).mul(step(T.x0, ax)).mul(step(ax, T.x1)).mul(step(T.y0, p.y)).mul(step(p.y, T.y1));
  const red = smoothstep(0.08, 0.2, base.r.sub(max(base.g, base.b)));
  const tailLens = inTail.mul(red);
  const revLens = inTail.mul(step(p.y, T.y0 + 0.025)).mul(smoothstep(0.35, 0.6, lum));
  const hiStop = step(p.z, -0.4).mul(step(ax, 0.045)).mul(step(0.358, p.y)).mul(step(p.y, 0.374));
  const indFront = inHead.mul(step(H.x1 - 0.022, ax)), indRear = inTail.mul(step(T.y1 - 0.03, p.y));
  const indOn = mix(s.indR, s.indL, step(0, p.x));   // +X is the car's left
  const brokenF = smoothstep(0.38, 0.6, d.x), brokenR = smoothstep(0.38, 0.6, d.y);
  // glass: the windscreen is a raked pane, not a box. It runs from the scuttle (low, forward) up to the
  // header (high, back). A box cut left the lower glass solid, so the dash and cowl filled the view.
  const Bk = C.backlight, Sd = C.sides;
  const zGlass = float(0.505).sub(p.y.mul(1.28));
  const dzG = p.z.sub(zGlass);
  const inScreen = step(0.192, p.y).mul(step(p.y, 0.352)).mul(step(ax, 0.182)).mul(step(-0.16, dzG)).mul(step(dzG, 0.06));
  const screenHole = step(0.192, p.y).mul(step(p.y, 0.344)).mul(step(ax, 0.172)).mul(step(-0.08, p.z)).mul(step(p.z, 0.30));
  const inBack = step(p.z, Bk.z).mul(step(Bk.y0, p.y)).mul(step(p.y, Bk.y1)).mul(step(ax, Bk.x));
  const inSide = step(Sd.x, ax).mul(step(Sd.y0, p.y)).mul(step(p.y, Sd.y1)).mul(step(Sd.z0, p.z)).mul(step(p.z, Sd.z1));
  // the texture has the cabin (seats, dash) baked into the glass, so the middle of each pane is glass whatever
  // its colour; only the edges, where frame and seals meet the glass, go by the texture
  const coreS = inScreen;
  const coreB = inBack.mul(step(Bk.y0 + 0.01, p.y)).mul(step(p.y, Bk.y1 - 0.01)).mul(step(ax, Bk.x - 0.02));
  const coreSd = inSide.mul(step(Sd.y0 + 0.012, p.y)).mul(step(p.y, Sd.y1 - 0.014)).mul(step(Sd.z0 + 0.025, p.z)).mul(step(p.z, Sd.z1 - 0.02));
  const glass0 = max(max(max(inScreen, inBack), inSide).mul(smoothstep(0.42, 0.22, lum)).mul(smoothstep(0.28, 0.14, sat)), max(max(coreS, coreB), coreSd));
  // the windows are two layers, and the outer one has gaps: from outside, the inner layer shows through them
  // from behind. Seen from outside the car, back faces in (and just inboard of) the glasshouse are glass too,
  // not cabin trim (which drew grey blotches all over the windows)
  const inScreenL = step(0.19, p.y).mul(step(p.y, 0.350)).mul(step(ax, 0.188)).mul(step(-0.18, dzG)).mul(step(dzG, 0.08));
  const inBackL = step(p.z, Bk.z + 0.03).mul(step(Bk.y0 - 0.01, p.y)).mul(step(p.y, Bk.y1 + 0.01)).mul(step(ax, Bk.x + 0.01));
  const inSideL = step(Sd.x - 0.025, ax).mul(step(Sd.y0 - 0.01, p.y)).mul(step(p.y, Sd.y1 + 0.01)).mul(step(Sd.z0 - 0.01, p.z)).mul(step(p.z, Sd.z1 + 0.01));
  const innerGlass = back.mul(max(max(inScreenL, inBackL), inSideL)).mul(float(1).sub(s.camIn));
  const inside = back.sub(innerGlass);
  const glass = max(glass0, innerGlass);
  // colour: the baked paint, darker and scuffed where dented (+ custom window tint)
  const scuff = step(0.9, n0).mul(smoothstep(0.15, 0.5, dm)).mul(float(1).sub(glass));
  const glassBase = mix(mix(vec3(0.01, 0.013, 0.017), base.mul(0.3), 0.3), vec3(0.002, 0.003, 0.004), s.cust.y);
  let col = mix(base, glassBase, glass);
  col = col.mul(float(1).sub(dm.mul(n1.sub(0.3)).mul(0.35)));
  col = mix(col, vec3(0.3, 0.3, 0.29), scuff);
  col = mix(col, vec3(0.03), brokenF.mul(headLens).mul(step(0.5, n0)));
  // body colour: bright, low-saturation panels take the car's paint, two-tone & pearlescent sheen.
  const panels = smoothstep(0.42, 0.7, lum).mul(smoothstep(0.28, 0.1, sat)).mul(float(1).sub(glass)).mul(float(1).sub(headLens)).mul(float(1).sub(tailLens));
  const mode = s.sec.w;
  const mRoof = smoothstep(0.24, 0.28, p.y);
  const mSplit = smoothstep(0.16, 0.13, p.y);
  const mTop = smoothstep(0.145, 0.115, ax).mul(smoothstep(0.17, 0.21, p.y));
  const mRear = smoothstep(0.02, -0.04, p.z);
  // (v1.2.6) the fades eased over the whole body, dithered, and met in OKLab (carCustom.paintMix)
  const ease = t => { const c = t.clamp(0, 1); return c.mul(c).mul(c.mul(c.mul(6).sub(15)).add(10)); };
  const dith = fract(sin(dot(p.mul(1731.7), vec3(12.9898, 78.233, 37.719))).mul(43758.5453)).sub(0.5).mul(0.018);
  const uz = float(0.47).sub(p.z).div(0.94).add(dith), uy = float(0.34).sub(p.y).div(0.3).add(dith);
  const mGradZ = ease(uz.sub(0.12).div(0.76));
  const mGradY = ease(uy.sub(0.06).div(0.9));
  const mDiag = ease(uz.mul(0.6).add(uy.mul(0.55)).sub(0.12).div(0.95));
  const mEnds = ease(abs(uz.sub(0.5)).mul(2).sub(0.25).div(0.75));
  const ttMix = step(0.5, mode).mul(step(mode, 1.5)).mul(mRoof)
    .add(step(1.5, mode).mul(step(mode, 2.5)).mul(mSplit))
    .add(step(2.5, mode).mul(step(mode, 3.5)).mul(mTop))
    .add(step(3.5, mode).mul(step(mode, 4.5)).mul(mRear))
    .add(step(4.5, mode).mul(step(mode, 5.5)).mul(mGradZ))
    .add(step(5.5, mode).mul(step(mode, 6.5)).mul(mGradY))
    .add(step(6.5, mode).mul(step(mode, 7.5)).mul(mDiag))
    .add(step(7.5, mode).mul(mEnds))
    .add(heroLivery(s.ext.x, p, ax, mRoof)).min(1).mul(s.cust.x);
  const vDir = normalize(cameraPosition.sub(positionWorld));
  // (v0.88) the garage's newer finishes: chameleon colour-shift, carbon weave, brushed grain
  const fin = s.ext.y, isF = k => step(k - 0.5, fin).mul(step(fin, k + 0.5));
  const graze = float(1).sub(max(dot(normalWorld, vDir), 0));
  const weave = step(0.5, abs(fract(p.z.add(p.y).mul(160).mul(0.5)).sub(fract(p.z.sub(p.y).add(p.x).mul(160).mul(0.5))))).mul(0.55).add(0.25);
  const carbonCol = mix(vec3(0.010, 0.011, 0.013), vec3(0.055, 0.058, 0.064), weave);
  const grain = fract(sin(p.y.mul(1800).add(p.x.mul(700))).mul(43758.5453)).mul(0.35).add(0.65);
  const pearlCol = mix(mix(s.pearl.xyz, carbonCol, isF(9)), s.paint.mul(grain.mul(1.2)), isF(8));
  const pearlF = pow(graze, 1.85).mul(0.72).mul(s.pearl.w)
    .add(smoothstep(0.08, 0.75, graze).mul(0.96).mul(isF(7))).add(isF(9).mul(0.92)).add(isF(8).mul(0.55)).min(1).mul(s.cust.x);
  const paintRGB = mix(paintMix(s.paint, s.sec.xyz, ttMix), pearlCol, pearlF);
  col = mix(col, col.mul(paintRGB), panels);
  // interior: charcoal trim and leather, a little lighter low down (seats, floor) than up at the headlining
  const trim = vec3(0.028, 0.026, 0.024).mul(float(0.8).add(base.dot(vec3(0.3, 0.59, 0.11)).mul(0.6)));
  // burnt out (fireFx.js): soot black with blistered rust on the panels, the glass gone, the cabin a black hole
  const rustN = hash(floor(p.mul(41)).add(7.7)), ashN = hash(floor(p.mul(170)).add(1.3));
  const charCol = mix(vec3(0.022, 0.02, 0.019).mul(float(0.65).add(ashN.mul(0.7).add(rustN.mul(0)))), burntShell(positionGeometry, normalWorld.y, col, float(1), positionGeometry.y.div(1.45).clamp(0, 1)), panels);   // (v1.2.3 burntShell.js)
  m.colorNode = mix(mix(col, trim, inside), mix(charCol, vec3(0.006), max(glass, inside)), s.burnt);
  // from inside, the window openings are cut out so the driver sees the road; from outside they stay glass
  const winRegion = max(max(inScreen, inBack), inSide.mul(step(Sd.y0 + 0.008, p.y)).mul(step(p.y, Sd.y1 - 0.012)));
  // (the model also has an inner glass layer facing into the cabin: cut that too)
  const inward = step(normalGeometry.dot(p.sub(vec3(0, 0.29, -0.08))), 0);
  // only while the camera sits inside this car: the windscreen is cut on both faces so the road shows through
  m.opacityNode = float(1).sub(max(max(inside, inward).mul(winRegion), screenHole).mul(s.camIn));
  m.alphaTest = 0.5;
  // gloss: clean automotive lacquer on painted panels and glass (+ custom paint finishes)
  const cp = panels.mul(s.cust.x);
  const rough = mix(rm.g.max(0.28), s.fin.x, cp), metal = mix(rm.b.min(0.28), s.fin.y, cp);
  m.roughnessNode = mix(mix(mix(mix(rough, float(0.10), glass), float(0.85), scuff), float(0.75), inside), float(0.93), s.burnt);
  m.metalnessNode = metal.mul(float(1).sub(scuff)).mul(float(1).sub(glass)).mul(float(1).sub(inside)).mul(float(1).sub(s.burnt.mul(0.8)));
  const baseCoat = max(float(1).sub(smoothstep(.38,.75,rough)).mul(.64), glass.mul(.72));
  m.clearcoatNode = mix(baseCoat, s.fin.z, cp).mul(float(1).sub(dm.mul(0.8))).mul(float(1).sub(inside)).mul(float(1).sub(s.burnt));
  m.clearcoatRoughnessNode = mix(mix(mix(float(.145).sub(U.wet.mul(.042)), s.fin.w, cp), float(0.09), glass), float(0.5), dm);
  if (src.normalMap) m.normalMap = src.normalMap;
  // emission
  const head = headLens.mul(float(1).sub(indFront)).mul(float(1).sub(brokenF));
  const drl = head.mul(0.9), beam = head.mul(s.lights).mul(4);
  const tail = tailLens.mul(float(1).sub(indRear)).mul(float(1).sub(brokenR)).mul(s.lights.mul(0.9).add(s.brake.mul(3.2)).add(0.05));
  const rev = revLens.mul(s.reverse).mul(2.5).mul(float(1).sub(brokenR));
  const ind = indFront.mul(step(0.3, lum)).add(indRear.mul(red)).min(1).mul(indOn).mul(4);
  // on fire: the flames inside light the glass and the cabin from within, flickering
  const flick = float(0.72).add(sin(U.t.mul(23).add(p.z.mul(30))).mul(0.16)).add(sin(U.t.mul(41).add(p.x.mul(50)).add(p.y.mul(70))).mul(0.12));
  const fireE = vec3(1, 0.42, 0.09).mul(max(glass, inside)).mul(s.burning).mul(flick).mul(2.2);
  m.emissiveNode = vec3(0.9, 0.93, 1).mul(drl.mul(float(1).sub(inside))).add(vec3(1, 0.95, 0.85).mul(beam))
    .add(vec3(1, 0.04, 0.02).mul(tail)).add(vec3(1, 0.03, 0.02).mul(hiStop).mul(s.brake).mul(3))
    .add(vec3(1, 0.98, 0.95).mul(rev)).add(vec3(1, 0.5, 0.05).mul(ind)).mul(float(1).sub(s.burnt))
    .add(fireE).add(lightPool(positionWorld).mul(mix(mix(col, trim, inside), charCol, s.burnt)));
  return m;
}

// (v0.88) the garage's liveries on the hero cars' body, in their model units (y 0..0.37 up, z along, x across;
// carCustom.js STRIPE_MODES): 1 twin Le Mans, 2 side line, 3 offset rally, 4 bonnet blackout, 5 pinstripe,
// 6 chequered roof, 7 splinter camo, 8 tiger stripes, 9 lower fade
function heroLivery(id, p, ax, mRoof) {
  const isS = k => step(k - 0.5, id).mul(step(id, k + 0.5));
  const upper = smoothstep(0.2, 0.23, p.y);
  const leMans = isS(1).mul(step(0.012, ax)).mul(step(ax, 0.06)).mul(upper);
  const side = isS(2).mul(step(0.12, ax)).mul(smoothstep(0.1, 0.11, p.y)).mul(smoothstep(0.15, 0.14, p.y));
  const rally = isS(3).mul(step(0.03, p.x)).mul(step(p.x, 0.09)).mul(upper);
  const bonnet = isS(4).mul(step(0.18, p.z)).mul(upper);
  const pin = isS(5).mul(step(0.12, ax)).mul(smoothstep(0.004, 0.0, abs(p.y.sub(0.2))));
  const cx = step(0.5, fract(p.z.mul(14))), cz = step(0.5, fract(p.x.mul(14)));
  const chk = isS(6).mul(mRoof).mul(cx.add(cz).sub(cx.mul(cz).mul(2)));
  const cell = floor(vec3(p.z.mul(11).add(p.y.mul(5)), p.x.mul(11).sub(p.y.mul(4)), 0));
  const camo = isS(7).mul(step(0.55, fract(sin(dot(cell, vec3(12.9898, 78.233, 1))).mul(43758.5453))));
  const tiger = isS(8).mul(step(0.55, sin(p.z.mul(60).add(sin(p.y.mul(40).add(p.x.mul(20))).mul(1.6))))).mul(step(0.05, p.y));
  const fade = isS(9).mul(smoothstep(0.16, 0.06, p.y));
  return leMans.add(side).add(rally).add(bonnet).add(pin).add(chk).add(camo).add(tiger).add(fade);
}
