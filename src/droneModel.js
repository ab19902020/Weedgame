// The Kestrel T3's model: a folding camera drone, 33 cm across the motors, drawn after the real ones.
//   body     a smooth fuselage (a rounded top-view outline, extruded with a deep bevel), a lighter top shell over
//            the battery bay with its latch and cooling vents, the forward and downward obstacle sensors
//   arms     the front pair swept forward and up from the shoulders, the rear pair from lower down and swept back
//            (the folding layout), each an elliptical tapered spar to a motor pod
//   motors   a stator can and a spinning bell; two-blade props with a curved planform and twist, folding hubs;
//            spinning, the blades fade into a translucent disc with darker tips
//   gimbal   a three-axis yoke under the nose carrying a rounded camera head with a big glass lens and the thermal
//            lens beside it
//   lights   aviation-style navigation lights on the front arm tips, red to port (left), green to starboard,
//            flashing in flight; a white anti-collision strobe on top and one underneath (double flash); a soft
//            glow round each that keeps a few pixels across however far away, so at night you see it in the sky
// Forward is -Z (the flight model's convention), right +X.
// buildDroneModel({ leds, guards, accent, shell }) -> THREE.Group with userData.spin(motors, dt, on) and
// userData.leds(t, state, darkness, camPos)
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---- the glow round a lamp: a soft dot sprite
let glowMap;
function halo(color) {
  if (!glowMap) {
    const size = 64, px = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++) {
      const r = Math.hypot(i % size - 31.5, Math.floor(i / size) - 31.5) / 32;
      const a = Math.max(0, 1 - r) ** 2.6 * 0.85 + Math.max(0, 1 - r * 4) * 0.6;
      px.set([255, 255, 255, Math.round(255 * Math.min(1, a))], i * 4);
    }
    glowMap = new THREE.DataTexture(px, size, size); glowMap.magFilter = THREE.LinearFilter; glowMap.minFilter = THREE.LinearFilter; glowMap.needsUpdate = true;
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.setScalar(0.1); s.renderOrder = 7;
  return s;
}

const mats = {};
const mat = (key, make) => mats[key] ||= make();
const std = (key, color, rough, metal, extra = {}) => mat(key, () => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));
const shellMat = hex => std('shell' + hex, hex, 0.42, 0.12);
const darkMat = () => std('dark', 0x1c1e21, 0.55, 0.15);
const carbon = () => std('carbon', 0x16181b, 0.5, 0.2);
const metal = () => std('metal', 0xaab0b8, 0.28, 0.85);
const gunmetal = () => std('gunmetal', 0x4a4f56, 0.35, 0.7);
const glass = () => std('glass', 0x05070b, 0.04, 0.3);
const lensCoat = () => std('lensCoat', 0x2a1f4a, 0.06, 0.5);
const accentMat = hex => std('accent' + hex, hex, 0.4, 0.1);
const propMat = () => mat('prop', () => new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.45, metalness: 0.05, transparent: true, opacity: 1, side: THREE.DoubleSide }));
// the spinning disc: translucent, darker at the tips where the blades are wide
function blurMat() {
  return mat('blur', () => {
    const size = 64, px = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++) {
      const r = Math.hypot(i % size - 31.5, Math.floor(i / size) - 31.5) / 32;
      const a = r > 1 ? 0 : r < 0.18 ? 0.15 : 0.35 + 0.45 * Math.sin(Math.min(1, (r - 0.18) / 0.8) * Math.PI * 0.85);
      const edge = r > 0.93 && r <= 1 ? 0.35 : 0;
      px.set([40, 42, 46, Math.round(255 * Math.min(1, a + edge))], i * 4);
    }
    const t = new THREE.DataTexture(px, size, size); t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  });
}
const ledMat = (key, rgb) => mat(key, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(...rgb), fog: false }));
const ledOff = () => mat('ledOff', () => new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85 }));

