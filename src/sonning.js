// (v1.6.8) Sonning House: a gated riverside estate on the Thames at Sonning, yours to buy (or, in the Dev menu, Give me
// everything). The house, its grounds and the garage under the lawn are built in Blender (tools/sonning: layout.py is
// the plan, model.py the models, both read by this file as www/assets/sonning/estate.json):
//   grounds.glb   the lawns and borders, the lime avenue, the forecourt and its fountain, the terraces, the pergola walk
//                 and the summer house by the river, the fence all round and its gate (two leaves this file swings)
//   house.glb     the outside of the house: the double-height glass hall between its two wings, the spa wing
//   interior.glb  the rooms, furnished, their light baked into the vertices (drawn unlit, as the casino is)
//   garage.glb    the garage under the lawn for ten cars, the ramp's door (lifted here), the lift up to the house
// The estate stands in the world as it is: you drive up the avenue (once the gate's opened from your phone), round the
// fountain, or down the ramp into the garage; the lawn, the ramp and the garage floor are the ground here (tiles.ground
// and vehicleGround are wrapped), the fence, the gate, the house's walls and the garage's are walls, for you, for cars
// and for everyone else. Nobody else comes in: the people walking by are kept outside the fence, and the gate opens for
// the owner only. The house is walked into through its front door (or the garden door, or the lift from the garage),
// like the casino: its rooms, both floors, the stair, the pool.
import { EstateProps } from './estateProps.js';
import { rectRoof } from './roofs.js';
import { SonningLane } from './sonningLane.js';
import { SonningCinema } from './sonningCinema.js';
import { SonningCare } from './sonningCare.js';
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { uniform, vec3, vec4, float, sin, abs, pow, mix, smoothstep, step, positionWorld, materialColor } from 'three/tsl';
import { enter as swimEnter } from './swim.js';
import { cash } from './food.js';
import { MODELS, PACK } from './vehicles.js';

// where it is (the plan's origin, the middle of the hall), and its gate on the lane
export const ESTATE = { name: 'Sonning House', x: -3105, z: -4990, gateX: -3105 + 146, gateZ: -4990, price: 8750000 };
const OX = ESTATE.x, OZ = ESTATE.z;
// (v1.7.1) the garage's collection, each in its own custom spray and wheels (carCustom.js ids: finish 1 metallic,
// 2 pearlescent, 5 chrome, 6 candy, 7 chameleon, 11 metal flake, 12 liquid metal, 13 satin metallic, 14 holographic;
// rimStyle, wheel paint, tint, neon). (v1.7.12) every bay filled, the finest cars in the game, a private plate and
// coloured tyre smoke on each: the hypercar on the turntable in the east end's round, then a car a bay in the plan's
// order (layout.py BAYS: the north side, the south side, round the east end). [model, custom]
const SPRAY = (paint, finish, rimStyle, wheel, o = {}) => ({ paint, secondary: 0x121316, twoTone: 0, finish, pearl: o.pearl ?? 0xffd24c, wheel, rimStyle,
  tint: o.tint ?? 2, neon: o.neon ?? 0, plateText: o.plate ?? '', plateStyle: o.ps ?? 4, spoiler: 0, kit: 0, stance: o.stance ?? 0, stripe: 0, headlight: 0, kitPaint: 0,
  rimLip: o.lip ?? 0, smoke: o.smoke ?? 0, horn: 0 });
const H = Math.PI / 2;
const CANDY_GREEN = 0x0fae46;
export const FLEET = [
  // the turntable: the W16 hypercar in candy green over gold pearl, gold-chrome concave wheels, lime smoke
  ['hyperw16', SPRAY(CANDY_GREEN, 6, 25, 34, { pearl: 0xffd24c, lip: 2, plate: 'SONNING', smoke: 5 })],
  // the north side, west of the way in, then east of it
  ['lambo', SPRAY(0xf2efe6, 2, 27, 24, { pearl: 0x7ac8ff, plate: 'V12 LMB', smoke: 6 })],                 // pearl white, black chrome
  ['f40', SPRAY(0xd8dde2, 12, 18, 3, { plate: 'F40 GT', smoke: 2 })],                                    // liquid silver, gold turbofans
  ['porsche911', SPRAY(CANDY_GREEN, 6, 26, 24, { plate: 'P911 S', smoke: 5 })],                          // candy green, black chrome
  ['audir8', SPRAY(0x6a1fb8, 6, 23, 20, { pearl: 0xb04cff, plate: 'R8 V10', smoke: 7, lip: 5 })],         // candy purple, polished 3-piece
  ['gclass', SPRAY(0x16171a, 13, 24, 24, { plate: 'G6 GMA', smoke: 1, tint: 3 })],                      // satin black on black
  ['rangerover', SPRAY(0x123a26, 1, 13, 36, { plate: 'RR AUTO', smoke: 0, tint: 3 })],                   // British racing green
  ['jaguargt2', SPRAY(CANDY_GREEN, 6, 24, 34, { plate: 'XKR GT2', smoke: 4 })],                          // candy green, gold chrome
  ['bentley', SPRAY(0x0c1a3c, 2, 19, 6, { pearl: 0x7ac8ff, plate: 'MULSANN', smoke: 7, tint: 3 })],     // midnight pearl, chrome wire wheels
  // the south side, west to east, under the house's name
  ['hyperw16', SPRAY(0x2ef2ff, 14, 25, 31, { plate: 'HYPR W16', smoke: 9 })],                            // holographic, neo chrome
  ['lux_saloon', SPRAY(0x0d0e10, 2, 19, 6, { pearl: 0xb04cff, plate: 'LWB 1', smoke: 1, tint: 4 })],    // black pearl, chrome
  ['lux_saloon', SPRAY(0xf0f2f5, 2, 23, 34, { pearl: 0xffd24c, plate: 'LWB 2', smoke: 0, tint: 4 })],   // pearl white, gold chrome
  ['bentley', SPRAY(0x5a0b16, 6, 17, 34, { plate: 'BENTLY', smoke: 2, tint: 3 })],                      // candy burgundy, gold mesh
  ['lambo', SPRAY(0x22e88a, 7, 13, 33, { pearl: 0xb04cff, plate: 'LAMBO 7', smoke: 5 })],                // chameleon green to violet
  ['orange_super', SPRAY(0x5a1fa8, 11, 4, 24, { plate: 'FLAKE 1', smoke: 7 })],                          // purple metal flake
  ['f40', SPRAY(0xf5c400, 6, 18, 1, { plate: 'GIALLO', smoke: 4 })],                                    // candy yellow, black turbofans
  ['porsche911', SPRAY(0xd49a8e, 5, 22, 26, { plate: 'ROSE 911', smoke: 8 })],                           // rose chrome, machined black
  ['audir8', SPRAY(CANDY_GREEN, 6, 27, 34, { plate: 'R8 GRN', smoke: 5 })],                              // candy green, gold chrome
  ['gclass', SPRAY(CANDY_GREEN, 3, 24, 37, { plate: 'G WAGON', smoke: 5, tint: 3 })],                    // matte candy green, satin black
  ['lux_tourer', SPRAY(0x139a94, 6, 15, 34, { plate: 'GT TEAL', smoke: 8 })],                           // candy teal, gold chrome
  ['jaguargt2', SPRAY(0xb8632a, 12, 24, 24, { plate: 'COPPER', smoke: 3 })],                             // liquid copper, black chrome
  ['lux_tourer', SPRAY(0x0d0e10, 9, 25, 32, { plate: 'CARBON', smoke: 2 })],                             // carbon, candy-red chrome
  // round the east end, facing the turntable
  ['orange_super', SPRAY(0xd84d09, 6, 4, 24, { pearl: 0xffd24c, plate: 'ORANGE', smoke: 3 })],           // candy orange, black chrome
  ['lambo', SPRAY(CANDY_GREEN, 6, 13, 33, { plate: 'CANDY', smoke: 5 })],                                // candy green, candy-green chrome
  ['f40', SPRAY(0xc0101c, 6, 18, 3, { plate: 'ROSSO', smoke: 2 })],                                      // candy red, gold turbofans
  ['hyperw16', SPRAY(0x1a46c8, 6, 17, 20, { plate: 'BLUE W16', smoke: 6, lip: 1 })],                     // candy blue, polished mesh
  ['lux_tourer', SPRAY(0x4a148c, 13, 15, 34, { plate: 'V12 GT', smoke: 7 })],                            // satin purple, gold chrome
];
// lit from within: these glow at night (and a little by day)
const GLOW = new Set(['lamp', 'glow', 'cove', 'poolglow', 'padlight', 'fire', 'screen', 'stars', 'sign', 'skylight']);
// (v1.7.3) the house was modelled surface on surface: the cove lights on the plaster, the rugs on the carpet, the pool's
// lights in its wall, a cabinet's panel on another's, all in the same plane, and they flickered through each other as
// you moved. Drawn in layers instead, the room's own surfaces at the back, then the furniture, then what's on it, then
// the lights and pictures, each a hair nearer the camera than the layer under it (polygon offset), so the top one wins
const TIER = (() => {
  const t = new Map(), set = (n, k) => { for (const m of n.split(' ')) t.set(m, k); };
  set('walnut steel bronze nero charcoal cream white leather cedar brass mirror terracotta soil bark', 1);
  set('black velvet blush greige linen paintY baypaint redpaint leaf leaf2 leaf3 olivel blossom paint tread', 2);
  set('lamp glow cove poolglow padlight fire screen stars sign art0 art1 art2 art3 gart0 gart1 gart2 skylight', 3);
  return t;
})();
// (v1.7.0) the leaf cards' tints (halved, as tiles.js's: vegetation.js doubles them): lime, oak, sunlit, yew and cedar,
// box and shrubs, olive and lavender's grey-green, willow, birch, copper
const CARD_TINT = [[0.56, 0.72, 0.33], [0.44, 0.64, 0.34], [0.6, 0.76, 0.34], [0.27, 0.5, 0.31], [0.34, 0.58, 0.3],
  [0.5, 0.6, 0.46], [0.64, 0.8, 0.3], [0.58, 0.74, 0.36], [0.74, 0.38, 0.31]];
