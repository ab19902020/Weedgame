// (v1.6.1) The air round the cars in a race, drawn in the world (raceFx.js), one instanced draw of ribbons:
//   the tow     tucked into another car's slipstream, the air peels off the outline of its tail (the roof's edge, the
//               corners), curls in the two vortices a car leaves behind it, opens round the nose of your car and streams
//               back past its flanks and over its roof, past you: brighter and faster the deeper you're in. Before
//               (v0.56) the tow was streaks drawn on the screen round the car ahead, and they moved with nothing in the
//               world; the first cut of this (v1.6.1) ran straight back through your own car and hid in its paint
//   nitro       blue flame licking out of each tailpipe (tongues that face the camera, so it reads from the chase view
//               behind as well as from the side; the thin core jet with its shock diamonds is raceFx.js), and a trail of
//               light out of each pipe, a white-hot line in a blue glow, hanging in the air where the car has been and
//               fading in half a second
// A ribbon: a strip from a start point along a direction for its length, turned to face the camera, its centre line
// curled round that direction (an offset turned by `twist` along it, closing in as it goes), its width going from one
// value to another down it; lit as moving dashes (the air), solid (the light trails) or as flame, additive.
import * as THREE from 'three/webgpu';
import { attribute, positionGeometry, vec3, vec4, float, cross, normalize, cameraPosition, cameraProjectionMatrix, modelViewMatrix, cos, sin, fract, floor, step, smoothstep, abs, pow, max, mix } from 'three/tsl';
import { U } from './env.js';

