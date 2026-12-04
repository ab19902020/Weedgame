// (v1.1.4) Surf: sets of waves rolling in on the surf beaches, for surfing (boards.js). The ocean everywhere else keeps
// its gentle swell (island.js); here, within a few hundred metres of a surf beach, lines of swell come in from
// offshore every ten seconds or so in sets, grow as the seabed shelves up, peak and break, the break peeling along
// the line both ways from where it first goes, then roll in as whitewater and wash up the sand.
//
// Each wave is a straight crest parallel to the shore: its distance out (s), height and the half width of its
// broken section are worked out every frame from the seabed's depth under it. Its shape across the crest: a steep
// face on the shore side, a long gentle back; the broken part lower, white, and rolling. heightAt(x, z) gives the
// sea's surface there (the waves summed on the still sea level) and boards.js reads it and its slope: you paddle,
// it lifts you, you pop up and ride the face down and along it, ahead of the break.
//
// Drawn as one strip of water per wave over the ocean, its edges tucked under the sea surface, its face and lip
// coloured from deep green-blue through the thin translucent crest to foam where it has broken.
import * as THREE from 'three/webgpu';
import { COASTAL_BEACHES } from './island.js';

// the surf beaches (island.js COASTAL_BEACHES): the sandy ones facing open water
export const SURF_BEACHES = ['beach-sonning', 'beach-sunset', 'beach-coral'];
const G0 = 9.8;
const NU = 72, NS = 30, SPAN = 150, BACK = 22, FRONT = 9;   // the strip: along the crest, behind it, in front

