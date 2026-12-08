// (v1.5.0) The sights on the guns (www/weapons/optics.glb, tools/weapons/optics_blender.py): a mini red dot on the
// pistols' slides, a holographic sight on the SMGs, a micro red dot on the assault rifle and the pump shotgun, a 4x
// prism on the carbine, and on the sniper rifle a new 3-12x56 scope in place of the model's own (that part of the
// model is cut away when it loads, as are the iron sights an optic stands over).
//
// In first person each sight's glass is drawn by its own shader:
//   red dot, holo  the reticle is projected at infinity (it's where the direction you look through the glass lines up
//                  with the gun's bore), so it stays on the point of aim however the eye moves, and it's only seen
//                  through the window. It glows (HDR, so it blooms). The glass is a faint coated tint with the sky
//                  reflected in it.
//   prism, scope   the eyepiece shows the magnified view down the scope (the scene behind the glass, taken from the
//                  frame drawn so far, at the scope's magnification, the right way up), with its reticle on it.
//                  Away from the eye (at the hip, running) only a disc of it is bright and that disc slides about
//                  the glass as a real eyepiece's does; the coated glass shows the sky in it on top. At full aim the
//                  eyepiece is the sight picture, magnified, with the world round it (the sniper's then hands over to
//                  the full-screen scope).
// In third person, and on the other brothers' guns, the glass is plain coated glass (no screen sampling).
// Numbers for each sight (metres): H the height of its axis above its foot; lensZ where its eyepiece's glass is along
// the bore (+Z forward); er where the eye is behind that glass at full aim; mag what it magnifies, against the view at
// the hip (aimed, the view zooms a little, to fov, and the eyepiece makes up the rest: the scope's picture inside, the
// world round it, as in Battlefield; and the picture through it never shows the sight's own housing); fov the
// first-person field of view at full aim (none: the weapon's own); ads the time to bring it up (s).
import * as THREE from 'three/webgpu';
import {
  Fn, uniform, float, vec2, vec3, vec4, positionLocal, cameraPosition, modelWorldMatrix, modelWorldMatrixInverse,
  cameraProjectionMatrix, cameraViewMatrix, viewportSharedTexture, length, smoothstep, clamp, mix, abs, max, min,
  normalize, exp, fwidth, select, dot,
} from 'three/tsl';

export const OPTICS = {
  reddot: { H: 0.0155, lensZ: 0.0075, er: 0.25, mag: 1, reticle: 'dot', tint: [0.55, 0.75, 1.0] },
  holo: { H: 0.0385, lensZ: -0.007, er: 0.21, mag: 1, reticle: 'holo', tint: [0.6, 1.0, 0.85] },
  tube: { H: 0.034, lensZ: -0.0255, er: 0.17, mag: 1, reticle: 'dot', tint: [0.75, 0.6, 1.0] },
  acog: { H: 0.0335, lensZ: -0.0705, er: 0.07, mag: 4, reticle: 'chevron', fov: 42, ads: 0.27 },
  scope: { H: 0.0446, lensZ: -0.144, er: 0.085, mag: 4.8, reticle: 'duplex', ads: 0.36 },
};
// which gun carries which: at = the middle of the sight's foot on the gun's rail, in the gun model's own units
// (before its scale); strip = boxes of the model cut away (all three corners inside): [zMin, zMax, yMin]
export const GUN_OPTIC = {
  pistol: { o: 'reddot', at: [0, 0.0272, -0.012] },
  heavy: { o: 'reddot', at: [0, 0.0272, -0.004] },
  uzi: { o: 'holo', at: [0, 0.030, -0.008], strip: [[-0.062, -0.022, 0.032], [0.018, 0.064, 0.032]] },
  smg: { o: 'holo', at: [0, 0.030, -0.008], strip: [[-0.062, -0.022, 0.032], [0.018, 0.064, 0.032]] },
  shotgun: { o: 'tube', at: [0, 0.0215, 0.038] },
  ak: { o: 'tube', at: [0, 0.030, 0.066], strip: [[-0.078, -0.018, 0.032], [0.165, 0.236, 0.0235]] },
  carbine: { o: 'acog', at: [0, 0.030, 0.052], strip: [[-0.078, -0.018, 0.032], [0.165, 0.236, 0.0235]] },
  sniper: { o: 'scope', at: [0, 0.0222, -0.0165], strip: [[-0.137, 0.109, 0.0335]] },
};
// the first-person time to aim, by how the gun's held (an optic's own wins)
export const ADS_TIME = { pistol: 0.16, smg: 0.2, rifle: 0.24, knife: 0.2 };

