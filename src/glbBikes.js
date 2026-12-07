// (v1.1.4) The dirt bikes' own models: five Meshy text-to-3D bikes (tools/props/meshy_game.py: decimated, textures
// shrunk, the tyres and rims split off to spin). A dirt bike (vehicles.js 'dirtbike') with a skin is drawn from its
// model up close and from the instanced stand-in beyond that; the physics, the sound and the rider are the dirt bike's.
// (v1.5.4: and the police motorbike, a skin for the road motorcycle.)
// Each model faces +Z on y = 0 (the game's +X is forward: turned a quarter round); wheel_f and wheel_r sit at their
// axles and turn about X; the front one steers.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// the five, and the paint the far stand-in and the map get for each
export const BIKE_SKINS = {
  mx_orange: { file: 'props/bikes/mx_orange.glb', paint: 0xe0601c, name: 'orange motocross' },
  mx_green: { file: 'props/bikes/mx_green.glb', paint: 0x4fc12a, name: 'green enduro' },
  mx_redwhite: { file: 'props/bikes/mx_redwhite.glb', paint: 0xd8262a, name: 'red and white motocross' },
  mx_scrambler: { file: 'props/bikes/mx_scrambler.glb', paint: 0x2f6f9a, name: 'blue scrambler' },
  mx_yellow: { file: 'props/bikes/mx_yellow.glb', paint: 0xe2c21c, name: 'black and yellow trail bike' },
  // (v1.6.8) the user's Meshy bikes (tools/props/meshy_game.py bike): a blue #77 motocross bike, and two road
  // sports bikes that traffic's motorcycles ride (road: a road motorcycle's skin)
  mx_blue77: { file: 'props/bikes/mx_blue77.glb', paint: 0x1f3f9a, name: 'blue #77 motocross' },
  cbr600: { file: 'props/bikes/cbr600.glb', paint: 0xc8141c, name: 'red sports bike', road: true, traffic: true },
  superbike: { file: 'props/bikes/superbike.glb', paint: 0xeef0f2, name: 'white superbike', road: true, traffic: true },
  // (v1.5.4) the police motorbike, a big tourer in white with blue and yellow battenberg panels: a road motorcycle's skin
  // (vehicles.js 'motorcycle'), parked at the police stations; road: never handed out to traffic's dirt bikes
  police_bike: { file: 'props/bikes/police_bike.glb', paint: 0xeef0f2, name: 'police motorbike', road: true },
};
export const SKIN_LIST = Object.keys(BIKE_SKINS).filter(k => !BIKE_SKINS[k].road);
export const ROAD_SKINS = Object.keys(BIKE_SKINS).filter(k => BIKE_SKINS[k].traffic);
// a skin for a bike that hasn't got one (traffic): from its id, so it keeps it
export function skinFor(id, road = false) { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) | 0; const L = road ? ROAD_SKINS : SKIN_LIST; return L[Math.abs(h) % L.length]; }

export class GlbBikes {
  constructor(scene) { this.scene = scene; this.src = new Map(); this.active = new Map(); this.f = 0; this._r = new THREE.Matrix4().makeRotationY(Math.PI / 2); }
  load(skin) {
    if (!this.src.has(skin)) {
      this.src.set(skin, null);
      new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(BIKE_SKINS[skin].file, g => {
        g.scene.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; n.frustumCulled = false; } });
        this.src.set(skin, g.scene);
      }, undefined, e => console.warn('bike model', skin, e));
    }
    return this.src.get(skin);
  }
  begin() { for (const [id, c] of this.active) { if (c.f !== this.f) c.obj.visible = false; if (this.f - c.f > 600) this.drop(id); } this.f++; }   // (traffic's bikes come and go)
  // the body's matrix (the sprung pose in the car frame, +X forward, leant into the turn); false until it has loaded
  place(v, bodyM) {
    const src = BIKE_SKINS[v.skin] && this.load(v.skin); if (!src) return false;
    let c = this.active.get(v.id);
    if (!c || c.skin !== v.skin) {
      if (c) this.scene.remove(c.obj);
      const obj = src.clone(true); obj.matrixAutoUpdate = false; this.scene.add(obj);
      c = { obj, skin: v.skin, f: -1, wf: obj.getObjectByName('wheel_f'), wr: obj.getObjectByName('wheel_r') };
      if (c.wf) c.wf.rotation.order = 'YXZ';
      this.active.set(v.id, c);
    }
    const spin = v.spin || 0, steer = v.player ? (v.steer || 0) : (v.steerVis || 0);
    if (c.wf) { c.wf.rotation.set(spin, -steer, 0); c.wf.updateMatrix(); }
    if (c.wr) { c.wr.rotation.x = spin; c.wr.updateMatrix(); }
    c.obj.matrix.multiplyMatrices(bodyM, this._r); c.obj.matrixWorldNeedsUpdate = true;
    c.obj.visible = true; c.f = this.f;
    return true;
  }
  hide(v) { const c = this.active.get(v.id); if (c) c.obj.visible = false; }
  drop(id) { const c = this.active.get(id); if (c) { this.scene.remove(c.obj); this.active.delete(id); } }
}