// ---- geometry helpers
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; };
const rbox = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
// a fuselage: the top-view outline (x across, z along, nose at -z) extruded upward with a soft bevel
function fuselage(w, l, h, nose, tail) {
  const s = new THREE.Shape(), hw = w / 2, hl = l / 2;
  s.moveTo(-hw * nose, -hl);
  s.bezierCurveTo(-hw * 0.95, -hl * 0.92, -hw, -hl * 0.45, -hw, -hl * 0.1);
  s.lineTo(-hw, hl * 0.55);
  s.bezierCurveTo(-hw, hl * 0.9, -hw * tail, hl, -hw * tail * 0.8, hl);
  s.lineTo(hw * tail * 0.8, hl);
  s.bezierCurveTo(hw * tail, hl, hw, hl * 0.9, hw, hl * 0.55);
  s.lineTo(hw, -hl * 0.1);
  s.bezierCurveTo(hw, -hl * 0.45, hw * 0.95, -hl * 0.92, hw * nose, -hl);
  s.closePath();
  const b = Math.min(h * 0.42, w * 0.18);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.9, bevelSegments: 4, curveSegments: 14 });
  g.rotateX(Math.PI / 2); g.translate(0, h / 2 - b, 0);     // (shape xy -> xz; extruded down; centred on y = 0)
  g.computeVertexNormals();
  return g;
}
// a prop blade: a curved, tapered planform (root at the hub, along +x), with a little twist
let bladeGeo;
function blade(len) {
  if (!bladeGeo) {
    const s = new THREE.Shape();
    s.moveTo(0, -0.006);
    s.bezierCurveTo(0.25, -0.012, 0.55, -0.016, 0.82, -0.012);
    s.bezierCurveTo(0.95, -0.009, 1.0, -0.002, 1.0, 0.002);
    s.bezierCurveTo(0.98, 0.006, 0.9, 0.007, 0.8, 0.007);
    s.bezierCurveTo(0.5, 0.009, 0.25, 0.012, 0, 0.006);
    s.closePath();
    const g = new THREE.ShapeGeometry(s, 10); g.rotateX(-Math.PI / 2);
    // twist: the leading edge raised near the root, flat at the tip
    const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, -z * 0.5 * (1 - x) ); }
    g.computeVertexNormals(); bladeGeo = g;
  }
  const g = bladeGeo.clone(); g.scale(len, 1, len * 1.9); return g;
}
// an elliptical tapered spar from a to b (local), r0 at a, r1 at b, flattened vertically
function spar(a, b, r0, r1, m) {
  const dir = new THREE.Vector3().subVectors(b, a), len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, 12, 1); g.scale(1, 1, 0.62);
  const o = new THREE.Mesh(g, m);
  o.position.copy(a).addScaledVector(dir, 0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return o;
}