const K = 1.25;   // the baked rooms' brightness (their light's normalised in the bake: model.py)
// (v1.6.8) the pool: its water moving, the light through it rippling over the mosaic (one clock for both)
const TIME = uniform(0);
function caustic(t) {
  const u = positionWorld.xz.mul(1.35);
  const a = sin(u.x.add(sin(u.y.mul(1.7).add(t.mul(0.9))).mul(1.4)).add(t.mul(0.6)));
  const b = sin(u.y.add(sin(u.x.mul(1.5).sub(t.mul(0.8))).mul(1.4)).sub(t.mul(0.5)));
  const c = sin(u.x.mul(0.7).add(u.y.mul(0.9)).add(sin(u.x.mul(2.3).add(t)).mul(0.8)).sub(t.mul(0.7)));
  return pow(float(1).sub(abs(a.add(b).add(c)).mul(0.36)).clamp(0, 1), 7);
}
// the water: turquoise over the shallows, a deeper blue over the well, ripples catching the light, bright crests
function poolWater(L) {
  const F = L.house.poolFloor, t = TIME;
  const shallow = F ? smoothstep(OX + F.well, OX + F.slope, positionWorld.x) : float(1);
  const p = positionWorld.xz;
  const h = sin(p.x.mul(1.7).add(p.y.mul(0.6)).add(t.mul(1.3))).add(sin(p.x.mul(-0.8).add(p.y.mul(2.1)).add(t.mul(1.7)))).mul(0.5)
    .add(sin(p.x.mul(3.1).sub(p.y.mul(2.6)).sub(t.mul(2.2))).mul(0.25));
  const deep = vec3(0.012, 0.16, 0.3), light = vec3(0.09, 0.52, 0.62);
  let col = mix(deep, light, shallow).mul(float(0.85).add(h.mul(0.12)));
  col = col.add(vec3(0.75, 0.92, 1).mul(caustic(t.mul(1.4)).mul(0.22))).add(vec3(1, 1, 1).mul(smoothstep(0.82, 1.0, h).mul(0.25)));
  const n = new THREE.MeshBasicNodeMaterial({ name: 'water', transparent: true, depthWrite: false, side: THREE.DoubleSide });
  n.colorNode = vec4(col, mix(float(0.8), float(0.55), shallow));
  return n;
}
const money = n => '£' + Math.round(n).toLocaleString('en-GB');
const smooth = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const inR = (x, z, r, p = 0) => x >= r[0] - p && x <= r[2] + p && z >= r[1] - p && z <= r[3] + p;
// a circle (x, z, r) out of a box (cx, cz, half widths): the nearer side
function outOfBox(x, z, r, cx, cz, hw, hd) {
  const qx = Math.max(cx - hw, Math.min(cx + hw, x)), qz = Math.max(cz - hd, Math.min(cz + hd, z)), ex = x - qx, ez = z - qz, d = Math.hypot(ex, ez);
  if (d >= r) return null;
  if (d > 1e-4) return [qx + ex / d * r, qz + ez / d * r];
  const px = hw + r - Math.abs(x - cx), pz = hd + r - Math.abs(z - cz);
  return px < pz ? [x + Math.sign(x - cx || 1) * px, z] : [x, z + Math.sign(z - cz || 1) * pz];
}
// a circle out of a thin wall (ax, az)-(bx, bz) of half thickness T
function outOfSeg(x, z, r, ax, az, bx, bz, T = 0.12) {
  const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
  let t = ((x - ax) * ex + (z - az) * ez) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz), R = r + T;
  if (d >= R) return null;
  if (d > 1e-4) return [px + (x - px) / d * R, pz + (z - pz) / d * R];
  const L = Math.sqrt(L2); return [px - ez / L * R, pz + ex / L * R];
}
// where a segment (x0, z0)-(x1, z1) first crosses a wall: the fraction along it (1: it doesn't)
function segHit(x0, z0, x1, z1, ax, az, bx, bz) {
  const rx = x1 - x0, rz = z1 - z0, sx = bx - ax, sz = bz - az, den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-9) return 1;
  const t = ((ax - x0) * sz - (az - z0) * sx) / den, u = ((ax - x0) * rz - (az - z0) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : 1;
}

