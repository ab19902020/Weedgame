// Headlight beams. The car you are driving gets two real spot lights so the road
// actually lights up. Soft cones sell the beam in the air. The nearest other car
// with its lamps on gets cones only, so a whole street of spots does not melt the GPU.
import * as THREE from 'three/webgpu';
import { float, vec3, positionLocal, smoothstep, length } from 'three/tsl';

function beamGeometry() {
  const seg = 10, rings = 9, len = 17, r0 = 0.05, r1 = 2.05;
  const pos = [], idx = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const x = 0.7 + len * t;
    const r = r0 + (r1 - r0) * t * t;
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      pos.push(x, Math.cos(a) * r, Math.sin(a) * r);
    }
  }
  for (let i = 0; i < rings; i++) for (let k = 0; k < seg; k++) {
    const a = i * seg + k, b = i * seg + (k + 1) % seg, c = a + seg, d = b + seg;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

function beamMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
  });
  const x = positionLocal.x;
  const radial = length(positionLocal.yz);
  const along = smoothstep(float(0.6), float(2.4), x).mul(smoothstep(float(18.5), float(7), x));
  const soft = smoothstep(float(2.2), float(0.02), radial);
  m.colorNode = vec3(1, 0.94, 0.74);
  m.opacityNode = along.mul(soft).mul(float(0.2));
  return m;
}

const GEO = beamGeometry();

export class HeadlightBeams {
  constructor(scene) {
    this.spots = [0, 1].map(() => {
      const s = new THREE.SpotLight(0xfff2d0, 0, 80, 0.55, 0.62, 1.4);
      s.castShadow = false;
      scene.add(s, s.target);
      return s;
    });
    this.cones = [0, 1, 2, 3].map(() => {
      const mesh = new THREE.Mesh(GEO, beamMaterial());
      mesh.frustumCulled = false;
      mesh.renderOrder = 4;
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    });
    this._e = new THREE.Euler();
  }
  update(list, player, night, rain) {
    const dark = Math.max(night, rain * 0.85);
    this._aim(this.spots[0], this.cones[0], player, -1, dark);
    this._aim(this.spots[1], this.cones[1], player, 1, dark);
    let other = null, best = 70 * 70;
    if (player) for (const v of list) {
      if (v === player || !v.lights || v.hidden) continue;
      const d2 = (v.x - player.x) ** 2 + (v.z - player.z) ** 2;
      if (d2 < best) { best = d2; other = v; }
    }
    this._aim(null, this.cones[2], other, -1, dark * 0.85);
    this._aim(null, this.cones[3], other, 1, dark * 0.85);
  }
  _aim(spot, cone, v, side, dark) {
    if (!v || !v.lights || dark < 0.08) {
      if (spot) spot.intensity = 0;
      if (cone) cone.visible = false;
      return;
    }
    const def = v.def;
    const h = v.heading, c = Math.cos(h), s = Math.sin(h);
    const nose = def.L / 2 - 0.02;
    const z = side * def.W * 0.33;
    const hy = def.prof === 'decker' ? 1.12 : def.prof === 'single' ? 1.0 : def.prof === 'van' ? 0.9 : def.prof === 'suv' ? 0.82 : 0.7;
    const x = v.x + c * nose - s * z;
    const y = v.y + hy;
    const zW = v.z + s * nose + c * z;
    const beam = v.beam ? 1 : 0;
    const reach = beam ? 38 : 22;
    if (spot) {
      spot.position.set(x, y, zW);
      spot.target.position.set(x + c * reach, y - (beam ? 0.22 : 0.8), zW + s * reach);
      spot.angle = beam ? 0.26 : 0.48;
      spot.penumbra = beam ? 0.4 : 0.7;
      spot.distance = beam ? 110 : 75;
      spot.decay = 2;
      spot.intensity = (beam ? 55000 : 28000) * (0.45 + dark);
      spot.color.setHex(beam ? 0xf4f2ff : 0xfff1cc);
    }
    if (cone) {
      cone.visible = true;
      cone.position.set(x, y - 0.02, zW);
      this._e.set(v.roll || 0, -h, (v.pitch || 0) + (beam ? -0.012 : 0.028), 'YXZ');
      cone.quaternion.setFromEuler(this._e);
      const sc = beam ? 1.4 : 1;
      cone.scale.set(sc, 0.72 + beam * 0.08, 0.72 + beam * 0.08);
    }
  }
}