const MAXR = 320;            // ribbons a frame: the tow's lines, the flames, the light trails' pieces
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
    // rA start xyz, length · rB direction xyz, width at the start · rC curl offset xyz, twist
    // rD colour rgb, how it's lit (0 air: dashes flowing down it, 1 light: solid, 2 flame)
    // rE dash phase (its whole part: +2 no fade in at the start, +4 none at the end: a piece that carries on from or
    //    into another), flow speed (m/s), brightness at the start, at the end · rF width at the end
    this.attrs = [mk('rA'), mk('rB'), mk('rC'), mk('rD'), mk('rE'), mk('rF')];
    geo.instanceCount = 0;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const rA = attribute('rA', 'vec4'), rB = attribute('rB', 'vec4'), rC = attribute('rC', 'vec4'), rD = attribute('rD', 'vec4'), rE = attribute('rE', 'vec4'), rF = attribute('rF', 'vec4');
    const t = positionGeometry.x, s = positionGeometry.y, dir = rB.xyz, o0 = rC.xyz, th = t.mul(rC.w);
    const solid = rD.w.min(1), flame = step(1.5, rD.w), flags = floor(rE.x);
    // the curl: the offset from the line's axis turned round it, and drawn in towards it, down its length
    const o = o0.mul(cos(th)).add(cross(dir, o0).mul(sin(th))).mul(float(1).sub(t.mul(0.45)));
    const C = rA.xyz.add(dir.mul(t.mul(rA.w))).add(o);
    const side = normalize(cross(dir, normalize(cameraPosition.sub(C))));
    // a flame's width: narrow at the pipe, swelling, then licking away to a point; and it writhes, more towards its tip
    const wF = mix(float(0.7), float(1.15), smoothstep(0, 0.22, t)).mul(float(1).sub(smoothstep(0.3, 1, t).mul(0.78)));
    const w = mix(mix(rB.w, rF.x, t), rB.w.mul(wF), flame);
    const wob = sin(t.mul(8.5).sub(U.t.mul(38)).add(rE.x.mul(21))).mul(t).mul(0.07).mul(flame);
    m.vertexNode = cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(C.add(side.mul(s.mul(w).add(wob))), 1)));
    const soft = pow(float(1).sub(abs(s).mul(2)).max(0), float(1.6));
    const ends = mix(smoothstep(0.0, 0.07, t), float(1), step(1.5, flags.mod(4))).mul(mix(float(1).sub(smoothstep(0.82, 1.0, t)), float(1), step(3.5, flags)));
    const along = mix(rE.z, rE.w, t).mul(mix(ends, float(1), solid));
    // the air's streaks, 2.6 m apart, flowing down the ribbon at its speed: a bright head with a tail fading behind it
    const f = fract(t.mul(rA.w).sub(U.t.mul(rE.y)).div(2.6).add(rE.x));
    const dash = smoothstep(0.04, 0.62, f).mul(float(1).sub(smoothstep(0.84, 1.0, f)));
    // flame: white-hot out of the pipe, through its own blue to a violet tip, flickering, with a white core line down
    // its middle and a few bright diamonds near the pipe
    const fl = sin(U.t.mul(71).add(rE.x.mul(13))).mul(0.12).add(sin(U.t.mul(43).add(t.mul(9)).add(rE.x.mul(7))).mul(0.1)).add(0.88);
    const dia = pow(max(cos(t.mul(Math.PI * 2 * 3.2)), 0), float(10)).mul(float(1).sub(smoothstep(0.12, 0.6, t)));
    const core = pow(float(1).sub(abs(s).mul(2)).max(0), float(6));
    const cFl = mix(mix(vec3(1.5, 1.75, 2.2), rD.xyz, smoothstep(0.03, 0.4, t)), vec3(0.42, 0.1, 1.05), smoothstep(0.55, 1, t))
      .mul(soft.add(core.mul(float(1.2).sub(t)))).mul(fl.add(dia.mul(0.8)));
    m.colorNode = mix(rD.xyz.mul(soft).mul(mix(dash, float(1), solid)), cFl, flame).mul(along);
    m.opacityNode = float(1);
    this.mesh = new THREE.Mesh(geo, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false;
    G.scene.add(this.mesh);
  }
  begin() { this.n = 0; }
  // one ribbon (see the attributes above)
  // (width1: its width at the end; left out, an air line widens down its length, 0.6 to 1.3 of `width`, and the rest
  // keep theirs)
  ribbon(sx, sy, sz, dx, dy, dz, len, width, ox, oy, oz, twist, r, g, b, mode, phase, speed, a0, a1, width1) {
    if (this.n >= MAXR) return; const i = this.n++ * 4, [A, B, C, D, E, F] = this.attrs;
    if (width1 == null) { width1 = mode ? width : width * 1.3; if (!mode) width *= 0.6; }
    A.array[i] = sx; A.array[i + 1] = sy; A.array[i + 2] = sz; A.array[i + 3] = len;
    B.array[i] = dx; B.array[i + 1] = dy; B.array[i + 2] = dz; B.array[i + 3] = width;
    C.array[i] = ox; C.array[i + 1] = oy; C.array[i + 2] = oz; C.array[i + 3] = twist;
    D.array[i] = r; D.array[i + 1] = g; D.array[i + 2] = b; D.array[i + 3] = mode;
    E.array[i] = phase; E.array[i + 1] = speed; E.array[i + 2] = a0; E.array[i + 3] = a1;
    F.array[i] = width1;
  }
  end() {
    const n = this.n;
    for (const a of this.attrs) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
    this.geo.instanceCount = n; this.mesh.visible = n > 0;
  }
  hide() { this.n = 0; this.geo.instanceCount = 0; this.mesh.visible = false; }
  // ---- the tow: `car` in the slipstream of `from`, as deep as `draft` (0..1)
  // Each line of air is two pieces: off the outline of its tail (across the roof and down both sides, not under it),
  // curling, to just outside the outline of your nose; then back along your car clear of its body, on past you.
  // (The second carries on the first's streaks: its phase is the first's moved on by the first's length.)
  tow(from, car, draft) {
    if (!(draft > 0.04) || !from?.def || from.hidden || !car?.def) return;
    const d = from.def, k = d.kitFit, h = from.heading, c = Math.cos(h), s = Math.sin(h);
    const back = k ? -k.xMin : d.L / 2, H = k?.roofY ?? d.H ?? 1.4, hw = k?.half ?? d.W / 2;
    const ax = from.x - c * back, az = from.z - s * back, ay = (from.y || 0) + H * 0.5;
    const e = car.def, q = e.kitFit, ch = Math.cos(car.heading), sh = Math.sin(car.heading);
    const nose = q ? q.xMax : e.L / 2, tail = q ? -q.xMin : e.L / 2, H2 = q?.roofY ?? e.H ?? 1.4, hw2 = q?.half ?? e.W / 2;
    const nx = car.x + ch * (nose + 0.2), nz = car.z + sh * (nose + 0.2), ny = (car.y || 0) + H2 * 0.5;
    if (Math.hypot(nx - ax, nz - az) < 1) return;   // (nose to tail: no air between them to draw)
    const sp = Math.max(Math.abs(car.sp || 0), Math.abs(from.sp || 0)), flow = 6 + sp * 0.6;
    const rx = -s, rz = c, qx = -sh, qz = ch;   // (each car's right)
    // (v1.6.3: fewer, thinner and dimmer: it read as a wall of light over the car ahead. v1.6.4: fainter again, and the
    // lines stop at your tail, never streaming back through the camera, where up close they smeared into a blur)
    const N = 8, glow = Math.min(0.24, draft * 0.28);
    for (let j = 0; j < N; j++) {
      const a = -0.32 + (j + hash(j + 3) * 0.7) / N * (Math.PI + 0.64), ca = Math.cos(a), sa = Math.max(-0.35, Math.sin(a));
      const k1 = glow * (0.6 + hash(j + 29) * 0.4);
      // off its tail...
      const sx = ax + rx * ca * hw, sy = ay + sa * H * 0.5, sz = az + rz * ca * hw;
      // ...to round your nose, a little outside it
      const out = 0.2 + hash(j + 7) * 0.3;
      const px = nx + qx * ca * (hw2 + out), py = ny + sa * (H2 * 0.5 + out * 0.7), pz = nz + qz * ca * (hw2 + out);
      let dx = px - sx, dy = py - sy, dz = pz - sz; const L1 = Math.hypot(dx, dy, dz); dx /= L1; dy /= L1; dz /= L1;
      // its curl, outwards from the tail's middle and square to the line, each side's vortex turning its own way;
      // worked out here at the end too, so the second piece starts where the first leaves off
      const r0 = 0.07 + hash(j + 11) * 0.12, tw = (ca > 0 ? 1 : -1) * (0.8 + hash(j + 17) * 1.1);
      let ox = rx * ca, oy = sa, oz = rz * ca; const od = ox * dx + oy * dy + oz * dz; ox -= od * dx; oy -= od * dy; oz -= od * dz;
      const ol = Math.hypot(ox, oy, oz) || 1; ox *= r0 / ol; oy *= r0 / ol; oz *= r0 / ol;
      const cx = dy * oz - dz * oy, cy = dz * ox - dx * oz, cz = dx * oy - dy * ox, ct = Math.cos(tw) * 0.55, st = Math.sin(tw) * 0.55;
      const ex = px + ox * ct + cx * st, ey = py + oy * ct + cy * st, ez = pz + oz * ct + cz * st;
      const ph = hash(j + 67), fl = flow * (0.85 + hash(j + 79) * 0.3), w = 0.02 + hash(j + 53) * 0.014;
      const cr = 0.55 * k1, cg = 0.86 * k1, cb = 1.15 * k1;
      this.ribbon(sx, sy, sz, dx, dy, dz, L1, w, ox, oy, oz, tw, cr, cg, cb, 0, ph + 4, fl, 0.4, 1, w * 1.3);
      // then back past your car, opening a touch
      let ux = -ch + qx * ca * 0.05, uy = sa * 0.025, uz = -sh + qz * ca * 0.05; const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
      const L2 = nose + tail + 0.4 + hash(j + 41) * 1.2, p2 = ph + L1 / 2.6;
      this.ribbon(ex, ey, ez, ux, uy, uz, L2, w * 1.3, 0, 0, 0, 0, cr, cg, cb, 0, p2 - Math.floor(p2) + 2, fl, 1, 0, w * 1.5);
    }
  }
  // ---- nitro flame out of a pipe at (x, y, z), blown back along (dx, dz) (a unit vector), `k` the burn (0..1) and
  // `len` its reach: three tongues, the longest in the middle, each a new length and lean every frame
  flame(x, y, z, dx, dz, len, k, lite) {
    for (let q = 0, nq = lite ? 1 : 3; q < nq; q++) {
      const L = len * (q ? 0.5 + Math.random() * 0.35 : 0.85 + Math.random() * 0.3), lean = (Math.random() - 0.5) * (q ? 0.22 : 0.08);
      const fx = dx - dz * lean, fz = dz + dx * lean, fy = (Math.random() - 0.35) * 0.06, n = Math.hypot(fx, fy, fz);
      const w = (q ? 0.15 : 0.21) * (0.75 + 0.25 * k) * (0.9 + Math.random() * 0.2), b = 0.75 + 0.35 * k;
      this.ribbon(x, y, z, fx / n, fy / n, fz / n, L, w, 0, 0, 0, 0, 0.2 * b, 0.5 * b, 2.1 * b, 2, Math.random() + 2, 0, q ? 0.8 : 1, 0, w);
    }
  }
  // ---- nitro light trails: each exhaust's path over the last half second (`k`: the burn, 0..1; dt this frame)
  trail(v, k, dt, lite) {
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
          // (a wide blue glow, and down its middle a thin line of white-hot light)
          const w = 0.34 * (0.55 + 0.45 * a0), w1 = 0.34 * (0.55 + 0.45 * a1), b = 0.9 + 0.5 * k, ux = dx / L, uy = dy / L, uz = dz / L;
          // ((v1.7.5) a rival's trail: only the faint blue glow, half as bright, and half as long)
          if (lite) { if (a1 <= 0.5) break; this.ribbon(x0, y0, z0, ux, uy, uz, L, w * 0.7, 0, 0, 0, 0, 0.03 * b, 0.15 * b, 0.6 * b, 1, 0, 0, a0 * a0 * 0.5, a1 * a1 * 0.5, w1 * 0.7); }
          else {
          this.ribbon(x0, y0, z0, ux, uy, uz, L, w, 0, 0, 0, 0, 0.06 * b, 0.3 * b, 1.25 * b, 1, 0, 0, a0 * a0 * 0.8, a1 * a1 * 0.8, w1);
          this.ribbon(x0, y0, z0, ux, uy, uz, L, w * 0.22, 0, 0, 0, 0, 0.75 * b, 0.95 * b, 1.4 * b, 1, 0, 0, a0 * 0.95, a1 * 0.95, w1 * 0.22);
          }
        }
        x0 = x1; y0 = y1; z0 = z1; a0 = a1;
      }
    }
    if (!lit && now - T.p[T.head * 7 + 6] > TRAIL_LIFE) T.n = 0;
  }
}
