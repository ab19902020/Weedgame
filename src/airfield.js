// (v1.5.4) Loddon Vale Airfield (airfieldSite.js has where it is: a flat field east of Twyford). What's there:
//   · the runway, 09 / 27, 750 m by 30 m of grooved asphalt laid over the field (draped on the ground, a few
//     centimetres up): the white edge lines, the centreline's dashes, the piano-key thresholds and the numbers at
//     each end, the aiming-point blocks; edge lights along it that come on at dusk
//   · the apron, concrete slabs, with the yellow taxi line out to the runway and the helipad's circle and H
//   · an arched hangar (corrugated steel, open to the apron, dark inside), the sales office (Loddon Vale Aviation:
//     the desk inside the door sells the aircraft: flight.js), a windsock that swings and fills with the wind
// Built once the ground under it has streamed in (the heights are the terrain's: the tiles keep their trees, grass and
// street dressing off it), shown within 2.5 km. A few meshes and one material each: nothing for a phone to notice.
import * as THREE from 'three/webgpu';
import { AIRFIELD as A } from './airfieldSite.js';
import { glowTex } from './flyovers.js';

const tex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
// grain: a few thousand specks of lighter and darker over a base colour
function grain(x, w, h, base, n, spread, seed = 1) {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) { const l = (r() - 0.5) * spread; x.fillStyle = l > 0 ? `rgba(255,255,255,${l})` : `rgba(0,0,0,${-l})`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
}
// the runway's repeating 50 m: asphalt, its edge lines, a 30 m centreline dash (texture u across, v along)
function runwayCanvas() {
  const [c, x] = canvas(256, 512);
  grain(x, 256, 512, '#3a3c3f', 9000, 0.22, 7);
  // tyre marks down the middle
  x.fillStyle = 'rgba(15,15,16,0.18)'; x.fillRect(96, 0, 22, 512); x.fillRect(138, 0, 22, 512);
  x.fillStyle = '#e9e9e4';
  x.fillRect(6, 0, 8, 512); x.fillRect(242, 0, 8, 512);              // the edge lines (0.9 m in from the edge)
  x.fillRect(125, 0, 6, 307);                                          // a 30 m dash in each 50 m
  return c;
}
// one end of the runway, 60 m of it: the threshold bar, the piano keys, the number, the aiming-point blocks
function endCanvas(num) {
  const [c, x] = canvas(512, 1024);   // 30 m across, 60 m along (v from the end inwards)
  x.clearRect(0, 0, 512, 1024);
  x.fillStyle = '#ecece6';
  x.fillRect(0, 10, 512, 14);                                          // the threshold bar
  for (let i = 0; i < 8; i++) { const w = 22, gap = (512 - 30 - 8 * w) / 7; if (i === 4) continue; x.fillRect(15 + i * (w + gap) + (i > 3 ? 0 : 0), 40, w, 500); }   // the piano keys
  // the number, its foot towards the threshold (so it reads the right way up from the approach)
  x.save(); x.translate(256, 760); x.rotate(Math.PI); x.font = '900 230px GCSans,system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.scale(1, 1.25); x.fillText(num, 0, 0); x.restore();
  x.fillRect(130, 940, 60, 84); x.fillRect(322, 940, 60, 84);         // the aiming-point blocks' start
  return c;
}
function apronCanvas() {
  const [c, x] = canvas(256, 256);   // 10 m of slabs
  grain(x, 256, 256, '#a8a59c', 5000, 0.16, 3);
  x.strokeStyle = 'rgba(40,40,38,0.55)'; x.lineWidth = 2;
  for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 256); x.stroke(); x.beginPath(); x.moveTo(0, i * 128); x.lineTo(256, i * 128); x.stroke(); }
  x.fillStyle = 'rgba(80,70,50,0.12)'; x.fillRect(30, 140, 60, 40);
  return c;
}
function padCanvas() {
  const [c, x] = canvas(512, 512); x.clearRect(0, 0, 512, 512);
  x.strokeStyle = '#f2f2ec'; x.lineWidth = 18; x.beginPath(); x.arc(256, 256, 236, 0, 7); x.stroke();
  x.strokeStyle = '#f2c230'; x.lineWidth = 8; x.beginPath(); x.arc(256, 256, 214, 0, 7); x.stroke();
  x.fillStyle = '#f2f2ec'; x.fillRect(150, 120, 48, 272); x.fillRect(314, 120, 48, 272); x.fillRect(198, 232, 116, 48);
  return c;
}
function corrugated() {
  const [c, x] = canvas(256, 256);
  for (let i = 0; i < 256; i++) { const k = 0.5 + 0.5 * Math.sin(i / 256 * Math.PI * 2 * 16); const v = 150 + k * 70 | 0; x.fillStyle = `rgb(${v - 6},${v},${v + 6})`; x.fillRect(i, 0, 1, 256); }
  x.fillStyle = 'rgba(120,90,60,0.08)'; for (let i = 0; i < 40; i++) x.fillRect(Math.random() * 256, 200 + Math.random() * 56, 2, 30);
  return c;
}
function signCanvas() {
  const [c, x] = canvas(1024, 192);
  x.fillStyle = '#12304f'; x.fillRect(0, 0, 1024, 192); x.fillStyle = '#f2c230'; x.fillRect(0, 168, 1024, 24);
  x.fillStyle = '#fff'; x.font = '800 78px GCSans,system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LODDON VALE AVIATION', 512, 70);
  x.font = '600 38px GCSans,system-ui, sans-serif'; x.fillStyle = '#cfe0f2'; x.fillText('Aircraft sales · Flying club · Fuel', 512, 135);
  return c;
}