// the sight picture in the gun's frame, for posing it at full aim (combat.js): the axis's height above the bore and
// how far along it the eyepiece is, in metres (the gun's scale applied)
export function sightOf(w) {
  const g = GUN_OPTIC[w?.key]; if (!g) return null;
  const o = OPTICS[g.o], sc = w.scale || 1;
  return { kind: g.o, o, axisY: g.at[1] * sc + o.H, lensZ: g.at[2] * sc + o.lensZ, er: o.er, fov: o.fov, ads: o.ads, mag: o.mag };
}

// shared by every first-person lens: the view's zoom now (tan(fov/2) / tan(base fov/2), 1 at the hip, less aimed),
// and how bright the reticles are (dimmer at night, so they don't flare)
export const LENS = { zoom: uniform(1), glow: uniform(1) };

// ---------------------------------------------------------------------------------------------------- reticles
// each takes m, the angle off the sight's axis in milliradians (x to the gun's left, y up), and gives [lit, dark]:
// the illuminated part (0..1) and the etched black lines (0..1). px: the size of a pixel in the same units
// fall(hi, lo, x): 1 below lo, 0 above hi, smooth between (smoothstep's edges kept in order: reversed ones aren't
// defined in every shading language)
const fall = (hi, lo, x) => float(1).sub(smoothstep(lo, hi, x));
const band = (x, w, px) => fall(w.add(px), max(w.sub(px), 0), abs(x));             // a line of half-width w along x = 0
const seg = (p, a, b, w, px) => {   // a line from a to b, half-width w
  const pa = p.sub(a), ba = b.sub(a), h = clamp(dot(pa, ba).div(dot(ba, ba)), 0, 1);
  return band(length(pa.sub(ba.mul(h))), w, px);
};
const between = (x, lo, hi) => smoothstep(lo - 0.4, lo + 0.4, x).mul(fall(hi + 0.4, hi - 0.4, x));
function reticle(kind, m, px) {
  const d = length(m), zero = float(0);
  if (kind === 'dot') return [band(d, float(2.8), px).add(exp(d.mul(d).div(-40)).mul(0.3)), zero];
  if (kind === 'holo') {
    const ax = abs(m.x), ay = abs(m.y), lw = float(0.85);
    const ticks = max(band(ax, lw, px).mul(between(ay, 16.6, 20.6)), band(ay, lw, px).mul(between(ax, 16.6, 20.6)));
    return [max(max(band(d, float(1.9), px), band(d.sub(16), lw, px)), ticks).add(exp(d.mul(d).div(-10)).mul(0.22)), zero];
  }
  const fine = max(px.mul(0.65), float(0.38));
  if (kind === 'chevron') {
    // a red chevron, its point on the aim, the bullet-drop stadia under it, a fine horizontal line out to the edges
    const p = vec2(abs(m.x), m.y);
    const chev = seg(p, vec2(0, 0), vec2(9, -9), float(1.5), px);
    const post = band(m.x, fine, px).mul(between(m.y, -74, -15.5));
    let st = zero;
    for (const [y, hw] of [[-24, 10], [-34, 8], [-44, 6.5], [-54, 5.2], [-64, 4.2]]) st = max(st, band(m.y.sub(y), fine, px).mul(fall(hw + 0.4, hw - 0.4, abs(m.x))));
    const hline = band(m.y, fine, px).mul(smoothstep(23, 26, abs(m.x)));
    return [chev, max(max(post, st), hline)];
  }
  // 'duplex': a fine crosshair with thick posts out from 60 mrad, mil dots along the fine part, a lit centre dot
  const ax = abs(m.x), ay = abs(m.y), thick = float(2.6);
  const lines = max(band(m.x, select(ay.greaterThan(60), thick, fine), px), band(m.y, select(ax.greaterThan(60), thick, fine), px));
  let dots = zero;
  for (const k of [10, 20, 30, 40, 50]) dots = max(dots, max(band(length(vec2(ax, ay.sub(k))), float(0.8), px), band(length(vec2(ax.sub(k), ay)), float(0.8), px)));
  return [band(d, float(0.55), px), max(lines, dots)];
}

