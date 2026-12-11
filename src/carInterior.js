// A cabin for every car you drive from the driver's seat (the Driver camera). The hand-made Range Rover brings its
// own (heroCars.js); every other car gets one built here to its own shape: the procedural cars' windscreen and belt
// line from carModel.js CAR_SPECS, an imported car's measured from its body (where the windscreen meets the bonnet
// and the roof, the side windows' sill, the wing mirrors).
// Sculpted rather than boxed: the dashboard is a moulded shell (a cowl over the dials, a lip, a recess, a chrome
// strip, the centre stack standing out), the doors are lofted panels (a sill rolling over to the glass, a padded
// insert, an armrest, a handle in its recess, a speaker), the pillars are rounded and tapered, the headlining is
// domed, the seats have bolsters round a stitched insert and headrests on chrome posts. Then the small things: air
// vents with their slats, climate dials and buttons, the hazard switch, a glovebox, a gear selector in its gaiter,
// cupholders, the armrest, the overhead console and sun visors, grab handles, seatbelts, a speaker grille in the dash.
// The steering wheel has a stitched rim with thumb grips, a padded centre, three spokes with buttons, the column and
// its stalks; it turns with the front wheels (about twelve to one) with your hands curled round it at a quarter to three (push-pull in a big turn) and
// your arms bent back to your shoulders. The dials and the centre screen are live; the mirrors (the rear-view and
// the wing mirrors) show the road behind, drawn from a camera over the roof. The windscreen beads with rain for the
// wipers to sweep. Right-hand drive.
// It is all one mesh in one material, lit by hand (cheap on a phone) with the occlusion baked into it when it's
// built: the sky through the glass, darker down in the footwells and under the dash; the sun where the glass lets it
// in; the street lamps at night; piano black, chrome and leather catching the light.
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { vec3, vec4, float, mix, smoothstep, max, dot, normalWorldGeometry, positionLocal, positionWorld, cameraPosition, texture, uv, uniform, fract, sin, step, length, vec2, floor, attribute, abs, normalize, reflect, pow } from 'three/tsl';
import { U } from './env.js';
import { lightPool } from './materials.js';
import { CAR_SPECS, MIRROR_BACK, MIRROR_GLASS } from './carModel.js';
import { DriveArms } from './fpArms.js';
import { F1Cockpit } from './f1Cockpit.js';

// (v1.4.4) where each hand rests on the rim, radians from the top: just above a quarter to three (in sight over the
// dash, the arms relaxed)
export const HAND_REST = 1.22;
export const STEER_RATIO = 12;   // steering wheel turns per radian of front-wheel steer (about 1.2 turns to lock)
const DRIVER = 0.37;             // the driver sits this far right of the centre line (UK: right-hand drive; less in a narrow car)

// where a plane (axis 0 x, 1 y, 2 z, at c) cuts the body's triangles (glass: true the glass alone, part 1; false all
// of it; 'body' all but the glass): each point where a triangle's edge crosses it
function section(geo, glass, axis, c, fn) {
  const p = geo.attributes.position.array, part = geo.attributes.part?.array, idx = geo.index?.array;
  const T = idx ? idx.length / 3 : p.length / 9;
  for (let t = 0; t < T; t++) {
    const i0 = idx ? idx[t * 3] : t * 3, i1 = idx ? idx[t * 3 + 1] : t * 3 + 1, i2 = idx ? idx[t * 3 + 2] : t * 3 + 2;
    if (glass === true && (!part || Math.round(part[i0]) !== 1)) continue;
    if (glass === 'body' && part && Math.round(part[i0]) === 1) continue;
    let k = 0;
    for (const [a, b] of [[i0, i1], [i1, i2], [i2, i0]]) {
      const da = p[a * 3 + axis] - c, db = p[b * 3 + axis] - c;
      if ((da < 0) === (db < 0) || da === db) continue;
      const s = da / (da - db);
      fn(p[a * 3] + (p[b * 3] - p[a * 3]) * s, p[a * 3 + 1] + (p[b * 3 + 1] - p[a * 3 + 1]) * s, p[a * 3 + 2] + (p[b * 3 + 2] - p[a * 3 + 2]) * s, k++);
    }
  }
}
// the body's outline down the middle (its top, from every triangle the centre plane cuts), as a height at x
export function outline(geo) {
  const seg = []; let last = null;
  section(geo, false, 2, 0, (x, y, z, k) => { if (k === 1 && last) seg.push(last[0], last[1], x, y); last = [x, y]; });
  return x => { let h = -9; for (let i = 0; i < seg.length; i += 4) { const x0 = seg[i], x1 = seg[i + 2]; if ((x - x0) * (x - x1) > 0) continue; const t = x1 === x0 ? 0 : (x - x0) / (x1 - x0); h = Math.max(h, seg[i + 1] + (seg[i + 3] - seg[i + 1]) * t); } return h; };
}
// an imported car's own lines, measured from its body (vehicles.js loads them with the glass marked): the windscreen's
// foot and top down the middle of the car, the roof over the driver, the side window's sill and the glass beside him.
// The single-sided shell vanishes from inside, so the cabin has to meet these lines or you'd see out through the body.
export function bodyLines(geo, def) {
  const P = geo?.attributes?.position;
  if (!P || P.itemSize !== 3 || P.isInterleavedBufferAttribute) return null;
  const G = []; if (geo.attributes.part) section(geo, true, 2, 0, (x, y) => G.push(x, y));
  // (v1.4.4) a split windscreen (the VW camper's: a pillar down the middle, no glass on the centre line) measured on the
  // driver's line instead; before, its rear windows were taken for the windscreen and the cabin sat a metre back
  if (geo.attributes.part && !G.some((x, i) => i % 2 === 0 && x > 0)) { G.length = 0; section(geo, true, 2, DRIVER, (x, y) => G.push(x, y)); }
  // no glass of its own (one textured mesh): from the outline down the middle, the roof, the front of it (the
  // windscreen's top), and down the screen to where it meets the bonnet (its foot: the slope eases off)
  if (G.length < 4) {
    const h = outline(geo); let roof = -9, ws1 = -9;
    for (let x = -def.L / 2; x < def.L / 2; x += 0.02) roof = Math.max(roof, h(x));
    for (let x = -def.L / 2; x < def.L / 2; x += 0.02) if (h(x) > roof - 0.06) ws1 = x;
    const fall = x => (h(x) - h(x + 0.04)) / 0.04;
    let ws0 = ws1;
    while (ws0 < ws1 + 0.3 && fall(ws0) <= 0.45) ws0 += 0.02;              // (over the roof's rounded front edge)
    while (ws0 < def.L / 2 - 0.1 && fall(ws0) > 0.45) ws0 += 0.02;
    if (ws0 - ws1 < 0.1 || roof < 0) return null;
    return { ws0, ws1, scut: h(ws0 + 0.02), top: roof, roof, belt: null, side: null };
  }
  let ws0 = -9, scut = 0, top = -9, ws1 = -9;
  for (let i = 0; i < G.length; i += 2) if (G[i] > ws0) { ws0 = G[i]; scut = G[i + 1]; }
  for (let i = 0; i < G.length; i += 2) if (G[i] > ws0 - 1.3) top = Math.max(top, G[i + 1]);
  for (let i = 0; i < G.length; i += 2) if (G[i] > ws0 - 1.3 && G[i + 1] > top - 0.04) ws1 = Math.max(ws1, G[i]);
  // (a sunroof behind a strip of roof: the windscreen stops where the roof begins)
  // (the roof's outer skin, level with the glass's top: not the sun visors or the mirror inside a real car's model)
  section(geo, 'body', 2, 0, (x, y) => { if (y > top - 0.05 && x < ws0 - 0.15 && x > ws0 - 1.3) ws1 = Math.max(ws1, x); });
  if (ws0 - ws1 < 0.15 || top - scut < 0.15) return null;
  let roof = top; section(geo, false, 2, DRIVER, (x, y) => { if (x < ws1 - 0.1 && x > ws1 - 0.7) roof = Math.max(roof, y); });
  // the front door's window beside the driver's head: the glass out at the car's side that comes well down from the
  // roof (not a sunroof)
  let belt = 9, side = 0;
  for (const xs of [ws1 - 0.35, ws1 - 0.5, ws1 - 0.2]) {
    const Z = []; section(geo, true, 0, xs, (x, y, z) => { if (z > 0.45 && y > scut - 0.25) Z.push(y, z); });
    let zm = 0; for (let i = 0; i < Z.length; i += 2) zm = Math.max(zm, Z[i + 1]);
    for (let i = 0; i < Z.length; i += 2) if (Z[i + 1] > zm - 0.15 && Z[i] < top - 0.15) { belt = Math.min(belt, Z[i]); side = Math.max(side, Z[i + 1]); }
    if (belt < 9) break;
  }
  return { ws0, ws1, scut, top, roof, belt: belt < 9 ? belt : null, side: side || null };
}
// the profile's height at x along a procedural car (carModel.js: CAR_SPECS top, in halves of its length)
function profileAt(S, l, x) {
  const T = S.top;
  for (let i = 1; i < T.length; i++) { const x0 = T[i - 1][0] * l, x1 = T[i][0] * l; if (x >= x0 && x <= x1) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (x - x0) / Math.max(1e-6, x1 - x0); }
  return T[T.length - 1][1];
}

// the cabin's key points (car frame: +x forward, y up from the ground, +z to the right), from the car's own lines
// (CAR_SPECS for the procedural cars, measured from the body for the imported ones: `lines`), or its size
export function cabinLayout(model, def, lines = null) {
  const L = def.L, W = def.W, H = def.H || 1.45, wb = def.wb, wx = def.wx || 0, S = CAR_SPECS[model];
  const axF = wx + wb / 2, axR = wx - wb / 2;
  const kind = def.prof === 'van' ? 'van' : /suv/.test(def.prof || '') || /suv|rangerover|evsuv/.test(def.like || '') ? 'suv'
    : (def.set === 'sportcars' || def.set === 'supercars') || /sports|coupe/.test(def.like || '') || model === 'sports' || model === 'coupe' ? 'sport' : 'car';
  let roofY = H - 0.05, inner = Math.min(0.76, Math.max(0.6, (W - 0.24) / 2 - 0.08));
  let eye = H - Math.min(0.36, 0.2 + H * 0.08), ws0, ws1, belt, scut;
  if (S && S.ws0 != null && S.belt) {
    ws0 = S.ws0; ws1 = S.ws1; belt = Math.min(S.belt[0], S.belt[1]); scut = profileAt(S, L / 2, ws0);
    roofY = Math.min(roofY, profileAt(S, L / 2, ws1 - 0.3) - 0.04);
    eye = Math.max(eye - 0.06, Math.min(eye + 0.04, (S.belt[0] + S.belt[1]) / 2 + 0.3));
  } else if (lines) {
    ws0 = lines.ws0 - 0.03; ws1 = lines.ws1; scut = lines.scut; roofY = Math.min(roofY, lines.roof - 0.04);
    belt = lines.belt ?? eye - ({ sport: 0.3, suv: 0.4, van: 0.45, car: 0.34 })[kind];
    if (lines.side) inner = Math.min(inner, lines.side - 0.05);
    eye = Math.max(belt + 0.27, Math.min(eye, roofY - 0.2));
  } else {
    ws0 = axF - ({ sport: 0.82, suv: 0.42, van: -0.12, car: 0.55 })[kind];
    ws1 = ws0 - ({ sport: 1.0, suv: 0.64, van: 0.42, car: 0.86 })[kind];
    belt = eye - ({ sport: 0.3, suv: 0.4, van: 0.45, car: 0.34 })[kind];
  }
  eye = Math.min(eye, roofY - (lines ? 0.15 : 0.17));
  // (a measured sill stands, however low the roof: the door must come up to the glass)
  belt = lines?.belt != null ? Math.min(belt, eye - 0.06) : Math.min(belt, eye - 0.24);
  scut = Math.max(scut ?? belt + 0.03, belt);
  // (v0.67: the cowl lower in the sports and everyday cabins, more road over it from the seat)
  let dashTop = Math.min(eye - ({ sport: 0.36, suv: 0.37, van: 0.42, car: 0.37 })[kind], scut + 0.02);
  const gap = ({ sport: 0.7, suv: 0.6, van: 0.55, car: 0.64 })[kind];
  let dashBack = Math.max(ws1 + 0.05, ws0 - ({ sport: 0.62, suv: 0.5, van: 0.4, car: 0.56 })[kind]);
  // the eye about 40 cm behind the top of the windscreen, as in a real car; the dash comes back to meet the wheel
  let eyeX = Math.max(dashBack - gap, ws1 - ({ sport: 0.42, suv: 0.4, van: 0.35, car: 0.45 })[kind]);
  dashBack = Math.max(dashBack, Math.min(ws0 - 0.12, eyeX + gap));
  // the roof's end and the rear seats (none in a van; small ones in a sports car)
  const roofEnd = S && S.rr0 != null ? S.rr0 : kind === 'suv' || kind === 'van' ? axR - 0.25 : kind === 'sport' ? eyeX - 0.75 : axR + 0.15;
  // a short roof (a supercar's): the driver's head under it, the dash brought back to the wheel
  if (eyeX < roofEnd + 0.22) { eyeX = Math.min(roofEnd + 0.22, (roofEnd + ws1) / 2); dashBack = Math.min(ws0 - 0.12, eyeX + gap); }
  // (v1.7.19) the dash's top nearly level, just under the foot of the windscreen, as a real one is: it rose 15-20 cm
  // from the wheel up to the glass before, a big dark ramp tipped at your face filling the bottom of the view. Level,
  // it's seen edge-on, a thin band under the glass, its face (the instruments) below. Never into the line from the eye
  // over the foot of the glass, so not a centimetre of road goes behind it.
  { const sight = eye + (scut - eye) * (dashBack - eyeX) / Math.max(0.3, ws0 - eyeX);
    dashTop = Math.max(dashTop, Math.min(scut - 0.03, sight - 0.07, eye - 0.22)); }
  const floor = Math.max(0.22, Math.min(0.45, eye - ({ sport: 0.95, suv: 1.1, van: 1.2, car: 1.0 })[kind]));
  const rear = kind !== 'van' && eyeX - roofEnd > 0.8;
  const driver = Math.min(DRIVER, Math.max(0.3, inner * 0.62));
  // (v1.7.13) the body's own side at the waist, where the door's top has to reach out to: the outer skin is never seen
  // from inside, so a door top that stopped at the trim left the road showing under the wing mirror
  const skin = S ? W / 2 - 0.015 : lines?.side ?? W / 2 - 0.03;
  return { kind, driver, L, W, H, roofY, eye, eyeX, ws0, ws1, belt, scut, dashTop, dashBack, inner, floor, roofEnd, rear, axF, axR, skin, measured: !!lines && !S,
    wheel: { x: Math.min(dashBack - 0.06, eyeX + ({ sport: 0.5, suv: 0.46, van: 0.42, car: 0.49 })[kind]), y: eye - ({ sport: 0.37, suv: 0.39, van: 0.46, car: 0.39 })[kind], z: driver, tilt: ({ sport: 0.32, suv: 0.42, van: 0.62, car: 0.38 })[kind], r: kind === 'van' ? 0.2 : 0.185 } };
}

