// (v1.6.2) Caustics: the sun's light focused by the waves into a rippling net over whatever's under the water (the
// seabed in materials.js, the rocks and weed in underwater.js). Worked out in the shader from a few sines, two nets
// at different sizes drifting different ways, with no texture to read: the sea floor fills much of the screen down
// there, and a phone affords a few sums more readily than another texture fetch. 0 (no light) .. ~1 (on a line).
import { Fn, float, vec2, sin, cos, abs, pow } from 'three/tsl';

const net = (q0, t, s, k) => {
  let q = q0.mul(s);
  q = q.add(vec2(sin(q.y.mul(1.31).add(t.mul(0.53 * k))), cos(q.x.mul(1.17).sub(t.mul(0.47 * k)))).mul(0.62));
  q = q.add(vec2(sin(q.y.mul(1.63).sub(t.mul(0.39 * k))), cos(q.x.mul(1.89).add(t.mul(0.61 * k)))).mul(0.38));
  return pow(float(1).sub(abs(sin(q.x).add(sin(q.y)).mul(0.5))), 6);
};
export const caustic = Fn(([xz, t]) => net(xz, t, 0.9, 1).mul(0.65).add(net(xz.add(vec2(17.3, -9.1)), t, 1.55, -1.3).mul(0.45)));
