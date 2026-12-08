// (v1.7.2) The jet's exhaust, as a real one looks. It was two flat cones, orange round blue, that grew with the
// afterburner: a cartoon. Now:
//  - the nozzle's hot metal glows inside (dull red at idle, orange at full power, white-yellow with the reheat lit);
//  - at military power, a short, faint, heat-coloured exhaust: barely there in daylight, as a real dry jet's;
//  - with the afterburner lit, the plume: a white-hot core straight out of the nozzle going yellow, then orange, and
//    fading through red to nothing, with its shock diamonds (the bright knots down its middle where the supersonic
//    exhaust is squeezed and expanded again), soft at its edges like a volume of glowing gas (seen side on it's
//    brightest down the middle), flickering and lengthening with the thrust.
// One open cone per layer, an additive shader: nothing to sort, no textures. The cone's axis is along -x (the jet's
// back), its point at the nozzle's exit.
import * as THREE from 'three/webgpu';
import { uniform, uv, vec3, float, mix, smoothstep, sin, exp, abs, dot, normalView, positionViewDirection, pow, clamp, fract } from 'three/tsl';
import { U } from './env.js';

function cone(r0, r1, segs = 24, rings = 24) {
  // open cylinder, y 0 (nozzle, radius r0) .. 1 (tail, radius r1), turned to run along -x
  const g = new THREE.CylinderGeometry(r1, r0, 1, segs, rings, true);
  g.translate(0, 0.5, 0); g.rotateZ(Math.PI / 2);   // +y -> -x
  return g;
}

export function makePlume(r) {
  const uAB = uniform(0), uThr = uniform(0), uSeed = uniform(Math.random() * 10), uLen = uniform(1);
  const t = U.t.add(uSeed);
  // how much of the gas the eye looks through here: most down the middle, nothing at the silhouette's edge
  const through = (k) => pow(clamp(abs(dot(normalView, positionViewDirection)), 0, 1), float(k));
  const flick = sin(t.mul(53)).mul(0.5).add(sin(t.mul(31.7).add(1.3)).mul(0.5)).mul(0.06).add(0.97);
  const mk = (blend) => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: blend, side: THREE.DoubleSide, fog: false });

  // ---- the afterburner plume's outer flame: orange, wide, fading to red
  const outer = mk(THREE.AdditiveBlending);
  {
    const u = uv().y;   // 0 at the nozzle .. 1 at the tail
    const along = smoothstep(0, 0.05, u).mul(float(1).sub(smoothstep(0.12, 0.95, u)));
    const col = mix(mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.36, 0.1), smoothstep(0.05, 0.4, u)), vec3(0.55, 0.1, 0.04), smoothstep(0.4, 0.9, u));
    outer.colorNode = col.mul(along).mul(through(2.2)).mul(uAB).mul(flick).mul(0.55);
  }
  // ---- the core: white-hot to yellow, the shock diamonds bright on it
  const core = mk(THREE.AdditiveBlending);
  {
    const u = uv().y;
    const n = 7;   // diamonds down the plume's length (they fade further back: the first four or five show)
    const ph = fract(u.mul(n).sub(0.35)), diamond = exp(ph.sub(0.5).mul(ph.sub(0.5)).mul(-60)).mul(float(1).sub(smoothstep(0.08, 0.65, u)));
    const along = smoothstep(0, 0.03, u).mul(float(1).sub(smoothstep(0.1, 0.6, u)));
    // the hottest gas, straight out of the nozzle, has a violet-blue cast; then white-yellow, then orange
    const col = mix(mix(vec3(0.8, 0.75, 1.0), vec3(1.0, 0.93, 0.78), smoothstep(0.0, 0.12, u)), vec3(1.0, 0.66, 0.3), smoothstep(0.12, 0.5, u));
    const ab = col.mul(along.mul(0.3).add(diamond.mul(1.8))).mul(through(4)).mul(uAB);
    // dry (no reheat): a short, faint shimmer of hot gas, just its warmth
    const dry = vec3(1.0, 0.5, 0.22).mul(float(1).sub(smoothstep(0.0, 0.5, u))).mul(through(2.5)).mul(uThr.mul(0.12)).mul(float(1).sub(uAB));
    core.colorNode = ab.add(dry).mul(flick);
  }
  // ---- the nozzle's hot inside: a disc facing back, glowing with the power
  const hot = mk(THREE.AdditiveBlending);
  {
    const d = uv().sub(0.5).length().mul(2);   // 0 centre .. 1 rim
    const heat = uThr.mul(0.55).add(uAB.mul(0.9));
    const col = mix(mix(vec3(0.45, 0.06, 0.02), vec3(1.0, 0.45, 0.12), smoothstep(0.2, 0.7, heat)), vec3(1.0, 0.9, 0.7), smoothstep(0.9, 1.4, heat));
    hot.colorNode = col.mul(float(1).sub(smoothstep(0.3, 1.0, d)).mul(0.85)).mul(heat.min(1.3)).mul(flick);
  }
  const grp = new THREE.Group();
  const mOuter = new THREE.Mesh(cone(r * 0.92, r * 0.22), outer), mCore = new THREE.Mesh(cone(r * 0.55, r * 0.06), core);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 28).rotateY(-Math.PI / 2), hot);   // facing -x
  for (const m of [mOuter, mCore, disc]) { m.frustumCulled = false; m.renderOrder = 6; m.castShadow = m.receiveShadow = false; grp.add(m); }
  mOuter.renderOrder = 7;
  return {
    grp, uAB, uThr,
    // the reheat (0..1), the throttle (0..1), and the flame's length in metres
    set(ab, thr, rpm) {
      uAB.value = ab; uThr.value = thr * rpm;
      const len = 1 + thr + ab * 5.5;   // (a reheat plume ~6-7 m, as a fighter's in daylight)
      mOuter.scale.set(len, 1 + ab * 0.12, 1 + ab * 0.12); mCore.scale.set(len * 0.92, 1, 1);
      mOuter.visible = ab > 0.01; mCore.visible = ab > 0.01 || thr * rpm > 0.05; disc.visible = rpm > 0.1;
    },
    off() { mOuter.visible = mCore.visible = disc.visible = false; },
  };
}