export class Airfield {
  constructor(G) { this.G = G; this.group = null; this.built = false; this.tries = 0; this.lights = null; this.sock = null; }
  // the ground's height at (x, z): the terrain under the airfield, or null while it hasn't loaded
  h(x, z) { return this.G.tiles?.terrain?.(x, z) ?? null; }
  // a strip of ground from (x0, z0) to (x1, z1) in cells of `cell` metres, draped `lift` over the terrain; uv in metres
  // over (uScale, vScale); null if any of it hasn't loaded
  drape(x0, z0, x1, z1, cell, lift, uScale, vScale, uAlongX = false) {
    const nx = Math.max(1, Math.round((x1 - x0) / cell)), nz = Math.max(1, Math.round((z1 - z0) / cell));
    const pos = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, y = this.h(x, z); if (y == null) return null;
      const k = j * (nx + 1) + i; pos[k * 3] = x; pos[k * 3 + 1] = y + lift; pos[k * 3 + 2] = z;
      if (uAlongX) { uv[k * 2] = (z - z0) / uScale; uv[k * 2 + 1] = (x - x0) / vScale; } else { uv[k * 2] = (x - x0) / uScale; uv[k * 2 + 1] = (z - z0) / vScale; }
    }
    const idx = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  build() {
    const G = this.G, R = A.runway, P = A.apron;
    const grp = new THREE.Group(); grp.name = 'airfield';
    const decal = (map, off = -2) => new THREE.MeshStandardMaterial({ map, roughness: 0.92, transparent: !!map && off < -2, polygonOffset: true, polygonOffsetFactor: off, polygonOffsetUnits: off * 2 });
    // ---- the runway (v along its length: 50 m a repeat)
    const rg = this.drape(R.x0, R.z0, R.x1, R.z1, 10, 0.06, 30, 50, true); if (!rg) return false;
    const rt = tex(runwayCanvas(), true);
    const rm = new THREE.MeshStandardMaterial({ map: rt, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const run = new THREE.Mesh(rg, rm); run.receiveShadow = true; grp.add(run);
    // the two ends: 09 at the west end (landing east), 27 at the east
    for (const [num, xa, xb, flip] of [['09', R.x0, R.x0 + 60, false], ['27', R.x1 - 60, R.x1, true]]) {
      const g = this.drape(xa, R.z0, xb, R.z1, 10, 0.08, 30, 60, true); if (!g) return false;
      // (the canvas's top is the runway's end: for 09 that's v = 0 here, so v turns over; for 27, seen facing west, u does)
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { if (flip) uv.setX(i, 1 - uv.getX(i)); else uv.setY(i, 1 - uv.getY(i)); }
      const m = new THREE.MeshStandardMaterial({ map: tex(endCanvas(num)), transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, depthWrite: false });
      const e = new THREE.Mesh(g, m); e.renderOrder = 1; grp.add(e);
    }
    // ---- the apron and the helipad
    const ag = this.drape(P.x0, P.z0, P.x1, P.z1, 10, 0.05, 10, 10); if (!ag) return false;
    const ap = new THREE.Mesh(ag, new THREE.MeshStandardMaterial({ map: tex(apronCanvas(), true), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); ap.receiveShadow = true; grp.add(ap);
    const H = A.heli, pg = this.drape(H.x - H.r, H.z - H.r, H.x + H.r, H.z + H.r, 2, 0.07, 2 * H.r, 2 * H.r); if (!pg) return false;
    const pad = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: tex(padCanvas()), transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); pad.renderOrder = 1; grp.add(pad);
    // the yellow taxi line: from the apron's stands out across to the runway's centreline
    const yl = new THREE.MeshBasicMaterial({ color: 0xe8b62a, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    const line = (x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), nx = -dz / L * 0.2, nz = dx / L * 0.2, n = Math.max(1, Math.round(L / 8)); const pos = []; for (let i = 0; i <= n; i++) { const x = x0 + dx * i / n, z = z0 + dz * i / n, y = (this.h(x, z) ?? 0) + 0.1; pos.push(x - nx, y, z - nz, x + nx, y, z + nz); } const idx = []; for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, yl); m.renderOrder = 1; grp.add(m); };
    line(A.taxi.x0 + 10, P.z0 + 40, A.taxi.x0 + 10, R.z0 + 15 - 0.01);
    line(P.x0 + 20, P.z0 + 22, P.x1 - 20, P.z0 + 22);
    // ---- the hangar: an arch of corrugated steel, open at its north end onto the apron
    const HG = A.hangar, gy = this.h(HG.x, HG.z); if (gy == null) return false;
    const cor = tex(corrugated(), true); cor.repeat.set(6, 1);
    const steel = new THREE.MeshStandardMaterial({ map: cor, color: 0xc9cdd2, roughness: 0.5, metalness: 0.55, side: THREE.DoubleSide });
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(HG.w / 2, HG.w / 2, HG.d, 28, 1, true, -Math.PI / 2, Math.PI), steel);
    arch.rotation.x = Math.PI / 2; arch.scale.set(1, 1, HG.h / (HG.w / 2)); arch.position.set(HG.x, gy, HG.z); arch.castShadow = true; arch.receiveShadow = true;
    grp.add(arch);
    // its back wall (the south end), a half-ellipse, and the dark of the inside
    const shape = new THREE.Shape(); shape.moveTo(-HG.w / 2, 0); for (let i = 0; i <= 24; i++) { const a = Math.PI - i / 24 * Math.PI; shape.lineTo(Math.cos(a) * HG.w / 2, Math.sin(a) * HG.h); }
    const wall = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), new THREE.MeshStandardMaterial({ color: 0x9aa2aa, roughness: 0.7, metalness: 0.3, side: THREE.DoubleSide }));
    wall.position.set(HG.x, gy, HG.z - HG.d / 2 + 0.05); grp.add(wall);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(HG.w - 1, HG.d - 0.5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6d6c68, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
    floor.position.set(HG.x, gy + 0.09, HG.z); floor.receiveShadow = true; grp.add(floor);
    // the door frame: a yellow and black striped beam over the opening
    const frame = new THREE.Mesh(new THREE.TorusGeometry(HG.w / 2, 0.35, 6, 28, Math.PI), new THREE.MeshStandardMaterial({ color: 0xd6a72a, roughness: 0.6 }));
    frame.scale.set(1, HG.h / (HG.w / 2), 1); frame.position.set(HG.x, gy, HG.z + HG.d / 2); grp.add(frame);
    // ---- the office: a low block with a band of windows, a flat roof, the sign
    const O = A.office, oy = this.h(O.x, O.z); if (oy == null) return false;
    const brick = new THREE.MeshStandardMaterial({ color: 0xe6e1d6, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(O.w, O.h, O.d), brick); body.position.set(O.x, oy + O.h / 2, O.z); body.castShadow = body.receiveShadow = true; grp.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(O.w + 0.8, 0.3, O.d + 0.8), new THREE.MeshStandardMaterial({ color: 0x2d3238, roughness: 0.7 })); roof.position.set(O.x, oy + O.h + 0.15, O.z); grp.add(roof);
    const glass = new THREE.MeshStandardMaterial({ color: 0x58758c, roughness: 0.12, metalness: 0.3, emissive: 0x0e1c26 });   // (no environment map out here to mirror: a tinted pane)
    const win = new THREE.Mesh(new THREE.BoxGeometry(O.w - 1.2, 1.5, 0.1), glass); win.position.set(O.x, oy + 2.2, O.z + O.d / 2 + 0.03); grp.add(win);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.12), new THREE.MeshStandardMaterial({ color: 0x3c4c5a, roughness: 0.25, metalness: 0.35 })); door.position.set(O.x + 3.4, oy + 1.1, O.z + O.d / 2 + 0.06); grp.add(door);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: tex(signCanvas()), color: new THREE.Color(1.1, 1.1, 1.1) })); sign.position.set(O.x, oy + O.h + 1.15, O.z + O.d / 2 + 0.2); grp.add(sign);
    const post = new THREE.MeshStandardMaterial({ color: 0x2d3238, roughness: 0.6 });
    for (const s of [-4, 4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.2, 0.15), post); p.position.set(O.x + s, oy + O.h + 0.55, O.z + O.d / 2 + 0.15); grp.add(p); }
    // ---- the windsock: a mast and a striped cone that turns to the wind and fills with it
    const S = A.sock, sy = this.h(S.x, S.z) ?? oy;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 6, 8), new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: 0.5, metalness: 0.4 })); mast.position.set(S.x, sy + 3, S.z); grp.add(mast);
    const [sc, sx] = canvas(256, 32); for (let i = 0; i < 5; i++) { sx.fillStyle = i % 2 ? '#f4f4f0' : '#f05a1a'; sx.fillRect(i * 256 / 5, 0, 256 / 5 + 1, 32); }
    const sockGeo = new THREE.CylinderGeometry(0.22, 0.45, 3.2, 12, 4, true); sockGeo.rotateZ(Math.PI / 2); sockGeo.translate(-1.6, 0, 0);   // (the open mouth at the mast, trailing along -x)
    { const uv = sockGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getY(i), uv.getX(i)); }
    const sock = this.sock = new THREE.Mesh(sockGeo, new THREE.MeshStandardMaterial({ map: tex(sc), roughness: 0.8, side: THREE.DoubleSide }));
    sock.position.set(S.x, sy + 5.8, S.z); grp.add(sock);
    // ---- the runway's edge lights (white, every 60 m down each side; amber and green at the ends), lit at dusk
    const lp = []; for (let x = R.x0; x <= R.x1 + 0.1; x += 750 / 12) for (const z of [R.z0 - 0.6, R.z1 + 0.6]) { const y = this.h(x, z); if (y != null) lp.push(x, y + 0.45, z); }
    const lights = this.lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.9, 2.5), fog: false }), lp.length / 3);
    const mtx = new THREE.Matrix4(); for (let i = 0; i < lp.length / 3; i++) { mtx.makeTranslation(lp[i * 3], lp[i * 3 + 1], lp[i * 3 + 2]); lights.setMatrixAt(i, mtx); }
    lights.visible = false; grp.add(lights);
    const glows = this.glows = [];
    for (let i = 0; i < lp.length / 3; i += 2) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff1d0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.position.set(lp[i * 3], lp[i * 3 + 1] + 0.1, lp[i * 3 + 2]); sp.scale.setScalar(2.2); sp.visible = false; grp.add(sp); glows.push(sp); }
    G.scene.add(grp); this.group = grp; this.built = true;
    return true;
  }
  update(dt) {
    const G = this.G, c = G.camera.position, d = Math.hypot(c.x - A.cx, c.z - A.cz);
    if (!this.built) { if (d < 1100 && ((this.tries += dt) > 0.5)) { this.tries = 0; this.build(); } return; }
    const on = d < 2600 || (G.flight?.active && d < 9000);
    if (this.group.visible !== on) this.group.visible = on;
    if (!on) return;
    // the windsock: turned downwind, filling as the wind gets up
    const W = G.U?.wind?.value, wx = W?.x ?? 1, wz = W?.y ?? W?.z ?? 0, ws = Math.hypot(wx, wz), t = G.time || 0;
    const want = Math.atan2(wz, wx) + Math.PI, fill = Math.min(1, ws / 7);
    this.sockA = this.sockA == null ? want : this.sockA + Math.atan2(Math.sin(want - this.sockA), Math.cos(want - this.sockA)) * Math.min(1, dt * 1.5);
    this.sock.rotation.set(0, -this.sockA + Math.sin(t * 2.3) * 0.05 * fill, -(1 - fill) * 1.2 + Math.sin(t * 3.1) * 0.03);
    const night = (G.U?.night?.value ?? 0) > 0.3;
    if (this.lights.visible !== night) { this.lights.visible = night; for (const s of this.glows) s.visible = night; }
  }
}
