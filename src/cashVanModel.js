// The armoured cash truck's own parts (v0.95; the truck itself is cashVans.js). The traffic draws the Fuso Canter's cab
// and chassis (www/vehicles/trucks.*, tools/vehicles/bake-trucks.sh: its roller-shutter box is left off); this builds
// the rest, one set per truck on the road, on its sprung body each frame:
//  - the strongbox body: steel panels with ribs and rivets, gun ports, Sentinel's navy band edged in signal yellow with
//    the name and shield, a sub-frame onto the chassis, side guards
//  - the rear: a steel frame round the doorway, two heavy doors on piano hinges with armoured portholes, locking bars,
//    the yellow-and-black chevrons and the warning plate, the tail lamps, a step bumper
//  - behind the doors the strongbox: steel-lined, racks both sides, a light in the roof, the cash cassettes and the
//    sealed cash bags (fewer as they're taken), seen when the doors swing open
//  - the roof: an amber beacon (flashing once it's under attack) and the tracker's dome; the front: a steel bull bar
import * as THREE from 'three/webgpu';

// the box on the chassis and the doorway in its back (truck frame: +x forward, y up from the road, +z the right)
export const BOX = { xr: -3.26, xf: 1.15, y0: 1.0, y1: 3.05, hw: 1.17 };
export const DOOR = { y0: 1.08, y1: 2.86, hw: 0.94, x: BOX.xr };

