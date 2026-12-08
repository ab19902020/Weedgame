// (v1.2.8) small fixes to three.js's per-draw work
import { Texture, Material } from 'three/webgpu';

// Every textured draw asks its texture to rebuild its UV transform (a sine, a cosine and a 3x3 matrix) from offset,
// repeat, rotation and centre, every frame, though none of the game's textures change those after they're made:
// about half a millisecond a frame on a desktop, more on a phone. Rebuilt now only when one of them has changed.
const updateMatrix = Texture.prototype.updateMatrix;
Texture.prototype.updateMatrix = function () {
  const o = this.offset, r = this.repeat, c = this.center, k = this._uvKey;
  if (k && k[0] === o.x && k[1] === o.y && k[2] === r.x && k[3] === r.y && k[4] === this.rotation && k[5] === c.x && k[6] === c.y && k[7] === this.matrix) return;
  updateMatrix.call(this);
  const K = this._uvKey ||= new Array(8);
  K[0] = o.x; K[1] = o.y; K[2] = r.x; K[3] = r.y; K[4] = this.rotation; K[5] = c.x; K[6] = c.y; K[7] = this.matrix;
};

// The sun's shadow pass draws every caster with one stand-in material, copying each caster's alphaTest onto it first.
// Crossing zero bumps a material's version, so as cut-out casters (leaves, signs, glass) and solid ones alternated,
// the next caster found the version changed and three.js rebuilt and compared its whole cache key (a long string, a
// walk over the material's nodes): ~70 KB of garbage and a fraction of a millisecond every frame, only to find it
// unchanged. Each caster's own shadow pipeline is made with its own alphaTest (the game never changes one after
// it's made), so the stand-in's version is left alone.
const alphaTest = Object.getOwnPropertyDescriptor(Material.prototype, 'alphaTest');
if (alphaTest?.set && alphaTest.get) Object.defineProperty(Material.prototype, 'alphaTest', {
  configurable: true, enumerable: alphaTest.enumerable, get: alphaTest.get,
  set(v) { if (this.isShadowPassMaterial === true) this._alphaTest = v; else alphaTest.set.call(this, v); },
});

// (v1.4.3) Every new render pipeline built in the background, not in the middle of a frame. three.js builds a pipeline
// the first frame something new is drawn with it, synchronously: a rocket into a car brings ~20 at once (debris, the
// wheels torn off, scorch marks, their shadows, the smoke sprites), and a phone's GPU driver can take seconds over
// them, the screen frozen or black, or the GPU process killed outright (the same thing v0.61.1 took out of the
// loading screen). Now each is asked for asynchronously (WebGPU createRenderPipelineAsync; WebGL with
// KHR_parallel_shader_compile where the browser has it) and what needs it isn't drawn until it's ready, a frame or a
// few later; three.js already skips a draw whose pipeline is still building (Renderer._renderObjectDirect isReady).
// ?syncpipes=1 puts it back as it was.
export function asyncPipelines(renderer) {
  const P = renderer?._pipelines;
  if (!P || typeof P.getForRender !== 'function' || new URLSearchParams(location.search).get('syncpipes') === '1') return false;
  const pending = [];
  P.updateForRender = function (renderObject) { this.getForRender(renderObject, pending); pending.length = 0; };
  return true;
}
