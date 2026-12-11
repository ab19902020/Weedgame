// (v1.7.28 - v1.7.30) Sonning Care Suite:
//  - Ride-On Lawn Mower Simulator with lit PBR striped grass & 3D uncut grass tufts grounded at estate.Y0
//  - PowerWash Simulator 4-stage Car Detailing (Pre-Rinse → Snow-Foam → High-Pressure Rinse → Wax & Polish)
//  - Zero-obstruction landscape HUD + DualShock / touch / keyboard controls
import * as THREE from 'three/webgpu';
import { ESTATE } from './sonning.js';
import { cash } from './food.js';
const addCash = (b, amt) => { if (!b) return; b.cash = Math.round((cash(b) + amt) * 100) / 100; };

export const WASH_STAGES = [
  { id: 'prerinse', label: 'Pre-Rinse', color: '#5cc8ff', spray: 0x8ad8ff, rate: 0.42 },
  { id: 'foam', label: 'Snow-Foam', color: '#f2f7ff', spray: 0xffffff, rate: 0.36 },
  { id: 'rinse', label: 'Pressure Rinse', color: '#45b7ff', spray: 0xb5ecff, rate: 0.48 },
  { id: 'wax', label: 'Wax & Polish', color: '#ffd86b', spray: 0xffe89e, rate: 0.52 },
];

export const WASH_ZONES = ['Hood', 'Roof', 'Left', 'Right', 'Rear', 'Wheels'];

// Local offsets inside Sonning House grounds (relative to ESTATE.x, ESTATE.z) — clear of house, courtyard, helipad & fence
export const MOWER_HOME = { lx: 22, lz: -22 };
export const WASH_BAY = { lx: 44, lz: 16 };
export const LAWN_RECT = { x0: 14, z0: -42, x1: 78, z1: -15 }; // 64 m × 27 m open estate lawn

const GRID_W = 44;
const GRID_H = 26;

export function accumulateDirt(v, dt) {
  if (!v || !v.ph) return 0;
  const sp = Math.hypot(v.ph.vx || 0, v.ph.vz || 0);
  if (sp < 1.5) return v.dirt || 0;
  const offRoad = (v.ph.surf ?? 1) < 0.85 ? 2.4 : 1.0;
  const rate = 0.00055 * sp * offRoad;
  v.dirt = Math.min(1, (v.dirt || 0) + rate * dt);
  return v.dirt;
}

export class SonningCare {
  constructor(estate) {
    this.estate = estate;
    this.G = estate.G;
    this.mode = null; // null | 'mower' | 'wash'
    this.group = new THREE.Group();
    this.group.name = 'sonning-care';
    this.built = false;

    // Lawn mower state
    this.mower = {
      lx: MOWER_HOME.lx,
      lz: MOWER_HOME.lz,
      heading: 0,
      speed: 0,
      steer: 0,
      bladesOn: true,
      deckHeight: 1, // 0 low, 1 mid, 2 high
      cutGrid: new Uint8Array(GRID_W * GRID_H),
      cutDir: new Int8Array(GRID_W * GRID_H),
      coverage: 0,
      rewarded: false,
    };

    // PowerWash state
    this.wash = {
      car: null,
      stageIdx: 0,
      zoneProgress: WASH_ZONES.map(() => 0),
      spraying: false,
      aimYaw: 0,
      aimPitch: -0.1,
      overall: 0,
      rewarded: false,
      foamLevel: 0,
    };

    this._hudEl = null;
    this._tufts = null;
    this._tuftMeta = [];
    this._lawnCanvas = null;
    this._lawnCtx = null;
    this._lawnTex = null;
    this._mowerMesh = null;
    this._washMesh = null;
    this._sprayBeam = null;
    this._foamMesh = null;
    this._m = new THREE.Matrix4();
    this._q = new THREE.Quaternion();
    this._p = new THREE.Vector3();
    this._s = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
  }

  localY(lx, lz) {
    const E = this.estate;
    if (E && typeof E.lawn === 'function' && E.T && E.L) return E.lawn(lx, lz);
    if (E && typeof E.terrain === 'function' && E.T) return E.terrain(lx, lz);
    return 0;
  }

  groundY(lx, lz) {
    return (this.estate?.Y0 || 0) + this.localY(lx, lz);
  }

  build() {
    if (this.built || !this.estate?.L) return;
    this.built = true;
    this.estate.group.add(this.group);

    this._buildLawnSurface();
    this._buildMowerMesh();
    this._buildWashStation();
    this._syncMowerTransform();
  }