export function buildDroneModel(o = {}) {
  const g = new THREE.Group(); g.name = 'kestrel';
  const shellHex = o.shell ?? 0x3a3e44, accentHex = o.accent ?? 0xff7a1a;
  // ---- the body
  const hull = mesh(fuselage(0.1, 0.235, 0.055, 0.55, 0.7), shellMat(shellHex)); g.add(hull);
  const belly = mesh(fuselage(0.092, 0.2, 0.018, 0.5, 0.7), darkMat(), 0, -0.03, 0.005); g.add(belly);
  // the top shell over the battery bay, its latch, cooling vents either side
  g.add(mesh(rbox(0.074, 0.016, 0.14, 0.007), shellMat(0x55595f), 0, 0.034, 0.025));
  g.add(mesh(rbox(0.03, 0.005, 0.012, 0.002), accentMat(accentHex), 0, 0.044, 0.092));
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) g.add(mesh(new THREE.BoxGeometry(0.003, 0.004, 0.022), darkMat(), s * 0.047, 0.012, -0.02 + k * 0.012));
  // the forward obstacle sensors (a pair of dark lenses in a glossy band), downward sensors, the rear pair
  g.add(mesh(rbox(0.06, 0.016, 0.01, 0.004), glass(), 0, 0.006, -0.116));
  for (const s of [-1, 1]) {
    const l = mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 12), lensCoat(), s * 0.02, 0.006, -0.121); l.rotation.x = Math.PI / 2; g.add(l);
    const d = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.003, 12), glass(), s * 0.018, -0.04, 0.03); g.add(d);
    const r = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.003, 10), glass(), s * 0.016, 0.004, 0.117); r.rotation.x = Math.PI / 2; g.add(r);
  }
  // ---- arms, motors, props (front-left and back-right spin clockwise)
  const props = [], blurs = [], tips = [];
  const ARMS = [
    { from: [-0.042, 0.004, -0.06], to: [-0.13, 0.018, -0.115], dir: 1 },   // front left
    { from: [0.042, 0.004, -0.06], to: [0.13, 0.018, -0.115], dir: -1 },    // front right
    { from: [0.04, -0.012, 0.075], to: [0.128, -0.006, 0.122], dir: 1 },    // rear right
    { from: [-0.04, -0.012, 0.075], to: [-0.128, -0.006, 0.122], dir: -1 }, // rear left
  ];
  const propR = 0.092;
  ARMS.forEach((A, i) => {
    const a = new THREE.Vector3(...A.from), b = new THREE.Vector3(...A.to);
    g.add(spar(a, b, 0.011, 0.0075, carbon()));
    // the motor pod: a stator can, the bell that spins, a shaft cap
    const pod = mesh(new THREE.CylinderGeometry(0.0145, 0.0165, 0.024, 20), gunmetal(), b.x, b.y + 0.004, b.z); g.add(pod);
    const bell = mesh(new THREE.CylinderGeometry(0.0135, 0.0145, 0.009, 20), metal(), b.x, b.y + 0.02, b.z); g.add(bell);
    g.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.006, 10), metal(), b.x, b.y + 0.027, b.z));
    // a front foot under the front motors; the rear legs fold down from the rear arms
    if (i < 2) g.add(mesh(rbox(0.008, 0.026, 0.012, 0.003), darkMat(), b.x * 0.92, b.y - 0.02, b.z * 0.95));
    else g.add(spar(new THREE.Vector3(b.x * 0.6, b.y - 0.004, b.z * 0.85), new THREE.Vector3(b.x * 0.62, -0.058, b.z * 0.95), 0.004, 0.003, darkMat()));
    // the prop: hub and two blades
    const p = new THREE.Group(); p.position.set(b.x, b.y + 0.03, b.z);
    p.add(mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.006, 14), darkMat()));
    for (const s of [0, Math.PI]) { const bl = new THREE.Mesh(blade(propR), propMat()); bl.rotation.y = s; bl.scale.z = A.dir; p.add(bl); }
    p.userData.dir = A.dir; g.add(p); props.push(p);
    const disc = mesh(new THREE.CircleGeometry(propR, 32), blurMat(), b.x, b.y + 0.031, b.z); disc.rotation.x = -Math.PI / 2; g.add(disc); blurs.push(disc);
    if (o.guards) { const ring = mesh(new THREE.TorusGeometry(propR + 0.008, 0.0028, 6, 40), gunmetal(), b.x, b.y + 0.03, b.z); ring.rotation.x = Math.PI / 2; g.add(ring); }
    tips.push(b);
  });
  // ---- the gimbal and camera under the nose
  g.add(mesh(rbox(0.036, 0.01, 0.016, 0.004), gunmetal(), 0, -0.03, -0.1));
  for (const s of [-1, 1]) g.add(mesh(rbox(0.005, 0.03, 0.012, 0.002), gunmetal(), s * 0.026, -0.045, -0.112));
  const head = new THREE.Group(); head.position.set(0, -0.056, -0.114); g.add(head);
  head.add(mesh(rbox(0.046, 0.036, 0.04, 0.012), shellMat(0x2a2d31)));
  const lens = mesh(new THREE.CylinderGeometry(0.0125, 0.0135, 0.012, 24), glass(), -0.006, 0, -0.022); lens.rotation.x = Math.PI / 2; head.add(lens);
  const ring = mesh(new THREE.TorusGeometry(0.0132, 0.0018, 8, 24), metal(), -0.006, 0, -0.028); head.add(ring);
  const coat = mesh(new THREE.CircleGeometry(0.009, 20), lensCoat(), -0.006, 0, -0.0285); coat.rotation.y = Math.PI; head.add(coat);
  head.add(mesh(rbox(0.012, 0.012, 0.006, 0.002), std('therm', 0x3a2a12, 0.12, 0.5), 0.015, 0, -0.022));
  // ---- the lights
  const red = ledMat('ledR', [5, 0.12, 0.08]), green = ledMat('ledG', [0.12, 5, 0.5]), white = ledMat('ledW', [5, 5, 5]);
  const navL = mesh(rbox(0.012, 0.006, 0.01, 0.003), red, tips[0].x - 0.004, tips[0].y - 0.01, tips[0].z - 0.012); g.add(navL);
  const navR = mesh(rbox(0.012, 0.006, 0.01, 0.003), green, tips[1].x + 0.004, tips[1].y - 0.01, tips[1].z - 0.012); g.add(navR);
  const strobeT = mesh(new THREE.SphereGeometry(0.005, 10, 8), white, 0, 0.045, 0.104); g.add(strobeT);
  const strobeB = mesh(new THREE.SphereGeometry(0.005, 10, 8), white, 0, -0.04, 0.09); g.add(strobeB);
  // (status LEDs on the rear arms, as the real ones have: steady while it's flying)
  const statusL = mesh(new THREE.BoxGeometry(0.006, 0.003, 0.008), red, tips[3].x * 0.7, tips[3].y - 0.004, tips[3].z * 0.8); g.add(statusL);
  const statusR = mesh(new THREE.BoxGeometry(0.006, 0.003, 0.008), green, tips[2].x * 0.7, tips[2].y - 0.004, tips[2].z * 0.8); g.add(statusR);
  const glows = o.leds ? { navL: halo(0xff3a2a), navR: halo(0x3aff6a), strobeT: halo(0xffffff), strobeB: halo(0xffffff) } : null;
  if (glows) { navL.add(glows.navL); navR.add(glows.navR); strobeT.add(glows.strobeT); strobeB.add(glows.strobeB); }
  g.traverse(m => { if (m.isMesh) { m.castShadow = m.material !== blurMat(); m.receiveShadow = false; } });

  // ---- animation
  let ang = 0;
  g.userData.spin = (motors, dt, on) => {
    const avg = on ? (motors[0] + motors[1] + motors[2] + motors[3]) / 4 : 0;
    ang += dt * (on ? 38 + avg * 46 : 0);
    props.forEach((p, i) => { p.rotation.y = ang * p.userData.dir + i * 0.7; });
    const k = on ? Math.min(1, 0.45 + avg) : 0;
    blurMat().opacity = k * 0.9; propMat().opacity = 1 - k * 0.88;
  };
  const _w = new THREE.Vector3();
  // t: seconds; darkness 0 day .. 1 night; camPos: where the camera is (the glows keep a few pixels across)
  g.userData.leds = (t, state, darkness = 0, camPos = null) => {
    const flying = state === 'flying', alive = state === 'flying' || state === 'landed';
    // navigation lights: in flight a slow on/off flash (0.6 s on, 0.4 off), on the ground steady and dim; crashed,
    // the red flashes fast
    const navOn = flying ? (t % 1) < 0.6 : alive;
    const crash = state === 'crashed' || state === 'ditched';
    navL.material = (navOn || (crash && Math.sin(t * 14) > 0)) ? red : ledOff();
    navR.material = navOn && !crash ? green : ledOff();
    statusL.material = alive ? red : ledOff(); statusR.material = alive ? green : ledOff();
    // the strobes: a double flash every 1.3 s, top and bottom alternating a beat apart
    const ph = t % 1.3, dbl = p => (p > 0 && p < 0.06) || (p > 0.14 && p < 0.2);
    const sT = flying && dbl(ph), sB = flying && dbl(ph - 0.55);
    strobeT.material = sT ? white : ledOff(); strobeB.material = sB ? white : ledOff();
    if (!glows) return;
    // the glows: world size grows with distance so they stay a dot of light far off; brighter in the dark
    let d = 3;
    if (camPos) { g.getWorldPosition(_w); d = _w.distanceTo(camPos); }
    const sc = (g.scale.x || 1), k = Math.max(0.12, d * 0.011) / sc, day = 0.35 + 0.65 * darkness;
    const set = (s, on, size) => { s.visible = on; if (on) { s.scale.setScalar(k * size); s.material.opacity = day; } };
    set(glows.navL, navL.material === red, 1); set(glows.navR, navR.material === green, 1);
    set(glows.strobeT, sT, 1.8); set(glows.strobeB, sB, 1.6);
  };
  g.userData.leds(0, o.leds ? 'landed' : 'packed');
  return g;
}

// the box it comes in, for the shop shelves: a printed carton
export function buildDroneBox() {
  const g = new THREE.Group();
  const card = std('card', 0xf2f2f0, 0.8, 0), band = std('band', 0x111418, 0.6, 0);
  g.add(mesh(new THREE.BoxGeometry(0.34, 0.12, 0.26), card, 0, 0.06, 0));
  g.add(mesh(new THREE.BoxGeometry(0.342, 0.05, 0.262), band, 0, 0.035, 0));
  g.add(mesh(new THREE.BoxGeometry(0.12, 0.002, 0.08), accentMat(0xff7a1a), -0.08, 0.121, 0.05));
  return g;
}
