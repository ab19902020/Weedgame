// (v1.6.8) Sonning House's grounds, lived in, from the user's Meshy models (tools/props/meshy_prop_blender.py and
// meshy_net_blender.py, www/props/estate/):
//  - "Guardian on the Porch", a shepherd dog stood by the front door watching the drive, breathing
//  - a full-size goal in the back garden, at the river end of the lawn facing the house (its net the Sir Bobby Robson
//    Stand model's, the posts and bar drawn here)
//  - two footballs on the back lawn (a plain one and the starry blue one): walk or run into one to kick it; into the net
//    is a goal
//  - three alloy wheels on show against the underground garage's east wall
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const DOG = { x: 10.4, z: -3.4, h: 0.78 };                  // by the front door (estate frame), its height in metres
// the goal line at x, across z; the net behind it towards dir (-1: west, the river side, so the mouth faces the house)
const GOAL = { x: -57.0, z: -4.0, w: 7.32, hgt: 2.44, d: 2.0, dir: -1 };
const SPOTS = [[-42, -4], [-38, -0.5]];                        // where the balls wait: the back lawn, between the summer house walk and the pool pavilion
const R = 0.11, G0 = 9.8;
const WHEELS = [['wheel_sport', 86.45, 37.6], ['wheel_classic', 86.45, 40.0], ['wheel_white', 86.45, 42.4]];   // against the garage's east wall (older plans)

