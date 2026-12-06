// (v1.6.1) The air round the cars in a race, drawn in the world (raceFx.js), one instanced draw of ribbons:
//   the tow     tucked into another car's slipstream, lines of air peel off the back of its body (round the outline of
//               its tail: the roof's edge, the corners) and stream back at you, curling into the two vortices a car
//               leaves behind it, flowing past your car the faster the deeper you're in; before (v0.56) the tow was
//               streaks drawn on the screen round the car ahead, and they didn't move with anything in the world
//   nitro       a trail of blue light out of each exhaust while the nitro burns, hanging in the air where the car has
//               been and fading in half a second (the jets at the pipes are raceFx.js)
// A ribbon: a strip from a start point along a direction for its length, turned to face the camera, its centre line
// curled round that direction (an offset turned by `twist` along it, closing in as it goes), its width growing down
// it; lit as moving dashes (the air) or solid (the light trails), additive.
import * as THREE from 'three/webgpu';
import { attribute, positionGeometry, vec4, float, cross, normalize, cameraPosition, cameraProjectionMatrix, modelViewMatrix, cos, sin, fract, smoothstep, abs, pow, mix } from 'three/tsl';
import { U } from './env.js';

const MAXR = 168;            // ribbons a frame: the tow's lines and the light trails' pieces
const TRAIL_N = 14, TRAIL_DT = 0.034, TRAIL_LIFE = 0.5;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// a stable 0..1 for ribbon i of something (no Math.random each frame: the lines would jump about)
const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// where a car's tailpipes are, in its own frame (x forward, y up, z across): at the back of its measured body
// (bodyKits.js measureKit: the rear lip's height and width), a pair either side of the middle
export function exhaustOf(def) {
  if (def._ex) return def._ex;
  const k = def.kitFit;
  const x = k ? k.xMin + 0.05 : -def.L / 2 + 0.05;
  const y = k ? clamp((k.rear?.y ?? 0.2) + 0.12, 0.2, 0.55) : 0.34;
  const z = k ? clamp((k.rear?.half ?? def.W * 0.45) * 0.58, 0.18, 0.55) : def.W * 0.26;
  return (def._ex = { x, y, z });
}

