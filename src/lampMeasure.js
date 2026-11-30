// Where a car's lamps really are, from its mesh (v0.66): the lamp triangles (part 2) of a baked car (vehicles.js
// loadSet) at the front and back, for the glows, beams and brake pools (carLights.js). Before, the imported cars took
// the procedural cars' lamp layout (carModel.js), scaled to their length, width and height: on most of them the glows
// hung off the body, in front of the lamps, above or below them, or out past the corners.
// pos: x forward, y up, z across, about the body's middle (the car's own frame); part: 0 trim, 1 glass, 2 lamp, 3 paint.
// Returns { fx, fy, fz, rx, ry, rz } (z the lamp's distance from the centre line), or null where a car has no lamp
// geometry at one end (the textured G-Class and Renegade): there the layout is kept.
export function measureLamps(pos, part, L, W) {
  const end = (sign) => {
    const xs = [], ys = [], zs = [];
    for (let i = 0; i < part.length; i++) {
      if (part[i] !== 2) continue;
      const x = pos[i * 3] * sign; if (x < L * 0.25) continue;
      const z = Math.abs(pos[i * 3 + 2]); if (z < Math.min(0.2, W * 0.1)) continue;   // (a centre badge lamp or a third brake light: the pair's what we want)
      xs.push(x); ys.push(pos[i * 3 + 1]); zs.push(z);
    }
    if (xs.length < 6) return null;
    const q = (a, f) => { const s = [...a].sort((m, n) => m - n); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
    return { x: q(xs, 0.85) * sign, y: q(ys, 0.5), z: q(zs, 0.5) };
  };
  const f = end(1), r = end(-1);
  if (!f || !r) return null;
  return { fx: f.x, fy: f.y, fz: f.z, rx: r.x, ry: r.y, rz: r.z };
}
