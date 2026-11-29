// Shader warm-up for everything that isn't on screen yet. Called once by app.js warmup(), behind the loading
// screen, after the world around you has streamed in. Building a material's shader (and its GPU pipeline) the
// first time it is drawn costs anything from tens to hundreds of milliseconds on a phone: the first rain shower,
// the first lightning bolt, the first race gate or drone took a visible stall. Here every hidden object in the
// scene is shown, unculled, for the warm-up frame, and the effects that are only built on demand (the race line
// and gates, a drone, drone-race gates) are built now, so all of their shaders are compiled before you play.
//   const undo = prewarm(G); const p = renderer.compileAsync(scene, camera); undo.restore(); await p; undo();
// (no frame is drawn with it all showing: drawing it built every pipeline at once, synchronously, and on WebGPU that
// held the GPU process long enough for it to be killed, the device lost and the game dropped to WebGL2: v0.60)
import * as THREE from 'three/webgpu';
import { buildDroneModel } from './droneModel.js';
import { warmDroneGates } from './droneRace.js';

export function prewarm(G) {
  const undo = [], c = G.camera.position;
  const set = (o, k, v) => { const was = o[k]; if (was === v) return; o[k] = v; undo.push(() => { if (o[k] === v) o[k] = was; }); };
  const below = new THREE.Vector3(c.x, c.y - 40, c.z);
  // ---- effects built on demand
  const extra = new THREE.Group(); extra.position.copy(below); G.scene.add(extra);
  const later = [];
  try {
    const fx = G.racing?.fx;
    if (fx) {
      fx.build();
      // a little straight race under the camera: the next / finish gates, a start and an 'after' gate, the burst
      const R = { n: 3, loop: false, X: [c.x - 12, c.x, c.x + 12], Y: [below.y, below.y, below.y], Z: [c.z, c.z, c.z], HW: [4, 4, 4] };
      fx.gates[0].set(R, 1, 'next', null, below.y); fx.gates[1].set(R, 1, 'finish', 'FINISH', below.y);
      const RG = fx.gates[0].constructor, tmp = ['start', 'after'].map(k => { const g = new RG(G.scene); g.set(R, 1, k, k === 'start' ? 'START' : null, below.y); return g; });
      fx.burst?.fire(below.x, below.y, below.z, 6, false);
      if (fx.line) set(fx.line, 'count', Math.max(1, fx.line.count));
      later.push(() => { fx.gates.forEach(g => g.hide()); tmp.forEach(g => g.dispose(G.scene)); if (fx.burst?.mesh) fx.burst.mesh.visible = false; });
    }
  } catch (e) { console.warn('prewarm race', e); }
  try { const d = buildDroneModel({ leds: true }); extra.add(d); } catch (e) { console.warn('prewarm drone', e); }
  try { later.push(warmDroneGates(G.scene, below.clone().add(new THREE.Vector3(0, 0, 30)))); } catch (e) { console.warn('prewarm drone gates', e); }
  // ---- everything hidden in the scene: shown, and drawn wherever it is, for the warm-up frame
  G.scene.traverse(o => {
    const drawable = o.isMesh || o.isPoints || o.isLine || o.isSprite;
    if (drawable && !o.isSprite) {
      const pos = o.geometry?.attributes?.position;
      if (!pos || !pos.count) { set(o, 'visible', false); return; }     // (nothing to draw: leave it be)
    }
    if (!o.visible) set(o, 'visible', true);
    if (drawable) {
      if (o.frustumCulled) set(o, 'frustumCulled', false);
      if (o.isInstancedMesh && o.count === 0) set(o, 'count', 1);
      const g = o.geometry;
      if (g?.isInstancedBufferGeometry && g.instanceCount === 0) set(g, 'instanceCount', 1);
    }
  });
  // restore(): every hidden object back as it was (call it as soon as compileAsync has taken its list); the returned
  // function does that and then takes down what was built for the warm-up (once the shaders are built: compileAsync
  // still reads those objects' geometry as it works through its list)
  const restore = () => { for (let i = undo.length - 1; i >= 0; i--) undo[i](); undo.length = 0; };
  const done = () => {
    restore();
    for (const f of later.splice(0)) { try { f(); } catch (e) { console.warn('prewarm undo', e); } }
    if (extra.parent) { G.scene.remove(extra); extra.traverse(o => o.geometry?.dispose()); }
  };
  done.restore = restore;
  return done;
}
