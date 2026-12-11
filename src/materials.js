// TSL materials for the streamed world. All weather response (wetness, puddles, shelter,
// cloud shadows, night light pools, wet reflections) flows from the shared uniforms in env.js.
import { swashPhase, swashSize, swashWetTo } from './seaSwash.js';
import * as THREE from 'three/webgpu';
import {
  Fn, float, vec2, vec3, vec4, atan, attribute, positionWorld, positionLocal, normalWorld, normalWorldGeometry, cameraPosition, texture, uv,
  mix, smoothstep, step, clamp, fract, floor, abs, max, min, pow, exp, sin, cos, dot, normalize, length, reflect, select,
  If, Loop, fwidth, int, cross, dFdx, dFdy, uniform, screenCoordinate, interleavedGradientNoise,
} from 'three/tsl';
import { U, noiseTex, coverTex, aoTex, COVER_N, lightTex, LIGHT_N, LIGHT_RES, atlasTex, ATLAS_N, cloudShadow, skyColor, lightPos, lightCol, NL, NF, NH, NG } from './env.js';
import { L, sAlbedo, sDetail, sAlbedoAT, perturb, perturbW, groundUV, worldToView, albedoTex } from './surfaces.js';
import { BRAND_N, paletteBytes } from './brands.js';
import { caustic } from './caustics.js';
export const markFar = uniform(1e5);
export const propFar = uniform(1e5);
// branch-free select: plain select() compiles to if/else blocks, which breaks texture sampling
// (WGSL uniformity) and leaks block-scoped vars (GLSL). Both sides are cheap or already computed.
const sel = (c, a, b) => select(c, a, b).uniformFlow().toVar();   // own variable: GLSL emits the ternary unparenthesised

const brandTex = new THREE.DataTexture(paletteBytes(), BRAND_N, 1);
brandTex.magFilter = THREE.NearestFilter;
brandTex.minFilter = THREE.NearestFilter;
brandTex.wrapS = THREE.ClampToEdgeWrapping;
brandTex.wrapT = THREE.ClampToEdgeWrapping;
brandTex.colorSpace = THREE.NoColorSpace;
brandTex.needsUpdate = true;

const h1 = Fn(([x]) => fract(sin(x.mul(12.9898)).mul(43758.5453)));
const h3 = Fn(([v]) => fract(sin(dot(v, vec3(12.9898, 78.233, 37.719))).mul(43758.5453)));
const nz = (p, scale) => texture(noiseTex, p.mul(scale));

// (v1.2) holes cars have knocked through walls (buildingDamage.js; the outline is breachShape.js's, sum for sum):
// x 1 inside a hole (or the doorway it took), y how far outside the nearest hole's broken edge (m), z how close to
// one (1 within a car's width of it, for the windows it cracked)
// (v1.2.2) w: soot round a hole a rocket blew (C.w: 0 / 1 a car's, 2 a blast's round hole up the wall, 3 one to the ground)
// Mirror jagTop and blastR in breachShape.js for both the rim and the brick cutout.
const lintelProfile = (q, s) => sel(s.lessThan(1/3), float(1).sub(min(q.mul(q), 1.4).mul(0.24)),
  sel(s.lessThan(2/3), clamp(q, -1, 1).mul(0.19).add(0.91), sel(abs(q).lessThan(0.42), float(0.76), float(0.99))));
const blastRadius = (th, s) => {
  const lobes = sel(s.lessThan(1/3), float(2), sel(s.lessThan(2/3), float(3), float(4)));
  return cos(th.mul(lobes).add(s.mul(8))).mul(0.19).add(sin(th.mul(11).add(s.mul(90))).mul(0.065)).add(0.97);
};
const breachAt = p => Fn(() => {
  const hole = float(0).toVar(), rim = float(9).toVar(), near = float(0).toVar(), soot = float(0).toVar();
  If(U.bdN.greaterThan(0.5), () => {
    for (let i = 0; i < 4; i++) {
      const A = U.bdA[i], B = U.bdB[i], C = U.bdC[i];
      const d = p.sub(A.xyz), al = d.x.mul(B.y).sub(d.z.mul(B.x)), ac = d.x.mul(B.x).add(d.z.mul(B.y)), vy = d.y;
      const s = B.w, hw = A.w, hh = B.z, side = step(0, al).mul(2).sub(1);
      const hwJ = hw.mul(sin(vy.mul(5.1).add(s.mul(40)).add(side.mul(2.1))).mul(0.12).add(sin(vy.mul(13.7).add(s.mul(90)).add(side.mul(1.3))).mul(0.06)).add(1));
      const q = al.div(max(hw, 0.1));
      const top = hh.mul(sin(al.mul(4.3).add(s.mul(17))).mul(0.08).add(sin(al.mul(11.9).add(s.mul(53))).mul(0.05)).add(1)).mul(lintelProfile(q, s));
      const plane = step(-0.5, ac).mul(step(ac, 0.9)).mul(step(0.01, hw));
      const inD = step(0.01, C.y).mul(step(abs(al.sub(C.x)), C.y)).mul(step(-0.2, vy)).mul(step(vy, C.z));
      // a blast's round hole (breachShape.js blastR)
      const isE = step(1.5, C.w).mul(step(C.w, 2.5)), isB = step(1.5, C.w), hh2 = max(hh.mul(0.5), 0.1);
      const ex = al.div(max(hw, 0.1)), ey = vy.sub(hh2).div(hh2), r = length(vec2(ex, ey)), th = atan(ey, ex);
      const rJ = blastRadius(th, s);
      const rimA = max(abs(al).sub(hwJ), vy.sub(top)), rimE = r.sub(rJ).mul(min(hw, hh2));
      const rimV = mix(rimA, rimE, isE);
      // (v1.2.9) a blast's hole is decided brick by brick (breachShape.js brickCell / cellHash / blastIn): the same
      // outline, tested at the middle of the brick the point is in, give or take that brick's own luck
      const cR = floor(vy.div(0.075)), stg = cR.sub(floor(cR.mul(0.5)).mul(2)).mul(0.1125), kB = floor(al.add(stg).div(0.225));
      const alQ = mix(al, kB.add(0.5).mul(0.225).sub(stg), isB), vyQ = mix(vy, cR.add(0.5).mul(0.075), isB);
      const J = isB.mul(fract(sin(kB.mul(1.731).add(cR.mul(3.117)).add(s.mul(13.37))).mul(137.53)).sub(0.5).mul(0.22));
      const sideQ = step(0, alQ).mul(2).sub(1);
      const hwQ = hw.mul(sin(vyQ.mul(5.1).add(s.mul(40)).add(sideQ.mul(2.1))).mul(0.12).add(sin(vyQ.mul(13.7).add(s.mul(90)).add(sideQ.mul(1.3))).mul(0.06)).add(1));
      const qQ = alQ.div(max(hw, 0.1));
      const topQ = hh.mul(sin(alQ.mul(4.3).add(s.mul(17))).mul(0.08).add(sin(alQ.mul(11.9).add(s.mul(53))).mul(0.05)).add(1)).mul(lintelProfile(qQ, s));
      const inJ = step(abs(alQ), hwQ.mul(J.add(1))).mul(step(vyQ, topQ.mul(J.mul(0.5).add(1)))).mul(step(-0.6, vyQ));
      const exQ = alQ.div(max(hw, 0.1)), eyQ = vyQ.sub(hh2).div(hh2), thQ = atan(eyQ, exQ);
      const rQ = blastRadius(thQ, s);
      const inA = max(inJ, inD);
      hole.assign(max(hole, max(mix(inA, step(length(vec2(exQ, eyQ)), rQ.add(J)), isE), inD).mul(plane)));
      rim.assign(min(rim, rimV.mul(plane).add(float(1).sub(plane).mul(9))));
      near.assign(max(near, plane.mul(float(1).sub(smoothstep(hw.add(0.8), hw.add(2.6).add(isB.mul(4.5)), length(vec2(al, vy.sub(hh.mul(0.5)))))))));
      // (soot reaching further up the wall above it than out to the sides: the smoke and the flame went up)
      soot.assign(max(soot, isB.mul(plane).mul(float(1).sub(smoothstep(0.0, hw.mul(0.5).add(1.1).add(max(vy.sub(hh.mul(0.6)), 0).mul(0.7)), rimV)))));
    }
  });
  return vec4(hole, rim, near, soot);
})();

// --- shared surface helpers ------------------------------------------------------------
export const viewDir = () => normalize(cameraPosition.sub(positionWorld));
// sheltered: 1 when a canopy / roof covers this point
export const shelter = Fn(([p]) => {
  const c = texture(coverTex, p.xz.sub(U.coverOrigin).div(COVER_N)).r;
  return step(p.y.add(0.4), c);
});
// (v1.0) contact AO at a point (contactAO.js, baked from the shelter raster): 1 in the open, down to about 0.4 at
// the foot of a wall, in a narrow alley or under a canopy. Used as aoNode: it darkens the sky's light only.
export const contactAO = Fn(([p]) => texture(aoTex, p.xz.sub(U.coverOrigin).div(COVER_N)).r);
// snow lying (weather.js snowCover): it settles on whatever faces the sky, first in patches, then a full white
// sheet; it thaws in patches too. hold: how readily a surface keeps it (roads are churned to slush by traffic)
export const SNOW = vec3(0.84, 0.86, 0.9);
// (behind a branch on the uniform: with no snow lying, which is nearly always, the noise lookups are skipped)
const snowFn = Fn(([n, p, hold]) => {
  const out = float(0).toVar();
  If(U.snowCover.greaterThan(0.002), () => {
    const up = smoothstep(0.42, 0.82, n.y);
    const patch = nz(p.xz, 1 / 4.3).r.mul(0.65).add(nz(p.xz, 1 / 0.7).g.mul(0.35));
    out.assign(smoothstep(patch.sub(0.12), patch.add(0.06), U.snowCover.mul(1.3).mul(hold).sub(0.15)).mul(up));
  });
  return out;
});
// (give it the mesh's own normal, normalWorldGeometry, in a material that sets a normalNode: normalWorld there is the
// perturbed normal being built from it, and reading it from the colour or roughness stage read it before it was
// worked out: zero, normalised to NaN, and the terrain, roads, pavements and markings all drew black in v0.60.0)
export const snowOn = (n, p, hold = 1) => snowFn(n, p, float(hold));
// light pools from street lamps & shops (night)
export const lightPool = Fn(([p]) => {
  const q = p.xz.sub(U.lightOrigin).div(LIGHT_N * LIGHT_RES);
  const inside = step(0.0, q.x).mul(step(q.x, 1.0)).mul(step(0.0, q.y)).mul(step(q.y, 1.0));
  // Keep the lit area anchored in world space; the raster can move in 48 m steps.
  const fade = float(1).sub(smoothstep(98,140,length(p.xz.sub(cameraPosition.xz))));
  const pool = texture(lightTex, q).rgb.mul(U.night).mul(inside).mul(fade).mul(2.2);
  // firelight: a burning car or house, an explosion's flash (fireFx.js; skipped while nothing's alight)
  const fire = vec3(0).toVar();
  If(U.fireN.greaterThan(0.5), () => {
    for (let i = 0; i < NF; i++) {
      const Lf = U['fireL' + i], Cf = U['fireC' + i];
      const f = max(float(1).sub(length(p.sub(Lf.xyz)).div(Lf.w.max(0.1))), 0);
      fire.addAssign(Cf.xyz.mul(f.mul(f)));
    }
  });
  // headlights (carLights.js): each car's pair of lamps throws a dipped beam, a broad fan of light on the road ahead
  // with its hot spot 10-25 m out and a sharp cut-off just below level (higher on the nearside, the UK kick-up), so
  // it lights the road and the kerbs and stops short of dazzling; on full beam the cut-off lifts and it reaches far
  // down the road. Two lobes, one per lamp, so close in you see both pools.
  const head = vec3(0).toVar();
  If(U.hlN.greaterThan(0.5), () => {
    for (let i = 0; i < NH; i++) {
      const P = U['hlP' + i], F = U['hlF' + i], C = U['hlC' + i];
      const d = p.sub(P.xyz), fwd = vec2(F.x, F.z);
      const along = dot(d.xz, fwd), lat = dot(d.xz, vec2(fwd.y.negate(), fwd.x));   // (metres ahead, metres to the right)
      const ahead = along.max(0.6), full = F.w;
      const a1 = abs(lat.sub(P.w)).div(ahead), a2 = abs(lat.add(P.w)).div(ahead), side = lat.div(ahead);
      const fan = (a) => float(1).sub(smoothstep(mix(float(0.05), float(0.03), full), mix(float(0.4), float(0.28), full), a));
      const lobes = fan(a1).add(fan(a2)).min(1.25);
      const v = d.y.div(ahead);   // (how far above or below level, as seen from the lamps)
      const cut = mix(float(-0.012).add(smoothstep(0.02, 0.25, side.negate()).mul(0.022)), float(0.05), full);
      const vert = float(1).sub(smoothstep(cut.sub(0.008), cut.add(0.008), v)).mul(smoothstep(-1.6, -0.05, v).mul(0.75).add(0.25));
      const reach = C.w, dist = length(d);
      const fall = smoothstep(1.0, 9.0, along).mul(float(1).div(float(1).add(dist.div(mix(float(17), float(32), full)).pow(2)))).mul(float(1).sub(smoothstep(reach.mul(0.55), reach, dist)));
      head.addAssign(C.xyz.mul(lobes.mul(vert).mul(fall)).mul(step(0.0, along)));
    }
  });
  // underglow neon (vehicles.js): an oval of coloured light on whatever's under and round the car, brightest in the
  // middle, falling off softly past the sills; only on surfaces from a little below the car up to its sills
  const neon = vec3(0).toVar();
  If(U.ngN.greaterThan(0.5), () => {
    for (let i = 0; i < NG; i++) {
      const P = U['ngP' + i], S = U['ngS' + i], C = U['ngC' + i];
      const d = p.sub(P.xyz), f = vec2(cos(P.w), sin(P.w));
      const along = dot(d.xz, f), lat = dot(d.xz, vec2(f.y.negate(), f.x));
      const r = length(vec2(along.div(S.x), lat.div(S.y)));
      const core = float(1).sub(smoothstep(0.2, 1.0, r));
      const vert = smoothstep(-1.5, -0.5, d.y).mul(float(1).sub(smoothstep(0.12, 0.45, d.y)));
      neon.addAssign(C.xyz.mul(core.mul(core).add(core.mul(0.35))).mul(vert));
    }
  });
  // (v1.7.11) the police helicopter's searchlight: a round pool where its cone meets the surface, bright and even in
  // the middle with a soft rim, stretched where it falls across a slope or up a wall the way a real beam is
  const heli = vec3(0).toVar();
  If(U.hsP.w.greaterThan(0.001), () => {
    const d = p.sub(U.hsP.xyz), c = dot(normalize(d), U.hsD.xyz), cw = U.hsD.w;
    const rim = smoothstep(cw, cw.add(float(1).sub(cw).mul(0.5)), c);
    heli.assign(U.hsC.xyz.mul(rim.mul(rim).mul(0.8).add(rim.mul(0.2))).mul(U.hsP.w));
  });
  return pool.add(fire).add(head).add(neon).add(heli);
});
// wet reflection: fresnel-weighted sky + vertical light streaks from nearby lamps/vehicles
export const skyReflection = Fn(([p, n, amount]) => {
  const v = viewDir();
  const r = reflect(v.negate(), n);
  const fres = pow(float(1).sub(max(dot(n, v), 0)), 4).mul(0.85).add(0.05);
  // what a window sees near the horizon is the buildings and trees across the street, not open sky
  const horizon = smoothstep(-0.05, 0.4, r.y).mul(0.62).add(0.38);
  return skyColor(r).mul(fres).mul(horizon).mul(amount).mul(float(1).sub(U.night.mul(0.75))).mul(float(1).sub(U.ibl.mul(0.8)));
});
export const wetReflection = Fn(([p, n, amount, sharp]) => {
  const v = viewDir();
  const r = reflect(v.negate(), n);
  const fres = pow(float(1).sub(max(dot(n, v), 0)), 4).mul(0.82).add(0.04);
  const sky = skyColor(r).mul(fres).mul(amount).mul(float(1).sub(U.night.mul(0.75))).mul(float(1).sub(U.ibl.mul(0.8)));
  const acc = vec3(0).toVar();
  If(amount.greaterThan(0.06).and(U.wetLightN.greaterThan(0.5)), () => {
    const rh = normalize(r.xz.add(vec2(1e-5, 0)));
    const count = int(U.wetLightN);
    Loop(count, ({ i }) => {
      const L = lightPos.element(i), C = lightCol.element(i);
      const d = L.xyz.sub(p);
      const dist = length(d).max(0.01);
      const ld = d.div(dist);
      const hx = dot(rh, normalize(ld.xz.add(vec2(1e-5, 0))));
      const dy = r.y.sub(ld.y);
      const streak = pow(max(hx, 0), mix(float(220), float(1800), sharp)).mul(exp(dy.mul(dy).mul(-16)));
      acc.addAssign(C.rgb.mul(L.w).mul(streak).div(dist.mul(dist).mul(0.008).add(1)));
    });
  });
  // Restrained Fresnel-weighted streaks: realistic wet-asphalt sheen without neon glare flooding the ground
  const streaks = acc.mul(amount).mul(fres.mul(0.95).add(0.02));
  return sky.add(streaks.div(streaks.add(1)).mul(0.75));
});