  _buildLawnSurface() {
    // (v1.7.30) Lit PBR grass stripe overlay (CanvasTexture + MeshStandardNodeMaterial, no neon overlay)
    const w = LAWN_RECT.x1 - LAWN_RECT.x0;
    const h = LAWN_RECT.z1 - LAWN_RECT.z0;
    if (typeof document !== 'undefined') {
      const c = this._lawnCanvas = document.createElement('canvas');
      c.width = GRID_W * 4;
      c.height = GRID_H * 4;
      const ctx = this._lawnCtx = c.getContext('2d');
      ctx.fillStyle = '#3d6328';
      ctx.fillRect(0, 0, c.width, c.height);
      const tex = this._lawnTex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshStandardNodeMaterial({
        map: tex,
        roughness: 0.92,
        metalness: 0.0,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      });
      const geo = new THREE.PlaneGeometry(w, h, 1, 1);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat);
      const cx = (LAWN_RECT.x0 + LAWN_RECT.x1) * 0.5;
      const cz = (LAWN_RECT.z0 + LAWN_RECT.z1) * 0.5;
      mesh.position.set(cx, this.localY(cx, cz) + 0.03, cz);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }

    // (v1.7.30) 3D uncut grass tufts (InstancedMesh + MeshStandardNodeMaterial) that flatten as the mower passes
    const tuftGeo = new THREE.ConeGeometry(0.11, 0.28, 4);
    tuftGeo.translate(0, 0.14, 0);
    const tuftMat = new THREE.MeshStandardNodeMaterial({ color: 0x4b772e, roughness: 0.9, metalness: 0.0 });
    const count = GRID_W * GRID_H;
    const im = this._tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, count);
    im.userData.attrInstancing = true;
    const cellW = w / GRID_W;
    const cellH = h / GRID_H;
    let idx = 0;
    for (let gy = 0; gy < GRID_H; gy++) {
      for (let gx = 0; gx < GRID_W; gx++) {
        const lx = LAWN_RECT.x0 + (gx + 0.5) * cellW;
        const lz = LAWN_RECT.z0 + (gy + 0.5) * cellH;
        const ly = this.localY(lx, lz);
        const yaw = ((gx * 37 + gy * 17) % 360) * Math.PI / 180;
        this._tuftMeta.push({ lx, ly, lz, yaw, cut: false });
        this._q.setFromAxisAngle(this._up, yaw);
        this._m.compose(this._p.set(lx, ly, lz), this._q, this._s.set(1, 1, 1));
        im.setMatrixAt(idx++, this._m);
      }
    }
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    this.group.add(im);
  }

  _buildMowerMesh() {
    const g = new THREE.Group();
    const green = new THREE.MeshStandardNodeMaterial({ color: 0x1d7a36, roughness: 0.38, metalness: 0.25 });
    const yellow = new THREE.MeshStandardNodeMaterial({ color: 0xe6b822, roughness: 0.42, metalness: 0.2 });
    const dark = new THREE.MeshStandardNodeMaterial({ color: 0x1b1e23, roughness: 0.72, metalness: 0.15 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 0.88), green);
    body.position.set(0, 0.46, 0);
    g.add(body);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.72), green);
    hood.position.set(0.45, 0.74, 0);
    g.add(hood);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 1.24), yellow);
    deck.position.set(0.05, 0.18, 0);
    g.add(deck);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.48), dark);
    seat.position.set(-0.36, 0.92, 0);
    g.add(seat);

    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12);
    wheelGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [[0.52, 0.46], [0.52, -0.46], [-0.48, 0.48], [-0.48, -0.48]]) {
      const wh = new THREE.Mesh(wheelGeo, dark);
      wh.position.set(wx, 0.24, wz);
      g.add(wh);
    }

    this._mowerMesh = g;
    this.group.add(g);
  }

  _buildWashStation() {
    const g = new THREE.Group();
    const yellow = new THREE.MeshStandardNodeMaterial({ color: 0xf2b705, roughness: 0.4, metalness: 0.3 });
    const steel = new THREE.MeshStandardNodeMaterial({ color: 0xb0bcc9, roughness: 0.3, metalness: 0.8 });
    const dark = new THREE.MeshStandardNodeMaterial({ color: 0x1f242c, roughness: 0.7, metalness: 0.2 });

    const unit = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.88, 0.55), yellow);
    unit.position.set(0, 0.44, 0);
    g.add(unit);

    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 12), dark);
    reel.rotation.z = Math.PI / 2;
    reel.position.set(0, 0.98, 0);
    g.add(reel);

    const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8), steel);
    wand.rotation.z = 0.25;
    wand.position.set(0.38, 0.72, 0.12);
    g.add(wand);

    g.position.set(WASH_BAY.lx, this.localY(WASH_BAY.lx, WASH_BAY.lz), WASH_BAY.lz);
    this._washMesh = g;
    this.group.add(g);

    // Spray jet visual (visible while actively spraying in wash mode)
    const beamMat = new THREE.MeshBasicNodeMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.65 });
    const beamGeo = new THREE.ConeGeometry(0.28, 2.8, 10, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.translate(0, 0, 1.4);
    const beam = this._sprayBeam = new THREE.Mesh(beamGeo, beamMat);
    beam.visible = false;
    this.G.scene?.add(beam);
  }

  _syncMowerTransform() {
    if (!this._mowerMesh) return;
    const M = this.mower;
    const ly = this.localY(M.lx, M.lz);
    this._mowerMesh.position.set(M.lx, ly, M.lz);
    this._mowerMesh.rotation.y = -M.heading;
  }

  // Prompts when walking near the mower or pressure washer on Sonning grounds
  promptFor(me) {
    if (!this.built || this.mode || !this.estate?.owned) return null;
    const lx = me.x - ESTATE.x;
    const lz = me.z - ESTATE.z;
    if (Math.hypot(lx - this.mower.lx, lz - this.mower.lz) < 2.6) {
      return { text: `Ride Lawn Mower (${Math.round(this.mower.coverage * 100)}% mown)`, act: 'sonningMow' };
    }
    if (Math.hypot(lx - WASH_BAY.lx, lz - WASH_BAY.lz) < 3.4) {
      return { text: 'PowerWash Car Detailing', act: 'sonningWash' };
    }
    return null;
  }

  act(p) {
    if (p?.act === 'sonningMow') { this.startMower(); return true; }
    if (p?.act === 'sonningWash') { this.startWash(); return true; }
    return false;
  }

  startMower() {
    this.build();
    this.mode = 'mower';
    this.mower.speed = 0;
    this.mower.steer = 0;
    this.mower.bladesOn = true;
    this._mountHud();
    this._renderHud();
    this.G.hud?.toast?.('Sonning Lawn Mower · mow stripes across the lawn', 3);
  }

  findWashableCars() {
    const list = this.G.traffic?.list || [];
    return list.filter(v => v && (v.owner || v.free || v.bought) &&
      Math.hypot((v.x || 0) - ESTATE.x, (v.z || 0) - ESTATE.z) < 180);
  }

  startWash(targetCar = null) {
    this.build();
    const cars = this.findWashableCars();
    const car = targetCar || cars[0] || this.G.traffic?.list?.find(v => v && (v.owner || v.player)) || null;
    this.mode = 'wash';
    this.wash.car = car;
    this.wash.stageIdx = 0;
    this.wash.zoneProgress = WASH_ZONES.map(() => 0);
    this.wash.overall = 0;
    this.wash.rewarded = false;
    this.wash.spraying = false;
    this.wash.foamLevel = 0;
    // Position selected car cleanly in the wash bay if it is parked nearby
    if (car && !car.player) {
      const wx = ESTATE.x + WASH_BAY.lx + 3.4;
      const wz = ESTATE.z + WASH_BAY.lz;
      car.x = wx; car.z = wz; car.y = this.groundY(WASH_BAY.lx + 3.4, WASH_BAY.lz);
      car.heading = 0; car.sp = 0; car.v = 0; car.parked = true;
    }
    if (!this._foamMesh && this.G.scene) {
      const fm = new THREE.MeshStandardNodeMaterial({ color: 0xf6f9ff, roughness: 0.92, metalness: 0.0, transparent: true, opacity: 0.0 });
      this._foamMesh = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.35, 2.05), fm);
      this._foamMesh.visible = false;
      this.G.scene.add(this._foamMesh);
    }
    this._mountHud();
    this._renderHud();
    this.G.hud?.toast?.(car ? `PowerWash Detailing · ${car.model || 'Car'} (Hold R2 / Spray)` : 'PowerWash Detailing · Hold R2 / Spray', 3);
  }

  exit() {
    if (!this.mode) return;
    const was = this.mode;
    this.mode = null;
    this.wash.spraying = false;
    if (this._sprayBeam) this._sprayBeam.visible = false;
    if (this._foamMesh) this._foamMesh.visible = false;
    if (this._hudEl) { this._hudEl.remove(); this._hudEl = null; }
    // Step cleanly off to the side of the mower
    if (was === 'mower' && this.G.brothers?.me) {
      const me = this.G.brothers.me;
      me.x = ESTATE.x + this.mower.lx - Math.sin(this.mower.heading) * 1.4;
      me.z = ESTATE.z + this.mower.lz + Math.cos(this.mower.heading) * 1.4;
      me.y = this.groundY(me.x - ESTATE.x, me.z - ESTATE.z);
    }
    this.G.hud?.toast?.(was === 'mower' ? 'Parked the lawn mower' : 'Finished PowerWash detailing', 2);
  }

  cycleWashStage() {
    this.wash.stageIdx = (this.wash.stageIdx + 1) % WASH_STAGES.length;
    this._renderHud();
  }

  cycleWashCar() {
    const cars = this.findWashableCars();
    if (!cars.length) return;
    const idx = cars.indexOf(this.wash.car);
    this.wash.car = cars[(idx + 1) % cars.length];
    this.wash.stageIdx = 0;
    this.wash.zoneProgress = WASH_ZONES.map(() => 0);
    this.wash.overall = 0;
    this.wash.rewarded = false;
    this.wash.foamLevel = 0;
    if (this.wash.car && !this.wash.car.player) {
      this.wash.car.x = ESTATE.x + WASH_BAY.lx + 3.4;
      this.wash.car.z = ESTATE.z + WASH_BAY.lz;
      this.wash.car.y = this.groundY(WASH_BAY.lx + 3.4, WASH_BAY.lz);
      this.wash.car.heading = 0; this.wash.car.sp = 0; this.wash.car.v = 0; this.wash.car.parked = true;
    }
    this._renderHud();
  }

  _mowAt(lx, lz, heading) {
    const w = LAWN_RECT.x1 - LAWN_RECT.x0;
    const h = LAWN_RECT.z1 - LAWN_RECT.z0;
    const fx = (lx - LAWN_RECT.x0) / w * GRID_W;
    const fz = (lz - LAWN_RECT.z0) / h * GRID_H;
    const gx0 = Math.floor(fx), gz0 = Math.floor(fz);
    const dir = Math.cos(heading) >= 0 ? 1 : -1;
    let changed = false;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const gx = gx0 + dx, gz = gz0 + dz;
        if (gx < 0 || gx >= GRID_W || gz < 0 || gz >= GRID_H) continue;
        const idx = gz * GRID_W + gx;
        if (!this.mower.cutGrid[idx] || this.mower.cutDir[idx] !== dir) {
          this.mower.cutGrid[idx] = 1;
          this.mower.cutDir[idx] = dir;
          changed = true;
          // Paint lit PBR grass stripe onto canvas texture
          if (this._lawnCtx) {
            this._lawnCtx.fillStyle = dir > 0 ? '#558a36' : '#45762b';
            this._lawnCtx.fillRect(gx * 4, gz * 4, 4, 4);
          }
          // Flatten 3D uncut grass tuft
          if (this._tufts && this._tuftMeta[idx] && !this._tuftMeta[idx].cut) {
            const tm = this._tuftMeta[idx];
            tm.cut = true;
            this._q.setFromAxisAngle(this._up, tm.yaw);
            this._m.compose(this._p.set(tm.lx, tm.ly, tm.lz), this._q, this._s.set(1, 0.16, 1));
            this._tufts.setMatrixAt(idx, this._m);
            this._tufts.instanceMatrix.needsUpdate = true;
          }
        }
      }
    }
    if (changed) {
      if (this._lawnTex) this._lawnTex.needsUpdate = true;
      let cutCount = 0;
      for (let i = 0; i < this.mower.cutGrid.length; i++) cutCount += this.mower.cutGrid[i];
      this.mower.coverage = cutCount / this.mower.cutGrid.length;
      if (this.mower.coverage >= 0.92 && !this.mower.rewarded) {
        this.mower.rewarded = true;
        addCash(this.G.brothers?.me, 350);
        this.G.hud?.banner?.('Sonning Lawn Immaculate · +£350', 'clear', 4);
      }
    }
  }

  // Called per-frame from Estate / player loop
  update(dt) {
    if (!this.built && this.estate?.L) this.build();
    // Dynamic car dirt accumulation while driving
    const me = this.G.brothers?.me;
    if (me?.vehicle) {
      const v = this.G.brothers?.vehicleOf?.(me);
      if (v) accumulateDirt(v, dt);
    }
    if (!this.mode) return;

    const I = this.G.input;
    if (this.mode === 'mower') {
      this._updateMower(dt, I);
    } else if (this.mode === 'wash') {
      this._updateWash(dt, I);
    }
  }

  _updateMower(dt, I) {
    const M = this.mower;
    // Allow Triangle/E to dismount mower and Square/Space to toggle blades
    if (I?.consume?.('use')) { this.exit(); return; }
    if (I?.consume?.('jump')) { M.bladesOn = !M.bladesOn; this.G.hud?.toast?.(M.bladesOn ? 'Mower blades engaged' : 'Mower blades disengaged', 1.5); }

    // Read real Input.axis() (WASD + touch joystick + DualShock left stick: y < 0 is forward!) + R2 trigger if held
    const ax = I?.axis ? I.axis() : { x: I?.padX || 0, y: I?.padY || 0 };
    const r2 = this.G.controller?.padFire ? 1 : 0;
    const thr = Math.max(-1, Math.min(1, (-ax.y) || r2));
    const st = Math.max(-1, Math.min(1, ax.x || 0));

    // Smooth mower handling & tight turning radius
    const maxSpeed = M.bladesOn ? 5.2 : 7.0;
    const targetSpeed = thr * maxSpeed;
    M.speed += (targetSpeed - M.speed) * Math.min(1, dt * 5.0);
    M.steer += (st - M.steer) * Math.min(1, dt * 8.5);
    if (Math.abs(M.speed) > 0.12) {
      M.heading += M.steer * (M.speed >= 0 ? 1 : -1) * 2.1 * dt;
    }
    M.lx = Math.max(LAWN_RECT.x0 - 2, Math.min(LAWN_RECT.x1 + 2, M.lx + Math.cos(M.heading) * M.speed * dt));
    M.lz = Math.max(LAWN_RECT.z0 - 2, Math.min(LAWN_RECT.z1 + 2, M.lz + Math.sin(M.heading) * M.speed * dt));

    if (M.bladesOn && Math.abs(M.speed) > 0.2) {
      this._mowAt(M.lx, M.lz, M.heading);
    }
    this._syncMowerTransform();

    // Ground player & 3D actor cleanly on mower seat and update chase camera!
    const B = this.G.brothers, me = B?.me;
    if (me) {
      me.x = ESTATE.x + M.lx;
      me.z = ESTATE.z + M.lz;
      me.y = this.groundY(M.lx, M.lz) + 0.52;
      me.heading = M.heading;
      const act = B.actor?.[B.active];
      if (act) {
        act.x = me.x - Math.cos(M.heading) * 0.25;
        act.y = me.y;
        act.z = me.z - Math.sin(M.heading) * 0.25;
        act.heading = M.heading;
        act.speed = 0;
        act.visible = true;
      }
      B.followCam?.(dt, me.x, me.y + 1.15, me.z, 5.2, Math.abs(M.speed) > 0.4 ? M.heading : null, 0.45, null, 0);
    }
    this._renderHud();
  }

  _updateWash(dt, I) {
    const W = this.wash;
    if (I?.consume?.('use')) { this.exit(); return; }
    if (I?.consume?.('pickup')) { this.cycleWashCar(); return; }
    const spraying = W.spraying || !!this.G.controller?.padFire || !!I?.held?.has?.('fire') || !!I?.held?.has?.('jump');
    const stage = WASH_STAGES[W.stageIdx] || WASH_STAGES[0];
    if (spraying) {
      // Advance active zone cleanliness for current stage
      const targetStageFrac = (W.stageIdx + 1) / WASH_STAGES.length;
      let anyIncomplete = false;
      for (let i = 0; i < W.zoneProgress.length; i++) {
        if (W.zoneProgress[i] < targetStageFrac) {
          W.zoneProgress[i] = Math.min(targetStageFrac, W.zoneProgress[i] + stage.rate * dt * 0.85);
          anyIncomplete = true;
          break;
        }
      }
      if (stage.id === 'foam') W.foamLevel = Math.min(1, W.foamLevel + dt * 0.65);
      else if (stage.id === 'rinse') W.foamLevel = Math.max(0, W.foamLevel - dt * 0.85);
      if (!anyIncomplete && W.stageIdx < WASH_STAGES.length - 1) {
        W.stageIdx++;
        this.G.hud?.toast?.(`Stage complete → ${WASH_STAGES[W.stageIdx].label}`, 2);
      }
      W.overall = W.zoneProgress.reduce((a, b) => a + b, 0) / W.zoneProgress.length;
      if (W.car) W.car.dirt = Math.max(0, 1 - W.overall);
      if (W.overall >= 0.99 && !W.rewarded) {
        W.rewarded = true;
        W.foamLevel = 0;
        if (W.car) W.car.dirt = 0;
        addCash(this.G.brothers?.me, 150);
        this.G.hud?.banner?.('Showroom Shine · +£150', 'clear', 4);
      }
    }
    if (this._foamMesh) {
      const showFoam = !!W.car && W.foamLevel > 0.02;
      this._foamMesh.visible = showFoam;
      if (showFoam) {
        this._foamMesh.position.set(W.car.x, (W.car.y || 0) + 0.78, W.car.z);
        this._foamMesh.rotation.y = -(W.car.heading || 0);
        this._foamMesh.material.opacity = W.foamLevel * 0.58;
      }
    }
    if (this._sprayBeam) {
      this._sprayBeam.visible = spraying;
      if (spraying && this.G.brothers?.me) {
        const me = this.G.brothers.me;
        this._sprayBeam.material.color.setHex(stage.spray);
        this._sprayBeam.position.set(me.x, me.y + 1.15, me.z);
        if (W.car) {
          this._sprayBeam.lookAt(W.car.x, (W.car.y || me.y) + 0.8, W.car.z);
        } else {
          this._sprayBeam.rotation.set(0, -me.heading + Math.PI / 2, 0);
        }
      }
    }
    this._renderHud();
  }

  _mountHud() {
    if (typeof document === 'undefined' || this._hudEl) return;
    const el = this._hudEl = document.createElement('div');
    el.id = 'sonningCareHud';
    el.innerHTML = `<div class="scBar"><b class="scTitle"></b><div class="scMeter"><i class="scFill"></i></div><span class="scPct">0%</span><span class="scStage"></span></div><div class="scActions"></div>`;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-sc]');
      if (!b) return;
      e.stopPropagation();
      const a = b.dataset.sc;
      if (a === 'exit') this.exit();
      else if (a === 'blades') { this.mower.bladesOn = !this.mower.bladesOn; this._renderHud(); }
      else if (a === 'stage') this.cycleWashStage();
      else if (a === 'car') this.cycleWashCar();
      else if (a === 'spray') { this.wash.spraying = !this.wash.spraying; this._renderHud(); }
    });
    (document.getElementById('hud') || document.body).appendChild(el);
  }

  _renderHud() {
    if (!this._hudEl) return;
    const title = this._hudEl.querySelector('.scTitle');
    const fill = this._hudEl.querySelector('.scFill');
    const pct = this._hudEl.querySelector('.scPct');
    const stage = this._hudEl.querySelector('.scStage');
    const acts = this._hudEl.querySelector('.scActions');
    if (this.mode === 'mower') {
      const p = Math.round(this.mower.coverage * 100);
      title.textContent = 'Lawn Mower';
      fill.style.width = p + '%';
      pct.textContent = p + '%';
      stage.textContent = this.mower.bladesOn ? 'Blades ON [□]' : 'Blades OFF [□]';
      acts.innerHTML = `<button type="button" class="scBtn ${this.mower.bladesOn ? 'on' : ''}" data-sc="blades">Blades</button><button type="button" class="scBtn exit" data-sc="exit">Park [△]</button>`;
    } else if (this.mode === 'wash') {
      const p = Math.round(this.wash.overall * 100);
      const st = WASH_STAGES[this.wash.stageIdx] || WASH_STAGES[0];
      title.textContent = 'PowerWash';
      fill.style.width = p + '%';
      pct.textContent = p + '%';
      stage.textContent = st.label;
      acts.innerHTML = `<button type="button" class="scBtn ${this.wash.spraying ? 'on' : ''}" data-sc="spray">${this.wash.spraying ? 'Spraying' : 'Spray [R2]'}</button><button type="button" class="scBtn" data-sc="stage">Next Stage</button><button type="button" class="scBtn" data-sc="car">Switch Car</button><button type="button" class="scBtn exit" data-sc="exit">Done [△]</button>`;
    }
  }
}
