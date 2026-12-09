import * as THREE from 'three/webgpu';

// A wreck shares the flight model's geometry and materials. Only its transform and effects are independent.
// (v1.7.5) A helicopter (opts.heli: the police one, the air ambulance, heli.js) goes down as one does with its tail
// rotor gone: spinning, nose down, on fire and trailing black smoke, the rotor winding down. Where it hits the ground it
// blows up and stays, a charred shell on its side with the rotor torn off, burning hard and then smouldering, for a few
// minutes. Nobody climbs out of it: the crew died in it (heli.js takeDown).
const UP = new THREE.Vector3(0, 1, 0);
const BURN = 55, SMOULDER = 150, KEEP = 300;   // s on the ground: flames, then smoke, then the shell's taken away once out of sight

export class AircraftCrash {
  constructor(G, source, velocity, hit, opts = {}) {
    this.G = G; this.velocity = velocity; this.age = 0; this.smokeIn = 0;
    this.heli = !!opts.heli;
    this.bankRate = Math.random() < 0.5 ? -1.4 : 1.4;
    this.model = source.clone(true);
    this.model.visible = true;
    this.model.traverse(n => { if (n.isSprite) n.visible = false; });
    G.scene.add(this.model);
    if (this.heli) {
      this.rotor = this.model.getObjectByName('spin'); this.tail = this.model.getObjectByName('tail');
      if (this.tail) this.tail.visible = false;   // (shot away: why it spins)
      this.yaw = 0; this.rotorSpin = 26; this.spinDir = Math.random() < 0.5 ? -1 : 1;
      this.fire = { x: 0, y: 0, z: 0, heading: 0, hx: 0.9, hz: 0.6, h: 2.2, heat: 0.75, smoke: 1, dark: 0.04, embers: 0.6, light: 1.6, reach: 14 };
    }
    G.fireFx?.explosion?.(hit.x, hit.y, hit.z, opts.shot ? 0.45 : 0.95, opts.shot ? 'pop' : 'rocket');
    G.audio?.explosion?.(hit.x, hit.y, hit.z, opts.shot ? 0.6 : 1);
  }

  update(dt) {
    const G = this.G, m = this.model, p = m.position;
    if (this.surface) {
      this.rest += dt;
      if (this.surface === 'water') { p.y -= 3.5 * dt; return this.rest < 3; }
      if (!this.heli) return this.rest < 10;
      return this.burning(dt);
    }
    this.age += dt;
    const v = this.velocity, drag = Math.exp(-0.24 * dt);
    v.x *= drag; v.z *= drag; v.y = Math.max(-85, v.y - 15 * dt);
    p.addScaledVector(v, dt);
    if (this.heli) {
      // round and round, faster as it falls, the nose dropping; the blades winding down
      this.yaw = Math.min(5.5, this.yaw + dt * 2.6);
      m.rotateOnWorldAxis(UP, this.yaw * this.spinDir * dt); m.rotateZ(-0.18 * dt);
      this.rotorSpin *= Math.exp(-0.35 * dt); if (this.rotor) this.rotor.rotation.y += this.rotorSpin * dt;
      const F = this.fire; F.x = p.x; F.y = p.y + 1.6; F.z = p.z; F.heat = 0.75; F.smoke = 1;
      G.fireFx?.burn?.(F, dt);
    } else { m.rotateX(this.bankRate * dt); m.rotateZ(-0.45 * dt); }
    if ((this.smokeIn -= dt) <= 0) {
      this.smokeIn = 0.09;
      if (this.heli) G.fireFx?.puff?.(p.x, p.y + 2, p.z, -v.x * 0.05, 1.5, -v.z * 0.05, 3.2, 1.2, 5, 0.06, 0.35);
      else G.fireFx?.puff?.(p.x, p.y, p.z, -v.x * 0.07, 2, -v.z * 0.07, 2.5, 1.1, 4.3, 0.9, 0.19);
    }
    const ground = G.tiles.ground(p.x, p.z, p.y + 3);
    const water = G.tiles.waterLevel(p.x, p.z);
    const wet = water != null && (ground == null || water >= ground - 0.05);
    const height = wet ? water : ground;
    if (height != null && p.y <= height) {
      p.y = height; this.surface = wet ? 'water' : 'land'; this.rest = 0;
      if (wet) {
        G.audio?.fishShot?.('splash', p.x, p.y, p.z, 1);
        for (let i = 0; i < 16; i++) {
          const a = i * Math.PI / 8;
          const dir = new THREE.Vector3(Math.cos(a) * 7, 4 + (i % 3) * 3, Math.sin(a) * 7);
          G.combat?.fx?.puff?.(p, dir, [0.77, 0.89, 0.96], 0.95, 1.1, 4, 1.4);
        }
      } else {
        G.combat.detonate(p, 11, 220);
        if (this.heli) this.landed(height);
      }
    }
    return this.age < 90;
  }

