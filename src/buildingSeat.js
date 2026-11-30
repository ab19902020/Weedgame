// Hillside building seating & plinth skirt calculation (v0.69).
// Pure helpers shared by src/tileWorker.js and tools/test/unit/building-seat.test.mjs.

function insideRing(ring, x, z) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// Sample ground elevation across the building footprint perimeter (every corner and every ~1.5 m along
// each wall, 0.5 m outside the outward wall face) plus the footprint centroid.
export function sampleBuildingGround(ring, hAt, tileSize = 256) {
  if (!ring || ring.length < 3 || !hAt) return null;
  let cx = 0, cz = 0;
  for (let i = 0; i < ring.length; i++) { cx += ring[i][0]; cz += ring[i][1]; }
  cx /= ring.length; cz /= ring.length;
  const samples = [];
  const push = (x, z) => {
    const sx = Math.max(0, Math.min(tileSize, x));
    const sz = Math.max(0, Math.min(tileSize, z));
    const y = hAt(sx, sz);
    if (Number.isFinite(y) && y > -1e4) samples.push(y);
  };
  // Centroid sample
  push(cx, cz);
  // Perimeter samples along every edge, stepped outward along the true wall normal
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 0.2) { push(ax, az); continue; }
    let nx = -dz / L, nz = dx / L;
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    if (insideRing(ring, mx + nx * 0.5, mz + nz * 0.5)) { nx = -nx; nz = -nz; }
    const steps = Math.max(1, Math.ceil(L / 1.5));
    for (let q = 0; q <= steps; q++) {
      const px = ax + dx * (q / steps), pz = az + dz * (q / steps);
      push(px + nx * 0.5, pz + nz * 0.5);
    }
  }
  return samples.length ? samples : null;
}

// Compute seated ground-floor datum (`base`) and matching plinth skirt bottom (`low`) from ground samples.
// - Prevents whole-building burial when map datum sits below terrain.
// - Prevents uphill doorway/window burial on sloped hillsides (uphill ground never more than 0.25 m above datum).
// - Extends plinth skirt well below minGroundY so downhill corners never float above terrain triangles.
export function seatBuilding(baseIn, lowIn, samples) {
  if (!samples || !samples.length) {
    return { base: baseIn, low: lowIn, minGroundY: baseIn, maxGroundY: baseIn, medianGroundY: baseIn, plinthH: Math.max(0, baseIn - lowIn) };
  }
  const sorted = samples.slice().sort((a, b) => a - b);
  const minGroundY = sorted[0];
  const maxGroundY = sorted[sorted.length - 1];
  const medianGroundY = sorted[Math.floor(sorted.length / 2)];
  const slope = maxGroundY - minGroundY;

  let base = baseIn;
  // Buried on every side: bring datum up to median ground
  if (base < minGroundY - 0.15) base = Math.max(minGroundY, medianGroundY - 0.1);
  // Sloped hillside: raise ground-floor doorway/window datum so uphill edge is never buried > 0.25 m
  if (maxGroundY - base > 0.25) base = Math.max(base, maxGroundY - 0.25);

  // Matching brick/stone plinth skirt extends well below the lowest downhill ground (accounting for 4 m terrain tris)
  const skirtMargin = Math.max(1.2, Math.min(2.8, 1.2 + slope * 0.25));
  const low = Math.min(lowIn, minGroundY - skirtMargin);

  return { base, low, minGroundY, maxGroundY, medianGroundY, plinthH: Math.max(0, base - low) };
}
