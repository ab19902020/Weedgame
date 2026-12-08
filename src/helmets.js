// (v1.4.8) Motorbike helmets, made to fit the rigs' heads (measured on Cal: 0.185 m across with his hair, 0.26 m chin
// to crown, 0.225 m front to back). The old ones were one sphere 0.32-0.34 m across, sat low and to the back of the head
// and turned only with the body: too big, and off. These are in the head's own frame, as it was modelled (riggedPeople
// helmetOn: x across, y up from the head bone, z the way the face looks), and turn with the head.
//
//  - road: a full-face helmet, the shell down to the chin, a smoked visor across the eyes, a neck roll, a stripe
//  - mx: a motocross helmet: a longer shell, the chin bar pushed out in a point, a peak over the eyes, goggles (a
//    mirrored lens in a black frame) on a strap round the back
// The shell and its paint are one mesh (vertex colours), the visor or lens another.
import { SphereGeometry, ConeGeometry, TorusGeometry, BufferAttribute, Color, Group, Mesh, MeshStandardMaterial, DoubleSide } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// shell, accent, trim
export const SCHEMES = [
  [0xf2f2ee, 0xc8202a, 0x16181c],   // white and red (Cal's)
  [0x15171b, 0x9be22a, 0x0c0d10],   // black and lime
  [0x1f4fb8, 0xf2f2ee, 0x101216],   // blue and white
  [0xf07a1a, 0x16181c, 0x0c0d10],   // orange and black
  [0xf3d21c, 0x16181c, 0x0c0d10],   // yellow and black
  [0x2b2f36, 0xd8dade, 0x0c0d10],   // gunmetal and silver
];
const C = new Color();
// a part in one colour, or painted vertex by vertex (paint(x, y, z) -> hex)
function part(g, paint) {
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    C.set(typeof paint === 'function' ? paint(p.getX(i), p.getY(i), p.getZ(i)) : paint);
    col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b;
  }
  g.setAttribute('color', new BufferAttribute(col, 3));
  return g;
}
// a band of a sphere round the front (phi: half its width either side of straight ahead; th0..th1 from the top)
function band(r, sx, sy, sz, cy, cz, half, th0, th1, segs = 24) {
  const g = new SphereGeometry(1, segs, 6, Math.PI / 2 - half, half * 2, th0, th1 - th0);
  g.scale(sx * r, sy * r, sz * r); g.translate(0, cy, cz);
  return g;
}

function road([shell, accent, trim]) {
  const cy = 0.125, cz = 0.03, sx = 0.128, sy = 0.142, sz = 0.152;
  const s = new SphereGeometry(1, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.8); s.scale(sx, sy, sz); s.translate(0, cy, cz);
  // a stripe over the top, front to back; the chin's vents dark
  part(s, (x, y, z) => Math.abs(x) < 0.022 && y > cy + 0.02 ? accent : y < 0.045 && z > 0.12 && Math.abs(x) < 0.03 ? trim : shell);
  // (round the opening at the bottom, which is narrower than the shell: sin(0.8 pi) of it)
  const rim = Math.sin(Math.PI * 0.8), roll = new TorusGeometry(1, 0.12, 6, 28); roll.rotateX(Math.PI / 2); roll.scale(sx * rim * 1.02, 0.1, sz * rim * 1.02); roll.translate(0, cy + sy * Math.cos(Math.PI * 0.8) + 0.004, cz);
  part(roll, trim);
  // the visor's seal: a dark frame round the opening
  const frame = band(1.012, sx, sy, sz, cy, cz, 1.02, Math.PI * 0.37, Math.PI * 0.575);
  part(frame, trim);
  const visor = band(1.03, sx, sy, sz, cy, cz, 0.95, Math.PI * 0.385, Math.PI * 0.56);
  return { shell: mergeGeometries([s, roll, frame]), lens: visor, lensMat: 'visor' };
}