function std(opts = {}) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0, ...opts });
  return m;
}

// --- terrain --------------------------------------------------------------------------
const PAL = [ // landcover class -> tint (brighter, vibrant sunlit coastal summer palette)
  [0.44, 0.58, 0.27], [0.24, 0.25, 0.26], [0.64, 0.63, 0.60], [0.46, 0.42, 0.38], [0.06, 0.22, 0.30], [0.28, 0.38, 0.18],
  [0.68, 0.64, 0.38], [0.42, 0.64, 0.26], [0.30, 0.31, 0.32], [0.48, 0.44, 0.39], [0.54, 0.50, 0.44], [0.40, 0.60, 0.25],
  [0.66, 0.59, 0.50], [0.34, 0.64, 0.23], [0.48, 0.54, 0.28], [0.38, 0.48, 0.24], [0.42, 0.58, 0.29], [0.58, 0.57, 0.55],
  [0.58, 0.53, 0.46], [0.92, 0.84, 0.62], [0.48,0.46,0.42], [0.60,0.58,0.54]];
const palData = new Uint8Array(32 * 4);
PAL.forEach((c, i) => { palData[i * 4] = c[0] * 255; palData[i * 4 + 1] = c[1] * 255; palData[i * 4 + 2] = c[2] * 255; palData[i * 4 + 3] = 255; });
export const palTex = new THREE.DataTexture(palData, 32, 1, THREE.RGBAFormat);
palTex.magFilter = palTex.minFilter = THREE.NearestFilter; palTex.colorSpace = THREE.SRGBColorSpace; palTex.needsUpdate = true;
// landcover class -> surface layer
// classes (build_world.py LC): 0 grass 1 road 2 pavement 3 building 4 water 5 wood 6 farm 7 park 8 parking
// 9 rail 10 path 11 garden 12 plaza 13 pitch 14 allotment 15 scrub 16 cemetery 17 hard 18 brownfield 19 sand
// (3, the 2 m cells round a building's walls: paving, like the pavement beside it; 10, paths: tarmac)
const LAYER_OF = [L.grass, L.asphalt, L.flags, L.flags, L.soil, L.forest, L.soil, L.grass, L.asphalt, L.gravel,
  L.asphalt, L.grass, L.blocks, L.grass, L.soil, L.forest, L.grass, L.asphalt, L.soil, L.gravel];
const classLayer = (c) => {
  let n = sel(c.greaterThan(19.5),int(L.gravel),int(LAYER_OF[19]));
  for (let i = 18; i >= 0; i--) n = sel(c.lessThan(i + 0.5), int(LAYER_OF[i]), n);
  return n;
};
const luma = (c) => dot(c, vec3(0.2126, 0.7152, 0.0722));

// inside a building (U.in*): true where the world's own surfaces should go (within the footprint, above its floor)
// (v1.6.8) and within Sonning House's fence (U.es*, sonning.js), at any height: the estate's own ground is there
const estateIn = (p, R) => step(R.x, p.x).mul(step(p.x, R.z)).mul(step(R.y, p.z)).mul(step(p.z, R.w));
const indoorCut = p => { const d = p.xz.sub(U.inO), lx = dot(d, U.inX), ly = dot(d, U.inY);
  const es = U.esOn.mul(max(estateIn(p, U.esA), estateIn(p, U.esB)));
  return max(U.inOn.mul(step(0.08, lx)).mul(step(lx, U.inWD.x.sub(0.08))).mul(step(0.08, ly)).mul(step(ly, U.inWD.y.sub(0.08))).mul(step(U.inWD.z.sub(0.3), p.y)), es).lessThan(0.5); };
// (v1.5.5) inside a flattened building (U.rz*, wreckage.js): true where the building still stands
const razeCut = p => {
  let k = float(0);
  for (let i = 0; i < 2; i++) {
    const A = U.rzA[i], B = U.rzB[i], d = p.xz.sub(A.xy), lx = dot(d, A.zw), lz = dot(d, vec2(A.w.negate(), A.z));
    k = max(k, B.w.mul(step(abs(lx), B.x)).mul(step(abs(lz), B.y)).mul(step(p.y, B.z)));
  }
  return k.lessThan(0.5);
};
export function terrainMaterial() {
  const m = std();
  m.maskNode = indoorCut(positionWorld);
  const slot = attribute('aslot', 'vec2');
  const p = positionWorld;
  const cls = Fn(([off]) => {
    // (clamped to the tile's own 128 x 128 block: the jittered look-up near a tile's edge used to read the next
    // atlas slot, another tile's land cover, drawing dashed seams of grass along tile borders across beaches)
    const t = slot.mul(128).add(clamp(positionLocal.xz.add(off).div(2), 0.5, 127.5)).div(ATLAS_N);
    return texture(atlasTex, t).r.mul(255);
  });
  const hardOf = c => step(0.5, c).mul(step(c, 3.5)).add(step(7.5, c).mul(step(c, 10.5))).add(step(11.5, c).mul(step(c, 12.5))).add(step(16.5, c).mul(step(c, 17.5))).min(1);
  const q = positionLocal.xz.div(2).sub(0.5), qi = floor(q), qf = fract(q);
  const corner = (dx, dz) => texture(atlasTex, slot.mul(128).add(clamp(qi.add(vec2(dx, dz)), 0, 127)).add(0.5).div(ATLAS_N)).r.mul(255);
  const k00 = corner(0, 0), k10 = corner(1, 0), k01 = corner(0, 1), k11 = corner(1, 1);
  const h00 = hardOf(k00), h10 = hardOf(k10), h01 = hardOf(k01), h11 = hardOf(k11);
  const hb = mix(mix(h00, h10, qf.x), mix(h01, h11, qf.x), qf.y);
  const hardG = step(nz(p.xz, 1 / 3.1).r.sub(0.5).mul(0.14).add(0.5), hb);
  const jit = nz(p.xz, 1 / 5.3).rg.sub(0.5).mul(mix(float(2.4), float(0.45), hardG));
  const palC = Fn(([c]) => texture(palTex, vec2(c.add(0.5).div(32), 0.5)).rgb);
  const cj = cls(jit);
  const sc = (h, w) => w.add(0.01).mul(float(1).sub(abs(h.sub(hardG))));
  const s00 = sc(h00, float(1).sub(qf.x).mul(float(1).sub(qf.y))), s10 = sc(h10, qf.x.mul(float(1).sub(qf.y)));
  const s01 = sc(h01, float(1).sub(qf.x).mul(qf.y)), s11 = sc(h11, qf.x.mul(qf.y));
  const b1 = sel(s10.greaterThan(s00), k10, k00), m1 = max(s00, s10), b2 = sel(s11.greaterThan(s01), k11, k01), m2 = max(s01, s11);
  const c0 = sel(abs(hardOf(cj).sub(hardG)).lessThan(0.5), cj, sel(m2.greaterThan(m1), b2, b1));
  const tintRaw = palC(c0).mul(0.5).add(palC(cls(jit.add(vec2(1.6, 0)))).mul(0.25)).add(palC(cls(jit.add(vec2(0, -1.6)))).mul(0.25));
  const isWater = step(3.5, c0).mul(step(c0, 4.5));
  const isSand = step(18.5, c0).mul(step(c0,19.5));
  const isShingle = step(19.5,c0).mul(step(c0,20.5));
  const isCliff = step(20.5, c0).mul(step(c0,21.5));
  const layer = classLayer(c0);
  const greenish = step(c0, 0.5).add(step(6.5, c0).mul(step(c0, 7.5))).add(step(10.5, c0).mul(step(c0, 11.5))).add(step(12.5, c0).mul(step(c0, 16.5))).min(1);
  const uvm = groundUV(p);
  const big = nz(p.xz, 1 / 41).a;
  const tex = sAlbedoAT(layer, uvm, smoothstep(0.35, 0.65, nz(p.xz, 1 / 13).g));
  const tint = mix(vec3(1), clamp(tintRaw.div(vec3(0.44, 0.56, 0.28)), 0.6, 1.65), greenish.mul(0.6));
  const stripes = step(6.5, c0).mul(step(c0, 7.5)).add(step(12.5, c0).mul(step(c0, 13.5))).mul(step(0.5, fract(p.x.mul(0.08).add(p.z.mul(0.02)))).mul(0.06));
  const rows = step(5.5, c0).mul(step(c0, 6.5)).mul(sin(p.x.mul(2.2).add(p.z.mul(0.6))).mul(0.07));
  // lush sunlit meadow & lawn green
  const isLawn = step(c0, 0.5).add(step(6.5, c0).mul(step(c0, 7.5))).add(step(10.5, c0).mul(step(c0, 11.5))).add(step(12.5, c0).mul(step(c0, 13.5))).add(step(15.5, c0).mul(step(c0, 16.5))).min(1);
  // Sun-bleached patches change hue as well as brightness. Reuse the large
  // terrain pattern and let wet grass retain a cooler, deeper green.
  const meadow = nz(p.xz, 1 / 6.1).r;
  const straw = smoothstep(.39,.76,big.mul(.55).add(meadow.mul(.45))).mul(float(1).sub(U.wet.mul(.7)));
  const lawn = vec3(luma(tex)).mul(mix(vec3(.425,.96,.32),vec3(.89,1.09,.36),straw)).mul(tint).mul(meadow.mul(.28).add(.86));
  let base = mix(tex.mul(tint), lawn, isLawn.mul(0.82));
  // warm sunlit golden coastal beach sand & weathered limestone cliff rock
  const sandTone = mix(vec3(0.68, 0.57, 0.39), vec3(0.94, 0.85, 0.66), meadow).mul(luma(tex).mul(0.45).add(0.72));
  const strata=sin(p.y.mul(3.4).add(nz(p.xz,1/19).g.mul(2.6))).mul(.5).add(.5);
  const cliffTone=mix(vec3(.30,.31,.29),vec3(.64,.62,.56),nz(p.xz,1/5.5).g).mul(mix(float(.72),float(1.12),smoothstep(.14,.8,strata))).mul(luma(tex).mul(.35).add(.78));
  // (v1.4.9) the sand wet as far as the last wave ran up it, drying as the next comes in (seaSwash.js: the sea's own
  // timing, so the dark line is where the water was), a line of foam left at the top as it drains back
  const swF=fract(swashPhase(U.t,p.xz)), swS=swashSize(U.t,p.xz), hs=p.y.sub(12), wetTo=swashWetTo(swF,swS);
  const shoreDamp=float(1).sub(smoothstep(wetTo.sub(.02),wetTo.add(.05),hs)).max(float(1).sub(smoothstep(.02,.12,hs)));
  const damp=isSand.add(isShingle).min(1).mul(shoreDamp).mul(float(1).sub(smoothstep(.8,1.2,hs)));
  const foamLine=isSand.mul(smoothstep(wetTo.sub(.035),wetTo.sub(.012),hs)).mul(float(1).sub(smoothstep(wetTo.sub(.008),wetTo.add(.004),hs)))
    .mul(smoothstep(.22,.32,swF)).mul(float(1).sub(smoothstep(.55,.85,swF))).mul(smoothstep(.45,.7,nz(p.xz,1/1.7).b)).mul(float(1).sub(smoothstep(.8,1.2,hs)));
  const rippleRange=float(1).sub(smoothstep(12,42,length(p.xz.sub(cameraPosition.xz))));
  const ripple=sin(p.x.mul(13).add(p.z.mul(7)).add(big.mul(17))).mul(.027).mul(rippleRange);
  const shoreSand=sandTone.mul(mix(vec3(1),vec3(.52,.56,.61),damp)).mul(float(1).add(ripple));
  base=mix(base,shoreSand,isSand.mul(.94));
  base=mix(base,vec3(.93,.94,.92),foamLine.mul(.85));
  const stones=mix(vec3(.27,.26,.24),vec3(.60,.57,.52),luma(tex));
  base=mix(base,stones.mul(mix(float(1),float(.64),damp)),isShingle);
  base=mix(base,cliffTone,isCliff.mul(.88));
  let albedo = base.mul(big.mul(0.22).add(0.92)).mul(float(1).add(stripes).add(rows));
  const clover = isLawn.mul(step(0.72, nz(p.xz, 1 / 0.45).r)).mul(step(nz(p.xz, 1 / 0.11).g, 0.42));
  const daisy = isLawn.mul(step(0.968, nz(p.xz, 1 / 0.16).b));
  albedo = mix(albedo, albedo.mul(vec3(0.62, 1.0, 0.5)), clover.mul(0.4));
  albedo = mix(albedo, vec3(0.92, 0.90, 0.74), daisy);
  // a pavement cell's fringe beyond the drawn flags gets the same slab joints, so the two read as one footway
  const flagJ = smoothstep(0.012, 0.04, fract(p.x.div(0.6))).mul(smoothstep(0.012, 0.04, fract(p.z.div(0.9))));
  albedo = mix(albedo, albedo.mul(mix(float(0.68), float(1.06), flagJ)), step(1.5, c0).mul(step(c0, 2.5)));
  const sh = shelter(p);
  const wet = U.wet.mul(float(1).sub(sh));
  albedo = albedo.mul(mix(float(1), mix(float(0.66), float(0.84), greenish), wet));
  // water: smooth and rippled by wind and rain
  const t = U.t;
  const w1 = nz(p.xz.add(vec2(t.mul(0.9), t.mul(0.4))), 1 / 7).rg, w2 = nz(p.xz.add(vec2(t.mul(-0.5), t.mul(0.7))), 1 / 2.3).rg;
  const rip = w1.add(w2).sub(1).mul(mix(float(0.12), float(0.35), U.rain).add(length(U.wind).mul(0.01)));
  const waterN = normalize(vec3(rip.x, 1, rip.y));
  // under water (class 4): clean sandy/pebble seabed visible in clear coastal & river shallows
  const silt = mix(vec3(0.18, 0.20, 0.16), vec3(0.12, 0.18, 0.17), nz(p.xz, 1 / 2.7).g);
  albedo = mix(albedo, silt, isWater);
  const snowT = snowOn(normalWorldGeometry, p, float(1).sub(isWater)).mul(float(1).sub(sh));
  albedo = mix(albedo, SNOW, snowT);
  // (v1.6.2) under the water: the sun's caustics rippling over the bed (caustics.js), bright in the shallows and fading
  // with depth, stronger seen from down there (underwater.js) than through the surface from above
  const under = max(isWater, smoothstep(11.95, 11.55, p.y));
  const sunK = max(U.sunDir.y, 0).mul(float(1).sub(U.night)).mul(float(1).sub(U.cover.mul(0.6)));
  const cau = caustic(p.xz, U.t).mul(under).mul(exp(max(float(12).sub(p.y), 0).mul(-0.085))).mul(sunK).mul(mix(float(0.4), float(1.5), U.uw));
  albedo = albedo.mul(float(1).add(cau));
  const d = sDetail(layer, uvm);
  m.colorNode = albedo.mul(cloudShadow(p));
  m.roughnessNode = mix(mix(mix(d.b.mul(0.35).add(0.62), float(0.32), max(wet,damp.mul(.85))), float(0.8), isWater), float(0.78), snowT);
  m.normalNode = worldToView(mix(perturbW(normalWorld, d, float(0.9)), mix(normalWorld, waterN, 0.3), isWater));
  m.aoNode = contactAO(p);   // (v1.0)
  m.emissiveNode = lightPool(p).mul(albedo);
  return m;
}