// ---------------------------------------------------------------------------------------- materials
// The whole cabin is one mesh in one material: each surface's colour and finish travel in its vertices (`col`; `ka`:
// its kind, K below, and how much sky it sees, the occlusion baked when the cabin is built). It's lit by hand (an
// unlit node material, cheap on a phone): the sky through the glass, darkened by that occlusion; the sun where the
// glass lets it in; the street lamps at night. Plastics, leather, fabric and carpet carry their grain; piano black,
// chrome, leather and skin catch the sky and the sun.
const K = { plastic: 0, soft: 1, leather: 2, fabric: 3, gloss: 4, metal: 5, rubber: 6, carpet: 7, glow: 8, skin: 9, cloth: 10, grille: 11, veneer: 12, carbon: 13 };
const hash3 = p => fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))).mul(43758.5453));
function cabinMaterial(glowP) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  const ka = attribute('ka', 'vec2'), kind = ka.x, ao = ka.y, col = attribute('col', 'vec3');
  const is = k => step(abs(kind.sub(k)), 0.5);
  const p = positionLocal, n = normalWorldGeometry;
  // grain: a fine speckle on everything; leather pebbled; fabric and sleeves woven; carpet a deep pile; a speaker's mesh
  const g1 = hash3(floor(p.mul(330))), g2 = hash3(floor(p.mul(95)));
  const weave = sin(p.x.add(p.z).mul(1500)).mul(sin(p.x.sub(p.z).add(p.y).mul(1500))).mul(0.5).add(0.5);
  const holes = step(0.32, length(fract(uv().mul(36)).sub(0.5)));
  let grain = float(0.965).add(g1.mul(0.05));
  grain = mix(grain, float(0.84).add(g2.mul(0.12)).add(g1.mul(0.06)), is(K.leather));
  // (soft-touch dash and door tops: a fine pebble and a slow mottle, so the moulding reads instead of a flat slab)
  grain = mix(grain, float(0.88).add(g2.mul(0.1)).add(g1.mul(0.05)).add(sin(p.x.mul(9).add(p.z.mul(7))).mul(0.025)), is(K.soft).mul(0.75));
  grain = mix(grain, float(0.88).add(weave.mul(0.1)).add(g1.mul(0.04)), is(K.fabric).add(is(K.cloth)));
  grain = mix(grain, float(0.62).add(g1.mul(0.3)).add(g2.mul(0.18)), is(K.carpet));
  grain = mix(grain, holes.mul(0.85).add(0.15), is(K.grille));
  // Run the grain along the dash and door inserts in cabin space.
  const grainLine = p.y.mul(670).add(sin(p.x.add(p.z).mul(19)).mul(2.5));
  grain = mix(grain, float(0.82).add(sin(grainLine).mul(0.14)).add(g2.mul(0.12)), is(K.veneer));
  grain = mix(grain, float(0.56).add(weave.mul(0.54)), is(K.carbon));
  grain = mix(grain, float(0.9).add(g1.mul(0.08)).add(sin(p.y.mul(1250)).mul(0.045)), is(K.metal));
  const albedo = col.mul(grain);
  // light: the sky (softly tone-clamped so midday HDR zenith never washes out the trim), sun through glass, street lamps
  const skyRaw = mix(vec3(U.horizon), vec3(U.zenith), n.y.mul(0.5).add(0.5));
  const sky = skyRaw.div(skyRaw.add(vec3(0.95))), grey = dot(sky, vec3(0.3, 0.5, 0.2));
  // (what faces down, the headlining and the visors, sees the cabin rather than the sky; subtle warm cabin bounce)
  const amb = mix(vec3(grey), sky, 0.16).mul(ao.mul(1.95).add(0.1)).mul(mix(float(1), float(0.64), max(n.y.negate(), 0))).add(vec3(0.022, 0.021, 0.02));
  const sunHigh = smoothstep(0.55, 0.95, U.sunDir.y);
  const sun = vec3(U.sunCol).mul(max(dot(n, U.sunDir), 0)).mul(ao.mul(ao)).mul(float(1).sub(sunHigh.mul(0.72))).mul(0.95);
  // (the street lamps' light through the glass, less of it the deeper in; at night the dials' glow on the wheel and the hands)
  const lamps = lightPool(positionWorld).mul(ao.mul(0.3).add(0.05));
  const gd = positionWorld.sub(glowP).length(), dials = vec3(0.32, 0.54, 0.84).mul(float(0.055).div(gd.mul(gd).mul(6).add(0.15))).mul(U.night);
  const dark = vec3(0.022, 0.025, 0.034).mul(U.night).mul(ao.add(0.32));
  // reflections: tone-compressed environment so gloss/chrome accents read crisply without blinding HDR glare
  const Vd = normalize(positionWorld.sub(cameraPosition)), R = reflect(Vd, n);
  const envSky = mix(vec3(U.horizon), vec3(U.zenith), R.y.max(0));
  const envLdr = envSky.div(envSky.add(vec3(0.9)));
  const env = mix(vec3(0.015, 0.016, 0.02), envLdr, smoothstep(-0.08, 0.38, R.y)).mul(ao.mul(0.72).add(0.22));
  const fres = pow(float(1).sub(max(dot(Vd.negate(), n), 0)), 4);
  const shine = is(K.veneer).add(is(K.carbon)).mul(fres.mul(0.26).add(0.055)).add(is(K.gloss).mul(fres.mul(0.55).add(0.045))).add(is(K.metal).mul(0.36)).add(is(K.leather).mul(fres.mul(0.13).add(0.028)))
    .add(is(K.soft).mul(fres.mul(0.016).add(0.006))).add(is(K.skin).mul(fres.mul(0.09).add(0.015))).add(is(K.plastic).mul(fres.mul(0.024)));
  const tint = mix(vec3(1), albedo.mul(1.6).min(1), is(K.metal));
  const spec = env.mul(shine).mul(tint);
  const hi = vec3(U.sunCol).mul(pow(max(dot(R, U.sunDir), 0), 56)).mul(shine).mul(ao.mul(ao)).mul(1.35).mul(tint);
  const lit = albedo.mul(amb.add(sun).add(lamps).add(dials).add(dark)).add(spec).add(hi);
  m.colorNode = mix(lit, col.mul(mix(float(0.85), float(1.25), U.night)), is(K.glow));
  return m;
}
// the instrument faces (Cockpit.drawCluster): two dials with graded faces, chrome bezels, major and minor ticks, the
// numbers, a redline, and the centre panel; drawn once per speed scale and copied in under the moving needles
function clusterFace(top, red, cw, ch, accent) {
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d'), W = 512, H = 192, A0 = Math.PI * 0.75, A1 = Math.PI * 2.25, R = 74, CY = 98;
  g.setTransform(cw / W, 0, 0, ch / H, 0, 0);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0b0f14'); bg.addColorStop(1, '#030405');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // the centre panel
  const pg = g.createLinearGradient(0, 0, 0, H); pg.addColorStop(0, accent + '33'); pg.addColorStop(1, '#070a0e');
  g.fillStyle = pg; g.beginPath(); g.roundRect?.(W / 2 - 70, 10, 140, 172, 14); g.fill();
  const dial = (cx, max, step, minor, redFrom, label) => {
    const face = g.createRadialGradient(cx, CY - 20, 8, cx, CY, R + 6); face.addColorStop(0, '#18212b'); face.addColorStop(0.75, '#0b1016'); face.addColorStop(1, '#05070a');
    g.fillStyle = face; g.beginPath(); g.arc(cx, CY, R + 6, 0, 7); g.fill();
    const bez = g.createLinearGradient(cx, CY - R, cx, CY + R); bez.addColorStop(0, '#c9ced6'); bez.addColorStop(0.5, '#59606a'); bez.addColorStop(1, '#a3a9b2');
    g.strokeStyle = bez; g.lineWidth = 3.5; g.beginPath(); g.arc(cx, CY, R + 6, 0, 7); g.stroke();
    g.strokeStyle = accent; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, CY, R + 2, A0, A1); g.stroke();
    if (redFrom != null) { g.strokeStyle = '#c0281c'; g.lineWidth = 6; g.beginPath(); g.arc(cx, CY, R - 3, A0 + (A1 - A0) * redFrom / max, A1); g.stroke(); }
    for (let k = 0; k <= max + 1e-6; k += minor) {
      const a = A0 + (A1 - A0) * k / max, major = Math.abs(k / step - Math.round(k / step)) < 1e-6, l = major ? 11 : 5;
      g.strokeStyle = redFrom != null && k >= redFrom ? '#ff5040' : major ? '#e8eef5' : '#7d8a98'; g.lineWidth = major ? 2.2 : 1.2;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - 1), CY + Math.sin(a) * (R - 1)); g.lineTo(cx + Math.cos(a) * (R - 1 - l), CY + Math.sin(a) * (R - 1 - l)); g.stroke();
      if (major) { g.fillStyle = '#e8eef5'; g.font = '700 12px GCSans,system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(Math.round(k)), cx + Math.cos(a) * (R - 23), CY + Math.sin(a) * (R - 23)); }
    }
    g.fillStyle = '#6f8396'; g.font = '600 9px GCSans,system-ui'; g.textAlign = 'center'; g.fillText(label, cx, CY + 34);
  };
  dial(96, top, 20, 10, null, 'MPH');
  dial(W - 96, 8, 1, 0.5, red, 'x1000 r/min');
  return c;
}
function glowMat(tex) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = texture(tex, uv()).rgb.mul(mix(float(0.82), float(1.12), U.night));
  return m;
}
// the mirrors: what the rear camera sees (Cockpit.renderMirror), tone-compressed from raw HalfFloat HDR into anti-glare
// automotive mirror glass so bright sky/sun behind the car never blows out or blooms; on the lowest graphics setting, a
// clean perspective road + verge + subdued horizon fallback
function mirrorMaterial(tex) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  const u = uv().x, v = uv().y;
  const edge = smoothstep(0.0, 0.06, u).mul(smoothstep(1.0, 0.94, u)).mul(smoothstep(0.0, 0.1, v)).mul(smoothstep(1.0, 0.9, v));
  const vig = edge.mul(0.2).add(0.8);
  if (tex) {
    // (v1.4.4) a render target's rows run top-down on both backends (three.js samples them as WebGPU lays them out, the
    // WebGL backend flipped to match): the glass's v runs up, so the view is read with v turned over. Before, every
    // mirror showed the road behind upside down.
    const raw = texture(tex, vec2(u, float(1).sub(v))).rgb;
    const ldr = raw.div(raw.add(vec3(0.85)));
    m.colorNode = ldr.mul(vec3(0.76, 0.80, 0.84)).mul(vig);
  } else {
    const dayF = mix(float(1), float(0.22), U.night);
    const span = float(0.52).sub(v).max(0.02);
    const laneX = abs(u.sub(0.5)).div(span.mul(1.85));
    const tarmac = vec3(0.11, 0.115, 0.125).mul(dayF);
    const verge = vec3(0.08, 0.13, 0.075).mul(dayF);
    const dash = smoothstep(0.035, 0.012, abs(laneX.sub(0.02))).mul(step(0.45, fract(span.mul(18))));
    const ground = mix(tarmac, verge, smoothstep(0.72, 0.95, laneX)).add(vec3(0.32, 0.33, 0.34).mul(dash).mul(dayF));
    const skyRaw = mix(vec3(U.horizon), vec3(U.zenith), smoothstep(0.54, 1.0, v));
    const skyLdr = skyRaw.div(skyRaw.add(vec3(0.95))).mul(0.68);
    m.colorNode = mix(ground, skyLdr, smoothstep(0.48, 0.56, v)).mul(vec3(0.78, 0.82, 0.86)).mul(vig);
  }
  return m;
}

// ---------------------------------------------------------------------------------------- geometry
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
const _hm = new THREE.Matrix4();
function place(g, x, y, z, rx = 0, ry = 0, rz = 0) { _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s); return g.applyMatrix4(_m); }
const rbox = (w, h, d, r = 0.02, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
// a part along a line from a to b (its own y along the line)
const cyl = (r1, r2, a, b, n = 10) => new THREE.CylinderGeometry(r1, r2, a.distanceTo(b), n);
function along(g, a, b) { const dir = _a.subVectors(b, a); _q.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); _m.compose(_b.addVectors(a, b).multiplyScalar(0.5), _q, _s); return g.applyMatrix4(_m); }
// a surface through rows of points (every row the same length): smooth normals, uv along and across the rows
function sheet(rows, closed = false) {
  const R = rows.length, C = rows[0].length, pos = new Float32Array(R * C * 3), uvs = new Float32Array(R * C * 2), idx = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const p = rows[r][c], i = r * C + c; pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; uvs[i * 2] = c / (C - 1); uvs[i * 2 + 1] = r / (R - 1); }
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < (closed ? C : C - 1); c++) { const c2 = (c + 1) % C, a = r * C + c, b = r * C + c2, d = (r + 1) * C + c, e = (r + 1) * C + c2; idx.push(a, d, e, a, e, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// a rounded tube along a run of points: [half width, half depth] at each, `up` the way the depth faces; the ends closed
function tube(path, size, up, N = 14) {
  const rows = [], last = path.length - 1;
  for (let i = 0; i <= last; i++) {
    const t = _a.subVectors(path[Math.min(last, i + 1)], path[Math.max(0, i - 1)]).normalize().clone();
    const sAx = new THREE.Vector3().crossVectors(t, up).normalize(), uAx = new THREE.Vector3().crossVectors(sAx, t).normalize();
    const [w, h] = size(i / last), row = [];
    for (let k = 0; k < N; k++) { const f = 2 * Math.PI * k / N; row.push(path[i].clone().addScaledVector(sAx, Math.cos(f) * w).addScaledVector(uAx, Math.sin(f) * h)); }
    rows.push(row);
  }
  const cap = (p, r) => rows[r].map(() => p.clone());
  return sheet([cap(path[0], 0), ...rows, cap(path[last], last)], true);
}
// a flat outline (in a plane through o, axes u and v) filled in
function plate(pts2, o, u, v) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts2.map(([a, b]) => new THREE.Vector2(a, b))));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i); p.setXYZ(i, o.x + u.x * a + v.x * b, o.y + u.y * a + v.y * b, o.z + u.z * a + v.z * b); }
  g.computeVertexNormals(); return g;
}
// a rounded rectangle outline, 2w by 2h with corners of radius r
function roundRect(w, h, r, n = 5) {
  const out = [];
  for (const [cx, cy, a0] of [[w - r, h - r, 0], [-w + r, h - r, Math.PI / 2], [-w + r, -h + r, Math.PI], [w - r, -h + r, 1.5 * Math.PI]])
    for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI / 2) * i / n; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
}

// every part of the cabin with its kind and colour in its vertices, merged into one mesh
class Parts {
  constructor() { this.list = []; }
  add(geo, kind, hex, paint = null) {
    let g = geo;
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.index) { const m = mergeVertices(g, 1e-5); g.dispose(); g = m; }   // (shared vertices: the occlusion is baked once each)
    const n = g.attributes.position.count, ka = new Float32Array(n * 2), col = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const [k, h] = paint ? paint(i) : [kind, hex];
      c.setHex(h); ka[i * 2] = k; ka[i * 2 + 1] = 1; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('ka', new THREE.BufferAttribute(ka, 2)); g.setAttribute('col', new THREE.BufferAttribute(col, 3));
    this.list.push(g); return g;
  }
  merge() { const g = mergeGeometries(this.list, false); this.list.forEach(x => x.dispose()); this.list = []; return g; }
}
const shade = (hex, f) => new THREE.Color(hex).multiplyScalar(f).getHex();
const recolour = (geo, hex) => { const c = new THREE.Color(hex), a = geo.attributes.col; for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b); a.needsUpdate = true; };

