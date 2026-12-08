// (v1.2.3) What a burnt-out car looks like, shared by the three car shaders (carModel.js, vehicles.js, heroCars.js).
// A car that's burnt out isn't simply black. The paint goes first, blistering and flaking off; where the fire was
// hottest (the cabin, the bonnet over the engine, the roof) the bare steel is left a pale grey-white oxide ash; low down,
// round the wheel arches and sills where the smoke rolled up, it's soot black; and the steel starts rusting within
// hours, orange-brown in blooms and in streaks run down from the edges. Here and there a straw-blue heat tint, and a
// last fleck of the original paint where it was coolest (the bottom of a door).
// lp: a position on the car (its own frame, metres), nUp: how much the surface faces up (normal y), paint: its colour,
// k: 1 the panels (0 trim, lamps, plastics: those just go black)
import { Fn, vec3, float, mix, smoothstep, step, sin, fract, floor, dot, abs } from 'three/tsl';

const h3 = p => fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))).mul(43758.5453));
const vn = p => {
  const i = floor(p), f = fract(p), u = f.mul(f).mul(float(3).sub(f.mul(2)));
  const a = h3(i), b = h3(i.add(vec3(1, 0, 0))), c = h3(i.add(vec3(0, 1, 0))), d = h3(i.add(vec3(1, 1, 0)));
  const e = h3(i.add(vec3(0, 0, 1))), f2 = h3(i.add(vec3(1, 0, 1))), g = h3(i.add(vec3(0, 1, 1))), h = h3(i.add(vec3(1, 1, 1)));
  return mix(mix(mix(a, b, u.x), mix(c, d, u.x), u.y), mix(mix(e, f2, u.x), mix(g, h, u.x), u.y), u.z);
};
export const burntShell = Fn(([lp, nUp, paint, k, height]) => {
  const n1 = vn(lp.mul(2.6)), n2 = vn(lp.mul(9.1).add(3.7)), n3 = vn(lp.mul(31.3).add(9.2));
  const soot = vec3(0.018, 0.016, 0.015).mul(n3.mul(0.6).add(0.7));
  // the ash: up-facing panels and high up (the fire's hottest there), in patches
  const hot = smoothstep(0.15, 0.75, nUp).mul(0.7).add(smoothstep(0.45, 0.95, height).mul(0.5)).min(1);
  const ashK = smoothstep(0.35, 0.62, hot.mul(0.75).add(n1.mul(0.45)).sub(0.1));
  const ash = mix(vec3(0.3, 0.29, 0.27), vec3(0.47, 0.45, 0.42), n3).mul(n2.mul(0.3).add(0.75));
  // rust: blooms over the bare steel, and streaks run down the sides (stretched in y)
  const streak = vn(vec3(lp.x.mul(14), lp.y.mul(1.4), lp.z.mul(14)));
  const rustK = smoothstep(0.58, 0.8, n2.mul(0.7).add(n1.mul(0.4))).max(smoothstep(0.7, 0.9, streak).mul(float(1).sub(abs(nUp)))).mul(0.9);
  const rust = mix(vec3(0.16, 0.06, 0.025), vec3(0.3, 0.13, 0.05), n3);
  // a straw-blue heat tint in bands
  const tint = step(0.92, vn(lp.mul(5.3).add(11.0))).mul(0.6);
  // the last of the paint, low down where it was coolest, blistered and darkened
  const keep = smoothstep(0.28, 0.08, height).mul(step(0.62, n2)).mul(0.7);
  let c = mix(soot, ash, ashK.mul(float(1).sub(smoothstep(0.35, 0.1, height).mul(0.8))));
  c = mix(c, rust, rustK.mul(float(0.5).add(ashK.mul(0.5))));
  c = mix(c, vec3(0.12, 0.13, 0.2), tint.mul(ashK));
  c = mix(c, paint.mul(0.35).add(vec3(0.02)), keep);
  return mix(soot.mul(0.8), c, k);
});