// --- open water: lakes, rivers, brooks (tile worker water surfaces over carved beds) ----------------------
// wDepth: metres of water over the bed at each vertex. Colour follows Beer-Lambert absorption (clear sunlit
// turquoise-blue water), shallows turn clear over the bed, waves are three octaves of wind-driven noise plus rain
// rings, reflections are Fresnel-weighted sky and street lights, and a thin lapping line runs along the shore.
export function waterMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: true, side: THREE.DoubleSide });
  const p = positionWorld, t = U.t;
  const depth = attribute('wDepth', 'float').max(0);
  const wl = length(U.wind), wd = normalize(U.wind.add(vec2(1e-4, 0)));
  const calm = clamp(wl.mul(0.08).add(0.15), 0.15, 1);
  const hf = Fn(([q]) => {
    const a = nz(q.add(wd.mul(t.mul(0.55))), 1 / 9).r;
    const b = nz(q.add(vec2(t.mul(-0.31), t.mul(0.42))), 1 / 3.3).r;
    const c = nz(q.add(wd.mul(t.mul(1.3))), 1 / 1.1).r;
    return a.mul(0.55).add(b.mul(0.3)).add(c.mul(0.15).mul(calm));
  });
  const e = 0.35, h0 = hf(p.xz), hx = hf(p.xz.add(vec2(e, 0))), hz = hf(p.xz.add(vec2(0, e)));
  const amp = calm.mul(0.55).add(U.rain.mul(0.25));
  let gx = hx.sub(h0).div(e).mul(amp), gz = hz.sub(h0).div(e).mul(amp);
  const cell = floor(p.xz.div(0.6)), f = fract(p.xz.div(0.6)).sub(0.5);
  const rnd = fract(sin(dot(cell, vec2(12.9898, 78.233))).mul(43758.5453));
  const ph = fract(t.mul(0.9).add(rnd)), rr = length(f).sub(ph.mul(0.45));
  const ring = sin(rr.mul(40)).mul(smoothstep(0.08, 0, abs(rr))).mul(float(1).sub(ph)).mul(U.rain).mul(step(0.35, rnd));
  gx = gx.add(f.x.mul(ring).mul(3)); gz = gz.add(f.y.mul(ring).mul(3));
  const wv = p.xz.sub(vec2(U.wake.x, U.wake.y)), wdst = length(wv).max(0.05);
  const wave = sin(wdst.mul(7).sub(t.mul(6))).mul(exp(wdst.mul(-0.45))).mul(U.wake.z).mul(0.45);
  gx = gx.add(wv.x.div(wdst).mul(wave)); gz = gz.add(wv.y.div(wdst).mul(wave));
  const churn = smoothstep(1.4, 0.2, wdst).mul(U.wake.z);
  const n = normalize(vec3(gx.negate(), 1, gz.negate()));
  const v = normalize(cameraPosition.sub(p));
  const fres = pow(float(1).sub(max(dot(n, v), 0)), 5).mul(0.95).add(0.02);
  // Inland water picks up green and silt tones along the banks.
  const absorb = float(1).sub(exp(depth.mul(-0.55)));
  const body = mix(vec3(0.089, 0.205, 0.155), vec3(0.021, 0.080, 0.088), absorb);
  const day = float(1).sub(U.night.mul(0.85));
  const lit = vec3(U.sunCol).mul(max(U.sunDir.y, 0).mul(0.95)).mul(float(1).sub(U.cover.mul(0.55))).add(skyColor(vec3(0, 1, 0)).mul(0.62)).mul(day).add(0.025);
  const lap = smoothstep(0.16, 0.02, depth).mul(smoothstep(0.45, 0.7, nz(p.xz.add(vec2(t.mul(0.2), 0)), 1 / 0.7).g.add(h0.mul(0.3))))
    .add(churn.mul(smoothstep(0.4, 0.85, nz(p.xz.add(vec2(t.mul(0.35), t.mul(-0.2))), 1 / 1.1).g.add(h0.mul(0.25)))).mul(0.5)).min(1);
  const bodyLit = mix(body, vec3(0.62, 0.72, 0.76), lap.mul(0.55)).mul(lit).mul(cloudShadow(p)).add(lightPool(p).mul(body));
  const r = reflect(v.negate(), n);
  const sky = skyColor(r).mul(float(1).sub(U.night.mul(0.75)));
  const sharpR = float(1).sub(calm.mul(0.6));
  const streaks = wetReflection(p, n, float(1), sharpR).sub(sky.mul(pow(float(1).sub(max(dot(n, v), 0)), 4).mul(0.85).add(0.05)).mul(float(1).sub(U.ibl.mul(0.8)))).max(0);
  const glint = pow(max(dot(r, U.sunDir), 0), 560).mul(14).add(pow(max(dot(r, U.sunDir), 0), 120).mul(0.6))
    .mul(vec3(U.sunCol)).mul(float(1).sub(U.night)).mul(float(1).sub(U.cover.mul(0.85)));
  const alpha = clamp(absorb.mul(1.1).add(0.3).add(fres.mul(0.5)).add(lap.mul(0.3)), 0.35, 0.97);
  const refl = sky.mul(fres).add(streaks).add(glint);
  m.colorNode = vec4(bodyLit.mul(float(1).sub(fres)).add(refl.div(alpha)), alpha);
  return m;
}

// --- roads, pavements, kerbs, paths, plazas, decks, ballast -------------------------------
export function groundMaterial() {
  const m = std();
  m.maskNode = indoorCut(positionWorld);
  const s = attribute('surf', 'float');
  const p = positionWorld;
  const isRoad = step(s, 0.5).add(step(4.5, s).mul(step(s, 5.5)));        // 0, 5
  const isPave = step(0.5, s).mul(step(s, 1.5)).add(step(5.5, s).mul(step(s, 6.5)));  // 1, 6
  const isKerb = step(1.5, s).mul(step(s, 2.5));
  const isPath = step(2.5, s).mul(step(s, 3.5));
  const isPlaza = step(3.5, s).mul(step(s, 4.5));
  const isBallast = step(6.5, s);
  const big = nz(p.xz, 1 / 37).a, patch = nz(p.xz, 1 / 23).g;
  // Clean crisp stone pavements, warm sunlit plazas, well-maintained tarmac
  const tarmacPave = isPave.mul(step(0.68, big)).mul(step(s, 1.5));
  const layer = sel(isRoad.add(tarmacPave).greaterThan(0.5), int(L.asphalt), sel(isPave.greaterThan(0.5), int(L.flags), sel(isKerb.greaterThan(0.5), int(L.concrete),
    sel(isPath.greaterThan(0.5), int(L.asphalt), sel(isPlaza.greaterThan(0.5), int(L.blocks), int(L.gravel))))));
  const uvm = groundUV(p).mul(sel(isPath.greaterThan(0.5), float(1.6), float(1)));
  const tex = sAlbedoAT(layer, uvm, smoothstep(0.3, 0.7, nz(p.xz, 1 / 11).g));
  const roadTone = vec3(0.86).mul(smoothstep(0.62, 0.66, patch).mul(-0.12).add(1.03)).mul(big.mul(0.16).add(0.92));
  const tone = sel(isRoad.greaterThan(0.5), roadTone, sel(tarmacPave.greaterThan(0.5), vec3(1.04), sel(isPlaza.greaterThan(0.5), vec3(1.16, 1.06, 0.96),
    sel(isPath.greaterThan(0.5), vec3(0.92, 0.88, 0.82), sel(isBallast.greaterThan(0.5), vec3(0.86, 0.78, 0.72), vec3(1.12, 1.11, 1.07))))));
  let albedo = tex.mul(tone);
  const chip = smoothstep(0.80, 0.88, nz(p.xz, 1 / 0.07).r).mul(isRoad);
  albedo = albedo.add(vec3(0.55, 0.52, 0.46).mul(chip.mul(0.16)));
  const cell = floor(p.xz.mul(0.065));
  const patchPick = h3(vec3(cell.x, cell.y, 2.2));
  const fx = fract(p.x.mul(0.065)), fz = fract(p.z.mul(0.065));
  const insetX = patchPick.mul(.24), insetZ = fract(patchPick.mul(39)).mul(.32);
  const inPatch = step(0.91, patchPick).mul(smoothstep(insetX,insetX.add(.006),fx)).mul(step(fx, 0.86)).mul(smoothstep(insetZ,insetZ.add(.006),fz)).mul(step(fz, 0.86)).mul(isRoad);
  albedo = mix(albedo, albedo.mul(vec3(0.72, 0.70, 0.68)), inPatch);
  const snakeN = nz(p.xz.add(vec2(13.1, 7.7)), 1 / 6.1).r, snakeW = fwidth(snakeN).max(1e-4);
  const snake = isRoad.mul(float(1).sub(smoothstep(snakeW.mul(0.6), snakeW.mul(1.6).add(0.004), abs(snakeN.sub(0.5)))))
    .mul(smoothstep(0.62, 0.76, nz(p.xz, 1 / 41).b)).mul(float(1).sub(smoothstep(0.01, 0.03, snakeW)));
  albedo = mix(albedo, vec3(0.04, 0.04, 0.045), snake.mul(0.65));
  const joint = smoothstep(0.012, 0.04, fract(p.x.div(0.6))).mul(smoothstep(0.012, 0.04, fract(p.z.div(0.9))));
  const flags = isPave.mul(float(1).sub(step(0.5, tarmacPave)));
  albedo = mix(albedo.mul(0.72), albedo, mix(float(1), joint, flags));
  const weed = flags.mul(step(0.992, nz(p.xz, 1 / 1.3).r)).mul(step(0.4, nz(p.xz, 1 / 0.16).g));
  albedo = mix(albedo, vec3(0.14, 0.34, 0.08), weed);
  albedo = mix(albedo, albedo.mul(vec3(0.84, 0.92, 0.80)), isKerb.mul(smoothstep(0.6, 0.92, nz(p.xz, 1 / 1.5).r).mul(0.35)));
  const sh = shelter(p);
  const expo = float(1).sub(sh);
  const wet = U.wet.mul(expo);
  const pmask = nz(p.xz, 1 / 9).a.mul(0.6).add(nz(p.xz, 1 / 2.7).g.mul(0.4));
  const pud = smoothstep(float(1).sub(U.puddle.mul(0.55)), float(1.065).sub(U.puddle.mul(0.55)), pmask).mul(expo).mul(isRoad.add(isPlaza).add(isPave.mul(0.6)).add(isPath).min(1));
  albedo = albedo.mul(mix(float(1), float(0.54), wet)).mul(mix(float(1), float(0.58), pud));
  const snowG = snowOn(normalWorldGeometry, p, mix(float(1), float(0.6), isRoad)).mul(expo);
  albedo = mix(albedo, mix(SNOW, SNOW.mul(vec3(0.6, 0.6, 0.58)), isRoad.mul(nz(p.xz, 1 / 1.3).b.mul(0.6).add(0.3))), snowG);
  const d = sDetail(layer, uvm);
  m.colorNode = albedo.mul(cloudShadow(p));
  m.roughnessNode = mix(mix(mix(mix(d.b.mul(0.3).add(0.66), float(0.42), snake), float(0.30), wet), float(0.05), pud), float(0.7), snowG);
  // Offset each rain impact in space and time. Fade the expanding ring before its cell boundary.
  const rainCell=p.xz.mul(2.4);
  const seed=fract(dot(floor(rainCell),vec2(.31831,.73157)));
  const age=fract(U.t.mul(1.85).add(seed));
  const delta=fract(rainCell).sub(.5).add(vec2(seed,fract(seed.mul(7))).sub(.5).mul(.34));
  const radius=length(delta);
  const wave=radius.sub(age.mul(.31));
  const ring=float(1).sub(smoothstep(.0,.055,abs(wave))).mul(float(1).sub(age)).mul(U.rain).mul(pud);
  const slope=delta.mul(ring).mul(1.6);
  const nFlat=normalize(vec3(slope.x,1,slope.y));
  m.normalNode = worldToView(mix(perturbW(normalWorld, d, mix(float(1.0), float(0.45), wet)), nFlat, smoothstep(0.3, 0.7, pud)));
  m.aoNode = contactAO(p);   // (v1.0)
  m.emissiveNode = lightPool(p).mul(albedo.add(0.04)).add(wetReflection(p, nFlat, max(wet.mul(0.32), pud.mul(0.75)), pud));
  return m;
}

