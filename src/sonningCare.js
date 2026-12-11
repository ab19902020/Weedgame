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

export const WASH_ZONES = ['Bonnet','Front left','Left doors','Rear left','Boot','Rear right','Right doors','Front right','Roof left','Roof right','FL wheel','RL wheel','RR wheel','FR wheel'];

// Local offsets inside Sonning House grounds (relative to ESTATE.x, ESTATE.z) — clear of house, courtyard, helipad & fence
export const MOWER_HOME = { lx: 22, lz: -22 };
export const WASH_BAY = { lx: 44, lz: 16 };
export const LAWN_RECT = { x0: 14, z0: -42, x1: 78, z1: -15 }; // 64 m × 27 m open estate lawn

const GRID_W = 160;
const GRID_H = 68;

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
      for(let k=0;k<50000;k++){
        ctx.fillStyle=k%2?'#94ac5938':'#18271642';
        ctx.fillRect(Math.random()*c.width,Math.random()*c.height,1,2);
      }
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
    // A single draw for clumps of bent grass, with a darker root and sunlit tips.
    const tuftGeo=new THREE.BufferGeometry(), positions=[], colors=[];
    for(let k=0;k<7;k++){
      const a=k*2.4, x=Math.sin(a)*.14,z=Math.cos(a)*.14, y=.11+.018*k;
      positions.push(x-.024,0,z-.016,x+.024,0,z+.016,x*1.4+.04,y,z*1.25);
      colors.push(.029,.068,.009,.048,.103,.013,.15+.014*k,.32+.012*k,.054);
    }
    tuftGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    tuftGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    tuftGeo.computeVertexNormals();
    const tuftMat=new THREE.MeshStandardNodeMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1});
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

    const deck = this.deck = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 1.24), yellow);
    deck.position.set(0.05, 0.18, 0);
    g.add(deck);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.48), dark);
    seat.position.set(-0.36, 0.76, 0);
    g.add(seat);

    const back=new THREE.Mesh(new THREE.BoxGeometry(.11,.46,.48),dark);
    back.position.set(-.57,.98,0); g.add(back);
    const steering=new THREE.Mesh(new THREE.TorusGeometry(.18,.021,6,18),dark);
    steering.rotation.y=Math.PI/2; steering.rotation.z=.4; steering.position.set(.06,1.06,0); g.add(steering);
    this.wheels=[];
    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12);
    wheelGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [[0.52, 0.46], [0.52, -0.46], [-0.48, 0.48], [-0.48, -0.48]]) {
      const wh = new THREE.Mesh(wheelGeo, dark);
      wh.position.set(wx, 0.24, wz);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.19,8),yellow);
      hub.rotation.x=Math.PI/2; wh.add(hub);
      this.wheels.push(wh); g.add(wh);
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
    const stripe=new THREE.MeshBasicNodeMaterial({color:0xf6d576});
    for(const side of [-1,1]){
      const line=new THREE.Mesh(new THREE.BoxGeometry(5.8,.018,.075),stripe);
      line.position.set(3.4,.04,side*1.68); g.add(line);
    }
    this._washMesh = g;
    this.group.add(g);

    // Spray jet visual (visible while actively spraying in wash mode)
    const beamMat = new THREE.MeshBasicNodeMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.65 });
    const beamGeo = new THREE.ConeGeometry(0.28, 2.8, 10, 1, true);
    beamGeo.rotateX(-Math.PI / 2);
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
    const distance = v => Math.hypot(v.x-ESTATE.x-WASH_BAY.lx, v.z-ESTATE.z-WASH_BAY.lz);
    return (this.G.traffic?.list || []).filter(v => v.parked && !v.dead && !v.player && !v.hidden &&
      distance(v) < 7 && Math.abs(v.y-this.groundY(WASH_BAY.lx,WASH_BAY.lz)) < 2 &&
      v.def?.W > 1.25 && v.def.L < 6.6).sort((a,b)=>distance(a)-distance(b));
  }

  startWash() {
    const car = this.findWashableCars()[0];
    if (!car) return this.G.hud?.toast?.('Park a car within 7 m of the yellow washer first',3);
    this.mode='wash';
    this.jobs ||= new WeakMap();
    if (!this.jobs.has(car) || (this.jobs.get(car).rewarded && car.dirt > .12)) {
      this.jobs.set(car,{car, stageIdx:0, zoneProgress:WASH_ZONES.map(()=>0), overall:0,
        initial:car.dirt ?? 1, rewarded:false, tier:0});
    }
    this.wash=this.jobs.get(car);
    this.wash.spraying=false;
    this._mountHud();
    this.G.hud?.toast?.('Walk around the car · R1 changes height · R2 sprays',4);
    this._renderHud();
  }

  exit() {
    if (!this.mode) return;
    const was = this.mode;
    this.mode = null;
    this.wash.spraying = false;
    if (this._sprayBeam) this._sprayBeam.visible = false;
    if(this.patches) this.patches.visible=false;
    if (this._hudEl) { this._hudEl.remove(); this._hudEl = null; }
    // Step cleanly off to the side of the mower
    if (was === 'mower' && this.G.brothers?.me) {
      const me = this.G.brothers.me;
      this.G.brothers.actor[this.G.brothers.active].pose='idle';
      me.x = ESTATE.x + this.mower.lx - Math.sin(this.mower.heading) * 1.4;
      me.z = ESTATE.z + this.mower.lz + Math.cos(this.mower.heading) * 1.4;
      me.y = this.groundY(me.x - ESTATE.x, me.z - ESTATE.z);
    }
    this.G.hud?.toast?.(was === 'mower' ? 'Parked the lawn mower' : 'Washer parked', 2);
  }

  changeHeight() {
    this.wash.tier=(this.wash.tier+1)%3;
    this._renderHud();
  }

  _mowAt(lx, lz, heading) {
    const w = LAWN_RECT.x1 - LAWN_RECT.x0;
    const h = LAWN_RECT.z1 - LAWN_RECT.z0;
    const fx = (lx - LAWN_RECT.x0) / w * GRID_W;
    const fz = (lz - LAWN_RECT.z0) / h * GRID_H;
    const gx0 = Math.floor(fx), gz0 = Math.floor(fz);
    const dir = (Math.abs(Math.cos(heading))>.707?Math.cos(heading):Math.sin(heading))>=0?1:-1;
    let changed = false;
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        const gx = gx0 + dx, gz = gz0 + dz;
        if (gx < 0 || gx >= GRID_W || gz < 0 || gz >= GRID_H) continue;
        if(((gx+.5-fx)*w/GRID_W)**2+((gz+.5-fz)*h/GRID_H)**2>.62**2) continue;
        const idx = gz * GRID_W + gx;
        const height=this.mower.deckHeight+1;
        if (!this.mower.cutGrid[idx] || this.mower.cutGrid[idx]>height) {
          if(!this.mower.cutGrid[idx]) this.mower.count=(this.mower.count||0)+1;
          this.mower.cutGrid[idx] = height;
          this.mower.cutDir[idx] = dir;
          changed = true;
          // Paint lit PBR grass stripe onto canvas texture
          if (this._lawnCtx) {
            this._lawnCtx.fillStyle = dir > 0 ? '#558a36' : '#45762b';
            this._lawnCtx.fillRect(gx * 4, gz * 4, 4, 4);
          }
          // Flatten 3D uncut grass tuft
          if (this._tufts && this._tuftMeta[idx]) {
            const tm = this._tuftMeta[idx];
            tm.cut = true;
            this._q.setFromAxisAngle(this._up, tm.yaw);
            this._m.compose(this._p.set(tm.lx, tm.ly, tm.lz), this._q, this._s.set(1, height*.15, 1));
            this._tufts.setMatrixAt(idx, this._m);
            this._tufts.instanceMatrix.needsUpdate = true;
          }
        }
      }
    }
    if (changed) {
      if (this._lawnTex) this._lawnTex.needsUpdate = true;
      this.mower.coverage=this.mower.count/this.mower.cutGrid.length;
      if (this.mower.coverage >= 0.92 && !this.mower.rewarded) {
        this.mower.rewarded = true;
        addCash(this.G.brothers?.me, 350);
        this.G.hud?.banner?.('Sonning Lawn Immaculate · +£350', 'clear', 4);
      }
    }
  }

  // Called per-frame from Estate / player loop
  update(dt) {
    const cam=this.G.camera.position;
    const dist=Math.hypot(cam.x-ESTATE.x-46,cam.z-ESTATE.z+10);
    if (!this.built && dist<155 && this.estate?.L) this.build();
    this.group.visible=dist<150;
    if(this._tufts)this._tufts.visible=dist<72;
    // Dynamic car dirt accumulation while driving
    const me = this.G.brothers?.me;
    if (me?.vehicle) {
      const v = this.G.brothers?.vehicleOf?.(me);
      if (v) {
        accumulateDirt(v, dt);
        const near=Math.hypot(v.x-ESTATE.x-WASH_BAY.lx,v.z-ESTATE.z-WASH_BAY.lz)<10;
        if(near&&!this.inBay&&this.estate.owned)this.G.hud?.toast?.('Park between the lines, get out and use the yellow washer',4);
        this.inBay=near;
      }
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
    if(I.consume('pickup')) M.deckHeight=(M.deckHeight+1)%3;
    this.deck.position.y=.135+M.deckHeight*.041;
    const maxSpeed = thr<0?1.65:M.bladesOn ? 2.75 + M.deckHeight*.36 : 5.2;
    const targetSpeed = thr * maxSpeed;
    M.speed += (targetSpeed - M.speed) * Math.min(1, dt * 5.0);
    M.steer += (st - M.steer) * Math.min(1, dt * 8.5);
    if (Math.abs(M.speed) > 0.12) {
      M.heading += Math.tan(M.steer*.62)*M.speed/1.12 * dt;
    }
    M.lx = Math.max(LAWN_RECT.x0 - 2, Math.min(LAWN_RECT.x1 + 2, M.lx + Math.cos(M.heading) * M.speed * dt));
    M.lz = Math.max(LAWN_RECT.z0 - 2, Math.min(LAWN_RECT.z1 + 2, M.lz + Math.sin(M.heading) * M.speed * dt));

    for(const wheel of this.wheels){
      wheel.rotation.z-=M.speed*dt/.24;
      if(wheel.position.x>0)wheel.rotation.y=-M.steer*.62;
    }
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
        act.y = me.y-.16;
        act.pose='seated'; act.speedNow=act.gaitSpeed=0; act.running=false; act.t+=dt;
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
    const W=this.wash, car=W.car, me=this.G.brothers.me;
    if (!car.parked || car.dead || me.vehicle || Math.hypot(me.x-car.x,me.z-car.z)>13 || I.consume('use')) return this.exit();
    if (I.consume('pickup')) this.changeHeight();
    const h=car.heading||0, c=Math.cos(h), s=Math.sin(h);
    const dx=me.x-car.x, dz=me.z-car.z, x=dx*c+dz*s, z=dz*c-dx*s;
    const L=car.def.L*.5, B=car.def.W*.5, H=car.def.H || 1.5;
    if (!W.points) W.points=[
      [L,0,.56*H],[L*.67,-B,.55*H],[0,-B,.55*H],[-L*.67,-B,.55*H],
      [-L,0,.56*H],[-L*.67,B,.55*H],[0,B,.55*H],[L*.67,B,.55*H],
      [0,-B*.48,H],[0,B*.48,H],[L*.64,-B,.34],[-L*.64,-B,.34],[-L*.64,B,.34],[L*.64,B,.34]
    ];
    if (!this.patches) {
      this.patches=new THREE.Group();
      const geo=new THREE.SphereGeometry(1,10,6);
      for (const _ of W.points) this.patches.add(new THREE.Mesh(geo,new THREE.MeshStandardNodeMaterial({
        transparent:true,depthWrite:false,roughness:.86
      })));
      this.G.scene.add(this.patches);
    }
    const group=this.patches;
    group.visible=!W.rewarded;
    group.position.set(car.x,car.y,car.z); group.rotation.y=-h;
    let best=3.35, idx=-1;
    const stage=WASH_STAGES[W.stageIdx];
    for(let i=0;i<W.points.length;i++){
      const [u,v,y]=W.points[i], patch=group.children[i], roof=i===8||i===9, wheel=i>=10, end=i===0||i===4;
      patch.position.set(u,y,v);
      patch.scale.set(end?.15:wheel?.32:roof?.93:L*.31,roof?.09:wheel?.32:.29,end?B*.88:roof?B*.46:.12);
      const q=W.zoneProgress[i];
      patch.material.color.setHex(W.stageIdx===1||W.stageIdx===2?0xf6fbff:W.stageIdx===3?0xffda86:0x715236);
      patch.material.opacity=W.stageIdx===1?q*.85:(1-q)*(W.stageIdx===2?.85:.42);
      patch.visible=patch.material.opacity>.01;
      if(W.tier!==(wheel?2:roof?1:0) || (end?x*Math.sign(u)<L-.1:z*Math.sign(v)<B-.1)) continue;
      const d=Math.hypot(x-u,z-v);
      if(d<best){ best=d; idx=i; }
    }
    W.target=idx;
    const spray=!W.rewarded && idx>=0 && (W.spraying || this.G.controller?.padFire || I.held?.has('hit') || I.held?.has('fire'));
    const jet=this._sprayBeam;
    jet.visible=!!spray;
    if(spray){
      const [u,v,y]=W.points[idx];
      const tx=car.x+c*u-s*v, tz=car.z+s*u+c*v, ty=car.y+y;
      jet.position.set(me.x,me.y+1.16,me.z);
      jet.scale.z=Math.hypot(tx-me.x,ty-me.y-1.16,tz-me.z)/2.8;
      jet.lookAt(tx,ty,tz); jet.material.color.setHex(stage.spray);
      W.zoneProgress[idx]=Math.min(1,W.zoneProgress[idx]+dt*stage.rate*2.5);
      W.overall=(W.stageIdx+W.zoneProgress.reduce((a,b)=>a+b,0)/W.points.length)/4;
      car.dirt=W.initial*(1-W.overall);
      if(W.zoneProgress.every(q=>q>=1)){
        if(W.stageIdx===3){
          W.rewarded=true; W.spraying=false; jet.visible=group.visible=false;
          addCash(me,150); this.G.hud?.banner?.('Showroom shine · +£150','clear',4);
        } else {
          W.stageIdx++; W.zoneProgress.fill(0); W.tier=0;
          this.G.hud?.toast?.(WASH_STAGES[W.stageIdx].label,2);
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
      else if (a === 'stage') this.changeHeight();
      else if (a === 'deck') this.mower.deckHeight=(this.mower.deckHeight+1)%3;
      else if (a === 'spray') { this.wash.spraying = !this.wash.spraying; this._renderHud(); }
    });
    (document.getElementById('hud') || document.body).appendChild(el);
  }

  _renderHud() {
    if (!this._hudEl) return;
    const M=this.mower,W=this.wash;
    const key=this.mode==='wash'?[W.stageIdx,W.tier,W.target,W.spraying,Math.floor(W.overall*100),Math.floor(W.zoneProgress[W.target]*100),W.rewarded].join():[M.bladesOn,M.deckHeight,Math.round(M.coverage*100),Math.round(M.speed*3.6)].join();
    if(this._hudEl.dataset.state===key)return;
    this._hudEl.dataset.state=key;
    const title = this._hudEl.querySelector('.scTitle');
    const fill = this._hudEl.querySelector('.scFill');
    const pct = this._hudEl.querySelector('.scPct');
    const stage = this._hudEl.querySelector('.scStage');
    const acts = this._hudEl.querySelector('.scActions');
    if (this.mode === 'mower') {
      const p = Math.round(this.mower.coverage * 100);
      title.textContent = Math.round(M.speed*3.6)+' km/h';
      fill.style.width = p + '%';
      pct.textContent = p + '%';
      stage.textContent = this.mower.bladesOn ? 'Blades ON [□]' : 'Blades OFF [□]';
      const buttons = `<button type="button" class="scBtn ${this.mower.bladesOn ? 'on' : ''}" data-sc="blades">Blades</button><button type="button" class="scBtn exit" data-sc="deck">Deck ${[30,55,80][M.deckHeight]} mm · R1</button><button type="button" class="scBtn exit" data-sc="exit">Park [△]</button>`;
      if(acts._html!==buttons) acts.innerHTML=acts._html=buttons;
    } else if (this.mode === 'wash') {
      const p = Math.round(this.wash.overall * 100);
      const st = WASH_STAGES[this.wash.stageIdx] || WASH_STAGES[0];
      title.textContent = 'PowerWash';
      fill.style.width = p + '%';
      pct.textContent = p + '%';
      stage.textContent = W.rewarded ? 'Complete' : st.label+' · '+(W.target>=0?WASH_ZONES[W.target]+' '+Math.floor(W.zoneProgress[W.target]*100)+'%':'Move closer')+' · '+W.zoneProgress.filter(q=>q===1).length+'/14';
      const buttons = `<button type="button" class="scBtn ${this.wash.spraying ? 'on' : ''}" data-sc="spray">${this.wash.spraying ? 'Spraying' : 'Spray [R2]'}</button><button type="button" class="scBtn" data-sc="stage">${['Body','Roof','Wheels'][W.tier]} ↻ R1</button><button type="button" class="scBtn exit" data-sc="exit">Done [△]</button>`;
      if(acts._html!==buttons) acts.innerHTML=acts._html=buttons;
    }
  }
}
