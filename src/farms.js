// Farm fields (v0.93): a working field outside each town, round bales of hay stacked by the gate and the farmer's
// backhoe loader parked in it (www/props/backhoe.glb, drawn by propVehicles.js, driven like any vehicle: slow and
// heavy). The backhoe's what you take to rip a cash machine out of a wall (streetAtms.js). One that's been taken
// comes back to its field a while later, once nobody's looking.
// The fields were found in the map's own land cover (tools/props/find_farms.mjs): the nearest big patch of farmland
// to the town with a road within 90 m. [name, field x, z, the road x, z]
import * as THREE from 'three/webgpu';

export const FARMS = [
  ['Woodley', -1106, -3488, -1154, -3468], ['Winnersh', -576, 982, -587, 931], ['Lower Earley', -3514, 1528, -3527, 1465],
  ['Wokingham', 2969, 3547, 2960, 3504], ['Hurst', 991, -2283, 1022, -2314], ['Sonning', -2818, -4327, -2775, -4369],
  ['Arborfield', -2880, 4339, -2796, 4339], ['Whitley Wood', -6261, 2436, -6249, 2394],
];
const RESPAWN = 8 * 60;   // s after it's gone (and you're not near) before the farm has its backhoe again

export class Farms {
  constructor(G) {
    this.G = G; this.group = new THREE.Group(); this.group.name = 'farms'; G.scene.add(this.group);
    this.farms = FARMS.map(([name, x, z, rx, rz], i) => ({ name, x, z, rx, rz, id: 'farm:backhoe:' + i, heading: Math.atan2(rz - z, rx - x), built: false, goneAt: null }));
    const baleGeo = new THREE.CylinderGeometry(0.75, 0.75, 1.2, 14).rotateZ(Math.PI / 2);
    const baleMat = new THREE.MeshStandardNodeMaterial({ color: 0xc9a85a, roughness: 0.95 });
    const wrapMat = new THREE.MeshStandardNodeMaterial({ color: 0x1c1c1c, roughness: 0.45 });   // (some bales in black silage wrap)
    this.bales = new THREE.InstancedMesh(baleGeo, baleMat, FARMS.length * 6); this.bales.count = 0; this.bales.castShadow = true;
    this.wrapped = new THREE.InstancedMesh(baleGeo, wrapMat, FARMS.length * 3); this.wrapped.count = 0; this.wrapped.castShadow = true;
    this.group.add(this.bales, this.wrapped);
    this._m = new THREE.Matrix4();
  }
  nearest(x, z) { let b = null, bd = 1e9; for (const f of this.farms) { const d = Math.hypot(f.x - x, f.z - z); if (d < bd) { bd = d; b = f; } } return { farm: b, d: bd }; }
  // the bales and the backhoe, once the ground under the field has loaded
  build(f) {
    const G = this.G, y = G.tiles.ground(f.x, f.z); if (y == null) return false;
    const h = f.heading, fx = Math.cos(h), fz = Math.sin(h), sx = -fz, sz = fx;
    for (let k = 0; k < 6; k++) {   // a row of six by the track, two high at the end
      const u = 9 + (k % 4) * 1.3, w = 6, top = k >= 4, x = f.x + fx * (u - (top ? 3.3 : 0)) + sx * w, z = f.z + fz * (u - (top ? 3.3 : 0)) + sz * w, gy = G.tiles.ground(x, z) ?? y;
      this._m.makeRotationY(-h).setPosition(x, gy + 0.75 + (top ? 1.45 : 0), z); this.bales.setMatrixAt(this.bales.count++, this._m);
    }
    for (let k = 0; k < 3; k++) { const x = f.x - fx * 8 + sx * (k * 1.6 - 1.6), z = f.z - fz * 8 + sz * (k * 1.6 - 1.6), gy = G.tiles.ground(x, z) ?? y; this._m.makeRotationY(-h + Math.PI / 2).setPosition(x, gy + 0.75, z); this.wrapped.setMatrixAt(this.wrapped.count++, this._m); }
    this.bales.instanceMatrix.needsUpdate = this.wrapped.instanceMatrix.needsUpdate = true;
    f.built = true; this.spawn(f);
    return true;
  }
  spawn(f) {
    const G = this.G; if (G.traffic.byId.has(f.id)) return;
    const y = G.tiles.ground(f.x, f.z); if (y == null) return;
    G.traffic.add({ id: f.id, kind: 'parked', model: 'backhoe', paint: 0xe8c23a, x: f.x, y, z: f.z, heading: f.heading, parked: true, free: true, owner: 'Farmer', farm: f.name });
    f.goneAt = null;
  }
  update(dt) {
    const G = this.G, me = G.brothers?.me; if (!me) return;
    for (const f of this.farms) {
      const d = Math.hypot(f.x - me.x, f.z - me.z);
      if (!f.built) { if (d < 600) this.build(f); continue; }
      // its backhoe: still in the field, or taken (by Cal, or written off); back after a while, out of sight
      const v = G.traffic.byId.get(f.id), home = v && Math.hypot(v.x - f.x, v.z - f.z) < 25;
      if (!home) { f.goneAt ??= G.time; if (G.time - f.goneAt > RESPAWN && d > 250 && (!v || (!v.player && Math.hypot(v.x - me.x, v.z - me.z) > 250))) { if (v) G.traffic.remove(v); this.spawn(f); } }
      else f.goneAt = null;
    }
  }
}