// How much sky each vertex sees past the cabin round it: rays through a 3.5 cm grid of what's solid (the cabin's own
// surfaces, and the body round it: the floor, the roof, the doors below the windows, the bulkhead ahead of the
// windscreen's foot, the boot behind). Normals are turned to face the driver's eye first (the surfaces you see).
function bakeAO(geos, Lc, eyeP, occluders) {
  const s = 0.035, x0 = Math.min(Lc.roofEnd, Lc.eyeX - 1) - 0.4, x1 = Lc.ws0 + 0.4, y0 = Lc.floor - 0.15, y1 = Lc.roofY + 0.15, z0 = -Lc.inner - 0.25;
  const NX = Math.ceil((x1 - x0) / s), NY = Math.ceil((y1 - y0) / s), NZ = Math.ceil(-2 * z0 / s), grid = new Uint8Array(NX * NY * NZ);
  const cell = (x, y, z) => { const i = Math.floor((x - x0) / s), j = Math.floor((y - y0) / s), k = Math.floor((z - z0) / s); return i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ ? -1 : (i * NY + j) * NZ + k; };
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
    const x = x0 + (i + 0.5) * s, y = y0 + (j + 0.5) * s, z = Math.abs(z0 + (k + 0.5) * s);
    if (y < Lc.floor - 0.02 || y > Lc.roofY + 0.04 || (z > Lc.inner + 0.09 && y < Lc.belt) || (x > Lc.ws0 + 0.05 && y < Lc.scut) || (x < Lc.roofEnd - 0.12 && y < Lc.belt + 0.05)) grid[(i * NY + j) * NZ + k] = 1;
  }
  for (const g of occluders) {
    const p = g.attributes.position.array, idx = g.index.array;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const ex = Math.max(Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]), Math.hypot(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]), Math.hypot(p[c] - p[b], p[c + 1] - p[b + 1], p[c + 2] - p[b + 2]));
      const n = Math.max(1, Math.ceil(ex / (s * 0.6)));
      for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
        const fu = u / n, fv = v / n, f = 1 - fu - fv, id = cell(p[a] * f + p[b] * fu + p[c] * fv, p[a + 1] * f + p[b + 1] * fu + p[c + 1] * fv, p[a + 2] * f + p[b + 2] * fu + p[c + 2] * fv);
        if (id >= 0) grid[id] = 1;
      }
    }
  }
  const D = [], ND = 22;
  for (let i = 0; i < ND; i++) { const y = 1 - 2 * (i + 0.5) / ND, r = Math.sqrt(1 - y * y), f = i * 2.39996; D.push([Math.cos(f) * r, y, Math.sin(f) * r]); }
  for (const g of geos) {
    const p = g.attributes.position.array, nr = g.attributes.normal, n = nr.array, ka = g.attributes.ka.array;
    for (let i = 0; i < p.length / 3; i++) {
      const px = p[i * 3], py = p[i * 3 + 1], pz = p[i * 3 + 2];
      let nx = n[i * 3], ny = n[i * 3 + 1], nz = n[i * 3 + 2];
      if ((eyeP.x - px) * nx + (eyeP.y - py) * ny + (eyeP.z - pz) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; n[i * 3] = nx; n[i * 3 + 1] = ny; n[i * 3 + 2] = nz; }
      let occ = 0, ws = 0;
      for (const [dx, dy, dz] of D) {
        const c = dx * nx + dy * ny + dz * nz; if (c < 0.2) continue;
        ws += c;
        for (let k = 1; k <= 9; k++) {
          const d = 0.045 * k, id = cell(px + nx * 0.045 + dx * d, py + ny * 0.045 + dy * d, pz + nz * 0.045 + dz * d);
          if (id < 0) break;
          if (grid[id]) { occ += c * (1 - (k - 1) / 14); break; }
        }
      }
      ka[i * 2 + 1] = Math.max(0.1, 1 - (ws ? occ / ws : 0) * 0.92);
    }
    nr.needsUpdate = true; g.attributes.ka.needsUpdate = true;
  }
}

// colour themes: anti-glare matte dash tops paired with richer leather, stitched inserts, and brushed metal or sport crimson accents
const THEMES = [
  { top: 0x2b2e33, trim: 0x424750, lower: 0x2a2c32, seat: 0x282b31, insert: 0x2b2e34, accent: 0x9aa2ad, gloss: 0x07080a, roof: 0x8e8c86, carpet: 0x212226, wheel: 0x222327 },
  { top: 0x302c2a, trim: 0x4b3f36, lower: 0x2e2a27, seat: 0x8a4f2b, insert: 0x723f21, accent: 0xa89b88, gloss: 0x090808, roof: 0x9c9589, carpet: 0x282522, wheel: 0x282522 },
  { top: 0x2e3036, trim: 0x454950, lower: 0x3a3c43, seat: 0x3b3f46, insert: 0x3f434b, accent: 0x8d949e, gloss: 0x090a0c, roof: 0xa8a6a0, carpet: 0x2e3034, wheel: 0x27282c },
  { top: 0x25262a, trim: 0x33363b, lower: 0x222326, seat: 0x1f2024, insert: 0xa81e26, accent: 0xd12c2c, gloss: 0x060608, roof: 0x2f3034, carpet: 0x1d1e21, wheel: 0x1e1f22 },
  { top: 0x342f28, trim: 0x7a6e5f, lower: 0x484038, seat: 0xd2c0a2, insert: 0xbfa987, accent: 0xa39a8c, gloss: 0x0a0908, roof: 0xbcb5a8, carpet: 0x3b342e, wheel: 0x302b26 },
];
function themeFor(model, def, Lc) {
  if (Lc.kind === 'sport') return THEMES[model.length % 2 ? 3 : 0];
  if (Lc.kind === 'van') return THEMES[2];
  if (def.set === 'realcars' || def.set === 'sportcars' || def.set === 'supercars' || /suv|evsuv|rangerover/.test(def.like || '')) return THEMES[[...model].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 2 ? 1 : 4];
  return THEMES[[...model].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 3 === 0 ? 2 : 0];
}

// (v0.99) an imported car's wing mirror housings, from its body: the side's surface as a height map out from the centre
// line over (x along, y up), the part of it near the windscreen's foot standing more than a few centimetres out past
// the door's own shoulder (the biggest such piece each side); the glass then fills the housing's back face, inset from
// its rim, just behind its rearmost surface. [] if it can't tell.
export function mirrorHousings(p, idx, Lc) {
  const out = [], C = 0.015, x0 = Lc.ws0 - 1.1, x1 = Lc.ws0 + 0.4, y0 = Lc.belt - 0.35, y1 = Lc.belt + 0.5;
  const NX = Math.ceil((x1 - x0) / C), NY = Math.ceil((y1 - y0) / C), nt = idx ? idx.length / 3 : p.length / 9, I = t => idx ? idx[t] : t;
  if (NX * NY > 2e5 || NX < 4 || NY < 4) return out;
  for (const s of [1, -1]) {
    const G = new Float32Array(NX * NY).fill(-9);
    for (let t = 0; t < nt; t++) {
      const a = I(t * 3) * 3, b = I(t * 3 + 1) * 3, c = I(t * 3 + 2) * 3;
      const az = p[a + 2] * s, bz = p[b + 2] * s, cz = p[c + 2] * s; if (Math.max(az, bz, cz) < 0.3) continue;
      const ax = p[a], bx = p[b], cx = p[c], ay = p[a + 1], by = p[b + 1], cy = p[c + 1];
      const lx = Math.min(ax, bx, cx), hx = Math.max(ax, bx, cx), ly = Math.min(ay, by, cy), hy = Math.max(ay, by, cy);
      if (hx < x0 || lx > x1 || hy < y0 || ly > y1) continue;
      const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(det) < 1e-10) {   // (edge-on from the side: its corners)
        for (const [x, y, z] of [[ax, ay, az], [bx, by, bz], [cx, cy, cz]]) { const i = Math.floor((x - x0) / C), j = Math.floor((y - y0) / C); if (i >= 0 && i < NX && j >= 0 && j < NY && z > G[j * NX + i]) G[j * NX + i] = z; }
        continue;
      }
      const i0 = Math.max(0, Math.floor((lx - x0) / C)), i1 = Math.min(NX - 1, Math.floor((hx - x0) / C)), j0 = Math.max(0, Math.floor((ly - y0) / C)), j1 = Math.min(NY - 1, Math.floor((hy - y0) / C));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + (i + 0.5) * C, y = y0 + (j + 0.5) * C;
        const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / det, w = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / det;
        if (u < -0.02 || w < -0.02 || u + w > 1.02) continue;
        const z = az + u * (bz - az) + w * (cz - az); if (z > G[j * NX + i]) G[j * NX + i] = z;
      }
    }
    // the door's shoulder under the window at each station, and the most it comes out anywhere along
    const jb = Math.floor((Lc.belt - y0) / C), sh = new Float32Array(NX).fill(-9); let shM = -9;
    for (let i = 0; i < NX; i++) { for (let j = Math.max(0, jb - 14); j <= jb - 2; j++) sh[i] = Math.max(sh[i], G[j * NX + i]); shM = Math.max(shM, sh[i]); }
    const M = new Uint8Array(NX * NY);
    for (let j = Math.max(0, jb - 3); j < NY; j++) for (let i = 0; i < NX; i++) if (G[j * NX + i] > Math.max(sh[i], shM - 0.05) + 0.045) M[j * NX + i] = 1;
    const seen = new Uint8Array(NX * NY); let best = null;
    for (let k = 0; k < NX * NY; k++) {
      if (!M[k] || seen[k]) continue;
      const st = [k], cells = []; seen[k] = 1;
      while (st.length) {
        const q = st.pop(); cells.push(q); const i = q % NX, j = (q / NX) | 0;
        if (i > 0 && M[q - 1] && !seen[q - 1]) { seen[q - 1] = 1; st.push(q - 1); }
        if (i < NX - 1 && M[q + 1] && !seen[q + 1]) { seen[q + 1] = 1; st.push(q + 1); }
        if (j > 0 && M[q - NX] && !seen[q - NX]) { seen[q - NX] = 1; st.push(q - NX); }
        if (j < NY - 1 && M[q + NX] && !seen[q + NX]) { seen[q + NX] = 1; st.push(q + NX); }
      }
      if (!best || cells.length > best.length) best = cells;
    }
    if (!best || best.length < 12) continue;
    let bx0 = 9, bx1 = -9, by0 = 9, by1 = -9, zt = -9;
    for (const q of best) { const x = x0 + (q % NX + 0.5) * C, y = y0 + (((q / NX) | 0) + 0.5) * C; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); zt = Math.max(zt, G[q]); }
    // (then the whole housing, against the side just behind it, the window's glass or the door: all of what stands
    // out from that, down to where its root meets the door, and its root's own line)
    const iR = Math.max(0, Math.floor((bx0 - 0.09 - x0) / C)), ia = Math.max(0, Math.floor((bx0 - x0) / C) - 1), ib = Math.min(NX - 1, Math.floor((bx1 - x0) / C) + 1);
    let zi = 9, ry0 = 9, ry1 = -9;
    for (let j = Math.max(0, Math.floor((by0 - 0.1 - y0) / C)); j <= Math.min(NY - 1, Math.floor((by1 + 0.05 - y0) / C)); j++) {
      const side = G[j * NX + iR]; if (side < 0) continue;
      let hit = false; for (let i = ia; i <= ib; i++) if (G[j * NX + i] > side + 0.035) { hit = true; break; }
      if (!hit) continue;
      const y = y0 + (j + 0.5) * C; ry0 = Math.min(ry0, y); ry1 = Math.max(ry1, y); zi = Math.min(zi, side);
    }
    if (!(ry1 > ry0)) zi = Math.max(shM, zt - 0.2);
    zi = Math.max(zi, zt - 0.26);
    // (its height: the rows reaching most of the way out to the tip, the housing itself, not the arm under its root)
    let hy0 = 9, hy1 = -9;
    for (let j = Math.max(0, Math.floor((by0 - 0.1 - y0) / C)); j <= Math.min(NY - 1, Math.floor((by1 + 0.05 - y0) / C)); j++) {
      let zr = -9; for (let i = ia; i <= ib; i++) zr = Math.max(zr, G[j * NX + i]);
      if (zr >= zi + 0.62 * (zt - zi)) { const y = y0 + (j + 0.5) * C; hy0 = Math.min(hy0, y); hy1 = Math.max(hy1, y); }
    }
    if (hy1 > hy0) { by0 = hy0 - C / 2; by1 = hy1 + C / 2; }
    if (by1 - by0 < 0.04 || bx1 - bx0 < 0.03) continue;
    // the glass: across the housing from its root to its tip, its height less the rim; at the back face
    const gy0 = by0 + 0.014, gy1 = by1 - 0.012, gz1 = zt - 0.014;
    // (no wider than a mirror glass that height is: what's further in is the housing's root and arm, not glass)
    const gz0 = Math.max(zi + 0.03, gz1 - (2.5 * (gy1 - gy0) / 2 + 0.005) * 2);
    // (the back face's rearmost point across the glass, from its surface: a housing's back is a few big triangles)
    let xb = 9;
    for (let t = 0; t < nt; t++) {
      const a = I(t * 3) * 3, b = I(t * 3 + 1) * 3, c = I(t * 3 + 2) * 3;
      const ax = p[a], bx = p[b], cx = p[c]; if (Math.max(ax, bx, cx) < bx0 - 0.06 || Math.min(ax, bx, cx) > bx1 + 0.01) continue;
      const ay = p[a + 1], by = p[b + 1], cy = p[c + 1], az = p[a + 2] * s, bz = p[b + 2] * s, cz = p[c + 2] * s;
      if (Math.max(ay, by, cy) < gy0 || Math.min(ay, by, cy) > gy1 || Math.max(az, bz, cz) < gz0 || Math.min(az, bz, cz) > gz1) continue;
      const det = (by - ay) * (cz - az) - (cy - ay) * (bz - az); if (Math.abs(det) < 1e-10) continue;
      for (let m = 0; m < 25; m++) {
        const y = gy0 + (gy1 - gy0) * ((m % 5) / 4), z = gz0 + (gz1 - gz0) * (((m / 5) | 0) / 4);
        const u = ((y - ay) * (cz - az) - (cy - ay) * (z - az)) / det, w = ((by - ay) * (z - az) - (y - ay) * (bz - az)) / det;
        if (u < -1e-3 || w < -1e-3 || u + w > 1.001) continue;
        const x = ax + u * (bx - ax) + w * (cx - ax); if (x > bx0 - 0.06 && x < xb) xb = x;
      }
    }
    if (xb > 8) xb = bx0 - C / 2;
    if (gz1 - gz0 < 0.04 || gy1 - gy0 < 0.03) continue;
    out.push({ x: xb - 0.004, y: (gy0 + gy1) / 2, z: s * (gz0 + gz1) / 2, hy: (gy1 - gy0) / 2, hz: (gz1 - gz0) / 2, fit: true });
  }
  if (out.length === 1) out.push({ ...out[0], z: -out[0].z });
  return out;
}

// The wing mirrors' glass (car frame), for the live mirrors: the procedural cars' from their own build (carModel.js:
// the housing's back), an imported car's measured from its body (what stands out past the side glass beside the
// windscreen's foot)
export function wingMirrors(model, def, geo, Lc) {
  const S = CAR_SPECS[model];
  if (S && S.ws0 != null && S.belt) {
    const l = def.L / 2, hw0 = def.W / 2, mx = S.ws0 - 0.08, cl = x => Math.max(0, Math.min(1, x));
    const beltAt = x => S.belt[1] + (S.belt[0] - S.belt[1]) * cl((x + l) / def.L);
    const r = S.endF, u = cl((Math.abs(mx) - (l - r)) / r), wAt = hw0 * Math.max(0.64, Math.pow(1 - u * u * u, 1 / 3));
    return [1, -1].map(s => ({ x: mx - MIRROR_BACK - 0.004, y: beltAt(mx) + 0.07, z: s * (wAt + 0.06), hy: MIRROR_GLASS[0], hz: MIRROR_GLASS[1], fit: true, oval: true }));
  }
  const p = geo?.attributes?.position?.array; if (!p) return [];
  // (v0.99) the housing: what stands out sideways past the door's shoulder above the waist; the glass fills its back
  const found = mirrorHousings(p, geo.index?.array, Lc);
  if (found.length) return found;
  const out = [], edge = Math.max(Lc.inner + 0.13, def.W / 2 - 0.2);
  for (const s of [1, -1]) {
    let x0 = 9, y0 = 9, y1 = -9, z0 = 9, z1 = -9, n = 0;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2] * s;
      if (z < edge || x < Lc.ws0 - 0.75 || x > Lc.ws0 + 0.35 || y < Lc.belt - 0.08 || y > Lc.belt + 0.4) continue;
      n++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    if (n < 4 || z1 - z0 < 0.05 || y1 - y0 < 0.04) continue;
    // the glass on the housing's back face (the outer part, past the arm): the extent of its rearmost few centimetres
    const zo = Math.max(edge, z0 + (z1 - z0) * 0.35), win = (x, y, z) => z >= zo && x >= Lc.ws0 - 0.75 && x <= Lc.ws0 + 0.35 && y >= Lc.belt - 0.08 && y <= Lc.belt + 0.4;
    let xb = 9; for (let i = 0; i < p.length; i += 3) if (win(p[i], p[i + 1], p[i + 2] * s)) xb = Math.min(xb, p[i]);
    let by0 = 9, by1 = -9, bz0 = 9, bz1 = -9;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2] * s;
      if (!win(x, y, z) || x > xb + 0.05) continue;
      by0 = Math.min(by0, y); by1 = Math.max(by1, y); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z);
    }
    if (xb > 8 || by1 - by0 < 0.03 || bz1 - bz0 < 0.04) { xb = x0; by0 = y0; by1 = y1; bz0 = zo; bz1 = z1; }
    out.push({ x: xb - 0.006, y: (by0 + by1) / 2, z: s * (bz0 + bz1) / 2, hy: Math.min(0.055, (by1 - by0) * 0.42), hz: Math.min(0.095, (bz1 - bz0) * 0.42) });
  }
  if (out.length === 1) out.push({ ...out[0], z: -out[0].z });   // (one found: the car's the same on the other side)
  return out;
}