export function markingMaterial() {
  const m = std({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  const mDist = length(cameraPosition.xz.sub(positionWorld.xz));
  const mKeep = float(1).sub(smoothstep(markFar.sub(45), markFar, mDist));
  m.maskNode = indoorCut(positionWorld).and(mKeep.greaterThan(interleavedGradientNoise(screenCoordinate.xy).mul(0.98).add(0.01)));
  const s = attribute('surf', 'float');
  const p = positionWorld;
  // thermoplastic paint: worn by tyres, with the asphalt grain showing through
  const grain = sAlbedo(int(L.asphalt), groundUV(p)).r.mul(1.6);
  const wear = nz(p.xz, 1 / 0.5).r.mul(0.35).add(0.7).mul(smoothstep(0.1, 0.4, nz(p.xz, 1 / 3.1).g).mul(0.3).add(0.7));
  let albedo = mix(vec3(0.88, 0.88, 0.84), vec3(0.88, 0.70, 0.14), step(0.5, s)).mul(wear).mul(grain.mul(0.22).add(0.84));
  const blister = length(fract(p.xz.mul(16)).sub(.5));
  const relief = float(1).sub(smoothstep(.18,.31,blister)).mul(float(1).sub(smoothstep(.018,.09,fwidth(p.x).add(fwidth(p.z)))));
  const tactile = mix(vec3(.37,.115,.075),vec3(.54,.39,.20),step(2.5,s)).mul(relief.mul(.22).add(.91));
  albedo = mix(albedo,tactile,step(1.5,s));
  // road studs (cat's eyes, surf 4-7: red nearside edge, amber offside edge, white lane line, green slip road):
  // crisp cast-iron & lens detail in the road surface near the car, with zero hard reflection or sub-pixel
  // horizon shimmer at high motorway speeds (prevents bright snow-like streaks ahead)
  const stud = step(3.5, s).mul(step(s, 7.5));
  const studCol = sel(s.lessThan(4.5), vec3(0.95, 0.08, 0.05), sel(s.lessThan(5.5), vec3(0.95, 0.52, 0.06), sel(s.lessThan(6.5), vec3(0.92, 0.90, 0.84), vec3(0.10, 0.92, 0.32))));
  const studNear = float(1).sub(smoothstep(18, 44, mDist)).mul(smoothstep(0.05, 0.18, max(viewDir().y, 0)));
  const studBody = mix(vec3(0.17, 0.17, 0.18), mix(vec3(0.32, 0.32, 0.31), studCol.mul(0.55), float(0.28)), studNear);
  albedo = mix(albedo, studBody, stud);
  // street ironwork (8 inspection cover, 9 gully grate): a worn frame, a cover's raised tread, a gully's slots;
  // the pattern settles to its average once a pixel covers more than a couple of its studs
  const iron = step(7.5, s), gully = step(8.5, s);
  const cu = uv(), fwc = max(fwidth(cu.x), fwidth(cu.y)).max(1e-4), near = float(1).sub(smoothstep(0.03, 0.09, fwc));
  const edgeD = min(min(cu.x, float(1).sub(cu.x)), min(cu.y, float(1).sub(cu.y)));
  const rim = float(1).sub(smoothstep(float(0.07).sub(fwc), float(0.07).add(fwc), edgeD));
  const tread = step(0.28, abs(fract(cu.x.mul(9)).sub(0.5))).max(step(0.28, abs(fract(cu.y.mul(9)).sub(0.5)))).oneMinus();
  const slots = step(abs(fract(cu.x.mul(7)).sub(0.5)), 0.22).mul(step(0.16, edgeD));
  const rust = nz(p.xz, 1 / 0.35).g;
  const ironBase = mix(vec3(0.11, 0.105, 0.1), vec3(0.2, 0.12, 0.07), smoothstep(0.55, 0.85, rust).mul(0.6));
  const coverCol = mix(ironBase, ironBase.mul(1.7), mix(float(0.35), tread, near).max(rim.mul(0.8)));
  const gullyCol = mix(mix(ironBase.mul(1.25), vec3(0.012), mix(float(0.45), slots, near)), ironBase.mul(1.6), rim);
  albedo = mix(albedo, mix(coverCol, gullyCol, gully), iron);
  const expo = float(1).sub(shelter(p));
  const wet = U.wet.mul(expo);
  albedo = albedo.mul(mix(float(1), float(0.8), wet.mul(float(1).sub(stud))));
  albedo = mix(albedo, SNOW.mul(0.78), snowOn(normalWorldGeometry, p, 0.72).mul(expo));   // lines lost under the snow
  m.colorNode = albedo.mul(cloudShadow(p));
  m.envMapIntensity = 0.18;
  m.roughnessNode = mix(mix(mix(float(0.74), float(0.5), iron), float(0.28), wet), float(0.9), stud);
  const wetSky = wet.mul(float(1).sub(stud)).mul(mix(float(0.28), float(0.55), iron));
  m.aoNode = contactAO(p);   // (v1.0: as the road under them)
  m.emissiveNode = lightPool(p).mul(albedo).add(skyReflection(p, vec3(0, 1, 0), wetSky)).add(studCol.mul(stud).mul(studNear).mul(U.night.mul(0.52).add(0.02)));
  return m;
}

// --- structures (bridges, walls, fences, hedges, rails) ---------------------------------
export function structMaterial() {
  const m = std();
  const s = attribute('surf', 'float');
  const p = positionWorld;
  const u = uv();
  // street props (ids 10..17, tile worker): 10 black bin, 11 blue lid, 12 green lid, 13 pillar-box red, 14 cable,
  // 15 creosoted pole, 16 bench timber, 17 dark grey plastic/metal — dissolve smoothly before tile LOD cutoff
  const prop = step(9.5, s), timber = step(14.5, s).mul(step(s, 16.5));
  const pDist = length(cameraPosition.xz.sub(p.xz));
  const pKeep = mix(float(1), float(1).sub(smoothstep(propFar.sub(40), propFar, pDist)), prop);
  m.maskNode = indoorCut(p).and(pKeep.greaterThan(interleavedGradientNoise(screenCoordinate.xy).mul(0.98).add(0.01)));
  const layer = sel(s.lessThan(0.5), int(L.concrete_wall), sel(s.lessThan(1.5), int(L.brick_red), sel(s.lessThan(2.5), int(L.bark), sel(s.lessThan(3.5), int(L.grass),
    sel(s.lessThan(9.5), int(L.cladding), sel(timber.greaterThan(0.5), int(L.bark), int(L.concrete_wall)))))));
  const uvm = sel(s.lessThan(0.5), vec2(u.x, u.y.add(p.y)), u.mul(sel(s.lessThan(3.5).and(s.greaterThan(2.5)), float(2.5), float(1))));
  const tex = sAlbedo(layer, uvm);
  const fence = vec3(0.42, 0.32, 0.24).mul(step(0.1, fract(u.x.div(0.15))).mul(0.3).add(0.7));
  const hedgeLeaf = vec3(0.12, 0.28, 0.08).mul(nz(p.xz.add(vec2(p.y, 0)), 1 / 0.28).r.mul(0.7).add(0.55)).mul(nz(p.xz, 1 / 0.08).g.mul(0.35).add(0.82));
  const hedgeFlower = step(0.94, nz(p.xz, 1 / 0.14).r).mul(step(0.62, h1(floor(p.x.mul(0.2)).add(floor(p.z.mul(0.2))))));
  const hedgeCol = mix(hedgeLeaf, vec3(0.75, 0.58, 0.68), hedgeFlower);
  const propCol = sel(s.lessThan(10.5), vec3(0.035, 0.037, 0.04), sel(s.lessThan(11.5), vec3(0.03, 0.09, 0.3), sel(s.lessThan(12.5), vec3(0.045, 0.19, 0.06),
    sel(s.lessThan(13.5), vec3(0.52, 0.025, 0.02), sel(s.lessThan(14.5), vec3(0.015), sel(s.lessThan(15.5), vec3(0.15, 0.1, 0.065), sel(s.lessThan(16.5), vec3(0.36, 0.23, 0.13), vec3(0.08, 0.085, 0.09))))))));
  const propAlb = propCol.mul(tex.dot(vec3(0.3, 0.59, 0.11)).mul(mix(float(0.9), float(2.2), timber)).add(mix(float(0.6), float(0.2), timber)));
  const albedo0 = sel(s.lessThan(1.5), tex, sel(s.lessThan(2.5), tex.mul(fence).mul(2.2), sel(s.lessThan(3.5), hedgeCol.mul(tex.g.mul(1.4).add(0.45)), sel(s.lessThan(9.5), vec3(0.46, 0.47, 0.48), propAlb))));
  // 18 privet shrub, 19 red flowers, 20 golden yellow, 21 lavender-violet, 22 ivy mound
  const isPlant = step(17.5, s);
  const plantCol = sel(s.lessThan(18.5), vec3(0.09, 0.28, 0.08), sel(s.lessThan(19.5), vec3(0.78, 0.11, 0.20), sel(s.lessThan(20.5), vec3(0.92, 0.66, 0.08), sel(s.lessThan(21.5), vec3(0.56, 0.34, 0.86), vec3(0.11, 0.31, 0.09)))));
  const plantN = nz(p.xz.add(vec2(0, p.y)), 1 / 0.16).r.mul(0.45).add(0.65);
  const albedo = mix(albedo0, plantCol.mul(plantN), isPlant);
  const wet = U.wet.mul(float(1).sub(shelter(p)));
  const d = sDetail(layer, uvm);
  m.colorNode = mix(albedo.mul(mix(float(1), float(0.7), wet)), SNOW, snowOn(normalWorldGeometry, p).mul(float(1).sub(prop.mul(0.5)))).mul(cloudShadow(p));
  const steel = step(4.5, s).mul(float(1).sub(prop));
  const propRough = mix(sel(s.greaterThan(12.5).and(s.lessThan(13.5)), float(0.28), float(0.5)), float(0.82), timber);
  m.roughnessNode = mix(mix(mix(d.b.mul(0.3).add(0.62), float(0.45), wet), float(0.35), steel), mix(propRough, float(0.3), wet), prop);
  m.metalnessNode = steel.mul(0.6);
  const leafy = step(2.5, s).mul(step(s, 3.5)).add(isPlant).min(1);
  m.aoNode = contactAO(p);   // (v1.0)
  m.normalNode = perturb(normalWorld, d, mix(mix(float(0.9), float(0.35), prop.mul(float(1).sub(timber))), float(1.6), leafy));
  m.emissiveNode = lightPool(p).mul(albedo);
  return m;
}

// --- buildings --------------------------------------------------------------------------
// what's seen through shop windows: Blender renders (tools/blender/build_shop_textures.sh), an atlas of four rows
let shopShelves0 = null;
function shopShelvesTex() {
  if (shopShelves0) return shopShelves0;
  const t = shopShelves0 = new THREE.TextureLoader().load('assets/shop/window.jpg');
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function buildingMaterial() {
  const shopShelves = shopShelvesTex();
  const m = std();
  m.maskNode = indoorCut(positionWorld).and(razeCut(positionWorld));   // (a shell lower than the rooms inside it showed its roof upstairs)
  const A = attribute('bA', 'vec4');
  // the tile worker places front doors and passes their position along the wall in the seed: seed + 1000 * (u * 4)
  const seedRaw = floor(A.y.add(0.5)), doorU = floor(seedRaw.div(1000)).mul(0.25);
  const floorH = A.x, seed = seedRaw.sub(floor(seedRaw.div(1000)).mul(1000)), code = floor(A.z.add(0.5)), packedPart = floor(A.w.add(0.5));
  const style = floor(packedPart.div(32)), part = packedPart.sub(style.mul(32));
  const party = floor(style.div(256)), finish = style.sub(party.mul(256)), roofFinish = floor(finish.div(32)), wallFinish = finish.sub(roofFinish.mul(32));
  const pEq = k => step(k - 0.5, part).mul(step(part, k + 0.5));
  const front = step(0.5, part).mul(step(part, 1.5));
  const cls = code.sub(floor(code.div(32)).mul(32));
  const shop = step(31.5, code.sub(floor(code.div(64)).mul(64)));
  const brand = floor(code.div(64.0));
  const hasBrand = step(0.5, brand);
  const fasciaCol = texture(brandTex, vec2(brand.add(0.5).div(BRAND_N), float(0.5))).rgb;
  const big = step(0.5, brand).mul(step(brand, 24.5));
  const bank = step(70.5, brand).mul(step(brand, 84.5));
  const isPub = step(143.5, brand).mul(step(brand, 159.5));
  const u = uv();
  const p = positionWorld;
  const r0 = h1(seed), r1 = h1(seed.add(17.3)), r2 = h1(seed.add(3.1)), r3 = h1(seed.add(41.7));
  // parts: 0/1 wall/frontage, 2 pitched roof, 3 flat roof, 4 gable, 5 chimney, 6 parapet, 7 trim (fascia,
  // bargeboard, hood), 8 gutter/downpipe, 9 ridge/hip tiles, 10 chimney pot, 11 soffit, 12 bay glazing, 13 bay/hood roof
  const isWall = step(part, 1.5).add(pEq(4)).add(pEq(6));
  const isRoof = pEq(2).add(pEq(9)).add(pEq(13));
  const isTrim = pEq(7), isGutter = pEq(8), isPot = pEq(10), isSoffit = pEq(11), isBay = pEq(12);
  // shop dressing (tile worker addShopDressing): 14 pub sign board, 15 black ironwork, 16 awning canvas, 17 hanging basket,
  // 18 shopfront joinery
  const isBoard = pEq(14), isIron = pEq(15), isAwn = pEq(16), isBasket = pEq(17), isJoin = pEq(18);
  const isFlat = step(2.5, part).mul(step(part, 3.5));
  const isChim = step(4.5, part).mul(step(part, 5.5));
  const isHouse = step(0.5, cls).mul(step(cls, 2.5));
  const isTerrace = step(1.5, cls).mul(step(cls, 2.5));
  const isInd = step(7.5, cls).mul(step(cls, 8.5));
  const isOffice = step(5.5, cls).mul(step(cls, 6.5));
  // ---- wall surface: photographic brick / render / pebbledash / cladding / stone
  const houseLayer = sel(r0.lessThan(mix(float(0.4), float(0.2), isTerrace)), int(L.brick_red), sel(r0.lessThan(mix(float(0.55), float(0.62), isTerrace)), int(L.brick_dark),
    sel(r0.lessThan(0.8), int(L.render), sel(r0.lessThan(0.92), int(L.pebbledash), int(L.brick_buff)))));
  const otherLayer = sel(isInd.greaterThan(0.5), int(L.cladding), sel(isOffice.greaterThan(0.5), sel(r0.lessThan(0.45), int(L.concrete_wall), sel(r0.lessThan(0.75), int(L.brick_red), int(L.render))),
    sel(cls.equal(9), int(L.stone), sel(r0.lessThan(0.4), int(L.brick_red), sel(r0.lessThan(0.6), int(L.brick_dark), int(L.render))))));
  const defaultWall = sel(isHouse.greaterThan(0.5), houseLayer, otherLayer);
  const wallLayer = sel(wallFinish.equal(1), int(L.brick_red), sel(wallFinish.equal(2), int(L.brick_dark), sel(wallFinish.equal(3), int(L.render), sel(wallFinish.equal(4), int(L.pebbledash), sel(wallFinish.equal(5), int(L.brick_buff), sel(wallFinish.equal(6), int(L.stone), sel(wallFinish.equal(7), int(L.concrete_wall), sel(wallFinish.equal(8), int(L.cladding), defaultWall))))))));
  const defaultRoof = sel(r3.lessThan(mix(float(0.45), float(0.85), isTerrace)), int(L.roof_slate), int(L.roof_clay));
  const roofLayer = sel(isFlat.greaterThan(0.5), int(L.felt), sel(roofFinish.equal(1), int(L.roof_slate), sel(roofFinish.equal(2), int(L.roof_clay), sel(roofFinish.equal(3), int(L.felt), defaultRoof))));
  const layer = sel(isWall.add(isBay).greaterThan(0.5), wallLayer, sel(isChim.greaterThan(0.5), int(L.brick_red), roofLayer));
  const uvm = vec2(u.x, u.y);
  // walls: the photographic brick and stone, a little less contrasty (pulled 18% towards the texture's own mean,
  // its smallest mip), so a whole street of brick reads as a calm surface, not a busy pattern; roofs as they are
  const wallTex0 = sAlbedo(layer, uvm);
  const wallTex = mix(wallTex0, mix(texture(albedoTex, vec2(0.5)).depth(layer).level(12).rgb, wallTex0, 0.82), isWall.add(isBay).min(1));
  const isRender = sel(wallLayer.equal(int(L.render)), float(1), float(0)).mul(isWall);
  const isPeb = sel(wallLayer.equal(int(L.pebbledash)), float(1), float(0)).mul(isWall);
  const isBrickW = float(1).sub(isRender).sub(isPeb).mul(sel(wallLayer.equal(int(L.cladding)), float(0), float(1))).mul(isWall);
  // render paint colours: warm cream, bright white, sunlit ochre, coastal pale blue, fresh sage
  const paint = sel(r1.lessThan(0.32), vec3(1.14, 1.09, 0.96), sel(r1.lessThan(0.56), vec3(1.18, 1.16, 1.12), sel(r1.lessThan(0.76), vec3(1.16, 1.08, 0.90), sel(r1.lessThan(0.9), vec3(1.02, 1.04, 1.05), vec3(1.00, 1.08, 1.12)))));
  const cladTint = mix(vec3(0.84, 0.89, 0.94), vec3(0.54, 0.65, 0.80), r1);
  // richer per-building brick/mortar tone & subtle plaster mottling
  const r4 = h1(seed.add(13.7));
  const brickShift = mix(vec3(0.91, 0.88, 0.93), vec3(1.20, 1.045, 0.87), r4);
  const wallMottle = nz(vec2(u.x.mul(0.35), u.y.mul(0.35)), 0.5).g.sub(0.5).mul(0.09).add(1.04);
  let wallCol = wallTex.mul(mix(vec3(1), paint, isRender)).mul(mix(vec3(1), brickShift, isBrickW)).mul(mix(vec3(1), vec3(1.30), isPeb)).mul(mix(vec3(1), cladTint.mul(1.3), sel(wallLayer.equal(int(L.cladding)), float(1), float(0))));
  wallCol = wallCol.mul(h1(seed.add(2.2)).mul(0.18).add(0.94)).mul(wallMottle);   // per-building weathering / batch variation
  // subtle horizontal mortar-course accent on close brick walls (fades before aliasing)
  const fU0 = fwidth(u.x).max(1e-4), fV0 = fwidth(u.y).max(1e-4);
  const brickMicro = float(1).sub(smoothstep(0.015, 0.055, fV0)).mul(isBrickW);
  // UK stretcher bond, including mortar returns every other course. Filter
  // out both axes at grazing views to avoid crawling joints from the car.
  const course = u.y.div(.075), jointU = fract(u.x.div(.225).add(floor(course).mul(.5)));
  const jointV = fract(course);
  const bed = min(jointV,float(1).sub(jointV));
  const perp = min(jointU,float(1).sub(jointU)).mul(3);
  const mortarLine = float(1).sub(smoothstep(.012,.111,min(bed,perp)));
  const mortarVis = brickMicro.mul(float(1).sub(smoothstep(.045,.14,fU0)));
  wallCol = mix(wallCol, wallCol.mul(.54).add(vec3(.134,.116,.094)), mortarLine.mul(mortarVis).mul(.61));
  const streak = isRender.mul(smoothstep(0.78, 0.96, nz(vec2(u.x.mul(2.2), float(0.3)), 0.4).r)).mul(smoothstep(0.2, 4.0, u.y));
  wallCol = wallCol.mul(float(1).sub(streak.mul(0.3)));
  const ivyN = nz(vec2(u.x.mul(0.7), u.y), 1 / 0.2);
  const ivy = isHouse.mul(pEq(1)).mul(step(h1(seed.add(8.8)), 0.34)).mul(step(u.x, mix(float(1.4), float(6.0), r2))).mul(step(u.y, mix(float(1.1), float(4.6), r1))).mul(step(0.4, ivyN.r));
  wallCol = mix(wallCol, vec3(0.07, 0.2, 0.06).mul(ivyN.g.mul(0.55).add(0.6)), ivy);
  // hillside plinth skirt (u.y < 0.02: dressed engineering-brick / stone courses extending cleanly down to low),
  // crisp damp-proof course (DPC) at u.y = 0.18 m, and rain splashback darkening at the foot of the wall
  const plinthCourse = float(1).sub(smoothstep(float(0.30).sub(fV0), float(0.30).add(fV0), u.y));
  const deepPlinth = float(1).sub(smoothstep(float(0.02).sub(fV0), float(0.02).add(fV0), u.y));
  const ashlarJ = float(1).sub(smoothstep(0.0, 0.08, min(fract(u.y.div(0.24)), float(1).sub(fract(u.y.div(0.24))))).mul(float(1).sub(smoothstep(0.03, 0.1, fV0)))).mul(0.18);
  const plinthTone = mix(vec3(0.24, 0.23, 0.22), vec3(0.32, 0.29, 0.26), r2);
  wallCol = mix(wallCol, wallCol.mul(0.72), plinthCourse.mul(float(1).sub(deepPlinth)));
  wallCol = mix(wallCol, mix(wallCol.mul(0.62), plinthTone, 0.48).mul(float(1).sub(ashlarJ)), deepPlinth);
  const dpcBand = float(1).sub(smoothstep(float(0.014).sub(fV0), float(0.014).add(fV0), abs(u.y.sub(0.18)))).mul(min(float(1), float(0.018).div(fV0)));
  wallCol = wallCol.mul(float(1).sub(dpcBand.mul(0.38)));
  // One damp pattern, fine speckles in red and larger growth in green.
  const dampWall = nz(vec2(u.x.mul(1.3), u.y.mul(2.4)), 0.85);
  const splashN = dampWall.r;
  const splash = smoothstep(0.56, -0.05, u.y).mul(step(-0.15, u.y)).mul(splashN.mul(0.55).add(0.45));
  wallCol = wallCol.mul(float(1).sub(splash.mul(0.22)));
  // ---- windows / doors / shopfronts
  const fh = max(floorH, 2.4);
  const fi = floor(max(u.y, 0).div(fh));
  const fv = fract(max(u.y, 0).div(fh));
  const sp = sel(isHouse.greaterThan(0.5), mix(float(2.4), float(3.2), r2), sel(isOffice.greaterThan(0.5), mix(float(1.5), float(3.0), r2), mix(float(2.6), float(4), r2)));
  const ci = floor(u.x.div(sp));
  const cu = fract(u.x.div(sp));
  // anti-aliasing: how much wall one pixel covers (fU across, fV up, in the wall's own units), so each edge below
  // is smoothed over a pixel instead of snapping on and off as the camera moves: window frames, glazing bars,
  // sills, shop mullions and door frames are thinner than a pixel a short way off, and flickered
  const fU = fU0, fV = fV0;
  const fcu = fU.div(sp).mul(0.75), ffv = fV.div(fh).mul(0.75);
  const insideU = (x, half, f) => float(1).sub(smoothstep(half.sub(f), half.add(f), abs(x.sub(0.5))));   // |x - 0.5| < half
  const between = (x, lo, hi, f) => smoothstep(lo.sub(f), lo.add(f), x).mul(float(1).sub(smoothstep(hi.sub(f), hi.add(f), x)));
  const below = (x, e, f) => float(1).sub(smoothstep(e.sub(f), e.add(f), x));
  const lineAA = (d, hw, f) => float(1).sub(smoothstep(hw.sub(f), hw.add(f), d)).mul(min(float(1), hw.div(f)));   // a bar of half width hw, d from its middle
  // offices come in three kinds: punched windows, ribbon glazing (bands of windows floor by floor) and curtain
  // walling (glass floor to floor); blocks of flats get wider windows with coloured panels under them
  const offStyle = floor(h1(seed.add(61.7)).mul(3));
  const ribbon = isOffice.mul(step(0.5, offStyle)).mul(step(offStyle, 1.5)), curtainW = isOffice.mul(step(1.5, offStyle));
  const isFlats = step(2.5, cls).mul(step(cls, 3.5));
  const ww0 = sel(isOffice.greaterThan(0.5), mix(float(0.42), float(0.58), r1), sel(isInd.greaterThan(0.5), float(0.25), mix(float(0.42), float(0.56), isFlats)));
  const ww = mix(mix(ww0, float(0.965), ribbon), float(0.985), curtainW);
  const winTop = mix(mix(sel(isInd.greaterThan(0.5), float(0.9), float(0.78)), float(0.84), ribbon), float(0.975), curtainW);
  // blocks of flats: on some, every 2nd or 3rd column of windows is a balcony (a slab edge, a balustrade, a
  // glazed door behind); on some the concrete floor slabs show as bands; most have a stair core, a column of
  // tall narrow landing windows
  const flatBal = isFlats.mul(step(h1(seed.add(71.3)), 0.6));
  const balN = floor(h1(seed.add(72.1)).mul(2)).add(2), balK = ci.add(floor(h1(seed.add(73.7)).mul(3)));
  const balCol = flatBal.mul(step(balK.sub(floor(balK.div(balN)).mul(balN)), 0.5)).mul(step(0.5, fi));
  const stairCi = floor(h1(seed.add(75.5)).mul(4)).add(1);
  const stairCol = isFlats.mul(step(h1(seed.add(75.9)), 0.7)).mul(step(abs(ci.sub(stairCi)), 0.5)).mul(float(1).sub(balCol));
  const winBot = mix(mix(mix(mix(sel(isInd.greaterThan(0.5), float(0.72), float(0.38)), float(0.3), ribbon), float(0.03), curtainW), float(0.035), balCol), float(0.12), stairCol);
  const shopUp = shop.mul(front).mul(step(0.5, fi));
  const rearShop = shop.mul(float(1).sub(front)).mul(step(fi, 0.5));
  const wwS = mix(mix(ww, float(0.22), stairCol), float(0.36), shopUp);
  const botS = mix(mix(winBot, float(0.46), shopUp), float(0.68), rearShop);
  const topS = mix(mix(mix(winTop, float(0.93), stairCol), float(0.7), shopUp), float(0.85), rearShop);
  // view ray in façade space; u direction from screen derivatives so it always matches the uv
  const nW = normalWorld;
  const dp1 = dFdx(p), dp2 = dFdy(p), du1 = dFdx(u.x), du2 = dFdy(u.x);
  const tRaw = cross(dp2, nW).mul(du1).add(cross(nW, dp1).mul(du2));
  const tU = normalize(tRaw.sub(nW.mul(dot(nW, tRaw))).add(vec3(1e-5, 0, 1e-5)));
  const vIn = normalize(positionWorld.sub(cameraPosition));             // ray into the building
  const rx = dot(vIn, tU), ry = vIn.y, rz = max(dot(vIn, nW.negate()), 0.05);
  const blankSide = party;
  // roof-eaves / upper-storey overhang rain weathering along top of wall courses
  const eavesWash = smoothstep(0.86, 0.995, fv).mul(step(0.5, fi)).mul(isWall).mul(float(1).sub(curtainW)).mul(nz(vec2(u.x.mul(0.85), float(0.42)), 0.55).r.mul(0.55).add(0.45));
  wallCol = wallCol.mul(float(1).sub(eavesWash.mul(0.22)));
  const inWin = insideU(cu, wwS.mul(0.5), fcu).mul(between(fv, botS, topS, ffv)).mul(step(0.0, u.y)).mul(isWall).mul(float(1).sub(shop.mul(front).mul(step(fi, 0.5)))).mul(float(1).sub(blankSide));
  // frames and glass sit recessed back in the opening (15 cm on masonry houses/flats, 11 cm on render/office):
  // shift their coordinates by parallax and show the directionally shaded reveal where the shifted opening leaves
  const revDepth = mix(float(0.11), float(0.155), isBrickW.mul(isHouse.add(isFlats).min(1)));
  const rev = revDepth.div(rz).mul(float(1).sub(isInd)).mul(float(1).sub(curtainW));
  const cuS = cu.add(rx.mul(rev).div(sp)), fvS = fv.add(ry.mul(rev).div(fh));
  const opening = insideU(cuS, wwS.mul(0.5), fcu).mul(between(fvS, botS, topS, ffv));
  const reveal = inWin.mul(float(1).sub(opening));
  const topReveal = reveal.mul(step(topS, fvS));
  const botReveal = reveal.mul(step(fvS, botS));
  const fw = float(0.045).div(sp);                                 // ~6 cm uPVC frame
  const inner = insideU(cuS, wwS.mul(0.5).sub(fw), fcu).mul(between(fvS, botS.add(0.025), topS.sub(0.025), ffv)).mul(opening);
  // glazing bars: casement split for houses, transoms for offices
  const bar = isHouse.mul(lineAA(abs(cuS.sub(0.5)), fw.mul(0.5), fcu)).add(lineAA(abs(fvS.sub(mix(winBot, winTop, 0.72))), float(0.008), ffv).mul(isHouse))
    .add(isOffice.mul(lineAA(abs(fract(fvS.mul(2)).sub(0.5)), float(0.012), ffv.mul(2)))).min(1);
  const frame = inWin.mul(opening).mul(float(1).sub(inner)).add(inWin.mul(inner).mul(bar)).min(1);
  // shop street face: recessed glazing behind dark metallic/timber shopfront frame, crisper stallriser & fascia
  const shopG = shop.mul(front).mul(step(fi, 0.5)).mul(step(-0.08, u.y));
  const f0m = fh.mul(0.76);
  const f1m = fh.mul(0.92);
  const fascia0 = mix(float(0.74), f0m.div(fh), big);
  const fascia1 = mix(float(0.975), f1m.div(fh), big);
  const gBot = mix(float(0.15), mix(mix(mix(float(0.15), float(0.03), big), float(0.32), bank), float(0.4), isPub), hasBrand);
  const bayW = mix(float(1.7), float(3.1), big);
  const inBand = shopG.mul(between(fv, gBot, fascia0, ffv));
  const cellU = fract(u.x.div(bayW)), fcell = fU.div(bayW).mul(0.75);
  const shopRev = float(0.16).div(rz);
  const cellUS = cellU.add(rx.mul(shopRev).div(bayW)), fvShopS = fv.add(ry.mul(shopRev).div(fh));
  const shopOpen = between(cellUS, float(0.034), float(0.966), fcell).mul(between(fvShopS, gBot.add(0.01), fascia0.sub(0.012), ffv));
  const transom = lineAA(abs(fvShopS.sub(mix(gBot, fascia0, 0.66))), float(0.012), ffv);
  const shopFront = inBand.mul(shopOpen).mul(float(1).sub(transom));
  const shopReveal = inBand.mul(between(cellU, float(0.032), float(0.968), fcell)).mul(float(1).sub(shopOpen));
  const shopFrame = inBand.mul(float(1).sub(shopFront)).mul(float(1).sub(shopReveal));
  const doorHalf = mix(float(0.48), float(0.9), big);
  const doorCol = fract(seed.mul(0.6180339).add(0.137)).mul(5).floor();   // (v0.99: a hash the game can repeat exactly: a smashed door's splinters are its colour, buildingSmash.js)
  const hasDoor = isHouse.mul(front).mul(step(0.1, doorU));
  const du = abs(u.x.sub(doorU));
  const isDoor = hasDoor.mul(below(du, float(0.46), fU)).mul(below(u.y, float(2.05), fV)).mul(step(0, u.y));
  const doorFrame = hasDoor.mul(below(du, float(0.54), fU)).mul(below(u.y, float(2.13), fV)).mul(step(-0.05, u.y)).mul(float(1).sub(isDoor));
  const doorGlass = isDoor.mul(below(du, float(0.28), fU)).mul(between(u.y, float(1.25), float(1.85), fV));
  const doorZone = hasDoor.mul(step(du, 0.8)).mul(step(fi, 0.5));
  const doorRGB = sel(doorCol.lessThan(1), vec3(0.04, 0.06, 0.16), sel(doorCol.lessThan(2), vec3(0.32, 0.04, 0.05), sel(doorCol.lessThan(3), vec3(0.02, 0.02, 0.02),
    sel(doorCol.lessThan(4), vec3(0.06, 0.16, 0.08), vec3(0.82, 0.82, 0.8)))));
  // bay window panels: u 0..1 per light, v in metres per storey; stall riser, stone sill, frames, transom, lintel
  const bv = u.y.sub(floor(u.y.div(fh)).mul(fh)), bfu = fract(u.x);
  const bRiser = isBay.mul(step(bv, 0.5)), bSill = isBay.mul(step(0.5, bv)).mul(step(bv, 0.57));
  const bHead = isBay.mul(step(min(fh.sub(0.3), float(2.32)), bv));
  const fb = fU.mul(0.75);
  const bFrame = isBay.mul(float(1).sub(bRiser)).mul(float(1).sub(bSill)).mul(float(1).sub(bHead))
    .mul(float(1).sub(between(bfu, float(0.06), float(0.94), fb)).add(lineAA(abs(bv.sub(1.85)), float(0.035), fV)).min(1));
  const bGlass = isBay.mul(float(1).sub(bRiser)).mul(float(1).sub(bSill)).mul(float(1).sub(bHead)).mul(float(1).sub(bFrame));
  const glass = max(max(inWin.mul(inner).mul(float(1).sub(bar)), shopFront).mul(float(1).sub(isDoor)).mul(float(1).sub(doorZone)), max(bGlass, doorGlass));
  // ---- room interiors behind the glass (parallax box: back wall, side walls, floor, ceiling)
  // Upper-storey rooms use per-window column width `sp` (`cuS`, `fvS`); ground-floor shopfronts are open-plan
  // behind their mullions so upper-storey room partitions never slice vertically through shop windows.
  const isShopGlass = shopFront.greaterThan(0.5);
  const depth = sel(isShopGlass, float(6), float(3.2));
  const halfW = sp.mul(0.5);
  const x0 = cuS.sub(0.5).mul(sp), y0 = sel(isShopGlass, fvShopS.mul(fh), fvS.mul(fh));
  const tBack = depth.div(rz);
  const tSide = sel(isShopGlass, float(1e4), sel(rx.greaterThan(0), halfW.sub(x0), halfW.add(x0)).div(abs(rx).max(1e-3)));
  const tFloor = sel(ry.lessThan(0), y0.div(ry.negate().max(1e-3)), float(1e4));
  const tCeil = sel(ry.greaterThan(0), fh.sub(y0).div(ry.max(1e-3)), float(1e4));
  const tHit = min(min(tBack, tSide), min(tFloor, tCeil));
  const hitBack = step(tBack, tHit.add(1e-4)), hitSide = step(tSide, tHit.add(1e-4)).mul(float(1).sub(hitBack));
  const hitFloor = step(tFloor, tHit.add(1e-4)).mul(float(1).sub(hitBack)).mul(float(1).sub(hitSide));
  const roomSeed = sel(isShopGlass, h3(vec3(seed, float(0), float(0))), h3(vec3(seed, fi, ci)));
  const wallpaper = mix(vec3(0.55, 0.5, 0.42), vec3(0.42, 0.48, 0.5), h1(roomSeed.mul(91)));
  const room = sel(hitBack.greaterThan(0.5), wallpaper, sel(hitSide.greaterThan(0.5), wallpaper.mul(0.75), sel(hitFloor.greaterThan(0.5), vec3(0.22, 0.16, 0.12), vec3(0.75, 0.74, 0.7))));
  // furniture silhouettes in homes; continuous open-plan shelving with stock in shops
  const hy = y0.add(ry.mul(tHit)), hx = sel(isShopGlass, u.x.add(rx.mul(tHit)), x0.add(rx.mul(tHit))), hz = rz.mul(tHit);
  // (the room's fine detail fades to its average once a pixel covers more than a few centimetres of wall)
  const detail = float(1).sub(smoothstep(0.03, 0.1, max(fU, fV)));
  const furniture = hitBack.mul(float(1).sub(shopFront)).mul(step(hy, mix(float(0.7), float(1.1), roomSeed))).mul(step(abs(hx.sub(roomSeed.sub(0.5).mul(sp))), sp.mul(0.25))).mul(mix(float(0.15), float(0.6), detail));
  // what's in there, rendered in Blender (assets/shop/window.jpg, four rows from the bottom, each 4 m of wall repeating
  // and each place starting at its own point): a shop's stocked shelving 1.6 m high round its walls (tools/blender/
  // shelves.py), or the far wall 2.4 m high of a café, a takeaway or a pub, its counter or bar, staff, tables (eateries.py)
  const isCafe = step(35.5, brand).mul(step(brand, 41.5)).add(step(159.5, brand).mul(step(brand, 167.5)));
  const isFast = step(41.5, brand).mul(step(brand, 49.5)).add(step(167.5, brand));
  const eatery = isPub.add(isCafe).add(isFast).min(1);
  const row = isCafe.add(isFast.mul(2)).add(isPub.mul(3)), rowH = mix(float(1.6), float(2.4), eatery);
  const shelfZone = shopFront.mul(mix(hitBack.add(hitSide).min(1), hitBack, eatery)).mul(step(hy, rowH)).mul(detail);
  const along = sel(hitBack.greaterThan(0.5), hx, hz);
  const stock = texture(shopShelves, vec2(fract(along.div(4).add(roomSeed.mul(0.71))), row.add(hy.div(rowH).clamp(0.006, 0.994)).div(4))).rgb;
  let roomCol = room.mul(float(1).sub(furniture));
  // a shop's walls a mid grey (not the homes' wallpaper); a café's or a pub's warm
  roomCol = mix(roomCol, room.mul(mix(vec3(0.4, 0.4, 0.42), vec3(0.95, 0.78, 0.58), eatery)), shopFront);
  // above the shelves a shop is a dark bulkhead (and a dimmer ceiling between its lights), not more lit wall
  roomCol = mix(roomCol, vec3(0.05, 0.05, 0.055), shopFront.mul(float(1).sub(eatery)).mul(step(2.75, hy)).mul(hitBack.add(hitSide).min(1)));
  roomCol = mix(roomCol, roomCol.mul(0.5), shopFront.mul(float(1).sub(hitBack)).mul(float(1).sub(hitSide)).mul(float(1).sub(hitFloor)));
  roomCol = mix(roomCol, stock.mul(1.13), shelfZone);
  // strip lights across a shop's ceiling, and now and then someone browsing against the shelves
  const hitCeil = float(1).sub(hitBack).mul(float(1).sub(hitSide)).mul(float(1).sub(hitFloor));
  const strip = shopFront.mul(hitCeil).mul(step(fract(hz.div(1.6)), 0.12)).mul(step(abs(fract(hx.div(2.4)).sub(0.5)), 0.38));
  roomCol = mix(roomCol, vec3(2.2, 2.15, 2.0), strip);
  // A shopper pauses, crosses a bay and turns back. Keep feet on the shop floor.
  const aisle = hx.div(3.25).add(roomSeed.mul(3));
  const pid=floor(aisle), shopperSeed=h1(pid.add(roomSeed.mul(11)));
  const pOn=step(shopperSeed,.54);
  const browsePhase=U.t.mul(.48).add(shopperSeed.mul(37));
  const walkCycle=sin(browsePhase).mul(1.28).clamp(-1,1);
  const shopperX=fract(aisle).sub(.5).sub(walkCycle.mul(.31)).mul(3.25);
  const shopperY=hy.mul(shopperSeed.mul(.23).add(.92));
  const footSplit=abs(sin(walkCycle.mul(14))).mul(.15).add(.064);
  const legs=step(abs(abs(shopperX).sub(footSplit)),.067).mul(step(shopperY,.78));
  const torso=step(abs(shopperX),float(.21).sub(max(shopperY.sub(1.29),0).mul(.44))).mul(step(.74,shopperY)).mul(step(shopperY,1.5));
  const body=max(legs,torso).mul(step(0,shopperY));
  const head=step(length(vec2(shopperX,shopperY.sub(1.60))),.122);
  const person = shopFront.mul(float(1).sub(eatery)).mul(hitBack).mul(pOn).mul(body.add(head).min(1)).mul(detail);   // (an eatery's are in its picture)
  const coat = mix(vec3(0.08, 0.09, 0.12), vec3(0.35, 0.12, 0.1), h1(pid.mul(5.3)));
  roomCol = mix(roomCol, mix(coat, vec3(0.55, 0.4, 0.32), head.mul(0.9)), person);
  roomCol = roomCol.mul(exp(tHit.mul(-0.12)));
  // further off, the parallax room's walls, floor and ceiling (which swap as the view angle changes) settle to
  // the room's average, so distant windows don't flicker as you move
  roomCol = mix(wallpaper.mul(0.55), roomCol, float(1).sub(smoothstep(0.05, 0.18, max(fU, fV))));
  // varied pleated/draped curtains, sheer nets, and roller/Venetian blinds per upper room (never across shopfronts)
  const notShop = float(1).sub(shopFront);
  const rs2 = h1(roomSeed.mul(23.7)), rs3 = h1(roomSeed.mul(41.3));
  const winFracV = fvS.sub(botS).div(max(topS.sub(botS), 0.1)).clamp(0, 1);
  // gentle tie-back curve: fuller at the header, curved outward mid-height
  const drapeCurve = sin(winFracV.mul(3.14159)).mul(0.12).mul(step(0.4, rs2));
  const curtHalf = halfW.mul(mix(float(0.46), float(0.68), rs2).add(drapeCurve));
  const pleat = sin(x0.mul(28).add(roomSeed.mul(14))).mul(0.11).mul(detail).add(0.92);
  const curtain = isHouse.add(isFlats).min(1).mul(notShop).mul(step(roomSeed, 0.52)).mul(smoothstep(curtHalf.sub(fU), curtHalf.add(fU), abs(x0)));
  const nets = isHouse.add(isFlats).min(1).mul(notShop).mul(step(0.52, roomSeed)).mul(step(roomSeed, 0.72)).mul(float(0.48).add(sin(x0.mul(38)).mul(0.06).mul(detail)));
  const blindDrop = fh.mul(mix(float(0.42), float(0.84), h1(roomSeed.mul(7))));
  const homeBlind = isHouse.add(isFlats).min(1).mul(step(0.72, roomSeed)).mul(step(roomSeed, 0.88));
  const offBlind = isOffice.mul(step(roomSeed, 0.45));
  const blindMask = homeBlind.add(offBlind).min(1).mul(notShop).mul(smoothstep(blindDrop.sub(fV), blindDrop.add(fV), y0));
  const blindSlats = mix(float(0.82), step(0.32, fract(y0.mul(11))).mul(0.26).add(0.66), detail);
  const curtainCol = mix(mix(vec3(0.46, 0.34, 0.28), vec3(0.76, 0.72, 0.64), h1(roomSeed.mul(37))), vec3(0.32, 0.4, 0.46), step(0.72, rs3)).mul(pleat);
  const blindCol = mix(vec3(0.74, 0.72, 0.67), vec3(0.58, 0.62, 0.66), isOffice).mul(blindSlats);
  roomCol = mix(roomCol, curtainCol, curtain);
  roomCol = mix(roomCol, blindCol, blindMask);
  roomCol = mix(roomCol, vec3(0.78, 0.78, 0.76), nets);
  // subtle lintel top-shadow inside the upper window opening so glass reads recessed
  const winTopAO = smoothstep(topS.sub(0.085), topS, fvS).mul(inWin).mul(0.34);
  roomCol = roomCol.mul(float(1).sub(winTopAO));
  roomCol = mix(roomCol, fasciaCol, shopFront.mul(hasBrand).mul(0.14));
  // Independent occupancy so blinds and net curtains can also glow at night.
  const occupancy = mix(float(.045),float(.59),U.night);
  const lit = smoothstep(rs3.sub(.035),rs3.add(.035),occupancy).add(shopFront).min(1);
  const warm = mix(vec3(1.0, 0.665, 0.37), vec3(0.79, 0.885, 1.0), mix(step(.75,h1(roomSeed.mul(13))),float(1).sub(eatery).mul(.42).add(h1(seed.add(17)).mul(.4)),shopFront));
  // ---- roofs: photographic clay / slate / felt with moss and weathering
  const moss = nz(p.xz, 1 / 3.1).g;
  // UK roof coverings drawn course by course (building-visuals pass). The photographic library's 'slate' is timber
  // shingle and its 'clay' Spanish barrel tile, neither of which Berkshire roofs look like: here natural blue-grey
  // slate (30 x 22 cm exposed, broken bond), small plain clay tiles (16.5 x 10 cm, broken bond) or large concrete
  // interlocking tiles (33 x 33 cm, straight bond, a roll in each). The photo survives only as weathering grain.
  // u runs along the eaves and v up the slope, both in metres (tile worker).
  const slateR = sel(roofLayer.equal(int(L.roof_slate)), float(1), float(0));
  const plainR = step(h1(seed.add(5.7)), 0.42).mul(float(1).sub(slateR));
  const concR = float(1).sub(slateR).sub(plainR);
  const tW = mix(mix(float(0.33), float(0.165), plainR), float(0.3), slateR), tH = mix(mix(float(0.33), float(0.1), plainR), float(0.22), slateR);
  const tRow = floor(u.y.div(tH)), tUs = u.x.div(tW).add(fract(tRow.mul(0.5)).mul(float(1).sub(concR)));
  const tCol = floor(tUs), tcu = fract(tUs), tcv = fract(u.y.div(tH));
  const tJit = h3(vec3(tRow.mul(1.37), tCol.mul(0.71), seed.mul(0.013)));
  const tFoot = max(fU.div(tW), fV.div(tH));                      // how many tiles one pixel covers
  const tDet = float(1).sub(smoothstep(0.22, 0.65, tFoot));
  const tLip = smoothstep(0.72, 1.0, tcv).mul(0.42).add(float(1).sub(smoothstep(0.0, 0.1, tcv)).mul(-0.08));   // shadow under the next course
  const tJoint = float(1).sub(smoothstep(0.0, mix(float(0.045), float(0.02), concR), min(tcu, float(1).sub(tcu)))).mul(mix(float(0.5), float(0.25), concR));
  const tRoll = concR.mul(sin(tcu.mul(6.2832)).mul(0.1));
  const tShade = mix(float(0.86), float(1).sub(tLip).sub(tJoint).add(tRoll).add(tJit.sub(0.5).mul(mix(float(0.3), float(0.22), concR))), tDet);
  const slateBase = mix(vec3(0.048, 0.054, 0.066), vec3(0.075, 0.078, 0.092), r1).mul(mix(vec3(1), vec3(1.12, 0.98, 1.1), step(0.82, tJit).mul(tDet)));
  const plainBase = mix(mix(vec3(0.2, 0.074, 0.044), vec3(0.15, 0.06, 0.038), tJit.mul(tDet).add(r1.mul(0.4)).min(1)), vec3(0.13, 0.05, 0.03), step(0.9, tJit).mul(tDet).mul(0.7));
  const concBase = sel(r1.lessThan(0.4), vec3(0.09, 0.055, 0.04), sel(r1.lessThan(0.72), vec3(0.15, 0.062, 0.042), vec3(0.075, 0.075, 0.08)));
  const tileBase = slateBase.mul(slateR).add(plainBase.mul(plainR)).add(concBase.mul(concR));
  const grain = clamp(dot(wallTex, vec3(0.333)).div(dot(texture(albedoTex, vec2(0.5)).depth(layer).level(12).rgb, vec3(0.333)).max(0.02)), 0.6, 1.4);
  // ridge and hip tiles: plain half-rounds, a joint every 45 cm; the bay and hood roofs: the same covering, unpatterned
  const ridgeJ = float(1).sub(lineAA(abs(fract(u.x.div(0.45)).sub(0.5)).sub(0.5).abs(), float(0.03), fU.div(0.45)).mul(0.35));
  const pitchTiles = pEq(2);
  const roofTile = mix(tileBase.mul(mix(float(0.9), ridgeJ, pEq(9))).mul(mix(float(0.93), float(0.92), slateR)), tileBase.mul(tShade), pitchTiles).mul(mix(float(1), grain, 0.3));
  // lichen and moss gather on the tiles (less on slate), with batch-to-batch tone between houses
  const roofCol = roofTile.mul(mix(vec3(1), vec3(0.54, 0.79, 0.42), smoothstep(0.54, 0.79, moss).mul(mix(float(0.49), float(0.25), slateR)))).mul(h1(seed.add(9.9)).mul(0.30).add(0.81));
  // Overlapping felt strips are visible from low flight and fade before they alias.
  const lapDistance = abs(fract(u.x.mul(0.95).add(r1)).sub(0.5));
  const lap = float(1).sub(smoothstep(0.012, fU.add(0.045), lapDistance))
    .mul(float(1).sub(smoothstep(0.08, 0.45, fU)));
  const flatCol = wallTex.mul(moss.mul(0.18).add(0.91)).mul(float(1).sub(lap.mul(0.21))).mul(sel(step(3.5, cls).mul(step(0.5, r1)).greaterThan(0.5), vec3(1.5), vec3(0.85)));
  let albedo = wallCol.mul(isWall);
  const frameCol = sel(isOffice.greaterThan(0.5), vec3(0.12, 0.13, 0.14), sel(r3.lessThan(0.85), vec3(0.8, 0.79, 0.76), vec3(0.15, 0.12, 0.1)));
  albedo = mix(albedo, frameCol, frame.mul(float(1).sub(doorZone)));
  // directionally shaded window reveals: dark soffit under lintel, medium jambs, lit sill ledge
  const revShade = mix(mix(float(0.66), float(0.42), topReveal), float(0.86), botReveal);
  albedo = mix(albedo, wallCol.mul(revShade), reveal.mul(float(1).sub(shopFront)));
  const sill = insideU(cu, ww.mul(0.5).add(0.065), fcu).mul(between(fv, winBot.sub(0.055), winBot, ffv)).mul(isWall).mul(float(1).sub(isInd)).mul(float(1).sub(shopFront)).mul(float(1).sub(doorZone)).mul(step(0, u.y))
    .mul(float(1).sub(rearShop.max(blankSide))).mul(float(1).sub(shop.mul(front).mul(step(fi, 0.5)))).mul(float(1).sub(curtainW)).mul(float(1).sub(balCol)).mul(float(1).sub(stairCol));   // (only under a window that's there)
  // projecting stone sill: sunlit top bevel and slightly darker front nosing
  const sillTopBevel = between(fv, winBot.sub(0.016), winBot, ffv);
  const sillRGB = mix(vec3(0.58, 0.56, 0.51), vec3(0.74, 0.72, 0.67), sillTopBevel);
  albedo = mix(albedo, sillRGB, sill);
  // the panels under flats' windows: muted (weathered render, faded GRP, dark spandrel glass), and on about a
  // third of blocks none at all, just brick
  const panelCol = sel(r1.lessThan(0.25), vec3(0.38, 0.2, 0.15), sel(r1.lessThan(0.5), vec3(0.24, 0.25, 0.27), sel(r1.lessThan(0.7), vec3(0.16, 0.24, 0.25), sel(r1.lessThan(0.85), vec3(0.62, 0.61, 0.58), vec3(0.1, 0.1, 0.11)))));
  const flatPanel = isFlats.mul(step(0.34, h1(seed.add(79.3)))).mul(float(1).sub(stairCol)).mul(insideU(cu, ww.mul(0.5), fcu)).mul(between(fv, float(0.06), winBot.sub(0.04), ffv)).mul(isWall).mul(step(0, u.y)).mul(float(1).sub(shop.mul(front).mul(step(fi, 0.5))));
  albedo = mix(albedo, panelCol, flatPanel);
  // spandrels between a curtain wall's floors: a dark band at each slab
  const spandrel = curtainW.mul(isWall).mul(float(1).sub(between(fv, winBot, winTop, ffv))).mul(step(0, u.y)).mul(float(1).sub(shopG));
  albedo = mix(albedo, vec3(0.16, 0.18, 0.2), spandrel);
  // window glass: dark close to, but further off a window reads as a soft grey-blue (frames, nets, the sky in it),
  // not a black hole: whole streets of black windows looked forbidding
  const winFar = smoothstep(0.012, 0.06, max(fU, fV));
  albedo = mix(albedo, mix(mix(vec3(0.03, 0.034, 0.038), vec3(0.03, 0.06, 0.07), curtainW.add(ribbon.mul(0.5))), vec3(0.1, 0.11, 0.12), winFar.mul(0.6)), glass);
  albedo = mix(albedo, doorRGB, isDoor.mul(float(1).sub(doorGlass)));
  albedo = mix(albedo, frameCol, doorFrame);
  albedo = mix(albedo, vec3(0.012, 0.014, 0.016), doorGlass);
  // the flats' floor slabs as pale concrete bands, then the balconies in front of everything
  const flatWall = isFlats.mul(isWall).mul(step(0, u.y)).mul(float(1).sub(blankSide)).mul(float(1).sub(shop.mul(front).mul(step(fi, 0.5))));
  const slabs = flatWall.mul(step(h1(seed.add(76.3)), 0.5)).mul(step(0.5, fi)).mul(below(fv, float(0.075), ffv));
  albedo = mix(albedo, vec3(0.62, 0.61, 0.58), slabs);
  const balU = insideU(cu, ww.mul(0.5).add(0.1), fcu);
  const balRail = balCol.mul(flatWall).mul(balU).mul(below(fv, float(0.37), ffv));
  const balSlab = balCol.mul(flatWall).mul(insideU(cu, ww.mul(0.5).add(0.12), fcu)).mul(below(fv, float(0.05), ffv));
  const bStyle = h1(seed.add(77.7));
  const railBars = lineAA(abs(fract(u.x.div(0.12)).sub(0.5)), float(0.09), fU.div(0.12)).mul(float(1).sub(smoothstep(0.03, 0.08, fU)));
  const topRail = between(fv, float(0.34), float(0.37), ffv);
  const balOcc = balRail.mul(sel(bStyle.lessThan(0.35), float(0.55), sel(bStyle.lessThan(0.7), railBars.mul(0.6).add(0.15), float(1))));
  const balRGB = sel(bStyle.lessThan(0.35), vec3(0.08, 0.12, 0.13), sel(bStyle.lessThan(0.7), vec3(0.06, 0.065, 0.07), mix(vec3(0.82, 0.82, 0.8), panelCol, step(0.5, h1(seed.add(78.1))))));
  albedo = mix(albedo, balRGB, balOcc);
  albedo = mix(albedo, vec3(0.1, 0.1, 0.11), balRail.mul(topRail));
  albedo = mix(albedo, vec3(0.7, 0.69, 0.66), balSlab);
  albedo = albedo.add(roofCol.mul(isRoof).mul(float(1).sub(pEq(9).mul(0.3)))).add(flatCol.mul(isFlat)).add(wallTex.mul(isChim));
  // trims (uPVC white mostly; black or stained timber on some), gutters, soffits, clay pots, bay windows
  const trimCol = sel(r3.lessThan(0.8), vec3(0.74, 0.73, 0.7), sel(r3.lessThan(0.93), vec3(0.035, 0.035, 0.04), vec3(0.17, 0.1, 0.055)));
  const gutterCol = sel(r1.lessThan(0.22), vec3(0.75), vec3(0.03, 0.03, 0.032));
  albedo = albedo.add(trimCol.mul(isTrim)).add(gutterCol.mul(isGutter)).add(trimCol.mul(0.92).mul(isSoffit)).add(vec3(0.42, 0.2, 0.1).mul(isPot));
  // pub sign: the pub's colours in a gilt-edged frame with a pale roundel; ironwork black; awnings striped in the
  // shop's colour and cream (or plain on some), the valance (v < 0) scalloped; baskets of trailing flowers
  const bdU = min(u.x, float(0.95).sub(u.x)), bdV = min(u.y, float(1).sub(u.y));
  const gilt = float(1).sub(smoothstep(0.035, 0.05, min(bdU, bdV.mul(0.78))));
  const roundel = float(1).sub(smoothstep(0.2, 0.22, length(vec2(u.x.sub(0.475), u.y.sub(0.5).mul(0.78)))));
  const boardCol = mix(mix(fasciaCol.mul(0.8), vec3(0.75, 0.68, 0.5), roundel.mul(0.85)), vec3(0.62, 0.45, 0.12), gilt);
  const awnStripe = step(0.5, fract(u.x.div(mix(float(.23),float(.48),h1(seed.add(2.8)))))).mul(step(0.35, h1(seed.add(31.3))));
  const awnCol = mix(fasciaCol.mul(0.85).max(vec3(0.03)), vec3(0.78, 0.74, 0.62), awnStripe).mul(mix(float(1), float(0.82), step(u.y, float(0))));
  const scallop = step(0.0, u.y).max(step(abs(fract(u.x.div(0.3)).sub(0.5)).mul(0.3), u.y.add(0.22).sub(0.06)));
  const bloom = nz(p.xz.add(vec2(p.y, p.y.mul(0.7))), 1 / 0.25);
  const basketCol = mix(vec3(0.05, 0.13, 0.04), mix(vec3(.85,.034,.135), mix(vec3(.94,.52,.04),vec3(.74,.29,.84),r1), step(0.5, bloom.g)), step(0.55, bloom.r));
  // shopfront joinery: pilasters, consoles and cornice painted a dark shade of the shop's colour (stone-white on some)
  const joinCol = mix(mix(vec3(0.03, 0.032, 0.035), fasciaCol.mul(0.45), hasBrand.mul(0.7)), vec3(0.62, 0.6, 0.55), step(0.78, h1(seed.add(52.1))));
  albedo = albedo.add(joinCol.mul(isJoin));
  albedo = albedo.add(boardCol.mul(isBoard)).add(vec3(0.018, 0.018, 0.02).mul(isIron)).add(awnCol.mul(scallop.mul(0.25).add(0.75)).mul(isAwn)).add(basketCol.mul(isBasket));
  // lintels over house and flat windows on brick: a soldier course of upright bricks (or a stone head on some)
  const brickWall = float(1).sub(isRender).sub(isPeb).mul(sel(wallLayer.equal(int(L.cladding)), float(0), float(1)));
  const lintel = insideU(cu, ww.mul(0.5).add(0.05), fcu).mul(between(fv, winTop, winTop.add(float(0.21).div(fh)), ffv)).mul(isWall).mul(isHouse.add(isFlats).min(1)).mul(step(0, u.y))
    .mul(float(1).sub(blankSide)).mul(float(1).sub(shop.mul(front).mul(step(fi, 0.5)))).mul(float(1).sub(balCol)).mul(float(1).sub(stairCol)).mul(float(1).sub(doorZone)).mul(brickWall);
  const soldier = float(1).sub(lineAA(abs(fract(u.x.div(0.075)).sub(0.5)), float(0.06), fU.div(0.075)).mul(0.35).mul(float(1).sub(smoothstep(0.02, 0.05, fU))));
  const stoneHead = step(0.7, h1(seed.add(44.4)));
  albedo = mix(albedo, mix(wallCol.mul(0.8).mul(soldier), vec3(0.52, 0.49, 0.43), stoneHead), lintel);
  // subtle top lintel cast shadow along the underside of the lintel/head and upper window frame
  const lintelShadow = insideU(cu, wwS.mul(0.5).add(0.02), fcu).mul(between(fv, topS.sub(0.032), topS.add(0.008), ffv)).mul(isWall).mul(step(0, u.y))
    .mul(float(1).sub(blankSide)).mul(float(1).sub(curtainW)).mul(float(1).sub(doorZone)).mul(float(1).sub(shop.mul(front).mul(step(fi, 0.5))));
  albedo = albedo.mul(float(1).sub(lintelShadow.mul(0.34)));
  // and the shadow a projecting stone sill throws on the brick under it (+ soft rain-drip staining under sill corners)
  const sillShadow = insideU(cu, ww.mul(0.5).add(0.065), fcu).mul(between(fv, winBot.sub(0.115), winBot.sub(0.052), ffv)).mul(isWall).mul(isHouse.add(isFlats).add(isOffice.mul(float(1).sub(curtainW))).min(1)).mul(step(0, u.y)).mul(float(1).sub(blankSide)).mul(float(1).sub(doorZone)).mul(float(1).sub(shop.mul(front).mul(step(fi, 0.5))));
  const sillGrad = smoothstep(winBot.sub(0.115), winBot.sub(0.052), fv);
  albedo = albedo.mul(float(1).sub(sillShadow.mul(sillGrad.mul(0.28).add(0.12))));
  albedo = albedo.add(isBay.mul(mix(mix(mix(vec3(0.012, 0.014, 0.016), trimCol, bFrame.add(bHead).min(1)), vec3(0.68, 0.66, 0.6), bSill), wallCol, bRiser)));
  // ground floor of a shop is a sharp commercial shopfront: crisper fascia contrast, stallriser with kickplate & cill, recessed glazing
  const fascia = shopG.mul(between(fv, fascia0, fascia1, ffv));
  const plainFascia = mix(mix(vec3(.024,.12,.135),vec3(.06,.08,.22),r1),mix(vec3(.34,.064,.046),vec3(.24,.054,.17),r1),step(.5,h1(seed.add(32))));
  const fasciaRGB = mix(plainFascia, fasciaCol, hasBrand);
  albedo = mix(albedo, vec3(0.82, 0.83, 0.84), shopG);
  albedo = mix(albedo, fasciaRGB.mul(mix(float(0.88), float(1.06), smoothstep(fascia0, fascia1, fv))), fascia);
  // crisp cornice & drip shadow under the fascia board
  const crown = shopG.mul(smoothstep(fascia1.sub(ffv), fascia1.add(ffv), fv));
  const fasciaDrop = shopG.mul(between(fv, fascia0.sub(0.038), fascia0, ffv));
  albedo = mix(albedo, vec3(0.76, 0.77, 0.78), crown);
  // big stores and sheds: profiled steel cladding (vertical ribs every 30 cm) in two tones split by a
  // brand-coloured stripe, over a brick plinth with a flashing on top, rather than one flat pale slab
  // (the 30 cm ribs fade to their average once a pixel covers a third of one: they made moire that crawled)
  const ribs = smoothstep(0.3, 0.46, abs(fract(u.x.div(0.3)).sub(0.5)));
  const ribShade = mix(float(1.0), float(1.04).sub(ribs.mul(0.13)).sub(below(fract(u.x.div(0.3)), float(0.06), fU.div(0.3)).mul(0.06)), float(1).sub(smoothstep(0.03, 0.1, fU)));
  const splitY = mix(float(4.2), float(5.4), r2);
  const stripeB = below(abs(u.y.sub(splitY)), float(0.2), fV);
  const cladTop = mix(vec3(0.78, 0.79, 0.8), vec3(0.62, 0.66, 0.7), step(0.6, r1));
  const cladLow = mix(vec3(0.42, 0.44, 0.47), vec3(0.2, 0.26, 0.24), step(0.7, r3));
  let cladCol = mix(cladTop, cladLow, step(u.y, splitY)).mul(ribShade);
  cladCol = mix(cladCol, mix(vec3(0.16, 0.3, 0.42), fasciaCol.mul(0.85), hasBrand), stripeB);
  cladCol = mix(cladCol, vec3(0.62, 0.63, 0.64), lineAA(abs(u.y.sub(2.05)), float(0.05), fV));      // plinth flashing
  cladCol = mix(cladCol, wallCol.mul(0.9), below(u.y, float(2.0), fV));                            // brick plinth
  const bigTop = big.mul(front).mul(step(0.5, fi)).mul(isWall);
  albedo = mix(albedo, cladTop.mul(ribShade), bigTop);
  const stallCol = mix(mix(mix(vec3(0.13, 0.135, 0.145), fasciaCol.mul(0.5), big), vec3(0.42, 0.4, 0.37), bank), fasciaCol.mul(0.55).max(vec3(0.02)), isPub);
  const stall = shopG.mul(step(-0.08, u.y)).mul(below(fv, gBot, ffv));
  const stallKick = stall.mul(below(fv, float(0.038), ffv));
  const stallCill = stall.mul(between(fv, gBot.sub(0.022), gBot, ffv));
  const stallPanel = stall.mul(float(1).sub(stallKick)).mul(float(1).sub(stallCill)).mul(lineAA(abs(fract(u.x.div(0.85)).sub(0.5)), float(0.025), fU.div(0.85))).mul(detail);
  const stallBase = mix(vec3(0.16, 0.165, 0.175), stallCol, hasBrand).mul(float(1).sub(stallPanel.mul(0.22)));
  albedo = mix(albedo, mix(mix(stallBase, vec3(0.04, 0.042, 0.046), stallKick), stallBase.mul(1.25).add(vec3(0.06)), stallCill), stall);
  const frameB = mix(vec3(0.05, 0.055, 0.06), mix(vec3(0.05, 0.055, 0.06), fasciaCol.mul(0.26), 0.35), hasBrand.mul(float(1).sub(big)));
  const sHalf = doorHalf;
  const sDoor = shopG.mul(step(0.4, doorU)).mul(below(abs(u.x.sub(doorU)), sHalf, fU)).mul(step(0.02, u.y)).mul(below(u.y, floorH.mul(fascia0), fV));
  const sFrame = shopG.mul(step(0.4, doorU)).mul(below(abs(u.x.sub(doorU)), sHalf.add(0.08), fU)).mul(step(-0.02, u.y)).mul(below(u.y, floorH.mul(fascia0).add(0.04), fV)).mul(float(1).sub(sDoor));
  // a pub's front is painted timber in its own colours, small-paned, with etched glass in the lower lights
  const frameP = mix(frameB, fasciaCol.mul(0.72).max(vec3(0.02)), isPub);
  albedo = mix(albedo, frameP, shopFrame.add(sFrame).min(1));
  albedo = mix(albedo, frameP.mul(0.48), shopReveal.mul(float(1).sub(sDoor)));
  albedo = mix(albedo, vec3(0.055, 0.065, 0.072), shopFront.add(sDoor).min(1));
  albedo = albedo.mul(float(1).sub(fasciaDrop.mul(0.36)));
  const pubV = fv.sub(gBot).div(max(fascia0.sub(gBot), 0.05));
  const pubBars = isPub.mul(shopFront).mul(max(lineAA(abs(fract(cellU.mul(3)).sub(0.5)).sub(0.5).abs(), float(0.035), fcell.mul(3)), lineAA(abs(pubV.sub(0.5)), float(0.018), ffv.mul(3)))).mul(float(1).sub(sDoor));
  const etched = isPub.mul(shopFront).mul(below(pubV, float(0.5), ffv)).mul(float(1).sub(pubBars)).mul(float(1).sub(sDoor));
  albedo = mix(mix(albedo, vec3(0.32, 0.34, 0.33), etched.mul(0.6)), frameP, pubBars);
  const shed = blankSide.mul(isWall).mul(float(1).sub(min(glass.add(frame), float(1))));
  albedo = mix(albedo, cladCol, shed);
  const mossFoot = isWall.mul(float(1).sub(shopG)).mul(float(1).sub(glass.add(frame).min(1))).mul(smoothstep(1.15, -0.1, u.y)).mul(smoothstep(0.42, 0.8, dampWall.g));   // façade uv: p.xz is constant down a wall and drew stripes
  albedo = mix(albedo, vec3(0.14, 0.2, 0.09), mossFoot.mul(0.5));
  const trimAll = isTrim.add(isGutter).add(isSoffit).add(isPot).add(bFrame).add(bHead).add(bSill).add(doorFrame).add(isBoard).add(isIron).add(isAwn).add(isBasket).add(isJoin).min(1);
  // wetness: roofs collect rain first and darken / gloss
  const wet = U.wet;
  albedo = albedo.mul(mix(float(1), mix(float(0.8), float(0.6), isRoof.add(isFlat)), wet));
  albedo = mix(albedo, SNOW, snowOn(nW, p).mul(isRoof.add(isFlat).min(1)));   // snow on the roofs
  const d = sDetail(layer, uvm);
  // (v1.2) round a hole a car's knocked in the wall: the broken masonry at its edge, brick dust and grime spreading
  // out over the wall, cracks running off it; and the windows near it smashed (dark, crazed, no reflection)
  const BRc = breachAt(p), bRim = BRc.y, bNear = BRc.z;
  const rimN = nz(vec2(u.x, u.y), 1 / 0.6);
  const rawEdge = float(1).sub(smoothstep(0.02, 0.13, bRim.add(rimN.r.sub(0.5).mul(0.1)))).mul(isWall);
  const dusty = float(1).sub(smoothstep(0.08, 0.85, bRim.add(rimN.g.sub(0.5).mul(0.35)))).mul(isWall);
  const crack = float(1).sub(smoothstep(0.0, 0.022, abs(rimN.b.sub(0.5)))).mul(float(1).sub(smoothstep(0.25, 1.4, bRim))).mul(isWall).mul(float(1).sub(glass));
  albedo = mix(albedo, albedo.mul(0.62).add(vec3(0.06, 0.055, 0.05)), dusty.mul(0.75));
  albedo = mix(albedo, mix(vec3(0.33, 0.15, 0.09), vec3(0.45, 0.43, 0.4), step(0.5, rimN.a)).mul(rimN.r.mul(0.5).add(0.6)), rawEdge);
  albedo = albedo.mul(float(1).sub(crack.mul(0.6)));
  // (v1.2.2) a rocket's soot: black at the hole's edge, streaked up the wall above it, thinning out in a ragged ring
  const sootK = BRc.w.mul(rimN.r.mul(0.6).add(0.55)).mul(isWall.add(glass).add(trimAll).min(1)).clamp(0, 1);
  albedo = mix(albedo, vec3(0.025, 0.022, 0.02), sootK.mul(0.92));
  // (v1.2.3) a building on fire (buildingDamage.js BuildingFire): soot over its walls in plumes up from the windows,
  // and its windows glowing orange, flickering, from the fire inside
  const bfIn = float(1).sub(smoothstep(U.bFire.z.mul(0.8), U.bFire.z.mul(1.08), length(p.xz.sub(U.bFire.xy))));
  const bfN = nz(vec2(p.x.add(p.z).mul(0.7), p.y.mul(0.25)), 1 / 1.6).r;
  albedo = mix(albedo, vec3(0.02, 0.018, 0.016), bfIn.mul(U.bFire.w).mul(bfN.mul(0.7).add(0.45)).clamp(0, 0.92));
  const bfGlow = glass.mul(bfIn).mul(U.bFireHeat).mul(step(0.3, h1(roomSeed.mul(5.1)))).mul(sin(U.t.mul(9).add(p.x.mul(1.3))).mul(0.15).add(sin(U.t.mul(23).add(p.z)).mul(0.08)).add(0.8));
  const smashed = glass.mul(bNear);
  const web = float(1).sub(smoothstep(0.0, 0.035, abs(fract(rimN.g.mul(7)).sub(0.5)).sub(0.44).abs())).mul(smashed);
  albedo = mix(mix(albedo, vec3(0.012, 0.012, 0.014), smashed.mul(0.75)), vec3(0.42, 0.45, 0.46), web.mul(0.55));
  m.colorNode = albedo.mul(cloudShadow(p));
  // per-building roughness variation + damp splashback roughness; shop glass kept anti-glare (v0.68)
  const bldgRoughVar = h1(seed.add(29.1)).sub(0.5).mul(0.12).mul(isWall);
  const baseRough = d.b.mul(0.32).add(0.62).add(bldgRoughVar).add(splash.mul(0.08)).clamp(0.45, 0.96);
  m.roughnessNode = mix(mix(mix(mix(baseRough, float(0.35), wet.mul(isRoof.add(isFlat).add(isWall.mul(0.4)))), float(0.4), trimAll), float(0.46), shopFrame.add(sFrame).add(stall).min(1)), mix(float(0.18), float(0.28), shopFront), glass.add(isDoor.mul(0.6)).min(1));
  m.metalnessNode = float(0);
  m.envMapIntensity = 0.24;
  // glass mirrors the sky map, which has no street in it: towards the horizon (a shop window seen along the
  // parade, a block's windows from below) occlude that reflection, as the buildings and trees opposite would
  const rW = reflect(viewDir().negate(), nW);
  // (v0.68 / v0.73) looking level, a window mirrors the street and the houses opposite rather than open sky;
  // held down further on shopfronts so plate glass shows stocked interiors cleanly without white horizon glare.
  const graze = pow(float(1).sub(max(dot(nW, viewDir()), 0)), 3);
  m.aoNode = mix(float(1), smoothstep(-0.05, 0.4, rW.y).mul(0.72).add(0.18).mul(float(1).sub(graze.mul(0.6))), glass.add(doorGlass).min(1));
  // (v1.0) contact AO up the foot of a wall: the ground's, read just outside the wall, fading out over the first 2.2 m
  // (u.y: height above the wall's base); roofs and everything else on the building untouched
  { const aoG = contactAO(vec3(p.x.add(nW.x.mul(0.55)), p.y, p.z.add(nW.z.mul(0.55))));
    m.aoNode = m.aoNode.mul(mix(float(1), mix(aoG, float(1), smoothstep(0, 2.2, u.y)), isWall)); }
  const plain = glass.add(frame).add(isDoor).add(sill).add(trimAll).add(balRail).add(slabs).min(1);
  m.normalNode = perturb(nW, d, mix(float(1.0), float(0.7), isRender).mul(float(1).sub(plain)).mul(float(1).sub(isRoof.mul(0.8))));
  const refl = skyReflection(p, nW, glass.mul(float(1).sub(balOcc)).mul(float(1).sub(graze.mul(0.62))).mul(mix(float(0.5), float(0.9), h1(roomSeed.mul(17.3)).max(shopFront))).mul(mix(mix(float(0.52), float(0.88), curtainW.add(ribbon.mul(0.5))), float(0.10), shopFront)).add(wet.mul(isRoof).mul(0.25)));
  const daylight = float(1).sub(U.night).mul(mix(float(0.07), float(0.04), U.cover));
  // ceiling light: brighter towards the top of the room and the back wall
  const pool = hy.div(fh).mul(0.6).add(0.55).mul(mix(float(0.8), float(1.15), hitBack));
  const lamp = lit.mul(mix(float(0.55), mix(float(.38),float(.74).add(h1(seed.add(7)).mul(.34)),U.night), shopFront)).mul(pool);
  const shopDay = shopFront.add(sDoor).min(1).mul(float(1).sub(U.night)).mul(0.36);
  const seeIn = max(glass, sDoor).mul(float(1).sub(balOcc));
  // glass passes less of the room behind it the more obliquely it's seen (and reflects more): a shop window
  // seen along the street is mostly reflection, not a pale wash of lit shelves
  const transm = float(1).sub(pow(float(1).sub(max(dot(nW, viewDir()), 0)), 2).mul(0.82));
  const interior = roomCol.mul(seeIn).mul(warm.mul(lamp).add(daylight).add(shopDay)).mul(transm);
  // what glass seen side-on mirrors instead of the sky: the street, the houses and trees opposite (a mid tone, so
  // windows along a road aren't black)
  const streetRefl = glass.mul(float(1).sub(smoothstep(-0.05, 0.35, rW.y))).mul(float(1).sub(U.night.mul(0.85))).mul(float(1).sub(shopFront.mul(0.6)));
  m.emissiveNode = interior.add(refl).mul(float(1).sub(smashed.mul(0.7))).add(vec3(1.6, 0.55, 0.12).mul(bfGlow)).add(boardCol.mul(isBoard).mul(U.night).mul(0.5)).add(vec3(U.horizon).mul(0.05).mul(streetRefl)).add(lightPool(p).mul(albedo)).add(fascia.mul(fasciaCol).mul(U.night).mul(.43));
  // the real interior of an enterable building you're stood near shows through its ground-floor windows (interiors.js
  // showcase): the panes there are cut away, so what you see from the street is what you walk into
  // A pane is cut only where the view through it goes on into the room's box (its plan, floor to ceiling): at a glancing
  // angle past the room's end you'd otherwise see out through the back of the building
  const showRect = (o, X, Y, WD, on) => {
    const d = p.xz.sub(o), lx = dot(d, X), ly = dot(d, Y);
    const near = on.mul(step(-0.8, lx)).mul(step(lx, WD.x.add(0.8))).mul(step(-0.8, ly)).mul(step(ly, WD.y.add(0.8))).mul(step(WD.z.sub(0.3), p.y)).mul(step(p.y, WD.z.add(WD.w)));
    const c = cameraPosition.xz.sub(o), cl = vec3(dot(c, X), cameraPosition.y, dot(c, Y));
    const v = p.sub(cameraPosition), dl = vec3(dot(v.xz, X), v.y, dot(v.xz, Y));       // camera to pane, in the room's frame
    const inv = vec3(1, 1, 1).div(dl.add(step(abs(dl), vec3(1e-5)).mul(1e-4)));
    const t0 = vec3(0, WD.z, 0).sub(cl).mul(inv), t1 = vec3(WD.x, WD.z.add(WD.w), WD.y).sub(cl).mul(inv);
    const tn = max(max(min(t0.x, t1.x), min(t0.y, t1.y)), min(t0.z, t1.z)), tf = min(min(max(t0.x, t1.x), max(t0.y, t1.y)), max(t0.z, t1.z));
    return near.mul(step(tn, tf)).mul(step(1.02, tf));   // (the pane's at t = 1: the room's still ahead of it)
  };
  const showCut = max(showRect(U.shO0, U.shX0, U.shY0, U.shWD0, U.shOn0), showRect(U.shO1, U.shX1, U.shY1, U.shWD1, U.shOn1)).mul(step(0.5, glass));
  m.maskNode = indoorCut(positionWorld).and(showCut.lessThan(0.5)).and(BRc.x.lessThan(0.5)).and(razeCut(positionWorld));
  return m;
}

// --- trees (instanced leaf-card crowns built in vegetation.js) ------------------------------
export { treeMaterials } from './vegetation.js';

// --- simple lit/unlit helpers --------------------------------------------------------------
export function lampMaterial() {
  const m = std({ roughness: 0.6, metalness: 0.4 });
  const head = attribute('lampHead', 'float');
  m.colorNode = mix(vec3(0.3, 0.31, 0.32), vec3(0.9, 0.85, 0.7), head);
  // (v0.98) the lantern lit close to; from 45 m out, where it's only a pixel or two across and its bright emissive
  // shimmered and sparkled from frame to frame (the bloom made it worse), it hands over to the steady glow billboard
  // (lampGlow.js), which never gets smaller than a few pixels
  m.emissiveNode = vec3(1.0, 0.78, 0.5).mul(head).mul(U.night).mul(5).mul(float(1).sub(smoothstep(45, 85, length(positionWorld.xz.sub(cameraPosition.xz)))));
  return m;
}
