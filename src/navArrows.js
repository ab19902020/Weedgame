// Race-style green floor guidance chevrons for map waypoints (any road, beach, park, or off-road pin).
// Uses a single InstancedMesh draw call + 1 destination ring mesh with zero per-frame allocations,
// and respects Menu -> Settings -> Waypoint arrows (On / Off).
import * as THREE from 'three/webgpu';
import { vec3, uv, texture, attribute } from 'three/tsl';

const N_CHEV = 36;
const STEP = 4.2;
const START_AHEAD = 4.8;
const REACH = 152;

function clamp(x, a, b) {
  return x < a ? a : x > b ? b : x;
}

function makeChevronTexture() {
  if (typeof document === 'undefined') {
    const data = new Uint8Array(64 * 64 * 4).fill(255);
    const t = new THREE.DataTexture(data, 64, 64);
    t.needsUpdate = true;
    return t;
  }
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  // Subtle dark outline so green chevrons read crisply on sunlit sand, concrete, and bright tarmac
  g.fillStyle = 'rgba(6, 36, 22, 0.55)';
  g.beginPath();
  g.moveTo(7, 4);
  g.lineTo(41, 32);
  g.lineTo(7, 60);
  g.lineTo(25, 60);
  g.lineTo(58, 32);
  g.lineTo(25, 4);
  g.closePath();
  g.fill();

  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(11, 7);
  g.lineTo(40, 32);
  g.lineTo(11, 57);
  g.lineTo(24, 57);
  g.lineTo(54, 32);
  g.lineTo(24, 7);
  g.closePath();
  g.fill();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePinRingTexture() {
  if (typeof document === 'undefined') {
    const data = new Uint8Array(64 * 64 * 4).fill(255);
    const t = new THREE.DataTexture(data, 64, 64);
    t.needsUpdate = true;
    return t;
  }
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 18, 64, 64, 60);
  gr.addColorStop(0, 'rgba(34, 242, 134, 0.0)');
  gr.addColorStop(0.58, 'rgba(34, 242, 134, 0.18)');
  gr.addColorStop(0.82, 'rgba(54, 255, 154, 0.92)');
  gr.addColorStop(0.94, 'rgba(12, 60, 36, 0.55)');
  gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Sample point & tangent at distance `targetD` along `pts` (`{x, z, d}`), advancing `cursor` monotonically.
function sampleRouteAt(pts, targetD, cursor, out) {
  const last = pts.length - 1;
  while (cursor < last - 1 && pts[cursor + 1].d < targetD) cursor++;
  const a = pts[cursor];
  const b = pts[Math.min(last, cursor + 1)];
  const span = b.d - a.d;
  const t = span > 1e-4 ? clamp((targetD - a.d) / span, 0, 1) : 0;
  out.x = a.x + (b.x - a.x) * t;
  out.z = a.z + (b.z - a.z) * t;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  if (len > 1e-4) {
    out.dx = dx / len;
    out.dz = dz / len;
  } else {
    out.dx = 1;
    out.dz = 0;
  }
  out.cursor = cursor;
  return out;
}

export class NavArrows {
  constructor(G) {
    this.G = G;
    this.built = false;
    this.t = 0;
    this._c = new THREE.Color();
    this._m = new THREE.Matrix4();
    this._qYaw = new THREE.Quaternion();
    this._qPitch = new THREE.Quaternion();
    this._p = new THREE.Vector3();
    this._s = new THREE.Vector3();
    this._yAxis = new THREE.Vector3(0, 1, 0);
    this._zAxis = new THREE.Vector3(0, 0, 1);
    this._sample = { x: 0, z: 0, dx: 1, dz: 0, cursor: 0 };
  }

  build() {
    if (this.built) return;
    this.built = true;
    const G = this.G;
    if (!G.scene) return;

    const g = new THREE.PlaneGeometry(1, 1);
    g.rotateX(-Math.PI / 2);
    const fade = new THREE.InstancedBufferAttribute(new Float32Array(N_CHEV), 1);
    fade.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iFade', fade);

    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    m.polygonOffset = true;
    m.polygonOffsetFactor = -4;
    m.polygonOffsetUnits = -4;
    const tx = texture(makeChevronTexture(), uv());
    m.colorNode = vec3(1.25, 1.25, 1.25);
    m.opacityNode = tx.a.mul(attribute('iFade', 'float')).mul(0.94);

    this.mesh = new THREE.InstancedMesh(g, m, N_CHEV);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.renderOrder = 3;
    this.fadeAttr = fade;
    this.mesh.setColorAt(0, this._c.setRGB(0.14, 0.96, 0.48));
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    G.scene.add(this.mesh);

    const rg = new THREE.PlaneGeometry(4.2, 4.2);
    rg.rotateX(-Math.PI / 2);
    const rm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
    rm.polygonOffset = true;
    rm.polygonOffsetFactor = -4;
    rm.polygonOffsetUnits = -4;
    const rtx = texture(makePinRingTexture(), uv());
    rm.colorNode = vec3(0.2, 1.0, 0.56);
    rm.opacityNode = rtx.a.mul(0.88);
    this.ring = new THREE.Mesh(rg, rm);
    this.ring.visible = false;
    this.ring.renderOrder = 3;
    G.scene.add(this.ring);
  }

  groundAt(x, z, refY) {
    const G = this.G;
    const g = G.tiles?.ground?.(x, z, refY + 2.2);
    if (g != null) return g;
    const t = G.tiles?.terrain?.(x, z);
    if (t != null) return t;
    if (G.island) return Math.max(G.island.seaLevel + 0.04, G.island.sampleCoast(x, z).y);
    return refY;
  }

  hide() {
    if (!this.built) return;
    if (this.mesh) {
      this.mesh.count = 0;
      this.mesh.visible = false;
    }
    if (this.ring) this.ring.visible = false;
  }

  update(dt) {
    const G = this.G;
    const nav = G.hud?.nav;
    const me = G.brothers?.me;
    if (
      G.waypointArrows === false ||
      !nav?.pin ||
      !nav?.route?.pts?.length ||
      G.racing?.race ||
      me?.inside ||
      G.drone?.active
    ) {
      this.hide();
      return;
    }

    this.build();
    if (!this.mesh) return;
    this.t += dt;

    const pts = nav.route.pts;
    const totalLen = nav.route.length || 0;
    const prog = nav.progress || 0;
    const remain = totalLen - prog;
    if (pts.length < 2 || remain < 2.5) {
      this.hide();
      return;
    }

    const refY = me?.y ?? 0;
    const onFoot = !me?.vehicle;
    const step = onFoot ? 3.1 : STEP;
    const reach = onFoot ? 95 : REACH;
    const startOff = onFoot ? 2.4 : START_AHEAD;
    const sx = onFoot ? 1.55 : 2.25;
    const sz = onFoot ? 1.25 : 1.75;

    let n = 0;
    let cursor = 0;
    const maxDist = Math.min(remain - 0.8, reach);

    for (let dist = startOff; dist <= maxDist && n < N_CHEV; dist += step) {
      const s = sampleRouteAt(pts, prog + dist, cursor, this._sample);
      cursor = s.cursor;

      const y = this.groundAt(s.x, s.z, refY);
      const yAhead = this.groundAt(s.x + s.dx * 1.2, s.z + s.dz * 1.2, y);
      const pitch = clamp(Math.atan2(yAhead - y, 1.2), -0.42, 0.42);
      const hd = Math.atan2(s.dz, s.dx);

      this._qYaw.setFromAxisAngle(this._yAxis, -hd);
      if (Math.abs(pitch) > 0.005) {
        this._qPitch.setFromAxisAngle(this._zAxis, pitch);
        this._qYaw.multiply(this._qPitch);
      }

      // Travelling green light wave along the chevrons toward the waypoint
      const wave = 0.76 + 0.24 * Math.sin(n * 0.65 - this.t * 5.8);
      this._c.setRGB(0.10 + 0.12 * wave, 0.84 + 0.16 * wave, 0.38 + 0.16 * wave);

      this._m.compose(this._p.set(s.x, y + 0.08, s.z), this._qYaw, this._s.set(sx, 1, sz));
      this.mesh.setMatrixAt(n, this._m);
      this.mesh.setColorAt(n, this._c);

      const nearFade = clamp((dist - (startOff - 1.4)) / 3.2, 0, 1);
      const farFade = clamp(1.22 - dist / reach, 0, 1);
      this.fadeAttr.array[n] = nearFade * farFade * (0.82 + 0.18 * wave);
      n++;
    }

    this.mesh.count = n;
    this.mesh.visible = n > 0;
    if (n > 0) {
      this.mesh.instanceMatrix.needsUpdate = true;
      this.mesh.instanceColor.needsUpdate = true;
      this.fadeAttr.needsUpdate = true;
    }

    const pin = nav.pin;
    const pinDist = Math.hypot(pin.x - (me?.x || 0), pin.z - (me?.z || 0));
    if (this.ring && pinDist < 185) {
      const py = this.groundAt(pin.x, pin.z, refY);
      const pulse = 0.9 + 0.14 * Math.sin(this.t * 4.2);
      this.ring.position.set(pin.x, py + 0.09, pin.z);
      this.ring.scale.set(pulse, 1, pulse);
      this.ring.visible = true;
    } else if (this.ring) {
      this.ring.visible = false;
    }
  }
}