// The cabin (car frame: +x forward, y up, +z right; the driver on the right). Everything that stays put is one mesh;
// the steering wheel (it turns), the column, the hands (they turn with it) and the arms are their own.
function buildCabin(Lc, T, mirrors) {
  const { eye, eyeX, ws0, ws1, belt, scut, dashTop, dashBack, inner, floor, roofY, roofEnd, rear, wheel, kind, driver: DZ, skin } = Lc;
  const P = new Parts(), out = { anchors: {} };
  const track = kind === 'sport', touring = kind === 'suv' || T === THEMES[1] || T === THEMES[4];
  const inlay = track ? [K.carbon, 0x464a50] : touring ? [K.veneer, 0x77452c] : [K.metal, T.accent];
  const light = track ? 0xe64629 : touring ? 0xda9956 : 0x4396be;
  const seatY = eye - (kind === 'sport' ? 0.78 : kind === 'suv' ? 0.8 : 0.79), seatX = eyeX + 0.06;
  // ---- the dashboard: a sleek low-cowl moulded shell across the car so the windscreen road view stays wide open
  const NZ = 46, rows = [], keys = [], bs = [];
  let profAt = null;
  for (let k = 0; k <= NZ; k++) {
    const z = -inner - 0.005 + (2 * inner + 0.01) * k / NZ, az = Math.abs(z);
    const b = 1 - sm(0.1, 0.27, Math.abs(z - DZ)), s = 1 - sm(0.1, 0.19, az), e = sm(inner - 0.25, inner - 0.01, az);
    const topH = dashTop + 0.032 * b - 0.016 * e, lip = dashBack - 0.03 * b + 0.05 * e, row = [], key = [];
    let lastY = 9;
    const pt = (x, y, kk) => { y = Math.min(y, lastY); lastY = y; row.push(V(x, y, z)); key.push(kk); };
    pt(ws0 + 0.09, scut - 0.03, 'top');
    for (let i = 0; i <= 8; i++) { const t = i / 8, ss = t * t * (3 - 2 * t); row.push(V(lerp(ws0 - 0.02, lip + 0.035, t), lerp(scut + 0.002, topH + 0.008, ss) + 0.006 * Math.sin(Math.PI * t), z)); key.push('top'); }
    lastY = topH + 0.008;
    for (let i = 1; i <= 6; i++) { const a = Math.PI / 2 + Math.PI * i / 6; row.push(V(lip + 0.035 + Math.cos(a) * 0.026, topH - 0.018 + Math.sin(a) * 0.026, z)); key.push('top'); }
    lastY = topH - 0.044;
    const rec = 0.02 + 0.03 * Math.max(b, s);
    pt(lip + 0.035 + rec, topH - 0.054, 'face'); pt(lip + 0.035 + rec, topH - 0.15, 'face');
    pt(lip + 0.03, topH - 0.16, 'face'); pt(lip + 0.03, topH - 0.16, 'accent'); pt(lip + 0.027, topH - 0.185, 'accent'); pt(lip + 0.027, topH - 0.185, 'face');
    pt(lip + 0.03 - 0.06 * s, topH - 0.245, 'face'); pt(lip - 0.09 * s, topH - 0.335, 'lower');
    pt(lip + 0.06 - 0.07 * s, Math.max(floor + 0.2, topH - 0.52), 'lower'); pt(lip + 0.24, floor + 0.04, 'lower');
    rows.push(row); keys.push(key); bs.push(Math.max(b, s));
    if (k === Math.round(NZ / 2)) profAt = { topH, lip };
  }
  const C = rows[0].length;
  // stitched seams: a fine contrasting thread along the front of the dash top, and round the instrument cowl
  {
    const thread = T.accent === 0xd12c2c ? 0xd12c2c : shade(T.top, 2.5), seam = [];
    for (let k = 1; k < NZ; k++) { const r = rows[k], q = r[9]; seam.push(V(q.x - 0.004, q.y + 0.0025, q.z)); }
    for (let i = 0; i + 1 < seam.length; i++) for (const f of [0.15, 0.6]) { const a = seam[i].clone().lerp(seam[i + 1], f), b = seam[i].clone().lerp(seam[i + 1], f + 0.3); P.add(along(cyl(0.0012, 0.0012, a, b, 4), a, b), K.cloth, thread); }
  }
  P.add(sheet(rows), 0, 0, i => {
    const r = Math.floor(i / C), c = i % C, kk = keys[r][c];
    return kk === 'top' ? [K.soft, T.top] : kk === 'face' ? [K.soft, T.trim] : kk === 'lower' ? [K.plastic, T.lower] : bs[r] > 0.5 ? [K.soft, T.trim] : inlay;
  });
  for (const r of [0, NZ]) {   // the dash's ends, where it meets the doors
    const z = rows[r][0].z, o = V(0, 0, z);
    P.add(plate(rows[r].map(p => [p.x, p.y]), o, V(1, 0, 0), V(0, 1, 0)), K.soft, T.trim);
  }
  // where things sit on it, in front of the driver (the binnacle) and in the middle (the stack)
  const dashAt = z => { const az = Math.abs(z), b = 1 - sm(0.1, 0.27, Math.abs(z - DZ)), s = 1 - sm(0.1, 0.19, az), e = sm(inner - 0.25, inner - 0.01, az);
    const topH = dashTop + 0.032 * b - 0.016 * e, lip = dashBack - 0.03 * b + 0.05 * e; return { topH, lip, rec: lip + 0.035 + 0.02 + 0.03 * Math.max(b, s) }; };
  if (kind !== 'van') {
    const line = [];
    for (let i = 0; i <= 24; i++) {
      const z = lerp(-inner + 0.06, -0.19, i / 24), d = dashAt(z);
      line.push(V(d.lip + 0.025, d.topH - 0.185, z));
    }
    P.add(tube(line, () => [0.0016, 0.0016], V(0, 1, 0), 6), K.glow, light);
  }
  const DB = dashAt(DZ), DS = dashAt(0), DE = dashAt(inner - 0.11);
  // the instruments under the cowl, tipped up to the eyes, with chrome rings round the dials
  out.anchors.cluster = { x: DB.rec - 0.005, y: DB.topH - 0.092, z: DZ, rx: -0.33, w: 0.32, h: 0.12 };
  out.anchors.screen = { x: DS.rec - 0.005, y: DS.topH - 0.095, z: 0, rx: -0.2, w: 0.205, h: 0.115 };
  {
    const A = out.anchors.cluster, M = new THREE.Matrix4().compose(V(A.x, A.y, A.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(A.rx, -Math.PI / 2, 0, 'YXZ')), _s);
    for (const dx of [-0.1, 0.1]) P.add(new THREE.TorusGeometry(0.0515, 0.0035, 8, 48).translate(dx, 0, 0.004).applyMatrix4(M), K.metal, T.accent === 0xd12c2c ? 0xb4bac4 : T.accent);
    P.add(rbox(0.012, 0.136, 0.36, 0.01).applyMatrix4(new THREE.Matrix4().compose(V(A.x + 0.008, A.y, A.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(A.rx, 0, 0, 'YXZ')), _s)), K.gloss, T.gloss);
    const S2 = out.anchors.screen;
    P.add(rbox(0.012, 0.134, 0.23, 0.012).applyMatrix4(new THREE.Matrix4().compose(V(S2.x + 0.008, S2.y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(S2.rx, 0, 0, 'YXZ')), _s)), K.gloss, T.gloss);
  }
  // air vents: a pair on the stack under the screen, a round one at each end of the dash
  const vent = (x, y, z, rz, w = 0.1) => {
    P.add(place(rbox(0.022, 0.052, w, 0.012), x, y, z, 0, 0, rz), K.gloss, T.gloss);
    for (let j = 0; j < 4; j++) P.add(place(rbox(0.006, 0.0045, w - 0.014, 0.002, 1), x - 0.012, y - 0.016 + j * 0.0107, z, 0, 0, rz), K.metal, shade(T.accent, 0.8));
    P.add(place(rbox(0.008, 0.012, 0.01, 0.004, 1), x - 0.017, y, z + w * 0.18, 0, 0, rz), K.metal, T.accent);
  };
  for (const z of [-0.065, 0.065]) vent(DS.lip + 0.005, DS.topH - 0.205, z, -0.75);
  for (const s of [1, -1]) {
    const z = s * (inner - 0.11), x = DE.rec - 0.01, y = DE.topH - 0.095;
    P.add(place(new THREE.TorusGeometry(0.036, 0.007, 8, 32), x, y, z, 0, Math.PI / 2, 0), K.metal, T.accent);
    P.add(place(new THREE.CylinderGeometry(0.034, 0.034, 0.01, 28), x + 0.006, y, z, 0, 0, Math.PI / 2), K.gloss, T.gloss);
    for (let j = -1; j <= 1; j++) P.add(place(rbox(0.006, 0.005, 0.06, 0.002, 1), x - 0.004, y + j * 0.016, z), K.metal, shade(T.accent, 0.75));
  }
  // climate: two dials either side of a row of buttons low on the stack, the hazard switch above them
  {
    const y = DS.topH - 0.29, x = DS.lip - 0.06;
    for (const z of [-0.08, 0.08]) {
      P.add(place(new THREE.CylinderGeometry(0.021, 0.023, 0.02, 28), x - 0.008, y + 0.005, z, 0, 0, 0.98), K.metal, T.accent);
      P.add(place(new THREE.CylinderGeometry(0.017, 0.017, 0.004, 24), x - 0.017, y + 0.011, z, 0, 0, 0.98), K.gloss, T.gloss);
    }
    for (let j = -1.5; j <= 1.5; j++) P.add(place(rbox(0.01, 0.014, 0.024, 0.004), x - 0.003, y, j * 0.028, 0, 0, -0.58), K.plastic, shade(T.trim, 0.8));
    P.add(place(rbox(0.01, 0.018, 0.026, 0.005), DS.lip - 0.035, DS.topH - 0.252, 0, 0, 0, -0.6), K.glow, 0x5a0e0a);
  }
  // the glovebox on the passenger side, its handle; the demister slot along the foot of the glass; speakers in the dash top
  {
    const zc = (-inner + 0.1 - 0.2) / 2, wz = (inner - 0.3) / 2, DG = dashAt(zc);
    if (wz > 0.08) { P.add(place(rbox(0.008, 0.1, wz * 2, 0.012), DG.lip + 0.024, DG.topH - 0.25, zc, 0, 0, -0.3), K.soft, shade(T.trim, 1.12)); P.add(place(rbox(0.012, 0.012, 0.07, 0.005), DG.lip + 0.022, DG.topH - 0.21, zc - wz * 0.3, 0, 0, -0.3), K.metal, T.accent); }
    P.add(place(rbox(0.026, 0.004, inner * 1.3, 0.002, 1), ws0 - 0.065, scut + 0.006, 0), K.gloss, T.gloss);
    for (const s of [1, -1]) P.add(place(new THREE.CircleGeometry(0.028, 24), ws0 - 0.1, scut + 0.006, s * (inner - 0.1), -Math.PI / 2, 0, 0), K.grille, shade(T.top, 0.7));
  }
  // ---- the doors: a sill rolling over to meet the glass, an upper panel, a chrome strip, a padded insert, the armrest
  // standing out under your elbow, the lower panel; the handle in its recess, the window switches, a speaker
  const zw = inner + 0.065, xB = eyeX - (kind === 'sport' ? 0.38 : 0.48), seatH = Math.min(seatY + 0.21, belt - 0.2);
  // (the door's top out past the trim to the body's side: the glass's rubber seal and the top of the skin)
  const ledge = skin != null && skin - zw - 0.01 > 0.015 ? skin - zw - 0.01 : 0;
  const door = (side, x0, x1, armX0, armX1, front) => {
    const rowsD = [], keysD = [], NX = 18;
    for (let i = 0; i <= NX; i++) {
      const x = lerp(x0, x1, i / NX), a = sm(armX0 - 0.04, armX0 + 0.12, x) * (1 - sm(armX1 - 0.14, armX1, x)), row = [], key = [];
      let lastY = 9;
      const pt = (y, d, kk) => { y = Math.min(y, lastY - 0.002); lastY = y; row.push(V(x, y, side * (zw - d))); key.push(kk); };
      if (ledge > 0) { pt(belt + 0.024, -0.01 - ledge, 'rub'); pt(belt + 0.022, -0.01 - ledge * 0.35, 'rub'); }
      pt(belt + 0.01, -0.01, 'sill'); pt(belt + 0.016, 0.015, 'sill'); pt(belt + 0.004, 0.042, 'sill'); pt(belt - 0.025, 0.055, 'sill');
      pt(belt - 0.026, 0.055, 'panel'); pt(belt - 0.095, 0.06, 'panel'); pt(belt - 0.096, 0.061, 'accent'); pt(belt - 0.11, 0.061, 'accent'); pt(belt - 0.111, 0.06, 'insert');
      pt(seatH + 0.07, 0.06 + 0.005 * a, 'insert'); pt(seatH + 0.025, 0.063 + 0.012 * a, 'insert');
      pt(seatH + 0.012, 0.065 + 0.025 * a, 'arm'); pt(seatH + 0.008, 0.065 + 0.085 * a, 'arm'); pt(seatH - 0.012, 0.065 + 0.11 * a, 'arm'); pt(seatH - 0.05, 0.065 + 0.1 * a, 'arm'); pt(seatH - 0.08, 0.062 + 0.03 * a, 'lower');
      pt(floor + 0.1, 0.06, 'lower'); pt(floor + 0.02, 0.04, 'lower');
      rowsD.push(row); keysD.push(key);
    }
    if (kind !== 'van' && x1 > x0 + 0.09)
      P.add(place(new THREE.BoxGeometry(x1 - x0 - 0.08, 0.0025, 0.002), (x0+x1)/2, belt - 0.11, side*(zw - 0.062)), K.glow, light);
    const CD = rowsD[0].length;
    P.add(sheet(rowsD), 0, 0, i => {
      const kk = keysD[Math.floor(i / CD)][i % CD];
      return kk === 'rub' ? [K.plastic, 0x141518] : kk === 'sill' ? [K.soft, T.top] : kk === 'panel' ? [K.soft, T.trim] : kk === 'accent' ? inlay : kk === 'insert' ? [K.leather, T.insert] : kk === 'arm' ? [K.leather, T.seat] : [K.plastic, T.lower];
    });
    P.add(plate(rowsD[0].map(p => [zw - side * p.z, p.y]), V(x0, 0, side * zw), V(0, 0, -side), V(0, 1, 0)), K.soft, T.trim);
    // handle in its recess, ahead of the armrest
    const hx = lerp(x0, x1, 0.78), hy = belt - 0.06;
    P.add(place(rbox(0.12, 0.045, 0.02, 0.012), hx, hy, side * (zw - 0.062)), K.gloss, T.gloss);
    P.add(place(rbox(0.085, 0.016, 0.014, 0.006), hx + 0.005, hy, side * (zw - 0.074)), K.metal, T.accent);
    // a speaker low in the door
    P.add(place(new THREE.CircleGeometry(0.068, 32), lerp(x0, x1, 0.72), floor + 0.17, side * (zw - 0.062), 0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0), K.grille, shade(T.lower, 0.7));
    P.add(place(new THREE.TorusGeometry(0.07, 0.004, 6, 36), lerp(x0, x1, 0.72), floor + 0.17, side * (zw - 0.064), 0, Math.PI / 2, 0), K.metal, shade(T.accent, 0.7));
    // the window switches on the driver's armrest
    if (front && side > 0) {
      P.add(place(rbox(0.11, 0.012, 0.05, 0.006), armX1 - 0.09, seatH + 0.02, side * (zw - 0.12)), K.gloss, T.gloss);
      for (let j = 0; j < 2; j++) P.add(place(rbox(0.018, 0.01, 0.02, 0.004), armX1 - 0.12 + j * 0.03, seatH + 0.03, side * (zw - 0.12)), K.plastic, shade(T.trim, 0.7));
    }
  };
  for (const s of [1, -1]) {
    door(s, xB, Math.max(dashBack + 0.3, ws0 + 0.02), eyeX - 0.12, eyeX + 0.42, true);   // (up to the pillar's foot: no gap under the mirror)
    if (rear) door(s, roofEnd + 0.12, xB - 0.04, roofEnd + 0.25, xB - 0.12, false);
  }
  // ---- pillars: ultra-slim A-pillars tucked out to the glass edge so apex sightlines stay open
  for (const s of [1, -1]) {
    const a0 = V(ws0 - 0.02, Math.max(belt, scut) - 0.01, s * (inner + 0.045)), a1 = V(ws1 + 0.025, roofY - 0.008, s * (inner - 0.005));
    const path = [0, 0.25, 0.5, 0.75, 1].map(t => a0.clone().lerp(a1, t));
    P.add(tube(path, t => [lerp(0.024, 0.016, t), lerp(0.015, 0.011, t)], V(0, 0, -s)), K.soft, shade(T.trim, 0.72));
    const b0 = V(xB, belt - 0.03, s * (inner + 0.03)), b1 = V(xB - 0.03, roofY - 0.01, s * (inner - 0.02));
    P.add(tube([b0, b0.clone().lerp(b1, 0.5), b1], () => [0.055, 0.028], V(0, 0, -s)), K.plastic, shade(T.roof, 0.8));
    // the belt from its anchor on the pillar down beside the seat
    const anchor = V(xB + 0.02, eye + 0.02, s * (inner - 0.015)), foot = V(seatX - 0.12, seatY + 0.06, s * (DZ + 0.24));
    P.add(along(new THREE.BoxGeometry(0.045, anchor.distanceTo(foot), 0.004), anchor, foot), K.cloth, 0x202124);
    P.add(place(rbox(0.035, 0.05, 0.012, 0.005), anchor.x, anchor.y + 0.01, anchor.z - s * 0.005), K.metal, 0x777b82);
    const c0 = V(roofEnd + 0.3, belt, s * (inner + 0.02)), c1 = V(roofEnd + 0.04, roofY - 0.015, s * (inner - 0.04));
    P.add(tube([c0, c0.clone().lerp(c1, 0.5), c1], t => [lerp(0.13, 0.08, t), 0.03], V(0, 0, -s)), K.fabric, shade(T.roof, 0.75));
    if (s < 0 || rear) {   // grab handles (not over the driver)
      const gx = s < 0 ? eyeX + 0.12 : xB - 0.32, gy = roofY - 0.02, gz = s * (inner - 0.03);
      P.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(gx - 0.11, gy, gz), V(gx - 0.085, gy - 0.045, gz - s * 0.02), V(gx + 0.085, gy - 0.045, gz - s * 0.02), V(gx + 0.11, gy, gz)]), 16, 0.009, 8), K.plastic, shade(T.roof, 0.75));
    }
  }
  // ---- the headlining, flush sun visors, compact overhead console, and high-tucked frameless rear-view mirror
  {
    const hr = [], NXh = 14, NZh = 24;
    for (let i = 0; i <= NXh; i++) {
      const x = lerp(ws1 + 0.035, roofEnd - 0.02, i / NXh), front = 1 - sm(0, 0.12, i / NXh), row = [];
      for (let j = 0; j <= NZh; j++) { const z = lerp(-(inner + 0.04), inner + 0.04, j / NZh), q = Math.abs(z) / (inner + 0.04); row.push(V(x, roofY - 0.006 - 0.05 * Math.pow(q, 6) - 0.01 * front, z)); }
      hr.push(row);
    }
    P.add(sheet(hr), K.fabric, T.roof);
    P.add(place(rbox(0.15, 0.022, 0.2, 0.01), ws1 - 0.085, roofY - 0.019, 0), K.plastic, shade(T.roof, 0.7));
    for (const z of [-0.055, 0.055]) P.add(place(rbox(0.045, 0.005, 0.065, 0.003), ws1 - 0.085, roofY - 0.031, z), K.gloss, 0x2a2926);
    P.add(place(rbox(0.014, 0.005, 0.026, 0.003), ws1 - 0.05, roofY - 0.031, 0), K.glow, 0x3a0c08);
    for (const s of [1, -1]) {
      P.add(place(rbox(0.15, 0.01, 0.31, 0.005), ws1 - 0.095, roofY - 0.013, s * 0.385, 0, 0, -0.02), K.fabric, shade(T.roof, 0.93));
      P.add(place(new THREE.CylinderGeometry(0.0035, 0.0035, 0.045, 8), ws1 - 0.04, roofY - 0.018, s * 0.2, Math.PI / 2, 0, 0), K.plastic, shade(T.roof, 0.6));
    }
    const tanA = (roofY - scut) / Math.max(0.05, ws0 - ws1), mx = ws1 + 0.035, my = roofY - 0.025 * tanA - 0.048;
    const dirX = eyeX - mx, dirZ = DZ - 0.02, ry = Math.atan2(dirZ, -dirX), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, -0.08, 'YXZ'));
    P.add(rbox(0.026, 0.064, 0.25, 0.022, 4).applyMatrix4(new THREE.Matrix4().compose(V(mx, my, 0.02), q, _s)), K.plastic, 0x111215);
    { const a = V(mx + 0.006, my + 0.026, 0.02), b = V(mx + 0.026, my + 0.052, 0.02); P.add(along(cyl(0.005, 0.007, a, b), a, b), K.plastic, 0x111215); }
    const nrm = V(-1, 0, 0).applyQuaternion(q), cen = V(mx, my, 0.02).addScaledVector(nrm, 0.0142);
    out.anchors.mirrors = [{ c: cen, n: nrm, w: 0.117, h: 0.028, r: 0.02, u: [0.7, 0.3], v: [0.2, 0.8] }];
  }
  // (each wing mirror's glass turned part way towards the driver, framed cleanly onto the lanes behind)
  for (const m of mirrors) {
    // (a glass fitted to its housing's back faces straight back, as the housing does: it's the view that's aimed, below)
    const c = V(m.x - (m.fit ? 0 : 0.01), m.y, m.z), n = m.fit ? V(-1, 0, 0) : V(-1, 0, 0).multiplyScalar(0.45).add(V(eyeX, eye, DZ).sub(c).setY(0).normalize().multiplyScalar(0.55)).normalize();
    out.anchors.mirrors.push({ c, n, w: m.hz, h: m.hy, r: Math.min(m.hz, m.hy) * 0.5, oval: !!m.oval, u: m.z > 0 ? [0.36, 0.02] : [0.98, 0.64], v: [0.18, 0.78] });
    // (v1.7.13) a procedural car's mirror on its sail, the black corner of the window it's bolted to, and its arm out to
    // the housing, so from the seat it stands on the door rather than hanging in the air
    if (m.fit && skin != null) {
      const s = Math.sign(m.z), zs = skin - 0.012, mx = m.x + MIRROR_BACK + 0.004, top = m.y + 0.03, base = belt + 0.02;
      P.add(plate([[0, 0], [0.22, 0], [0.05, top - base], [0.015, top - base]], V(ws0 + 0.01, base, s * zs), V(-1, 0, 0), V(0, 1, 0)), K.plastic, 0x141518);
      P.add(plate([[0, 0], [0.22, 0], [0.05, top - base], [0.015, top - base]], V(ws0 + 0.01, base, s * (zs - 0.012)), V(-1, 0, 0), V(0, 1, 0)), K.plastic, 0x1b1c20);
      const len = Math.abs(m.z) - 0.07 - zs;
      if (len > 0.01) P.add(place(rbox(0.06, 0.032, len + 0.02, 0.012), mx, m.y - 0.022, s * (zs + len / 2)), K.plastic, 0x141518);
    }
  }
  // ---- seats: a cushion with bolsters either side of a stitched insert, a backrest shaped round your back, a
  // headrest on chrome posts; the base under it; a bench behind where there's a back seat
  const seat = (zc, wHalf, rearBench) => {
    const sport = kind === 'sport' && !rearBench, recl = sport ? 0.3 : 0.22, bol = sport ? 0.055 : 0.025, sx = rearBench ? Math.max(roofEnd + 0.4, eyeX - 0.85) : seatX, sy = rearBench ? seatY - 0.03 : seatY;
    const prof = [[-1.06, -0.09], [-1.04, 0.0], [-0.97, 0.04 + bol], [-0.82, 0.045 + bol], [-0.64, 0.004], [-0.58, -0.006], [0, 0.006], [0.58, -0.006], [0.64, 0.004], [0.82, 0.045 + bol], [0.97, 0.04 + bol], [1.04, 0.0], [1.06, -0.09]];
    const ins = i => Math.abs(prof[i][0]) < 0.6;
    const cx = [sx + 0.37, sx + 0.355, sx + 0.32, sx + 0.22, sx + 0.12, sx + 0.02, sx - 0.06, sx - 0.1];
    const cr = cx.map((x, i) => { const f = i === 0 ? 0.55 : i === 1 ? 0.9 : 1, top = sy + 0.06 - (i === 0 ? 0.04 : i === 1 ? 0.012 : 0) - (i > 4 ? 0.01 : 0); return prof.map(([w, h]) => V(x, top + h * f, zc + w * wHalf * f)); });
    P.add(sheet(cr), 0, 0, i => ins(i % prof.length) ? [K.leather, T.insert] : [K.leather, T.seat]);
    const bH = rearBench ? 0.55 : 0.62, br = [];
    for (let i = 0; i <= 9; i++) {
      const h = bH * i / 9, top = i === 9 ? 0.55 : i === 8 ? 0.9 : 1, bx = sx - 0.08 - h * Math.sin(recl), by = sy + 0.06 + h * Math.cos(recl), nx = Math.cos(recl), ny = Math.sin(recl);
      const bb = (sport ? 0.07 : 0.035) * (1 - 0.5 * h / bH), row = [];
      for (const [w, d] of [[-1.05, -0.09], [-1.03, 0.0], [-0.96, 0.05 + bb], [-0.8, 0.055 + bb], [-0.63, 0.008], [-0.57, 0.0], [0, 0.012], [0.57, 0.0], [0.63, 0.008], [0.8, 0.055 + bb], [0.96, 0.05 + bb], [1.03, 0.0], [1.05, -0.09]]) row.push(V(bx + nx * d * top, by + ny * d * top - (i === 9 ? 0.02 : 0), zc + w * wHalf * top));
      br.push(row);
    }
    P.add(sheet(br), 0, 0, i => ins(i % 13) ? [K.leather, T.insert] : [K.leather, T.seat]);
    const back = br.map(r => [r[0], r[r.length - 1]].map(p => p.clone()));   // (the back of the backrest)
    P.add(sheet(back.map(([a, b]) => [a, a.clone().lerp(b, 0.5).add(V(-0.03, 0, 0)), b])), K.plastic, T.lower);
    P.add(place(rbox(0.46, 0.1, wHalf * 2 - 0.04, 0.03), sx + 0.13, sy - 0.1, zc), K.plastic, T.lower);
    if (!rearBench) {
      const hx = sx - 0.08 - (bH + 0.12) * Math.sin(recl), hy = sy + 0.06 + (bH + 0.12) * Math.cos(recl);
      P.add(place(rbox(0.1, 0.165, 0.26, 0.045, 4), hx, hy, zc, 0, 0, recl * 0.7), K.leather, T.seat);
      for (const dz of [-0.07, 0.07]) { const a = V(hx + 0.01, hy - 0.06, zc + dz), b = V(hx + 0.035, hy - 0.14, zc + dz); P.add(along(cyl(0.0055, 0.0055, a, b, 8), a, b), K.metal, 0xc0c4ca); }
    }
  };
  seat(DZ, 0.25, false); seat(-DZ, 0.25, false);
  if (rear) seat(0, inner - 0.08, true);
  // ---- the centre console from the stack back between the seats: the gear selector in its gaiter, the cupholders,
  // the parking brake switch, the armrest
  {
    const ct = seatY + 0.14, x0 = Math.min(DS.lip - 0.02, dashBack), x1 = eyeX - 0.38, cr = [];
    for (let i = 0; i <= 12; i++) {
      const x = lerp(x0, x1, i / 12), rise = 1 - sm(0, 0.25, (x0 - x)), top = ct + rise * Math.max(0, Math.min(0.12, DS.topH - 0.32 - ct)), row = [];
      for (const [w, h] of [[-1, -1], [-1, 0.75], [-0.9, 0.95], [-0.6, 1.02], [0, 1.04], [0.6, 1.02], [0.9, 0.95], [1, 0.75], [1, -1]]) row.push(V(x, h < 0 ? floor : top - (1.04 - h) * 0.18, w * 0.12));
      cr.push(row);
    }
    P.add(sheet(cr), 0, 0, i => { const c = i % 9; return c >= 2 && c <= 6 ? [K.soft, T.trim] : [K.plastic, T.lower]; });
    const gx = dashBack - 0.27;
    P.add(place(rbox(0.16, 0.012, 0.12, 0.012), gx, ct + 0.012, 0), K.gloss, T.gloss);
    const gaiter = new THREE.LatheGeometry([0.046, 0.044, 0.038, 0.03, 0.022, 0.016, 0.013].map((r, i) => new THREE.Vector2(r + (i % 2) * 0.002, i * 0.013)), 24);
    P.add(place(gaiter, gx, ct + 0.016, 0, 0, 0, 0.18), K.leather, T.seat);
    const knob = new THREE.LatheGeometry([[0.001, 0], [0.016, 0.004], [0.022, 0.018], [0.024, 0.032], [0.02, 0.045], [0.01, 0.052], [0.001, 0.053]].map(([r, y]) => new THREE.Vector2(r, y)), 24);
    P.add(place(knob, gx - 0.016, ct + 0.096, 0, 0, 0, 0.18), K.leather, T.wheel);
    P.add(place(new THREE.TorusGeometry(0.017, 0.0028, 6, 28), gx - 0.014, ct + 0.1, 0, Math.PI / 2, 0, 0.18), K.metal, T.accent);
    for (const z of [-0.045, 0.045]) { P.add(place(new THREE.CylinderGeometry(0.034, 0.034, 0.004, 28), gx - 0.19, ct + 0.012, z), K.gloss, 0x050506); P.add(place(new THREE.TorusGeometry(0.035, 0.003, 6, 28), gx - 0.19, ct + 0.014, z, Math.PI / 2, 0, 0), K.metal, T.accent); }
    P.add(place(rbox(0.03, 0.01, 0.022, 0.004), gx - 0.09, ct + 0.016, 0.065), K.plastic, 0x151517);
    P.add(place(rbox(0.32, 0.075, 0.2, 0.032, 4), eyeX - 0.08, seatY + 0.215, 0), K.leather, T.seat);
  }
  // the floor (carpet), rising up the toe board under the dash
  {
    const fr = [], xF = ws0 + 0.05, xR = rear ? roofEnd + 0.1 : eyeX - 0.7;
    for (let i = 0; i <= 10; i++) { const x = lerp(xR, xF, i / 10), toe = sm(dashBack + 0.1, ws0, x); fr.push([-1, 1].map(s => V(x, floor + toe * Math.max(0.05, scut - floor - 0.35), s * (inner + 0.06)))); }
    P.add(sheet(fr), K.carpet, T.carpet);
  }
  // the static cabin, all one mesh
  out.static = P.merge();
  // ---- the steering wheel: a stitched leather rim with thumb grips at a quarter to three, a padded centre with its
  // badge, three spokes with their buttons; behind it the column shroud and the stalks. Built about the wheel's
  // centre, the column along +x
  const wr = wheel.r, Wp = new Parts();
  Wp.add(new THREE.TorusGeometry(wr, 0.0178, 14, 72).rotateY(Math.PI / 2), K.leather, T.wheel);
  for (const a0 of [0, Math.PI]) Wp.add(new THREE.TorusGeometry(wr, 0.0208, 12, 16, 0.8).rotateZ(a0 - 0.4).rotateY(Math.PI / 2), K.leather, shade(T.wheel, 1.15));
  Wp.add(place(rbox(0.044, 0.1, 0.13, 0.03, 3), -0.014, -0.006, 0), K.soft, shade(T.wheel, 1.1));
  Wp.add(place(new THREE.CylinderGeometry(0.0135, 0.0135, 0.004, 24), -0.037, 0.004, 0, 0, 0, Math.PI / 2), K.metal, 0xc8ccd2);
  for (const s of [1, -1]) {
    const len = wr - 0.072;
    Wp.add(place(rbox(0.018, 0.04, len, 0.008), -0.004, -0.02, s * (0.064 + len / 2)), K.soft, T.wheel);
    Wp.add(place(rbox(0.004, 0.007, len - 0.02, 0.002, 1), -0.014, -0.006, s * (0.064 + len / 2)), K.metal, T.accent);
    for (let j = 0; j < 3; j++) Wp.add(place(rbox(0.006, 0.013, 0.015, 0.003), -0.0145, -0.027, s * (0.078 + j * 0.02)), K.gloss, 0x202124);
  }
  Wp.add(place(rbox(0.018, wr - 0.065, 0.05, 0.01), -0.004, -(0.052 + (wr - 0.065) / 2), 0), K.soft, T.wheel);
  Wp.add(place(rbox(0.004, wr - 0.09, 0.012, 0.003, 1), -0.0135, -(0.052 + (wr - 0.065) / 2), 0), K.metal, T.accent);
  Wp.add(place(new THREE.CylinderGeometry(0.05, 0.064, 0.05, 24), 0.026, -0.004, 0, 0, 0, Math.PI / 2), K.plastic, 0x141415);
  // The stitching follows the driver's side of the rim. Keep the detailing in the wheel batch.
  const thread = track ? 0xf14c35 : touring ? 0xd8b393 : 0x93999e;
  for (let i = 0; i < 108; i++) {
    const a = 2 * Math.PI * i / 108, grip = Math.abs(Math.cos(a)) < 0.38;
    const r = wr - (grip ? 0.012 : 0.01);
    Wp.add(place(new THREE.BoxGeometry(0.0016, 0.0015, 0.0065), grip ? -0.0168 : -0.0146,
      Math.cos(a)*r, Math.sin(a)*r, a + 0.18), K.fabric, thread);
  }
  if (track) {
    Wp.add(new THREE.TorusGeometry(wr, 0.0186, 16, 6, 0.095).rotateZ(Math.PI/2 - 0.0475).rotateY(Math.PI/2), K.leather, light);
    for (const side of [-1, 1]) {
      Wp.add(place(rbox(0.008, 0.133, 0.035, 0.004), 0.048, 0.034, side*0.118, -side*0.16), K.metal, 0x989ca4);
      Wp.add(place(rbox(0.012, 0.022, 0.08, 0.004), 0.047, 0, side*0.079), K.plastic, T.wheel);
      Wp.add(place(new THREE.BoxGeometry(0.001, 0.003, 0.015), 0.0435, 0.078, side*0.111), K.glow, 0xe5ebf6);
      if (side > 0) Wp.add(place(new THREE.BoxGeometry(0.001, 0.015, 0.003), 0.0434, 0.078, side*0.111), K.glow, 0xe5ebf6);
    }
  }
  // Recessed centre medallion, twin chevrons and backlit rocker markings.
  Wp.add(place(new THREE.CylinderGeometry(0.011,0.011,0.002,24),-0.039,0.004,0,0,0,Math.PI/2),K.gloss,T.gloss);
  for (const side of [-1,1]) {
    for (const y of [0.002,0.007]) Wp.add(place(new THREE.BoxGeometry(0.0015,0.0018,0.008),-0.0405,y,side*0.0035,side*0.44),K.metal,0xe3e5e9);
    for (let j=0;j<3;j++) {
      const z = side*(0.078+j*0.02);
      Wp.add(place(new THREE.BoxGeometry(0.001,0.0014,0.007),-0.018,-0.027,z),K.glow,0xaebfcd);
      if (j === 2) Wp.add(place(new THREE.BoxGeometry(0.001,0.007,0.0014),-0.018,-0.027,z),K.glow,0xaebfcd);
    }
  }
  out.wheel = Wp.merge();
  const Cp = new Parts();
  Cp.add(place(rbox(0.26, 0.085, 0.11, 0.036, 4), 0.17, -0.012, 0), K.plastic, 0x161618);
  for (const s of [1, -1]) {
    const a = V(0.075, 0.004, s * 0.05), b = V(0.05, -0.012, s * 0.18);
    Cp.add(along(cyl(0.0055, 0.0065, a, b), a, b), K.plastic, 0x1a1a1c);
    Cp.add(place(new THREE.CapsuleGeometry(0.0085, 0.028, 4, 10), b.x, b.y, b.z, Math.PI / 2, 0, 0), K.plastic, 0x1a1a1c);
    Cp.add(place(new THREE.CylinderGeometry(0.0092, 0.0092, 0.006, 12), b.x, b.y, b.z - s * 0.012, Math.PI / 2, 0, 0), K.metal, T.accent);
  }
  out.column = Cp.merge();
  // ---- the hands, gripping the rim just above a quarter to three (v1.4.4: where they're taught to go): each finger curled round the rim, the palm and the back of the hand
  // behind it, the thumb along the rim towards the top; the wrist where the sleeve begins (`wrist`, wheel frame)
  out.hands = [];
  for (const side of [1, -1]) {
    const th = side * HAND_REST, t = V(0, -Math.sin(th), Math.cos(th)), o = V(0, Math.cos(th), Math.sin(th)), ax = V(1, 0, 0), Gp = o.clone().multiplyScalar(wr);
    const B = new THREE.Matrix4().makeBasis(o, ax, new THREE.Vector3().crossVectors(o, ax)).setPosition(Gp), H = new Parts();   // (third axis = -t)
    // (in this frame x is out from the rim's centre line, y along the column, towards the dash; z along the rim, towards
    // the top of the wheel for both hands. The rim's tube is r 0.018 round the origin)
    const SK = 0xb48265, knuckle = (u, a, b) => 1 + 0.07 * Math.exp(-((u - a) * (u - a)) / 0.004) + 0.06 * Math.exp(-((u - b) * (u - b)) / 0.004);
    // the fingers: index beside the thumb, then middle, ring and little; each from its knuckle over the rim and curled
    // round it, three joints, tapering to a rounded tip
    [[0.021, 0.0092, 2.25], [0.0015, 0.0097, 2.45], [-0.0175, 0.009, 2.3], [-0.0345, 0.0079, 2.05]].forEach(([zo, r, end]) => {
      const z = side * zo, path = [];
      for (let i = 0; i <= 18; i++) {
        const u = i / 18, a = -1.05 + (end + 1.05) * u, R = 0.0185 + r * 0.9 + 0.011 * Math.max(0, 1 - u * 3.2);
        path.push(V(Math.cos(a) * R, Math.sin(a) * R, z * (1 - 0.08 * u)));
      }
      H.add(tube(path, u => { const k = knuckle(u, 0.36, 0.7) * (u > 0.86 ? Math.sqrt(Math.max(0.12, 1 - ((u - 0.86) / 0.14) ** 2)) : 1) * (1 - 0.16 * u); return [r * 0.88 * k, r * k]; }, V(0, 0, 1), 14).applyMatrix4(B), K.skin, SK);
    });
    // the palm and the back of the hand: from the wrist to the knuckles, wider and flatter towards the fingers
    const hand = [];
    for (let i = 0; i <= 8; i++) { const u = i / 8; hand.push(V(lerp(0.031, 0.0215, u), lerp(-0.088, -0.034, u), side * lerp(0.002, -0.005, u))); }
    H.add(tube(hand, u => [lerp(0.0145, 0.0125, u) * (1 + 0.12 * Math.sin(u * Math.PI)), lerp(0.026, 0.044, Math.min(1, u * 1.25))], V(0, 0, 1), 20).applyMatrix4(B), K.skin, SK);
    // the knuckles' line, rounding the back of the hand into the fingers
    H.add(tube([V(0.03, -0.031, side * 0.03), V(0.031, -0.03, 0), V(0.028, -0.032, -side * 0.036)], () => [0.0105, 0.009], V(0, 1, 0), 12).applyMatrix4(B), K.skin, SK);
    // the thumb: from the heel of the hand along the rim towards the top of the wheel, two joints, the tip over the rim
    const thumb = [V(0.026, -0.066, side * 0.024), V(0.024, -0.05, side * 0.036), V(0.02, -0.036, side * 0.046), V(0.013, -0.025, side * 0.056), V(0.006, -0.019, side * 0.065), V(0.001, -0.016, side * 0.073)];
    H.add(tube(thumb, u => { const k = (1 + 0.08 * Math.exp(-((u - 0.55) ** 2) / 0.006)) * (u > 0.82 ? Math.sqrt(Math.max(0.15, 1 - ((u - 0.82) / 0.18) ** 2)) : 1); return [0.0108 * k * (1 - 0.18 * u), 0.0115 * k * (1 - 0.15 * u)]; }, V(0, 1, 0), 14).applyMatrix4(B), K.skin, SK);
    // (v1.7.13) and where Cal's own hand goes (fpArms.js DriveArms): its palm on the outside of the rim, the knuckles
    // towards the dash, the palm facing in, all in the wheel's frame
    const rot = new THREE.Matrix4().extractRotation(B);
    out.hands.push({ geo: H.merge(), wrist: V(0.031, -0.088, 0).applyMatrix4(B), palm: V(0.024, -0.056, 0).applyMatrix4(B),
      F: V(-0.17, 1, 0).normalize().applyMatrix4(rot), N: V(-1, 0, 0).applyMatrix4(rot), rimC: Gp.clone(), rimT: t.clone(), rimR: 0.018 });
  }
  return out;
}

