// (v1.2.8) small fixes to three.js's per-draw work
import { Texture } from 'three/webgpu';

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
