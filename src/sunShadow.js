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
import { Object3D, ShadowBaseNode, Vector3 } from 'three/webgpu';
import { vec2, vec4, float, uniform, abs, max, smoothstep, fract, dot, Fn, If, shadow, positionWorld, screenCoordinate } from 'three/tsl';

class LevelLight extends Object3D {
  constructor() { super(); this.target = new Object3D(); this.castShadow = true; }
}

export class TwoLevelShadowNode extends ShadowBaseNode {
  static get type() { return 'TwoLevelShadowNode'; }
  // light: the sun; nearExtent / farExtent: half-widths (m); farSize: the far map's size (texels)
  constructor(light, { nearExtent, farExtent, farSize }) {
    super(light);
    this.extents = [nearExtent, farExtent];
    this.levels = [0, 1].map(i => {
      const L = new LevelLight(), s = light.shadow.clone(), E = this.extents[i];
      s.autoUpdate = false; s.needsUpdate = true;
      if (i === 1) {
        s.mapSize.set(farSize, farSize);
        s.normalBias = Math.max(0.05, (2 * E / farSize) * 0.9); s.bias = light.shadow.bias * 1.5;
      }
      const c = s.camera; c.left = -E; c.right = E; c.top = E; c.bottom = -E; c.updateProjectionMatrix();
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
      return ret;
    })();
  }
  dispose() { for (const L of this.levels) { L.parent?.remove(L, L.target); L.shadow.dispose?.(); } super.dispose(); }
}