// ---------------------------------------------------------------------------------------------------- materials
const glassCache = new Map();
// plain coated glass: dark, a little of the sky in it, the coating's tint at a glancing angle
export function glassMaterial(tint = [0.6, 0.7, 1.0], opacity = 0.9) {
  const k = tint.join() + opacity; if (glassCache.has(k)) return glassCache.get(k);
  const m = new THREE.MeshPhysicalNodeMaterial({ color: 0x050708, roughness: 0.06, metalness: 0, ior: 1.9, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  m.iridescence = 1; m.iridescenceIOR = 1.35; m.iridescenceThicknessRange = [260, 520];
  m.specularColor = new THREE.Color(...tint);
  glassCache.set(k, m); return m;
}

// the first-person eyepiece of a sight: c the middle of its glass and r its radius, in the lens mesh's own space
export function lensMaterial(kind, c, r) {
  const O = OPTICS[kind];
  const m = new THREE.MeshPhysicalNodeMaterial({ color: 0x000000, roughness: 0.05, metalness: 0, ior: 2.0, transparent: true, depthWrite: false });
  m.iridescence = 0.85; m.iridescenceIOR = 1.33; m.iridescenceThicknessRange = [280, 480];
  if (O.tint) m.specularColor = new THREE.Color(...O.tint);
  const C = vec3(c.x, c.y, c.z);
  const camL = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz;
  const glowK = LENS.glow;
  if (O.mag <= 1) {
    // a reflex sight: the reticle at infinity, through clear glass
    const v = positionLocal.sub(camL), q = v.xy.div(max(v.z, 1e-4)).mul(1000);       // (mrad off the bore's line)
    const px = fwidth(q.x).add(fwidth(q.y)).mul(0.5);
    const [lit] = reticle(O.reticle, q, px);
    const red = vec3(1.0, 0.03, 0.015);
    m.colorNode = vec3(...(O.tint || [0.6, 0.7, 1])).mul(0.04);
    m.emissiveNode = red.mul(lit.mul(1.7).mul(glowK));
    m.opacityNode = clamp(lit.add(0.06), 0, 1);
    return m;
  }
  // a magnifying sight: the scene down its line, its reticle, the disc of light the eye sees
  const u = positionLocal.xy.sub(C.xy).div(r);                                          // (on the glass, -1..1)
  const qEdge = r / O.er;                                                                // (the glass's edge, as seen from the eye at full aim)
  const magNow = max(float(O.mag).mul(LENS.zoom), 1);
  const wdir = u.mul(qEdge).div(magNow);
  const dW = normalize(modelWorldMatrix.mul(vec4(normalize(vec3(wdir, 1)), 0)).xyz);
  const clip = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(cameraPosition.add(dW.mul(400)), 1)));
  const ndc = clip.xy.div(max(clip.w, 1e-4));
  const suv = clamp(vec2(ndc.x.mul(0.5).add(0.5), ndc.y.mul(-0.5).add(0.5)), 0.001, 0.999);
  const scene = viewportSharedTexture(suv).rgb;
  // the exit pupil: the eye's offset from the axis slides the bright disc the other way; further back, it shrinks
  const eo = camL.xy.sub(C.xy).div(r), dz = max(C.z.sub(camL.z), 0.01), kk = clamp(float(O.er).div(dz), 0.12, 1.2);
  let ctr = eo.mul(kk).mul(-0.32); ctr = ctr.mul(min(float(1), float(0.55).div(max(length(ctr), 1e-4))));
  const rr = mix(float(0.6), float(1.02), clamp(kk.sub(0.3).div(0.62), 0, 1));
  const disc = fall(rr, rr.sub(0.28), length(u.sub(ctr)));
  const edge = fall(1.0, 0.9, length(u));                                         // (the dark ring inside the tube)
  const px = fwidth(u.x).add(fwidth(u.y)).mul(0.5).mul(qEdge * 1000);
  const [lit, dark] = reticle(O.reticle, u.mul(qEdge * 1000), px);
  const view = scene.mul(disc).mul(edge).mul(0.93).mul(float(1).sub(dark.mul(0.96)));
  const red = vec3(1.0, 0.04, 0.012);
  m.colorNode = vec3(0.004, 0.005, 0.006);
  m.emissiveNode = view.mul(float(1).sub(lit)).add(red.mul(lit.mul(1.9).mul(glowK)).mul(disc));
  m.opacityNode = float(1);
  return m;
}