  // down on land: the fuel goes up, and it lies there on its side, burnt black, the rotor gone
  landed(gy) {
    const G = this.G, m = this.model, p = m.position;
    G.fireFx?.explosion?.(p.x, gy + 1, p.z, 1.5, 'fuel');
    const e = new THREE.Euler().setFromQuaternion(m.quaternion, 'YXZ');
    m.rotation.set(0, 0, 0); m.rotateY(e.y); m.rotateX((this.spinDir > 0 ? 1 : -1) * 1.3); m.rotateZ(-0.12);
    p.y = gy + 0.45;
    if (this.rotor) this.rotor.visible = false;
    // its own materials from here, charred (the flying ones are shared with the next helicopter up)
    const burnt = new Map();
    m.traverse(n => {
      if (!n.isMesh) return;
      const char = mat => {
        if (burnt.has(mat)) return burnt.get(mat);
        // (the paint gone: soot black, as a burnt-out car is (vehicleFire.js char), the panels' shapes kept by the
        // normal map; a tint of the old paint wasn't enough, the yellow still showed through it in the firelight)
        const c = mat.clone();
        c.map = null; c.roughnessMap = null; c.metalnessMap = null;
        if (c.color) c.color.setHex(0x231f1c);
        if ('roughness' in c) c.roughness = 0.97; if ('metalness' in c) c.metalness = 0.2;
        if (c.emissive) c.emissive.setRGB(0, 0, 0);
        if (c.transparent) c.opacity = Math.min(c.opacity, 0.35);   // (the glass, blown out and sooted)
        burnt.set(mat, c); return c;
      };
      n.material = Array.isArray(n.material) ? n.material.map(char) : char(n.material);
    });
    this.burnt = [...burnt.values()];
    const F = this.fire, h = e.y;
    F.x = p.x; F.y = gy; F.z = p.z; F.heading = -h; F.hx = 3.2; F.hz = 1.4; F.h = 3; F.heat = 1.3; F.smoke = 1; F.light = 2.6; F.reach = 22;
  }

  // the fire on the ground: hard at first, dying down, then just smoke; the shell kept a while, then cleared once
  // you're away from it
  burning(dt) {
    const G = this.G, F = this.fire, t = this.rest;
    F.heat = t < BURN ? 1.3 * (1 - t / BURN) ** 0.6 : 0;
    F.smoke = t < SMOULDER ? (t < BURN ? 1 : 0.6 * (1 - (t - BURN) / (SMOULDER - BURN))) : 0;
    F.dark = t < BURN ? 0.04 : 0.35;
    const c = G.camera.position, d = Math.hypot(F.x - c.x, F.z - c.z);
    if ((F.heat > 0.01 || F.smoke > 0.01) && d < 700) G.fireFx?.burn?.(F, dt);
    return t < KEEP || d < 160;
  }
  // (cleared: combat.js) the charred materials were its own
  dispose() { for (const m of this.burnt || []) m.dispose?.(); this.burnt = null; }
}
