// Hero speaking head motion (v0.70): the cow-head mask from v0.60 has been removed so the playable character
// always keeps his real human head in Chapter 1 and free roam. When Dez speaks a voiced line, this gently nods
// the rigged character's head bone in time with the lip-sync track.
export function makeCowHead() { return null; }

export class CowHead {
  constructor(scene) { this.scene = scene; this.g = null; this.on = false; this.mouth = 0; this._smooth = 0; }
  // Cow mask is permanently disabled; kept as a safe no-op for callers.
  set() { this.on = false; }
  begin() { this.posed = false; }
  end() { }
  pose(slot, a) {
    if (!slot?.head || slot.role !== 'cal') return;
    this.posed = true;
    const target = this.mouth || 0;
    this._smooth += (target - this._smooth) * 0.25;
    if (this._smooth > 0.01) {
      slot.head.rotation.x += this._smooth * 0.08;
      slot.head.rotation.y += Math.sin((a?.t || 0) * 3.1) * this._smooth * 0.05;
    }
  }
}
