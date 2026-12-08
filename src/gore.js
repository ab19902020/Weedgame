// What a gunshot (or a blade) does to a person, and what it leaves behind.
//  - blood thrown from the wound: a fine mist that hangs for a moment, droplets flung out of the exit side in a
//    cone (and a few back towards the gun from the entry), flying, falling and leaving spots where they land
//  - spatter: a splash up the wall behind them (with drips running down it) or across the ground, shaped by where
//    it flew
//  - the wound itself, on their clothes or skin, soaking outwards (humans.js draws it from ped.wounds)
//  - a pool spreading out from under a body for half a minute; a smaller one under someone lying hurt
//  - drips behind someone getting away hurt
// All pooled (ring buffers in two instanced draws), so a firefight never adds draw calls or garbage.
import * as THREE from 'three/webgpu';
import { attribute, uv, vec2, vec3, float, smoothstep, length, mix, sin, cos, abs, atan, step, max, fract, select } from 'three/tsl';

const DROPS = 520, DECALS = 460;
const Z0 = new THREE.Matrix4().makeScale(0, 0, 0), _c0 = new THREE.Color(0x36383d), _c1 = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _d = new THREE.Vector3();
const rnd = (a, b) => a + Math.random() * (b - a);
// decal kinds (the shader draws each shape)
const SPOT = 0, SPLASH = 1, WALL = 2, POOL = 3;

