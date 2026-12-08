// Vehicles drawn from a supplied model as it is (v0.93): the farm's backhoe loader (www/props/backhoe.glb, converted
// by tools/props/convert_blender.py). vehicles.js drives and lights nothing on them; it hands over the body's pose
// (the sprung matrix in the car frame, +X forward) and this places a clone of the model there. The model faces +Z,
// so it's turned a quarter round to face +X. Clones are kept per vehicle and hidden when one isn't drawn in a frame.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KartRenderer } from './kartModel.js';

export const PROP_FILES = { backhoe: 'props/backhoe.glb' };
// the model's glass, as the file names it (the supplied backhoe's windscreens are an opaque grey: shown as tinted glass,
// so you can see out of the cab)
export const PROP_GLASS = { backhoe: ['Material.001'] };

export class PropVehicles {
  constructor(scene) { this.karts = new KartRenderer(scene); this.scene = scene; this.src = new Map(); this.active = new Map(); this.f = 0; this._r = new THREE.Matrix4().makeRotationY(Math.PI / 2); }
  load(model) {
    if (!this.src.has(model)) {
      this.src.set(model, null);
      new GLTFLoader().load(PROP_FILES[model], g => {
        const glassNames = PROP_GLASS[model] || [];
        let glass = null;
        g.scene.traverse(n => {
          if (!n.isMesh) return;
          n.castShadow = true; n.receiveShadow = false; n.frustumCulled = false;
          const swap = m => glassNames.includes(m?.name) ? (glass ||= new THREE.MeshStandardNodeMaterial({ color: 0x8fa6b4, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false })) : m;
          n.material = Array.isArray(n.material) ? n.material.map(swap) : swap(n.material);
        });
        this.src.set(model, g.scene);
      }, undefined, e => console.warn('prop vehicle', model, e));
    }
    return this.src.get(model);
  }
  // every frame before the vehicles are drawn: last frame's clones that weren't placed go out of sight
  begin() { this.karts.begin(); for (const c of this.active.values()) if (c.f !== this.f) c.obj.visible = false; this.f++; }
  place(v, bodyM) {
    if (v.model === 'kart') return this.karts.place(v, bodyM);   // (v0.98: kartModel.js, each in its own livery)
    const def = PROP_FILES[v.model] && v.model, src = def && this.load(v.model); if (!src) return;
    const id = v.id || v.model;
    let c = this.active.get(id);
    if (!c) { const obj = src.clone(true); obj.matrixAutoUpdate = false; this.scene.add(obj); c = { obj, f: -1 }; this.active.set(id, c); }
    c.obj.matrix.multiplyMatrices(bodyM, this._r); c.obj.matrixWorldNeedsUpdate = true;
    c.obj.visible = true; c.f = this.f;
  }
  hide(v) { if (v.model === 'kart') return this.karts.hide(v); const c = this.active.get(v.id || v.model); if (c) c.obj.visible = false; }
  // a vehicle gone from the world for good
  drop(id) { this.karts.drop(id); const c = this.active.get(id); if (c) { this.scene.remove(c.obj); this.active.delete(id); } }
}
