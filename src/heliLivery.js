// (v1.6.8) The police helicopter's livery, on the same Meshy airframe as the air ambulance (heli.js).
//
// The model comes yellow over blue with a white flash: its paint. A texel is paint if it's that saturated yellow, that
// blue or that white; the glass, the skids, the panel lines, the rotor grey and the black trim aren't. In the shader the
// paint is laid over by position on the airframe (its own metres, nose along +x): a near-black navy all over, two rows
// of blue-and-yellow Battenburg checks down the cabin sides, and POLICE in white on both sides of the tail boom and
// big under the belly (read from the ground), kept as light or dark as the paint was, so the shading stays.
import * as THREE from 'three/webgpu';
import { vec2, vec3, vec4, float, materialColor, positionLocal, normalLocal, texture, mix, smoothstep, step, floor, mod, max, min, abs, dot, length, clamp } from 'three/tsl';
import { nodeCopy } from './craftPaint.js';

const C = h => { const c = new THREE.Color().setHex(h); return vec3(c.r, c.g, c.b); };
const NAVY = C(0x0c1120), BLUE = C(0x1747c4), YELLOW = C(0xf4e21a), WHITE = C(0xf4f6f8);
const LUM = vec3(0.2126, 0.7152, 0.0722);
// where the markings go (airframe metres)
export const LIVERY = {
  check: { s: 0.34, y0: 0.62, x0: -1.85, x1: 4.3 },          // the Battenburg: two rows of s-metre checks from y0
  boom: { x0: -4.45, x1: -1.95, y0: 1.98, y1: 2.42 },          // POLICE on the tail boom's sides
  belly: { x0: -1.4, x1: 3.6, z0: -0.62, z1: 0.62 },           // and under the belly
};

let _words = null;
function words() {
  if (_words) return _words;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const x = c.getContext('2d'); x.clearRect(0, 0, 1024, 256);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '900 214px "Arial Black", Arial, Helvetica, sans-serif';
  const w = x.measureText('POLICE').width; if (w > 980) x.font = `900 ${Math.floor(214 * 980 / w)}px "Arial Black", Arial, Helvetica, sans-serif`;
  x.fillText('POLICE', 512, 136);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true;
  return (_words = t);
}
// how much of a texel is the model's paint (yellow, blue or white), and how light it is against that paint
function paintOf(c) {
  const mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = mx.sub(mn).div(mx.add(1e-3));
  const yel = smoothstep(0.35, 0.55, sat).mul(smoothstep(0.06, 0.16, c.g)).mul(step(c.b, c.g.mul(0.45)));
  const blu = smoothstep(0.45, 0.65, sat).mul(step(max(c.r, c.g).mul(1.35), c.b)).mul(smoothstep(0.012, 0.03, c.b));
  const wht = smoothstep(0.2, 0.36, mn).mul(float(1).sub(smoothstep(0.3, 0.45, sat)));
  const w = max(yel, max(blu, wht)), l = dot(c, LUM);
  const ref = yel.mul(0.62).add(blu.mul(0.04)).add(wht.mul(0.78)).div(yel.add(blu).add(wht).add(1e-3));
  return { w, q: clamp(l.div(ref.max(1e-3)), 0.55, 1.15) };
}
// the airframe: the full livery by position
function bodyNode() {
  const base = materialColor, c = base.rgb, { w, q } = paintOf(c), p = positionLocal, n = normalLocal;
  const K = LIVERY.check, B = LIVERY.boom, U = LIVERY.belly;
  const side = smoothstep(0.3, 0.55, abs(n.z)), under = smoothstep(0.45, 0.7, n.y.negate());
  const inX = (v, a, b) => step(a, v).mul(step(v, b));
  // the checks
  const chk = mod(floor(p.x.div(K.s)).add(floor(p.y.sub(K.y0).div(K.s))), 2);
  const band = inX(p.y, K.y0, K.y0 + 2 * K.s).mul(inX(p.x, K.x0, K.x1)).mul(side);
  let col = mix(NAVY, mix(BLUE, YELLOW, chk), band);
  // POLICE down the tail boom (reading nose-first on both sides: the far side's u runs the other way)
  const uR = p.x.sub(B.x0).div(B.x1 - B.x0), uL = float(B.x1).sub(p.x).div(B.x1 - B.x0);
  const u = mix(uL, uR, step(0, n.z)), v = p.y.sub(B.y0).div(B.y1 - B.y0);
  const onBoom = inX(u, 0, 1).mul(inX(v, 0, 1)).mul(smoothstep(0.6, 0.8, abs(n.z)));
  const tw = texture(words(), vec2(u, v)).a.mul(onBoom);
  // and under the belly, nose to the right as you look up at it
  const ub = p.x.sub(U.x0).div(U.x1 - U.x0), vb = p.z.sub(U.z0).div(U.z1 - U.z0);
  const tb = texture(words(), vec2(ub, vb)).a.mul(inX(ub, 0, 1)).mul(inX(vb, 0, 1)).mul(under);
  col = mix(col, WHITE, max(tw, tb));
  return vec4(mix(c, col.mul(q), w), base.a);
}
// the rotors: navy hubs and blades, the yellow tips kept (a warning on the blades, police or not)
function rotorNode(tipR) {
  const base = materialColor, c = base.rgb, { w, q } = paintOf(c);
  const keep = tipR ? smoothstep(tipR - 0.05, tipR + 0.05, length(positionLocal.xz)) : float(0);
  return vec4(mix(c, NAVY.mul(q), w.mul(float(1).sub(keep))), base.a);
}
// paint a loaded (or cloned) heli.glb in police colours: its meshes get their own materials
export function liveryHeli(root) {
  root.traverse(o => {
    if (!o.isMesh || !o.material?.map) return;
    const m = nodeCopy(o.material), name = o.name || o.parent?.name || '';
    const isRotor = o.name === 'spin' || o.parent?.name === 'spin', isTail = o.name === 'tail' || o.parent?.name === 'tail';
    m.colorNode = isRotor ? rotorNode(4.65) : isTail ? rotorNode(0) : bodyNode();
    m.name = 'police_' + name; o.material = m;
  });
  return root;
}