export class SurfWaves {
  constructor(G) {
    this.G = G; this.spots = []; this.waves = []; this.cur = null; this.t = 0; this.mats = null;
  }
  // the spots, once the coast round each beach has loaded: the shoreline, the way out to sea, the seabed's depth
  setup(b) {
    const T = this.G.tiles, sea = this.G.island?.seaY ?? 12;
    // the way out to sea: of 16 directions, the one that reaches open water soonest
    let best = null;
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
      for (let s = 0; s < 400; s += 4) {
        const g = T.terrain(b.x + dx * s, b.z + dz * s); if (g == null) break;
        if (g < sea - 0.3) { if (!best || s < best.s) best = { s, dx, dz }; break; }
      }
    }
    if (!best) return null;
    // the shoreline (where the sand meets the still water) along that line, and the depth out from it every 2 m
    let s0 = 0; for (let s = 0; s < 400; s += 0.5) { const g = T.terrain(b.x + best.dx * s, b.z + best.dz * s); if (g == null) return null; if (g < sea) { s0 = s; break; } }
    const ox = b.x + best.dx * s0, oz = b.z + best.dz * s0, depth = [];
    for (let s = 0; s <= 260; s += 2) { const g = T.terrain(ox + best.dx * s, oz + best.dz * s); depth.push(g == null ? (depth[depth.length - 1] ?? 3) + 0.1 : Math.max(0, sea - g)); }
    return { id: b.id, name: b.name, ox, oz, nx: best.dx, nz: best.dz, tx: -best.dz, tz: best.dx, depth, sea, next: 2, set: 0 };
  }
  depthAt(S, s) { if (s <= 0) return 0; const i = s / 2, k = Math.min(S.depth.length - 2, Math.floor(i)); return S.depth[k] + (S.depth[k + 1] - S.depth[k]) * (i - k); }
  // the spot's frame: s out to sea from the shoreline, u along it
  frame(S, x, z) { const dx = x - S.ox, dz = z - S.oz; return [dx * S.nx + dz * S.nz, dx * S.tx + dz * S.tz]; }
  // the spot you're at (within 350 m of its shoreline), set up on the way
  spotNear(x, z) {
    for (const id of SURF_BEACHES) {
      const b = COASTAL_BEACHES.find(c => c.id === id); if (!b || Math.hypot(x - b.x, z - b.z) > 450) continue;
      let S = this.spots.find(p => p.id === id);
      if (!S) { S = this.setup(b); if (!S) return null; this.spots.push(S); }
      return S;
    }
    return null;
  }
  // ---------------------------------------------------------------- the waves
  update(dt) {
    const G = this.G, cam = G.camera.position; this.t += dt;
    const S = this.spotNear(cam.x, cam.z);
    if (S !== this.cur) { for (const w of this.waves) this.dropMesh(w); this.waves.length = 0; this.cur = S; }
    if (!S) return;
    // sets: four or five waves ten seconds apart, then a lull
    S.next -= dt;
    if (S.next <= 0) {
      S.set = (S.set || 0) + 1;
      const inSet = S.set % 6;
      S.next = inSet === 0 ? 24 + Math.random() * 10 : 9 + Math.random() * 3;
      if (inSet !== 0) this.spawn(S, inSet);
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      const d = this.depthAt(S, w.s), c = Math.max(2.6, Math.min(7.5, Math.sqrt(G0 * Math.max(0.25, d)) * 0.9));
      w.c = c; w.s -= c * dt; w.age += dt;
      // shoaling: it grows as the water shallows; it breaks once it's about as high as the water's deep (peeling from
      // its peak both ways along the crest), then rolls in as a smaller bore of whitewater
      const grow = Math.min(1, w.age / 6);
      const target = w.H0 * Math.pow(Math.max(0.6, 6 / Math.max(1.6, d)), 0.25) * grow;
      if (!w.broke && target > 0.8 * d && w.age > 4) { w.broke = true; w.tb = 0; }
      if (w.broke) { w.tb += dt; w.bw = Math.min(SPAN, w.tb * w.peel); w.H += (Math.max(0.35, Math.min(w.H, d * 0.55)) - w.H) * Math.min(1, dt * 0.5); }
      else w.H = target;
      if (w.s < -2) { this.dropMesh(w); this.waves.splice(i, 1); continue; }
      // spray off the breaking lip, now and then
      if (w.broke && w.tb < 7 && Math.random() < dt * 6) {
        const side = Math.random() < 0.5 ? -1 : 1, u = w.u0 + side * w.bw, [x, z] = this.toWorld(S, w.s - 0.5, u);
        G.breakables?.debris.burst('drop', 8, x, S.sea + w.H * 0.9, z, -S.nx * 2, 2.4, -S.nz * 2, 1.4);
      }
      this.draw(S, w);
    }
  }
  spawn(S, inSet) {
    const H0 = 1.0 + Math.random() * 0.6 + (inSet === 3 ? 0.35 : 0);   // (the third of a set is the biggest)
    const w = { s: 220, H0, H: 0.1, u0: (Math.random() - 0.5) * 50, peel: 3.5 + Math.random() * 2, broke: false, tb: 0, bw: 0, age: 0, c: 6 };
    this.waves.push(w);
  }
  toWorld(S, s, u) { return [S.ox + S.nx * s + S.tx * u, S.oz + S.nz * s + S.tz * u]; }
  // one wave's surface above the still sea at (s, u) in the spot's frame, its broken amount (0-1) there
  profile(S, w, s, u) {
    const x = s - w.s;                 // + behind the crest (out to sea), - in front of it (towards the shore)
    if (x < -FRONT || x > BACK) return [0, 0];
    const H = w.H, lat = Math.abs(u - w.u0), taper = lat > SPAN * 0.45 ? Math.max(0, 1 - (lat - SPAN * 0.45) / (SPAN * 0.05)) : 1;
    if (taper <= 0) return [0, 0];
    const broken = w.broke && lat < w.bw ? 1 : 0;
    // unbroken: a steep face in front (steeper as it nears breaking), a long gentle back
    const steep = Math.min(1, H / Math.max(0.6, this.depthAt(S, w.s)));
    const wf = broken ? 1.3 + H * 0.5 : Math.max(1.4, 3.6 - steep * 2.2) + H * 0.4, wb = 7 + H * 3;
    let h = x < 0 ? Math.exp(-((x / wf) ** 2)) : Math.exp(-((x / wb) ** 2));
    if (broken) h *= 0.75;
    // the break's edge: the shoulder next to it, where it's about to go, is the steepest
    const edge = w.broke && !broken ? Math.max(0, 1 - (lat - w.bw) / 10) : 0;
    return [h * H * taper * (1 + edge * 0.15), broken ? Math.min(1, h * 1.4) : edge * Math.max(0, 1 - Math.abs(x) / 2) * 0.5 + (steep > 0.75 && x > -1 && x < 0.8 ? 0.35 : 0)];
  }
  // the sea's surface at (x, z): the still level plus the waves there (null away from a surf spot)
  heightAt(x, z) {
    const S = this.cur; if (!S) return null;
    const [s, u] = this.frame(S, x, z);
    let h = S.sea;
    for (const w of this.waves) h += this.profile(S, w, s, u)[0];
    return h;
  }
  // the wave at (x, z) and where on it: {w, x (from its crest, - in front), broken, foam, h}
  waveAt(x, z) {
    const S = this.cur; if (!S) return null;
    const [s, u] = this.frame(S, x, z);
    let best = null;
    for (const w of this.waves) {
      const [h, foam] = this.profile(S, w, s, u); if (h <= 0.05) continue;
      if (!best || h > best.h) best = { w, x: s - w.s, s, u, h, foam, broken: w.broke && Math.abs(u - w.u0) < w.bw };
    }
    return best;
  }
  // ---------------------------------------------------------------- drawing
  material() {
    if (this.mats) return this.mats;
    this.mats = new THREE.MeshStandardNodeMaterial({ vertexColors: true, transparent: true, roughness: 0.18, metalness: 0.05, side: THREE.DoubleSide, depthWrite: true });
    return this.mats;
  }
  makeMesh() {
    const g = new THREE.BufferGeometry(), n = (NU + 1) * (NS + 1);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let j = 0; j < NS; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    g.setIndex(idx);
    const m = new THREE.Mesh(g, this.material()); m.frustumCulled = false; m.receiveShadow = false; m.renderOrder = 2;
    this.G.scene.add(m); return m;
  }
  dropMesh(w) { if (w.mesh) { this.G.scene.remove(w.mesh); w.mesh.geometry.dispose(); w.mesh = null; } }
  draw(S, w) {
    if (!w.mesh) w.mesh = this.makeMesh();
    const P = w.mesh.geometry.attributes.position.array, C = w.mesh.geometry.attributes.color.array;
    const deep = [0.09, 0.29, 0.42], thin = [0.24, 0.58, 0.62], foamC = [0.93, 0.96, 0.97];
    for (let j = 0; j <= NS; j++) {
      const x = -FRONT + (BACK + FRONT) * j / NS, s = w.s + x;
      for (let i = 0; i <= NU; i++) {
        const u = w.u0 - SPAN / 2 + SPAN * i / NU, k = j * (NU + 1) + i;
        let h = 0, foam = 0;
        for (const o of this.waves) { const r = this.profile(S, o, s, u); h += r[0]; if (o === w) foam = r[1]; }
        // (its edges under the sea surface, the swell's highest, so only the wave shows)
        const ex = Math.min(1, Math.min(j, NS - j) / 7, Math.min(i, NU - i) / 14);
        const [wx, wz] = this.toWorld(S, s, u);
        P[k * 3] = wx; P[k * 3 + 1] = S.sea + h - (1 - ex) * 0.5 - 0.06; P[k * 3 + 2] = wz;
        const lit = Math.min(1, h / Math.max(0.5, w.H)), f = Math.min(1, foam);
        for (let c = 0; c < 3; c++) C[k * 4 + c] = (deep[c] + (thin[c] - deep[c]) * lit * lit) * (1 - f) + foamC[c] * f;
        C[k * 4 + 3] = (0.82 + 0.16 * f) * ex * ex * (0.35 + 0.65 * Math.max(lit, f));   // (flat water at its edges fades out: only the swell shows)
      }
    }
    w.mesh.geometry.attributes.position.needsUpdate = true; w.mesh.geometry.attributes.color.needsUpdate = true;
    w.mesh.geometry.computeVertexNormals();
  }
}
