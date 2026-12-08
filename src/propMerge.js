// (v1.4.9) A model's meshes (one node of a .glb, any number of primitives and plain-coloured materials) baked into one
// geometry with each material's colour in its vertices: drawn as one instanced mesh, one draw call however many there
// are (distantBoats.js, beachProps.js). The node's own placement in the file is dropped: it's at its own origin.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function bakeNode(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), parts = [], m = new THREE.Matrix4();
  root.traverse(n => {
    if (!n.isMesh) return;
    let g = n.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (g.index) g = g.toNonIndexed();   // (all alike, to merge)
    m.multiplyMatrices(inv, n.matrixWorld); g.applyMatrix4(m);
    const c = n.material?.color || new THREE.Color(1, 1, 1), cnt = g.attributes.position.count, col = new Float32Array(cnt * 3);
    for (let i = 0; i < cnt; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g);
  });
  if (!parts.length) return null;
  const g = mergeGeometries(parts, false); g.computeBoundingSphere();
  return g;
}

// the named nodes of a loaded .glb, each baked (name -> geometry)
export function bakeNamed(scene, names) {
  const out = {};
  for (const name of names) { const n = scene.getObjectByName(name); if (n) out[name] = bakeNode(n); }
  return out;
}