export class Cockpit {
  constructor(G) {
    this.G = G; this.scene = G.scene; this.cache = new Map(); this.layouts = new Map(); this.cur = null; this.seen = false; this.frame = 0;
    this.driveArms = new DriveArms(G);
    this.f1 = new F1Cockpit(G, this.driveArms);   // (v1.7.19: the F1 car's seat, its wheel, halo and display)   // (v1.7.13: Cal's own arms on the wheel, every car: here and heroCars.js)
    // the instruments and the centre screen, drawn on canvases
    this.clusterC = Object.assign(document.createElement('canvas'), { width: 1024, height: 384 });   // (drawn at twice its 512 x 192 layout: crisp on a phone's screen)
    this.screenC = Object.assign(document.createElement('canvas'), { width: 512, height: 288 });
    this.clusterT = new THREE.CanvasTexture(this.clusterC); this.clusterT.colorSpace = THREE.SRGBColorSpace;
    this.screenT = new THREE.CanvasTexture(this.screenC); this.screenT.colorSpace = THREE.SRGBColorSpace;
    this.wipe = uniform(1);
    this.glowP = uniform(new THREE.Vector3()); this.mat = cabinMaterial(this.glowP);
    // the mirrors: a wide rear-bumper camera clear of the car's own body/roof, drawn every few frames (not on low)
    const q = G.quality || 'medium';
    this.mirrorEvery = q === 'low' || G.Q?.get?.('mirrors') === '0' ? 0 : q === 'high' ? 2 : 3;
    this.mcam = new THREE.PerspectiveCamera(50, 3.0, 0.3, 220); this.mcam.layers.enable(4);   // (the moving things' layer: sunShadow.js DYN_LAYER)
    if (this.mirrorEvery && typeof document !== 'undefined' && G.renderer) {
      this.mrt = q === 'high' ? new THREE.RenderTarget(576, 192, { type: THREE.HalfFloatType }) : new THREE.RenderTarget(384, 128, { type: THREE.HalfFloatType });   // (v1.4.4: sharper on high)
    }
    this.mirrorMat = mirrorMaterial(this.mrt?.texture);
  }
  // the cabin's layout for a model: an imported car's measured from its body once it has loaded (cached)
  layout(model, def) {
    let L = this.layouts.get(model); if (L) return L;
    const geo = this.G.vehicleRenderer?.meshes?.[model]?.geometry, lines = CAR_SPECS[model] ? null : bodyLines(geo, def);
    L = cabinLayout(model, def, lines);
    L.mirrors = wingMirrors(model, def, geo, L);
    if (CAR_SPECS[model] || geo) this.layouts.set(model, L);
    return L;
  }
  build(model, def) {
    const Lc = this.layout(model, def), T = themeFor(model, def, Lc), t0 = performance.now();
    const B = buildCabin(Lc, T, Lc.mirrors), grp = new THREE.Group(); grp.matrixAutoUpdate = false;
    const eyeP = V(Lc.eyeX, Lc.eye, Lc.driver);
    // the wheel in its place (for its occlusion), then everything's occlusion against the static cabin
    const { wheel } = Lc, piv = new THREE.Group(); piv.position.set(wheel.x, wheel.y, wheel.z);
    _e.set(0, 0, -wheel.tilt, 'YXZ'); piv.quaternion.setFromEuler(_e); piv.updateMatrix();
    const wheelInCar = B.wheel.clone().applyMatrix4(piv.matrix);
    bakeAO([B.static], Lc, eyeP, [B.static]);
    bakeAO([wheelInCar], Lc, eyeP, [B.static]);
    B.wheel.attributes.ka.array.set(wheelInCar.attributes.ka.array); B.wheel.attributes.ka.needsUpdate = true;
    // (normals turned to the eye in the car frame, back into the wheel's)
    { const inv = new THREE.Matrix3().getNormalMatrix(new THREE.Matrix4().copy(piv.matrix).invert()), n = wheelInCar.attributes.normal, nb = B.wheel.attributes.normal, v = new THREE.Vector3();
      for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i).applyMatrix3(inv).normalize(); nb.setXYZ(i, v.x, v.y, v.z); } nb.needsUpdate = true; }
    wheelInCar.dispose();
    for (const g of [B.column, ...B.hands.map(h => h.geo)]) { const a = g.attributes.ka; for (let i = 0; i < a.count; i++) a.setY(i, 0.72); }
    const stat = new THREE.Mesh(B.static, this.mat); stat.frustumCulled = false; grp.add(stat);
    // the instruments and the screen
    const mk = (A, tex) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(A.w, A.h), glowMat(tex)); _e.set(A.rx, -Math.PI / 2, 0, 'YXZ'); m.quaternion.setFromEuler(_e); m.position.set(A.x, A.y, A.z); m.frustumCulled = false; grp.add(m); return m; };
    mk(B.anchors.cluster, this.clusterT); mk(B.anchors.screen, this.screenT);
    // the mirrors' glass: rounded, each mapped to its slice of the rear view, flipped
    for (const M of B.anchors.mirrors) {
      const outline = M.oval ? Array.from({ length: 28 }, (_, i) => [Math.cos(i / 28 * Math.PI * 2) * M.w, Math.sin(i / 28 * Math.PI * 2) * M.h]) : roundRect(M.w, M.h, M.r);
      const g = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([a, b]) => new THREE.Vector2(a, b))));
      const wAx = new THREE.Vector3().crossVectors(V(0, 1, 0), M.n).normalize(), hAx = new THREE.Vector3().crossVectors(M.n, wAx).normalize();
      const p = g.attributes.position, uvA = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const a = p.getX(i), b = p.getY(i), fu = (a + M.w) / (2 * M.w), fv = (b + M.h) / (2 * M.h);
        p.setXYZ(i, M.c.x + wAx.x * a + hAx.x * b, M.c.y + wAx.y * a + hAx.y * b, M.c.z + wAx.z * a + hAx.z * b);
        // (the glass's -z end shows what's behind on the left of the car: the rear camera's right)
        const u0 = wAx.z >= 0 ? M.u[0] : M.u[1], u1 = wAx.z >= 0 ? M.u[1] : M.u[0];
        uvA.setXY(i, lerp(u0, u1, fu), lerp(M.v[0], M.v[1], fv));
      }
      const m = new THREE.Mesh(g, this.mirrorMat); m.frustumCulled = false; grp.add(m);
    }
    // the wheel: column pivot (tilt) → turn (steering) → rim, spokes, hands
    const turn = new THREE.Group(); piv.add(turn);
    const wm = new THREE.Mesh(B.wheel, this.mat); wm.frustumCulled = false; turn.add(wm);
    const cm = new THREE.Mesh(B.column, this.mat); cm.frustumCulled = false; piv.add(cm);
    // (v0.93) each hand on its own pivot about the column, not fixed to the rim: it rides the wheel while it holds
    // on and lets go to grip again further round (place(): push-pull, as you're taught to steer)
    const hands = B.hands.map(h => { const hg = new THREE.Group(); const m = new THREE.Mesh(h.geo, this.mat); m.frustumCulled = false; hg.add(m); Object.assign(hg.userData, { wrist: h.wrist, palm: h.palm, F: h.F, N: h.N, rimC: h.rimC, rimT: h.rimT, rimR: h.rimR }); piv.add(hg); return hg; });
    grp.add(piv);
    // the arms: forearm (sleeve), cuff, the wrist's skin, upper arm, each a unit tapered cylinder stretched per frame
    const limb = (rt, rb, hex, kind, bulge = 0, at = 0.5) => {
      // (smooth and round, 28 sides, with a little swell: the forearm's muscle below the elbow, the sleeve's slack)
      const cg = new THREE.CylinderGeometry(1, 1, 1, 28, 10, true), pa = cg.attributes.position;
      for (let i = 0; i < pa.count; i++) { const u = pa.getY(i) + 0.5, r = lerp(rb, rt, u) * (1 + bulge * Math.exp(-((u - at) ** 2) / 0.06)); pa.setX(i, pa.getX(i) * r); pa.setZ(i, pa.getZ(i) * r); }
      cg.computeVertexNormals();
      const P = new Parts(); P.add(cg, kind, hex); const g = P.merge(); const a = g.attributes.ka; for (let i = 0; i < a.count; i++) a.setY(i, 0.62); const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; grp.add(m); return m; };
    // (each cylinder's top towards the elbow: the forearm narrowing to the wrist, the upper arm to the elbow)
    const arms = [0, 1].map(() => ({ fore: limb(0.047, 0.039, 0x314958, K.cloth, 0.1, 0.72), cuff: limb(0.042, 0.043, 0x26394a, K.cloth, 0.05), wrist: limb(0.029, 0.025, 0xb48265, K.skin, 0.04), upper: limb(0.051, 0.056, 0x314958, K.cloth, 0.07, 0.45) }));
    // the windscreen's glass and the wipers (an arm and a blade each, parked along the foot of the glass)
    const { ws0, ws1, scut, roofY, inner } = Lc;
    const gw = inner * 2 - 0.1, gl = Math.hypot(ws0 - ws1, roofY - scut);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(gl, gw), glassMatReal(this.wipe));
    { const al = Math.atan2(roofY - scut, ws0 - ws1), up = V(-Math.cos(al), Math.sin(al), 0), outV = V(Math.sin(al), Math.cos(al), 0);
      glass.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up, V(0, 0, 1), outV));
      glass.position.set((ws0 + ws1) / 2, (roofY - 0.04 + scut) / 2, 0).addScaledVector(outV, -0.03); }
    glass.renderOrder = 5; glass.frustumCulled = false; grp.add(glass);
    const wipers = [-0.32, 0.12].map(z => {
      const p = new THREE.Group(); p.position.set(ws0 - 0.05, scut + 0.02, z);
      const P = new Parts(); P.add(rbox(0.01, 0.008, 0.46, 0.003, 1).translate(0, 0, 0.23), K.plastic, 0x0b0b0c); P.add(rbox(0.006, 0.016, 0.5, 0.003, 1).translate(0.004, 0.004, 0.27), K.rubber, 0x070708);
      const g = P.merge(); const a = g.attributes.ka; for (let i = 0; i < a.count; i++) a.setY(i, 0.9);
      const b = new THREE.Mesh(g, this.mat); b.frustumCulled = false; p.add(b); p.userData.ang = Math.atan2(roofY - scut, ws0 - ws1); grp.add(p); return p;
    });
    this.scene.add(grp);
    if (this.G.Q?.get?.('qa')) console.log(`cabin ${model}: ${(performance.now() - t0).toFixed(0)} ms, ${B.static.index.count / 3} triangles`);
    const A = B.anchors.cluster;
    return { grp, Lc, piv, turn, hands, arms, wipers, glass, mirrors: B.anchors.mirrors, clusterA: A, glowAt: V(A.x - 0.05, A.y, A.z) };
  }
  // called by VehicleRenderer for your car while you're in the driver's seat, with its sprung body matrix
  place(v, bodyM, steer) {
    const def = v.def; if (def && /^f1car/.test(def.set || '')) { this.f1.place(v, bodyM, steer); return; }
    if (!def || def.wheels === 2 || (def.glb && this.G.vehicleRenderer?.heroCars?.hasCabin?.(v.model) !== false)) return;   // (a hand-made shell, v1.1.3: built here)
    let c = this.cache.get(v.model);
    // (an imported car measured once its body has loaded: a cabin built before that is built again to fit)
    if (c && !c.final && this.layouts.has(v.model)) { this.scene.remove(c.grp); c.grp.traverse(o => o.geometry?.dispose()); c = null; }
    if (!c) {
      c = this.build(v.model, def); c.final = this.layouts.has(v.model); this.cache.set(v.model, c); this.frame = 29;
      // the model's own insides cleared from the driver's seat (vehicles.js packMaterial), in this cabin's box
      const ud = this.G.vehicleRenderer?.meshes?.[v.model]?.material?.userData, L = c.Lc;
      if (ud?.cabA) { ud.cabA.value.set(Math.min(L.roofEnd, L.eyeX - 0.9) - 0.3, L.floor - 0.2, L.roofY + 0.01, L.inner + 0.03); ud.cabB.value.set(L.ws0, L.ws1, L.scut, Math.max(L.roofY, L.scut + 0.1)); }
    }
    const switched = this.cur !== c;
    if (this.cur && switched) this.cur.grp.visible = false;
    this.cur = c; this.seen = true; c.grp.visible = true;
    c.grp.matrix.copy(bodyM); c.grp.matrixWorldNeedsUpdate = true;
    // the wheel (+ steer turns right: the rim clockwise from the seat), v0.93: through a damped spring with a top
    // speed, as a driver's hands turn it, not jumping to every twitch of the front wheels (it was jittery)
    const now0 = performance.now() / 1000, sdt = Math.min(0.1, Math.max(0, now0 - (c.tS ?? now0))); c.tS = now0;
    const want = (steer || 0) * STEER_RATIO;
    if (c.wa == null || sdt === 0) { c.wa ??= want; c.wv = 0; }
    else {
      const kS = 150, n = Math.max(1, Math.ceil(sdt / 0.012)), h = sdt / n;
      for (let i = 0; i < n; i++) { c.wv += (kS * (want - c.wa) - 2 * Math.sqrt(kS) * c.wv) * h; c.wv = Math.max(-11, Math.min(11, c.wv)); c.wa += c.wv * h; }
    }
    c.turn.rotation.x = c.wa;
    this.steerHands(c, want, sdt);
    this.glowP.value.copy(c.glowAt).applyMatrix4(bodyM);
    if (v.handSkin != null && c.skinHex !== v.handSkin) { c.skinHex = v.handSkin; for (const h of c.hands) recolour(h.children[0].geometry, v.handSkin); for (const a of c.arms) recolour(a.wrist.geometry, v.handSkin); }
    if (v.handCloth != null && c.clothHex !== v.handCloth) { c.clothHex = v.handCloth; for (const a of c.arms) { recolour(a.fore.geometry, v.handCloth); recolour(a.upper.geometry, v.handCloth); recolour(a.cuff.geometry, shade(v.handCloth, 0.78)); } }
    // the arms: shoulder to elbow to the wrist on the rim (the elbow bent down and out, two bones of fixed length)
    const Lc = c.Lc; c.piv.updateMatrix(); c.turn.updateMatrix();
    for (let k = 0; k < 2; k++) {
      c.hands[k].updateMatrix(); const toCar = _m.multiplyMatrices(c.piv.matrix, c.hands[k].matrix);
      const s = k ? -1 : 1, W = _a.copy(c.hands[k].userData.wrist).applyMatrix4(toCar), S = _b.set(Lc.eyeX - 0.09, Lc.eye - 0.31, Lc.driver + s * 0.19);
      const L1 = 0.31, L2 = 0.28, dir = _c.subVectors(W, S), d = Math.min(dir.length(), L1 + L2 - 0.002); dir.normalize();
      const along1 = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - along1 * along1));
      const pole = _d.set(-0.25, -0.75, s * 0.6); pole.addScaledVector(dir, -pole.dot(dir)).normalize();   // (the elbow down and out)
      const E = _u.copy(S).addScaledVector(dir, along1).addScaledVector(pole, h);
      const A = c.arms[k], set = (m, p, q, f0, f1) => { const dd = new THREE.Vector3().subVectors(q, p), L = dd.length(), a0 = p.clone().addScaledVector(dd, f0), a1 = p.clone().addScaledVector(dd, f1); m.position.copy(a0).add(a1).multiplyScalar(0.5); m.scale.set(1, Math.max(0.01, L * (f1 - f0)), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), dd.normalize()); };
      set(A.upper, S, E, 0, 1); set(A.fore, W, E, 0.16, 1); set(A.cuff, W, E, 0.12, 0.22); set(A.wrist, W, E, -0.03, 0.15);
    }
    // (v1.7.13) Cal's own arms, his jacket's sleeves and his hands, holding the rim where the drawn hands do (the
    // drawn ones, and the tubes above, only until his have loaded)
    const own = this.driveArms.pose(this.armsFrame(Lc, bodyM, k => { const hg = c.hands[k]; return _hm.multiplyMatrices(bodyM, _m.multiplyMatrices(c.piv.matrix, hg.matrix)); }, k => c.hands[k].userData));
    if (c.ownArms !== own) { c.ownArms = own; for (const h of c.hands) h.visible = !own; for (const A of c.arms) for (const m of Object.values(A)) m.visible = !own; }
    // wipers: in the rain they sweep (about forty a minute, quicker in a downpour); dry, they rest
    const rain = U.rain.value, now = performance.now() / 1000, dt = Math.min(0.1, now - (this.t0 || now)); this.t0 = now;
    c.wPhase = (c.wPhase || 0) + (rain > 0.12 || (c.wPhase % 1) > 0.02 ? (0.6 + rain * 0.6) * dt : 0);
    const sweep = rain > 0.12 || (c.wPhase % 1) > 0.02 ? Math.sin(Math.min(1, (c.wPhase % 1) * 2) * Math.PI) : 0;
    // (each blade lies along the foot of the glass, swinging up it about its pivot)
    for (const w of c.wipers) w.rotation.set(-sweep * 1.45, 0, Math.PI / 2 - w.userData.ang, 'ZYX');
    this.wipe.value = (c.wPhase % 1);
    // the windscreen layer is only the rain on it: dry, or in a race, there's nothing between you and the road
    // (even faint, a sheet over the whole view greyed it and took a seventh off its contrast)
    c.glass.visible = rain > 0.03 && !this.G.racing?.race;
    // the instruments (fifteen times a second) and the centre screen (twice)
    this.frame++;
    if (switched || this.frame % 4 === 2) this.drawCluster(v);
    if (switched || this.frame % 30 === 0) this.drawScreen(v);
  }
  // where Cal's arms go (DriveArms.pose): his eye and the car's way forward and up (car frame M: +x ahead, +y up, +z
  // right), and for each hand (right then left) the world matrix of its hold (Mk(k)) and the hold's palm point and
  // knuckle and palm directions in that frame (H(k))
  armsFrame(Lc, M, Mk, H) {
    const o = this._af ||= { eye: new THREE.Vector3(), fwd: new THREE.Vector3(), up: new THREE.Vector3(), scale: 1, hands: [0, 1].map(() => ({ p: new THREE.Vector3(), F: new THREE.Vector3(), N: new THREE.Vector3(), pole: new THREE.Vector3(), rimC: new THREE.Vector3(), rimT: new THREE.Vector3(), rimR: 0 })) };
    // (his eye where the camera is: the seat the view is from, a Range Rover's own included, not the cabin's guess)
    o.eye.copy(this.G.camera.position);
    if (o.eye.distanceTo(_p.set(Lc.eyeX, Lc.eye, Lc.driver).applyMatrix4(M)) > 0.6) o.eye.copy(_p);
    o.fwd.set(1, 0, 0).transformDirection(M); o.up.set(0, 1, 0).transformDirection(M);
    for (let k = 0; k < 2; k++) {
      const h = o.hands[k], m = Mk(k), d = H(k), s = k ? -1 : 1;
      h.release = d.release || 0;
      h.p.copy(d.palm).applyMatrix4(m); h.F.copy(d.F).transformDirection(m); h.N.copy(d.N).transformDirection(m);
      h.pole.set(-0.25, -0.75 + h.release * 0.1, s * (0.6 + h.release * 0.14)).transformDirection(M);   // (the elbow down and out)
      // (v1.7.19) the rim under the hand, for the fingers to close round (fpArms.js: armIK grip)
      if (d.rimC) { h.rimC.copy(d.rimC).applyMatrix4(m); h.rimT.copy(d.rimT).transformDirection(m); h.rimR = d.rimR; } else h.rimR = 0;
    }
    return o;
  }
  // (v1.4.4) the hands on the wheel, as a driver's are. Each rests at a quarter to three and holds the rim, turning with
  // it, through the small turns of ordinary driving (both hands on). A bigger turn is push-pull, as it's taught: the hand
  // carried up towards the top lets the rim slide through its loosened fingers back down its own side while the other
  // pulls; then that one slides back up while the first pushes. Neither crosses the top or the other hand, so an arm
  // never sweeps up across your view (before, a hand was carried right over the top, the arm filling the screen, and
  // they let go and jumped about at ten to two). Unwinding fast on a corner's exit, the wheel spins back through both
  // hands, which settle back to their places once it's straight.
  steerHands(c, want, dt) {
    const H = c.hs ||= [{ a: 0, g: 0, mv: null }, { a: 0, g: 0, mv: null }];
    const ease = t => t * t * (3 - 2 * t);
    // (a hand's place on the rim is its rest, side * HAND_REST, plus h.a, + clockwise from the seat; each keeps to its
    // own side, from about one o'clock down to about four, the left mirrored: never over the top, never past the bottom
    // into the other)
    const TOP = 0.4, BOT = 2.35;
    const range = side => side > 0 ? [TOP - HAND_REST, BOT - HAND_REST] : [HAND_REST - BOT, HAND_REST - TOP];
    const calm = Math.abs(c.wv) < 0.6 && Math.abs(want - c.wa) < 0.1;
    const unwind = Math.abs(c.wv) > 4.5 && Math.sign(c.wv) === -Math.sign(c.wa) && Math.abs(want) < Math.abs(c.wa);
    for (let k = 0; k < 2; k++) {
      const h = H[k], o = H[1 - k], side = k ? -1 : 1, [lo, hi] = range(side);
      let lift = 0;
      if (h.mv) {
        // sliding along the rim to a new hold (the place it's going to is fixed in the car, as a hand reaches for it)
        h.mv.t += dt / h.mv.d; const e = ease(Math.min(1, h.mv.t));
        h.a = h.mv.from + (h.mv.to - h.mv.from) * e; lift = Math.sin(Math.PI * Math.min(1, h.mv.t));
        if (h.mv.t >= 1) { h.mv = null; h.g = h.a - c.wa; }
      } else {
        // holding: turned with the rim (or, unwinding, the rim spinning through it), and where an arm can't follow, slipping
        if (unwind) h.g = h.a - c.wa; else h.a = c.wa + h.g;
        if (h.a > hi + 0.12) { h.a = hi + 0.12; h.g = h.a - c.wa; } else if (h.a < lo - 0.12) { h.a = lo - 0.12; h.g = h.a - c.wa; }
        if (!o.mv) {
          const dir = Math.sign(c.wv), atEnd = dir > 0 ? h.a >= hi - 0.02 : dir < 0 ? h.a <= lo + 0.02 : false;
          // (and a turn held steady, or straight again: each hand in turn takes hold back at its place, the wheel where it is)
          const home = calm && Math.abs(h.a) > 0.1 && Math.abs(h.a) >= Math.abs(o.a);
          if (atEnd && !unwind) {
            // push-pull: back down (or up) its own side, against the turn, most of the way to the far end of its reach
            const to = dir > 0 ? lo + 0.3 : hi - 0.3, d = Math.abs(to - h.a);
            if (d > 0.25) h.mv = { from: h.a, to, t: 0, d: 0.15 + 0.08 * d };
          } else if (home) h.mv = { from: h.a, to: 0, t: 0, d: 0.2 + 0.1 * Math.abs(h.a) };
        }
      }
      // (sliding, the hand eases off the rim a centimetre or so, towards you)
      const g = c.hands[k], angle = side * HAND_REST + h.a;
      g.rotation.x = h.a;
      g.position.set(-0.016 * lift, 0.009 * lift * Math.cos(angle), 0.009 * lift * Math.sin(angle));
      const slip = unwind ? Math.min(0.34, Math.abs(c.wv) * 0.035) : 0;
      const target = Math.max(lift, slip);
      h.release = target > (h.release || 0) ? target : Math.max(target, (h.release || 0) - dt * 11);
      g.userData.release = h.release;
    }
  }
  // aim the rear-view camera just behind the car's rear tail so the player's own roof/boot shell never blocks the mirrors
  aimMirrorCamera(L, M) {
    const cam = this.mcam, rearX = -L.L / 2 - 0.12, rearY = Math.max(0.75, L.belt + 0.22);
    cam.position.set(rearX, rearY, 0).applyMatrix4(M);
    cam.up.set(M.elements[4], M.elements[5], M.elements[6]).normalize();
    cam.lookAt(_a.set(rearX - 45, rearY - 0.14, 0).applyMatrix4(M));
    cam.updateMatrixWorld();
    return cam;
  }
  renderMirror() {
    const c = this.cur, G = this.G;
    if (!this.mrt || !c || !c.grp.visible || !this.seenLast) return;
    if ((this.mtick = (this.mtick || 0) + 1) % this.mirrorEvery !== 1 && this.mDone) return;
    const R = G.renderer, cam = this.aimMirrorCamera(c.Lc, c.grp.matrix);
    const sh = G.sun?.shadow, au = sh?.autoUpdate, nu = sh?.needsUpdate;
    if (sh) { sh.autoUpdate = false; sh.needsUpdate = false; }
    const prev = R.getRenderTarget();
    c.grp.visible = false;
    try { R.setRenderTarget(this.mrt); R.render(G.scene, cam); } finally { R.setRenderTarget(prev); c.grp.visible = true; if (sh) { sh.autoUpdate = au; sh.needsUpdate = nu; } }
    this.mDone = true;
  }
  // the camera fixed to the car's sprung body at the driver's eye (player.js driverCam sets v.seat): the view rolls and
  // pitches with the body, held part way back to the road's own lean (`lock`: the eyes keep the horizon steadier
  // than the car does), and any shake player.js added (a crash) carried over
  seatCamera(v, Gm, Bm) {
    const s = v.seat, cam = this.G.camera;
    const ox = cam.position.x - s.px, oy = cam.position.y - s.py, oz = cam.position.z - s.pz;
    const eye = _a.set(s.x, s.y, s.z).applyMatrix4(Bm).add(_b.set(ox, oy, oz));
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), dl = _b.set(cy * s.ahead, -s.dip, sy * s.ahead);
    const dB = _c.copy(dl).transformDirection(Bm).multiplyScalar(dl.length()), dG = _d.copy(dl).transformDirection(Gm).multiplyScalar(dl.length());
    const upB = _u.set(Bm.elements[4], Bm.elements[5], Bm.elements[6]), upG = _w.set(Gm.elements[4], Gm.elements[5], Gm.elements[6]);
    cam.position.copy(eye);
    cam.up.copy(upB.lerp(upG, s.lock).normalize());
    cam.lookAt(dB.lerp(dG, s.lock).add(eye));
    this.upSet = true; this.seatSeen = true;
  }
  finish() {
    // (Cal's driving arms: away when nothing put them on a wheel this frame, here or in a hero car)
    if (!this.driveArms.used) this.driveArms.hide(); this.driveArms.used = false;
    this.f1.finish();
    this.seenLast = this.seen;
    if (!this.seen && this.cur) this.cur.grp.visible = false; this.seen = false;
    // out of the seat: the camera's up back to the world's for every other view
    if (!this.seatSeen && this.upSet) { this.G.camera.up.set(0, 1, 0); this.upSet = false; }
    this.seatSeen = false;
  }
  // speedometer and rev counter either side, the gear, speed and fuel between, warning lights
  drawCluster(v) {
    const C = this.clusterC, g = C.getContext('2d'), W = 512, H = 192, ph = v.ph || {};
    const mph = Math.abs(v.sp || 0) * 2.237, top = (v.def?.max && (v.def.set === 'sportcars' || v.def.set === 'supercars')) || /sports|coupe/.test(v.def?.like || '') ? 200 : 160, red = 7, rpm = (ph.rpm || 800) / 1000;
    g.setTransform(C.width / W, 0, 0, C.height / H, 0, 0);
    // the dial faces, bezels, scales and lettering don't change: drawn once per scale and copied in
    const kind = this.cur.Lc.kind, accent = ({sport:'#ff633d', suv:'#ecb770', van:'#a3c0cc', car:'#47cffa'})[kind] || '#47cffa';
    const key = top + kind;
    if (this._clKey !== key) { this._clKey = key; this._clBg = clusterFace(top, red, C.width, C.height, accent); }
    g.drawImage(this._clBg, 0, 0, W, H);
    const A0 = Math.PI * 0.75, A1 = Math.PI * 2.25, R = 74, CY = 98;
    const needle = (cx, val, max) => {
      const a = A0 + (A1 - A0) * Math.max(0, Math.min(1.02, val / max)), ca = Math.cos(a), sa = Math.sin(a);
      g.save(); g.shadowColor = 'rgba(255,90,30,0.9)'; g.shadowBlur = 8; g.lineCap = 'round';
      g.strokeStyle = '#ff5a1e'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(cx - ca * 12, CY - sa * 12); g.lineTo(cx + ca * (R - 9), CY + sa * (R - 9)); g.stroke();
      g.restore();
      // the swept arc behind the needle, faintly lit
      g.strokeStyle = 'rgba(255,110,40,0.22)'; g.lineWidth = 7; g.beginPath(); g.arc(cx, CY, R - 13, A0, a); g.stroke();
      const hub = g.createRadialGradient(cx - 2, CY - 3, 1, cx, CY, 11); hub.addColorStop(0, '#5a6470'); hub.addColorStop(1, '#141a20');
      g.fillStyle = hub; g.beginPath(); g.arc(cx, CY, 10, 0, 7); g.fill();
    };
    needle(96, mph, top); needle(W - 96, rpm, 8);
    // the middle: digital speed, the gear in its ring, fuel and temperature
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.font = '800 42px GCSans,system-ui'; g.fillText(String(Math.round(mph)), W / 2, 66);
    g.font = '600 11px GCSans,system-ui'; g.fillStyle = '#8fa3b5'; g.fillText('MPH', W / 2, 92);
    const gear = ph.gear < 0 ? 'R' : Math.abs(v.sp || 0) < 0.3 && !(ph.gear > 1) ? 'N' : String(ph.gear || 1);
    g.strokeStyle = rpm > 6.6 ? '#ff3b2f' : accent; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, 124, 16, 0, 7); g.stroke();
    g.font = '800 20px GCSans,system-ui'; g.fillStyle = rpm > 6.6 ? '#ff6a4a' : accent; g.fillText(gear, W / 2, 125);
    const bar = (x, y, f, col, warn) => { g.fillStyle = '#1b232c'; g.fillRect(x, y, 56, 5); g.fillStyle = warn ? '#ff9a1e' : col; g.fillRect(x, y, 56 * Math.max(0, Math.min(1, f)), 5); };
    const fuel = v.fuel != null ? Math.max(0, Math.min(1, v.fuel)) : 0.7, temp = Math.min(1, 0.35 + Math.min(1, (v.driveT = (v.driveT || 0) + 0.066) / 90) * 0.2 + (v.eng || 0) * 0.4);
    bar(W / 2 - 62, 160, fuel, '#dfe8f0', fuel < 0.15); bar(W / 2 + 6, 160, temp, '#dfe8f0', temp > 0.8);
    g.font = '700 9px GCSans,system-ui'; g.fillStyle = '#6f8396'; g.fillText('FUEL', W / 2 - 34, 174); g.fillText('TEMP', W / 2 + 34, 174);
    if (kind === 'sport') {
      for (let i=0;i<12;i++) {
        g.fillStyle = rpm > 3.2 + i*0.32 ? (i < 6 ? '#44efab' : i < 9 ? '#ffc244' : '#ff4633') : '#232930';
        g.fillRect(192+i*11, 6, 8, 4);
      }
    }
    // shift light across the top of the rev dial
    if (rpm > 6.6) { const on = (performance.now() / 90) % 2 < 1; g.save(); g.shadowColor = '#ff2a1a'; g.shadowBlur = on ? 14 : 4; g.fillStyle = on ? '#ff3b2f' : '#5a1410'; g.beginPath(); g.arc(W - 96, CY - 42, 5, 0, 7); g.fill(); g.restore(); }
    // tell-tales: indicators, dipped / full beam, handbrake, engine
    const blink = (performance.now() / 666) % 1 < 0.5;
    const arrow = (x, d, on) => { g.save(); if (on) { g.shadowColor = '#2fe36a'; g.shadowBlur = 8; } g.fillStyle = on ? '#2fe36a' : '#13261a'; g.beginPath(); g.moveTo(x, 18); g.lineTo(x - d * 13, 26); g.lineTo(x, 34); g.fill(); g.fillRect(d > 0 ? x : x - 9, 23, 9, 6); g.restore(); };
    arrow(W / 2 - 34, 1, blink && (v.ind === 1 || v.hazard)); arrow(W / 2 + 34, -1, blink && (v.ind === 2 || v.hazard));
    g.font = '800 13px GCSans,system-ui';
    if (v.lights) { g.fillStyle = v.fullBeam ? '#3a7bff' : '#2fe36a'; g.fillText('≡D', W / 2, 27); }
    if (ph.hb) { g.fillStyle = '#ff3b2f'; g.fillText('(P)', W / 2 + 72, 27); }
    if ((v.eng || 0) > 0.45) { g.fillStyle = '#ffb21e'; g.fillText('⚠', W / 2 - 72, 27); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    this.clusterT.needsUpdate = true;
  }
  // the centre screen: modern infotainment UI with status bar, media card, and sat-nav street/waypoint banner
  drawScreen(v) {
    const C = this.screenC, g = C.getContext('2d'), W = 256, H = 144, G = this.G;
    g.setTransform(C.width / W, 0, 0, C.height / H, 0, 0);
    const bgG = g.createLinearGradient(0, 0, 0, H); bgG.addColorStop(0, '#0d1724'); bgG.addColorStop(1, '#060a10');
    g.fillStyle = bgG; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(46, 213, 115, 0.22)'; g.fillRect(0, 0, W, 2);
    const hrs = G?.world?.hours?.() ?? 12, t = String(Math.floor(hrs)).padStart(2, '0') + ':' + String(Math.floor((hrs % 1) * 60)).padStart(2, '0');
    g.fillStyle = '#f2f7ff'; g.font = '800 22px GCSans,system-ui'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(t, 12, 8);
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const heading = G?.brothers?.me?.heading ?? v.a ?? 0, rot = -heading - Math.PI/2;
    const hd = dirs[((Math.round(-rot*4/Math.PI) % 8)+8)%8];
    const temp = G?.world?.temp;
    g.fillStyle = '#83e1c5'; g.font = '700 13px GCSans,system-ui'; g.textAlign = 'right';
    g.fillText(hd + (Number.isFinite(temp) ? '   ' + Math.round(temp) + '°C' : ''), W - 12, 12);
    g.textAlign = 'left';
    const radio = G?.radio, on = radio?.current && radio.current !== 'off';
    const station = on ? radio.button?.textContent || radio.current : 'Radio standby';
    g.fillStyle = '#172737'; g.fillRect(10, 36, W-20, 28);
    g.font = '600 13px GCSans,system-ui'; g.fillStyle = '#a2daff'; g.fillText(station, 16, 43, W-32);
    const nav = G?.hud?.nav, pin = nav?.pin;
    if (pin) {
      // Same heading and route as the HUD, clipped to the left tile.
      g.save(); g.beginPath(); g.rect(10,70,70,64); g.clip();
      g.fillStyle = '#102e33'; g.fillRect(10,70,70,64);
      g.translate(45,116);
      g.save(); g.rotate(rot);
      const scale = Math.abs(v.sp || 0) > 20 ? 0.15 : 0.32;
      nav.draw(g, x => (x-v.x)*scale, z => (z-v.z)*scale, 0.78, -rot);
      g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0,-8); g.lineTo(6,6); g.lineTo(0,3); g.lineTo(-6,6); g.fill(); g.restore();
      g.fillStyle = '#65e9b4'; g.font = '700 12px GCSans,system-ui'; g.fillText(pin.name || 'Destination',88,73,155);
      const cue = nav.instruction().split(' · ');
      g.fillStyle = '#f4f7ff'; g.font = '700 15px GCSans,system-ui'; g.fillText(cue[0],88,93,155);
      g.fillStyle = '#99b5c9'; g.font = '600 12px GCSans,system-ui'; g.fillText(cue[1] || G.roadName?.(v.x,v.z) || '',88,115,155);
    } else {
      g.fillStyle = '#96b4ca'; g.font = '600 12px GCSans,system-ui';
      g.fillText(G.districtName?.(v.x,v.z) || 'Berkshire',14,76,225);
      g.fillStyle = '#eff6ff'; g.font = '700 17px GCSans,system-ui';
      g.fillText(G.roadName?.(v.x,v.z) || 'Off road',14,94,225);
      const track = on ? radio.trackOf?.()?.[0] : '';
      g.fillStyle = '#78d4bd'; g.font = '600 12px GCSans,system-ui';
      g.fillText(track || G.world?.stateName?.() || '',14,119,225);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    this.screenT.needsUpdate = true;
  }
}

