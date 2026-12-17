import { aimingFromCar } from './streetAssist.js';
import { AircraftCrash } from './aircraftCrash.js';
import { contactPoint } from './fightFx.js';
// Fighting and firearms for Cal.
//  - Weapons (weaponsData.js): picked on the weapon wheel (hud.js), drawn and held for real: the gun is placed
//    from the body (rifle butt in the right shoulder, handguns and SMGs out in front of the chest) and both arms
//    are solved onto it (armIK.js), right palm round the grip, index finger on the trigger, left hand on the
//    handguard, pump or round the right hand. Lowered (a low-ready carry, or across the chest when running)
//    until fired; raised and aimed while shooting and for a moment after. Unlimited ammunition: magazines are
//    changed, with the owner's recordings of each kind of reload, but there's always another.
//  - Shots are traced against people (a capsule each, or lying flat when down), vehicles (their boxes),
//    buildings and the ground (marched, then pinned down by bisection), or the walls of the place you're in.
//    Each hit has its effect: a pock and brick dust on a wall, a dusty pit in the tarmac, sparks, a dent and
//    broken glass on a car, a red mist and a proper reaction (hitReactions.js) on a person.
//  - Unarmed: a jab, cross, hook and kick combo (the kick from the clips, the punches with the arms solved onto
//    the target), with a hit-stop and a jolt of the camera when one lands; the knife slashes.
// Police (police.js) hear about assaults and gunfire; crashing into things is left to the insurers.
import { armourK } from './carCustom.js';
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WEAPONS, BY_KEY, SAMPLES, shotInterval, reloadCues, spreadDirs } from './weaponsData.js';
import GUN_CUES from './gunCues.json' with { type: 'json' };
const OLD_SHOT = { pistol: '9mm', heavy: '9mm', uzi: '9mm', smg: '9mm', shotgun: '20g', sawnoff: '20g', ak: '308', akIn: '308', carbine: '308', sniper: '308', rpg: '20g' };
import { GunFx } from './fx.js';
import { HeroArms } from './armIK.js';
import { FpArms } from './fpArms.js';
import { fitOptic, lensMode, sightOf, LENS } from './optics.js';

const UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
// The two helicopter modes use the same local-space airframe. Exclude the lights and search beam.
const planeRay = new THREE.Raycaster(), planeHits = [];
const heliHull = new THREE.Box3(new THREE.Vector3(-3.6, 0.35, -1.25), new THREE.Vector3(4.2, 2.95, 1.25));
const heliRay = new THREE.Ray(), heliInverse = new THREE.Matrix4(), heliContact = new THREE.Vector3();
function helicopterDistance(model, origin, direction, limit) {
  if (!model?.visible) return null;
  model.updateWorldMatrix(true, false);
  heliInverse.copy(model.matrixWorld).invert();
  heliRay.set(origin, direction).applyMatrix4(heliInverse);
  if (!heliRay.intersectBox(heliHull, heliContact)) return null;
  const distance = heliContact.applyMatrix4(model.matrixWorld).distanceTo(origin);
  return distance <= limit ? distance : null;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const smooth01 = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const _eul = new THREE.Euler(), FLIP_Y = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const _lq1 = new THREE.Quaternion(), _lq2 = new THREE.Quaternion();   // (lockUpper's scratch)
const TWIST = 1.2;   // how far (radians) the shoulders turn from the hips towards the aim before the body turns
// the punches of a combo, then a kick: [name, which hand, reach, swing in from the side, reaction, damage]
const COMBO = [['jab', 'L', 0.62, 0, 'jab', 9], ['cross', 'R', 0.66, 0.1, 'jab', 13], ['hook', 'L', 0.5, 0.55, 'stagger', 18], ['kick', null, 0, 0, 'down', 26]];
// (v1.1.3) Cal boxes: real punches from his rig (Meshy's library), strung into a boxer's combinations. Each move: the
// clip, where in it to start (its guard lead-in skipped), when the blow lands and when it's done (clip seconds), the
// hand, the reaction it gives and its damage. Played at SPEED. Tapping Hit runs through a combination (a new one,
// at random, each time he starts again); held, it's a kick (or a knee or an elbow up close).
const SPEED = 1.35;
const MOVES = {
  jab:       { clip: 'bx_jab', r: 1.1, start: 0.25, hit: 0.54, end: 0.95, hand: 'L', reaction: 'jab', dmg: 9 },
  cross:     { clip: 'bx_cross', r: 1.07, start: 0.3, hit: 0.67, end: 1.15, hand: 'R', reaction: 'jab', dmg: 13 },
  hook:      { clip: 'bx_lhook', r: 0.9, start: 0.05, hit: 0.33, end: 0.72, hand: 'L', reaction: 'stagger', dmg: 16 },
  shortHook: { clip: 'bx_shorthook', r: 0.8, start: 0.15, hit: 0.46, end: 0.92, hand: 'L', reaction: 'stagger', dmg: 14 },
  lUpper:    { clip: 'bx_lupper', r: 0.82, start: 0.12, hit: 0.42, end: 0.88, hand: 'L', reaction: 'stagger', dmg: 15 },
  rUpper:    { clip: 'bx_rupper', r: 0.84, start: 0.35, hit: 0.71, end: 1.02, hand: 'R', reaction: 'stagger', dmg: 19 },
  overhand:  { clip: 'bx_rupperhook', r: 1.0, start: 0.4, hit: 0.83, end: 1.3, hand: 'R', reaction: 'down', dmg: 22 },
  flurry:    { clip: 'bx_combo5', r: 0.92, start: 1.1, hit: [1.46, 2.04, 2.58], end: 3.0, hand: 'R', reaction: 'stagger', dmg: 9 },
  elbow:     { clip: 'bx_elbow', r: 0.7, start: 0.9, hit: 1.29, end: 1.8, hand: 'R', reaction: 'stagger', dmg: 20, close: true },
  knee:      { clip: 'bx_knee', r: 0.68, start: 0.55, hit: 0.96, end: 1.6, hand: null, reaction: 'down', dmg: 24, close: true, kick: true },
  kickHigh:  { clip: 'kick_high', r: 1.2, start: 0.55, hit: 1.04, end: 1.7, hand: null, reaction: 'down', dmg: 28, kick: true },
  roundhouse:{ clip: 'kick_round', r: 1.25, start: 0.9, hit: 1.42, end: 2.2, hand: null, reaction: 'down', dmg: 30, kick: true },
  spartan:   { clip: 'kick_spartan', r: 1.15, start: 0.3, hit: 0.75, end: 1.25, hand: null, reaction: 'down', dmg: 26, kick: true, push: 2.6 },
  stepIn:    { clip: 'kick_stepin', r: 1.12, start: 0.1, hit: 0.5, end: 1.1, hand: null, reaction: 'down', dmg: 27, kick: true, lunge: 7 },
  frontKick: { clip: 'kick_straight', r: 1.18, start: 0.25, hit: 0.67, end: 1.2, hand: null, reaction: 'down', dmg: 25, kick: true, push: 2.2 },
};
// combinations, after the counter-punchers: jab-cross-hook, doubled jabs, the left hook to the body and up, an
// uppercut off the hook, and a flurry to finish
const PATTERNS = [
  ['jab', 'cross', 'hook'], ['jab', 'jab', 'cross', 'hook'], ['hook', 'rUpper', 'hook'], ['jab', 'cross', 'shortHook', 'overhand'],
  ['lUpper', 'hook', 'cross'], ['jab', 'cross', 'flurry'], ['shortHook', 'hook', 'overhand'], ['jab', 'rUpper', 'hook', 'cross'],
];
const KICKS = ['kickHigh', 'roundhouse', 'spartan', 'stepIn', 'frontKick'];
// slips and rolls (Aim with fists up; the stick says which): back, ducking under, a bob and weave, a weave, a spin out
const DODGES = {
  back:  { clip: 'dodge_a', start: 0.35, end: 1.3 },
  duck:  { clip: 'dodge_b', start: 0.45, end: 1.33 },
  bob:   { clip: 'dodge_c', start: 0.9, end: 2.2 },
  weave: { clip: 'dodge_d', start: 0.8, end: 2.0 },
  spin:  { clip: 'dodge_spin', start: 0, end: 1.15 },
};
const FEINT = { clip: 'bx_feint', start: 1.45, end: 2.45 };
// rocked by a blow (wanted.js hurt): where to start in each and how long to let it play
const REACTS = [{ clip: 'react_face', start: 0.15, t: 0.6 }, { clip: 'react_face1', start: 1.2, t: 0.7 }, { clip: 'react_gut', start: 0.2, t: 0.7 }, { clip: 'react_hit', start: 0.15, t: 0.6 }];
let moveIds = 0;

export class Combat {
  constructor(G) {
    this.alarms = new Set();
    this.G = G;
    this.fx = new GunFx(G);
    this.loader = new GLTFLoader();
    this.templates = new Map(); this.loading = new Map();
    this.buf = {}; this.bufLoading = null;
    this.s = [0].map(i => ({ i, mag: {}, aim: 0, aimT: 0, fireT: 0, queued: false, reloadT: 0, cues: [], recoil: 0, pump: 0, gun: null, gunKey: null,
      aimDir: new THREE.Vector3(1, 0, 0), aimYaw: 0, target: null, muzzle: new THREE.Vector3(), gunQ: new THREE.Quaternion(), posed: false,
      move: null, combo: 0, comboT: 0, guard: 0, slash: null, shake: 0 }));
    this.reported = -99;
    this.lastShotAt = -99;
    this.projectiles = [];
  }
  key(i) { return this.G.brothers.b[i].weapon || null; }
  weapon(i) { const k = this.key(i); return k ? BY_KEY[k] : null; }
  // ---------------------------------------------------------------- choosing
  select(key, i = this.G.brothers.active) {
    const B = this.G.brothers, b = B.b[i];
    if (key && !BY_KEY[key]) return;
    if (key && this.G.royale?.active && !this.G.royale.owns(key)) return;   // (v1.7.22: in Drop Zone, only what you've found)
    b.weapon = key || null;
    const s = this.s[i]; s.reloadT = 0; s.cues = []; s.aimT = 0; s.queued = false; s.move = null; s.slash = null;
    if (key) { this.model(key); this.sounds(); const w = BY_KEY[key]; if (s.mag[key] == null) s.mag[key] = w.mag || 0;
      this.sample(w.melee || w.throwable ? null : 'rack', b.x, b.y + 1.3, b.z, 0.45); }
    this.G.hud?.weaponChanged?.();
  }
  toggleFireMode() {
    const i = this.G.brothers.active, w = this.weapon(i);
    if (!w?.automatic) return;
    const s = this.s[i], modes = s.fireModes ??= {};
    modes[w.key] = modes[w.key] === 'Single' ? 'Auto' : 'Single';
    s.queued = false;
    this.G.hud?.toast?.(w.name + ' · ' + modes[w.key]);
  }
  status(i = this.G.brothers.active) {
    const w = this.weapon(i); if (!w) return null;
    const s = this.s[i];
    return { name: w.name, key: w.key, mode: w.automatic ? (s.fireModes?.[w.key] || 'Auto') : null, melee: !!w.melee, mag: s.mag[w.key] ?? w.mag, size: w.mag, reloading: s.reloadT > 0 };
  }
  buildProceduralWeapon(key) {
    const root = new THREE.Group();
    if (key === 'grenade') {
      const olive = new THREE.MeshStandardNodeMaterial({ color: 0x3b4d2b, roughness: 0.65, metalness: 0.25 });
      const metal = new THREE.MeshStandardNodeMaterial({ color: 0x8e959c, roughness: 0.35, metalness: 0.8 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), olive);
      body.scale.set(0.92, 1.22, 0.92);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.028, 8), metal);
      neck.position.set(0, 0.056, 0);
      const spoon = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.068, 0.016), olive);
      spoon.position.set(0.022, 0.028, 0); spoon.rotation.z = -0.25;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0025, 6, 12), metal);
      ring.position.set(-0.02, 0.062, 0);
      root.add(body, neck, spoon, ring);
    } else if (key === 'rpg') {
      const tubeMat = new THREE.MeshStandardNodeMaterial({ color: 0x3d4732, roughness: 0.55, metalness: 0.45 });
      const woodMat = new THREE.MeshStandardNodeMaterial({ color: 0x6b4322, roughness: 0.72, metalness: 0.05 });
      const darkMat = new THREE.MeshStandardNodeMaterial({ color: 0x1d2024, roughness: 0.45, metalness: 0.7 });
      const warheadMat = new THREE.MeshStandardNodeMaterial({ color: 0x2e3c24, roughness: 0.5, metalness: 0.35 });
      // Main launch tube along +Z
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 12), tubeMat);
      tube.rotation.x = Math.PI / 2;
      // Flared rear exhaust bell
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.032, 0.14, 12), darkMat);
      bell.rotation.x = Math.PI / 2; bell.position.set(0, 0, -0.49);
      // Wooden heatguard sleeve
      const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.30, 12), woodMat);
      guard.rotation.x = Math.PI / 2; guard.position.set(0, 0, -0.05);
      // Pistol grip & foregrip
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.11, 0.036), darkMat);
      grip.position.set(0, -0.085, 0.05); grip.rotation.x = 0.2;
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.095, 0.032), darkMat);
      fore.position.set(0, -0.08, 0.24);
      // Iron sight post
      const sight = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.055, 0.014), darkMat);
      sight.position.set(0, 0.052, 0.34);
      // Iconic conical RPG-7 warhead protruding from front (+Z)
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 10), darkMat);
      neck.rotation.x = Math.PI / 2; neck.position.set(0, 0, 0.50);
      const coneA = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.022, 0.11, 12), warheadMat);
      coneA.rotation.x = Math.PI / 2; coneA.position.set(0, 0, 0.59);
      const coneB = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.14, 12), warheadMat);
      coneB.rotation.x = Math.PI / 2; coneB.position.set(0, 0, 0.71);
      root.add(tube, bell, guard, grip, fore, sight, neck, coneA, coneB);
    }
    root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    return root;
  }
  model(key) {
    if (this.templates.has(key)) return Promise.resolve(this.templates.get(key));
    if (this.loading.has(key)) return this.loading.get(key);
    const w = BY_KEY[key];
    if (!w.file) {
      const root = this.buildProceduralWeapon(key);
      this.templates.set(key, root);
      return Promise.resolve(root);
    }
    const job = Promise.all([this.loader.loadAsync('weapons/' + w.file + '.glb'), this.optics()]).then(([g, os]) => {
      const m = g.scene; m.getObjectByName('LS_ORIENT_YUP')?.removeFromParent();
      m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
      // (v1.5.0) its sight (optics.js): the iron sights or old scope it stands over cut away, the optic on the rail
      const root = new THREE.Group(); fitOptic(w, m, root, os); root.add(m); root.scale.setScalar(w.scale);
      this.templates.set(key, root); this.loading.delete(key); return root;
    }).catch(e => { console.warn('weapon load', key, e); this.loading.delete(key); return null; });
    this.loading.set(key, job); return job;
  }
  // (v1.5.0) the sights for the guns (www/weapons/optics.glb), loaded once
  optics() { return this._optics ||= this.loader.loadAsync('weapons/optics.glb').then(g => g.scene).catch(e => { console.warn('optics', e); return null; }); }
  sounds() {
    if (this.bufLoading || !this.G.audio?.ctx) return;
    const ctx = this.G.audio.ctx;
    this.bufLoading = Promise.all([
      ...Object.entries(SAMPLES).map(([k, f]) => fetch('sfx/guns/' + f + '.mp3').then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => { this.buf[k] = b; }).catch(() => {})),
      // (v1.2.5) the gun bank: every weapon's own recordings, several takes each (tools/audio/build_guns.py)
      fetch('sfx/gunbank.ogg').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(a => ctx.decodeAudioData(a)).then(b => { this.bank = b; }).catch(e => console.warn('gun bank', e)),
    ]);
  }
  // One of the gun recordings, placed in the world (muffle: a low-pass corner in Hz). A name in the gun bank plays one
  // of its takes (never the same one twice running); indoors a weapon's indoor takes if it has them (name + 'In').
  // (v1.2.5) Heard from further off a shot loses its top (the air takes the crack, the boom carries): a low-pass that
  // closes with the distance from the listener. `when`: an exact start time (automatic fire is laid out evenly on the
  // audio clock, not on the frames), `voice`: a key for the shooter, so the next round of an automatic cuts the last
  // one's tail back instead of piling the tails up into a roar. Returns the start time.
  sample(name, x, y, z, gain = 1, rate = 1, muffle = 0, when = 0, voice = null) {
    const A = this.G.audio; if (!name || !A?.ctx) return 0;
    const ctx = A.ctx, inside = !!this.G.brothers?.me?.inside;
    let buf = null, off = 0, len = 0;
    const cues = (inside && GUN_CUES[name + 'In']) || GUN_CUES[name];
    if (cues && this.bank) {
      const last = this.lastTake?.[name]; let k = Math.floor(Math.random() * cues.length);
      if (cues.length > 1 && k === last) k = (k + 1) % cues.length;
      (this.lastTake ||= {})[name] = k; [off, len] = cues[k]; buf = this.bank;
    } else buf = this.buf[name] || this.buf[OLD_SHOT[name]] || null;   // (until the bank's in: the older recordings)
    if (!buf) { if (!this.bufLoading) this.sounds(); return 0; }
    const src = ctx.createBufferSource(), g = ctx.createGain(), pan = ctx.createPanner();
    src.buffer = buf; src.playbackRate.value = rate * (0.97 + Math.random() * 0.06);
    g.gain.value = gain; pan.refDistance = 6; pan.rolloffFactor = 0.9; A.setPos(pan, x, y, z);
    const cam = this.G.camera?.position, d = cam ? Math.hypot(x - cam.x, y - cam.y, z - cam.z) : 0;
    const air = d > 18 ? Math.max(1800, 20000 / (1 + (d - 18) / 22)) : 0;
    const corner = muffle && air ? Math.min(muffle, air) : (muffle || air);
    let head = src;
    if (corner) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corner; f.Q.value = 0.7; src.connect(f); head = f; }
    head.connect(g); g.connect(pan); pan.connect(A.bus?.dry || A.master);
    src.onended = () => { src.disconnect(); g.disconnect(); pan.disconnect(); };
    const t = Math.max(ctx.currentTime, when || 0);
    if (voice) {
      const V = (this.voices ||= new Map()), prev = V.get(voice);
      if (prev && t - prev.t < 0.5) { prev.g.gain.cancelScheduledValues(t); prev.g.gain.setValueAtTime(prev.gain, t); prev.g.gain.setTargetAtTime(prev.gain * 0.3, t, 0.035); }
      V.set(voice, { g, t, gain });
    }
    if (len) src.start(t, off, len); else src.start(t);
    return t;
  }
  // (v1.2.5) a spent casing landing (fx.js, as it hits the ground): brass rings on hard ground, a shotgun shell
  // clacks; the harder it lands the louder
  tink(x, y, z, speed, shell) {
    const cam = this.G.camera?.position; if (!cam || Math.hypot(x - cam.x, z - cam.z) > 14) return;
    if ((this.tinkN = (this.tinkN || 0) + 1) > 6) return;
    this.sample(shell ? 'shell' : 'brass', x, y, z, Math.min(1, 0.35 + speed * 0.22), shell ? 1 : 0.92 + Math.random() * 0.2);
  }
  // ---------------------------------------------------------------- per frame (after Cal has moved)
  update(dt, hitPressed, hitHeld) {
    const G = this.G, B = G.brothers, I = G.input;
    // the wheel and the number keys
    for (let n = 0; n <= 12; n++) if (I.consume('weapon' + n)) this.select(n === 0 ? null : WEAPONS[n - 1]?.key);
    if (I.consume('wheel')) G.hud?.toggleWheel?.();
    this.tick(B.active, dt); this.tinkN = 0;
    const me = B.me, i = B.active, s = this.s[i], a = B.actor[i];
    const car=B.vehicleOf(me);
    const windowAim=aimingFromCar(G,car);
    if(car && !windowAim && (G.controller?.padAim||I.held.has('aim')) && !this.windowHint){
      G.hud?.toast?.('Equip a handgun, compact SMG or sawn-off before aiming',2);
    }
    this.windowHint=!!car && (G.controller?.padAim||I.held.has('aim'));
    if(car && !windowAim)s.queued=false;
    const busy = (!!me.vehicle && !windowAim) || G.transit?.ride || G.interiors?.games?.open || G.hud?.wheelOpen || !!me.swimming || G.wanted?.holding?.() || !!G.parachute?.state;   // (v1.6.2: no aiming in the water; nor held for an arrest; v1.6.7: nor in the air on a parachute)
    // (v1.1.3) fists up: Aim slips a punch (or feints)
    if (!busy && !this.weapon(i)) {
      const aimNow = I.held.has('aim') || !!I.aimLatch || !!G.controller?.padAim;
      if (aimNow && !s.fistAim && !G.wanted?.holding?.()) this.dodge(i);
      s.fistAim = aimNow; I.aimLatch = false;
    }
    this.targeting(i, dt, busy);
    if (busy && me.vehicle && this.stickies(i) && I.consume('reload')) this.detonateSticky(i);   // (v1.6.0: set them off from the car)
    if (!busy) {
      if (I.consume('fireMode')) this.toggleFireMode();
      if (I.consume('reload')) { if (this.stickies(i)) this.detonateSticky(i); else this.reload(i); }   // (v1.6.0: sticky bombs out: Reload sets them off)
      const w = this.weapon(i);
      // (v0.91) unarmed: a tap punches (the combo); held on, it winds up a heavy blow that lands on its own
      if (!w) {
        if (hitPressed) { this.punch(i); s.holdT = 0; }
        else if (hitHeld) { s.holdT = (s.holdT || 0) + dt; if (s.holdT > 0.42 && !s.heavyDone) { s.heavyDone = true; this.heavy(i); } }
        else { s.holdT = 0; s.heavyDone = false; }
      }
      else if (w.melee) { if (hitPressed) this.slash(i); }
      else if(windowAim){
        const d=this.camLine(me).d, side=-Math.sin(car.heading)*d.x+Math.cos(car.heading)*d.z;
        s.posed=false;
        if(Math.abs(side)>.38) {
          car.windowSide=Math.sign(side);
          this.trigger(i,w,hitPressed,hitHeld,dt);
        } else {
          car.windowSide=0;
          s.queued=false;
          if(hitPressed)G.hud?.toast?.('Aim through a side window',1.2);
        }
      } else this.trigger(i, w, hitPressed, hitHeld, dt);
    }
    // Call of Duty–style First-Person viewmodel positioning when in First-Person mode on foot
    if (B.firstPerson && !busy && !car) this.poseFirstPerson(i, dt); else { this.fpArms?.hide(); lensMode(s.gun, false); }
    // Update live grenades & RPG rockets in flight
    this.updateProjectiles(dt);
    // the shot and the blows shake the camera a little
    if (s.shake > 0.002) { const k = s.shake * 0.05, t = G.time * 41; G.camera.position.x += Math.sin(t * 1.3) * k; G.camera.position.y += Math.sin(t * 1.9 + 1) * k * 0.7; G.camera.position.z += Math.sin(t * 1.1 + 2) * k; s.shake *= Math.exp(-dt * 9); }
    // car alarms: the horn in bursts, the indicators flashing (vehicles.js reads v.alarmFlash)
    for (const v of this.alarms) {
      v.alarmT -= dt; const ph = (14 - v.alarmT) % 0.9;
      v.alarmFlash = ph < 0.45;
      if (ph < (v._aph ?? 1)) G.audio?.play?.('Car_Horn', v.x, v.y + 1, v.z, 0.45);
      v._aph = ph;
      if (v.alarmT <= 0 || v.hidden) { this.alarms.delete(v); v.alarmFlash = false; }
    }
    this.fx.update(dt, G.camera);
  }
  // ---------------------------------------------------------------- targeting
  // Free aim (the default; Settings → Aiming): Aim held (the Aim button held or tapped, the right mouse button, K,
  // the pad's left trigger) brings the gun up and the camera in over the shoulder, and the rounds go exactly where
  // the crosshair in the middle of the view is (it turns red over a person). Nothing snaps or locks on.
  // Lock-on (Settings → Aiming, GTA's assisted aim): Aim locks on to the best person in front (nearest the middle of
  // the view, then the nearest, those already hurt or running at you first), and the camera follows them. A sideways
  // swipe (or Next, T) moves the lock to the next person that side; up aims at the head, down back at the body. When
  // they drop, the lock moves on to the next. Without Aim, firing still pulls on to whoever is near the line of the
  // camera (aim()).
  aiming(i = this.G.brothers.active) { const s = this.s[i]; return !!s.aimHeld; }
  candidates(i, range) {
    const G = this.G, B = G.brothers, me = B.b[i], yaw = B.cam.yaw + Math.PI, fx = Math.cos(yaw), fz = Math.sin(yaw), out = [];
    const IN = G.interiors?.at?.(me), inside = IN ? G.interiors.people : null;   // (v1.4.6: indoors, the people in there)
    const ship = G.shipment?.active ? G.shipment.enemies() : null;   // (v1.5.3: in the Shipment mini-game, the enemy squad)
    const base = ship ? ship : inside ? inside : G.emergency?.actors?.length ? [...G.peds.list, ...G.emergency.actors] : G.peds.list;   // (v1.4.5: the crews at work too)
    const guards = !ship && !inside ? G.trevor?.targets?.() : null;   // (v1.7.15: the security at a port, trevor.js)
    // (v1.7.23) outside: the people seen through the windows of the houses and shops near you (interiors.js showcase)
    const behindGlass = !ship && !inside ? G.interiors?.people : null;
    const royal = G.royale?.active ? G.royale.targets() : null;   // (v1.7.22: the soldiers in Drop Zone, royale.js)
    let pool = guards?.length ? base.concat(guards) : base; if (royal?.length) pool = pool.concat(royal); if (behindGlass?.length) pool = pool.concat(behindGlass);
    for (const p of pool) {
      if (p.dead || p.gone || p.alpha < 0.5) continue;
      const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); if (d < 0.8 || d > range || Math.abs(p.y - me.y) > 8) continue;
      const ang = Math.acos(clamp((dx * fx + dz * fz) / d, -1, 1)); if (ang > 1.1) continue;
      const side = Math.sign(dx * -fz + dz * fx) * ang;            // + right of the camera's line, - left
      const score = ang * 2.2 + d * 0.035 - (p.officer ? 0.15 : 0) - (p.wound ? 0.1 : 0);
      out.push({ p, d, ang, side, score });
    }
    return out;
  }
  // a clear line from the gun to them (outside: buildings and the lie of the land)
  clearTo(o, p) {
    const G = this.G; if (G.interiors?.at?.(G.brothers.me)) return true;
    const dx = p.x - o.x, dy = p.y + 1.2 - o.y, dz = p.z - o.z, L = Math.hypot(dx, dy, dz);
    // (v1.7.23) someone indoors seen through a window: clear if a round would reach them through the glass
    if (p.indoor || G.interiors?.people?.includes?.(p)) { const h = this.trace(new THREE.Vector3(o.x, o.y, o.z), new THREE.Vector3(dx / L, dy / L, dz / L), L + 1, G.brothers.active); return h?.kind === 'ped' && h.ped === p; }   // (o copied: it may be one of the scratch vectors trace uses)
    for (let t = 1.2; t < L - 0.6; t += 1.5) {
      const x = o.x + dx / L * t, y = o.y + dy / L * t, z = o.z + dz / L * t;
      if (G.tiles.insideBuilding(x, z, y)) return false;
      const g = G.tiles.ground(x, z, y + 1); if (g != null && y < g - 0.2) return false;
    }
    return true;
  }
  acquire(i, w, dir = 0) {
    const G = this.G, s = this.s[i], me = G.brothers.b[i], o = _b.set(me.x, me.y + 1.45, me.z);
    let list = this.candidates(i, Math.min(w.range, w.zoom ? 140 : 60)).filter(c => this.clearTo(o, c.p));
    if (dir && s.lock) {
      // the next one over on that side of the one locked on
      const cur = list.find(c => c.p === s.lock)?.side ?? 0;
      list = list.filter(c => c.p !== s.lock && Math.sign(c.side - cur) === dir).sort((a, b) => Math.abs(a.side - cur) - Math.abs(b.side - cur));
      if (list[0]) { s.lock = list[0].p; s.lockHead = false; s.lockT = 0; s.lostT = 0; G.audio?.tap?.('tile', 0.12, 2.2); }
      return;
    }
    list.sort((a, b) => a.score - b.score);
    const prev = s.lock; s.lock = list[0]?.p || null; s.lockHead = false; s.lockT = 0; s.lostT = 0;
    if (s.lock && s.lock !== prev) G.audio?.tap?.('tile', 0.12, 2.2);
  }
  targeting(i, dt, busy) {
    const G = this.G, I = G.input, s = this.s[i], w = this.weapon(i), B = G.brothers, me = B.b[i];
    if (busy || !w || w.melee) I.aimLatch = false;   // (a tapped Aim lasts until tapped again or the gun goes away)
    const held = !busy && !!w && !w.melee && (I.held.has('aim') || !!I.aimLatch || !!G.controller?.padAim);
    const was = s.aimHeld; s.aimHeld = held;
    if (held && !was && i === B.active) G.haptics?.aimIn?.();   // (v0.89) the gun comes up
    if (!held && was) this.scopeZoom = 1;
    // free aim: no lock, no snapping on to people, Next and swipes do nothing
    if (!G.aimAssist || me.vehicle) { s.lock = null; s.hover = null; this.swipe = null; I.consume('nextTarget'); if (held) s.aimT = Math.max(s.aimT, 0.35); return; }
    if (!held) { s.lock = null; s.hover = this.hoverTarget(i, w, dt); return; }
    s.hover = null;
    s.aimT = Math.max(s.aimT, 0.35);                 // the gun stays up while Aim is held
    if (!was) this.acquire(i, w);
    if (I.consume('nextTarget')) this.acquire(i, w, 1);
    // swipes while locked: sideways to switch, up for the head, down for the body (player.js passes them here
    // instead of turning the camera)
    const sw = this.swipe; if (sw) {
      if (Math.abs(sw.dx) > 55 && Math.abs(sw.dx) > Math.abs(sw.dy)) { this.acquire(i, w, sw.dx > 0 ? 1 : -1); this.swipe = null; }
      else if (sw.dy < -35) { s.lockHead = true; this.swipe = null; }
      else if (sw.dy > 35) { s.lockHead = false; this.swipe = null; }
      else if (G.time - sw.t > 0.35) this.swipe = null;
    }
    const L = s.lock;
    if (L) {
      s.lockT += dt;
      const range = Math.min(w.range, w.zoom ? 160 : 70), d = Math.hypot(L.x - me.x, L.z - me.z);
      // gone, out of range, or out of sight for a second: on to the next. Down and dead: a moment, then the next
      if (L.gone && L._ped && !L._ped.gone) s.lock = L._ped;   // (a crew member shot: now one of the crowd, still locked on)
      else if (L.gone || (!G.peds.list.includes(L) && !G.emergency?.actors?.includes(L) && !G.interiors?.people?.includes(L)) || d > range) this.acquire(i, w);
      else if (L.dead) { s.deadT = (s.deadT || 0) + dt; if (s.deadT > 0.45) { s.deadT = 0; this.acquire(i, w); } }
      else { if ((s.losT = (s.losT || 0) - dt) <= 0) { s.losT = 0.25; s.lostT = this.clearTo(_b.set(me.x, me.y + 1.45, me.z), L) ? 0 : (s.lostT || 0) + 0.25; } if (s.lostT > 1) this.acquire(i, w); }
    } else if ((s.reacq = (s.reacq || 0) - dt) <= 0) { s.reacq = 0.3; this.acquire(i, w); }
  }
  // (v0.89) a scope's sway: the rifle moves with your breathing and heartbeat, more at 8x; hold your breath (L3 on a
  // pad, Shift, or the scope's Hold Breath button) to steady it for about four seconds, then it shakes while you
  // get your breath back. Returns the aim offset [yaw, pitch] in radians for this frame (player.js adds it to the
  // scoped view, so the rounds go where the reticle has drifted to).
  scopeSway(dt, scoped) {
    const B = this.breath ||= { t: 0, hold: 0, tired: 0, held: false };
    B.t += dt;
    if (!scoped) { B.hold = 0; B.tired = Math.max(0, B.tired - dt); B.held = false; return [0, 0]; }
    const I = this.G.input, want = !!(I.held.has('breath') || this.G.controller?.padBreath);
    if (want && B.tired <= 0 && B.hold < 4) { if (!B.held) this.G.haptics?.select?.(); B.held = true; B.hold += dt; }
    else { if (B.held) { B.held = false; if (B.hold >= 4) B.tired = 2.2; } B.hold = Math.max(0, B.hold - dt * 0.8); if (B.tired > 0) B.tired -= dt; }
    const amp = (this.scopeZoom === 2 ? 0.0042 : 0.0028) * (B.held ? 0.12 : B.tired > 0 ? 2.1 : 1);
    const t = B.t;
    return [amp * (Math.sin(t * 0.9) + 0.45 * Math.sin(t * 2.3 + 1.1)), amp * 0.8 * (Math.sin(t * 1.3 + 0.4) + 0.35 * Math.sin(t * 3.1))];
  }
  toggleScopeZoom() {
    this.scopeZoom = this.scopeZoom === 2 ? 1 : 2;
    this.G.audio?.tap?.('tile', 0.14, this.scopeZoom === 2 ? 2.4 : 1.8);
    this.G.haptics?.scope?.();
    return this.scopeZoom;
  }
  // not locked, weapon out: whoever is close to the crosshair (the crosshair snaps to them and goes red; firing
  // pulls on to them)
  hoverTarget(i, w, dt) {
    const s = this.s[i]; if (!w || w.melee || this.G.brothers.me.vehicle) return null;
    if ((s.hoverT = (s.hoverT || 0) - dt) > 0) return s.hover;
    s.hoverT = 0.12;
    const c = this.candidates(i, Math.min(w.range, w.zoom ? 140 : 45)).filter(c => c.ang < (c.d < 6 ? 0.35 : 0.16)).sort((a, b) => a.score - b.score)[0];
    return c?.p || null;
  }
  // the point the HUD's reticle sits on (world), and whether it's a lock: the locked person, the one under the
  // crosshair, or where the camera's line meets the world 30 m out
  reticle(i = this.G.brothers.active) {
    const s = this.s[i], w = this.weapon(i); if (!w || w.melee) return null;
    // free aim: always the middle of the view, red while it is over someone standing
    if (!this.G.aimAssist || this.G.brothers.me.vehicle) {
      const h = s.cross?.hit;
      return { center: true, on: (h?.kind === 'ped' && !h.ped.dead) || (h?.kind === 'animal' && !h.a.dead), dist: h?.t ?? w.range };
    }
    const P = s.lock || s.hover;
    if (P) return { x: P.x, y: P.y + (P.dead ? 0.3 : s.lock && s.lockHead ? 1.62 : 1.25), z: P.z, lock: !!s.lock, on: true, head: !!s.lockHead };
    return null;
  }
  // the way the body should face for the aim (player.js), or null to face the way it's going: standing, it turns
  // to the aim; moving, the upper body twists up to TWIST towards it (pose) and only past that does the body turn
  aimHeading(i, moveYaw) {
    const s = this.s[i], b = this.G.brothers.b[i];
    if (s.aim <= 0.15 || b.swimming || b.vehicle || !this.weapon(i) && s.guard <= 0) return null;
    if (moveYaw == null) return s.aimYaw;
    return Math.abs(angDiff(s.aimYaw, moveYaw)) > TWIST ? s.aimYaw : null;
  }
  tick(i, dt) {
    const s = this.s[i], w = this.weapon(i), b = this.G.brothers.b[i];
    s.aimT -= dt; s.fireT -= dt; s.comboT -= dt; s.guard = Math.max(0, s.guard - dt);
    s.aim += ((s.aimT > 0 && (!b.vehicle || s.aimHeld) ? 1 : 0) - s.aim) * Math.min(1, dt * (s.aimT > 0 ? 20 : 6));
    s.recoil *= Math.exp(-dt * 14); s.pump = Math.max(0, s.pump - dt);
    s.bloom = Math.max(0, (s.bloom || 0) - dt * 0.095);
    if (this.hitMarkerT > 0) this.hitMarkerT = Math.max(0, this.hitMarkerT - dt);
    if (s.reloadT > 0) {
      s.reloadT -= dt;
      for (const c of s.cues) if (!c.done && (w?.reload || 2) - s.reloadT >= c.at) { c.done = true; this.sample(c.name, b.x, b.y + 1.2, b.z, 0.6); }
      if (s.reloadT <= 0 && w) { s.mag[w.key] = w.mag; if (i === this.G.brothers.active) this.G.haptics?.reloaded?.(); }
    }
    if (s.move) { s.move.t += dt; if (s.move.t > s.move.dur) s.move = null; }
    // (v1.1.3) the clip a move or a reaction is playing ends with it
    s.evadeT = Math.max(0, (s.evadeT || 0) - dt); s.counterT = Math.max(0, (s.counterT || 0) - dt); s.feintT = Math.max(0, (s.feintT || 0) - dt);
    if (s.reactT > 0) s.reactT -= dt;
    const act = this.G.brothers.actor[i]?.act;
    if (act && ((act.owner === 'combat' && !s.move) || (act.owner === 'react' && !(s.reactT > 0)))) this.G.brothers.actor[i].act = null;
    if (s.slash) { s.slash.t += dt; if (s.slash.t > 0.42) s.slash = null; }
  }
  reload(i) {
    const w = this.weapon(i), s = this.s[i]; if (!w || w.melee || s.reloadT > 0 || (s.mag[w.key] ?? 0) >= w.mag) return;
    s.reloadT = w.reload; s.cues = reloadCues(w).map(([name, at]) => ({ name, at, done: false })); s.queued = false;
  }
  // ---------------------------------------------------------------- guns
  trigger(i, w, pressed, held, dt) {
    const G = this.G, s = this.s[i];
    const auto = w.automatic && s.fireModes?.[w.key] !== 'Single';
    if (pressed || (held && auto)) s.aimT = Math.max(s.aimT, 1.6);
    if (pressed && !auto) s.queued = true;
    this.aim(i, w);
    const want = auto ? held || pressed : s.queued;
    if (want && s.reloadT <= 0 && s.fireT <= 0 && s.aim >= 0.22) this.aim(i, w, true);
    if (!want || s.reloadT > 0 || s.fireT > 0 || s.aim < 0.22) return;
    if ((s.mag[w.key] ?? w.mag) <= 0) { if (i === this.G.brothers.active && s.reloadT <= 0) this.G.haptics?.dry?.(); this.reload(i); return; }
    s.queued = false;
    // (v1.2.5) an automatic's rounds come at its exact rate: the time the frame was late by comes off the wait for
    // the next one (the frames used to round every interval up, 960 rounds a minute firing at 900, unevenly), and
    // the reports are laid out on the audio clock one interval apart while the trigger stays down, so the burst has
    // the gun's own even rhythm rather than the frame rate's
    const iv = shotInterval(w), A = G.audio?.ctx;
    const going = auto && s.fireT > -0.1 && A && A.currentTime - (s.lastShotT || 0) < iv * 1.6;
    s.fireT = (going ? s.fireT : 0) + iv;
    s.when = going ? s.lastShotT + iv : 0;
    s.mag[w.key] = (s.mag[w.key] ?? w.mag) - 1;
    this.shoot(i, w);
    if (s.mag[w.key] <= 0) setTimeout(() => this.reload(i), 250);
  }
  // what the active brother is aiming at: the nearest person (then vehicle) near the line of the camera
  aim(i, w, fresh = false) {
    const G = this.G, B = G.brothers, me = B.b[i], s = this.s[i];
    const o = s.posed ? s.muzzle : _a.set(me.x, me.y + 1.4, me.z);
    // lock-on aiming only (Settings): locked on (the Aim button), straight at them, the chest or (swiped up) the
    // head; or the one the crosshair has snapped to and marked (hoverTarget): at them
    const L = G.aimAssist ? s.lock || (s.hover && !s.hover.dead ? s.hover : null) : null;
    if (L) {
      const ty = L.y + (L.dead ? 0.3 : s.lock && s.lockHead ? 1.62 : 1.25);
      s.target = { kind: 'ped', p: L, x: L.x, y: ty, z: L.z };
      s.aimDir.set(L.x - o.x, ty - o.y, L.z - o.z).normalize(); s.aimYaw = Math.atan2(L.z - me.z, L.x - me.x);
      return;
    }
    // otherwise whatever is under the crosshair: the camera's line through the middle of the view, from just past
    // the brother, to the first thing it meets; the gun fires from its muzzle at that point, so the round lands
    // where the crosshair is (within the weapon's spread)
    if (fresh || !s.cross || G.time - s.crossT > 0.066) { s.cross = this.crossPoint(i, w); s.crossT = G.time; }
    const P = s.cross.p;
    s.target = s.cross.hit?.kind === 'ped' ? { kind: 'ped', p: s.cross.hit.ped, x: P.x, y: P.y, z: P.z } : s.cross.hit?.kind === 'car' ? { kind: 'car', v: s.cross.hit.v, x: P.x, y: P.y, z: P.z } : null;
    s.aimDir.set(P.x - o.x, P.y - o.y, P.z - o.z).normalize();
    s.aimYaw = Math.atan2(P.z - me.z, P.x - me.x);
  }
  // the crosshair's line: the camera's, from just past the brother (nothing between the camera and him counts)
  camLine(me) {
    const cam = this.G.camera, d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).normalize(), c = cam.position;
    const t0 = Math.max(0.5, (me.x - c.x) * d.x + (me.y + 1.4 - c.y) * d.y + (me.z - c.z) * d.z) + 0.7;
    return { o: c.clone().addScaledVector(d, t0), d };
  }
  // the point under the crosshair: { p, hit }
  crossPoint(i, w) {
    const L = this.camLine(this.G.brothers.b[i]), hit = this.trace(L.o, L.d, Math.max(30, w.range), i);
    return { p: hit.p.clone(), hit };
  }
  shoot(i, w) {
    if (w.throwable || w.launcher) { this.fireProjectile(i, w); return; }
    const G = this.G, B = G.brothers, b = B.b[i], s = this.s[i];
    const car=B.vehicleOf(b);
    const port=car ? (car.windowSide||1)*(car.def.W*.5+.04) : 0;
    const o = car ? new THREE.Vector3(car.x-Math.sin(car.heading)*port,car.y+Math.max(.9,(car.def.H||1.55)*.77),car.z+Math.cos(car.heading)*port) : s.posed ? s.muzzle.clone() : new THREE.Vector3(b.x + s.aimDir.x * 0.6, b.y + 1.4, b.z + s.aimDir.z * 0.6);
    // free aim: the rounds go down the crosshair's line, so what's under the crosshair is what's hit. (Fired from
    // the muzzle, a hand's width off that line, a round aimed just past someone clipped them.) The tracer still
    // leaves the muzzle, and anything in the first couple of metres in front of the gun stops the round: no
    // shooting through a wall you're pressed against.
    const line = (car || !G.aimAssist) && i === B.active ? this.camLine(b) : null;
    // (v1.5.0) aimed down the sight in first person: down the sight's line (the gun's bore, where its reticle is), so
    // the kick and the sway the reticle shows are where the round goes
    if (line && B.firstPerson && s.posed && (s.fpAds || 0) > 0.6 && s.gunQ) { line.d.set(0, 0, 1).applyQuaternion(s.gunQ).normalize(); line.o.copy(this.G.camera.position).addScaledVector(line.d, 0.7); }
    const from = line ? line.o : o, base = line ? line.d : s.aimDir;
    const de = i === B.active && !!G.special?.deadeye;
    const wEff = de ? { ...w, spread: (w.spread || 0) * 0.25 } : w;
    const dirs = spreadDirs(wEff, [base.x, base.y, base.z], s.aim > 0.85 || de, Math.random, de ? 0 : (s.bloom || 0));
    const pelletHits = w.pellets ? new Set() : null;
    let hitSomeone = false;
    for (const d of dirs) {
      let dir = new THREE.Vector3(...d), hit = this.trace(from, dir, w.range, i), td = dir, tt = hit.t;
      if (line) {
        td = _e.copy(hit.p).sub(o); tt = td.length(); td = td.divideScalar(tt || 1).clone();
        const near = this.trace(o, td, Math.min(2.5, tt - 0.35), i);
        if (near.kind !== 'none') { hit = near; dir = td; tt = near.t; }
      }
      this.impact(hit, dir, w, pelletHits);
      G.emergency?.shotLine?.(o, td, tt);   // (through a petrol pump: three and the forecourt goes up)
      if (hit.kind === 'ped') hitSomeone = true;
      if (dirs.length === 1 || Math.random() < 0.35) this.fx.tracer(o, td, tt);
    }
    // muzzle flash and smoke, the report, brass out of the port, the gun kicking
    const big = w.hold === 'rifle' ? 0.3 : 0.2;
    if (!w.fire?.muffle) this.fx.flash(o, s.aimDir, big * (w.pellets ? 1.4 : 1)); else this.fx.flash(o, s.aimDir, 0.08);
    this.fx.puff(o, _a.copy(s.aimDir).multiplyScalar(1.5), [0.62, 0.62, 0.6], w.fire?.muffle ? 0.15 : 0.35, 0.08, 0.5, 0.9);
    s.lastShotT = this.sample(w.fire.sample, o.x, o.y, o.z, w.fire.gain, w.fire.rate, w.fire.muffle || 0, s.when || 0, w.automatic ? 'gun' + i : null) || s.lastShotT;
    if (i === G.brothers.active) G.haptics?.shot(w);
    if (!w.pellets && !w.bolt && s.gun) {
      _b.set(-1, 0.6, -0.2).applyQuaternion(s.gunQ);
      _c.set(0, 0.03, 0.02).applyQuaternion(s.gunQ).add(s.gun.position);
      this.fx.casing(_c, _b.multiplyScalar(2.2).add(_d.set((Math.random() - 0.5) * 0.6, Math.random() * 0.8, (Math.random() - 0.5) * 0.6)));
    }
    if (w.pump || w.bolt) { s.pump = w.pump ? 0.55 : 0.9; setTimeout(() => { this.sample(w.pump ? 'rack' : 'boltIn', b.x, b.y + 1.3, b.z, 0.5); if (w.pump && s.gun) { _b.set(-1, 0.4, 0).applyQuaternion(s.gunQ); this.fx.casing(s.gun.position.clone(), _b.multiplyScalar(2), 1); } }, w.pump ? 260 : 420); }
    const deMul = de ? 0.4 : 1;
    s.shotAt = G.time; if (i === B.active && B.firstPerson) this.fpKick(s, w);
    s.recoil += w.recoil * deMul; s.shake += w.recoil * deMul * (i === B.active ? (w.automatic ? 0.35 : 0.8) : 0);
    const ap = w.aimProfile;
    if (ap) {
      s.bloom = Math.min(ap.bloomMax || 0.04, (s.bloom || 0) + (ap.bloomStep || 0.008) * deMul);
      if (i === B.active) {
        // (v1.5.7) a console shooter's recoil: the first shot kicks most, then a spray settles into a pattern that
        // climbs gently and wanders in a lazy S (the same for each gun, so it can be learnt and pulled down against);
        // let go and the view settles most of the way back (player.js: recoilDebt, less whatever you pulled down)
        const run = s.sprayN = G.time - (s.sprayT ?? -9) < 0.22 ? (s.sprayN || 0) + 1 : 0; s.sprayT = G.time;
        const base = (ap.kick || 0.014) * (s.aimHeld ? 0.6 : 0.82) * deMul, seed = (w.key || '').length * 0.9;
        const up = w.automatic ? base * (run < 1 ? 1 : run < 5 ? 0.6 : 0.42) : base;
        const side = w.automatic ? base * (0.34 * Math.sin(run * 0.5 + seed) + (Math.random() - 0.5) * 0.3) : base * (Math.random() - 0.5) * 0.22;
        this.recoilKick = (this.recoilKick || 0) + up; this.recoilYaw = (this.recoilYaw || 0) + side;
        this.recoilDebtP = Math.min(0.2, (this.recoilDebtP || 0) + up * 0.75); this.recoilDebtY = (this.recoilDebtY || 0) + side * 0.75;
      }
    }
    s.aimT = Math.max(s.aimT, 1.6);
    // everyone near runs (the police only come for a killing: wanted.js)
    G.peds.disturb(b.x, b.z, w.fire?.muffle ? 14 : 55, 'gun');
    G.wildlife?.sim?.bang?.(b.x, b.z, w.fire?.muffle ? 1.5 : 5, 3);   // (v1.2.8 and every animal about bolts, the birds go up)
    if (i === B.active && !w.fire?.muffle) G.events.emit('gunfire', { x: b.x, z: b.z });   // (the public rings it in: wanted.js)
    this.lastShotAt = G.time; void hitSomeone;
  }
  // ---------------------------------------------------------------- Frag Grenades & RPG-7 Rocket Projectiles (v0.84)
  fireProjectile(i, w) {
    const G = this.G, B = G.brothers, b = B.b[i], s = this.s[i];
    const line = i === B.active ? this.camLine(b) : null;
    const dir = (line ? line.d.clone() : s.aimDir.clone()).normalize();
    const o = s.posed ? s.muzzle.clone() : new THREE.Vector3(b.x + dir.x * 0.65, b.y + 1.48, b.z + dir.z * 0.65);
    if (line && w.launcher) {
      const target = this.trace(line.o, line.d, w.range, i).p;
      dir.copy(target).sub(o).normalize();
    }
    const grp = new THREE.Group();
    if (w.sticky) {
      // (v1.6.0) a brick of plastic explosive, taped, a red light on its detonator
      const brick = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.05, 0.085), new THREE.MeshStandardNodeMaterial({ color: 0x6b6a4e, roughness: 0.8 }));
      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.052, 0.02), new THREE.MeshStandardNodeMaterial({ color: 0x2a2a2a, roughness: 0.6 }));
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), new THREE.MeshBasicNodeMaterial({ color: 0xff2211 }));
      led.position.set(0.035, 0.03, 0); grp.add(brick, tape, led);
      grp.position.copy(o); G.scene.add(grp);
      const vel = dir.clone().multiplyScalar(16).addScaledVector(UP, 3.6);
      this.projectiles.push({ kind: 'sticky', mesh: grp, led, pos: o.clone(), vel, t: 0, radius: w.blastRadius || 10.5, dmg: w.damage || 320, shooter: i, stuck: null });
      G.audio?.play?.('swing', o.x, o.y, o.z, 0.35);
      s.recoil += 0.12; s.shotAt = G.time; if (i === B.active && B.firstPerson) this.fpKick(s, w);
      if (i === B.active && this.stickies(i) === 1) G.hud?.toast?.('Sticky bomb placed · Reload (Circle / R / Detonate) sets them off', 3);
    } else if (w.throwable) {
      // Frag grenade mesh with blinking red fuse LED
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshStandardNodeMaterial({ color: 0x3b4d2b, roughness: 0.6, metalness: 0.25 }));
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshBasicNodeMaterial({ color: 0xff2211 }));
      led.position.set(0, 0.055, 0);
      grp.add(body, led);
      grp.position.copy(o);
      G.scene.add(grp);
      const vel = dir.clone().multiplyScalar(18.5).addScaledVector(UP, 5.2);
      this.projectiles.push({ kind: 'grenade', mesh: grp, led, pos: o.clone(), vel, fuse: w.fuse || 2.3, t: 0, radius: w.blastRadius || 9.5, dmg: w.damage || 240, shooter: i });
      G.audio?.play?.('swing', o.x, o.y, o.z, 0.35);
      s.recoil += 0.14; s.shotAt = G.time; if (i === B.active && B.firstPerson) this.fpKick(s, w);
    } else {
      // RPG-7 rocket projectile with glowing orange flame cone
      const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 10), new THREE.MeshStandardNodeMaterial({ color: 0x2e3c24, roughness: 0.45, metalness: 0.4 }));
      warhead.rotation.x = Math.PI / 2;
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 8), new THREE.MeshStandardNodeMaterial({ color: 0x26292e, roughness: 0.5, metalness: 0.7 }));
      tail.rotation.x = Math.PI / 2; tail.position.z = -0.18;
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 8), new THREE.MeshBasicNodeMaterial({ color: 0xff8818 }));
      flame.rotation.x = -Math.PI / 2; flame.position.z = -0.38;
      grp.add(warhead, tail, flame);
      grp.position.copy(o);
      grp.lookAt(o.clone().add(dir));
      G.scene.add(grp);
      const sp = w.rocketSpeed || 58;
      this.projectiles.push({ kind: 'rpg', mesh: grp, pos: o.clone(), vel: dir.clone().multiplyScalar(sp), life: dir.y > 0.35 ? 30 : 4.5, t: 0, smokeT: 0, radius: w.blastRadius || 12.5, dmg: w.damage || 360, shooter: i });
      // Backblast smoke + launch bang
      this.fx.flash(o, dir, 0.55);
      this.fx.puff(o, dir.clone().multiplyScalar(-3.2), [0.75, 0.72, 0.68], 0.85, 0.22, 1.4, 1.1);
      this.sample('rpg', o.x, o.y, o.z, w.fire?.gain ?? 1.0, 1);
      if (i === B.active) { G.haptics?.shot(w); this.recoilKick = (this.recoilKick || 0) + 0.055; }
      s.recoil += w.recoil || 0.72; s.shake += 0.65; s.shotAt = G.time; if (i === B.active && B.firstPerson) this.fpKick(s, w);
      G.peds.disturb(b.x, b.z, 75, 'gun');
      if (i === B.active) G.events.emit('gunfire', { x: b.x, z: b.z });
    }
    s.aimT = Math.max(s.aimT, 1.4);
    this.lastShotAt = G.time;
  }
  updateProjectiles(dt) {
    this._projAt = this.G.time;
    if (!this.projectiles.length) return;
    const G = this.G;
    for (let k = this.projectiles.length - 1; k >= 0; k--) {
      const pr = this.projectiles[k];
      pr.t += dt;
      if (pr.kind === 'sticky') { this.updateSticky(pr, dt); continue; }
      if (pr.kind === 'grenade') {
        pr.vel.y -= 14.5 * dt;
        const step = pr.vel.clone().multiplyScalar(dt);
        const nx = pr.pos.x + step.x, ny = pr.pos.y + step.y, nz = pr.pos.z + step.z;
        if (G.tiles.insideBuilding(nx, nz, ny) && !G.buildingDamage?.inHole(nx, ny, nz)) {
          pr.vel.x *= -0.45; pr.vel.z *= -0.45;
          G.audio?.tap?.('tile', 0.16, 1.5);
        } else {
          pr.pos.set(nx, ny, nz);
        }
        const gy = G.tiles.ground(pr.pos.x, pr.pos.z, pr.pos.y + 0.4);
        if (gy != null && pr.pos.y <= gy + 0.06) {
          pr.pos.y = gy + 0.06;
          if (Math.abs(pr.vel.y) > 1.2) { pr.vel.y = -pr.vel.y * 0.42; G.audio?.tap?.('tile', 0.14, 1.3); }
          else pr.vel.y = 0;
          pr.vel.x *= Math.exp(-3.2 * dt); pr.vel.z *= Math.exp(-3.2 * dt);
        }
        pr.mesh.position.copy(pr.pos);
        pr.mesh.rotation.x += pr.vel.length() * dt * 2.5;
        if (pr.led) pr.led.visible = Math.floor(pr.t * (pr.t > pr.fuse * 0.65 ? 14 : 5)) % 2 === 0;
        if (pr.t >= pr.fuse) {
          this.detonate(pr.pos, pr.radius, pr.dmg);
          G.scene.remove(pr.mesh);
          this.projectiles.splice(k, 1);
        }
      } else {
        // RPG rocket: straight high-speed flight + thick smoke trail + impact detonation
        // ((v1.6.0) a drone's bomb: the same, but it falls)
        if (pr.grav) { pr.vel.y -= 9.8 * dt; pr.mesh.lookAt(_e.copy(pr.pos).add(pr.vel)); }
        const dist = pr.vel.length() * dt;
        const dir = pr.vel.clone().normalize();
        const hit = this.trace(pr.pos, dir, dist + 0.45, pr.shooter);
        if (hit.glass && !pr.glassGone) { pr.glassGone = true; this.smashPane(hit.glass, dir, 2); }   // (v1.7.21: in through a window)
        if (hit.kind !== 'none' || pr.t >= pr.life) {
          const velocity = hit.owner?.takeDown?.(hit.model);
          if (velocity) {
            (this.aircraftCrashes ??= []).push(new AircraftCrash(G, hit.model, velocity, hit.p, { heli: hit.kind === 'helicopter' }));
          } else this.detonate(hit.kind !== 'none' ? hit.p : pr.pos, pr.radius, pr.dmg);
          G.scene.remove(pr.mesh);
          this.projectiles.splice(k, 1);
          continue;
        }
        pr.pos.addScaledVector(dir, dist);
        pr.mesh.position.copy(pr.pos);
        pr.smokeT -= dt;
        if (pr.smokeT <= 0 && !pr.grav) {
          pr.smokeT = 0.025;
          this.fx.puff(pr.pos, dir.clone().multiplyScalar(-2.2), [0.82, 0.80, 0.76], 0.7, 0.14, 0.85, 0.9);
        }
      }
    }
  }
  // ---------------------------------------------------------------- (v1.6.0) sticky bombs
  stickies(i = this.G.brothers.active) { let n = 0; for (const p of this.projectiles) if (p.kind === 'sticky' && p.shooter === i) n++; return n; }
  updateSticky(pr, dt) {
    const G = this.G;
    pr.t += dt;
    if (pr.led) pr.led.visible = Math.floor(pr.t * (pr.stuck ? 1.6 : 6)) % 2 === 0;
    const S = pr.stuck;
    if (S) {
      // riding along on whatever it stuck to
      if (S.v) { const v = S.v; if (v.gone || v.dead) { pr.stuck = { at: pr.pos.clone() }; return; } const c = Math.cos(v.heading || 0), sn = Math.sin(v.heading || 0); pr.pos.set(v.x + S.lx * c - S.lz * sn, (v.y || 0) + S.ly, v.z + S.lx * sn + S.lz * c); }
      else if (S.ped) { const p = S.ped; if (p.gone) { pr.stuck = { at: pr.pos.clone() }; return; } pr.pos.set(p.x + S.lx, (p.y || 0) + S.ly, p.z + S.lz); }
      pr.mesh.position.copy(pr.pos); return;
    }
    pr.vel.y -= 14.5 * dt;
    const L = pr.vel.length() * dt, dir = _e.copy(pr.vel).normalize().clone();
    const hit = this.trace(pr.pos, dir, L + 0.08, pr.shooter);
    const gy = G.tiles.ground(pr.pos.x, pr.pos.z, pr.pos.y + 0.4);
    if (hit.kind !== 'none' && hit.p) {
      pr.pos.copy(hit.p).addScaledVector(dir, -0.04);
      if (hit.kind === 'car' && hit.v) { const v = hit.v, c = Math.cos(-(v.heading || 0)), sn = Math.sin(-(v.heading || 0)), dx = pr.pos.x - v.x, dz = pr.pos.z - v.z; pr.stuck = { v, lx: dx * c - dz * sn, lz: dx * sn + dz * c, ly: pr.pos.y - (v.y || 0) }; }
      else if (hit.kind === 'ped' && hit.ped && !hit.indoor) { const p = hit.ped; pr.stuck = { ped: p, lx: pr.pos.x - p.x, ly: pr.pos.y - (p.y || 0), lz: pr.pos.z - p.z }; }
      else pr.stuck = { at: pr.pos.clone() };
      G.audio?.tap?.('tile', 0.18, 2.2);
    } else if (gy != null && pr.pos.y + pr.vel.y * dt <= gy + 0.03) { pr.pos.set(pr.pos.x + pr.vel.x * dt, gy + 0.03, pr.pos.z + pr.vel.z * dt); pr.stuck = { at: pr.pos.clone() }; G.audio?.tap?.('tile', 0.18, 2.2); }
    else pr.pos.addScaledVector(pr.vel, dt);
    pr.mesh.position.copy(pr.pos); pr.mesh.rotation.x += dt * 9;
  }
  detonateSticky(i = this.G.brothers.active) {
    let k = 0;
    for (let n = this.projectiles.length - 1; n >= 0; n--) {
      const pr = this.projectiles[n]; if (pr.kind !== 'sticky' || pr.shooter !== i) continue;
      this.projectiles.splice(n, 1);
      setTimeout(() => { this.detonate(pr.pos, pr.radius, pr.dmg); this.G.scene.remove(pr.mesh); }, 60 + k++ * 110);
    }
    if (k) { this.G.audio?.tap?.('tile', 0.3, 3.4); this.G.haptics?.select?.(); }
  }
  // (v1.6.0) a bomb dropped from the drone: falls, goes off on whatever it hits
  dropBomb(o, v) {
    const G = this.G, grp = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.1, 4, 8), new THREE.MeshStandardNodeMaterial({ color: 0x3a4030, roughness: 0.5, metalness: 0.4 }));
    body.rotation.x = Math.PI / 2; grp.add(body);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.004, 0.04), new THREE.MeshStandardNodeMaterial({ color: 0x222222 })); fin.position.z = -0.08; grp.add(fin);
    const fin2 = fin.clone(); fin2.rotation.z = Math.PI / 2; grp.add(fin2);
    grp.position.copy(o); G.scene.add(grp);
    this.projectiles.push({ kind: 'rpg', grav: true, mesh: grp, pos: o.clone(), vel: v.clone(), life: 25, t: 0, smokeT: 0, radius: 9.5, dmg: 300, shooter: G.brothers.active });
    G.audio?.tap?.('tile', 0.2, 2.8);
  }
  updateAircraftCrashes(dt) {
    if (!(dt > 0) || !this.aircraftCrashes?.length) return;
    for (let i = this.aircraftCrashes.length - 1; i >= 0; i--) {
      const crash = this.aircraftCrashes[i];
      if (crash.update(dt)) continue;
      this.G.scene.remove(crash.model); crash.dispose?.();
      this.aircraftCrashes.splice(i, 1);
    }
  }
  detonate(pos, radius, dmg) {
    const G = this.G;
    // Audio blast + camera shake + haptics
    G.audio?.explosion?.(pos.x, pos.y, pos.z, 1.25);
    const me = G.brothers.me, dMe = Math.hypot(me.x - pos.x, me.y + 1 - pos.y, me.z - pos.z);
    const s = this.s[G.brothers.active];
    if (s) s.shake = Math.min(2.2, (s.shake || 0) + Math.max(0.2, 1.8 * (1 - dMe / 65)));
    G.haptics?.rumble?.(0.95, 0.85, 360);
    // Fiery blast puffs, dark smoke plume & flying debris (v0.89: the full rocket explosion, fireFx.js, and its scorch)
    G.fireFx?.explosion?.(pos.x, pos.y, pos.z, 1.0, 'rocket');
    // (v1.2.2) beside a building: a hole blown in its wall, the windows along it gone, the room behind alight
    G.buildingDamage?.blast?.(pos.x, pos.y, pos.z, Math.min(1.2, dmg / 360));
    G.dealers?.blast?.(pos.x, pos.y, pos.z, Math.max(6, radius * 1.4));   // (v1.7.1: a showroom's glass blown in)
    { const gy0 = G.tiles.ground(pos.x, pos.z, pos.y + 1); if (gy0 != null && Math.abs(pos.y - gy0) < radius) G.vfire?.scorch?.(pos.x, gy0, pos.z, radius * 0.7, Math.random() * 6.28); }
    this.fx.flash(pos, UP, 2.4);
    G.shipment?.blast?.(pos, radius, dmg);   // (v1.6.0: the soldiers in Shipment)
    G.trevor?.blast?.(pos, radius, dmg);   // (v1.7.15: the guards at a port)
    G.royale?.blast?.(pos, radius, dmg);   // (v1.7.22: Drop Zone's soldiers)
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + Math.random() * 0.4;
      const v = new THREE.Vector3(Math.cos(a) * (2.5 + Math.random() * 3), 2.5 + Math.random() * 4.5, Math.sin(a) * (2.5 + Math.random() * 3));
      this.fx.puff(pos, v, k < 3 ? [1.0, 0.48, 0.08] : [0.16, 0.15, 0.14], 0.95, 0.45, 2.8 + Math.random() * 1.6, 1.2 + Math.random() * 0.9);
    }
    G.breakables?.debris?.burst?.('drop', 18, pos.x, pos.y + 0.3, pos.z, 0, 5.5, 0, 6.5, [0.22, 0.18, 0.15]);
    G.peds?.disturb?.(pos.x, pos.z, 120, 'blaze');
    G.events.emit('explosion', { x: pos.x, y: pos.y, z: pos.z, by: 'player' });   // (a crime: wanted.js)
    const gy = G.tiles.ground(pos.x, pos.z, pos.y + 1);
    if (gy != null && Math.abs(pos.y - gy) < radius) this.fx.hole(new THREE.Vector3(pos.x, gy + 0.02, pos.z), UP, radius * 0.28, [0.06, 0.05, 0.05]);
    G.wildlife?.blast?.(pos, radius * 1.1);   // (v1.2.8 the animals too)
    // (v1.4.5) the fire and ambulance crews caught in it are in the crowd from now on, hurt with everyone else
    for (const a of [...(G.emergency?.actors || [])]) if (!a.gone && Math.hypot(a.x - pos.x, a.y + 1 - pos.y, a.z - pos.z) < radius) G.emergency.toPed(a);
    G.interiors?.hurt?.blast?.(pos, radius, dmg);   // (v1.4.6 and the people indoors)
    G.houseBlast?.blast?.(pos, radius, dmg);   // (v1.7.21: a rocket into a house: everyone in it; the third brings it down)
    // Blast damage to NPCs (snapshot list so deaths/bails never mutate during iteration)
    for (const p of [...(G.peds?.list || [])]) {
      if (p.gone) continue;
      const dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, p.y + 1 - pos.y, dz);
      if (d > radius) continue;
      const falloff = 1 - d / radius;
      const dir = Math.atan2(dz, dx);
      G.peds.hurt?.(p, dir, 'shot', dmg * (0.4 + 0.8 * falloff), { s: 1.6, push: 2.8 * (0.5 + falloff), zone: 'torso', big: true, by: 'player', how: 'explosion' });
      G.gore?.hit?.(p, new THREE.Vector3(p.x, p.y + 1.1, p.z), new THREE.Vector3(Math.cos(dir), 0.3, Math.sin(dir)), { zone: 'torso', lethal: p.dead, big: true });
    }
    // Blast damage & safe staggered detonation to vehicles (snapshot & sort closest-first so multi-car blasts never crash)
    const hitCars = [];
    for (const v of [...(G.traffic?.list || [])]) {
      if (v.hidden || v.dead || !v.def) continue;
      const dx = v.x - pos.x, dz = v.z - pos.z, d = Math.hypot(dx, v.y + (v.def.H || 1.5) / 2 - pos.y, dz);
      if (d > radius + 2.5) continue;
      hitCars.push({ v, dx, dz, d, falloff: Math.max(0.2, 1 - d / (radius + 2.5)) });
    }
    hitCars.sort((a, b) => a.d - b.d);
    if (hitCars.some(h => h.v.law || h.v.kind === 'police')) G.events.emit('copShot', {});   // (a rocket into a police car: wanted.js)
    let chainIdx = 0;
    for (const { v, dx, dz, falloff } of hitCars) {
      if (falloff > 0.42 && !v.burnt && G.vfire) {
        if (chainIdx === 0) {
          G.vfire.explode(v, 'player', pos);   // (thrown away from where the round hit)
        } else {
          // Stagger secondary car explosions slightly for a dramatic, zero-crash chain reaction
          const delay = 0.14 + (chainIdx - 1) * 0.16;
          if (!v.burning) G.vfire.ignite(v, { by: 'player', fuse: delay, quiet: true });
          else if (v.fire && !v.fire.exploded) v.fire.fuse = Math.min(v.fire.fuse, delay);
        }
        chainIdx++;
      } else {
        G.vfire?.shot?.(v, 'tank', { damage: dmg * falloff, by: 'player' }, 'player');
      }
      if (v.ph) {
        const l = Math.hypot(dx, dz) || 1;
        v.ph.vx += (dx / l) * 11 * falloff;
        v.ph.vz += (dz / l) * 11 * falloff;
        v._kick = [falloff * 4, (Math.random() - 0.5) * 3];
      }
    }
    G.peds?.disturb?.(pos.x, pos.z, 95, 'gun');
  }
  // ---------------------------------------------------------------- the gun in first person (v0.84; v1.5.0)
  // (v1.5.0) Where it sits and how it moves, as in Call of Duty and Battlefield: brought up to the eye at the aim in
  // the time the gun takes (a pistol quicker than a rifle, a scope slowest), and at full aim its sight's axis is the
  // eye's (optics.js sightOf: the red dot, holo ring, chevron or crosshair is on the point of aim). It lags the view
  // as you turn (and swings back), bobs with your steps in a figure of eight and tilts as you strafe; sprinting, it's
  // carried canted across the chest (a pistol down at the side); each shot kicks it back and up on springs that
  // settle, with a twist of yaw and roll that grows on full auto; a landing drops it and it bounces back; drawn, it
  // comes up from below; reloading, it rolls over to the mag well and jolts as the mag comes out, goes in and the
  // bolt's run; a bolt or pump between shots rocks it. All of it eases off at full aim but the kick.
  poseFirstPerson(i, dt) {
    const G = this.G, B = G.brothers, s = this.s[i], w = this.weapon(i);
    if (!w) { this.ensureGun(i, null); s.posed = false; this.fpArms?.hide(); return; }
    this.ensureGun(i, w.key);
    if (!s.gun) { this.fpArms?.hide(); return; }
    const V = s.vm ||= { key: null, draw: 1, sp: 0, spv: 0, lx: 0, lxv: 0, ly: 0, lyv: 0, ry: 0, ryv: 0, rp: 0, rpv: 0, rr: 0, rrv: 0, rz: 0, rzv: 0, kp: 0, kpv: 0, ky: 0, kyv: 0, kr: 0, krv: 0, tl: 0, tlv: 0, dy: 0, dyv: 0, relT: -1, yaw0: null, pitch0: null, px: null, py: 0, pz: 0, vy: 0 };
    if (V.key !== w.key) { V.key = w.key; V.draw = 0; V.relT = -1; }
    const abRaw = B.cam.aimBlend || 0, ab = abRaw * abRaw * (3 - 2 * abRaw);
    // looking through the sniper's scope: the full-screen scope (hud.js) has the view; the gun's out of the way
    if (B.scopeActive) { s.gun.visible = false; s.posed = false; this.fpArms?.hide(); return; }
    s.gun.visible = true; lensMode(s.gun, true);
    dt = Math.min(dt || 0.016, 0.05);
    const cam = G.camera; cam.updateMatrixWorld(true);
    LENS.zoom.value = Math.tan(cam.fov * Math.PI / 360) / Math.tan((B.cam.baseFov || 60) * Math.PI / 360);
    LENS.glow.value = 0.45 + 0.55 * clamp(G.world?.day ?? 1, 0, 1);
    const a = B.actor[i], me = B.b[i], sp = B.speedNow || 0, phase = a?.phase || 0, t = G.time;
    const isPistol = w.hold === 'pistol', isRpg = !!w.launcher, isGrenade = !!w.throwable, isSniper = !!w.aimProfile?.scope;
    const sight = sightOf(w);
    // hip (lower right) and full aim
    const hipX = isRpg ? 0.25 : isGrenade ? 0.22 : isPistol ? 0.165 : isSniper ? 0.155 : 0.19;
    const hipY = isRpg ? -0.16 : isGrenade ? -0.19 : isPistol ? -0.15 : isSniper ? -0.165 : -0.17;
    const hipZ = isRpg ? -0.38 : isGrenade ? -0.34 : isPistol ? -0.36 : isSniper ? -0.47 : -0.40;
    let adsX, adsY, adsZ;
    if (sight) { adsX = 0; adsY = -sight.axisY; adsZ = sight.lensZ - sight.er; }
    else { adsX = isRpg ? 0.08 : isGrenade ? 0.12 : 0.0; adsY = isRpg ? -0.09 : isGrenade ? -0.14 : isPistol ? -0.082 : -0.096; adsZ = isRpg ? -0.32 : isGrenade ? -0.30 : isPistol ? -0.32 : -0.34; }
    // how the view's turning (rad/s) and how he's moving: for the lag, the strafe tilt, landings
    const yaw = B.cam.yaw, pitch = B.cam.pitch;
    const dYaw = V.yaw0 == null ? 0 : angDiff(yaw, V.yaw0) / dt, dPitch = V.pitch0 == null ? 0 : (pitch - V.pitch0) / dt;
    V.yaw0 = yaw; V.pitch0 = pitch;
    let lat = 0, vy = 0;
    if (V.px != null && Math.abs(me.x - V.px) + Math.abs(me.z - V.pz) < 3 && Math.abs(me.y - V.py) < 2) {
      const lookYaw = yaw + Math.PI; lat = ((me.x - V.px) * -Math.sin(lookYaw) + (me.z - V.pz) * Math.cos(lookYaw)) / dt; vy = (me.y - V.py) / dt;
    }
    if (V.vy < -3.2 && vy > -0.8) V.dyv -= Math.min(0.9, -V.vy * 0.09);           // (landed: it drops, then bounces back)
    else if (vy > 2.6 && V.vy < 1) V.dyv -= 0.22;                                 // (jumped)
    V.px = me.x; V.py = me.y; V.pz = me.z; V.vy = vy;
    // sprinting: carried across the chest, until he aims, fires or reloads
    const sprint = !!a?.running && sp > 3.2 && abRaw < 0.15 && t - (s.shotAt ?? -9) > 0.3 && !(s.reloadT > 0) ? 1 : 0;
    const free = 1 - ab * 0.85;
    // the springs, stepped finely (stiff ones aren't stable at a long frame otherwise)
    const lagY = clamp(dYaw * 0.016, -0.085, 0.085) * free, lagP = clamp(dPitch * 0.013, -0.065, 0.065) * free;
    const tilt = clamp(-lat * 0.011, -0.075, 0.075) * (1 - ab * 0.7);
    for (let n = Math.max(1, Math.ceil(dt / 0.0084)), h = dt / n; n > 0; n--) {
      const S = (k, z, x, target) => { const v = x + 'v'; V[v] += (k * (target - V[x]) - 2 * z * Math.sqrt(k) * V[v]) * h; V[x] += V[v] * h; };
      S(150, 0.62, 'ry', lagY); S(150, 0.62, 'rp', lagP); S(120, 0.8, 'tl', tilt); S(110, 0.95, 'sp', sprint);
      S(170, 0.5, 'dy', 0);
      S(380, 0.58, 'rz', 0); S(300, 0.55, 'kp', 0); S(260, 0.6, 'ky', 0); S(260, 0.6, 'kr', 0);
    }
    const spr = clamp(V.sp, 0, 1.15);
    // steps: a figure of eight (bigger sprinting), barely there aimed; breathing at rest
    const walkK = (sp > 0.25 ? 1 : 0.15) * free * (1 - spr * 0.4), runK = spr;
    let x = Math.cos(phase) * 0.010 * walkK + Math.sin(phase) * 0.017 * runK;
    let y = -Math.abs(Math.sin(phase)) * 0.009 * walkK - Math.abs(Math.cos(phase)) * 0.016 * runK;
    let rollB = Math.sin(phase) * 0.012 * walkK + Math.sin(phase) * 0.05 * runK, yawB = Math.cos(phase) * 0.006 * walkK + Math.sin(phase) * 0.028 * runK;
    x += Math.sin(t * 0.9) * 0.0018 * (1 - ab * 0.65); y += Math.sin(t * 1.7 + 0.6) * 0.0014 * (1 - ab * 0.65);
    // the sprint carry
    const SP = isPistol ? [-0.045, 0.005, 0.03, -0.36, 0.36, 0.26] : isRpg ? [0, -0.05, 0.05, -0.2, 0.15, 0.05] : isSniper ? [-0.02, -0.03, 0.03, -0.2, 0.3, 0.22] : [-0.035, -0.045, 0.05, -0.26, 0.68, 0.36];
    x += SP[0] * spr; y += SP[1] * spr; let z = SP[2] * spr;
    let rp = SP[3] * spr, ry = SP[4] * spr, rr = SP[5] * spr;
    // drawn: up from below
    V.draw = Math.min(1, V.draw + dt / 0.42);
    const drawE = Math.pow(1 - V.draw, 2.2);
    y -= drawE * 0.24; rp -= drawE * 0.95; rr += drawE * 0.35;
    // reloading: rolled over to the mag well, jolting with each step of it
    if (s.reloadT > 0 && w.reload) {
      const el = w.reload - s.reloadT, rt = clamp(el / w.reload, 0, 1);
      if (V.relT < 0 || el < V.relT) V.relT = 0;
      for (const [cue, ct] of reloadCues(w)) if (ct > V.relT && ct <= el) {
        if (/Out$/.test(cue)) { V.dyv -= 0.35; V.krv += 0.8; }
        else if (/In$/.test(cue) || cue === 'shell') { V.dyv += 0.45; V.kpv += 0.9; }
        else if (cue === 'rack') { V.rzv += 0.55; V.kpv += 1.6; V.krv -= 0.9; }
        else { V.dyv -= 0.15; }
      }
      V.relT = el;
      const env = smooth01(rt / 0.16) * (1 - smooth01((rt - 0.8) / 0.2)), kk = isPistol ? 0.8 : 1;
      rr += env * 0.62 * kk; ry += env * 0.16; rp += env * 0.18; x -= env * 0.05; y -= env * 0.035; z += env * 0.025;
    } else V.relT = -1;
    // a bolt worked, a pump racked
    if (s.pump > 0 && (w.bolt || w.pump)) {
      const env = Math.sin(clamp(1 - s.pump / (w.pump ? 0.55 : 0.9), 0, 1) * Math.PI);
      if (w.bolt) { rr += env * 0.32; rp += env * 0.08; y -= env * 0.025; x -= env * 0.01; } else { z += env * 0.035; rp += env * 0.05; }
    }
    // the shot: kicked back and up (springs), the turn's lag, the strafe tilt
    z += V.rz; rp += V.kp * (1 - ab * 0.35) - V.rp; ry += V.ky + V.ry; rr += V.kr + rollB + V.tl; ry += yawB;
    x -= V.ry * 0.12; y += V.rp * 0.10 + V.dy;
    const lx = hipX + (adsX - hipX) * ab + x;
    const ly = hipY + (adsY - hipY) * ab + y;
    const lz = hipZ + (adsZ - hipZ) * ab + z;
    // camera space (+X right, +Y up, -Z forward) to the world: turned in the camera's frame (pitch + muzzle up, yaw
    // + muzzle left, roll + top to the left), then about Y by a half turn (the gun's bore is its +Z)
    const pos = _a.set(lx, ly, lz).applyMatrix4(cam.matrixWorld);
    _q.setFromEuler(_eul.set(rp, ry, rr, 'YXZ'));
    s.gunQ.copy(cam.quaternion).multiply(_q).multiply(FLIP_Y);
    s.gun.position.copy(pos);
    s.gun.quaternion.copy(s.gunQ);
    s.gun.updateMatrixWorld(true);
    const mOff = w.muzzle || [0, 0, 0.25];
    s.muzzle.set(mOff[0] * w.scale, mOff[1] * w.scale, mOff[2] * w.scale).applyQuaternion(s.gunQ).add(s.gun.position);
    s.posed = true; s.fpKeep = true; s.fpAds = ab; s.fpSprint = spr;
    // (v0.91) Cal's own arms holding it (fpArms.js): off until the pack's hands are calibrated to the grips (?fparms=1 to try)
    if (G.qaFpArms ??= /[?&]fparms=1/.test(globalThis.location?.search || '')) (this.fpArms ??= new FpArms(G)).pose(w, s, ab);
  }
  // (v1.5.0) a shot's kick on the first-person gun: back, up, a twist (more of it on full auto, less aimed)
  fpKick(s, w) {
    const V = s.vm; if (!V) return;
    const r = w.recoil || 0.2, ab = s.fpAds || 0, auto = w.automatic ? 1 : 0, run = clamp((this.G.time - (s.lastKickT ?? -9)) < 0.25 ? (s.kickRun || 0) + 1 : 0, 0, 12);
    s.kickRun = run; s.lastKickT = this.G.time;
    const soft = 1 - auto * 0.35;   // (v1.5.7: a spray kicks the gun less each shot)
    V.rzv += (0.35 + r * 1.9) * (1 - ab * 0.25) * soft;
    V.kpv += (1.4 + r * 9) * (1 - ab * 0.45) * soft;
    V.kyv += (Math.random() - 0.5) * (0.6 + r * 3) * (1 + run * 0.04 * auto) * (1 - ab * 0.5) * soft;
    V.krv += (Math.random() - 0.45) * (0.8 + r * 3.5) * (1 - ab * 0.4);
  }
  // the first thing along o + t*d (t up to range): { kind: 'ped'|'car'|'wall'|'ground'|'none', t, p, n, ... }
  trace(o, d, range, shooter) {
    const G = this.G; let best = { kind: 'none', t: range };
    const checkHeli = (model, owner) => {
      const t = helicopterDistance(model, o, d, best.t);
      if (t != null && t < best.t) best = { kind: 'helicopter', t, model, owner };
    };
    if (G.heli?.model?.visible) checkHeli(G.heli.model, G.heli);
    if (G.airAmb?.model?.visible) checkHeli(G.airAmb.model, G.airAmb);
    if (G.shipment?.active) for (const strike of G.shipment.strikes) if (strike.heli) checkHeli(strike.heli, G.shipment);
    const flights = G.flyovers;
    if (flights) {
      const checkPlane = flight => {
        if (!flight) return;
        const plane = flights.models[flight.kind];
        if (!plane?.m.visible || plane.m.position.distanceTo(o) > best.t + 60) return;
        plane.m.updateWorldMatrix(true, true);
        planeRay.set(o, d); planeRay.far = best.t; planeHits.length = 0;
        planeRay.intersectObjects(plane.hullMeshes, false, planeHits);
        if (planeHits.length && planeHits[0].distance < best.t)
          best = { kind: 'plane', t: planeHits[0].distance, model: plane.m, owner: flights };
      };
      checkPlane(flights.plane);
      checkPlane(flights.service);
    }
    // people
    for (const p of G.peds.list) {
      const dx = p.x - o.x, dz = p.z - o.z; if (dx * dx + dz * dz > (best.t + 1) ** 2) continue;
      const h = p.look?.h || 1;
      let ax = 0, ay = 1, az = 0, baseY = p.y;
      if (p.crawling || (p.dead && (p.react?.t > 1.2 || p.fall >= 0.95))) {
        const yaw = p.crawling && !p.dead ? p.heading : (p.react?.dir ?? p.heading ?? 0) + ((p.react?.back ?? 1) >= 0 ? 0 : Math.PI) + (p.react?.fallTurn || 0);
        ax = Math.cos(yaw); ay = 0; az = Math.sin(yaw); baseY += 0.15*h;
      }
      const facing = (p.heading || 0) + (p.pose === 'flee' ? Math.PI : 0);
      const point = (v, height, side = 0) => v.set(p.x+(ax*height+Math.sin(facing)*side)*h, baseY+ay*height*h, p.z+(az*height-Math.cos(facing)*side)*h);
      const body = raySegment(o, d, point(_a,0.85), point(_b,1.37), 0.19*h);
      const head = p.headLost ? null : raySegment(o, d, point(_a,1.57), point(_b,1.71), 0.12*h);
      const headFirst = head != null && (body == null || head < body);
      const t = headFirst ? head : body;
      if (t != null && t < best.t) best = { kind: 'ped', t, ped: p, head: headFirst, zone: headFirst ? 'head' : 'torso' };
      for (const side of [-1, 1]) {
        const armBit = side > 0 ? 1 : 2, legBit = armBit << 2;
        const limb = (zone, low, high, width, radius, bit) => {
          const t = raySegment(o, d, point(_a,low,width*side), point(_b,high,width*side), radius*h);
          if (t != null && t < best.t) best = {kind:'ped', ped:p, t, zone, limbBit:bit};
        };
        if (!(p.lostLimbs & armBit)) limb('arm', 0.88, 1.40, 0.235, 0.085, armBit);
        limb('leg', (p.lostLimbs & legBit) ? 0.58 : 0.11, 0.86, 0.106, 0.095, legBit);
      }
    }
    // (v1.4.5) the fire and ambulance crews at work (emergency.js): hit, they become one of the crowd (impact)
    for (const p of G.emergency?.actors || []) {
      if (p.gone || p.visible === false) continue;
      const dx = p.x - o.x, dz = p.z - o.z; if (dx * dx + dz * dz > (best.t + 1) ** 2) continue;
      const t = raySegment(o, d, _a.set(p.x, p.y + 0.2, p.z), _b.set(p.x, p.y + 1.62 * (p.look?.h || 1), p.z), 0.28);
      if (t != null && t < best.t) best = { kind: 'ped', t, ped: p, crew: true };
    }
    // (v1.4.6) the people indoors: the staff, customers, diners, the prison's officers and inmates (indoorHurt.js)
    { const h = G.interiors?.hurt?.ray(o, d, best.t, raySegment, _a, _b); if (h && h.t < best.t) best = { kind: 'ped', t: h.t, ped: h.a, indoor: true }; }
    // (v1.5.3) the soldiers of the Shipment mini-game (shipment.js)
    { const h = G.shipment?.rayHit?.(o, d, best.t, raySegment); if (h && h.t < best.t) best = { kind: 'soldier', t: h.t, s: h.s, head: h.head }; }
    { const h = G.trevor?.rayHit?.(o, d, best.t, raySegment); if (h && h.t < best.t) best = { kind: 'guard', t: h.t, s: h.s, head: h.head }; }   // (v1.7.15: trevor.js)
    { const h = G.royale?.rayHit?.(o, d, best.t, raySegment); if (h && h.t < best.t) best = { kind: 'royale', t: h.t, s: h.s, head: h.head }; }   // (v1.7.22: royale.js)
    // (v1.2.8) animals: dogs, cats, deer, cattle, birds on the ground or on the wing
    { const h = G.wildlife?.rayHit?.(o, d, best.t, raySegment); if (h && h.t < best.t) best = { kind: 'animal', t: h.t, a: h.a }; }
    // vehicles
    for (const v of G.traffic.list) {
      if (v.hidden || !v.def || v.id===G.brothers.b[shooter]?.vehicle && v.id!=null) continue;
      const dx = v.x - o.x, dz = v.z - o.z, R = v.def.L / 2 + 1; if (dx * dx + dz * dz > (best.t + R) ** 2) continue;
      const t = rayBox(o, d, v);
      if (t != null && t < best.t) best = { kind: 'car', t, v };
    }
    // street furniture: lamp posts, bins, fences, hedges, young trees (breakables.js)
    const IN = G.interiors?.at?.(G.brothers.b[shooter]);
    if (!IN && G.breakables?.rayHit) { const h = G.breakables.rayHit(o, d, best.t); if (h && h.t < best.t) best = { kind: 'prop', t: h.t, e: h.e }; }
    // (v1.7.1) a car showroom's glazing (dealers.js): the pane goes
    if (!IN) { const h = G.dealers?.glassHit?.(o, d, best.t); if (h && h.t < best.t) best = { kind: 'glass', t: h.t, S: h.S, q: h.q }; }
    // inside: the walls, floor and ceiling of the place
    if (IN) {
      const S = IN.site, P = IN.plan, [lx, ly] = G.interiors.toLocal(S, o.x, o.z), [tx, ty] = G.interiors.toLocal(S, o.x + d.x * best.t, o.z + d.z * best.t);
      const hRel = o.y - IN.floor0, f = P.ray(lx, ly, tx, ty, hRel);
      let t = f * best.t, kind = 'wall';
      const li = P.levelAt(hRel - 0.5), lv = P.levels[li];
      if (d.y < -1e-3) { const tf = (IN.floor0 + lv.h - o.y) / d.y; if (tf > 0 && tf < t) { t = tf; kind = 'floor'; } }
      if (d.y > 1e-3) { const tc = (IN.floor0 + lv.h + lv.ceil - o.y) / d.y; if (tc > 0 && tc < t) { t = tc; kind = 'ceiling'; } }
      if (t < best.t - 0.01) best = { kind, t, n: kind === 'floor' ? UP.clone() : kind === 'ceiling' ? UP.clone().negate() : new THREE.Vector3(-d.x, 0, -d.z).normalize(), inside: true };
    } else {
      // buildings and the ground: march, then bisect
      // (v1.7.21) a building whose rooms show through its windows (interiors.js showcase): a round that meets it at a
      // window's height goes in through the glass (and on through the rooms, to whoever's in there) rather than stopping
      let prev = 0, through = null;
      for (let t = 0.4; t < best.t; t += 0.45) {
        const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
        const gy = G.tiles.ground(x, z, y + 0.6);
        let under = gy != null && y < gy, inB = !under && G.tiles.insideBuilding(x, z, y) && !G.buildingDamage?.inHole(x, y, z);   // (v1.2.2 on through a hole)
        if (inB && through && G.interiors.inRooms(through, x, z, y)) inB = false;
        if (inB && !through) {
          let lo = prev, hi = t;
          for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; if (G.tiles.insideBuilding(o.x + d.x * m, o.z + d.z * m, o.y + d.y * m)) hi = m; else lo = m; }
          const ex = o.x + d.x * hi, ey = o.y + d.y * hi, ez = o.z + d.z * hi, gb = G.interiors?.glassAt?.(ex, ey, ez);
          if (gb) { through = gb; best.glass = new THREE.Vector3(ex, ey, ez); inB = false; }
        }
        if (under || inB) {
          let lo = prev, hi = t;
          for (let k = 0; k < 8; k++) {
            const m = (lo + hi) / 2, mx = o.x + d.x * m, my = o.y + d.y * m, mz = o.z + d.z * m;
            const g2 = G.tiles.ground(mx, mz, my + 0.6), hit = under ? (g2 != null && my < g2) : !!G.tiles.insideBuilding(mx, mz, my) && !G.buildingDamage?.inHole(mx, my, mz);
            if (hit) hi = m; else lo = m;
          }
          const p = new THREE.Vector3(o.x + d.x * hi, o.y + d.y * hi, o.z + d.z * hi);
          best = under ? { kind: 'ground', t: hi, p, n: UP.clone(), glass: best.glass } : { kind: 'wall', t: hi, p, n: this.wallNormal(p, d, inB), glass: best.glass };
          break;
        }
        prev = t;
      }
    }
    best.p ??= new THREE.Vector3(o.x + d.x * best.t, o.y + d.y * best.t, o.z + d.z * best.t);
    return best;
  }
  // a building's face at p (the nearest edge of its footprint, facing the shot), or its roof
  wallNormal(p, d, b) {
    if (b && p.y > b.top - 0.2 && d.y < 0) return UP.clone();
    let best = 1e9, n = new THREE.Vector3(-d.x, 0, -d.z).normalize();
    this.G.tiles.buildingsNear(p.x, p.z, 1, (P, s, cnt) => {
      for (let i = 0, j = cnt - 1; i < cnt; j = i++) {
        const ax = P[(s + j) * 2], az = P[(s + j) * 2 + 1], bx = P[(s + i) * 2], bz = P[(s + i) * 2 + 1];
        const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1; let t = ((p.x - ax) * vx + (p.z - az) * vz) / L2; t = clamp(t, 0, 1);
        const qx = ax + vx * t - p.x, qz = az + vz * t - p.z, dd = qx * qx + qz * qz;
        if (dd < best) { best = dd; const L = Math.sqrt(L2); n.set(-vz / L, 0, vx / L); if (n.x * d.x + n.z * d.z > 0) n.negate(); }
      }
    });
    return n;
  }
  // (v1.7.21) a pane a round went in through: it goes, in a burst of glass into the room
  smashPane(p, d, big = 1) {
    const G = this.G, D = G.breakables?.debris;
    D?.burst?.('glass', Math.round(14 * big), p.x, p.y, p.z, d.x * 2.5 * big, 0.6, d.z * 2.5 * big, 1.4 * big);
    D?.burst?.('glass', Math.round(8 * big), p.x, p.y, p.z, -d.x * 1.2, 0.3, -d.z * 1.2, 1.2);   // (and some of it back out on to the pavement)
    G.breakables?.sound?.('glass', p.x, p.z, 0.8 + 0.2 * big);
  }
  impact(hit, d, w, pelletHits = null) {
    if (hit.glass) this.smashPane(hit.glass, d);
    const G = this.G, fx = this.fx, D = G.breakables?.debris, p = hit.p;
    const big = w.damage > 50 ? 1.35 : 1;
    switch (hit.kind) {
      case 'wall': case 'floor': case 'ceiling': {
        const col = hit.inside ? [0.62, 0.6, 0.56] : [0.5, 0.38, 0.32];
        fx.hole(p, hit.n, 0.13 * big, col);
        fx.puff(_a.copy(p).addScaledVector(hit.n, 0.06), _b.copy(hit.n).multiplyScalar(1.6), [col[0] * 1.1, col[1] * 1.1, col[2] * 1.1], 0.75, 0.1, 0.7 * big, 1.1);
        D?.burst('grit', 4, p.x + hit.n.x * 0.05, p.y, p.z + hit.n.z * 0.05, hit.n.x * 2.2, 1, hit.n.z * 2.2, 0.8, [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8]);
        if (Math.random() < 0.6) G.audio?.shot?.('brick', p.x, p.z, 0.25, p.y);
        else if (!hit.inside && Math.random() < 0.3) this.sample('ricochet', p.x, p.y, p.z, 0.5);   // (v1.2.5: now and then one whines off)
        break;
      }
      case 'plane': case 'helicopter': {
        D?.spark(5, p.x, p.y, p.z, -d.x * 2, -d.y * 2, -d.z * 2, 3);
        fx.puff(p, _b.copy(d).multiplyScalar(-1), [0.52, 0.53, 0.55], 0.45, 0.1, 0.45, 0.55);
        // (v1.7.5) the police helicopter and the air ambulance can be shot down with a gun as well as a rocket: enough
        // rounds into it and it goes (heli.js hurt), on fire, spinning (aircraftCrash.js)
        if (hit.kind === 'helicopter' && hit.owner?.hurt?.(hit.model, w.damage || 25)) {
          const velocity = hit.owner.takeDown(hit.model);
          if (velocity) (this.aircraftCrashes ??= []).push(new AircraftCrash(G, hit.model, velocity, p.clone(), { heli: true, shot: true }));
        }
        break;
      }
      case 'animal': {
        G.wildlife?.hurt?.(hit.a, w.damage || 30, p, d.x, d.z, 'shot');
        break;
      }
      case 'ground': {
        fx.hole(p, hit.n, 0.11 * big, [0.25, 0.24, 0.23]);
        fx.puff(_a.copy(p).add(_b.set(0, 0.05, 0)), _b.set(-d.x * 0.5, 1.2, -d.z * 0.5), [0.45, 0.42, 0.38], 0.7, 0.1, 0.55 * big, 1.0);
        D?.burst('grit', 3, p.x, p.y + 0.04, p.z, -d.x, 1.4, -d.z, 0.6, [0.2, 0.2, 0.2]);
        break;
      }
      case 'car': {
        const v = hit.v;
        // (v0.91) a round into the rider of a bike, moped or scooter: above the seat it's them it hits. They're shot off
        // it (killed by a head shot or a heavy round, otherwise hurt and down) and the bike goes over and slides
        if (rideable(v) && p.y - v.y > 0.72) {
          const head = p.y - v.y > 1.42, dmg = w.damage * (head ? 4 : 1.3);
          const rp = G.carjack?.shootRider?.(v, Math.atan2(d.z, d.x), dmg, head ? 'head' : 'torso', !!(w.damage >= 40 || head));
          if (rp) G.gore?.bullet?.(rp, p, d, { zone: head ? 'head' : 'torso', lethal: !!rp.dead, big: w.damage >= 40, weapon: w, distance: hit.t });
          break;
        }
        D?.spark(5, p.x, p.y, p.z, -d.x * 3, 2, -d.z * 3, 3.5);
        fx.puff(p, _b.set(-d.x, 0.6, -d.z), [0.5, 0.5, 0.52], 0.4, 0.08, 0.35, 0.6);
        // glass up at window height, metal below
        const rel = p.y - v.y, glass = rel > (v.def.H || 1.45) * 0.6;
        if (glass) { D?.burst('glass', 5, p.x, p.y, p.z, d.x * 1.5, 0.5, d.z * 1.5, 1.2); G.audio?.shot?.('glass', p.x, p.z, 0.45, p.y); }
        else { G.audio?.shot?.(Math.random() < 0.5 ? 'clang' : 'iron', p.x, p.z, 0.3, p.y); this.sample('hitMetal', p.x, p.y, p.z, 0.55); }   // (v1.2.5: and the round's own smack into the panel)
        if (!v.dmg) v.dmg = [0, 0, 0, 0];
        const c = Math.cos(v.heading), s = Math.sin(v.heading), lx = (p.x - v.x) * c + (p.z - v.z) * s, lz = -(p.x - v.x) * s + (p.z - v.z) * c;
        const zone = Math.abs(lx) / v.def.L > Math.abs(lz) / v.def.W ? (lx > 0 ? 0 : 1) : (lz > 0 ? 3 : 2);
        v.dmg[zone] = Math.min(1, v.dmg[zone] + 0.012 * w.damage / 30 * armourK(v));
        if (!v.player && !v.parked && v.kind === 'traffic') v.panic = 6;
        // a tyre: low down by a wheel it goes flat and that corner of the car sinks (vehicles.js)
        const L = v.def.L, Wd = v.def.W;
        if (rel < 0.62 && Math.abs(lx) > L * 0.22 && Math.abs(lz) > Wd * 0.28) {
          const k = (lx > 0 ? 0 : 2) + (lz > 0 ? 1 : 0); v.flat ??= [0, 0, 0, 0];
          if (!v.flat[k]) { v.flat[k] = 1; G.audio?.shot?.('thud', p.x, p.z, 0.5, p.y); fx.puff(p, _b.set(0, 0.6, 0), [0.6, 0.6, 0.6], 0.5, 0.08, 0.6, 0.9); }
        }
        // a parked car's alarm goes off
        if ((v.parked || v.kind === 'parked') && !v.player && !(v.alarmT > 0)) { v.alarmT = 14; this.alarms.add(v); }
        // rounds into the bonnet wreck the engine: it smokes, catches and in the end the tank goes (vehicleFire.js)
        G.vfire?.shot?.(v, zone, w, w.by ?? 'player');
        G.episodes?.carShot?.(v, zone, w, rel);   // (v1.7.6: the kidnappers' car, Ollie in its boot)
        break;
      }
      case 'soldier': G.shipment?.shotByPlayer?.(hit.s, w, hit.head, p, d); break;
      case 'guard': G.trevor?.shotByPlayer?.(hit.s, w, hit.head, p, d); break;
      case 'royale': G.royale?.shotByPlayer?.(hit.s, w, hit.head, p, d); break;
      case 'ped': {
        if (hit.crew) { const q = G.emergency?.toPed?.(hit.ped, w.by ?? 'player'); if (!q) break; hit.ped = q; }
        if (hit.indoor) G.interiors?.hurt?.shot(hit.ped);   // (v1.4.6: the people indoors: followed from now on, the place panics)
        // where it hit them: the head, the body, an arm (out to the side at chest height) or the legs; and
        // whether it came from behind (the round travelling the way they face)
        const ped = hit.ped, rel = p.y - ped.y, hf = (ped.heading || 0) + (ped.pose === 'flee' ? Math.PI : 0);
        const fxh = Math.cos(hf), fzh = Math.sin(hf), along = d.x * fxh + d.z * fzh, lat = (p.x - ped.x) * -fzh + (p.z - ped.z) * fxh;
        const scale = ped.look?.h || 1;
        const zone = hit.zone || (hit.head ? 'head' : ped.dead ? 'torso' : rel < 0.95 * scale ? 'leg' : Math.abs(lat) > 0.17 && rel > 1.05 ? 'arm' : 'torso');
        // a round to the head kills, whatever the gun (as in GTA)
        const mul = { head: Math.max(99, w.headMult || 3), torso: 1, arm: 0.52, leg: 0.62 }[zone];
        const wasDead = ped.dead, lying = ped.dead || (ped.fall || 0) > 0.5, big = !!w.pellets || w.damage >= 60;
        const push = (w.stoppingPower || 1) * (hit.t < 10 && w.pellets ? 1.35 : 1);
        G.peds.hurt?.(ped, Math.atan2(d.z, d.x), 'shot', w.damage * mul, { s: Math.min(1.5, w.damage / 28), push, head: zone === 'head', zone, fromBack: along > 0.3, sideHit: lat > 0 ? 1 : -1, by: 'player', how: 'shot', big });
        // the blood (gore.js): the full spray for the first round or pellet to hit them, a little more for the rest
        const again = pelletHits?.has(ped);
        pelletHits?.add(ped);
        const impact = { zone, limbBit:hit.limbBit || ((lat < 0 ? 1 : 2) << (zone === 'leg' ? 2 : 0)), lethal: !!ped.dead, big, lying, weapon: w, distance: hit.t };
        if (G.gore) G.gore.bullet(ped, p, d, impact, again);
        else D?.burst('drop', 3, p.x, p.y, p.z, d.x * 2, 0.6, d.z * 2, 0.8, [0.3, 0.01, 0.01]);
        if (!again) G.audio?.play?.('punch', p.x, p.y, p.z, 0.22);
        // Crisp hitmarker & headshot confirmation feedback (v0.79) + Dead Eye meter refill (v0.83)
        if (!wasDead) {
          this.hitMarkerT = 0.22;
          this.hitMarkerCrit = zone === 'head' || (ped.dead && !wasDead);
          if (!again) G.audio?.tap?.('tile', this.hitMarkerCrit ? 0.22 : 0.14, this.hitMarkerCrit ? 2.6 : 1.9);
          if (!G.special?.deadeye && !again && (zone === 'head' || ped.dead)) G.special?.reward?.(zone === 'head' ? 0.22 : 0.12);
        }
        if (ped.officer) G.events.emit('copShot', { p: ped });   // shooting at the police brings in the armed units (wanted.js)
        break;
      }
      case 'prop': this.shootProp(hit, d, w); break;
      case 'glass': this.G.dealers?.shatter?.(hit.S, hit.q, p, d, w.damage > 50 ? 6 : 3); break;
    }
  }
  shootProp(hit, d, w) {
    const p = hit.p, D = this.G.breakables;
    D.shoot(hit.e, p, d);
    // a mark where it went in (not on the leaves)
    if (![7, 10, 22].includes(hit.e.kind)) this.fx.hole(p, _b.set(-d.x, 0, -d.z).normalize(), 0.06, hit.e.kind === 20 || hit.e.kind === 2 || hit.e.kind === 3 || hit.e.kind === 5 ? [0.3, 0.3, 0.3] : [0.35, 0.25, 0.15]);
    this.fx.puff(p, _b.set(-d.x, 0.4, -d.z), [0.55, 0.52, 0.48], 0.4, 0.06, 0.3, 0.6);
  }
  // ---------------------------------------------------------------- fists and feet
  punch(i) {
    const G = this.G, B = G.brothers, me = B.b[i], a = B.actor[i], s = this.s[i];
    if (s.move && s.move.t < s.move.dur * 0.55) { s.queuedHit = true; return; }
    // (v1.1.3) the boxer's combinations; a counter straight after slipping a punch; harder off a feint
    if (s.comboT <= 0 || !s.pattern) { s.pattern = PATTERNS[Math.floor(Math.random() * PATTERNS.length)]; s.combo = -1; }
    s.combo = (s.combo + 1) % s.pattern.length;
    s.comboT = 1.1; s.guard = 2.5;
    const key = s.counterT > 0 ? (Math.random() < 0.5 ? 'overhand' : 'hook') : s.pattern[s.combo];
    // the nearest person in front, within a step
    const fx = Math.cos(me.heading), fz = Math.sin(me.heading);
    let target = null, bd = 1e9;
    for (const p of this.meleePool(me)) {
      if (p.dead || p.gone) continue;
      if (p.fall > 0.5 || p.react?.type === 'down') continue;   // (down: that's a stamp)
      const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); if (d > 3.2 || d < 0.2) continue;   // (v0.91: a lunge reaches 3 m)
      const c = (dx * fx + dz * fz) / d; if (c < (d > 2 ? 0.6 : 0.35)) continue;
      const sc = d - (p.fight ? 0.6 : 0);   // (whoever's fighting you first)
      if (sc < bd) { bd = sc; target = p; }
    }
    if (target) { me.heading = Math.atan2(target.z - me.z, target.x - me.x); a.heading = me.heading; }
    // (v0.91) nobody standing in front, but someone down at your feet: a stamp
    if (!target) { const down = this.downedNear(me, 1.7); if (down) return this.stamp(i, down); }
    const bonus = (s.counterT > 0 ? 1.6 : 1) * (s.feintT > 0 ? 1.4 : 1);
    this.clipMove(i, key, target, { bonus, heavy: s.counterT > 0 });
    s.counterT = 0; s.feintT = 0;
    G.audio?.play?.('swing', me.x, me.y + 1.2, me.z, 0.18);
  }
  // (v0.91) the heavy: a wound-up kick that knocks them flat
  heavy(i) {
    const G = this.G, B = G.brothers, me = B.b[i], a = B.actor[i], s = this.s[i];
    const target = this.frontTarget(me, 3.2);
    if (!target) { const down = this.downedNear(me, 1.7); if (down) return this.stamp(i, down); }
    if (target) { me.heading = Math.atan2(target.z - me.z, target.x - me.x); a.heading = me.heading; }
    // (v1.1.3) a kick from his range (high, roundhouse, a push kick, a step-in, a front kick), a knee or an elbow up close
    const close = target && Math.hypot(target.x - me.x, target.z - me.z) < 1.15;
    const key = close && Math.random() < 0.6 ? (Math.random() < 0.5 ? 'knee' : 'elbow') : KICKS[Math.floor(Math.random() * KICKS.length)];
    this.clipMove(i, key, target, { heavy: true, lunge: 7 });
    s.guard = 2.5;
    G.audio?.play?.('swing', me.x, me.y + 1.2, me.z, 0.3); G.haptics?.rumble?.(0.3, 0.2, 90);
  }
  // a counter (brawl.js): Cal turns their punch, a hook that puts them down
  counterMove(i, p) {
    const G = this.G, B = G.brothers, me = B.b[i], a = B.actor[i], s = this.s[i];
    me.heading = Math.atan2(p.z - me.z, p.x - me.x); a.heading = me.heading;
    this.clipMove(i, Math.random() < 0.5 ? 'overhand' : 'rUpper', p, { heavy: true, dmg: 32, reaction: 'down' });
    s.comboT = 1.1; s.guard = 2.5;
    G.audio?.play?.('swing', me.x, me.y + 1.2, me.z, 0.3);
  }
  // (v1.1.3) a move from MOVES: his clip plays (a.act, riggedPeople) and the blow lands when the clip says
  clipMove(i, key, target, o = {}) {
    const B = this.G.brothers, a = B.actor[i], s = this.s[i], M = MOVES[key];
    const hits = (Array.isArray(M.hit) ? M.hit : [M.hit]).map(h => (h - M.start) / SPEED);
    s.move = { name: key, hand: M.hand, reach: 0.6, swing: 0, reaction: o.reaction || M.reaction, dmg: Math.round((o.dmg || M.dmg) * (o.bonus || 1)), t: 0,
      dur: (M.end - M.start) / SPEED, at: hits[0], hits, hitN: 0, landed: false, target, kick: !!M.kick, heavy: !!o.heavy || M.reaction === 'down', lunge: o.lunge || M.lunge, push: M.push, clip: M.clip, r: M.r };
    a.act = { clip: M.clip, start: M.start, scale: SPEED, id: 'c' + (++moveIds), owner: 'combat' };
  }
  // Aim with no gun: a slip (the way the stick says, or a bob and weave), or a feint with the stick at whoever he's
  // squared up to. A slip makes their punch miss (brawl.js) and sets up the counter; a feint breaks their wind-up and
  // opens them for the next blow
  dodge(i) {
    const G = this.G, B = G.brothers, me = B.me, a = B.actor[i], s = this.s[i];
    if (s.move && s.move.t < s.move.dur * 0.7) return;
    const ax = G.input.axis(), mag = Math.hypot(ax.x, ax.y);
    const fx0 = -Math.cos(B.cam.yaw), fz0 = -Math.sin(B.cam.yaw);
    const dx = (-ax.y) * fx0 + ax.x * -fz0, dz = (-ax.y) * fz0 + ax.x * fx0;
    const along = mag > 0.3 ? (dx * Math.cos(me.heading) + dz * Math.sin(me.heading)) / mag : 0;
    const target = this.frontTarget(me, 2.6);
    let D, feint = false;
    if (mag > 0.3 && along > 0.6 && target) { D = FEINT; feint = true; }
    else if (mag > 0.3 && along < -0.6) D = DODGES.back;
    else if (mag > 0.3) D = Math.random() < 0.35 ? DODGES.spin : DODGES.weave;
    else D = Math.random() < 0.5 ? DODGES.duck : DODGES.bob;
    const dur = (D.end - D.start) / SPEED;
    s.move = { name: feint ? 'feint' : 'dodge', t: 0, dur, at: 99, landed: true, target: null, dodge: !feint, clip: D.clip };
    a.act = { clip: D.clip, start: D.start, scale: SPEED, id: 'c' + (++moveIds), owner: 'combat' };
    if (feint) {
      s.feintT = 1.4;
      const F = target.fight; if (F && F.state === 'wind') { F.state = 'idle'; F.cool = 0.9 + Math.random() * 0.6; if (G.brawl?.tele === target) G.brawl.tele = null; } else if (F) F.cool += 0.6;
    } else s.evadeT = Math.min(0.55, dur * 0.8);
    G.audio?.play?.('swing', me.x, me.y + 1.2, me.z, 0.08);
  }
  evading(i = this.G.brothers.active) { return (this.s[i].evadeT || 0) > 0; }
  // a punch slipped (brawl.js): a moment to counter, harder
  slipped(p) { const s = this.s[this.G.brothers.active]; s.counterT = 0.9; this.G.slowmo = Math.max(this.G.slowmo || 0, 0.12); this.G.haptics?.rumble?.(0.2, 0.1, 60); }
  // rocked by a blow that didn't put him down (wanted.js hurt): a short reaction, unless he's mid-move
  react(dmg, fx, fz) {
    const B = this.G.brothers, a = B.actor[B.active], s = this.s[B.active];
    if (s.move || (a.act && a.act.owner !== 'react') || B.me.vehicle || B.firstPerson) return;
    const R = REACTS[Math.floor(Math.random() * REACTS.length)];
    a.act = { clip: R.clip, start: R.start, scale: 1.5, id: 'r' + (++moveIds), owner: 'react' }; s.reactT = R.t;
  }
  // (v1.7.8) who a fist, a boot or a blade can reach: the street's people, or indoors the people in there
  meleePool(me) { const G = this.G; return G.interiors?.at?.(me) ? G.interiors.people : G.peds.list; }
  frontTarget(me, r) {
    const fx = Math.cos(me.heading), fz = Math.sin(me.heading); let best = null, bd = 1e9;
    for (const p of this.meleePool(me)) {
      if (p.dead || p.gone || p.fall > 0.5 || p.react?.type === 'down') continue;
      const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); if (d > r || d < 0.2) continue;
      if ((dx * fx + dz * fz) / d < 0.45) continue; if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  downedNear(me, r) {
    let best = null, bd = r;
    for (const p of this.meleePool(me)) { if (p.dead || p.gone || p.carried || !(p.fall > 0.5 || p.react?.type === 'down')) continue; const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  // a stamp on someone down: it can finish them
  stamp(i, p) {
    const G = this.G, B = G.brothers, me = B.b[i], a = B.actor[i], s = this.s[i];
    me.heading = Math.atan2(p.z - me.z, p.x - me.x); a.heading = me.heading;
    s.move = { name: 'kick', hand: null, reach: 0, swing: 0, reaction: 'down', dmg: 28, t: 0, dur: 0.8, at: 0.3, landed: false, target: p, kick: true, stamp: true, r: 0.85 };
    a.kickT = 0.8; a.kickClip = 'front_kick_02';
    G.audio?.play?.('swing', me.x, me.y + 1.2, me.z, 0.2);
  }
  slash(i) {
    const G = this.G, me = this.G.brothers.b[i], s = this.s[i];
    if (s.slash && s.slash.t < 0.3) return;
    s.slash = { t: 0, landed: false, side: (s.slashSide = -(s.slashSide || 1)) };
    s.guard = 2;
    G.audio?.play?.('swing', me.x, me.y + 1.2, me.z, 0.25);
  }
  // blows land part-way through the move (called each frame from update via meleeTick)
  meleeTick(i, dt = 0.016) {
    const G = this.G, B = G.brothers, me = B.b[i], s = this.s[i];
    const m = s.move;
    // (v0.91) a lunge on to a target a step or two off: Cal covers the gap as the blow comes in, so it connects
    // (v1.6.7) the clips play on the spot now (riggedPeople inPlace), so the step is all here: in (or back) to the
    // distance this blow lands at, timed to get there as it lands, the way the clip's own footwork went
    if (m && m.target && !m.landed && !m.target.dead) {
      const dx = m.target.x - me.x, dz = m.target.z - me.z, dd = Math.hypot(dx, dz) || 1, want = m.r || (m.kick ? 1.1 : 0.92);
      const left = Math.max(dt, m.at - m.t), err = dd - want;
      if (err > 0.02 || err < -0.12) {
        const v = err > 0 ? Math.min(err / left, m.lunge || 6.5) : Math.max(err / left, -2.2), step = v * dt;
        const nx = me.x + dx / dd * step, nz = me.z + dz / dd * step;
        if (!G.tiles.insideBuilding(nx, nz)) { me.x = nx; me.z = nz; }
      }
    }
    if (m && !m.landed && m.t >= m.at) {
      // (a flurry lands more than once)
      if (m.hits && m.hitN < m.hits.length - 1) { m.hitN++; m.at = m.hits[m.hitN]; } else m.landed = true;
      const p = m.target && !m.target.dead && Math.hypot(m.target.x - me.x, m.target.z - me.z) < (m.r || 1) + 0.55 ? m.target : null;
      if (!p && !m.stamp && G.wildlife?.melee?.(me, m.kick ? 1.9 : 1.5, m.dmg * (m.kick ? 1.5 : 1), m.kick ? 'kicked' : 'punched')) {   // (v1.2.8 a dog in front)
        G.audio?.play?.(m.kick ? 'kick' : 'punch', me.x, me.y + 0.6, me.z, 0.5);
        s.shake += 0.25;
      }
      // (v1.2.9) squared up to him, they may slip it (brawl.js): it goes past
      const dodged = p && !m.stamp && !m.heavy && G.brawl?.tryDodge?.(p, me);
      if (dodged) G.audio?.play?.('swing', p.x, p.y + 1.2, p.z, 0.4);
      if (p && !dodged) {
        const dir = Math.atan2(p.z - me.z, p.x - me.x);
        if (G.interiors?.at?.(me)) G.interiors.hurt?.shot?.(p);   // (v1.7.8: indoors: followed as hurt, the place reacts, indoorHurt.js)
        G.peds.hurt?.(p, dir, m.reaction, m.dmg, { s: m.heavy ? 1.5 : 1, side: m.hand === 'L' ? -1 : 1, by: 'player', push: m.push || (m.heavy ? 2.2 : m.stamp ? 0.2 : 1), lethal: !!(m.stamp && (p.hp ?? 100) <= m.dmg) });
        G.gore?.melee(p, dir, m);
        // (v1.6.7) the blow seen to land: the flash and spray where it hits, their head and chest snapped away from it,
        // dust where a knockdown hits the floor (fightFx.js, riggedPeople whip)
        {
          const head = !m.stamp && (m.kick ? /high|round/.test(m.clip || '') : !['shortHook', 'knee', 'flurry'].includes(m.name));
          const side = m.hand === 'L' ? -1 : 1, k = m.heavy || m.stamp ? 1 : m.kick ? 0.85 : /cross|overhand|hook|Upper|elbow/.test(m.name) ? 0.7 : 0.5;
          const cp = contactPoint(p, dir, head, side), dv = _e.set(Math.cos(dir), /Upper/.test(m.name) ? 0.6 : m.stamp ? -0.6 : 0.05, Math.sin(dir)).normalize();
          if (m.stamp) cp.set(p.x, (p.y || 0) + 0.25, p.z);
          G.fightFx?.hit(cp, dv, k);
          if (!m.stamp) p.whip = { t: 0, dir, head, k: Math.min(1.3, 0.55 + k * 0.7), side: /hook|round|elbow/i.test(m.name + (m.clip || '')) ? side : side * 0.35 };
          if (m.reaction === 'down' || m.heavy) G.fightFx?.watchFall(p);
        }
        // (v0.91) still standing: they may fight back (brawl.js); an officer: that's an assault on the police
        if (!p.dead) { if (p.officer) G.events?.emit?.('copShot', { p }); else G.brawl?.provoke?.(p); }
        G.audio?.play?.(m.kick ? 'kick' : 'punch', p.x, p.y + 1.4, p.z, m.kick ? 0.7 : 0.6);
        if (i === G.brothers.active) G.haptics?.hit(m.kick);
        G.slowmo = Math.max(G.slowmo || 0, m.kick ? 0.12 : 0.07);
        s.shake += m.kick ? 0.5 : 0.3;
      }
    }
    if (m && s.queuedHit && m.t > m.dur * 0.6) { s.queuedHit = false; s.move = null; this.punch(i); }
    const k = s.slash;
    if (k && !k.landed && k.t > 0.13) {
      k.landed = true;
      const fx = Math.cos(me.heading), fz = Math.sin(me.heading);
      const p = this.meleePool(me).find(q => !q.dead && !q.gone && Math.hypot(q.x - me.x, q.z - me.z) < 1.8 && Math.abs((q.y || 0) - me.y) < 1.2 && ((q.x - me.x) * fx + (q.z - me.z) * fz) / (Math.hypot(q.x - me.x, q.z - me.z) || 1) > 0.4);
      if (p) {
        const dir = Math.atan2(p.z - me.z, p.x - me.x);
        if (G.interiors?.at?.(me)) G.interiors.hurt?.shot?.(p);
        G.peds.hurt?.(p, dir, 'shot', BY_KEY.knife.damage, { s: 0.8, side: k.side, by: 'player', how: 'stabbed' });
        G.gore?.melee(p, dir, {name:'blade', side:k.side});
        G.audio?.play?.('punch', p.x, p.y + 1.2, p.z, 0.5);
        G.slowmo = Math.max(G.slowmo || 0, 0.06); s.shake += 0.25;
      } else if (G.wildlife?.melee?.(me, 1.7, BY_KEY.knife.damage, 'stabbed')) G.audio?.play?.('punch', me.x, me.y + 0.6, me.z, 0.4);
    }
  }
  // the spine set upright in the world (as at rest, whatever the hips are doing in the clip), and the spine above it,
  // the neck, head and collarbones in their rest pose, by k (0..1)
  lockUpper(slot, g, k) {
    const R = slot.rest, hips = g('Hips'), spine = g('Spine');
    if (!hips || !spine || !hips.parent || !R.get('Hips') || !R.get('Spine')) return;
    const want = hips.parent.getWorldQuaternion(_lq1).multiply(R.get('Hips')).multiply(R.get('Spine'));
    const local = hips.getWorldQuaternion(_lq2).invert().multiply(want);
    spine.quaternion.slerp(local, k);
    for (const n of ['Spine01', 'Spine02', 'Neck', 'Head', 'L_Clavicle', 'R_Clavicle']) { const b = g(n), q = R.get(n); if (b && q) b.quaternion.slerp(q, k); }
  }
  // ---------------------------------------------------------------- Cal's arms (riggedPeople calls this)
  pose(slot, a, dt) {
    const B = this.G.brothers;
    if (B?.firstPerson || B?.scopeActive) {
      if (slot?.root) slot.root.visible = false;
      return;
    }
    const i = 0, s = this.s[i], w = this.weapon(i);
    // (v1.6.1) at a boat's helm or flying: both hands on the controls, the gun put away
    // (v1.6.7: or under a parachute: his hands are on the toggles, parachute.rig)
    if (this.G.boat?.driving || this.G.flight?.active || this.G.parachute?.state || B?.me?.swimming) { this.ensureGun(i, null); s.posed = false; a.armed = false; a.weaponOut = false; return; }   // (v1.6.2: or swimming)
    if (!slot.arms) slot.arms = new HeroArms(slot.body);
    const arms = slot.arms; if (!arms.ok) return;
    this.meleeTick(i, dt);
    a.armed = !!w || s.guard > 0;       // no fidgeting with a gun out (riggedPeople)
    a.weaponOut = !!w && w.hold !== 'pistol';   // (v1.2.7) running with a long gun: his armed run (riggedPeople ROLES.cal.armedRun); a handgun's carried down by his side on his own run (v1.3.1)
    const gunVisible = !!w && a.visible !== false;
    this.ensureGun(i, gunVisible ? w.key : null);
    if (!w && !s.move && s.guard <= 0) { s.posed = false; return; }
    slot.body.updateMatrixWorld(true);
    const g = n => slot.body.getObjectByName(n);
    // (v1.7.13) gun up (aiming or firing): his upper body locked, upright and square to the way he's facing, in the
    // rig's rest pose, as a shooter holds still behind the sights. Before, the idle and walk clips went on swaying his
    // spine and shoulders and turning his head about under the aim, and the gun, held from the shoulders, swayed with
    // them. The legs keep their clip; only the twist to the aim (below) and the recoil move the upper body now
    if (w && !w.melee && slot.rest) {
      const k = s.aim * s.aim * (3 - 2 * s.aim);
      if (k > 0.002) { this.lockUpper(slot, g, k); slot.body.updateMatrixWorld(true); }
    }
    // the upper body turns to the aim from the hips (the legs keep walking the way they're going), and the head
    // looks along it
    const wantTwist = s.aim > 0.02 ? clamp(angDiff(s.aimYaw, a.heading), -TWIST, TWIST) * s.aim : 0;
    s.twist = (s.twist || 0) + (wantTwist - (s.twist || 0)) * Math.min(1, (dt || 0.016) * 14);
    if (Math.abs(s.twist) > 0.005) {
      for (const [n, k] of [['Spine01', 0.35], ['Spine02', 0.55], ['Neck', 0.1]]) { const bone = g(n); if (bone) turnWorld(bone, UP, -s.twist * k); }
    }
    // Head/neck pitch tracking so Cal visibly looks down the sights when aiming up or down
    if (w && !w.melee && s.aim > 0.08) {
      const aimPitch = clamp(-Math.asin(clamp(s.aimDir.y, -0.7, 0.7)), -0.45, 0.45) * s.aim;
      const hd = a.heading + s.twist, rightAx = _e.set(-Math.sin(hd), 0, Math.cos(hd));
      const neck = g('Neck'), headB = g('Head');
      if (neck) turnWorld(neck, rightAx, aimPitch * 0.45);
      if (headB) turnWorld(headB, rightAx, aimPitch * 0.55);
    }
    // each shot rocks the shoulders back a little (more for the heavy ones), and they settle forward again
    if (w && !w.melee && s.recoil > 0.01) { const sp = g('Spine02'), hd = a.heading + s.twist; if (sp) turnWorld(sp, _e.set(-Math.sin(hd), 0, Math.cos(hd)), s.recoil * (0.045 + (w.recoil || 0.2) * 0.11)); }
    const shR = g('R_Upperarm').getWorldPosition(new THREE.Vector3()), shL = g('L_Upperarm').getWorldPosition(new THREE.Vector3());
    const head = g('Head').getWorldPosition(new THREE.Vector3()), chest = g('Spine02').getWorldPosition(new THREE.Vector3());
    const r = new THREE.Vector3().subVectors(shR, shL).setY(0).normalize(), f = new THREE.Vector3().crossVectors(UP, r).normalize();
    const run = clamp(((a.speed || 0) - 2.6) / 1.6, 0, 1);
    if (!w) { this.poseFists(slot, a, s, arms, { shR, shL, head, chest, r, f, run }, dt); return; }
    if (w.melee) { this.poseKnife(slot, a, s, arms, { shR, shL, head, chest, r, f, run }); return; }
    if (!s.gun) return;
    const raise = s.aim, low = 1 - raise;
    // the gun's frame: forward (Z), up (Y) and left (X)
    const gF = new THREE.Vector3(), gU = new THREE.Vector3(), gL = new THREE.Vector3();
    const aimD = i === this.G.brothers.active ? s.aimDir : f;
    let grip = new THREE.Vector3();
    const reloading = s.reloadT > 0 ? Math.sin(clamp(1 - s.reloadT / w.reload, 0, 1) * Math.PI) : 0;
    if (w.launcher) {
      // (v1.3.1) the rocket launcher on his right shoulder: the tube resting on it (just behind the grip), carried
      // pointing up and forward while he walks or runs, brought level along the aim, his head beside it, to fire
      const carry = _a.copy(f).multiplyScalar(0.86).addScaledVector(UP, 0.5).addScaledVector(r, 0.06).normalize();
      gF.copy(carry).lerp(aimD, raise).normalize();
      this.frame(gF, gU, gL, reloading * 0.3);
      const seat = new THREE.Vector3().copy(shR).addScaledVector(UP, 0.085 + 0.02 * raise).addScaledVector(r, 0.02).addScaledVector(f, -0.02);
      const origin = seat.clone().sub(this.local([0, 0, -0.14], w.scale, gF, gU, gL));
      grip.copy(origin).add(this.local(w.grip, w.scale, gF, gU, gL));
    } else if (w.hold === 'rifle') {
      // Tactical low-ready (butt seated solidly in shoulder pocket) transitioning smoothly to tight cheek-weld ADS along aimD
      const lowDir = _a.copy(f).multiplyScalar(0.88).addScaledVector(UP, -0.30).addScaledVector(r, -0.14).normalize();
      const runDir = _b.copy(f).multiplyScalar(0.80).addScaledVector(UP, -0.42).addScaledVector(r, -0.18).normalize();
      gF.copy(lowDir).lerp(runDir, run).lerp(aimD, raise).normalize();
      const pocket = new THREE.Vector3().copy(shR).addScaledVector(r, -0.042).addScaledVector(f, 0.038).addScaledVector(UP, -0.018);
      pocket.lerp(_c.copy(shR).addScaledVector(UP, -0.08).addScaledVector(f, 0.085).addScaledVector(r, -0.02), low * (1 - run)).lerp(_d.copy(shR).addScaledVector(UP, -0.105).addScaledVector(f, 0.105).addScaledVector(r, -0.03), run * low);
      this.frame(gF, gU, gL, reloading * 0.48);
      const origin = pocket.clone().sub(this.local(w.butt, w.scale, gF, gU, gL));
      grip.copy(origin).add(this.local(w.grip, w.scale, gF, gU, gL));
      // (v1.3.1) running with it, not aiming: held across his chest, both hands on it, the muzzle up past his left
      // shoulder (port arms), as a soldier runs with a rifle
      const port = run * low * (1 - reloading);
      if (port > 0.01) {
        // (laid out from the way he's running, not his shoulders, which twist with every stride and would swing it
        // from upright to level and back)
        const hd = a.heading + (s.twist || 0), fh = _e.set(Math.cos(hd), 0, Math.sin(hd)), rh = new THREE.Vector3(-Math.sin(hd), 0, Math.cos(hd));
        const pF = _b.copy(UP).multiplyScalar(0.62).addScaledVector(rh, -0.66).addScaledVector(fh, 0.42).normalize();
        gF.lerp(pF, port).normalize(); this.frame(gF, gU, gL, 0);
        const pGrip = _c.copy(chest).addScaledVector(rh, 0.13).addScaledVector(fh, 0.24).addScaledVector(UP, -0.2);
        grip.lerp(pGrip, port);
      }
    } else {
      // Pistols & SMGs: natural tactical ready stance when lowered, crisp eye-level two-handed Weaver hold when aimed
      const pistol = w.hold === 'pistol';
      const aimed = new THREE.Vector3().copy(head).addScaledVector(UP, pistol ? -0.13 : -0.22).addScaledVector(f, pistol ? 0.52 : 0.43).addScaledVector(r, pistol ? 0.025 : 0.04);
      const lowered = pistol ? new THREE.Vector3().copy(shR).addScaledVector(UP, -0.34).addScaledVector(f, 0.25).addScaledVector(r, 0.055)
        : new THREE.Vector3().copy(chest).addScaledVector(f, 0.35).addScaledVector(UP, -0.075).addScaledVector(r, 0.07);
      // (v1.3.1) on the move with a handgun and not aiming: carried down by his right side, the arm swinging a
      // little with his stride, the muzzle at the ground
      const side = pistol ? clamp((a.speed || 0) / 1.6, 0, 1) * low : 0;
      if (side > 0.01) {
        const swing = Math.sin(a.gaitPhase ?? a.phase ?? 0) * (0.05 + 0.08 * run);
        lowered.lerp(_c.copy(shR).addScaledVector(UP, -0.6).addScaledVector(f, 0.05 + swing).addScaledVector(r, 0.075), side);
      }
      grip.copy(lowered).lerp(aimed, raise);
      // (v1.1.3) both hands on it: if the left hand couldn't reach the right from its shoulder, the gun comes in
      // towards the chest until it can (Cal's arms are shorter than the hero's the hold was set for)
      if (raise > 0.32) {
        const shL2 = new THREE.Vector3(), reach = (arms.reachOf('L', shL2) + arms.handLen('L') * 0.3) * 0.95;
        const over = grip.distanceTo(shL2) - reach;
        if (over > 0) grip.addScaledVector(_c.copy(grip).sub(shL2).setY(0).normalize(), -over * 1.1).addScaledVector(f, -over * 0.25);
      }
      const lowDir = pistol ? _a.copy(f).multiplyScalar(0.74).addScaledVector(UP, -0.66).normalize() : _a.copy(f).multiplyScalar(0.90).addScaledVector(UP, -0.28).addScaledVector(r, -0.10).normalize();
      if (side > 0.01) lowDir.lerp(_b.copy(f).multiplyScalar(0.3).addScaledVector(UP, -0.95), side).normalize();
      gF.copy(lowDir).lerp(aimD, raise).normalize();
      this.frame(gF, gU, gL, reloading * 0.56);
    }
    // recoil: back and up, plus bolt-action right-hand cycle on sniper
    const boltCycle = w.bolt && s.pump > 0 ? Math.sin(clamp(1 - s.pump / 0.9, 0, 1) * Math.PI) : 0;
    grip.addScaledVector(gF, -s.recoil * 0.065).addScaledVector(gU, s.recoil * 0.022);
    gF.addScaledVector(gU, s.recoil * 0.32).normalize(); this.frame(gF, gU, gL, reloading * 0.48 + boltCycle * 0.14);
    // right hand on the grip: knuckles forward round it, palm towards the gun's left (tucked natural elbow pole)
    const ga = this.dirLocal(w.gripAxis, gF, gU, gL);
    const Fr = _a.copy(gF).addScaledVector(ga, -gF.dot(ga)).normalize().multiplyScalar(0.94).addScaledVector(gL, 0.34).normalize().clone();
    const Nr = gL.clone();
    const poleR = new THREE.Vector3().copy(UP).multiplyScalar(-0.82).addScaledVector(r, 0.50).addScaledVector(f, -0.22);
    const oneHanded = w.hold === 'pistol' && raise < 0.32;
    const rHandTarget = boltCycle > 0 ? grip.clone().addScaledVector(gU, 0.07 * boltCycle).addScaledVector(gF, -0.05 * boltCycle).addScaledVector(gL, -0.04 * boltCycle) : grip;
    arms.reach('R', arms.wristFor('R', rHandTarget, Fr, Nr), Fr, Nr, poleR, 1);
    // trigger discipline: the index finger lies straight along the frame until the gun comes up to fire
    const onTrig = clamp(raise * 1.4 - 0.3, 0, 1);
    arms.curl('R', [0.08 + 0.27 * onTrig, 0.06 + 0.49 * onTrig, 0.04 + 0.31 * onTrig], [1.25, 1.35, 0.85], [0.35, 0.45, 0.4], 1);
    // the gun goes where the hand actually got to (if the arm came up short the gun stays in the hand)
    const palm = arms.palm('R');
    const qg = new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(gL, gU, gF));
    s.gun.quaternion.copy(qg); s.gunQ.copy(qg);
    const gunHandAnchor = boltCycle > 0 ? grip : palm.p;
    s.gun.position.copy(gunHandAnchor).sub(this.local(w.grip, w.scale, gF, gU, gL));
    s.gun.updateMatrixWorld(true);
    s.muzzle.copy(s.gun.position).add(this.local(w.muzzle, w.scale, gF, gU, gL));
    s.posed = true;
    // the left hand: under the handguard or pump (slid back for a pump), wrapped cleanly round the right hand on a pistol,
    // or on the magazine during a reload
    const wL = oneHanded ? 0 : 1;
    if (wL > 0) {
      let target, FL, NL;
      if (w.fore) {
        const back = w.pump && s.pump > 0 ? Math.sin(clamp(1 - s.pump / 0.55, 0, 1) * Math.PI) * 0.08 : 0;
        target = s.gun.position.clone().add(this.local(w.fore, w.scale, gF, gU, gL)).addScaledVector(gF, -back).addScaledVector(gU, -0.016 * w.scale);
        // (v1.1.3) the support hand slides back along the handguard to where his arm reaches (never past the magazine)
        // (the wrist sits a fixed offset from the palm for this grip, so the reach is the wrist's)
        const FL0 = _b.copy(gL).multiplyScalar(-0.80).addScaledVector(gF, 0.58).normalize().clone();
        const shL2 = new THREE.Vector3(), reach = arms.reachOf('L', shL2) * 0.985, rel = arms.wristFor('L', target, FL0, gU).sub(shL2);
        if (rel.length() > reach) {
          const b2 = rel.dot(gF), x = b2 - Math.sqrt(Math.max(0, b2 * b2 - (rel.lengthSq() - reach * reach)));
          const room = Math.max(0, (w.fore[2] - w.grip[2]) * w.scale - 0.07);
          target.addScaledVector(gF, -Math.min(room, Math.max(0, x)));
        }
        FL = _b.copy(gL).multiplyScalar(-0.80).addScaledVector(gF, 0.58).normalize().clone(); NL = gU.clone();
      } else {
        target = palm.p.clone().addScaledVector(gL, 0.036).addScaledVector(gF, 0.018).addScaledVector(gU, -0.012);
        FL = _b.copy(gF).multiplyScalar(0.55).addScaledVector(gU, -0.82).normalize().clone(); NL = gL.clone().negate();
      }
      if (reloading > 0) { const mag = s.gun.position.clone().add(this.local(w.grip, w.scale, gF, gU, gL)).addScaledVector(gU, -0.09).addScaledVector(gF, 0.06); target.lerp(mag, reloading); }
      const poleL = new THREE.Vector3().copy(UP).multiplyScalar(-0.88).addScaledVector(r, -0.40).addScaledVector(f, -0.12);
      // (v1.1.3) still out of reach: the shoulder comes forward to it, as a shooter's does (up to 10 cm)
      const clav = g('L_Clavicle');
      if (clav) {
        const shL2 = new THREE.Vector3(), reachL = arms.reachOf('L', shL2), wt = arms.wristFor('L', target, FL, NL), over = wt.distanceTo(shL2) - reachL * 0.985;
        if (over > 0) {
          const root = clav.getWorldPosition(new THREE.Vector3()), arm = _c.copy(shL2).sub(root), len = arm.length();
          const ax = _d.crossVectors(arm, _e.copy(wt).sub(root)).normalize();
          if (len > 0.02 && ax.lengthSq() > 0.5) turnWorld(clav, ax, Math.min(over, 0.10) * wL / len);
        }
      }
      arms.reach('L', arms.wristFor('L', target, FL, NL), FL, NL, poleL, wL);
      arms.curl('L', [1.0, 1.1, 0.7], [1.05, 1.15, 0.75], [0.3, 0.4, 0.3], wL);
    }
  }
  // gun frame from a forward direction (kept upright), canted by `cant` (a reload tips it over)
  frame(gF, gU, gL, cant = 0) {
    gL.crossVectors(UP, gF); if (gL.lengthSq() < 1e-6) gL.set(1, 0, 0); gL.normalize();
    gU.crossVectors(gF, gL).normalize();
    if (cant) { _q.setFromAxisAngle(gF, cant); gU.applyQuaternion(_q); gL.applyQuaternion(_q); }
  }
  local(v, sc, gF, gU, gL) { return new THREE.Vector3().copy(gL).multiplyScalar(v[0] * sc).addScaledVector(gU, v[1] * sc).addScaledVector(gF, v[2] * sc); }
  dirLocal(v, gF, gU, gL) { return new THREE.Vector3().copy(gL).multiplyScalar(v[0]).addScaledVector(gU, v[1]).addScaledVector(gF, v[2]).normalize(); }
  ensureGun(i, key) {
    const s = this.s[i];
    if (s.gunKey !== key) {
      if (s.gun) { this.G.scene.remove(s.gun); s.gun = null; }
      s.gunKey = key;
      if (key) { const t = this.templates.get(key); if (t) { s.gun = t.clone(true); this.G.scene.add(s.gun); } else { s.gunKey = null; this.model(key); } }
    }
    if (s.gun) s.gun.visible = !!key;
  }
  // hide guns the rig didn't pose this frame (brother out of range, in a car)
  // (a gun posed in first person this frame, which runs before this, stays: it was being hidden, so in first person
  // you had no gun in view)
  beginFrame() { for (const s of this.s) { if (s.fpKeep) { s.fpKeep = false; s.wasPosed = true; continue; } if (s.gun) s.gun.visible = false; s.wasPosed = s.posed; s.posed = false; } }
  poseKnife(slot, a, s, arms, B) {
    const { shR, r, f } = B;
    // slashing: the hand sweeps across in front, from high on the right to low on the left (and back)
    if (s.slash) {
      const t = clamp(s.slash.t / 0.32, 0, 1), side = s.slash.side, e = t < 0.35 ? t / 0.35 : 1 - (t - 0.35) / 0.65;
      const from = new THREE.Vector3().copy(shR).addScaledVector(UP, 0.15).addScaledVector(r, 0.25 * side).addScaledVector(f, 0.15);
      const to = new THREE.Vector3().copy(shR).addScaledVector(UP, -0.25).addScaledVector(r, -0.5 * side).addScaledVector(f, 0.6);
      const p = from.lerp(to, clamp(t / 0.45, 0, 1)), dir = new THREE.Vector3().subVectors(to, from).normalize();
      const F = dir.clone().addScaledVector(f, 0.6).normalize(), N = UP.clone().multiplyScalar(-1);
      arms.reach('R', arms.wristFor('R', p, F, N), F, N, new THREE.Vector3().copy(UP).multiplyScalar(-0.6).addScaledVector(r, 0.7), Math.min(1, e * 3 + 0.2));
    }
    arms.curl('R', [1.3, 1.35, 0.9], [1.35, 1.4, 0.9], [0.55, 0.7, 0.5], 1);
    if (!s.gun) return;
    const palm = arms.palm('R');
    // blade out from the thumb side, edge to the knuckles
    const Z = palm.X.clone(), Y = palm.F.clone().negate(), X = new THREE.Vector3().crossVectors(Y, Z).normalize();
    Y.crossVectors(Z, X).normalize();
    const w = BY_KEY.knife;
    s.gun.quaternion.setFromRotationMatrix(_m.makeBasis(X, Y, Z));
    s.gun.position.copy(palm.p).sub(this.local(w.grip, w.scale, Z, Y, X));
  }
  poseFists(slot, a, s, arms, B, dt) {
    const { shR, shL, head, r, f } = B;
    if (s.move?.clip || a.act) return;   // (v1.1.3: his own clip has the arms)
    const m = s.move, guard = clamp(s.guard, 0, 1);
    // fists up by the chin, then the punch: out to the target (or straight ahead) and back
    for (const side of ['L', 'R']) {
      const sh = side === 'R' ? shR : shL, sg = side === 'R' ? 1 : -1;
      const g = new THREE.Vector3().copy(head).addScaledVector(UP, -0.14).addScaledVector(f, 0.24).addScaledVector(r, sg * 0.1);
      let p = g, F = new THREE.Vector3().copy(UP).multiplyScalar(0.8).addScaledVector(f, 0.6).normalize(), N = new THREE.Vector3().copy(r).multiplyScalar(-sg).addScaledVector(f, -0.3).normalize(), wgt = m?.kick ? 0 : guard;
      if (m && !m.kick && m.hand === side) {
        const ext = m.t < m.at ? Math.sin(m.t / m.at * Math.PI / 2) : Math.max(0, 1 - (m.t - m.at - 0.04) / (m.dur - m.at - 0.04));
        const tp = m.target ? new THREE.Vector3(m.target.x, m.target.y + (m.name === 'hook' ? 1.52 : 1.55), m.target.z) : new THREE.Vector3().copy(sh).addScaledVector(f, m.reach + 0.1);
        // the hand ends on the near side of the face, swung in from the side for a hook
        const toT = new THREE.Vector3().subVectors(tp, sh); const L = Math.min(toT.length(), m.reach); toT.setLength(L);
        const strike = new THREE.Vector3().copy(sh).add(toT).addScaledVector(r, sg * m.swing * 0.25 * (1 - ext));
        p = g.clone().lerp(strike, ext);
        F = toT.clone().normalize(); N = m.name === 'hook' ? r.clone().multiplyScalar(-sg) : UP.clone().negate();
        wgt = 1;
      }
      if (wgt <= 0.01) continue;
      const pole = new THREE.Vector3().copy(UP).multiplyScalar(-0.8).addScaledVector(r, sg * 0.55);
      arms.reach(side, arms.wristFor(side, p, F, N), F, N, pole, wgt);
      arms.curl(side, [1.45, 1.55, 1.1], [1.5, 1.6, 1.15], [0.6, 0.8, 0.6], wgt);
    }
  }
}

// turn a bone about a world axis on top of its pose
function turnWorld(bone, axis, ang) {
  const w = bone.getWorldQuaternion(new THREE.Quaternion()), p = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.copy(p.invert().multiply(_q.setFromAxisAngle(axis, ang).multiply(w)));
  bone.updateMatrixWorld(true);
}
// ray o + t*d against a capsule round segment A-B of radius r: the entry distance or null
function raySegment(o, d, A, B, r) {
  const u = _c.subVectors(B, A), w0 = _d.subVectors(o, A);
  const a = d.dot(d), b = d.dot(u), c = u.dot(u), dd = d.dot(w0), e = u.dot(w0);
  const den = a * c - b * b;
  let sc, tc;
  if (den < 1e-8) { sc = 0; tc = e / c; } else { sc = (b * e - c * dd) / den; tc = (a * e - b * dd) / den; }
  tc = clamp(tc, 0, 1); sc = Math.max(0, (b * tc - dd) / a);
  const px = o.x + d.x * sc - (A.x + u.x * tc), py = o.y + d.y * sc - (A.y + u.y * tc), pz = o.z + d.z * sc - (A.z + u.z * tc);
  const dist2 = px * px + py * py + pz * pz; if (dist2 > r * r) return null;
  return Math.max(0, sc - Math.sqrt(r * r - dist2));
}
// ray against a vehicle's box (heading, length, width, height off its wheels)
// a two-wheeler with someone on it (not yours, not parked, not already down)
const rideable = v => v.def?.wheels === 2 && !v.player && !v.parked && !v.fallenBike && v.occupied !== false;
function rayBox(o, d, v) {
  const c = Math.cos(v.heading), s = Math.sin(v.heading), H = Math.max(v.def.H || 1.45, rideable(v) ? 1.8 : 0);   // (v0.91: a rider sat up on a bike is in the box)
  const ox = o.x - v.x, oz = o.z - v.z;
  const lo = [ox * c + oz * s, o.y - v.y, -ox * s + oz * c], ld = [d.x * c + d.z * s, d.y, -d.x * s + d.z * c];
  const mn = [-v.def.L / 2, 0.15, -v.def.W / 2], mx = [v.def.L / 2, H, v.def.W / 2];
  let t0 = 0, t1 = 1e9;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(ld[k]) < 1e-9) { if (lo[k] < mn[k] || lo[k] > mx[k]) return null; continue; }
    let a = (mn[k] - lo[k]) / ld[k], b = (mx[k] - lo[k]) / ld[k]; if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return null;
  }
  return t0;
}
