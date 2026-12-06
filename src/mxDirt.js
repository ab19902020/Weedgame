// (v1.4.0) The motocross venues' dirt up close: each venue's track and floor share one tileable dirt texture
// (tools/racing/moto_blender.py), flat-shaded, so under a rider's camera the ruts and clods read as paint. Its
// surface is found from the texture itself when the venue loads (the darker the dirt, the lower: damp hollows,
// shadowed ruts; the pale flecks, stones standing proud) and given to the material as a normal map, so the sun
// catches every clod and stone as it does on the open world's ground. Tileable as the texture is (it wraps), at the
// texture's own size, once per venue; the texture's sampling is sharpened to the GPU's best for the low, raking view
// down a track.
import * as THREE from 'three/webgpu';

// a tileable height field (n x n, row-major) -> a tangent-space normal map (RGBA bytes, +Y up the texture's v):
// central differences that wrap round the edges, so the seams tile as the texture does
export function heightToNormal(H, n, strength = 2.5) {
  const out = new Uint8ClampedArray(n * n * 4);
  for (let y = 0; y < n; y++) {
    const yu = ((y - 1 + n) % n) * n, yd = ((y + 1) % n) * n, row = y * n;
    for (let x = 0; x < n; x++) {
      const xl = (x - 1 + n) % n, xr = (x + 1) % n;
      const dx = (H[row + xr] - H[row + xl]) * 0.5 * strength, dy = (H[yd + x] - H[yu + x]) * 0.5 * strength;
      const il = 1 / Math.hypot(dx, dy, 1), o = (row + x) * 4;
      out[o] = (-dx * il * 0.5 + 0.5) * 255; out[o + 1] = (dy * il * 0.5 + 0.5) * 255; out[o + 2] = (il * 0.5 + 0.5) * 255; out[o + 3] = 255;
    }
  }
  return out;
}

// the height of the dirt from its colour: luminance, spread to 0..1 over the texture's own range, and softened once
// (a 3x3 box, wrapping) so the noise of the JPEG doesn't read as grit
export function dirtHeight(rgba, n) {
  const L = new Float32Array(n * n); let lo = 1e9, hi = -1e9;
  for (let i = 0; i < n * n; i++) { const v = 0.2126 * rgba[i * 4] + 0.7152 * rgba[i * 4 + 1] + 0.0722 * rgba[i * 4 + 2]; L[i] = v; if (v < lo) lo = v; if (v > hi) hi = v; }
  const k = hi > lo ? 1 / (hi - lo) : 0, H = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += L[((y + j + n) % n) * n + (x + i + n) % n];
    H[y * n + x] = (s / 9 - lo) * k;
  }
  return H;
}

const made = new WeakMap();
// the normal map for a dirt texture (one per texture, however many materials share it)
export function dirtNormalMap(tex) {
  const img = tex?.image; if (!img || typeof document === 'undefined') return null;
  if (made.has(tex)) return made.get(tex);
  const n = Math.min(1024, img.width || 0); if (!n || n !== (img.height || 0)) return null;
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, n, n);
  const px = g.getImageData(0, 0, n, n);
  // (the bumps' strength per texel: the v1.6.1 textures are 1024 px over 6.4 m, the same texel as the 512 over 3.2 m
  // before them, so the same strength, not twice it)
  px.data.set(heightToNormal(dirtHeight(px.data, n), n, 4 * Math.min(1, n / 512)));
  g.putImageData(px, 0, 0);
  const nm = new THREE.CanvasTexture(c);
  nm.colorSpace = THREE.NoColorSpace; nm.wrapS = tex.wrapS; nm.wrapT = tex.wrapT; nm.flipY = tex.flipY;
  nm.anisotropy = tex.anisotropy; nm.generateMipmaps = true; nm.minFilter = THREE.LinearMipmapLinearFilter;
  made.set(tex, nm);
  return nm;
}

// the venue's dirt materials (the track and the arena floor, infield or paddock): the surface and the sharpest sampling
export function dressDirt(group, renderer) {
  const aniso = Math.min(16, renderer?.capabilities?.getMaxAnisotropy?.() || 16);
  group.traverse(o => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m?.map || m.userData.mxDirt) continue;
      m.userData.mxDirt = true;
      m.map.anisotropy = aniso; m.map.minFilter = THREE.LinearMipmapLinearFilter; m.map.needsUpdate = true;
      try {
        const nm = dirtNormalMap(m.map);
        if (nm) { nm.anisotropy = aniso; m.normalMap = nm; m.normalScale = new THREE.Vector2(1, m.map.flipY ? 1 : -1); m.needsUpdate = true; }
      } catch (e) { console.warn('mx dirt', e); }
    }
  });
}