// ---------------------------------------------------------------------------------------------------- fitting
const LENS_MATS = new WeakMap();
// a gun model as loaded (`m`: the glTF scene, in the model's units; `root` its scaled group): its iron sights or old
// scope cut away, its optic added, the lenses given their materials. Returns the lens meshes, for first person.
export function fitOptic(w, m, root, opticsScene) {
  const g = GUN_OPTIC[w.key]; if (!g || !opticsScene) return null;
  m.updateMatrixWorld(true);
  if (g.strip) {
    const inv = new THREE.Matrix4(), p = new THREE.Vector3();
    m.traverse(o => {
      if (!o.isMesh || !o.geometry.index) return;
      const pos = o.geometry.attributes.position, idx = o.geometry.index.array, keep = [];
      inv.copy(o.matrixWorld);
      const inBox = vi => { p.fromBufferAttribute(pos, vi).applyMatrix4(inv); return g.strip.some(([z0, z1, y0]) => p.z > z0 && p.z < z1 && p.y > y0); };
      for (let t = 0; t < idx.length; t += 3) if (!(inBox(idx[t]) && inBox(idx[t + 1]) && inBox(idx[t + 2]))) keep.push(idx[t], idx[t + 1], idx[t + 2]);
      if (keep.length < idx.length) { o.geometry = o.geometry.clone(); o.geometry.setIndex(keep); }
    });
  }
  const src = opticsScene.getObjectByName(g.o); if (!src) return null;
  const opt = src.clone(true); opt.name = 'optic';
  opt.position.set(g.at[0], g.at[1], g.at[2]); opt.rotation.set(0, 0, 0); opt.scale.setScalar(1 / (w.scale || 1));
  root.add(opt);
  const O = OPTICS[g.o], lenses = [];
  opt.traverse(o => {
    if (!o.isMesh) return;
    // (one side only: Blender marks them two-sided, and looking down a sight you'd see the inside of its tube)
    for (const mm of [].concat(o.material)) if (mm && mm.side !== THREE.FrontSide) { mm.side = THREE.FrontSide; mm.needsUpdate = true; }
    o.castShadow = !/_lens|_front/.test(o.name); o.receiveShadow = true; o.frustumCulled = false;
    if (o.name.endsWith('_front')) { o.material = glassMaterial(O.tint || [0.55, 0.6, 1.0], 1); return; }
    if (!o.name.endsWith('_lens')) return;
    o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, c = bb.getCenter(new THREE.Vector3());
    const r = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y) / 2;
    const pair = { plain: glassMaterial(O.tint || [0.6, 0.7, 1.0], O.mag > 1 ? 1 : 0.35), fp: lensMaterial(g.o, c, r) };
    LENS_MATS.set(o.geometry, pair);                    // (by geometry, which a gun's clones share: userData is copied as JSON)
    o.material = pair.plain; o.renderOrder = 20;
    lenses.push(o);
  });
  root.userData.optic = g.o;
  return lenses;
}
// first person or not: the active gun's eyepiece drawn with its shader (only then is the frame sampled for it)
export function lensMode(gun, fp) {
  if (!gun || gun.userData.lensFp === fp) return;
  gun.userData.lensFp = fp;
  gun.traverse(o => { const pr = o.isMesh && LENS_MATS.get(o.geometry); if (pr) o.material = fp ? pr.fp : pr.plain; });
}