export class RaceAir {
  constructor(G) {
    this.G = G; this.n = 0;
    const base = new THREE.PlaneGeometry(1, 1, 16, 1); base.translate(0.5, 0, 0);   // (x 0..1 along it, y -0.5..0.5 across)
    const geo = this.geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index; geo.setAttribute('position', base.attributes.position);
    const mk = name => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXR * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
    // rA start xyz, length · rB direction xyz, width · rC curl offset xyz, twist · rD colour rgb, solid (0 dashes, 1 solid)
    // rE dash phase, flow speed (m/s), brightness at the start, at the end
    this.attrs = [mk('rA'), mk('rB'), mk('rC'), mk('rD'), mk('rE')];
    geo.instanceCount = 0;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const rA = attribute('rA', 'vec4'), rB = attribute('rB', 'vec4'), rC = attribute('rC', 'vec4'), rD = attribute('rD', 'vec4'), rE = attribute('rE', 'vec4');
    const t = positionGeometry.x, s = positionGeometry.y, dir = rB.xyz, o0 = rC.xyz, th = t.mul(rC.w);
    // the curl: the offset from the line's axis turned round it, and drawn in towards it, down its length
    const o = o0.mul(cos(th)).add(cross(dir, o0).mul(sin(th))).mul(float(1).sub(t.mul(0.45)));
    const C = rA.xyz.add(dir.mul(t.mul(rA.w))).add(o);
    const side = normalize(cross(dir, normalize(cameraPosition.sub(C))));
    const wk = mix(t.mul(0.7).add(0.6), float(1), rD.w);
    m.vertexNode = cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(C.add(side.mul(s.mul(rB.w).mul(wk))), 1)));
    const soft = pow(float(1).sub(abs(s).mul(2)).max(0), float(1.6));
    const ends = smoothstep(0.0, 0.07, t).mul(float(1).sub(smoothstep(0.82, 1.0, t)));
    const along = mix(rE.z, rE.w, t).mul(mix(ends, float(1), rD.w));
    // the air's dashes, 2.6 m apart, flowing down the ribbon at its speed
    const f = fract(t.mul(rA.w).sub(U.t.mul(rE.y)).div(2.6).add(rE.x));
    const dash = smoothstep(0.0, 0.16, f).mul(float(1).sub(smoothstep(0.4, 0.96, f)));
    m.colorNode = rD.xyz.mul(soft).mul(along).mul(mix(dash, float(1), rD.w));
    m.opacityNode = float(1);
    this.mesh = new THREE.Mesh(geo, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false;
    G.scene.add(this.mesh);
  }
  begin() { this.n = 0; }
  // one ribbon (see the attributes above)
  ribbon(sx, sy, sz, dx, dy, dz, len, width, ox, oy, oz, twist, r, g, b, solid, phase, speed, a0, a1) {
    if (this.n >= MAXR) return; const i = this.n++ * 4, [A, B, C, D, E] = this.attrs;
    A.array[i] = sx; A.array[i + 1] = sy; A.array[i + 2] = sz; A.array[i + 3] = len;
    B.array[i] = dx; B.array[i + 1] = dy; B.array[i + 2] = dz; B.array[i + 3] = width;
    C.array[i] = ox; C.array[i + 1] = oy; C.array[i + 2] = oz; C.array[i + 3] = twist;
    D.array[i] = r; D.array[i + 1] = g; D.array[i + 2] = b; D.array[i + 3] = solid;
    E.array[i] = phase; E.array[i + 1] = speed; E.array[i + 2] = a0; E.array[i + 3] = a1;
  }
  end() {
    const n = this.n;
    for (const a of this.attrs) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
    this.geo.instanceCount = n; this.mesh.visible = n > 0;
  }
  hide() { this.n = 0; this.geo.instanceCount = 0; this.mesh.visible = false; }
  // ---- the tow: `car` in the slipstream of `from`, as deep as `draft` (0..1)
  tow(from, car, draft) {
    if (!(draft > 0.04) || !from?.def || from.hidden) return;
    const d = from.def, k = d.kitFit, h = from.heading, c = Math.cos(h), s = Math.sin(h);
    const back = k ? -k.xMin : d.L / 2, H = k?.roofY ?? d.H ?? 1.4, hw = k?.half ?? d.W / 2, y0 = from.y || 0;
    const ax = from.x - c * back, az = from.z - s * back, ay = y0 + H * 0.5;
    const dist = Math.hypot(car.x - ax, car.z - az), len = clamp(dist + 8, 9, 32);
    const sp = Math.abs(from.sp || 0), flow = 9 + sp * 0.35, N = 16;
    const rx = -s, rz = c;   // (the car's right)
    for (let j = 0; j < N; j++) {
      // round the outline of its tail, a little outside it: across the roof and down both sides (not under it)
      const u = hash(j + 3), a = -0.35 + (j + u * 0.6) / N * (Math.PI + 0.7);
      const cx = Math.cos(a) * hw * 1.08, cy = Math.max(-0.32, Math.sin(a)) * H * 0.52;
      const tw = (cx > 0 ? 1 : -1) * (0.55 + hash(j + 17) * 0.6);   // (each side's vortex turns its own way)
      const k1 = draft * (0.55 + hash(j + 29) * 0.45);
      this.ribbon(ax, ay, az, -c, 0, -s, len * (0.75 + hash(j + 41) * 0.35), 0.035 + hash(j + 53) * 0.05,
        rx * cx, cy, rz * cx, tw, 0.42 * k1, 0.62 * k1, 0.85 * k1, 0, hash(j + 67), flow * (0.85 + hash(j + 79) * 0.3), 0.95, 0.15);
    }
  }
  // ---- nitro light trails: each exhaust's path over the last half second (`k`: the burn, 0..1; dt this frame)
  trail(v, k, dt) {
    const T = v._ntr ||= { p: new Float32Array(TRAIL_N * 7), n: 0, acc: 0, head: 0 };
    const ex = exhaustOf(v.def), c = Math.cos(v.heading), s = Math.sin(v.heading), y = (v.y || 0) + ex.y;
    // a new point every TRAIL_DT while it burns (each: both pipes' xyz and the time)
    T.acc += dt;
    if (k > 0.05 && T.acc >= TRAIL_DT) {
      T.acc = 0; T.head = (T.head + 1) % TRAIL_N; T.n = Math.min(TRAIL_N, T.n + 1);
      const o = T.head * 7, bx = v.x + c * ex.x, bz = v.z + s * ex.x;
      T.p[o] = bx - s * ex.z; T.p[o + 1] = y; T.p[o + 2] = bz + c * ex.z;
      T.p[o + 3] = bx + s * ex.z; T.p[o + 4] = y; T.p[o + 5] = bz - c * ex.z; T.p[o + 6] = this.G.time;
    }
    if (!T.n) return;
    const now = this.G.time;
    // while it burns the newest piece runs from the pipes as they are now to the last point; once it's out, the trail
    // is left hanging where it was laid (it doesn't follow the car) and fades
    const lit = k > 0.05;
    for (let side = 0; side < 2; side++) {
      const sx = side ? -1 : 1, h0 = T.head * 7 + side * 3;
      let x0 = lit ? v.x + c * ex.x - s * ex.z * sx : T.p[h0], y0 = lit ? y : T.p[h0 + 1], z0 = lit ? v.z + s * ex.x + c * ex.z * sx : T.p[h0 + 2];
      let a0 = lit ? 1 : clamp(1 - (now - T.p[T.head * 7 + 6]) / TRAIL_LIFE, 0, 1);
      for (let q = lit ? 0 : 1; q < T.n; q++) {
        const o = ((T.head - q + TRAIL_N) % TRAIL_N) * 7, x1 = T.p[o + side * 3], y1 = T.p[o + side * 3 + 1], z1 = T.p[o + side * 3 + 2];
        const age = now - T.p[o + 6], a1 = clamp(1 - age / TRAIL_LIFE, 0, 1);
        if (a1 <= 0 && a0 <= 0) break;
        const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz);
        if (L > 0.02 && L < 12) {
          const w = 0.2 * (0.6 + 0.4 * a0), b = 0.9 + 0.5 * k;
          this.ribbon(x0, y0, z0, dx / L, dy / L, dz / L, L, w, 0, 0, 0, 0, 0.22 * b, 0.48 * b, 1.35 * b, 1, 0, 0, a0 * a0 * 0.85, a1 * a1 * 0.85);
        }
        x0 = x1; y0 = y1; z0 = z1; a0 = a1;
      }
    }
    if (!lit && now - T.p[T.head * 7 + 6] > TRAIL_LIFE) T.n = 0;
  }
}
