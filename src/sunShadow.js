// Two-level sun shadows (v1.0, the graphics lab's 'cascades'): the sun's shadow map as it was (a sharp box a few
// dozen metres round you, snapped to its texels, redrawn on the preset's cadence) plus a second map three times as
// wide, at the same size, redrawn only every several frames (or as soon as the sun steps or you've moved a texel).
// Before, past the near box there was no sun shadow at all: buildings and trees a street away stood in full sun.
// Now the near box fades into the far one over its last few metres, and the far one reaches the end of the street.
//
// The shader takes one shadow lookup everywhere (in the fade between them, a dither of the two),
// as it did before; the far map's draws are spread over the frames it's not redrawn in.
// It replaces the sun's own shadow node (light.shadow.shadowNode), as three's CSMShadowNode does, but the levels
// are fixed boxes round the focus point (not slices of the camera's view): they snap and cache like the old map.
//
// (v1.7.5) Cached static shadows, the moving ones on their own: what moves (cars, riders, people: on DYN_LAYER, and only
// there) is kept out of both maps above, and drawn every frame into a third, small-in-draws map of its own, half as wide
// again as the near box; a pixel takes the darker of the two. The buildings, trees and ground then only need drawing when
// the box steps (on the preset's cadence, driving or not): before, while you drove, the whole near box was drawn every
// frame just so your own car's shadow didn't trail behind it. (Three's shadow pass takes the camera's layers when the
// shadow camera's are just layer 0: the static maps' cameras carry a spare layer bit so they keep layer 0 alone.)
import { Object3D, ShadowBaseNode, Vector3 } from 'three/webgpu';
import { vec2, vec4, float, uniform, abs, max, min, smoothstep, fract, dot, Fn, If, shadow, positionWorld, screenCoordinate } from 'three/tsl';

export const DYN_LAYER = 4;
const STATIC_MASK = 1 | (1 << 30);
// put an object and everything under it on the moving layer (drawn by the main camera, which has it, and the moving map)
export function markDynamic(o) { o.traverse(n => n.layers.set(DYN_LAYER)); return o; }

class LevelLight extends Object3D {
  constructor() { super(); this.target = new Object3D(); this.castShadow = true; }
}

export class TwoLevelShadowNode extends ShadowBaseNode {
  static get type() { return 'TwoLevelShadowNode'; }
  // light: the sun; nearExtent / farExtent: half-widths (m); farSize: the far map's size (texels)
  // dyn: { size } for the moving map (texels), or null for none (everything in the two maps, as before)
  constructor(light, { nearExtent, farExtent, farSize, dyn = null }) {
    super(light);
    this.extents = [nearExtent, farExtent];
    if (dyn) this.extents.push(nearExtent * 1.5);
    this.dyn = !!dyn;
    this.levels = this.extents.map((E, i) => {
      const L = new LevelLight(), s = light.shadow.clone();
      s.autoUpdate = false; s.needsUpdate = true;
      if (i === 1) {
        s.mapSize.set(farSize, farSize);
        s.normalBias = Math.max(0.05, (2 * E / farSize) * 0.9); s.bias = light.shadow.bias * 1.5;
      }
      if (i === 2) { s.mapSize.set(dyn.size, dyn.size); s.normalBias = Math.max(0.05, (2 * E / dyn.size) * 0.9); }
      const c = s.camera; c.left = -E; c.right = E; c.top = E; c.bottom = -E; c.updateProjectionMatrix();
      if (dyn) c.layers.mask = i === 2 ? 1 << DYN_LAYER : STATIC_MASK;
      L.shadow = s; return L;
    });
    this.nodes = this.levels.map(L => shadow(L, L.shadow));
    // the near box in the light's frame, for the fade: its centre and two axes
    this.uC = uniform(new Vector3()); this.uX = uniform(new Vector3(1, 0, 0)); this.uY = uniform(new Vector3(0, 0, 1));
  }
  // the level lights live next to the sun in the scene (their shadow cameras follow their own transforms)
  attach(parent) { for (const L of this.levels) parent.add(L, L.target); }
  // place level i: centre c (snapped by the caller), light direction d (towards the sun)
  place(i, c, d) {
    const L = this.levels[i];
    L.position.copy(c).addScaledVector(d, 300); L.target.position.copy(c);
    L.updateMatrixWorld(); L.target.updateMatrixWorld();
    L.shadow.needsUpdate = true;
  }
  setIntensity(v) { for (const L of this.levels) L.shadow.intensity = v; }
  // (v1.2.8) nothing to do before a render: each level's own shadow node draws its map. ShadowBaseNode asks for this
  // every render and its own version is abstract, so without it three.js logged 'Abstract function.' every time
  // (half a millisecond a frame, on the phone more)
  updateBefore() { }
  setup(builder) {
    const [near, far] = this.nodes, E = float(this.extents[0]), uC = this.uC, uX = this.uX, uY = this.uY;
    return Fn((b) => {
      this.setupShadowPosition(b);
      const rel = positionWorld.sub(uC);
      const m = max(abs(rel.dot(uX)), abs(rel.dot(uY))).div(E);
      const fade = smoothstep(0.8, 0.96, m).toVar();
      // (v1.1.1) one map or the other, never both: across the fade each pixel takes the far map with the fade's
      // probability (interleaved gradient noise on the screen), so the two blend as a fine dither. Blending both
      // lookups in one pixel came out dark (the second map's lookup spoiled the first's), a dark square ring round
      // you wherever you went, and the whole near box dark wherever both were read
      const n = fract(float(52.9829189).mul(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715)))));
      const ret = vec4(1, 1, 1, 1).toVar('shadowValue');
      If(fade.greaterThan(n), () => { ret.assign(far); }).Else(() => { ret.assign(near); });
      // the moving things' map over it: the darker of the two (a car's shadow over a wall's isn't twice as dark)
      return this.dyn ? min(ret, this.nodes[2]) : ret;
    })();
  }
  dispose() { for (const L of this.levels) { L.parent?.remove(L, L.target); L.shadow.dispose?.(); } super.dispose(); }
}
