// Where a car's lamps really are, from its mesh (v0.66) and calibrated socket tables (v0.69): the lamp triangles
// (part 2) of a baked car (vehicles.js loadSet) at the front and back, for the glows, DRLs, indicators, beams and
// brake/headlight pools (carLights.js). For textured models without separate lamp-part triangles (the Mercedes-AMG
// G63, Jeep Renegade, Lamborghini-style wedge, and hero Range Rover), exact mesh-measured socket coordinates sit
// flush on each lens with zero clipping or floating offsets.
// pos: x forward, y up, z across, about the body's middle (the car's own frame); part: 0 trim, 1 glass, 2 lamp, 3 paint.

export const CALIBRATED_LAMPS = {
  // Mercedes-AMG G63 (L=4.87, W=2.144, H=2.033; rear body wall at x=-2.14, spare tyre extends to -2.41)
  gclass: {
    calibrated: true,
    fx: 2.27, fy: 0.96, fz: 0.64,
    rx: -2.14, ry: 0.74, rz: 0.68,
    drl: { x: 2.28, y: 0.83, z: 0.64 },
    brake: { x: -2.14, y: 0.74, z: 0.68 },
    indF: { x: 2.28, y: 1.15, z: 0.72 },   // iconic G-Class wing-top indicators
    indR: { x: -2.14, y: 0.74, z: 0.76 },
  },
  // Jeep Renegade (L=4.24, W=1.945, H=1.934; round front lenses, bumper DRLs, amber outer corners, square X-tails)
  renegade: {
    calibrated: true,
    fx: 2.02, fy: 0.93, fz: 0.56,
    rx: -1.98, ry: 1.11, rz: 0.68,
    drl: { x: 2.04, y: 0.48, z: 0.68 },
    brake: { x: -1.98, y: 1.11, z: 0.68 },
    indF: { x: 1.97, y: 0.94, z: 0.76 },
    indR: { x: -1.93, y: 1.11, z: 0.76 },
  },
  // Lamborghini-style wedge (L=4.14, W=1.964, H=1.153; low front wedge lamp apertures, sculpted rear housings)
  lambo: {
    calibrated: true,
    fx: 2.06, fy: 0.45, fz: 0.63,
    rx: -2.03, ry: 0.72, rz: 0.68,
    drl: { x: 2.06, y: 0.45, z: 0.55 },
    brake: { x: -2.03, y: 0.72, z: 0.68 },
    indF: { x: 2.05, y: 0.44, z: 0.73 },
    indR: { x: -2.03, y: 0.72, z: 0.80 },
  },
  // Cal's Range Rover (heroCars.js, L=4.95, W=2.02, H=1.90)
  rangerover: {
    calibrated: true,
    // v0.69.2: the headlamp glow sits on the grille face (the body ends at +2.48), not 10 cm back in the wrapped
    // corner where it hung beside the bumper in front-three-quarter views (the rear lamps below had the same fault)
    fx: 2.44, fy: 1.01, fz: 0.72,
    // v0.69.2: the glow sits on the tailgate face (the body ends at -2.47), inboard of the tapered,
    // wrapped rear corners. -2.38/0.88 put it 9 cm inside the corner, so in rear-three-quarter views
    // the far glow hung in the air beside the car and the near one was buried in the body.
    rx: -2.45, ry: 1.06, rz: 0.74,
    drl: { x: 2.44, y: 0.96, z: 0.70 },
    brake: { x: -2.45, y: 1.06, z: 0.74 },
    indF: { x: 2.42, y: 1.01, z: 0.80 },
    indR: { x: -2.44, y: 1.06, z: 0.80 },
  },
};

export function calibratedLamps(model) {
  return CALIBRATED_LAMPS[model] || null;
}

export function measureLamps(pos, part, L, W) {
  const end = (sign) => {
    const pts = [];
    for (let i = 0; i < part.length; i++) {
      if (part[i] !== 2) continue;
      const x = pos[i * 3] * sign; if (x < L * 0.25) continue;
      const z = Math.abs(pos[i * 3 + 2]); if (z < Math.min(0.2, W * 0.1)) continue;   // skip centre badge / CHMSL
      pts.push([x, pos[i * 3 + 1], z]);
    }
    if (pts.length < 6) return null;
    pts.sort((a, b) => a[0] - b[0]);
    // Focus on the outermost lens cluster so recessed interior/side lamp verts never pull glows into bodywork.
    const xOut = pts[Math.min(pts.length - 1, Math.floor(0.92 * pts.length))][0];
    const near = pts.filter(p => p[0] >= xOut - 0.28);
    const pick = near.length >= 4 ? near : pts;
    const q = (arr, f) => { const s = [...arr].sort((m, n) => m - n); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
    const x = q(pick.map(p => p[0]), 0.85) * sign;
    const y = q(pick.map(p => p[1]), 0.5);
    const z = Math.min(W * 0.46, q(pick.map(p => p[2]), 0.5));
    const zOuter = Math.min(W * 0.47, q(pick.map(p => p[2]), 0.88));
    const zInner = Math.max(0.22, q(pick.map(p => p[2]), 0.22));
    return { x, y, z, zOuter, zInner };
  };
  const f = end(1), r = end(-1);
  if (!f || !r) return null;
  return {
    fx: f.x, fy: f.y, fz: f.z,
    rx: r.x, ry: r.y, rz: r.z,
    drl: { x: f.x, y: f.y - 0.02, z: f.zInner },
    brake: { x: r.x, y: r.y, z: r.z },
    indF: { x: f.x - 0.01, y: f.y - 0.01, z: f.zOuter },
    indR: { x: r.x + 0.01, y: r.y + 0.02, z: r.zOuter },
  };
}