export class Estate {
  constructor(G) {
    this.G = G; this.L = null; this.models = {}; this.loading = {}; this.gate = 0; this.gateWant = 0; this.gateT = 0;
    this.door = 0; this.doorWant = 0; this.doorT = 0; this.glows = []; this.group = new THREE.Group(); this.group.name = 'sonning';
    this.house = null; this._veg = new WeakSet(); this._vegT = 0;
    fetch('assets/sonning/estate.json').then(r => r.json()).then(L => this.setup(L)).catch(e => console.warn('Sonning House', e));
    this.hook();
  }
  get ready() { return !!this.L; }
  setup(L) {
    this.L = L; this.Y0 = L.y0; this.FL = L.fl;
    const [x0, z0, x1, z1] = L.rect, A = L.apron;
    this.box = [Math.min(x0, A[0]), Math.min(z0, A[1]), Math.max(x1, A[2]), Math.max(z1, A[3])];
    this.group.position.set(OX, L.y0, OZ); this.G.scene.add(this.group);
    const T = L.terrain; this.T = { x0: T.x0, z0: T.z0, st: T.step, rows: T.rows, nx: T.rows[0].length, nz: T.rows.length };
    // the walls of the grounds, for walking and for cars: the fence (its gate's leaves are added as they swing), the
    // piers, the house's outside walls, the ramp's walls, the summer house
    const W = this.walls = [];
    for (const [ax, az, bx, bz, h] of L.fence) W.push({ ax, az, bx, bz, h, T: 0.16 });
    for (const r of L.shell) { const [a, b, c, d] = r; W.push({ ax: a, az: b, bx: c, bz: b, h: 9, T: 0.12, house: 1 }, { ax: c, az: b, bx: c, bz: d, h: 9, T: 0.12, house: 1 }, { ax: c, az: d, bx: a, bz: d, h: 9, T: 0.12, house: 1 }, { ax: a, az: d, bx: a, bz: b, h: 9, T: 0.12, house: 1 }); }
    const R = L.ramp; for (const x of [R.x0, R.x1]) W.push({ ax: x, az: R.z0 + 1.2, bx: x, bz: R.z1, h: 1.1, T: 0.18, ramp: 1 });
    for (const [a, b, c, d, h] of L.blocks || []) W.push({ ax: a, az: b, bx: c, bz: b, h, T: 0.1 }, { ax: c, az: b, bx: c, bz: d, h, T: 0.1 }, { ax: c, az: d, bx: a, bz: d, h, T: 0.1 }, { ax: a, az: d, bx: a, bz: b, h, T: 0.1 });   // (v1.6.9) the planters
    const S = L.summer; W.push({ ax: S[0], az: S[1], bx: S[2], bz: S[1], h: 3, T: 0.1 }, { ax: S[2], az: S[1], bx: S[2], bz: S[3], h: 3, T: 0.1 }, { ax: S[2], az: S[3], bx: S[0], bz: S[3], h: 3, T: 0.1 }, { ax: S[0], az: S[3], bx: S[0], bz: S[1], h: 3, T: 0.1 });
    // the garage's walls (below the lawn: only for what's down there), its door in the ramp's end. (v1.7.7) A gallery:
    // a hall with half-round ends, the lounge's podium raised in its west end behind glass (its two steps down, which a
    // car can't take: gcar), the lift lobby off it, the two columns; the sofa, its table, the wheels' plinths
    const Gg = L.garage, [d0, d1] = Gg.door, Hh = Gg.hall, LO = L.lounge, LB = L.lobby, gw = this.gwalls = [], gc = this.gcar = [];
    if (Hh) {
      const { cx0, cx1, cz, r } = Hh, rad = Math.PI / 180;
      const arc = (c, a0, a1) => { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 6)); for (let k = 0; k < n; k++) { const t0 = (a0 + (a1 - a0) * k / n) * rad, t1 = (a0 + (a1 - a0) * (k + 1) / n) * rad; gw.push([c + r * Math.cos(t0), cz + r * Math.sin(t0), c + r * Math.cos(t1), cz + r * Math.sin(t1)]); } };
      gw.push([cx0, cz - r, d0, cz - r], [d1, cz - r, cx1, cz - r], [cx1, cz + r, cx0, cz + r]);
      arc(cx1, -90, 90);
      if (LB) {
        const ao = Math.asin((LB[3] - LB[1]) / 2 / r) / rad;
        arc(cx0, 90, 180 - ao); arc(cx0, 180 + ao, 270);
        gw.push([LB[2], LB[1], LB[0], LB[1]], [LB[0], LB[1], LB[0], LB[3]], [LB[0], LB[3], LB[2], LB[3]]);
      } else arc(cx0, 90, 270);
      if (LO) {
        const zm = cz - Math.sqrt(r * r - (LO.x1 - cx0) ** 2), zM = 2 * cz - zm, xe = LO.x1 + LO.run * (Math.round(LO.h / 0.15) - 1);
        gw.push([LO.x1, zm, LO.x1, LO.z0], [LO.x1, LO.z1, LO.x1, zM], [LO.x1, LO.z0, xe, LO.z0], [LO.x1, LO.z1, xe, LO.z1]);
        gc.push([xe, LO.z0, xe, LO.z1]);
      }
      const q = (Gg.colr || 0.34) + 0.04;
      for (const [x, z] of Gg.cols || []) gw.push([x - q, z - q, x + q, z - q], [x + q, z - q, x + q, z + q], [x + q, z + q, x - q, z + q], [x - q, z + q, x - q, z - q]);
    } else gw.push([Gg.x0, Gg.z0, d0, Gg.z0], [d1, Gg.z0, Gg.x1, Gg.z0], [Gg.x1, Gg.z0, Gg.x1, Gg.z1], [Gg.x1, Gg.z1, Gg.x0, Gg.z1], [Gg.x0, Gg.z1, Gg.x0, Gg.z0]);
    for (const [a, b, c, d] of L.gblocks || []) gw.push([a, b, c, b], [c, b, c, d], [c, d, a, d], [a, d, a, b]);   // (v1.6.9) the lounge, the tool chests
    this.posts = [...L.trees.map(([x, z, r]) => [x, z, r]), ...(L.bollards || []).map(([x, z]) => [x, z, 0.14]), ...L.piers.map(([x, z]) => [x, z, 0.75]), [L.court.x, L.court.z, L.court.island + 0.3]];
    this.house = new HouseIndoors(this);
    this.lane = new SonningLane(this.G, OX, OZ);
    this.care = new SonningCare(this);
    this.foliage();
  }
  // (v1.7.0) the planting's leaves: the map's own leaf-card crowns (vegetation.js, the same geometry and material as
  // every tree in the county), where model.py listed them (estate.json 'cards'); the trunks and limbs are modelled
  foliage() {
    const T = this.G.tiles, C = this.L?.cards;
    if (this.leafMeshes || !C?.length) return;
    if (!T?.mats?.crown || !T.crownGeo) return;   // (the tiles not up yet: update() asks again)
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const sm = !!this.G.renderer?.shadowMap?.enabled && this.G.budget?.shadow?.trees !== false;
    this.leafMeshes = [];
    for (const kind of [0, 1]) {
      const list = []; for (let i = 0; i < C.length; i++) if (C[i][7] === kind) list.push(C[i]);
      if (!list.length) continue;
      const im = new THREE.InstancedMesh(kind ? T.bushGeo : T.crownGeo, T.mats.crown, list.length);
      im.name = kind ? 'sonning-shrubs' : 'sonning-crowns';
      list.forEach(([x, y, z, rx, ry, rz, t], i) => {
        const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, r = h - Math.floor(h);
        q.setFromAxisAngle(up, r * 6.283);
        m.compose(p.set(x, y, z), q, s.set(rx, ry, rz)); im.setMatrixAt(i, m);
        const c = CARD_TINT[t] || CARD_TINT[1], v = 0.92 + 0.16 * r;
        im.setColorAt(i, col.setRGB(c[0] * v, c[1] * v, c[2] * v));
      });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = sm && !kind; im.receiveShadow = sm;
      im.computeBoundingSphere();
      this.group.add(im); this.leafMeshes.push(im);
    }
  }
  // ---------------------------------------------------------------- the ground here: lawn, terraces, ramp, garage
  terrain(lx, lz) {
    const T = this.T; let gx = (lx - T.x0) / T.st, gz = (lz - T.z0) / T.st;
    const i = Math.max(0, Math.min(T.nx - 2, Math.floor(gx))), j = Math.max(0, Math.min(T.nz - 2, Math.floor(gz)));
    const u = Math.max(0, Math.min(1, gx - i)), v = Math.max(0, Math.min(1, gz - j)), r0 = T.rows[j], r1 = T.rows[j + 1];
    return r0[i] * (1 - u) * (1 - v) + r0[i + 1] * u * (1 - v) + r1[i] * (1 - u) * v + r1[i + 1] * u * v - this.Y0;
  }
  inside(lx, lz) { const L = this.L; return inR(lx, lz, L.rect) || inR(lx, lz, L.apron); }
  edgeDist(lx, lz) {
    let best = 1e9;
    for (const [ax, az, bx, bz] of this.L.edges) {
      const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((lx - ax) * ex + (lz - az) * ez) / (ex * ex + ez * ez)));
      best = Math.min(best, Math.hypot(lx - ax - ex * t, lz - az - ez * t));
    }
    return best;
  }
  lawn(lx, lz) { return this.terrain(lx, lz) * (1 - smooth(this.edgeDist(lx, lz) / this.L.blend)); }
  rampY(lz) {
    const R = this.L.ramp, Lr = R.z1 - R.z0, t = (lz - R.z0) / Lr, e = R.ease / Lr, s = 1 / (1 - e);
    if (t <= 0) return 0; if (t >= 1) return -R.drop;
    const f = t < e ? s * t * t / (2 * e) : t > 1 - e ? 1 - s * (1 - t) ** 2 / (2 * e) : s * (t - e / 2);
    return -R.drop * f;
  }
  inGarage(lx, lz, p = 0) { const g = this.L.garage; return lx > g.x0 - p && lx < g.x1 + p && lz > g.z0 - p && lz < g.z1 + p; }
  // (v1.7.7) within the gallery's own outline (its hall with half-round ends, or the lift lobby off it), pad in from its walls
  inHall(lx, lz, pad = 0) {
    const H = this.L.garage.hall, LB = this.L.lobby;
    if (!H) return this.inGarage(lx, lz, -pad);
    if (LB && lx > LB[0] + pad && lx < LB[2] + 0.3 && lz > LB[1] + pad && lz < LB[3] - pad) return true;
    const c = lx < H.cx0 ? H.cx0 : lx > H.cx1 ? H.cx1 : lx;
    return Math.hypot(lx - c, lz - H.cz) < H.r - pad;
  }
  // (lx, lz) brought inside that outline, pad in from the walls (into the lobby if it's beside it)
  hallClamp(lx, lz, pad, out = this._hc ||= [0, 0]) {
    const H = this.L.garage.hall, LB = this.L.lobby;
    out[0] = lx; out[1] = lz;
    if (this.inHall(lx, lz, pad)) return out;
    if (!H) { const g = this.L.garage; out[0] = Math.max(g.x0 + pad, Math.min(g.x1 - pad, lx)); out[1] = Math.max(g.z0 + pad, Math.min(g.z1 - pad, lz)); return out; }
    if (LB && lx < LB[2] + 0.3 && lz > LB[1] && lz < LB[3]) { out[0] = Math.max(LB[0] + pad, lx); out[1] = Math.max(LB[1] + pad, Math.min(LB[3] - pad, lz)); return out; }
    const c = lx < H.cx0 ? H.cx0 : lx > H.cx1 ? H.cx1 : lx, dx = lx - c, dz = lz - H.cz, d = Math.hypot(dx, dz) || 1, R = H.r - pad;
    out[0] = c + dx / d * R; out[1] = H.cz + dz / d * R; return out;
  }
  // the garage's floor at (lx, lz): the hall's, or (v1.7.7) the lounge's podium in its west end (the lift lobby at its
  // level), or one of its two steps down
  gfloor(lx, lz) {
    const g = this.L.garage, LO = this.L.lounge; if (!LO) return g.floor;
    if (lx <= LO.x1) return g.floor + LO.h;
    if (lz >= LO.z0 && lz <= LO.z1) { const k = Math.floor((lx - LO.x1) / LO.run) + 1; if (k < Math.round(LO.h / 0.15)) return g.floor + LO.h - 0.15 * k; }
    return g.floor;
  }
  inRamp(lx, lz, p = 0) { const R = this.L.ramp; return lx > R.x0 - p && lx < R.x1 + p && lz > R.z0 - p && lz <= R.z1 + p; }
  // the surface at (lx, lz) for something at height rel (both from the plan's origin and Y0); undefined: not ours
  surface(lx, lz, rel) {
    const L = this.L;
    if (!this.inside(lx, lz)) return undefined;
    // (v1.7.1) under the lawn's slab (the garage's ceiling and below) is the garage: a camera up by the ceiling was
    // taken for one on the lawn and lifted out through it, showing the grass from above
    const low = rel != null && rel < L.garage.ceil + 0.3;
    if (this.inRamp(lx, lz)) return this.rampY(lz);
    if (low && this.inGarage(lx, lz)) return this.gfloor(lx, lz);
    const C = L.court, dc = Math.hypot(lx - C.x, lz - C.z);
    if (dc < C.island + 0.3) return 0.3;
    if (dc < C.r + 1.2) return 0.015;
    for (const r of L.shell) if (inR(lx, lz, r)) return 0;
    for (const r of L.pads) if (inR(lx, lz, r)) return L.fl;
    const P = L.helipad;
    if (P) { const d = Math.hypot(lx - P.x, lz - P.z); if (d < P.r + 0.15) return d < P.r - 0.2 ? P.h : P.h * (P.r + 0.15 - d) / 0.35; }
    return this.lawn(lx, lz);
  }
  // tiles.ground / vehicleGround / landcover, wrapped: inside the fence the estate's ground
  hook() {
    const T = this.G.tiles; if (!T || T._estate) return; T._estate = this;
    const g0 = T.ground.bind(T), v0 = T.vehicleGround?.bind(T), lc0 = T.landcover.bind(T), self = this;
    const ours = (x, z) => { const b = self.box; if (!b) return false; const lx = x - OX, lz = z - OZ; return lx >= b[0] && lx <= b[2] && lz >= b[1] && lz <= b[3]; };
    T.ground = function (x, z, curY = null) {
      if (ours(x, z)) { const s = self.surface(x - OX, z - OZ, curY == null ? null : curY - self.Y0); if (s !== undefined) return self.Y0 + s; }
      const g = g0(x, z, curY);
      return self.lane?.surface(x, z, g) ?? g;   // (v1.7.3) the lane out to Charvil Lane (v1.7.16: on its own smooth profile)
    };
    if (v0) T.vehicleGround = function (x, z, ref) {
      if (ours(x, z)) { const s = self.surface(x - OX, z - OZ, ref == null ? null : ref - self.Y0); if (s !== undefined) return self.Y0 + s; }
      const g = v0(x, z, ref);
      return self.lane?.surface(x, z, g) ?? g;
    };
    // the drive, the forecourt, the ramp and the garage are paved (a car's grip): the rest's lawn
    T.landcover = function (x, z) {
      if (ours(x, z)) {
        const lx = x - OX, lz = z - OZ, L = self.L;
        if (self.inside(lx, lz)) {
          if (lx > L.rect[2] || self.inRamp(lx, lz) || self.inGarage(lx, lz) || Math.hypot(lx - L.court.x, lz - L.court.z) < L.court.r || (Math.abs(lz) < L.drive.w / 2 + 0.3 && lx > L.court.x)) return 1;
          // the house's own footprint (with a margin for the eaves) is floor, never lawn: no grass through the rooms
          for (const r of L.shell) if (inR(lx, lz, r, 0.6)) return 2;
          for (const r of L.pads) if (inR(lx, lz, r)) return 2;
          return 7;
        }
      }
      if (self.lane?.on(x, z, 0.6)) return 1;   // the lane: tarmac, no grass through it
      return lc0(x, z);
    };
  }
  // (v1.7.21) the estate's roofed buildings, as world rectangles with the height of their roofs: the house's hall,
  // wings and spa wing, the summer house; and the garage under the lawn (its slab the lawn). The rain stops at them
  // (atmos.js), the birds go over them (wildlife.js), no grass grows inside them (grass.js)
  roofs() {
    const L = this.L; if (!L || !this.box) return [];
    if (this._roofs) return this._roofs;
    const Hs = L.house || {}, top = Hs.top || {}, out = [], add = (r, h, pad = 0.3) => r && out.push(rectRoof(OX + r[0] - pad, OZ + r[1] - pad, OX + r[2] + pad, OZ + r[3] + pad, this.Y0 + h));
    add(Hs.hall, top.hall ?? 8.7); add(Hs.nwing, top.wing ?? 7.9); add(Hs.swing, top.wing ?? 7.9); add(Hs.spa, top.spa ?? 5.25);
    if (!Hs.hall) for (const r of L.shell || []) add(r, 8);
    add(L.summer, 3.4);
    const g = L.garage; if (g) add([g.x0, g.z0, g.x1, g.z1], 0.05, 0);
    return (this._roofs = out);
  }
  // the roof over (x, z), its world height, or null
  // is (x, z) within the fence (world)? (the breakables and the people use it)
  covers(x, z) { return !!this.L && this.inside(x - OX, z - OZ); }
  // (v1.6.8) the helipad, where your own helicopter waits while the house is yours (flight.js): its stand, in world terms
  helipad() {
    const P = this.L?.helipad; if (!P || !this.owned) return null;
    return { x: OX + P.x, z: OZ + P.z, y: this.Y0 + P.h + 0.05, h: Math.PI, stand: true, home: true };
  }
  get owned() { const B = this.G.brothers; return !!(B?.me?.estate || B?.list?.some?.(b => b.estate)); }
  // ---------------------------------------------------------------- walls: people
  // a circle of radius r at (x, z), feet at y, out of the estate's walls (player.js collideCircle)
  pushOut(x, z, r, y) {
    if (!this.L) return [x, z];
    let lx = x - OX, lz = z - OZ;
    const b = this.box; if (lx < b[0] - 4 || lx > b[2] + 4 || lz < b[1] - 4 || lz > b[3] + 4) return [x, z];
    const rel = (y ?? this.Y0) - this.Y0;
    const push = p => { if (p) { lx = p[0]; lz = p[1]; } };
    if (rel < -1.6 && (this.inGarage(lx, lz, 1) || this.inRamp(lx, lz, 1))) {
      // down in the garage (or at the foot of the ramp): its walls and its door
      for (const [ax, az, bx, bz] of this.gwalls) push(outOfSeg(lx, lz, r, ax, az, bx, bz, 0.15));
      if (this.door < 0.85) { const [d0, d1] = this.L.garage.door; push(outOfSeg(lx, lz, r, d0, this.L.garage.z0, d1, this.L.garage.z0, 0.1)); }
    } else {
      for (const w of this.walls) if (rel < w.h + 0.3 && !(w.ramp && rel < -0.3)) push(outOfSeg(lx, lz, r, w.ax, w.az, w.bx, w.bz, w.T));
      for (const [ax, az, bx, bz] of this.leaves()) push(outOfSeg(lx, lz, r, ax, az, bx, bz, 0.08));
      for (const [px, pz, pr] of this.posts) if (Math.abs(px - lx) < pr + r + 0.5 && Math.abs(pz - lz) < pr + r + 0.5) push(outOfBox(lx, lz, r, px, pz, pr * 0.8, pr * 0.8));
    }
    // on the ramp: its walls from inside
    if (this.inRamp(lx, lz) && rel < -0.3) { const R = this.L.ramp; lx = Math.max(R.x0 + r + 0.18, Math.min(R.x1 - r - 0.18, lx)); }
    return [lx + OX, lz + OZ];
  }
  // the gate's two leaves where they are now: [hinge x, z, tip x, z] (estate frame), swinging in to the drive
  leaves() {
    const g = this.L.gate, a = g.open * smooth(this.gate), s = Math.sin(a), c = Math.cos(a), w = (g.z1 - g.z0) / 2;
    return this._lv = [[g.x, g.z0, g.x - s * w, g.z0 + c * w], [g.x, g.z1, g.x - s * w, g.z1 - c * w]];
  }
  // ---------------------------------------------------------------- walls: cars (carPhysics gather)
  gather(v, r, c) {
    if (!this.L) return;
    const lx = v.x - OX, lz = v.z - OZ, b = this.box;
    if (lx < b[0] - r - 2 || lx > b[2] + r + 2 || lz < b[1] - r - 2 || lz > b[3] + r + 2) return;
    // the lamp posts, trees, hedges and walls the map had here are gone under the estate: not walls any more
    for (let i = c.length - 1; i >= 0; i--) {
      const o = c[i], e = o.b;
      if (o.k === 'post' && this.covers(o.x, o.z)) c.splice(i, 1);
      else if (e && e.ax != null && this.covers((e.ax + e.bx) / 2, (e.az + e.bz) / 2)) c.splice(i, 1);
    }
    const pool = this._cp ||= []; let n = 0;
    const wall = (ax, az, bx, bz, T) => {
      const o = pool[n] || (pool[n] = { k: 'wall', P: new Float64Array(4), s: 0, T: 0.2 }); n++;
      o.P[0] = ax + OX; o.P[1] = az + OZ; o.P[2] = bx + OX; o.P[3] = bz + OZ; o.T = T; c.push(o);
    };
    const near = (ax, az, bx, bz) => { const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((lx - ax) * ex + (lz - az) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(lx - ax - ex * t, lz - az - ez * t) < r + 1; };
    const rel = (v.y ?? this.Y0) - this.Y0;
    if (rel < -1.6 && (this.inGarage(lx, lz, 2) || this.inRamp(lx, lz, 2))) {
      for (const [ax, az, bx, bz] of this.gwalls) if (near(ax, az, bx, bz)) wall(ax, az, bx, bz, 0.2);
    } else for (const w of this.walls) if (rel < w.h + 0.3 && near(w.ax, w.az, w.bx, w.bz)) wall(w.ax, w.az, w.bx, w.bz, w.ramp ? 0.25 : 0.2);
    if (rel < -1.6 && this.inGarage(lx, lz, 2)) for (const [ax, az, bx, bz] of this.gcar) if (near(ax, az, bx, bz)) wall(ax, az, bx, bz, 0.2);   // (the lounge's steps)
    if (this.door < 0.85) { const g = this.L.garage, [d0, d1] = g.door; if (near(d0, g.z0, d1, g.z0)) wall(d0, g.z0, d1, g.z0, 0.2); }
    if (rel > -1.6) for (const [ax, az, bx, bz] of this.leaves()) if (near(ax, az, bx, bz)) wall(ax, az, bx, bz, 0.12);
    if (rel > -1.6) for (const [px, pz, pr] of this.posts) if (Math.abs(px - lx) < pr + r && Math.abs(pz - lz) < pr + r) c.push({ k: 'post', x: px + OX, z: pz + OZ, r: pr });
  }
  // ---------------------------------------------------------------- the camera outside: out of the walls and the earth
  camOut(tx, ty, tz, x, y, z) {
    if (!this.L) return false;
    const lx = x - OX, lz = z - OZ, b = this.box;
    if (lx < b[0] || lx > b[2] || lz < b[1] || lz > b[3]) return false;
    const rel = y - this.Y0, trel = ty - this.Y0, tlx = tx - OX, tlz = tz - OZ;
    if (trel < -1.4 && (this.inGarage(tlx, tlz) || this.inRamp(tlx, tlz))) {
      // under the lawn: within the garage and the ramp's cut, under the garage's ceiling
      const g = this.L.garage;
      if (this.inGarage(lx, lz, -0.3)) return !this.inHall(lx, lz, 0.25) || rel > g.ceil - 0.25 || rel < this.gfloor(lx, lz) + 0.15;
      if (this.inRamp(lx, lz, -0.25)) return rel < this.rampY(lz) + 0.2;
      return rel < 0.4;
    }
    for (const r of this.L.shell) if (inR(lx, lz, r, 0.2) && rel < 8.5) return true;
    return false;
  }
  camClamp(c, tx, ty, tz) {
    if (!this.L) return;
    const g = this.L.garage;
    // (v1.7.1) down in the garage (or on the ramp's floor going in), the camera stays in it: inside its walls, under its
    // ceiling, over its floor. Only the ramp's open cut lets it out, the way you came in
    if (tx != null && ty - this.Y0 < g.ceil + 0.3 && this.inGarage(tx - OX, tz - OZ)) {
      let lx = c.x - OX, lz = c.z - OZ;
      if (!this.inRamp(lx, lz)) {
        const p = this.hallClamp(lx, lz, 0.35); lx = p[0]; lz = p[1];     // (v1.7.7: the hall's own outline, not its bounding box)
        c.x = lx + OX; c.z = lz + OZ;
        c.y = Math.max(this.Y0 + this.gfloor(lx, lz) + 0.35, Math.min(this.Y0 + g.ceil - 0.2, c.y));
      }
      return;
    }
    const lx = c.x - OX, lz = c.z - OZ;
    if (this.inGarage(lx, lz) && c.y - this.Y0 < g.ceil + 0.5 && c.y - this.Y0 > g.floor) c.y = Math.min(c.y, this.Y0 + g.ceil - 0.2);
  }
  sheltered(x, y, z) { return !!this.L && y - this.Y0 < this.L.garage.ceil && this.inGarage(x - OX, z - OZ); }
  // ---------------------------------------------------------------- the models, loaded as you come near
  load(name) {
    if (this.loading[name]) return this.loading[name];
    const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
    return this.loading[name] = L.loadAsync('assets/sonning/' + name + '.glb').then(g => {
      const root = g.scene, baked = name === 'interior' || name === 'garage', swap = new Map();
      root.traverse(o => {
        if (o.name === 'gate_n') this.gateN = o; if (o.name === 'gate_s') this.gateS = o; if (o.name === 'garage_door') this.doorObj = o;
        if (!o.isMesh) return;
        const m = o.material, mn = m.name.replace(/\.\d+$/, '');
        let n = swap.get(m);
        if (!n) {
          if (GLOW.has(mn)) {
            const e = m.emissive.clone(), mx = Math.max(e.r, e.g, e.b) || 1;
            e.multiplyScalar(1 / mx);
            n = new THREE.MeshBasicNodeMaterial({ name: mn, color: e.clone().multiplyScalar(baked ? 2.2 : 1) });
            if (!baked) this.glows.push({ m: n, e });
          } else if (!baked && (mn === 'glass' || mn === 'water')) {
            // outside: dark glass that takes the sky (the scene's environment), the fountains' water likewise
            n = new THREE.MeshStandardNodeMaterial({ name: mn, color: mn === 'water' ? 0x2a6d78 : 0x1b2629, roughness: 0.04, metalness: mn === 'water' ? 0.3 : 0.85, transparent: true, depthWrite: false, opacity: mn === 'water' ? 0.85 : 0.55, side: THREE.DoubleSide });
          } else if (mn === 'spray') {
            // (v1.6.9) the fountain's jets: thin, white, catching the light
            n = new THREE.MeshStandardNodeMaterial({ name: mn, color: 0xe4f3f8, roughness: 0.15, transparent: true, depthWrite: false, opacity: 0.5, side: THREE.DoubleSide });
          } else if (name === 'interior' && mn === 'water') {
            n = poolWater(this.L);
          } else if (mn === 'glass' || mn === 'water') {
            n = new THREE.MeshBasicNodeMaterial({ name: mn, color: m.color.clone().multiplyScalar(mn === 'water' ? 1.15 : 1.05), transparent: true, depthWrite: false, opacity: mn === 'water' ? 0.78 : baked ? 0.07 : 0.32, side: THREE.DoubleSide });   // (v1.7.3: the baked rooms' glass clear, not milky: from the garage's lift lobby the cars were seen through a fog)
          } else if (baked) {
            n = new THREE.MeshBasicNodeMaterial({ name: mn, map: m.map || null, color: m.map ? new THREE.Color(K, K, K) : m.color.clone().multiplyScalar(K), vertexColors: !!o.geometry.attributes.color });
            // (v1.6.8) the light through the water rippling over the pool's tiles (under its top only)
            if (name === 'interior' && (mn === 'mosaic' || mn === 'lane')) n.colorNode = vec4(materialColor.rgb.add(vec3(0.6, 0.85, 1).mul(caustic(TIME).mul(0.55)).mul(step(positionWorld.y, float(this.Y0 - 0.2)))), 1);
            if (/^(leaf|leaf2|leaf3|olivel|grass|yew|box|blossom|rose)$/.test(mn)) n.side = THREE.DoubleSide;
          } else {
            n = new THREE.MeshStandardNodeMaterial({ name: mn, map: m.map || null, color: m.color, roughness: m.roughness, metalness: m.metalness, vertexColors: !!o.geometry.attributes.color });
            if (/^(leaf|leaf2|leaf3|olivel|grass|yew|box|blossom|rose|lavender|hydrangea)$/.test(mn)) n.side = THREE.DoubleSide;
          }
          const tier = TIER.get(mn) || 0;
          if (tier && !n.transparent) { n.polygonOffset = true; n.polygonOffsetFactor = -tier; n.polygonOffsetUnits = -2 * tier; }
          swap.set(m, n);
        }
        o.material = n;
        // ((v1.7.12) the see-through layers in a fixed order, the rooms' glass and the pool's water under the house's own
        // glass: sorted by their meshes' middles, which swap as you move, they flickered over each other)
        if (n.transparent) o.renderOrder = name === 'house' ? 2 : mn === 'water' ? 0 : 1;
        o.castShadow = !baked && (name === 'house' || /^(leaf|leaf2|leaf3|yew|bark|birch)$/.test(n.name));
        o.receiveShadow = !baked;
        const moves = /^(gate_n|gate_s|garage_door)$/.test(o.parent?.name) || /^(gate_n|gate_s|garage_door)$/.test(o.name);
        o.matrixAutoUpdate = moves; o.updateMatrix();
      });
      root.traverse(o => { if (o !== root && !o.isMesh && !/^(gate_n|gate_s|garage_door)$/.test(o.name)) { o.matrixAutoUpdate = false; o.updateMatrix(); } });
      if (this.gateN) this.gateN.userData.r0 = this.gateN.rotation.y;
      if (this.gateS) this.gateS.userData.r0 = this.gateS.rotation.y;
      if (this.doorObj) this.doorObj.userData.y0 = this.doorObj.position.y;
      root.name = name; this.group.add(root); this.models[name] = root;
      return root;
    }).catch(e => { console.warn('Sonning House: ' + name, e); });
  }
  // ---------------------------------------------------------------- the collection, staged in the garage
  bays() {
    // (nose out to the hall: layout.py gives each bay's heading; older plans faced the north row south, the south row north)
    return this.L.bays.map(([x, z, h]) => [x, z, this.L.garage.hall ? h : z < (this.L.garage.z0 + this.L.garage.z1) / 2 ? Math.PI / 2 : -Math.PI / 2]);
  }
  // (v1.7.12) where each of the collection stands: the turntable, then the bays in order; a long car (the saloons)
  // drawn forward out of its bay so its tail's clear of the wall
  spots() {
    const L = this.L, T = L.garage.turn || [70, 40], out = [[T[0], T[1], H + 0.6, true]];
    this.bays().forEach(([x, z, h], i) => {
      const def = MODELS[FLEET[i + 1]?.[0]], k = Math.max(0, (def?.L ?? 4.5) / 2 - 2.45);
      out.push([x + Math.cos(h) * k, z + Math.sin(h) * k, h, false]);
    });
    return out;
  }
  park() {
    const G = this.G, L = this.L; if (!L) return 0;
    const me = G.brothers?.me;
    // (v1.7.1) the old ten-car fleet (estate-0..9), and (v1.7.12) the old seven-car collection (estate2-0..6), where
    // they still stand in the garage, make way for the collection
    for (const v of [...G.traffic.list]) if (/^estate2?-\d$/.test(v.id) && v.parked && !v.player && !v.occupied && this.inGarage(v.x - OX, v.z - OZ)) G.traffic.remove(v);
    let n = 0;
    const spots = this.spots();
    FLEET.forEach(([m, custom], i) => {
      const def = MODELS[m], at = spots[i]; if (!def || !at) return;
      const [bx, bz, h, turn] = at, id = 'estate3-' + i;
      const have = G.traffic.list.find(v => v.id === id && !v.dead && !v.burnt);
      if (have) { have.home = { x: bx + OX, y: this.Y0 + L.garage.floor, z: bz + OZ, heading: h }; return; }   // ((v1.7.5) where it goes back to: forget.js)
      const old = G.traffic.byId?.get?.(id); if (old) G.traffic.remove(old);
      const go = () => {
        const same = G.traffic.list.filter(v => v.model === m);
        if (same.length >= def.max) { const o = same.find(v => !v.player && !v.owner && !v.free && !v.racer && !v.persistent); if (!o) return; G.traffic.remove(o); }
        const x = bx + OX, z = bz + OZ, y = this.Y0 + L.garage.floor;
        const v = G.traffic.add({ id, kind: 'parked', model: m, paint: custom.paint, custom: { ...custom }, x, y, z, heading: h, parked: true, free: true, owner: me?.short || 'Cal', estate: true });
        if (v) { v.y = y; v.home = { x, y, z, heading: h }; if (turn) v.turntable = { x, z }; G.save?.markVehicle?.(v); }
      };
      if (def.pack && !PACK.loaded.has(m)) { const t0 = performance.now(), wait = () => PACK.loaded.has(m) ? go() : performance.now() - t0 < 60000 && setTimeout(wait, 400); setTimeout(wait, 400); }
      else go();
      n++;
    });
    return n;
  }
  // the car on the turntable turns slowly while it stands there (and nobody's in it)
  spin(dt) {
    for (const v of this.G.traffic.list) {
      if (!/^estate[23]-/.test(v.id) || !v.parked || v.player || v.occupied) continue;
      const T = this.L.garage.turn || [70, 40], lx = v.x - OX - T[0], lz = v.z - OZ - T[1];
      if (Math.hypot(lx, lz) > 0.6 || v.y - this.Y0 > this.L.garage.ceil) continue;
      v.heading = (v.heading + dt * 0.16) % (Math.PI * 2);
    }
  }
  // ---------------------------------------------------------------- owning it
  grant(fleet = true) {
    const G = this.G, B = G.brothers;
    for (const b of B.list || [B.me]) b.estate = { since: Date.now() };
    B.me.estate ||= { since: Date.now() };
    if (fleet && this.L) this.park();
    G.save?.now?.();
  }
  buy() {
    const G = this.G, me = G.brothers.me, P = this.L?.price ?? ESTATE.price;
    if (this.owned) { G.hud?.toast?.('Sonning House is yours'); return false; }
    if (cash(me) < P) { G.hud?.toast?.(`Sonning House is ${money(P)}: you've ${money(cash(me))}`, 3); return false; }
    me.cash = Math.round((cash(me) - P) * 100) / 100;
    this.grant(false);
    G.hud?.toast?.('Sonning House is yours. The gate opens from your phone', 4);
    G.audio?.play?.('Car_Door_Close', me.x, me.y, me.z, 0.2);
    return true;
  }
  // ---------------------------------------------------------------- the gate and the garage door
  openGate(on = true) {
    if (on && !this.owned) { this.G.hud?.toast?.('The gate opens only for the owner'); return false; }
    if (this.gateWant !== (on ? 1 : 0)) this.G.audio?.play?.('Car_Door_Close', ESTATE.gateX, (this.Y0 ?? 35) + 1, ESTATE.gateZ, 0.18);
    this.gateWant = on ? 1 : 0; this.gateT = 0; return true;
  }
  openDoor(on = true) {
    if (on && !this.owned) return false;
    this.doorWant = on ? 1 : 0; this.doorT = 0; return true;
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G, L = this.L; if (!L) return;
    this.lane?.update(dt);
    // (v1.7.16) the field fence that ran across the drive in front of the gate (the map's), and anything else on the
    // lane or the open ground before the gate: gone, so the drive runs clear up to the gate
    if ((this._clrT = (this._clrT || 0) - dt) <= 0 && this.lane && G.breakables) {
      this._clrT = 1;
      const lb = this.lane.box, H = this.lane.HALF + this.lane.VERGE + 1.5;
      G.breakables.clearWhere([Math.min(lb[0], OX + 100), Math.min(lb[1], OZ - 60), lb[2], Math.max(lb[3], OZ + 60)], (x, z) => {
        const lx = x - OX, lz = z - OZ;
        return (lx > 110 && lx < 245 && Math.abs(lz) < 56) || this.lane.dist(x, z) < H;
      }, 'Sonning');
    }
    const B = G.brothers, me = B.me, cam = G.camera.position;
    TIME.value += dt;
    // (v1.6.8) under the pool's water: the screen goes blue
    const IN = me.inside === 'sonning' ? this.house : null, wt = IN?.waterAt?.(cam.x, cam.z);
    this.veil(wt != null && cam.y < wt - 0.03);
    const dc = Math.hypot(cam.x - OX - 40, cam.z - OZ);
    // the grounds and the house from 1.2 km, the rooms and the garage close to
    if (dc < 1200) { if (!this.loading.grounds) this.load('grounds'); if (!this.loading.house) this.load('house'); }
    if (dc < 260) { if (!this.loading.interior) this.load('interior'); if (!this.loading.garage) this.load('garage'); }
    // (v1.6.8) the dog, the goal and the footballs (estateProps.js)
    if (dc < 300) (this.props ||= new EstateProps(G, this)).update(dt);
    this.care?.update(dt);
    if (!this.leafMeshes && dc < 2400) this.foliage();
    this.group.visible = dc < 2400;
    const inHouse = me.inside === 'sonning';
    if (this.models.interior) this.models.interior.visible = inHouse || dc < 140;
    if (this.models.garage) this.models.garage.visible = dc < 200;
    // (v1.7.1) the owner's collection waits in the garage: put back each visit (a car you've driven off stays where you
    // left it; one that's burnt out is replaced)
    if (this.owned && dc < 220 && !this._parked) { this._parked = true; this.park(); }
    else if (dc > 420) this._parked = false;
    if (dc < 200) this.spin(dt);
    // the gate: shut again a while after it's opened, once nobody's in it; open for the owner driving out
    const v = B.vehicleOf(me), lx = me.x - OX, lz = me.z - OZ, gx = L.gate.x;
    const inGateway = Math.abs(lx - gx) < 9 && Math.abs(lz) < 6;
    if (this.owned && v && this.inside(lx, lz) && lx > gx - 22 && lx < gx && Math.abs(lz) < 6 && Math.abs(Math.atan2(Math.sin(v.heading), Math.cos(v.heading))) < 1.2 && this.gateWant < 1) this.openGate(true);
    if (this.gateWant > 0) { this.gateT = inGateway ? 0 : this.gateT + dt; if (this.gateT > 25) this.openGate(false); }
    this.gate += Math.sign(this.gateWant - this.gate) * Math.min(Math.abs(this.gateWant - this.gate), dt / 6);
    // the garage door: up for the owner coming down the ramp or driving to it, down again after
    const g = L.garage, [d0, d1] = g.door, dDoor = Math.hypot(lx - (d0 + d1) / 2, lz - g.z0);
    if (this.owned && dDoor < (v ? 14 : 6) && !inHouse) { this.doorWant = 1; this.doorT = 0; }
    else if (this.doorWant > 0) { this.doorT += dt; if (this.doorT > 10) this.doorWant = 0; }
    this.door += Math.sign(this.doorWant - this.door) * Math.min(Math.abs(this.doorWant - this.door), dt / 3.5);
    const ga = L.gate.open * smooth(this.gate);
    if (this.gateN) { this.gateN.rotation.y = this.gateN.userData.r0 - ga; }
    if (this.gateS) { this.gateS.rotation.y = this.gateS.userData.r0 + ga; }
    if (this.doorObj) { const t = smooth(this.door); this.doorObj.position.y = this.doorObj.userData.y0 + 2.9 * t; this.doorObj.scale.y = 1 - 0.96 * t; }
    // lamps: lit at dusk
    const night = G.U?.night?.value ?? 0;
    for (const q of this.glows) q.m.color.copy(q.e).multiplyScalar(0.12 + 1.9 * night);
    // nobody else in: the people walking by kept outside the fence
    if (G.peds?.list) for (const p of G.peds.list) {
      const px = p.x - OX, pz = p.z - OZ; if (px < this.box[0] - 1 || px > this.box[2] + 1 || pz < this.box[1] - 1 || pz > this.box[3] + 1) continue;
      if (!this.inside(px, pz)) continue;
      const [ox, oz] = this.outside(px, pz); p.x = ox + OX; p.z = oz + OZ; if (p.goal) p.goal = null;
    }
    // the map's own trees and shrubs inside the fence: the estate's planting is there instead
    if ((this._vegT -= dt) <= 0) { this._vegT = 1; this.hideVeg(); }
  }
  // the nearest point a metre outside the fence
  outside(lx, lz) {
    let best = 1e9, bx = lx, bz = lz;
    const L = this.L, [x0, z0, x1, z1] = L.rect;
    for (const [px, pz] of [[x0 - 1, lz], [lx, z0 - 1], [lx, z1 + 1], [L.apron[2] + 1, lz]]) { const d = Math.hypot(px - lx, pz - lz); if (d < best && !this.inside(px, pz)) { best = d; bx = px; bz = pz; } }
    return [bx, bz];
  }
  hideVeg() {
    const T = this.G.tiles; if (!T?.tiles) return;
    const m = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const t of T.tiles.values()) {
      if (this._veg.has(t) || !t.data) continue;
      const ox = t.data.ox, oz = t.data.oz;
      const lb = this.lane?.box, nearLane = lb && !(ox > lb[2] || ox + 256 < lb[0] || oz > lb[3] || oz + 256 < lb[1]);
      if (!nearLane && (ox > OX + this.box[2] + 10 || ox + 256 < OX + this.box[0] - 10 || oz > OZ + this.box[3] + 10 || oz + 256 < OZ + this.box[1] - 10)) { this._veg.add(t); continue; }
      if (!t.treeMesh && !t.bushMesh) continue;   // (not built yet: next time)
      this._veg.add(t);
      const gone = (x, z, r) => this.covers(x, z) || !!this.lane?.on(x, z, r);   // inside the fence, or in the lane's way
      if (t.treeMesh && t.trees) t.trees.forEach(([x, z], i) => { if (!gone(x, z, 1.6)) return; for (const im of [t.treeMesh.crowns, t.treeMesh.trunks]) { if (!im) continue; im.getMatrixAt(i, m); im.setMatrixAt(i, zero); im.instanceMatrix.needsUpdate = true; } });
      if (t.bushMesh && t.bushPos) for (let q = 0; q < t.bushPos.length; q += 4) { if (!gone(t.bushPos[q], t.bushPos[q + 1], 1)) continue; t.bushMesh.setMatrixAt(t.bushPos[q + 3], zero); t.bushMesh.instanceMatrix.needsUpdate = true; }
    }
    // the cut in the map's own ground (materials.js estateCut): the estate's lawn is there instead
    const U = this.G.U; if (U?.esOn) {
      const L = this.L, a = L.rect, b = L.apron, i = 0.25;
      U.esA.value.set(OX + a[0] + i, OZ + a[1] + i, OX + a[2] - i, OZ + a[3] - i); U.esB.value.set(OX + b[0] - i, OZ + b[1] + i, OX + b[2] - i, OZ + b[3] - i); U.esOn.value = 1;
    }
  }
  // ---------------------------------------------------------------- prompts outside (interiors.js): the front door, the board, the lift
  promptFor(me) {
    if (!this.L || me.inside) return null;
    const lx = me.x - OX, lz = me.z - OZ, rel = me.y - this.Y0, L = this.L;
    if (lx < this.box[0] - 30 || lx > this.box[2] + 30 || lz < this.box[1] - 30 || lz > this.box[3] + 30) return null;
    const D = L.door, GD = L.gardenDoor, LG = L.liftG;
    if (rel > -1 && Math.hypot(lx - (D.x + 1.2), lz - D.z) < 1.8) return this.owned ? { text: 'Enter Sonning House', act: 'estateIn', at: 'front' } : { text: 'Locked · Sonning House, for sale', act: 'none' };
    if (rel > -1 && Math.hypot(lx - (GD.x - 1.2), lz - GD.z) < 1.8) return this.owned ? { text: 'Go in', act: 'estateIn', at: 'garden' } : { text: 'Locked', act: 'none' };
    if (rel < -1.6 && Math.hypot(lx - LG.x, lz - LG.z) < 2.0) return this.owned ? { text: 'Take the lift up to the house', act: 'estateIn', at: 'lift' } : null;
    // the agent's board by the gate, while it's for sale
    if (!this.owned && Math.hypot(lx - (L.gate.x + 9), lz - (L.gate.z1 + 6)) < 3.2) return { text: `Buy Sonning House · ${money(L.price)}`, act: 'estateBuy' };
    // at the gate, the owner on foot: the keypad (or the phone)
    if (Math.abs(lx - (L.gate.x + 1.6)) < 1.6 && Math.abs(lz) < 6) return this.owned ? { text: this.gateWant ? 'Close the gate' : 'Open the gate', act: 'estateGate' } : { text: 'Private · the gate opens for the owner', act: 'none' };
    const carePrompt = this.care?.promptFor?.(me);
    if (carePrompt) return carePrompt;
    return null;
  }
  act(p) {
    if (this.care?.act?.(p)) return true;
    if (!p?.act?.startsWith?.('estate')) return false;
    if (p.act === 'estateBuy') this.buy();
    else if (p.act === 'estateGate') this.openGate(!this.gateWant);
    else if (p.act === 'estateIn') this.enter(p.at);
    else if (p.act === 'estateOut') this.leave(p.at);
    else if (p.act === 'estateDive') this.startDive(p);
    else if (p.act === 'estateClimb') this.climbOut(p.to);
    else if (p.act === 'estateSit') this.sit(p.seat);
    else if (p.act === 'estateStand') this.stand();
    return true;
  }
  // ---------------------------------------------------------------- (v1.6.8) the pool: the screen under it, the dive, out of it
  veil(on) {
    if (!on && !this._veil) return;
    const el = this._veil ||= Object.assign(document.createElement('div'), { id: 'poolVeil' });
    if (!el.isConnected) { el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2;background:radial-gradient(ellipse at 50% 40%,rgba(40,170,200,.22) 30%,rgba(8,70,110,.5) 80%,rgba(2,30,55,.72) 100%)'; document.body.append(el); }
    el.hidden = !on;
  }
  // off the end of a board (a bounce off the springboard, a spring off the firm board), up and out, turning over head
  // first into the well; or (v1.7.7) in off the side: a dive where it's deep, a jump feet first where it isn't
  startDive(p = {}) {
    const me = this.G.brothers.me, H = this.house; if (this.dive || this.seat) return;
    if (p.edge) {
      const e = p.edge, feet = !!p.feet;
      this.dive = { t: 0, x: OX + e.x, z: OZ + e.z, y0: me.y, dx: e.dx, dz: e.dz, v: feet ? 1.6 : 2.0, vy: feet ? 2.4 : 2.9, bounce: 0.22, dip: 0.12, feet };
    } else {
      const B = H.boardAt(me); if (!B) return;
      const spring = B.kind !== 'firm';
      this.dive = { t: 0, x: OX + B.x1 - 0.25, z: OZ + B.z, y0: me.y, dx: 1, dz: 0, v: spring ? 2.4 : 2.1, vy: spring ? 4.6 : 3.4, bounce: spring ? 0.32 : 0.24, dip: spring ? 0.18 : 0.06, feet: false };
    }
    me.heading = Math.atan2(this.dive.dz, this.dive.dx); this.G.haptics?.select?.();
  }
  // player.js walk(): one frame of the dive (true while he's in the air), or of sitting (v1.7.7: the hot tub, the sauna,
  // a lounger), when the estate has him
  diving(Bro, dt) {
    if (this.seat) return this.sitting(Bro, dt);
    const D = this.dive; if (!D) return false;
    const me = Bro.me, a = Bro.actor[Bro.active], H = this.house, bounce = D.bounce ?? 0.32, hd = Math.atan2(D.dz ?? 0, D.dx ?? 1);
    D.t += dt;
    let pitch = 0;
    if (D.t < bounce) {   // down on the board's end (or crouched at the edge) and up off it
      const k = D.t / bounce; me.x += (D.x - me.x) * Math.min(1, dt * 12); me.z += (D.z - me.z) * Math.min(1, dt * 12);
      me.y = D.y0 - Math.sin(k * Math.PI) * (D.dip ?? 0.18);
    } else {
      const t = D.t - bounce, v = D.v ?? D.vx ?? 2.4; me.x = D.x + (D.dx ?? 1) * v * t; me.z = D.z + (D.dz ?? 0) * v * t; me.y = D.y0 + D.vy * t - 4.9 * t * t;
      pitch = D.feet ? 0 : -Math.min(1.45, t * 2.6);
      const top = H.waterAt(me.x, me.z);
      if (top != null && me.y <= top - 0.3) {
        this.dive = null;
        const vy = D.vy - 9.8 * t, gy = H.floorAt(me.x, me.z, me.y);
        me.swimming = false;
        if (!swimEnter(Bro, top, gy, top - gy, Math.min(D.feet ? -3 : -5, vy))) {
          // (the shallow end: in up to his chest, on his feet; a splash all the same)
          this.G.breakables?.debris?.burst?.('drop', 30, me.x, top + 0.1, me.z, 0, 3, 0, 1.2); this.G.audio?.play?.('water', me.x, top, me.z, 0.8);
        }
        return false;
      }
    }
    me.heading = hd; Bro.vel.x = Bro.vel.z = 0;
    a.x = me.x; a.y = me.y; a.z = me.z; a.heading = hd; a.speed = 0; a.t += dt;
    a.pose = 'swim'; a.swimming = D.t >= bounce; a.under = D.t >= bounce && !D.feet; a.swimPitch = pitch; a.swimSpeed = 1; a.swimFast = false; a.wading = false;
    Bro.followCam(dt, me.x, me.y + 1.0, me.z, 4.2, hd, 1.2);
    return true;
  }
  // (v1.7.7) sitting: in the hot tub (on its bench, the water to his chest), on the sauna's benches, on a lounger
  sit(seat) {
    const B = this.G.brothers, me = B.me, H = this.house; if (!seat || this.seat || this.dive) return;
    let x = seat.x, z = seat.z, h = seat.h ?? 0;
    if (seat.kind === 'tub') {   // the bench round the tub, nearest where you stood, facing the middle
      const a = Math.atan2(me.z - OZ - seat.z, me.x - OX - seat.x); x = seat.x + seat.r * Math.cos(a); z = seat.z + seat.r * Math.sin(a); h = a + Math.PI;
    }
    this.seat = { ...seat, x, z, h, from: [me.x, me.z], t: 0, hold: 0 };
    me.x = OX + x; me.z = OZ + z; me.y = H.floor0 + seat.y - 0.45; me.heading = h; B.vel.x = B.vel.z = 0;
    B.cam.yaw = h + Math.PI; B.cam.pitch = seat.kind === 'tub' ? 0.32 : seat.kind === 'cinema' ? 0.08 : 0.2;
    if (seat.kind === 'cinema') (this.cinema ||= new SonningCinema(this)).show();
    if (seat.kind === 'tub') { this.G.audio?.play?.('water', me.x, H.floor0 + 0.45, me.z, 0.5); this.G.breakables?.debris?.burst?.('drop', 14, me.x, H.floor0 + 0.5, me.z, 0, 1.6, 0, 0.6); }
  }
  stand() {
    const S = this.seat; if (!S) return;
    const B = this.G.brothers, me = B.me, H = this.house;
    let lx, lz;
    if (S.kind === 'tub') { const T = H.H.tub, a = S.h - Math.PI, R = (T?.r ?? 1.25) + 0.75; lx = (T?.x ?? S.x) + R * Math.cos(a); lz = (T?.z ?? S.z) + R * Math.sin(a); }   // (out over the rim where he sat)
    else if (S.kind === 'sauna') { lx = S.x; lz = 24.4; }
    else if (S.kind === 'cinema') { lx = S.x; lz = S.z + 0.9; this.cinema?.close(); }
    else { lx = S.x + 0.8; lz = S.z; }
    this.seat = null;
    const [x, z] = H.collide(OX + lx, OZ + lz, 0.3, H.floor0);
    me.x = x; me.z = z; me.y = H.floor0; B.vel.x = B.vel.z = 0;
    if (S.kind === 'tub') this.G.audio?.play?.('water', me.x, H.floor0 + 0.45, me.z, 0.35);
  }
  // one frame of it: sat still, the camera his to look round with; the stick held, he gets up
  sitting(Bro, dt) {
    const S = this.seat, me = Bro.me, a = Bro.actor[Bro.active], H = this.house, G = this.G;
    if (!me.inside || !H) { this.seat = null; this.cinema?.close(); return false; }
    S.t += dt;
    const ax = G.input?.axis?.(); S.hold = ax && Math.hypot(ax.x, ax.y) > 0.6 && S.t > 0.6 ? S.hold + dt : 0;
    if (S.hold > 0.35) { this.stand(); return false; }
    me.x = OX + S.x; me.z = OZ + S.z; me.y = H.floor0 + S.y - 0.45; me.heading = S.h; Bro.vel.x = Bro.vel.z = 0;
    Object.assign(a, { x: me.x, y: me.y, z: me.z, heading: S.h, running: false, speed: 0, speedNow: 0, gaitSpeed: 0, pose: 'seated', visible: true, swimming: false, under: false, wading: false });
    a.t += dt;
    if (S.kind === 'tub' && (S.bub = (S.bub ?? 0) - dt) <= 0) { S.bub = 0.5 + Math.random() * 0.6; G.underwater?.bubbles?.(OX + (H.H.tub?.x ?? S.x), H.floor0 + 0.3, OZ + (H.H.tub?.z ?? S.z), 4, 0.5); }
    Bro.followCam(dt, me.x, H.floor0 + S.y + 0.75, me.z, S.kind === 'tub' ? 2.6 : 2.4, null, 1, 0.25);
    return true;
  }
  // out of the water over the side: up on to the deck beside where he is
  climbOut(to) {
    const Bro = this.G.brothers, me = Bro.me; if (!to) return;
    me.swimming = false; if (Bro.swimS) { Bro.swimS.under = false; Bro.swimS.vy = 0; }
    // ((v1.7.7) clear of what stands by the edge there: the sauna's corner, a board's stand)
    const [x, z] = this.house ? this.house.collide(to.x, to.z, 0.3, this.Y0) : [to.x, to.z];
    me.x = x; me.z = z; me.y = this.Y0; Bro.vel.x = Bro.vel.z = 0;
    this.G.audio?.play?.('water', me.x, me.y, me.z, 0.35);
  }
  // ---------------------------------------------------------------- in and out of the house
  enter(at = 'front') {
    const G = this.G, B = G.brothers, me = B.me, I = G.interiors, L = this.L;
    if (me.inside || I?.fade?.dir) return;
    this.load('interior').then(() => I.fadeOut(() => {
      me.inside = 'sonning';
      const [x, z, h] = at === 'garden' ? [L.gardenDoor.x + 1.0, L.gardenDoor.z, 0] : at === 'lift' ? [L.liftH.x - 1.2, L.liftH.z, Math.PI] : [L.door.x - 1.0, L.door.z, Math.PI];
      me.x = x + OX; me.z = z + OZ; me.y = this.house.floor0; me.heading = h;
      B.vel.x = B.vel.z = 0; B.cam.yaw = me.heading + Math.PI; B.cam.pitch = 0.18; B.cam.dist = 2.6;
      if (this.models.interior) this.models.interior.visible = true;
      G.hud?.toast?.(at === 'lift' ? 'Sonning House · ground floor' : 'Sonning House');
    }));
  }
  leave(at = 'front') {
    const G = this.G, B = G.brothers, me = B.me, L = this.L;
    G.interiors.fadeOut(() => {
      me.inside = null; G.interiors.showVeg?.();
      const [x, z, h, y] = at === 'garden' ? [L.gardenDoor.x - 1.6, L.gardenDoor.z, Math.PI, L.fl] : at === 'lift' ? [L.liftG.x + 1.6, L.liftG.z, 0, L.garage.floor + (L.lounge?.h ?? 0)] : [L.door.x + 1.8, L.door.z, 0, L.fl];
      me.x = x + OX; me.z = z + OZ; me.y = this.Y0 + y; me.heading = h;
      B.vel.x = B.vel.z = 0; B.cam.yaw = me.heading + Math.PI; B.cam.pitch = 0.22;
    });
  }
  // interiors.at(): the house, when you're in it
  at(bro) { return bro?.inside === 'sonning' && this.house && this.models.interior ? this.house : null; }
  eject(bro) { bro.inside = null; if (!this.L) { bro.x = ESTATE.gateX + 6; bro.z = ESTATE.gateZ; return; } bro.x = OX + this.L.door.x + 1.8; bro.z = OZ + this.L.door.z; bro.y = this.Y0 + this.L.fl; }
  // ---------------------------------------------------------------- the phone's app
  phone() {
    const L = this.L, owned = this.owned, B = this.G.brothers, cars = this.G.traffic.list.filter(v => /^estate[23]?-/.test(v.id || '') && !v.burnt && this.inGarage(v.x - OX, v.z - OZ)).length;
    const st = (on, a, b) => on ? a : b;
    if (!owned) return `<div class="phApp-head estate"><b>Sonning House</b><span>For sale · ${money(L?.price ?? ESTATE.price)}</span></div>
      <div class="phQuote"><strong>A gated house on the Thames</strong>
      <p class="phLine">Six bedrooms, a double-height glass hall, an indoor pool and spa, a cinema, a lime avenue up from the gate and a car gallery under the lawn for ${L?.bays?.length ?? 22} cars. The river runs along the garden.</p>
      <div class="phFacts"><span>${money(cash(B.me))} in cash</span><span>${money(L?.price ?? ESTATE.price)}</span></div>
      <button class="phGo make" data-act="estate" data-arg="buy" ${cash(B.me) < (L?.price ?? ESTATE.price) ? 'disabled' : ''}>Buy it</button>
      <button class="phGo" data-act="estate" data-arg="route">Directions</button></div>`;
    return `<div class="phApp-head estate"><b>Sonning House</b><span>Home · the gate ${st(this.gateWant, 'open', 'shut')}</span></div>
      <div class="phQuote"><small>The gate</small><div class="phSeg"><button data-act="estate" data-arg="gateOpen" class="${this.gateWant ? 'on' : ''}">Open</button><button data-act="estate" data-arg="gateShut" class="${this.gateWant ? '' : 'on'}">Close</button></div>
      <small>The garage door</small><div class="phSeg"><button data-act="estate" data-arg="doorOpen" class="${this.doorWant ? 'on' : ''}">Up</button><button data-act="estate" data-arg="doorShut" class="${this.doorWant ? '' : 'on'}">Down</button></div>
      <div class="phFacts"><span>${cars} car${cars === 1 ? '' : 's'} in the garage</span><span>Room for ${L.bays.length}</span></div>
      <button class="phGo" data-act="estate" data-arg="route">Take me home</button>
      <p class="phNote">The gate opens for you alone, and shuts itself behind you. Drive down the ramp by the avenue for the garage; the lift there goes up to the house.</p></div>`;
  }
  phoneAct(arg) {
    const G = this.G;
    if (arg === 'buy') return this.buy();
    if (arg === 'gateOpen') { this.openGate(true); G.hud?.toast?.('Opening the gate'); return; }
    if (arg === 'gateShut') { this.openGate(false); G.hud?.toast?.('Closing the gate'); return; }
    if (arg === 'doorOpen') { this.openDoor(true); return; }
    if (arg === 'doorShut') { this.openDoor(false); return; }
    if (arg === 'route') { G.hud?.nav?.set?.({ x: ESTATE.gateX + 10, z: ESTATE.gateZ, name: ESTATE.name }); G.hud?.toast?.('Route set: Sonning House'); G.phone?.toggle?.(false); }
  }
}