// ---------------------------------------------------------------- textures (drawn once)
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function shield(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(0, -1); g.lineTo(0.85, -0.7); g.quadraticCurveTo(0.85, 0.55, 0, 1.05); g.quadraticCurveTo(-0.85, 0.55, -0.85, -0.7); g.closePath();
  g.fillStyle = '#f2b705'; g.fill(); g.lineWidth = 0.09; g.strokeStyle = '#0a1230'; g.stroke();
  g.beginPath(); g.moveTo(0, -0.62); g.lineTo(0.5, -0.42); g.quadraticCurveTo(0.5, 0.35, 0, 0.7); g.quadraticCurveTo(-0.5, 0.35, -0.5, -0.42); g.closePath(); g.fillStyle = '#0a1230'; g.fill();
  g.fillStyle = '#f2b705'; g.font = 'bold 0.9px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('S', 0, 0.06);
  g.restore();
}
let TEX = null;
function textures() {
  if (TEX) return TEX;
  // the side: the name over the navy band (the band itself is the body's paint)
  const side = canvas(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    shield(g, 120, 128, 92);
    g.fillStyle = '#f4f4f0'; g.font = 'bold 118px Arial'; g.textBaseline = 'alphabetic'; g.fillText('SENTINEL', 240, 150);
    g.fillStyle = '#f2b705'; g.font = 'bold 40px Arial'; g.fillText('SECURE CASH LOGISTICS', 246, 208);
    g.fillStyle = 'rgba(244,244,240,0.85)'; g.font = '26px Arial'; g.fillText('Armoured vehicle · tracked by satellite · crew cannot open the safe', 246, 244);
  });
  // the back doors: chevrons along the bottom, the warning plate, the vehicle number
  const rear = canvas(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const ch = 120; g.save(); g.beginPath(); g.rect(0, h - ch, w, ch); g.clip();
    g.fillStyle = '#f2b705'; g.fillRect(0, h - ch, w, ch); g.fillStyle = '#121212';
    for (let x = -ch; x < w + ch; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + ch / 2, h - ch); g.lineTo(x + ch / 2, h - ch); g.closePath(); g.fill(); }
    g.restore();
    g.fillStyle = '#0b1430'; g.fillRect(70, 150, 372, 150); g.strokeStyle = '#f2b705'; g.lineWidth = 6; g.strokeRect(70, 150, 372, 150);
    g.fillStyle = '#f4f4f0'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText('WARNING', 256, 196);
    g.font = '22px Arial'; g.fillText('Cash in this vehicle is protected', 256, 234); g.fillText('by dye and smoke. No cash is', 256, 260); g.fillText('carried overnight.', 256, 286);
    shield(g, 256, 70, 46);
  });
  // the strongbox's cash cassette label and a band of notes
  const label = canvas(128, 64, (g) => { g.fillStyle = '#f2b705'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#111'; g.font = 'bold 22px Arial'; g.fillText('£20 · 2,000', 8, 28); g.font = '16px Arial'; g.fillText('SEALED', 8, 52); });
  TEX = { side, rear, label };
  return TEX;
}

// ---------------------------------------------------------------- one van's parts
export function buildParts(paint = 0x3b4048) {
  const T = textures(), grp = new THREE.Group(); grp.matrixAutoUpdate = false;
  const M = (c, o = {}) => new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.55, metalness: 0.2, ...o });
  const mat = {
    body: M(paint, { roughness: 0.36, metalness: 0.6 }), steel: M(0x6d737a, { roughness: 0.32, metalness: 0.85 }), dark: M(0x15171a, { roughness: 0.7 }),
    navy: M(0x0b1638, { roughness: 0.34, metalness: 0.45 }), yellow: M(0xf2b705, { roughness: 0.4, metalness: 0.1, emissive: 0x3a2a00, emissiveIntensity: 0.15 }),
    chrome: M(0xcfd3d8, { roughness: 0.15, metalness: 1 }), glass: M(0x0b1016, { roughness: 0.05, metalness: 0.4 }),
    lining: M(0x484c52, { roughness: 0.5, metalness: 0.6, side: THREE.BackSide }), rack: M(0x8a9097, { roughness: 0.4, metalness: 0.8 }),
    cassette: M(0x55606b, { roughness: 0.45, metalness: 0.5 }), bag: M(0xdedbd2, { roughness: 0.9 }), seal: M(0x1f4fbf, { roughness: 0.5 }),
    notes: M(0x8e6aa8, { roughness: 0.8 }), rubber: M(0x0c0c0d, { roughness: 0.9 }),
    tail: new THREE.MeshStandardNodeMaterial({ color: 0x3a0303, emissive: 0xff1a0a, emissiveIntensity: 0.25, roughness: 0.3 }),
    beacon: new THREE.MeshStandardNodeMaterial({ color: 0x6b3d00, emissive: 0xffa000, emissiveIntensity: 0, roughness: 0.2, transparent: true, opacity: 0.92 }),
    lamp: new THREE.MeshBasicNodeMaterial({ color: 0xfff4dc }),
    cabGlass: M(0x0d141b, { roughness: 0.05, metalness: 0.7, side: THREE.DoubleSide }),
    side: new THREE.MeshStandardNodeMaterial({ map: T.side, transparent: true, roughness: 0.45, metalness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    rear: new THREE.MeshStandardNodeMaterial({ map: T.rear, transparent: true, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    label: new THREE.MeshStandardNodeMaterial({ map: T.label, roughness: 0.6 }),
  };
  const box = (parent, m, w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  const cyl = (parent, m, r, h, x, y, z, ax = 'y', seg = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); o.position.set(x, y, z); if (ax === 'x') o.rotation.z = Math.PI / 2; if (ax === 'z') o.rotation.x = Math.PI / 2; parent.add(o); return o; };
  const { xr, xf, y0: by0, y1: by1, hw: bhw } = BOX, bL = xf - xr, bx = (xf + xr) / 2, bH = by1 - by0, by = (by0 + by1) / 2;
  const X = DOOR.x, hw = DOOR.hw, y0 = DOOR.y0, y1 = DOOR.y1, H = y1 - y0, ym = (y0 + y1) / 2;
  // ---- the strongbox body: sides, roof and front in heavy plate (the back is the door frame, below)
  for (const s of [-1, 1]) {
    box(grp, mat.body, bL, bH, 0.06, bx, by, s * (bhw - 0.03));
    // ribs down the sides, rivet lines along the top and bottom
    for (let x = xf - 0.25; x > xr + 0.3; x -= 0.62) box(grp, mat.body, 0.07, bH - 0.08, 0.03, x, by, s * (bhw + 0.012));
    for (const y of [by0 + 0.12, by1 - 0.1]) box(grp, mat.steel, bL - 0.1, 0.025, 0.02, bx, y, s * (bhw + 0.02));
    // the navy band and its yellow edges, the name on it
    box(grp, mat.navy, bL - 0.04, 0.78, 0.012, bx, by0 + 1.02, s * (bhw + 0.03));
    for (const y of [by0 + 0.6, by0 + 1.44]) box(grp, mat.yellow, bL - 0.04, 0.06, 0.016, bx, y, s * (bhw + 0.032));
    const d = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.78), mat.side); d.position.set(bx + 0.1, by0 + 1.02, s * (bhw + 0.04)); if (s < 0) d.rotation.y = Math.PI; grp.add(d);
    // gun ports: steel rings with armoured glass, two a side
    for (const x of [xf - 0.55, xr + 0.75]) { cyl(grp, mat.steel, 0.12, 0.05, x, by0 + 1.62, s * (bhw + 0.02), 'z', 18); cyl(grp, mat.glass, 0.085, 0.06, x, by0 + 1.62, s * (bhw + 0.03), 'z', 18); }
    // the side guards between the axles, the sub-frame's outriggers
    box(grp, mat.steel, 2.0, 0.05, 0.03, -0.25, 0.62, s * (bhw - 0.08)); box(grp, mat.steel, 2.0, 0.05, 0.03, -0.25, 0.82, s * (bhw - 0.08));
    for (const x of [-1.2, 0.7]) box(grp, mat.dark, 0.06, 0.24, 0.03, x, 0.72, s * (bhw - 0.08));
  }
  box(grp, mat.body, bL + 0.04, 0.07, bhw * 2 + 0.04, bx, by1 + 0.03, 0);                 // the roof
  box(grp, mat.body, 0.07, bH, bhw * 2, xf - 0.035, by, 0);                                 // the bulkhead behind the cab
  box(grp, mat.dark, bL, 0.12, bhw * 2 - 0.12, bx, by0 - 0.04, 0);                          // the floor pan
  for (const s of [-1, 1]) box(grp, mat.dark, bL, 0.16, 0.12, bx, by0 - 0.17, s * 0.45);     // sub-frame rails
  for (let x = xf - 0.4; x > xr; x -= 0.8) box(grp, mat.dark, 0.08, 0.1, bhw * 2 - 0.2, x, by0 - 0.11, 0);
  // the roof's edge trim and a wind deflector over the cab
  for (const s of [-1, 1]) box(grp, mat.steel, bL + 0.06, 0.04, 0.04, bx, by1 + 0.06, s * (bhw + 0.01));
  // ---- the back: the frame round the doorway, the step bumper
  const fw = bhw - hw;
  for (const s of [-1, 1]) box(grp, mat.body, 0.09, bH, fw, X + 0.045, by, s * (hw + fw / 2));
  box(grp, mat.body, 0.09, by1 - y1, bhw * 2, X + 0.045, (y1 + by1) / 2, 0);
  box(grp, mat.body, 0.09, y0 - by0 + 0.05, bhw * 2, X + 0.045, (y0 + by0) / 2 - 0.02, 0);
  box(grp, mat.rubber, 0.32, 0.18, bhw * 2 - 0.1, X - 0.08, 0.62, 0); box(grp, mat.steel, 0.26, 0.03, 1.4, X - 0.12, 0.725, 0);
  for (const s of [-1, 1]) box(grp, mat.yellow, 0.02, 0.06, fw * 0.9, X - 0.002, by1 - 0.12, s * (hw + fw / 2));
  // tail lamps up the posts, the high brake light
  const tails = [];
  for (const s of [-1, 1]) tails.push(box(grp, mat.tail, 0.05, 0.5, 0.12, X - 0.02, by0 + 0.2, s * (hw + fw / 2)));
  tails.push(box(grp, mat.tail, 0.04, 0.06, 0.5, X - 0.01, y1 + 0.1, 0));
  // the doors, on their hinges at the outer edges, opening outwards and round to the sides
  const doors = [];
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group(); hinge.position.set(X - 0.02, ym, s * hw); grp.add(hinge);
    const leaf = new THREE.Group(); leaf.position.set(0, 0, -s * hw / 2); hinge.add(leaf);
    box(leaf, mat.body, 0.07, H, hw - 0.012, 0, 0, s * 0.006);
    // (the decal across both leaves: each takes its half of the picture)
    const dg = new THREE.PlaneGeometry(hw, H * 0.82), uv = dg.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, s < 0 ? uv.getX(k) * 0.5 : 0.5 + uv.getX(k) * 0.5);
    const dec = new THREE.Mesh(dg, mat.rear); dec.rotation.y = -Math.PI / 2; dec.position.set(-0.037, -H * 0.09, 0); leaf.add(dec);
    // the armoured porthole, the locking bar and handle, the hinge knuckles
    cyl(leaf, mat.steel, 0.1, 0.03, -0.04, H * 0.3, 0, 'x', 18); cyl(leaf, mat.glass, 0.075, 0.035, -0.045, H * 0.3, 0, 'x', 18);
    box(leaf, mat.chrome, 0.03, H * 0.9, 0.035, -0.05, 0, -s * (hw / 2 - 0.08));
    box(leaf, mat.chrome, 0.05, 0.04, 0.16, -0.07, -0.05, -s * (hw / 2 - 0.16));
    for (const k of [-0.4, 0, 0.4]) cyl(hinge, mat.steel, 0.022, 0.12, -0.03, k * H, 0, 'y', 8);
    hinge.userData.s = s; doors.push(hinge);
  }
  // the strongbox behind them: the lining (seen from inside), racks, cassettes, bags, the roof light
  const hold = new THREE.Group(); hold.visible = false; grp.add(hold);
  const depth = 2.6, cx = X + depth / 2 + 0.02;
  const lining = new THREE.Mesh(new THREE.BoxGeometry(depth, H + 0.04, hw * 2 + 0.04), mat.lining); lining.position.set(cx, ym, 0); hold.add(lining);
  box(hold, mat.steel, depth, 0.03, hw * 2, cx, y0 + 0.02, 0);
  const rackY = [y0 + 0.45, y0 + 0.95];
  for (const s of [-1, 1]) for (const y of rackY) box(hold, mat.rack, depth - 0.2, 0.03, 0.42, cx + 0.05, y, s * (hw - 0.22));
  for (const s of [-1, 1]) for (const y of rackY) for (let i = 0; i < 4; i++) {
    const c = box(hold, mat.cassette, 0.4, 0.2, 0.34, X + 0.45 + i * 0.48, y + 0.115, s * (hw - 0.22));
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), mat.label); l.rotation.y = -Math.PI / 2; l.position.set(-0.201, 0.02, 0); c.add(l);
  }
  // the sealed bags on the floor between the racks (taken one by one)
  const bags = [];
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Group(), r = 0.17 + (i % 3) * 0.015;
    const sack = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), mat.bag); sack.scale.set(1, 1.25, 0.9); sack.position.y = r * 1.2; b.add(sack);
    const neck = cyl(b, mat.bag, 0.05, 0.12, 0, r * 2.45, 0, 'y', 8); void neck;
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.02), mat.seal); tag.position.set(-0.04, r * 2.4, 0); b.add(tag);
    b.position.set(X + 0.4 + (i >> 1) * 0.45, y0 + 0.04, ((i & 1) ? 0.2 : -0.2) + (i % 3 - 1) * 0.03); b.rotation.y = i * 1.3;
    hold.add(b); bags.push(b);
  }
  // a stack of loose notes, burst from a bag
  box(hold, mat.notes, 0.16, 0.05, 0.08, X + 0.3, y0 + 0.07, 0.05);
  const light = box(hold, mat.lamp, 1.2, 0.02, 0.1, cx, y1 - 0.02, 0);
  const lamp = new THREE.PointLight(0xfff0d0, 0, 4.5, 1.6); lamp.position.set(X + 0.6, y1 - 0.25, 0); hold.add(lamp);
  void light;
  // the roof: the beacon at the front of the box, the tracker's dome, a vent
  cyl(grp, mat.dark, 0.13, 0.06, xf - 0.3, by1 + 0.09, 0, 'y', 16);
  const beacon = cyl(grp, mat.beacon, 0.1, 0.16, xf - 0.3, by1 + 0.2, 0, 'y', 16);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat.dark); dome.position.set(xr + 0.6, by1 + 0.06, 0.5); grp.add(dome);
  box(grp, mat.steel, 0.6, 0.07, 0.6, bx, by1 + 0.1, -0.3);
  // the cab's glass (the Canter came without any): thick tinted armoured glass in the door and quarter windows and the
  // windscreen, set just inside the window rubbers (measured off the model's frames, tools/vehicles/bake-trucks.sh)
  const sideGlass = new THREE.Shape([new THREE.Vector2(1.46, 1.68), new THREE.Vector2(2.74, 1.68), new THREE.Vector2(2.56, 2.23), new THREE.Vector2(1.46, 2.23)]);
  for (const s of [-1, 1]) { const g = new THREE.Mesh(new THREE.ShapeGeometry(sideGlass), mat.cabGlass); g.position.z = s * 0.985; grp.add(g); }
  // (the windscreen leans back: turned to face forward, then tipped up about the truck's cross axis)
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.74, Math.hypot(0.57, 0.25)), mat.cabGlass); ws.rotation.set(0, Math.PI / 2, Math.atan2(0.25, 0.57), 'ZYX'); ws.position.set(2.56, 1.965, 0); grp.add(ws);
  // the front: a steel bull bar across the cab's bumper
  const fx = 3.3;
  for (const s of [-1, 1]) cyl(grp, mat.steel, 0.04, 0.6, fx, 0.75, s * 0.7, 'y', 10);
  cyl(grp, mat.steel, 0.04, 1.6, fx, 1.02, 0, 'z', 10); cyl(grp, mat.steel, 0.04, 1.6, fx, 0.56, 0, 'z', 10);
  for (const s of [-1, 1]) box(grp, mat.steel, 0.22, 0.06, 0.06, fx - 0.11, 0.7, s * 0.7);
  grp.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  return { grp, doors, hold, bags, tails, beacon, lamp, mat };
}