// the windscreen from inside: almost clear with a faint sky sheen, and rain: two sizes of drop scattered over it (not on
// a grid), each mostly clear with a bright edge (the sky by day, the street lamps at night), beading up between the
// wipers' sweeps (each at its own moment) and all cleared as the blade passes
const hash2 = p => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453));
function glassMatReal(wipe) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const layer = (scale, keep, seed) => {
    const q = uv().mul(scale), cell = floor(q), f = fract(q), h = hash2(cell.add(seed)), h2 = hash2(cell.add(seed + 17.31)), h3 = hash2(cell.add(seed + 41.7));
    const c = vec2(h2, h3).mul(0.56).add(0.22), r = h.mul(0.16).add(0.1), d = length(f.sub(c));
    const on = step(keep, hash2(cell.add(seed + 7.7))).mul(U.rain.mul(step(h.mul(0.9), wipe)));
    return { body: smoothstep(r, r.mul(0.75), d).mul(on), rim: smoothstep(r.mul(0.45), r.mul(0.95), d).mul(smoothstep(r, r.mul(0.85), d)).mul(on) };
  };
  const A = layer(vec2(26, 52), 0.5, 0.0), Bl = layer(vec2(62, 124), 0.62, 5.13);
  const body = A.body.add(Bl.body.mul(0.8)).min(1), rim = A.rim.add(Bl.rim.mul(0.7)).min(1);
  const edge = mix(vec3(U.horizon).mul(0.95), vec3(1.0, 0.78, 0.52).mul(0.55), U.night.mul(0.8));
  const col = mix(mix(vec3(U.horizon).mul(0.85), vec3(0.03, 0.035, 0.04), body), edge, rim.mul(0.9));
  m.colorNode = vec4(col, body.mul(0.16).add(rim.mul(0.38)));
  return m;
}
