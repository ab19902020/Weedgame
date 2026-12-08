// The drone's 3D far city (v0.88). Beyond the streamed tiles the drone used to see the far terrain's painted texture
// lying flat; now every building on the map stands up with its real footprint, height, roof shape and colours, and
// the woods and hedgerow trees rise as crowns, so from up high the whole island reads as a 3D map.
//
// Cheap by design (tools/world/bake_far_city.mjs bakes www/world/far/city.bin, ~4 MB):
//  - GPU instancing: a unit box (flat roofs) or a unit gabled house, one instance a building; the vertex shader
//    places, turns, sizes and colours it from four small per-instance attributes. 10-16 triangles a building.
//  - Chunks: houses in 2 km chunks drawn within ~4.5 km, bigger buildings in 4 km chunks to the far plane, trees
//    (one in five) in 2 km chunks within ~3 km; each chunk is frustum-culled by three.js and switched by distance.
//  - No overlap with the real streamed tiles: a small per-tile mask texture (one texel a 256 m tile) tells the
//    shader which tiles are drawn in full; their far buildings and trees fold away to nothing.
//  - Only while the drone is up (droneSky.js shows it with the far terrain); nothing is built until first needed.
import * as THREE from 'three/webgpu';
import { attribute, positionLocal, normalLocal, vec2, vec3, float, sin, cos, select, texture, mix, fract, step, smoothstep, uniform, length, cameraPosition } from 'three/tsl';
import { U } from './env.js';
import { treeFar } from './vegetation.js';

const TILE = 256;
// draw distances (m) by graphics quality: houses and trees are the bulk of the triangles
const RANGE = { low: [2800, 1600], medium: [4500, 3000], high: [7000, 4500] };
const BIG_R = 60000;

