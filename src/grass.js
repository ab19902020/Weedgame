// Grass blades on lawns, parks, pitches, verges and gardens within ~20 m of the camera
// (high quality only, or ?grass=1). Clumps are re-placed on the CPU when the camera has moved a few
// metres, using the streamed landcover and terrain; height fades out towards the edge so there is
// no visible border. Blades sway with the wind and darken when wet.
import * as THREE from 'three/webgpu';
import { float, vec3, mix, sin, uv, positionLocal, positionGeometry, positionWorld, cameraPosition, length, smoothstep, step, normalize } from 'three/tsl';
import { U, cloudShadow } from './env.js';
import { worldToView } from './surfaces.js';
import { onKartPlot } from './kartSites.js';
import { onMotoPlot } from './motoPlots.js';
import { onAirfield } from './airfieldSite.js';
import { onDealerPlot } from './dealerSites.js';
import { onHouseGarage } from './houseGarageSites.js';
import { allRoofs } from './roofs.js';
import { pointInRing } from './tiles.js';

const LAWN = new Set([0, 7, 11, 13, 16]);   // grass, park, garden, pitch, cemetery
const R = 22, STEP = 0.36, MAXN = Math.ceil((2 * R / STEP) ** 2 * 0.55);

function clumpGeometry(blades = 9) {
  const P = [], UV = [], I = [];
  let s = 9876;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let b = 0; b < blades; b++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.2, h = 0.05 + rnd() * 0.16, w = 0.006 + rnd() * 0.007;
    const ox = Math.cos(a) * r, oz = Math.sin(a) * r, yaw = rnd() * Math.PI, lean = (rnd() - 0.25) * 0.7;
    const cx = Math.cos(yaw), cz = Math.sin(yaw), lx = Math.cos(a) * lean, lz = Math.sin(a) * lean;
    const base = P.length / 3;
    // A single pointed tip saves one triangle per blade. Store a permanent
    // blade tint in U so a streaming reorder never changes the colour.
    const segs = 3, tone = ((b * 7 + 2) % blades + 0.5) / blades;
    for (let k = 0; k <= segs; k++) {
      const f = k / segs, y = f * h, ww = w * (1 - f * (0.54 + 0.46 * f)), bend = f * f * h * 1.15;
      for (const sd of [-1, 1]) {
        P.push(ox + cx * ww * sd + lx * bend, y, oz + cz * ww * sd + lz * bend);
        UV.push(tone, f);
        if (k === segs) break;
      }
    }
    for (let k = 0; k < segs; k++) { const i = base + k * 2; if (k === segs - 1) I.push(i, i + 1, i + 2); else I.push(i, i + 1, i + 3, i, i + 3, i + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

export function createGrass(G) {
  const want = G.Q.get('grass');
  const on = G.budget ? G.budget.grass : G.quality === 'high';
  if (want === '0' || (!on && want !== '1')) return null;
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.7, side: THREE.DoubleSide });
  const f = uv().y;
  const rnd = uv().x;
  const dist = length(positionWorld.xz.sub(cameraPosition.xz));
  const fade = smoothstep(R, R * 0.55, dist);
  // Fixed phase in world space avoids jumps when the wind veers far from the origin.
  const gust = sin(U.t.mul(2.3).sub(positionWorld.x.mul(.71).add(positionWorld.z.mul(.48))).add(rnd.mul(0.75)));
  const sway = U.wind.mul(gust.mul(0.013).add(0.019)).mul(f).mul(positionGeometry.y).mul(fade);
  const bury = float(1).sub(fade).add(U.snowCover.mul(0.92)).min(1);
  m.positionNode = vec3(positionLocal.x.add(sway.x), positionLocal.y.sub(positionGeometry.y.mul(bury)), positionLocal.z.add(sway.y));
  const root = vec3(0.025, 0.054, 0.018);
  const tip = mix(vec3(0.088,0.212,0.063), vec3(0.245,0.32,0.078), rnd);
  let col = mix(root, tip, f);
  col = mix(col, vec3(0.47,0.39,0.155), step(0.92,rnd).mul(smoothstep(0.77,1,f)));
  col = col.mul(mix(float(1), float(0.7), U.wet));
  col = mix(col, vec3(0.8, 0.82, 0.86), U.snowCover.mul(smoothstep(0.2, 0.9, f)).mul(0.8));
  m.colorNode = col.mul(cloudShadow(positionWorld));
  // lit like the lawn underneath (mostly up-facing), not like thin vertical cards
  m.normalNode = worldToView(normalize(vec3(0, 1, 0)));
  m.roughnessNode = mix(float(0.75), float(0.35), U.wet);
  const v = normalize(positionWorld.sub(cameraPosition));
  const back = v.dot(U.sunDir).max(0).pow(4).mul(float(1).sub(U.night)).mul(float(1).sub(U.cover.mul(0.6)));
  m.emissiveNode = col.mul(U.sunCol).mul(back.mul(0.8).mul(f));
  const mesh = new THREE.InstancedMesh(clumpGeometry(), m, MAXN);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = !!G.renderer.shadowMap.enabled;
  G.scene.add(mesh);
  const last = new THREE.Vector3(1e9, 0, 1e9);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pv = new THREE.Vector3(), Yax = new THREE.Vector3(0, 1, 0);
  const hash = (x, z) => { const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); };
  return {
    mesh,
    update(cam) {
      if ((cam.x - last.x) ** 2 + (cam.z - last.z) ** 2 < 9 || G._needGround) return;
      last.copy(cam);
      const T = G.tiles; let n = 0;
      // (v1.7.21) the roofs of the buildings the map doesn't know (roofs.js: Sonning House, the side garages) near here
      const roofs = allRoofs(G).filter(r => r.x1 > cam.x - R && r.x0 < cam.x + R && r.z1 > cam.z - R && r.z0 < cam.z + R), E = G.estate;
      const x0 = Math.floor((cam.x - R) / STEP), x1 = Math.ceil((cam.x + R) / STEP);
      const z0 = Math.floor((cam.z - R) / STEP), z1 = Math.ceil((cam.z + R) / STEP);
      for (let iz = z0; iz <= z1 && n < MAXN; iz++) for (let ix = x0; ix <= x1 && n < MAXN; ix++) {
        const jx = hash(ix, iz), jz = hash(iz + 17.1, ix - 3.3);
        const x = (ix + jx) * STEP, z = (iz + jz) * STEP;
        const dx = x - cam.x, dz = z - cam.z; if (dx * dx + dz * dz > R * R) continue;
        if (hash(ix * 0.37 + 5.1, iz * 0.53 - 2.7) < 0.24) continue;   // (v1.7.14: a quarter fewer clumps: it was too thick)
        const c = T.landcover(x, z); if (c == null || !LAWN.has(c)) continue;
        if (onKartPlot(x, z)) continue;   // (v0.98: not through a kart hall's floor or the outdoor circuit's tarmac)
        if (onMotoPlot(x, z) || onAirfield(x, z)) continue;   // (v1.3.1: nor the motorbike venues' dirt; v1.5.4: nor the airfield's tarmac)
        if (onDealerPlot(x, z, 1) || onHouseGarage(x, z, 0.5)) continue;   // (v1.3.4: nor the car dealers' forecourts)
        let y = T.terrain(x, z); if (y == null) continue;
        // (v1.7.21) within Sonning's fence the estate's own lawn, not the map's ground under it; and none indoors
        if (E?.covers?.(x, z)) { const g = T.ground(x, z, y + 4); if (g != null) y = g; }
        if (roofs.length) { let roofed = false; for (const r of roofs) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && r.top > y + 1 && pointInRing(r.P, 0, r.n, x, z)) { roofed = true; break; } if (roofed) continue; }
        q.setFromAxisAngle(Yax, jx * 6.283);
        // (v1.7.14: a little shorter all round, the verges most: they stood up like hay)
        const verge = c === 0 ? 1.12 : c === 13 ? 0.52 : c === 11 || c === 16 ? 0.68 : 0.9;
        const s = 0.66 + jz * 0.56;
        mtx.compose(pv.set(x, y, z), q, sc.set(s, s * verge, s));
        mesh.setMatrixAt(n++, mtx);
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
