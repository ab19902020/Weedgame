// Snapdragon Game Super Resolution (v1.0): Qualcomm's single-pass spatial upscaler (SGSR 1, BSD-3-Clause,
// github.com/SnapdragonStudios/snapdragon-gsr), ported to TSL. It is the graphics lab's default upscaler
// (gfxLab.js 'upscaler'); FSR 1 is the other choice.
//
// Why: FSR 1 (three's FSR1Node) is two full-screen passes at the output resolution (EASU into one buffer, RCAS into
// another) before the final draw reads it. GSR runs inside that final draw: one bilinear sample of the low-res image
// and, only where there is an edge, twelve texel loads and a Lanczos-shaped reconstruction of the luma (green, as
// Qualcomm's "mode 1"), whose difference from the bilinear sample is added back to the colour. Flat areas (most of a
// frame: sky, road, walls) cost one sample. That is two whole-screen writes and reads less every frame, which is what
// a phone's tiled GPU pays most for.
//
// Taps, round the base texel f (pp = uv·size − ½, f = floor(pp)), as FSR's EASU names them:
//       b c
//     e f g h
//     i j k l
//       n o
import { Fn, float, vec2, vec3, vec4, ivec2, int, uv, floor, abs, max, min, clamp, If, textureSize, textureLoad } from 'three/tsl';

const EDGE_THRESHOLD = 8 / 255;   // below this the bilinear sample stands (Qualcomm's default)
const EDGE_SHARPNESS = 2.0;       // Qualcomm's default
const MAX_DELTA = 23 / 255;       // "smooth high contrast input"

// Qualcomm's polynomial approximation of Lanczos 2 on the squared distance
const fastLanczos2 = x => { const wA = x.sub(4); return x.mul(wA).sub(wA).mul(wA.mul(wA)); };

export function gsr(textureNode, { threshold = EDGE_THRESHOLD, sharpness = EDGE_SHARPNESS } = {}) {
  const inputTex = textureNode.value;
  return Fn(() => {
    const tUV = uv();
    const isz = ivec2(textureSize(textureNode)).toConst();
    const size = vec2(isz).toConst();
    const color = textureNode.sample(tUV).rgb.toVar();
    const pp = tUV.mul(size).sub(0.5).toConst();
    const fp = floor(pp).toConst();
    const f = pp.sub(fp).toConst();
    const ifp = ivec2(int(fp.x), int(fp.y)).toConst();
    const hi = isz.sub(ivec2(1, 1)).toConst();
    const tap = (dx, dy) => textureLoad(inputTex, clamp(ifp.add(ivec2(dx, dy)), ivec2(0, 0), hi)).g;
    const fL = tap(0, 0).toConst(), gL = tap(1, 0).toConst(), jL = tap(0, 1).toConst(), kL = tap(1, 1).toConst();
    const cG = color.g;
    // Qualcomm's edge vote (two of the inner four against the centre), widened to all four so no diagonal edge slips
    const vote = abs(gL.sub(fL)).add(abs(jL.sub(fL))).add(abs(kL.sub(gL))).add(abs(cG.sub(fL))).add(abs(cG.sub(kL))).mul(0.6);
    If(vote.greaterThan(threshold), () => {
      const mean = fL.add(gL).add(jL).add(kL).mul(0.25).toConst();
      // offsets of the twelve taps and their luma less the mean
      const T = [[0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2]]
        .map(([x, y]) => [x, y, (x === 0 && y === 0 ? fL : x === 1 && y === 0 ? gL : x === 0 && y === 1 ? jL : x === 1 && y === 1 ? kL : tap(x, y)).sub(mean).toConst()]);
      let sum = float(0);
      for (const t of T) sum = sum.add(abs(t[2]));
      const std = float(2.181818).div(max(sum, 1e-5)).toConst();
      const wSum = float(0).toVar(), ySum = float(0).toVar();
      for (const [x, y, c] of T) {
        const dx = f.x.sub(x), dy = f.y.sub(y);
        const w = fastLanczos2(dx.mul(dx).add(dy.mul(dy)).mul(0.55).add(clamp(abs(c).mul(std), 0, 1))).toConst();
        wSum.addAssign(w); ySum.addAssign(w.mul(c));
      }
      const in4 = [T[3][2], T[4][2], T[7][2], T[8][2]];
      const max4 = max(max(in4[0], in4[1]), max(in4[2], in4[3])), min4 = min(min(in4[0], in4[1]), min(in4[2], in4[3]));
      const finalY = clamp(ySum.div(wSum).mul(sharpness), min4, max4);
      const dY = clamp(finalY.sub(cG.sub(mean)), -MAX_DELTA, MAX_DELTA);
      color.assign(clamp(color.add(vec3(dY)), 0, 1));
    });
    return vec4(color, 1);
  })();
}