export class Gore {
  constructor(G) {
    this.G = G; const scene = G.scene;
    // ---- droplets: dark red beads stretched along their flight
    const dm = new THREE.MeshStandardNodeMaterial({ roughness: 0.22, metalness: 0 });
    dm.colorNode = vec3(0.11, 0.004, 0.003);
    this.drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), dm, DROPS);
    this.drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.drops.frustumCulled = false; this.drops.castShadow = false;
    for (let i = 0; i < DROPS; i++) this.drops.setMatrixAt(i, Z0);
    scene.add(this.drops);
    this.dP = new Float32Array(DROPS * 3); this.dV = new Float32Array(DROPS * 3); this.dS = new Float32Array(DROPS); this.dA = new Float32Array(DROPS).fill(-1);
    this.dG = new Float32Array(DROPS);            // the ground's height where it'll come down
    this.dW = new Float32Array(DROPS * 4);        // the wall it might hit: a point's along-normal distance, and the normal (x, z) + flag
    this.dWp = new Float32Array(DROPS * 3);
    this.di = 0; this.live = 0;
    // ---- decals: spots, splashes, wall spatter with drips, pools
    const g = new THREE.PlaneGeometry(1, 1);
    this.gd = new THREE.InstancedBufferAttribute(new Float32Array(DECALS * 4), 4); this.gd.setUsage(THREE.DynamicDrawUsage); g.setAttribute('gd', this.gd);
    const mat = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10, metalness: 0 });
    const a = attribute('gd', 'vec4'), seed = a.x, kind = a.y, alpha = a.z, flip = a.w;
    const u = uv().sub(0.5).mul(2).mul(vec2(flip, 1));
    const hash = k => fract(sin(seed.mul(127.1).add(k * 311.7)).mul(43758.5453));
    const disc = (cx, cy, r, soft = 0.12) => float(1).sub(smoothstep(r.mul(1 - soft), r, length(u.sub(vec2(cx, cy)))));
    const ang = atan(u.y, u.x), r = length(u);
    const lobes = sin(ang.mul(3).add(seed.mul(17))).mul(0.07).add(sin(ang.mul(7).add(seed.mul(29))).mul(0.045)).add(sin(ang.mul(13).add(seed.mul(41))).mul(0.025));
    // a spot: a round drop with a ragged crown and a few specks thrown round it
    let spot = float(1).sub(smoothstep(float(0.5).add(lobes.mul(0.6)).sub(0.05), float(0.5).add(lobes.mul(0.6)), r));
    for (let k = 0; k < 4; k++) { const an = hash(k).mul(6.283), rr = hash(k + 7).mul(0.25).add(0.66); spot = max(spot, disc(cos(an).mul(rr), sin(an).mul(rr), hash(k + 13).mul(0.07).add(0.04))); }
    // a splash (the quad stretched along +x, the way it flew): the main body at the near end, a tail of droplets
    // and streaks thrown on along the line
    const bx = float(-0.42), body = float(1).sub(smoothstep(float(0.46).add(lobes.mul(0.7)).sub(0.06), float(0.46).add(lobes.mul(0.7)), length(u.sub(vec2(bx, 0)).mul(vec2(1.0, 1.15)))));
    let tail = float(0);
    for (let k = 0; k < 9; k++) {
      const f = k / 9, cx = bx.add(0.32 + f * 1.15).add(hash(k).mul(0.08)), cy = hash(k + 20).sub(0.5).mul(0.15 + f * 0.75);
      tail = max(tail, disc(cx, cy, hash(k + 40).mul(0.045).add(0.075 * (1 - f) + 0.02)));
    }
    // streaks: thin spikes out of the body along the line
    const sy = u.y.sub(hash(50).sub(0.5).mul(0.3)), streak = float(1).sub(smoothstep(0.012, 0.035, abs(sy).sub(u.x.sub(bx).mul(0.04)))).mul(step(bx, u.x)).mul(float(1).sub(smoothstep(0.15, 0.72, u.x)));
    const splash = max(max(body, tail), streak.mul(0.9));
    // up a wall: the splash, with drips running down from it
    let drips = float(0);
    for (let k = 0; k < 4; k++) {
      const dx = bx.add(hash(k + 60).mul(0.9).sub(0.25)), len = hash(k + 70).mul(0.55).add(0.2), top = float(-0.05), bot = top.sub(len);
      const inX = float(1).sub(smoothstep(0.018, 0.034, abs(u.x.sub(dx)))), inY = step(bot, u.y).mul(step(u.y, top.add(0.1)));
      drips = max(drips, inX.mul(inY));
      drips = max(drips, disc(dx, bot, hash(k + 80).mul(0.02).add(0.035)));          // the bead at the end of a run
    }
    const wall = max(splash, drips);
    // a pool: wide and irregular, darker where it's deep
    const poolEdge = float(0.82).add(lobes.mul(1.4));
    const pool = float(1).sub(smoothstep(poolEdge.sub(0.07), poolEdge, r));
    const shape = select(kind.lessThan(0.5), spot, select(kind.lessThan(1.5), splash, select(kind.lessThan(2.5), wall, pool)));
    const deep = select(kind.greaterThan(2.5), float(1).sub(smoothstep(0.0, 0.8, r)), float(0.4));
    // fresh blood is a deep, wet red; thinner at the edges, darker where it pools
    mat.colorNode = mix(vec3(0.075, 0.0025, 0.002), vec3(0.26, 0.012, 0.008), shape.mul(0.4).add(hash(92).mul(0.45))).mul(float(1).sub(deep.mul(0.55)));
    mat.roughnessNode = mix(float(0.45), float(0.24), deep.add(step(2.5, kind).mul(0.4)).min(1));
    mat.opacityNode = shape.mul(alpha).mul(0.94);
    this.decals = new THREE.InstancedMesh(g, mat, DECALS);
    this.decals.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.decals.frustumCulled = false; this.decals.renderOrder = 2; this.decals.receiveShadow = true;
    for (let i = 0; i < DECALS; i++) this.decals.setMatrixAt(i, Z0);
    scene.add(this.decals);
    this.parts = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({roughness:0.8}), 32);
    this.parts.frustumCulled = false;
    this.fragments = Array.from({length:32}, (_, i) => {
      this.parts.setMatrixAt(i, Z0); this.parts.setColorAt(i, _c0);   // (the colour buffer from the start: the node material is built once)
      return {age:Infinity, position:new THREE.Vector3(), velocity:new THREE.Vector3(), scale:new THREE.Vector3(), rotation:new THREE.Euler()};
    });
    this.partIndex = 0;
    scene.add(this.parts);
    this.gi = 0; this.growing = []; this.wounded = new Set();
  }
  // ---------------------------------------------------------------- a round through someone
  // p where it hit them, d the line of the shot (unit), o: { zone, lethal, big (shotgun/rifle), ped }
  bullet(ped, p, d, impact, repeat = false) {
    const w = impact.weapon;
    const scatter = !!w.pellets, heavy = w.key === 'sniper';
    const sever = impact.zone === 'head' && impact.lethal && !ped.headLost &&
      (heavy || (scatter && impact.distance <= 12));
    if (sever) ped.headLost = true;
    const limb = impact.zone === 'arm' || impact.zone === 'leg';
    const bit = impact.limbBit;
    let detached = false;
    if (limb && bit && !(ped.lostLimbs & bit) && !repeat) {
      const damage = ped.limbDamage ||= {};
      damage[bit] = (damage[bit] || 0) + w.damage;
      detached = heavy || (scatter && impact.distance <= 12) || damage[bit] >= 62;
      if (detached) {
        ped.lostLimbs = (ped.lostLimbs || 0) | bit;
        if (impact.zone === 'leg') {
          ped.escapeYaw = Math.atan2(d.z,d.x);
          if (ped.react && !ped.dead) ped.react.then = 'flee';
        }
        this.fragment(ped, p, d, impact.zone);
      }
    }
    if (detached || sever) {
      (ped.bleeders ||= []).push({zone:impact.zone, side:bit === 2 || bit === 8 ? -1 : 1, age:0, next:0});
    }
    const size = scatter ? 0.92 : heavy ? 1.28 : w.hold === 'rifle' ? 0.76 : 0.48;
    const o = { ...impact, markScale: size, sprayScale: sever || detached ? rnd(1.3,1.7) : scatter ? 1.14 : size * 1.2, sever };
    if (repeat && !sever) {
      const gy = this.G.tiles.ground(p.x, p.z, p.y + 0.5) ?? ped.y;
      for (let i=0; i<3; i++) this.drop(p.x,p.y,p.z,d.x*rnd(1.2,2.4)+rnd(-0.4,0.4),d.y+ rnd(0.25,1.1),d.z*rnd(1.2,2.4)+rnd(-0.4,0.4),rnd(0.01,0.022),gy,null);
      this.wound(ped, p, d, o);
    }
    else this.hit(ped, p, d, o);
  }
  fragment(ped, point, direction, zone) {
    const i = this.partIndex++ % this.fragments.length, f = this.fragments[i];
    const arm = zone === 'arm', h = ped.look?.h || 1;
    f.age = 0; f.position.copy(point); f.rotation.set(0, rnd(-3,3), 0);
    f.scale.set(arm ? 0.074 : 0.09, arm ? 0.27 : 0.23, arm ? 0.08 : 0.10).multiplyScalar(h);
    f.velocity.copy(direction).multiplyScalar(rnd(1.4,2.8)); f.velocity.y += rnd(1.1,2.2);
    f.spin = rnd(3,7); f.ground = ped.y;
    this.parts.setColorAt(i, _c1.set((arm ? ped.look?.top : ped.look?.legs) ?? 0x36383d));
    this.parts.instanceColor.needsUpdate = true;
  }
  updateFragments(dt) {
    for (let i=0; i<this.fragments.length; i++) {
      const f=this.fragments[i];
      if (f.age >= 8) continue;
      f.age += dt;
      if (f.age >= 8) this.parts.setMatrixAt(i,Z0);
      else {
        if (f.velocity.lengthSq() > 0) {
          f.velocity.y -= 9.8*dt; f.position.addScaledVector(f.velocity,dt);
          f.rotation.z += f.spin*dt;
          f.ground = this.G.tiles.ground(f.position.x,f.position.z,f.position.y+0.4) ?? f.ground;
          if (f.position.y <= f.ground+f.scale.x) {
            f.position.y=f.ground+f.scale.x; f.velocity.set(0,0,0); f.rotation.z=Math.PI/2;
          }
        }
        this.parts.setMatrixAt(i,_m.compose(f.position,_q.setFromEuler(f.rotation),f.scale));
      }
      this.parts.instanceMatrix.needsUpdate=true;
    }
  }
  bleed(ped, dt) {
    const sources = ped.bleeders;
    if (!sources?.length) return false;
    const h = ped.look?.h || 1;
    const heading = (ped.heading || 0) + (ped.pose === 'flee' ? Math.PI : 0);
    const yaw = ped.crawling && !ped.dead ? heading : (ped.react?.dir ?? heading) + ((ped.react?.back ?? 1) < 0 ? Math.PI : 0) + (ped.react?.fallTurn || 0);
    const angle = (ped.crawling && !ped.dead ? 0.96 : Math.min(1,ped.fall || 0)) * 1.52;
    for (let i=sources.length-1; i>=0; i--) {
      const b=sources[i]; b.age+=dt; b.next-=dt;
      if (b.age>2.8) { sources.splice(i,1); continue; }
      if (b.next>0) continue;
      b.next=rnd(0.08,0.16)*(1+b.age);
      const neck=b.zone==='head', arm=b.zone==='arm';
      const height=(neck?1.53:arm?1.43:0.50)*h, lateral=neck?0:b.side*(arm?0.2:0.1)*h;
      const x=ped.x+Math.sin(heading)*lateral+Math.cos(yaw)*height*Math.sin(angle);
      const z=ped.z-Math.cos(heading)*lateral+Math.sin(yaw)*height*Math.sin(angle);
      const y=ped.y+height*Math.cos(angle)+Math.sin(angle)*0.12;
      const force=(1-b.age/3)*rnd(0.8,2);
      for(let k=0;k<3;k++) this.drop(x,y,z,Math.sin(heading)*b.side*force+rnd(-0.45,0.45),
        (neck?force:0.25)+rnd(-0.4,0.4),-Math.cos(heading)*b.side*force+rnd(-0.45,0.45),rnd(0.009,0.026),ped.y,null);
    }
    return sources.length>0;
  }
  hit(ped, p, d, o = {}) {
    const G = this.G, head = o.zone === 'head', big = o.big ? 1.6 : 1, limb = o.zone === 'arm' || o.zone === 'leg';
    const gy = G.tiles.ground(p.x, p.z, p.y + 0.5) ?? ped.y ?? p.y - 1;
    // the wall close behind them, if there is one (out of the exit side)
    const wall = this.findWall(p, d, 4.2);
    // the exit: a high-velocity cone of arterial droplets + fine mist along the shot line
    const scale = o.sprayScale ?? 1;
    const n = Math.round((head ? 44 : limb ? 16 : 28) * big * scale);
    if (o.sever) {
      for (let i = 0; i < 5; i++) this.drop(p.x, p.y, p.z, d.x*3+rnd(-1,1), d.y*2+rnd(1,3), d.z*3+rnd(-1,1), rnd(0.034,0.066), gy, wall);
    }
    // A narrow fast core arrives first; heavier drops fan out and fall short.
    const fan = (head ? 0.72 : limb ? 0.42 : 0.54) * rnd(0.8, 1.25);
    const roll = rnd(-Math.PI, Math.PI);
    _x.set(Math.abs(d.y) < 0.92 ? 0 : 1, Math.abs(d.y) < 0.92 ? 1 : 0, 0).cross(d).normalize();
    _y.crossVectors(d, _x);
    for (let k = 0; k < n; k++) {
      const core = k % 3 === 0, theta = rnd(0, Math.PI * 2);
      const width = Math.sqrt(Math.random()) * fan * (core ? 0.3 : 1);
      const u = Math.cos(theta) * width, v = Math.sin(theta) * width * 0.46;
      _d.copy(d).addScaledVector(_x,u*Math.cos(roll)-v*Math.sin(roll))
        .addScaledVector(_y,u*Math.sin(roll)+v*Math.cos(roll)).normalize();
      const speed = (core ? rnd(5.8, 9.2) : rnd(1.4, 4.8)) * (o.big ? 1.2 : 1);
      this.drop(p.x,p.y,p.z,_d.x*speed,_d.y*speed+rnd(0.15,0.8),_d.z*speed,
        core ? rnd(0.008,0.017) : rnd(0.017,0.034),gy,wall);
    }
    // the entry: realistic blowback mist + fine droplets towards the shooter
    for (let k = 0; k < Math.ceil((head ? 10 : 6) * scale); k++) {
      _d.set(-d.x + rnd(-0.55, 0.55), rnd(0.05, 0.65), -d.z + rnd(-0.55, 0.55)).normalize();
      const sp = rnd(0.9, 2.8); this.drop(p.x - d.x * 0.1, p.y, p.z - d.z * 0.1, _d.x * sp, _d.y * sp, _d.z * sp, rnd(0.007, 0.016), gy, null);
    }
    const fx = G.combat?.fx;
    if (fx) {
      _p.set(p.x + d.x * 0.2, p.y + 0.02, p.z + d.z * 0.2);
      fx.puff(_p, _d.copy(d).multiplyScalar(head ? 2.6 : 1.9), [0.22, 0.008, 0.006], (head ? 0.92 : 0.78)*scale, 0.09*scale, scale*(head ? 1.1 : 0.72) * (o.big ? 1.32 : 1), head ? 0.95 : 0.72);
      fx.puff(_p.set(p.x - d.x * 0.05, p.y, p.z - d.z * 0.05), _d.copy(d).multiplyScalar(-0.55), [0.18, 0.007, 0.005], 0.55, 0.05, 0.28, 0.48);
    }
    this.wound(ped, p, d, o);
  }
  // Blunt hits throw short sprays; a blade sweeps droplets across the contact.
  melee(ped, dir, move) {
    const blade = move.name === 'blade', side = move.side ?? (move.hand === 'L' ? -1 : 1);
    const head = !blade && !move.stamp && (move.kick ? /high|round/.test(move.clip || '') : move.name !== 'shortHook');
    const strength = blade ? 1.3 : move.heavy || move.stamp ? 1 : move.kick ? 0.82 : 0.48;
    const h = ped.look?.h || 1, dx = Math.cos(dir), dz = Math.sin(dir);
    const y = ped.y + (move.stamp ? 0.22 : head ? 1.62 : 1.18) * h;
    const x = ped.x - dx*0.15 - dz*side*0.06, z = ped.z - dz*0.15 + dx*side*0.06;
    const gy = this.G.tiles.ground(x,z,y+0.4) ?? ped.y;
    const tangent = side*(blade ? 0.95 : head ? 0.5 : 0.18);
    const flight = new THREE.Vector3(dx-dz*tangent,move.stamp ? -0.45 : 0.15,dz+dx*tangent).normalize();
    const point = new THREE.Vector3(x,y,z), wall = this.findWall(point,flight,2);
    const count = Math.round((blade ? 19 : 14)*strength);
    for (let k=0; k<count; k++) {
      const sweep = blade ? (k/(count-1)-0.5)*side : 0;
      const speed = rnd(0.65,2.3)*(0.7+strength);
      this.drop(x-dz*sweep*0.17,y+sweep*0.07,z+dx*sweep*0.17,
        (flight.x-dz*sweep+rnd(-0.24,0.24))*speed,flight.y*speed+rnd(0.1,1.25),
        (flight.z+dx*sweep+rnd(-0.24,0.24))*speed,rnd(0.009,0.028)*strength,gy,wall);
    }
    this.wound(ped, point, flight, {zone:head?'head':'torso', markScale:strength, lying:!!move.stamp});
  }
  // the wall the spray from p along d meets within `range` m (buildings only): where, its normal, how far
  findWall(p, d, range) {
    const G = this.G, hx = Math.hypot(d.x, d.z) || 1;
    for (let t = 0.35; t < range; t += 0.3) {
      const x = p.x + d.x / hx * t, z = p.z + d.z / hx * t, y = p.y + d.y * t;
      if (G.tiles.insideBuilding(x, z, y)) {
        // back to the face, then its normal from the footprint (combat.js knows how)
        let lo = t - 0.3, hi = t;
        for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (G.tiles.insideBuilding(p.x + d.x / hx * m, p.z + d.z / hx * m, p.y + d.y * m)) hi = m; else lo = m; }
        const wx = p.x + d.x / hx * lo, wz = p.z + d.z / hx * lo;
        const n = G.combat?.wallNormal?.(_p.set(wx, p.y, wz), d, null) || _d.set(-d.x, 0, -d.z).normalize();
        return { x: wx + n.x * 0.01, z: wz + n.z * 0.01, nx: n.x, nz: n.z, t: lo };
      }
    }
    return null;
  }
  // ---------------------------------------------------------------- the wound on the body
  // where on them it went in: the angle round the body from the front (towards their left is +), the height on a
  // standing body, and how far it soaks (humans.js: two wounds a person)
  wound(ped, p, d, o) {
    const L = ped.look || {}, hgt = L.h || 1, hf = (ped.heading || 0) + (ped.pose === 'flee' ? Math.PI : 0);
    let ang, y;
    if (o.sever) { ang = 0; y = 1.53; }
    else if (o.lying ?? (ped.dead || ped.fall > 0.5)) {
      // a body on the ground: the chest, the side facing up
      ang = (Math.random() - 0.5) * 0.8; y = 1.1 + Math.random() * 0.2;
    } else {
      const dx = p.x - ped.x, dz = p.z - ped.z;
      const lz = dx * Math.cos(hf) + dz * Math.sin(hf), lx = dx * Math.sin(hf) - dz * Math.cos(hf);
      ang = Math.atan2(lx, lz); y = Math.max(0.15, Math.min(1.68, (p.y - (ped.y || 0)) / hgt));
    }
    const head = o.zone === 'head', limb = o.zone === 'arm' || o.zone === 'leg';
    const r1 = (o.markScale ?? 1) * (head ? 0.11 : limb ? 0.13 : 0.24) * (o.lethal || ped.dead ? 1.25 : 1) * (o.big ? 1.25 : 1);
    const W = ped.wounds ||= [];
    // close to one they've got: that one spreads; otherwise a second (or the smaller of two moves here)
    const near = W.find(w => Math.abs(w.y - y) < 0.18 && Math.abs(Math.atan2(Math.sin(w.a - ang), Math.cos(w.a - ang))) < 0.8);
    if (near) { near.r1 = Math.max(near.r1, Math.min(0.44, near.r1 + r1 * 0.5)); near.r = Math.min(near.r1, near.r + r1 * 0.18); near.k = 1; }
    else if (W.length < 2) W.push({ a: ang, y, r: r1 * 0.3, r1, k: 0.85 });
    else { const w = W[0].r1 < W[1].r1 ? W[0] : W[1]; Object.assign(w, { a: ang, y, r: r1 * 0.3, r1, k: 0.85 }); }
    this.wounded.add(ped);
  }
  // ---------------------------------------------------------------- pools and drips
  // a pool spreading from under someone (x, y, z ground), size across, over `secs`
  pool(x, y, z, size, secs = 25) {
    const i = this.decal(POOL, x, y, z, 0, 1, 0, Math.random() - 0.5, Math.random() - 0.5, size, size, 0.95, 0.04);
    this.growing.push({ i, size, t: 0, secs });
  }
  drip(x, y, z) { this.decal(SPOT, x + rnd(-0.12, 0.12), y, z + rnd(-0.12, 0.12), 0, 1, 0, Math.random() - 0.5, Math.random() - 0.5, rnd(0.04, 0.09), rnd(0.04, 0.09), 0.9); }
  // ---------------------------------------------------------------- pools of instances
  drop(x, y, z, vx, vy, vz, size, gy, wall) {
    const i = this.di; this.di = (i + 1) % DROPS;
    this.dP[i * 3] = x; this.dP[i * 3 + 1] = y; this.dP[i * 3 + 2] = z; this.dV[i * 3] = vx; this.dV[i * 3 + 1] = vy; this.dV[i * 3 + 2] = vz;
    this.dS[i] = size; this.dA[i] = 0; this.dG[i] = gy; this.live++;
    if (wall) { this.dW[i * 4] = 1; this.dW[i * 4 + 1] = wall.nx; this.dW[i * 4 + 2] = wall.nz; this.dWp[i * 3] = wall.x; this.dWp[i * 3 + 1] = 0; this.dWp[i * 3 + 2] = wall.z; }
    else this.dW[i * 4] = 0;
  }
  // a decal at (x, y, z) facing (nx, ny, nz), its long axis along (tx, tz) on the surface; sx by sy metres
  decal(kind, x, y, z, nx, ny, nz, tx, tz, sx, sy, alpha, grow = 1) {
    const i = this.gi; this.gi = (i + 1) % DECALS;
    _z.set(nx, ny, nz).normalize();
    if (Math.abs(ny) > 0.7) {
      // on the ground: +x along the line it flew
      _x.set(tx, 0, tz); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize();
      _y.crossVectors(_z, _x);
    } else {
      // on a wall: +y up (drips run down), +x along the wall the way it flew
      _y.copy(UP); _x.crossVectors(_y, _z).normalize();
      const flip = _x.x * tx + _x.z * tz < 0 ? -1 : 1;
      this.gd.setW(i, flip);
    }
    if (Math.abs(ny) > 0.7) this.gd.setW(i, 1);
    _m.makeBasis(_x.multiplyScalar(sx * grow), _y.multiplyScalar(sy * grow), _z);
    _m.setPosition(x + nx * 0.006, y + (Math.abs(ny) > 0.7 ? 0.006 + (this.gi % 7) * 0.0004 : 0), z + nz * 0.006);
    this.decals.setMatrixAt(i, _m); this.decals.instanceMatrix.needsUpdate = true;
    this.gd.setXYZ(i, Math.random(), kind, alpha); this.gd.needsUpdate = true;
    return i;
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G;
    this.updateFragments(dt);
    // droplets: fly, fall, and leave a spot where they land (on the ground or the wall behind)
    if (this.live > 0) {
      let live = 0;
      for (let i = 0; i < DROPS; i++) {
        if (this.dA[i] < 0) continue;
        this.dA[i] += dt; live++;
        const j = i * 3, k = Math.exp(-0.6 * dt);
        this.dV[j] *= k; this.dV[j + 2] *= k; this.dV[j + 1] -= 9.8 * dt;
        const ox = this.dP[j], oz = this.dP[j + 2];
        this.dP[j] += this.dV[j] * dt; this.dP[j + 1] += this.dV[j + 1] * dt; this.dP[j + 2] += this.dV[j + 2] * dt;
        let landed = false;
        if (this.dW[i * 4]) {
          // through the wall's plane: a spot on it
          const nx = this.dW[i * 4 + 1], nz = this.dW[i * 4 + 2], wx = this.dWp[j], wz = this.dWp[j + 2];
          const before = (ox - wx) * nx + (oz - wz) * nz, after = (this.dP[j] - wx) * nx + (this.dP[j + 2] - wz) * nz;
          if (before > 0 && after <= 0) {
            const s = this.dS[i] * rnd(3.8, 8.4);
            this.decal(this.dS[i] < 0.018 ? SPOT : WALL, this.dP[j] + nx * (0.002 - after), this.dP[j + 1], this.dP[j + 2] + nz * (0.002 - after), nx, 0, nz, this.dV[j], this.dV[j + 2], s * 1.3, s, 0.9);
            landed = true;
          }
        }
        if (!landed && this.dP[j + 1] <= this.dG[i]) {
          const ground = G.tiles.ground(this.dP[j], this.dP[j+2], this.dG[i]+0.5);
          if (ground != null && this.dP[j+1] > ground) {
            this.dG[i] = ground;
          } else {
            if (ground != null && Math.random() < 0.75) {
              const speed = Math.hypot(this.dV[j],this.dV[j+2]);
              const stretch = 1 + Math.min(2.4,speed/Math.max(1,Math.abs(this.dV[j+1])));
              const size = this.dS[i] * rnd(3.5,7.5);
              this.decal(stretch > 1.45 ? SPLASH : SPOT,this.dP[j],ground,this.dP[j+2],0,1,0,
                this.dV[j],this.dV[j+2],size*stretch,size,rnd(0.68,0.98));
            }
            landed = true;
          }
        }
        if (landed || this.dA[i] > 2.5) { this.dA[i] = -1; this.drops.setMatrixAt(i, Z0); continue; }
        // stretched along the way it's going
        _d.set(this.dV[j], this.dV[j + 1], this.dV[j + 2]); const sp = _d.length();
        _q.setFromUnitVectors(UP, sp > 1e-4 ? _d.multiplyScalar(1 / sp) : UP);
        const s = this.dS[i]; _s.set(s, s * (1 + Math.min(3, sp * 0.35)), s);
        _m.compose(_p.set(this.dP[j], this.dP[j + 1], this.dP[j + 2]), _q, _s); this.drops.setMatrixAt(i, _m);
      }
      this.live = live; this.drops.instanceMatrix.needsUpdate = true;
    }
    // pools spreading out
    if (this.growing.length) {
      for (const g of this.growing) {
        g.t += dt; const k = 0.04 + 0.96 * Math.sqrt(Math.min(1, g.t / g.secs));
        this.decals.getMatrixAt(g.i, _m); const sx = _x.setFromMatrixColumn(_m, 0).length(), sy = _y.setFromMatrixColumn(_m, 1).length();
        const want = g.size * k; if (sx > 0) { _x.multiplyScalar(want / sx); _y.multiplyScalar(want / Math.max(1e-6, sy)); _z.setFromMatrixColumn(_m, 2); const px = _m.elements[12], py = _m.elements[13], pz = _m.elements[14]; _m.makeBasis(_x, _y, _z); _m.setPosition(px, py, pz); this.decals.setMatrixAt(g.i, _m); this.decals.instanceMatrix.needsUpdate = true; }
      }
      this.growing = this.growing.filter(g => g.t < g.secs);
    }
    // wounds soaking outwards (faster on the dead and the dying, a little on the walking wounded)
    for (const p of this.wounded) {
      if (p.gone) { this.wounded.delete(p); continue; }
      let busy = this.bleed(p,dt);
      for (const w of p.wounds || []) { if (w.r < w.r1) { w.r = Math.min(w.r1, w.r + dt * (p.dead ? 0.03 : 0.012)); busy = true; } w.k = Math.min(1, w.k + dt * 0.05); }
      if (!busy && !(p.wound && !p.dead)) this.wounded.delete(p);
      // drips behind someone getting away hurt
      if (!p.dead && p.wound && (p.speedNow || 0) > 0.35 && !p.carried) {
        p._dripD = (p._dripD || 0) + p.speedNow * dt;
        if (p._dripD > (p.wound.zone === 'leg' ? 0.42 : 0.65)) { p._dripD = 0; this.drip(p.x, (G.tiles.ground(p.x, p.z, (p.y || 0) + 0.5) ?? p.y) + 0.002, p.z); }
      }
    }
  }
}