// ---------------------------------------------------------------- the house, walked in (the interface interiors.js and the camera use)
class HouseIndoors {
  constructor(E) {
    const L = E.L, H = L.house;
    this.E = E; this.G = E.G; this.H = H; this.floor0 = E.Y0;
    const ox = -35, oz = -27, W = 42, D = 54;
    this.ox = ox; this.oz = oz;
    this.site = { id: 'sonning', kind: 'estate', title: 'Sonning House', o: [OX + ox, OZ + oz], ax: [1, 0], ay: [0, 1], W, D, dx: OX + L.door.x + 1.2, dz: OZ + L.door.z, seed: 3 };
    // (v1.7.3) upstairs, the hall's glass is whole (the front door's gap is only downstairs: from the bridge you walked
    // out through it into the air); the spa's loungers a little shorter in their footprint, so the deck between them and
    // the pool's edge is a way through, round to the springboard's end
    // (v1.7.7) an outside wall's line is its outside face: you stopped 35 cm into the wall (12 cm into the glass, which
    // stands that far in). Each is moved in to its inside face (not the glass between the wings and the spa: house both
    // sides; upstairs, over the spa's one storey, the outside)
    this.walls = [...H.walls, [7, -1.2, 7, 1.2, 3.0, 8.1, 'glass']].map(w => this.inset(w));
    H.solids = H.solids.map(s => s[3] === 1.0 && s[2] === 0.4 && Math.abs(s[1] - 12.4) < 0.01 && s[4] === 0 ? [s[0], 12.25, s[2], 0.82, s[4], s[5]] : s);
    const self = this;
    this.plan = {
      W, D, exit: { x: L.door.x - ox, y: L.door.z - oz }, items: [], games: [], seats: [],
      levels: [{ h: 0, ceil: H.ceil.gf, rooms: [] }, { h: H.ff, ceil: H.ceil.ff - H.ff, rooms: [] }],
      levelAt: hRel => hRel > H.ff - 0.4 ? 1 : 0,
      // the walls between (lx, ly) and (tx, ty) (site frame) at hRel over the floor: the fraction of the way
      ray(lx, ly, tx, ty, hRel = 1.2) { return self.ray(lx + ox, ly + oz, tx + ox, ty + oz, hRel); },
    };
  }
  ray(x0, z0, x1, z1, h) {
    let f = 1;
    for (const [ax, az, bx, bz, y0, y1, kind] of this.walls) { if (kind === 'rail' && h > y0 + 1.1) continue; if (h < y0 || h > y1) continue; const t = segHit(x0, z0, x1, z1, ax, az, bx, bz); if (t < f) f = t; }
    return Math.max(0, f);
  }
  inShell(lx, lz, p = 0) { for (const r of this.E.L.shell) if (inR(lx, lz, r, p)) return true; return false; }
  inset(w) {
    const [ax, az, bx, bz, y0, y1, kind] = w; if (kind !== 'ext' && kind !== 'glass') return w;
    const len = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / len, nz = (bx - ax) / len, mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const up = y0 > this.H.ff - 0.5, spa = this.H.spa;
    const inside = (x, z) => this.inShell(x, z) && !(up && spa && inR(x, z, spa));
    const a = inside(mx + nx * 0.6, mz + nz * 0.6), b = inside(mx - nx * 0.6, mz - nz * 0.6);
    if (a === b) return w;
    const d = (kind === 'ext' ? 0.35 : 0.12) * (a ? 1 : -1);
    return [ax + nx * d, az + nz * d, bx + nx * d, bz + nz * d, y0, y1, kind];
  }
  // the floors under (lx, lz): the ground floor's, upstairs', the stair, the landing and bridge, the pool's steps
  floors(lx, lz, out) {
    out.length = 0; const H = this.H;
    for (const [x0, z0, x1, z1, h] of H.floors) if (lx >= x0 && lx <= x1 && lz >= z0 && lz <= z1) out.push(h);
    const P = H.pool;
    if (inR(lx, lz, P)) {
      // (the pool's floor in place of the spa's: the diving well, the slope up, the shallow end, its steps)
      for (let i = out.length - 1; i >= 0; i--) if (out[i] === 0) out.splice(i, 1);
      out.push(this.poolFloor(lx));
    }
    // (v1.6.8) the boards ((v1.7.7) the firm board at 2 m, the springboard at 1 m): a stair, the stand, the board out over
    // the water. (stair: x0, its foot's z, x1, its head's z; an older estate.json's one board climbed north from z1)
    for (const B of this.boards()) {
      const S = B.stair, [sx0, zf, sx1, zh] = H.boards ? S : [S[0], S[3], S[2], S[1]], [tx0, tz0, tx1, tz1] = B.stand;
      if (lx >= sx0 && lx <= sx1 && lz >= Math.min(zf, zh) && lz <= Math.max(zf, zh)) out.push(B.h * Math.min(B.steps, Math.floor(Math.abs(lz - zf) / (Math.abs(zh - zf) / B.steps)) + 1) / B.steps);
      if (lx >= tx0 && lx <= tx1 && lz >= tz0 && lz <= tz1) out.push(B.h);
      if (lx >= B.x0 && lx <= B.x1 && Math.abs(lz - B.z) <= B.w / 2 + 0.12) out.push(B.h + (B.kind === 'firm' ? 0.105 : 0.09));
    }
    const S = H.stair;
    if (lx >= S.x0 - 0.05 && lx <= S.x1 + 0.05 && lz >= S.z0 && lz <= S.z1) {
      const n = S.steps, run = (S.x1 - S.x0) / n, k = Math.max(0, Math.min(n, Math.floor((lx - S.x0) / run) + 1));
      out.push(H.ff * k / n);
    }
    return out;
  }
  // the pool's floor at lx (from the deck, negative); without the profile (an old estate.json), the old 1.5 m pool
  poolFloor(lx) {
    const H = this.H, P = H.pool, F = H.poolFloor;
    if (!F) { const k = Math.floor((lx - (P[2] - 3)) / 0.6); return k < 0 ? -1.5 : Math.min(0, -1.5 + 0.3 * (k + 1)); }
    if (lx <= F.well) return -F.deep;
    if (lx <= F.slope) return -F.deep + (F.deep - F.shallow) * (lx - F.well) / (F.slope - F.well);
    if (lx < F.steps) return -F.shallow;
    const run = (P[2] - F.steps) / F.n, k = Math.min(F.n - 1, Math.floor((lx - F.steps) / run));
    return -F.shallow + F.shallow / F.n * (k + 1);
  }
  // (v1.6.8) the water: its top (world y) over the pool, null elsewhere; you swim in it (player.js, swim.js)
  waterAt(x, z) {
    const P = this.H.pool, lx = x - OX, lz = z - OZ;
    if (!(lx > P[0] + 0.1 && lx < P[2] - 0.1 && lz > P[1] + 0.1 && lz < P[3] - 0.1)) return null;
    return this.floor0 + (this.H.poolFloor?.top ?? -0.1);
  }
  boards() { return this.H.boards || (this.H.board ? [this.H.board] : []); }
  // the end of a board: where you dive from (the board you're on the end of, or null)
  boardAt(me) {
    const lx = me.x - OX, lz = me.z - OZ, rel = me.y - this.floor0;
    for (const B of this.boards()) if (lx > B.x1 - 1.3 && lx <= B.x1 + 0.1 && Math.abs(lz - B.z) < B.w / 2 + 0.2 && rel > B.h - 0.2) return B;
    return null;
  }
  boardEnd(me) { return !!this.boardAt(me); }
  // (v1.7.7) at the pool's side on the deck, out of the water: where you'd go in (the edge's point, the way in), or null.
  // Not the east end (its steps), not under a board's stand
  poolEdge(lx, lz) {
    const P = this.H.pool; if (!P) return null;
    const ins = lz > P[1] && lz < P[3] && lx > P[0] && lx < P[2]; if (ins) return null;
    // (not beside its steps: you'd land on them)
    const st = this.H.poolFloor?.steps ?? P[2] - 3;
    const inX = lx > P[0] + 0.4 && lx < st - 0.3, inZ = lz > P[1] + 0.4 && lz < P[3] - 0.4;
    if (inX && lz <= P[1] && lz > P[1] - 0.75) return { x: lx, z: P[1] - 0.3, dx: 0, dz: 1 };
    if (inX && lz >= P[3] && lz < P[3] + 0.75) return { x: lx, z: P[3] + 0.3, dx: 0, dz: -1 };
    if (inZ && lx <= P[0] && lx > P[0] - 0.75) return { x: P[0] - 0.3, z: lz, dx: 1, dz: 0 };
    return null;
  }
  // the water's depth at lx (the pool's floor under its top)
  poolDepth(lx) { return (this.H.poolFloor?.top ?? -0.1) - this.poolFloor(lx); }
  floorAt(x, z, y) {
    const lx = x - OX, lz = z - OZ, rel = y - this.floor0, c = this.floors(lx, lz, this._f ||= []);
    let best = null;
    for (const h of c) if (h <= rel + 0.45 && (best == null || h > best)) best = h;
    if (best == null) for (const h of c) if (best == null || h < best) best = h;
    return this.floor0 + (best ?? 0);
  }
  ceilAt(lx, lz, rel) {
    let top = 9;
    // (v1.7.3: only a ceiling above you: upstairs it took the ground floor's, under your feet, and the camera, thinking
    // itself through the ceiling, came right in to the back of your head)
    for (const [x0, z0, x1, z1, y0, y1] of this.H.ceils) if (lx >= x0 && lx <= x1 && lz >= z0 && lz <= z1 && rel >= y0 - 0.2 && y1 > rel + 0.05 && y1 < top) top = y1;
    return top;
  }
  // a circle of radius r at (x, z), feet at y: kept in the house, out of its walls and its furniture
  collide(x, z, r, y) {
    let lx = x - OX, lz = z - OZ; const rel = y - this.floor0, lo = rel + 0.25, hi = rel + 1.7;
    const P = this.H.pool;
    for (const [ax, az, bx, bz, y0, y1, kind] of this.walls) {
      if (hi < y0 || lo > y1) continue;
      if (kind === 'pool' && ax === P[2] && bx === P[2]) continue;   // (the east end: its steps)
      // ((v1.7.7) on the deck the pool's edge doesn't stop you: you walk off it and in. In the water it keeps you in,
      // up the steps or over the side)
      if (kind === 'pool' && rel > -0.35) continue;
      const p = outOfSeg(lx, lz, r, ax, az, bx, bz, 0.1); if (p) { lx = p[0]; lz = p[1]; }
    }
    // (v1.7.3) under the stair's open treads: where they're too high to step on and too low to walk under, they stop you
    const S = this.H.stair;
    if (lx > S.x0 - r && lx < S.x1 + r && lz > S.z0 - r && lz < S.z1 + r) {
      const xm = Math.max(S.x0, Math.min(S.x1, lx - r)), h = this.H.ff * Math.min(S.steps, Math.floor((xm - S.x0) / ((S.x1 - S.x0) / S.steps)) + 1) / S.steps;
      if (h > rel + 0.5 && h < rel + 1.9) { const p = outOfBox(lx, lz, r, (S.x0 + S.x1) / 2, (S.z0 + S.z1) / 2, (S.x1 - S.x0) / 2, (S.z1 - S.z0) / 2); if (p) { lx = p[0]; lz = p[1]; } }
    }
    for (const [cx, cz, hw, hd, y0, y1] of this.H.solids) {
      if (hi < y0 || lo > y1 - 0.05) continue;
      if (Math.abs(lx - cx) > hw + r + 0.2 || Math.abs(lz - cz) > hd + r + 0.2) continue;
      const p = outOfBox(lx, lz, r, cx, cz, hw, hd); if (p) { lx = p[0]; lz = p[1]; }
    }
    // (never out through a doorway the walls leave open: the outside's reached by the doors' prompts)
    // (v1.7.3: on the outline itself counts as in. It was a shrunk outline, and the shrunk rooms left a strip along
    // every line where two of them meet, the doorways from the hall to the wings and the spa among them: stepping
    // into it put you back where you came from, so you couldn't get out of the hall)
    if (!this.inShell(lx, lz, 0)) {
      let best = null, bd = 1e9;
      for (const R of this.E.L.shell) { const qx = Math.max(R[0] + r, Math.min(R[2] - r, lx)), qz = Math.max(R[1] + r, Math.min(R[3] - r, lz)), d = Math.hypot(qx - lx, qz - lz); if (d < bd) { bd = d; best = [qx, qz]; } }
      if (best) { lx = best[0]; lz = best[1]; }
    }
    return [lx + OX, lz + OZ];
  }
  blocked(lx, lz, rel) {
    if (!this.inShell(lx, lz, -0.15)) return true;
    if (rel > this.ceilAt(lx, lz, rel) - 0.15) return true;
    return false;
  }
  // third person indoors: your distance, drawn in short of the walls, under the ceiling
  camera(c, dt, tx, ty, tz, dist, shoulder) {
    const G = this.G, want = Math.min(dist ?? 3.2, 3.6), tlx = tx - OX, tlz = tz - OZ, trel = ty - this.floor0;
    c.dist += (want - c.dist) * Math.min(1, dt * (shoulder > 0.05 ? 8 : 3));
    c.pitch = Math.max(-0.35, Math.min(1.0, c.pitch));
    if (shoulder) { tx += Math.sin(c.yaw) * shoulder; tz += -Math.cos(c.yaw) * shoulder; }
    const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), ex = Math.cos(c.yaw) * cp, ez = Math.sin(c.yaw) * cp;
    const top = this.ceilAt(tlx, tlz, trel);
    let d = c.dist;
    for (let s = 0.25; s <= c.dist; s += 0.15) {
      const lx = tx + ex * s - OX, lz = tz + ez * s - OZ, rel = Math.min(top - 0.1, trel + sp * s);
      if (this.blocked(lx, lz, rel) || this.ray(tlx, tlz, lx, lz, Math.max(0.3, rel)) < 0.999) { d = Math.max(0.25, s - 0.25); break; }
    }
    const x = tx + ex * d, z = tz + ez * d, y = this.floor0 + Math.max(this.floorAt(x, z, ty) - this.floor0 + 0.3, Math.min(top - 0.15, trel + sp * d));
    c.x = x; c.y = y; c.z = z; G.camera.position.set(x, y, z); G.camera.lookAt(tx, Math.min(ty, this.floor0 + top - 0.1), tz);
  }
  // ---------------------------------------------------------------- what's in reach in here: the doors and the lift
  prompt(me) {
    const L = this.E.L, lx = me.x - OX, lz = me.z - OZ, rel = me.y - this.floor0, H = this.H;
    // (v1.7.7) sat down: up again
    const S = this.E.seat;
    if (S) return { text: S.kind === 'tub' ? 'Get out of the hot tub' : 'Stand up', act: 'estateStand', site: this.site };
    if (!me.swimming && this.boardEnd(me)) return { text: 'Dive in', act: 'estateDive', site: this.site };
    // (v1.7.7) at the side of the pool on the deck: in (a dive where it's deep, a jump feet first where it isn't)
    if (!me.swimming && Math.abs(rel) < 0.3) {
      const e = this.poolEdge(lx, lz);
      if (e) { const deep = this.poolDepth(e.x + e.dx * 0.8) > 2.2; return { text: deep ? 'Dive in' : 'Jump in', act: 'estateDive', site: this.site, edge: e, feet: !deep }; }
    }
    // (v1.7.7) seats: the hot tub, the sauna's benches, the loungers
    if (!me.swimming && Math.abs(rel) < 0.3 && H.seats) {
      const T = H.tub, sn = H.saunaIn;
      if (T && Math.hypot(lx - T.x, lz - T.z) < T.r + 1.2) return { text: 'Get in the hot tub', act: 'estateSit', site: this.site, seat: H.seats.find(q => q.kind === 'tub') };
      if (sn && lx > sn[0] && lx < sn[2] && lz > sn[1] && lz < sn[3]) {
        let best = null, bd = 9; for (const q of H.seats) if (q.kind === 'sauna') { const d = Math.hypot(lx - q.x, lz - q.z); if (d < bd) { bd = d; best = q; } }
        if (best) return { text: 'Sit in the sauna', act: 'estateSit', site: this.site, seat: best };
      }
      for (const q of H.seats) if (q.kind === 'lounger' && Math.abs(lx - q.x) < 0.9 && Math.abs(lz - q.z) < 1.3) return { text: 'Sit on the lounger', act: 'estateSit', site: this.site, seat: q };
      // (v1.7.12) the cinema's recliners: sit and watch (the owner's own episodes on the screen)
      for (const q of H.seats) if (q.kind === 'cinema' && Math.abs(lx - q.x) < 0.8 && Math.abs(lz - q.z) < 1.3) return { text: 'Sit and watch', act: 'estateSit', site: this.site, seat: q };
    }
    // swimming at the side (or (v1.7.7) wading in the shallow end): up and out on to the deck
    const wading = !me.swimming && this.waterAt(me.x, me.z) != null && rel < -0.6;
    if ((me.swimming && !me.under) || wading) {
      const P = this.H.pool, d = [lx - P[0], P[2] - lx, lz - P[1], P[3] - lz], k = d.indexOf(Math.min(...d));
      if (d[k] < 0.8) {
        const to = k === 0 ? { x: P[0] - 0.7, z: lz } : k === 1 ? { x: P[2] + 0.7, z: lz } : k === 2 ? { x: lx, z: P[1] - 0.7 } : { x: lx, z: P[3] + 0.7 };
        return { text: 'Climb out', act: 'estateClimb', site: this.site, to: { x: OX + to.x, z: OZ + to.z } };
      }
    }
    if (rel > 0.6) return null;
    if (lx > L.door.x - 1.5 && Math.abs(lz - L.door.z) < 1.4) return { text: 'Leave by the front door', act: 'estateOut', at: 'front', site: this.site };
    if (lx < L.gardenDoor.x + 1.5 && lx > L.gardenDoor.x - 0.5 && Math.abs(lz - L.gardenDoor.z) < 1.4) return { text: 'Out to the garden', act: 'estateOut', at: 'garden', site: this.site };
    if (Math.hypot(lx - L.liftH.x, lz - L.liftH.z) < 1.5) return { text: 'Lift down to the garage', act: 'estateOut', at: 'lift', site: this.site };
    return null;
  }
  update() {}
  people() { return []; }
}