function mx([shell, accent, trim]) {
  const cy = 0.128, cz = 0.025, sx = 0.125, sy = 0.14, sz = 0.155;
  const s = new SphereGeometry(1, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.74); s.scale(sx, sy, sz); s.translate(0, cy, cz);
  // the graphics: the accent down the sides and the back, a line over the top
  part(s, (x, y, z) => (y < cy - 0.005 && z < 0.09) || (Math.abs(x) < 0.018 && y > cy + 0.03) ? accent : shell);
  // the chin bar: a point out in front, below the goggles, its tip dark (the vent)
  // (a four-sided cone, wider than it's tall, grown out of the jaw of the shell and angled down: the mouth's vent at its tip)
  const base = new SphereGeometry(1, 18, 10); base.scale(0.084, 0.05, 0.06); base.translate(0, 0.048, 0.118);
  part(base, accent);
  const beak = new ConeGeometry(0.06, 0.085, 4, 1); beak.rotateY(Math.PI / 4); beak.rotateX(Math.PI / 2 + 0.5); beak.scale(1.3, 0.62, 1); beak.translate(0, 0.03, 0.163);
  beak.computeVertexNormals();
  part(beak, (x, y, z) => z > 0.19 ? trim : accent);
  // the peak: the shell's own curve over the forehead, its lower edge drawn out in front and turned up a little
  // (screwed on at the sides above the goggles, as they are)
  const peak = band(1.02, sx, sy, sz, cy, cz, 0.95, Math.PI * 0.24, Math.PI * 0.385, 20);
  { const p = peak.attributes.position; let top = -1, bot = 1; for (let i = 0; i < p.count; i++) { top = Math.max(top, p.getY(i)); bot = Math.min(bot, p.getY(i)); }
    // (out furthest in the middle, flush with the shell at its two ends, where it's screwed on)
    for (let i = 0; i < p.count; i++) { const t = (top - p.getY(i)) / (top - bot), side = Math.min(1, Math.abs(Math.atan2(p.getX(i) / sx, (p.getZ(i) - cz) / sz)) / 0.95), e = Math.min(1, Math.max(0, (1 - side) / 0.35)), f = t * t * e * e * (3 - 2 * e);   // (square in front)
      p.setZ(i, p.getZ(i) + f * 0.12); p.setY(i, p.getY(i) + f * 0.03); } }
  peak.computeVertexNormals();
  part(peak, (x) => Math.abs(x) < 0.012 ? shell : accent);
  // the goggles: a strap round the helmet, the frame across the eye port
  const strap = band(1.014, sx, sy, sz, cy, cz, Math.PI, Math.PI * 0.43, Math.PI * 0.515, 36);
  part(strap, trim);
  const frame = band(1.03, sx, sy, sz, cy, cz, 0.98, Math.PI * 0.39, Math.PI * 0.56);
  part(frame, trim);
  const lens = band(1.05, sx, sy, sz, cy, cz, 0.82, Math.PI * 0.405, Math.PI * 0.545);
  return { shell: mergeGeometries([s, base, beak, peak, strap, frame]), lens, lensMat: 'goggle' };
}

let MAT = null;
const cache = new Map();
export function makeHelmet(kind, scheme = 0) {
  MAT ||= {
    shell: new MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.05, side: DoubleSide }),   // (the peak's underside)
    visor: new MeshStandardMaterial({ color: 0x0b0e13, roughness: 0.06, metalness: 0.55 }),
    goggle: new MeshStandardMaterial({ color: 0xff8c2e, roughness: 0.1, metalness: 0.75, emissive: 0x2a1000 }),
  };
  const i = ((scheme % SCHEMES.length) + SCHEMES.length) % SCHEMES.length, key = kind + i;
  let G = cache.get(key);
  if (!G) { G = (kind === 'mx' ? mx : road)(SCHEMES[i]); cache.set(key, G); }
  const grp = new Group();
  const a = new Mesh(G.shell, MAT.shell), b = new Mesh(G.lens, MAT[G.lensMat]);
  a.castShadow = b.castShadow = true;
  grp.add(a, b);
  return grp;
}
