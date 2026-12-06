import * as THREE from 'three/webgpu';

// A wreck shares the flight model's geometry and materials. Only its transform and effects are independent.
export class AircraftCrash {
  constructor(G, source, velocity, hit) {
    this.G = G; this.velocity = velocity; this.age = 0; this.smokeIn = 0;
    this.bankRate = Math.random() < 0.5 ? -1.4 : 1.4;
    this.model = source.clone(true);
    this.model.visible = true;
    this.model.traverse(n => { if (n.isSprite) n.visible = false; });
    G.scene.add(this.model);
    G.fireFx?.explosion?.(hit.x, hit.y, hit.z, 0.95, 'rocket');
    G.audio?.explosion?.(hit.x, hit.y, hit.z, 1);
  }

  update(dt) {
    const G = this.G, m = this.model, p = m.position;
    if (this.surface) {
      this.rest += dt;
      if (this.surface === 'water') p.y -= 3.5 * dt;
      return this.rest < (this.surface === 'water' ? 3 : 10);
    }
    this.age += dt;
    const v = this.velocity, drag = Math.exp(-0.24 * dt);
    v.x *= drag; v.z *= drag; v.y = Math.max(-85, v.y - 15 * dt);
    p.addScaledVector(v, dt);
    m.rotateX(this.bankRate * dt); m.rotateZ(-0.45 * dt);
    if ((this.smokeIn -= dt) <= 0) {
      this.smokeIn = 0.09;
      G.fireFx?.puff?.(p.x, p.y, p.z, -v.x * 0.07, 2, -v.z * 0.07, 2.5, 1.1, 4.3, 0.9, 0.19);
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
      }
    }
    return this.age < 90;
  }
}
