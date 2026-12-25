// 1.8.95: less work per frame for the processor. Scenery that has not changed since the last frame is only drawn again,
// not prepared again; tables and matrices go to the graphics chip when they change, not every frame.
var W62 = { g: 0, n: 0, on: true };
class Calm62 {
  constructor() {
    this.left = 0;
    this.m = new Float64Array(8);
    this.at = null;
    this.vh = [];
    this.tn = [];
    this.tv = [];
    this.s = -1;
    this.g = -1;
  }
  // everything a draw depends on: place, geometry, instances, material, pictures. True when nothing moved on since the last look
  same(ro, q) {
    const e = q.matrixWorld.elements,
      m = this.m,
      at = ro.getAttributes();
    let ok = this.g === W62.g;
    if (m[0] !== e[0] || m[1] !== e[2] || m[2] !== e[5] || m[3] !== e[8] || m[4] !== e[10] || m[5] !== e[12] || m[6] !== e[13] || m[7] !== e[14]) {
      ok = false;
      m[0] = e[0];
      m[1] = e[2];
      m[2] = e[5];
      m[3] = e[8];
      m[4] = e[10];
      m[5] = e[12];
      m[6] = e[13];
      m[7] = e[14];
    }
    if (this.at !== at) {
      ok = false;
      this.at = at;
      this.vh = at.map((a) => a.data || a);
      const ix = ro.geometry.index;
      ix && this.vh.push(ix);
      q.isInstancedMesh && (this.vh.push(q.instanceMatrix), q.instanceColor && this.vh.push(q.instanceColor));
      this.tn = [];
      this.tv = [];
      for (const g of ro.getBindings()) for (const b of g.bindings) b.isSampledTexture && b.textureNode && (this.tn.push(b.textureNode), this.tv.push(null));
    }
    let s = ro.material.version;
    if (q.isInstancedMesh) s += q.count * 65536;
    const vh = this.vh,
      tn = this.tn,
      tv = this.tv;
    for (let i = 0; i < vh.length; i++) s += vh[i].version;
    for (let i = 0; i < tn.length; i++) {
      const v = tn[i].value;
      v !== tv[i] && ((tv[i] = v), (ok = false));
      v && (s += v.version);
    }
    s !== this.s && ((this.s = s), (ok = false));
    this.g = W62.g;
    return ok;
  }
}
// which things stand still by nature: whatever says so itself, planted pools (trees, lamps), and a few groups
var REST62 = new Set(["interiors", "street art", "stations", "ladders", "landmarks"]);
function calm62(q) {
  if (q.isSkinnedMesh) return false;
  if (q.matrixAutoUpdate === false || (q.isInstancedMesh && q.instanceMatrix.usage === 35044)) return true;
  for (let p = q, i = 0; p && i < 5; p = p.parent, i++) if (REST62.has(p.name)) return true;
  return false;
}
// 1: leave out while hidden. 2: a group that stands still, looked at again when something is added to it or it is moved.
// 3: a holder at the origin whose children all stand still (city landmarks, bridges); what turns there says so in userData.spin
function rest62(c) {
  if (c.z62 === 1) {
    if (c.visible) return (c.n62 = 0), false;
    return c.n62 === 1 || ((c.n62 = 1), false);
  }
  const p = c.position,
    q = c.quaternion;
  if (c.n62 === c.children.length && c.x62 === p.x && c.y62 === p.y && c.w62 === p.z && c.a62 === q._y && c.b62 === q._w && c.matrixWorldNeedsUpdate === false) return true;
  c.n62 = c.children.length;
  c.x62 = p.x;
  c.y62 = p.y;
  c.w62 = p.z;
  c.a62 = q._y;
  c.b62 = q._w;
  return false;
}
// the walk down the scene that works out where everything is. The scene itself never moves, so a resting group stays as it is
var full62 = false;
function walk62(o, t) {
  const e = o.children,
    hold = o.z62 === 3,
    free = t !== true || o.isScene === true || hold;
  for (let s = 0, i = e.length; s < i; s++) {
    const c = e[s];
    if (free) {
      if (hold && c.z62 === 0 && !c.userData.spin) c.z62 = 2;
      if (c.z62 === 2) {
        if (rest62(c)) continue;
        const k = full62;
        full62 = true;
        c.updateMatrixWorld(t);
        full62 = k;
        continue;
      }
      if (c.z62 === 1 && rest62(c)) continue;
    }
    if (!full62 && c.visible === false && c.children.length === 0) continue;
    c.updateMatrixWorld(t);
  }
}
// a pool of drops, sparks, shells...: only as many are drawn as are in use, and none at all when it is empty
function dead62(q) {
  const a = q.instanceMatrix;
  if (q.v62 !== a.version || q.q62 !== q.count) {
    q.v62 = a.version;
    q.q62 = q.count;
    const m = a.array;
    let i = Math.min(q.count, a.count) - 1;
    for (; i >= 0; i--) {
      const o = i * 16;
      if (m[o] !== 0 || m[o + 1] !== 0 || m[o + 2] !== 0 || m[o + 5] !== 0 || m[o + 10] !== 0) break;
    }
    q.l62 = i + 1;
  }
  return q.l62 === 0;
}
// flags, posts and strips of a start gate are a few pixels tall from afar; its beam of light still shows where it is
function near62(l, on) {
  if (l.g62 === on) return;
  l.g62 = on;
  for (const c of l.children) c !== l.userData.beam && (c.layers.mask = on ? 1 : 0);
}
// sizes of a model straight from its numbers, without a small object per corner
function plain62(t) {
  return t.isInterleavedBufferAttribute !== true && t.isFloat16BufferAttribute !== true && t.normalized !== true && t.itemSize >= 3 && t.itemSize * t.count <= t.array.length;
}
function box62(b, t) {
  const a = t.array,
    s = t.itemSize,
    n = t.count * s;
  let x0 = Infinity,
    y0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity,
    z1 = -Infinity;
  for (let i = 0; i < n; i += s) {
    const x = a[i],
      y = a[i + 1],
      z = a[i + 2];
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  b.min.set(x0, y0, z0);
  b.max.set(x1, y1, z1);
  return b;
}
function ball62(t, c) {
  const a = t.array,
    s = t.itemSize,
    n = t.count * s,
    cx = c.x,
    cy = c.y,
    cz = c.z;
  let r = 0;
  for (let i = 0; i < n; i += s) {
    const x = a[i] - cx,
      y = a[i + 1] - cy,
      z = a[i + 2] - cz,
      d = x * x + y * y + z * z;
    if (d > r) r = d;
  }
  return r;
}
// big jobs take turns: a new tile, a merged block, a landmark, a fresh sheet of the small map never fall into the same frame
var job62 = { f: -1, w: {} };
function turn62(k) {
  const f = P.frame;
  if (job62.f !== f || P.loading?.active) {
    job62.f = f;
    job62.w[k] = 0;
    return true;
  }
  if ((job62.w[k] = (job62.w[k] || 0) + 1) > 7) {
    job62.w[k] = 0;
    return true;
  }
  return false;
}

// an instance table's own copy for the graphics chip: takes over changes, and of a half empty table only the used front part
function copy62(t, a, n, w) {
  const dyn = t.usage === 35048 && t.count > 24;
  if (a.w62 === undefined) {
    a.w62 = t.version;
    a.f62 = t.count;
    a.version = t.version;
    return;
  }
  if (a.w62 === t.version && n <= a.f62) return;
  a.clearUpdateRanges();
  if (t.updateRanges.length) {
    for (const r of t.updateRanges) a.updateRanges.push(r);
    t.clearUpdateRanges();
    if (dyn && n > a.f62) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, Math.min(n, t.count) * w);
      a.f62 = Math.min(n, t.count);
    }
  } else if (dyn && n < t.count * 0.8) {
    const k = Math.max(1, Math.min(t.count, n));
    a.addUpdateRange(0, k * w);
    a.f62 = k;
  } else a.f62 = t.count;
  a.w62 = t.version;
  a.version++;
}
// has this table changed since it was last sent? By its version, and, for the ones rewritten often, by a look at a few numbers
function send62(d, s, i) {
  const v = d.u62 === undefined ? s.version : d.u62;
  let yes = v < i.version || (i.w62 !== undefined && v !== i.version);
  if (i.usage === 35048 && i.w62 === undefined) {
    const a = i.array,
      n = a.length,
      p = Math.max(1, (n / 13) | 0);
    let h = 0;
    for (let k = 0; k < 13 && k < n; k++) h = h * 1.37 + a[k] + 0.71 * a[(k * p) % n];
    h !== d.h62 && ((d.h62 = h), (yes = true));
  }
  if (yes) {
    d.u62 = i.version;
    s.version = i.version;
  }
  return yes;
}
function first62(A, t, s) {
  const d = t.isInterleavedBufferAttribute ? A.get(t.data) : s;
  d.u62 === undefined && (d.u62 = s.version);
}