// unit box, x: -0.5..0.5 along the building's length, z: -0.5..0.5 across it, y: 0..1 foot to eaves (no floor)
function boxGeo() {
  return new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0).toNonIndexed();
}
// unit gabled house: the walls (y 0..1) and a ridge along x; roof vertices carry y = 1 + rise fraction (1 = ridge)
function houseGeo() {
  const P = [], N = [];
  const quad = (a, b, c, d, n) => { for (const v of [a, b, c, a, c, d]) { P.push(...v); N.push(...n); } };
  const tri = (a, b, c, n) => { for (const v of [a, b, c]) { P.push(...v); N.push(...n); } };
  const h = 0.5;
  quad([-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h], [0, 0, 1]);
  quad([h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h], [0, 0, -1]);
  quad([h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h], [1, 0, 0]);
  quad([-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h], [-1, 0, 0]);
  const s = Math.SQRT1_2;
  quad([-h, 1, h], [h, 1, h], [h, 2, 0], [-h, 2, 0], [0, s, s]);      // roof slopes (normals fixed up in the shader)
  quad([h, 1, -h], [-h, 1, -h], [-h, 2, 0], [h, 2, 0], [0, s, -s]);
  tri([h, 1, h], [h, 1, -h], [h, 2, 0], [1, 0, 0]);                   // gable ends
  tri([-h, 1, -h], [-h, 1, h], [-h, 2, 0], [-1, 0, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}
// a tree crown: an eight-faced diamond, y 0..1 (the trunk is lost from up here)
function crownGeo() {
  const g = new THREE.OctahedronGeometry(0.5, 0).translate(0, 0.5, 0);
  return g.index ? g.toNonIndexed() : g;
}

export class FarCity {
  constructor(G) {
    this.G = G; this.ready = false; this.loading = false; this.visible = false;
    this.group = new THREE.Group(); this.group.name = 'farCity'; this.group.visible = false;
    G.scene.add(this.group);
    // which 256 m tiles are drawn in full right now (their far stand-ins fold away)
    const I = G.island;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const k of G.manifest.tiles) { const [a, b] = k.split('_').map(Number); x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); }
    this.mx0 = x0; this.mz0 = z0; this.mw = x1 - x0 + 1; this.mh = z1 - z0 + 1;
    this.maskData = new Uint8Array(this.mw * this.mh);
    this.mask = new THREE.DataTexture(this.maskData, this.mw, this.mh, THREE.RedFormat, THREE.UnsignedByteType);
    this.mask.magFilter = this.mask.minFilter = THREE.NearestFilter; this.mask.generateMipmaps = false; this.mask.needsUpdate = true;
    this.uMask = uniform(new THREE.Vector4(x0, z0, this.mw, this.mh));
    // (v1.7.2) how far out houses and trees are drawn (they grow in over the last fifth of it: no 2 km block of them
    // popping in at once), further the higher you are
    this.uHouseR = uniform(RANGE.medium[0]); this.uTreeR = uniform(RANGE.medium[1]);
    this._maskT = 0; this._maskSig = '';
    void I;
  }

  // the shader's "is this point's tile drawn?": 1 in full (its trees too), 0.5 its lighter detail (no trees), 0 not
  _masked(x, z) {
    const tx = x.div(TILE).floor().sub(this.uMask.x), tz = z.div(TILE).floor().sub(this.uMask.y);
    const uv = vec2(tx.add(0.5).div(this.uMask.z), tz.add(0.5).div(this.uMask.w));
    const inside = step(0, tx).mul(step(0, tz)).mul(step(tx, this.uMask.z.sub(1))).mul(step(tz, this.uMask.w.sub(1)));
    return texture(this.mask, uv).level(0).r.mul(inside);
  }

  // 1 out to 80% of the range, shrinking to nothing at it
  _reach(x, z, R) { return float(1).sub(smoothstep(R.mul(0.8), R, length(vec2(x, z).sub(cameraPosition.xz)))); }

  _buildingMaterial(R) {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0 });
    const iA = attribute('iA', 'vec4'), iB = attribute('iB', 'vec4'), iW = attribute('iW', 'vec3'), iR = attribute('iR', 'vec3');
    const x = iA.x, z = iA.y, ang = iA.z, s = R ? this._reach(x, z, R) : float(1), L = iA.w.mul(s), Wd = iB.x.mul(s), y0 = iB.y, h = iB.z.mul(s), rh = iB.w.mul(s);
    const p = positionLocal;
    const roofPart = step(1.001, p.y);
    const ly = select(p.y.greaterThan(1.0), h.add(p.y.sub(1).mul(rh)), p.y.mul(h));
    const lx = p.x.mul(L), lz = p.z.mul(Wd);
    const ca = cos(ang), sa = sin(ang);
    const wx = x.add(lx.mul(ca)).sub(lz.mul(sa)), wz = z.add(lx.mul(sa)).add(lz.mul(ca));
    const fold = step(0.25, this._masked(x, z));
    m.positionNode = vec3(wx, y0.add(ly).sub(fold.mul(1e5)), wz);
    // normals: turned with the building; the roof slopes' pitch from its real rise over half its width
    const n = normalLocal;
    const slopeN = vec3(0, Wd.mul(0.5), n.z.sign().mul(rh)).normalize();
    const nl = select(roofPart.greaterThan(0.5).and(n.y.greaterThan(0.1)), slopeN, n);
    m.normalNode = vec3(nl.x.mul(ca).sub(nl.z.mul(sa)), nl.y, nl.x.mul(sa).add(nl.z.mul(ca))).normalize();
    // colours (sRGB bytes baked to 0..1): the roof's on the roof and a flat roof's top, the wall's elsewhere
    const top = step(0.5, n.y).max(roofPart.mul(step(0.1, n.y)));
    const srgb = c => c.pow(2.2);
    const wallC = srgb(iW), roofC = srgb(iR);
    // a hint of storeys and windows on the walls, which light up here and there at night
    const storey = fract(ly.div(3.0));
    const win = step(0.35, storey).mul(step(storey, 0.75)).mul(float(1).sub(top)).mul(step(2.4, ly));
    const lit = step(0.55, fract(sin(x.mul(12.9898).add(z.mul(78.233))).mul(43758.5453)));
    m.colorNode = mix(mix(wallC, wallC.mul(0.72), win.mul(0.6)), roofC, top);
    m.emissiveNode = vec3(1.0, 0.78, 0.45).mul(win).mul(lit).mul(U.night).mul(0.55);
    return m;
  }

  _treeMaterial() {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0 });
    const iT = attribute('iT', 'vec4'), iK = attribute('iK', 'float');
    const x = iT.x, z = iT.y, y = iT.z, h = iT.w;
    const conifer = step(2.5, iK), shrub = step(1.5, iK).mul(float(1).sub(conifer));
    // (v1.7.2) where a tile is drawn in full its own trees are there near you, fading out at treeFar (vegetation.js):
    // these grow in just as they go, so there's no ring round you with no trees in it (from a plane a few hundred
    // metres up, that was everything in sight). Over the lighter tiles (no trees of their own) they stay. And, one in
    // five of the map's trees standing for all of them, each a little fuller than the tree it is
    const dc = length(vec3(x, y.add(h.mul(0.5)), z).sub(cameraPosition));
    const grow = float(1).sub(step(0.75, this._masked(x, z)).mul(float(1).sub(smoothstep(treeFar.sub(75), treeFar.sub(5), dc))));
    const s = grow.mul(this._reach(x, z, this.uTreeR)).mul(1.25);
    const rad = h.mul(mix(mix(0.36, 0.42, shrub), 0.2, conifer)).mul(s), tall = h.mul(mix(mix(0.72, 0.6, shrub), 0.85, conifer)).mul(s);
    const p = positionLocal;
    m.positionNode = vec3(x.add(p.x.mul(rad.mul(2))), y.add(h.mul(s).sub(tall)).add(p.y.mul(tall)).sub(float(1).sub(step(0.001, s)).mul(1e5)), z.add(p.z.mul(rad.mul(2))));
    const v = fract(sin(x.mul(7.31).add(z.mul(3.17))).mul(4375.85));
    const green = mix(vec3(0.07, 0.15, 0.05), vec3(0.13, 0.22, 0.07), v);
    m.colorNode = mix(green, vec3(0.05, 0.11, 0.06), conifer);
    return m;
  }

  async load() {
    this.loading = true;
    try {
      const r = await fetch('world/far/city.bin'); if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = await r.arrayBuffer(), dv = new DataView(buf);
      if (dv.getUint32(0, true) !== 0x43464347) throw new Error('not a far city file');
      const nb = dv.getUint32(8, true), nt = dv.getUint32(12, true);
      let off = 16;
      const pad4 = n => (n + 3) & ~3;
      const take = (Ctor, n, per = 1) => { const a = new Ctor(buf, off, n * per); off += pad4(n * per * Ctor.BYTES_PER_ELEMENT); return a; };
      const bx = take(Int16Array, nb), bz = take(Int16Array, nb), ba = take(Uint16Array, nb), bl = take(Uint16Array, nb), bw = take(Uint16Array, nb);
      const by = take(Int16Array, nb), bh = take(Uint16Array, nb), brh = take(Uint8Array, nb), brf = take(Uint8Array, nb), bc = take(Uint8Array, nb);
      take(Uint8Array, nb);
      const bwc = take(Uint8Array, nb, 3), brc = take(Uint8Array, nb, 3);
      const tx = take(Int16Array, nt), tz = take(Int16Array, nt), ty = take(Int16Array, nt), th = take(Uint8Array, nt), tk = take(Uint8Array, nt);

      // sort into chunks: [kind][chunk key] -> indices
      const chunks = new Map();
      const add = (kind, size, x, z, i) => {
        const cx = Math.floor(x / size), cz = Math.floor(z / size), key = `${kind}:${cx}_${cz}`;
        let c = chunks.get(key); if (!c) chunks.set(key, c = { kind, size, cx, cz, idx: [] });
        c.idx.push(i);
      };
      for (let i = 0; i < nb; i++) {
        const house = (bc[i] === 1 || bc[i] === 2 || bc[i] === 4 || bc[i] === 5) && bl[i] * bw[i] < 40000;   // < 400 m²
        const pitched = brf[i] > 0;
        add(house ? (pitched ? 'hp' : 'hf') : (pitched ? 'bp' : 'bf'), house ? 2048 : 4096, bx[i], bz[i], i);
      }
      for (let i = 0; i < nt; i++) add('t', 2048, tx[i], tz[i], i);

      const geos = { box: boxGeo(), house: houseGeo(), crown: crownGeo() };
      const bMat = this._buildingMaterial(null), hMat = this._buildingMaterial(this.uHouseR), tMat = this._treeMaterial();
      this.chunks = [];
      for (const c of chunks.values()) {
        const n = c.idx.length, tree = c.kind === 't';
        const base = tree ? geos.crown : (c.kind[1] === 'p' ? geos.house : geos.box);
        const g = new THREE.InstancedBufferGeometry();
        g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal);
        g.instanceCount = n;
        let ymin = 1e9, ymax = -1e9;
        if (tree) {
          const T4 = new Float32Array(n * 4), K = new Float32Array(n);
          c.idx.forEach((i, j) => { T4.set([tx[i], tz[i], ty[i] / 10, th[i]], j * 4); K[j] = tk[i]; ymin = Math.min(ymin, ty[i] / 10); ymax = Math.max(ymax, ty[i] / 10 + th[i]); });
          g.setAttribute('iT', new THREE.InstancedBufferAttribute(T4, 4)); g.setAttribute('iK', new THREE.InstancedBufferAttribute(K, 1));
        } else {
          const A4 = new Float32Array(n * 4), B4 = new Float32Array(n * 4), W3 = new Float32Array(n * 3), R3 = new Float32Array(n * 3);
          c.idx.forEach((i, j) => {
            const y0 = by[i] / 10, h = bh[i] / 10, rh = brf[i] ? brh[i] / 5 : 0;
            A4.set([bx[i], bz[i], ba[i] / 65535 * Math.PI * 2, bl[i] / 10], j * 4);
            B4.set([bw[i] / 10, y0 - 3, h + 3, rh], j * 4);   // (sunk 3 m: the far terrain is the lowest ground in each 64 m cell)
            W3.set([bwc[i * 3] / 255, bwc[i * 3 + 1] / 255, bwc[i * 3 + 2] / 255], j * 3);
            R3.set([brc[i * 3] / 255, brc[i * 3 + 1] / 255, brc[i * 3 + 2] / 255], j * 3);
            ymin = Math.min(ymin, y0 - 3); ymax = Math.max(ymax, y0 + h + rh);
          });
          g.setAttribute('iA', new THREE.InstancedBufferAttribute(A4, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B4, 4));
          g.setAttribute('iW', new THREE.InstancedBufferAttribute(W3, 3)); g.setAttribute('iR', new THREE.InstancedBufferAttribute(R3, 3));
        }
        // bounds for frustum culling: the chunk's square (plus a margin for buildings straddling its edge)
        const s = c.size, cxm = (c.cx + 0.5) * s, czm = (c.cz + 0.5) * s;
        g.boundingBox = new THREE.Box3(new THREE.Vector3(c.cx * s - 150, ymin, c.cz * s - 150), new THREE.Vector3((c.cx + 1) * s + 150, ymax, (c.cz + 1) * s + 150));
        g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
        const mesh = new THREE.Mesh(g, tree ? tMat : c.kind[0] === 'h' ? hMat : bMat);
        mesh.castShadow = false; mesh.receiveShadow = false; mesh.matrixAutoUpdate = false;
        mesh.name = 'farCity:' + c.kind;
        this.group.add(mesh);
        this.chunks.push({ mesh, n, kind: c.kind, x: cxm, z: czm, half: s * 0.75 });
      }
      this.ready = true;
      this.counts = { buildings: nb, trees: nt, chunks: this.chunks.length };
    } catch (e) { console.warn('far city', e); }
    this.loading = false;
  }

  _updateMask() {
    const D = this.maskData; D.fill(0);
    for (const t of this.G.tiles.tiles.values()) {
      if (!t.group || !this.G.tiles.solid(t)) continue;   // (v1.7.2: not while it's still fading in, or the street layer out)
      const i = t.ix - this.mx0, j = t.iz - this.mz0;
      if (i >= 0 && j >= 0 && i < this.mw && j < this.mh) D[j * this.mw + i] = t.lod === 0 ? 255 : 128;
    }
    // re-upload only when something changed
    let sig = 0; for (let k = 0; k < D.length; k += 7) sig = (sig * 31 + D[k] + k) | 0;
    if (sig !== this._maskSig) { this._maskSig = sig; this.mask.needsUpdate = true; }
  }

  update(dt, show, agl = 0) {
    if (show && !this.ready && !this.loading) this.load();
    const on = show && this.ready;
    this.group.visible = on;
    if (!on) return;
    if ((this._maskT -= dt) <= 0) { this._maskT = 0.1; this._updateMask(); }
    const cam = this.G.camera.position;
    // (read each frame: the preset can change) (v1.7.2) and further out the higher you are, as you'd see: twice as far
    // for the houses by 1,500 m up, 1.8 times for the trees
    const k = Math.min(1, Math.max(0, (agl - 200) / 1300)), [H0, T0] = RANGE[this.G.quality] || RANGE.medium;
    const HOUSE_R = H0 * (1 + k), TREE_R = T0 * (1 + 0.8 * k);
    this.uHouseR.value = HOUSE_R; this.uTreeR.value = TREE_R;
    for (const c of this.chunks) c.mesh.visible = Math.hypot(c.x - cam.x, c.z - cam.z) - c.half < (c.kind === 't' ? TREE_R : c.kind[0] === 'h' ? HOUSE_R : BIG_R);
  }
  // instances switched on, by kind (dev / perf probes)
  stats() { const o = {}; for (const c of this.chunks || []) if (c.mesh.visible) o[c.kind] = (o[c.kind] || 0) + c.n; return o; }
}