export class EstateProps {
  constructor(G, E) {
    this.G = G; this.E = E; this.group = new THREE.Group(); this.group.name = 'estate props';
    E.group.add(this.group);   // (the estate's frame: x, z from its origin, y from its ground level Y0)
    this.balls = []; this.t = 0; this.goalT = 0;
    const L = new GLTFLoader(), load = f => new Promise(ok => L.load(f, g => ok(g.scene), undefined, e => { console.warn('estate prop', f, e); ok(null); }));
    load('props/estate/dog.glb').then(s => { if (s) this.dog(s); });
    load('props/estate/goal_net.glb').then(s => this.goal(s));
    // (v1.7.7) on their plinths in the gallery's lounge (layout.py WHEELS_G), on show to the hall through its glass
    const EL = this.E.L, WG = EL.wheelsG, wy = EL.garage.floor + (WG ? (EL.lounge?.h ?? 0) + 0.125 : 0.01);
    WHEELS.forEach(([n, x0, z0], i) => load(`props/estate/${n}.glb`).then(s => {
      if (!s) return; s.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      const [x, z] = WG?.[i] || [x0, z0];
      s.rotation.y = WG ? -Math.PI / 2 : Math.PI / 2; s.position.set(x, wy, z); this.group.add(s);
    }));
    Promise.all([load('props/estate/football.glb'), load('props/estate/football_stars.glb')]).then(src => src.forEach((s, i) => s && this.ball(s, ...SPOTS[i])));
  }
  ground(lx, lz) { return this.E.surface(lx, lz) ?? 0; }
  dog(s) {
    s.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
    // its head (the highest point, ears up) at whichever end of its length: turned to face the drive (+X)
    const b = new THREE.Box3().setFromObject(s), v = new THREE.Vector3(); let top = -1e9, hz = 0;
    s.traverse(n => { if (!n.isMesh) return; const p = n.geometry.attributes.position; for (let i = 0; i < p.count; i += 7) { v.fromBufferAttribute(p, i); if (v.y > top) { top = v.y; hz = v.z; } } });
    const long = (b.max.z - b.min.z) > (b.max.x - b.min.x), k = DOG.h / (b.max.y - b.min.y);
    const o = new THREE.Group(); s.scale.setScalar(k); s.position.y = -b.min.y * k; o.add(s);
    o.rotation.y = long ? (hz > (b.min.z + b.max.z) / 2 ? Math.PI / 2 : -Math.PI / 2) : 0;
    o.position.set(DOG.x, this.ground(DOG.x, DOG.z), DOG.z);
    this.group.add(o); this.dogObj = s; this.dogK = k;
  }
  goal(net) {
    const g = new THREE.Group(), white = new THREE.MeshStandardNodeMaterial({ color: 0xf4f4f0, roughness: 0.4 });
    const netM = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
    const post = new THREE.CylinderGeometry(0.06, 0.06, GOAL.hgt, 10); post.translate(0, GOAL.hgt / 2, 0);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(post, white); p.position.set(0, 0, s * GOAL.w / 2); p.castShadow = true; g.add(p); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, GOAL.w + 0.12, 10).rotateX(Math.PI / 2), white); bar.position.set(0, GOAL.hgt, 0); bar.castShadow = true; g.add(bar);
    if (net) { net.traverse(n => { if (n.isMesh) { n.material = netM; n.castShadow = false; } }); g.add(net); }
    // the back of the net (the model's is open there)
    const back = new THREE.Mesh(new THREE.PlaneGeometry(GOAL.w, GOAL.hgt * 0.7).rotateY(Math.PI / 2), netM); back.position.set(GOAL.d, GOAL.hgt * 0.35, 0); g.add(back);
    g.position.set(GOAL.x, this.ground(GOAL.x, GOAL.z), GOAL.z); if (GOAL.dir < 0) g.rotation.y = Math.PI;
    this.group.add(g);
  }
  ball(s, x, z) {
    const b = new THREE.Box3().setFromObject(s), k = (2 * R) / Math.max(b.max.y - b.min.y, 1e-3), c = b.getCenter(new THREE.Vector3());
    s.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
    const spin = new THREE.Group(); s.scale.setScalar(k); s.position.copy(c).multiplyScalar(-k); spin.add(s);
    const o = new THREE.Group(); o.add(spin); this.group.add(o);
    this.balls.push({ o, spin, x, z, y: this.ground(x, z) + R, vx: 0, vy: 0, vz: 0, home: [x, z], scored: 0 });
  }
  update(dt) {
    if (!dt) return;
    this.t += dt;
    if (this.dogObj) this.dogObj.scale.set(this.dogK, this.dogK * (1 + 0.012 * Math.sin(this.t * 2.6)), this.dogK * (1 + 0.006 * Math.sin(this.t * 2.6)));
    const G = this.G, Y0 = this.E.Y0, B = G.brothers, me = B?.me, onFoot = me && !B.vehicleOf?.(me) && !me.inside;
    const mx = me ? me.x - this.E.group.position.x : 0, mz = me ? me.z - this.E.group.position.z : 0, my = me ? me.y - Y0 : 0;
    // the kicker's own speed, from how far they've come since last frame
    const pvx = this.pm ? (mx - this.pm[0]) / dt : 0, pvz = this.pm ? (mz - this.pm[1]) / dt : 0; this.pm = [mx, mz];
    for (const b of this.balls) {
      if (b.scored > 0) { b.scored -= dt; if (b.scored <= 0) { [b.x, b.z] = b.home; b.y = this.ground(b.x, b.z) + R; b.vx = b.vy = b.vz = 0; } }
      // a kick: walked or run into
      if (onFoot && b.scored <= 0) {
        const dx = b.x - mx, dz = b.z - mz, d = Math.hypot(dx, dz), sp = Math.hypot(pvx, pvz);
        if (d < 0.55 && Math.abs(my - (b.y - R)) < 0.8 && sp > 0.4) {
          const ux = dx / (d || 1), uz = dz / (d || 1), run = sp > 3.2, f = run ? 2.3 : 1.5;
          const v = Math.min(24, sp * f + (run ? 5 : 1.2));
          b.vx = ux * v * 0.7 + pvx * 0.3 * f; b.vz = uz * v * 0.7 + pvz * 0.3 * f; b.vy = run ? 2.6 + Math.random() * 2.2 : 0.6;
          b.x = mx + ux * 0.56; b.z = mz + uz * 0.56;
        }
      }
      // flight, bounce and roll
      b.vy -= G0 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const gy = this.ground(b.x, b.z) + R;
      if (b.y < gy) { b.y = gy; b.vy = b.vy < -1.2 ? -b.vy * 0.5 : 0; const f = Math.exp(-dt * 0.9); b.vx *= f; b.vz *= f; }
      if (Math.hypot(b.vx, b.vz) < 0.05 && b.y <= gy + 0.001) b.vx = b.vz = 0;
      this.goalWork(b);
      // kept inside the fence
      const Rc = this.E.L.rect;
      if (b.x < Rc[0] + 0.5 || b.x > Rc[2] - 0.5) { b.vx = -b.vx * 0.5; b.x = Math.min(Rc[2] - 0.5, Math.max(Rc[0] + 0.5, b.x)); }
      if (b.z < Rc[1] + 0.5 || b.z > Rc[3] - 0.5) { b.vz = -b.vz * 0.5; b.z = Math.min(Rc[3] - 0.5, Math.max(Rc[1] + 0.5, b.z)); }
      // rolling: turned about the axis across its travel
      const sp = Math.hypot(b.vx, b.vz);
      if (sp > 0.01) { b.spin.rotateOnWorldAxis(new THREE.Vector3(b.vz / sp, 0, -b.vx / sp), sp * dt / R); }
      b.o.position.set(b.x, b.y, b.z);
    }
  }
  // the posts, the bar and the net; through the mouth and into the net is a goal
  goalWork(b) {
    const k = GOAL.dir, gx = GOAL.x, gz = GOAL.z, hw = GOAL.w / 2, gy = this.ground(gx, gz), hy = b.y - gy, rz = b.z - gz;
    const u = (b.x - gx) * k;   // how far past the line, into the net
    const inMouth = Math.abs(rz) < hw - R && hy < GOAL.hgt - R;
    // the frame: a post or the bar turns it back
    if (Math.abs(u) < R + 0.06 && (!inMouth || hy > GOAL.hgt - R) && Math.abs(rz) < hw + 0.2 && hy < GOAL.hgt + 0.2) { b.vx = -b.vx * 0.6; b.x = gx + k * Math.sign(u || -1) * (R + 0.07); }
    // inside the net: its sides, top and back hold it
    if (u > 0 && u < GOAL.d + 0.3 && Math.abs(rz) < hw + 0.2) {
      if (u > GOAL.d - R) { b.x = gx + k * (GOAL.d - R); b.vx = -b.vx * 0.15; }
      if (Math.abs(rz) > hw - R) { b.z = gz + Math.sign(rz) * (hw - R); b.vz = -b.vz * 0.15; }
      if (hy > GOAL.hgt - R) { b.y = gy + GOAL.hgt - R; b.vy = -Math.abs(b.vy) * 0.15; }
      if (b.scored <= 0 && u > R && this.G.time - this.goalT > 2) {
        this.goalT = this.G.time; b.scored = 4;
        this.G.hud?.toast?.('GOAL! Top bins at Sonning House', 3);
      }
    }
  }

}
