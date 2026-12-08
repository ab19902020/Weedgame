// Street art (v0.96), painted once onto canvases and kept as textures: every piece here is an original, drawn in the
// styles you'd see around Reading — black-and-white political stencils (Banksy's style, none of his pieces), tags and
// handstyles, chrome throw-ups, a full-colour wildstyle piece, cartoon and sci-fi murals and a river-at-sunset wall.
//   PIECES[name] = { w, h, aspect, mural }: a mural fills its rectangle (it's painted over the wall); the others are
//   transparent around the paint, so the wall shows through.
// The escape stencil goes on the wall of the old Reading Gaol (readingLandmarks.js); graffiti.js places the rest.
import * as THREE from 'three/webgpu';

export const PIECES = {
  escape: { w: 768, h: 1024 },          // a prisoner climbing down knotted sheets tied to a spray can (Reading Gaol)
  fox: { w: 512, h: 640 },              // an urban fox with a paint roller
  pigeon: { w: 512, h: 640 },           // a pigeon nesting on a CCTV camera
  flower: { w: 512, h: 640 },           // a kid in a hoodie watering a flower that's grown through a crack
  wild: { w: 1024, h: 512, mural: true },    // a full-colour wildstyle READING piece
  chrome: { w: 1024, h: 512 },          // a silver throw-up
  tags: { w: 1024, h: 256 },            // a run of handstyle tags
  cartoon: { w: 1024, h: 512, mural: true }, // a cartoon duck with headphones and a spray can
  space: { w: 1024, h: 512, mural: true },   // a starfighter over a ringed planet, a pilot's helmet
  river: { w: 1024, h: 512, mural: true },   // the Thames at sunset, swans, Reading's skyline
  geo: { w: 1024, h: 512, mural: true },     // a low-poly sunburst and a big heart
};
for (const p of Object.values(PIECES)) p.aspect = p.w / p.h;
export const STENCILS = ['fox', 'pigeon', 'flower'];
export const MURALS = ['wild', 'cartoon', 'space', 'river', 'geo'];

// a seeded random, so a piece paints the same every time
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }
const TAU = Math.PI * 2;

// ------------------------------------------------------------------------------------------------ spray-can tools
function mist(g, x, y, r, col, a = 0.5) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}
function drip(g, x, y, len, w, col) {
  g.save(); g.fillStyle = col; g.fillRect(x - w / 2, y, w, len);
  g.beginPath(); g.ellipse(x, y + len, w * 0.75, w * 0.95, 0, 0, TAU); g.fill(); g.restore();
}
function speckle(g, R, n, x0, y0, x1, y1, col, rmax = 1.6) {
  g.save(); g.fillStyle = col;
  for (let i = 0; i < n; i++) { g.globalAlpha = 0.3 + R() * 0.6; g.beginPath(); g.arc(x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), 0.4 + R() * rmax, 0, TAU); g.fill(); }
  g.restore();
}
// a stencil's black: crisp, with a little overspray round its edges
function stencil(g, draw, col = '#0d0d0f') {
  g.save(); g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 5; g.fillStyle = col; g.strokeStyle = col; draw(); g.restore();
  g.save(); g.fillStyle = col; g.strokeStyle = col; draw(); g.restore();
}
const path = (g, pts, close = true) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); if (close) g.closePath(); };
const smooth = (g, pts, close = true) => {   // a closed curve through the points (quadratic midpoints)
  const n = pts.length / 2, P = i => [pts[((i + n) % n) * 2], pts[((i + n) % n) * 2 + 1]];
  g.beginPath(); const [ax, ay] = P(0), [bx, by] = P(1); g.moveTo((ax + bx) / 2, (ay + by) / 2);
  for (let i = 1; i <= (close ? n : n - 1); i++) { const [cx, cy] = P(i), [dx, dy] = P(i + 1); g.quadraticCurveTo(cx, cy, (cx + dx) / 2, (cy + dy) / 2); }
  if (close) g.closePath();
};

// ------------------------------------------------------------------------------------------------ the stencils
function escape(g, W, H) {
  const R = rng(1844);
  // the spray can on the parapet, the sheets tied round it
  stencil(g, () => {
    g.save(); g.translate(250, 92); g.rotate(-0.18);
    g.fillRect(-58, -24, 150, 48); g.beginPath(); g.ellipse(92, 0, 10, 24, 0, 0, TAU); g.fill();
    g.fillRect(92, -10, 26, 20); g.fillRect(118, -5, 12, 10);   // the nozzle
    g.restore();
  });
  g.save(); g.translate(250, 92); g.rotate(-0.18); g.fillStyle = '#f2f0ea'; g.fillRect(-40, -12, 70, 24); g.fillStyle = '#0d0d0f';
  g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PAINT', -5, 1); g.restore();
  // the rope of sheets: from the can, down the wall, swinging a little to the right
  const rope = []; for (let i = 0; i <= 24; i++) { const t = i / 24; rope.push([232 + Math.sin(t * 2.6) * 46 + t * 60, 112 + t * 780]); }
  for (let i = 0; i < rope.length - 1; i++) {
    const [x0, y0] = rope[i], [x1, y1] = rope[i + 1], w = 15 + Math.sin(i * 1.7) * 3;
    g.save(); g.fillStyle = '#f1efe9'; g.strokeStyle = '#0d0d0f'; g.lineWidth = 4;
    path(g, [x0 - w, y0, x0 + w, y0, x1 + w * 0.9, y1, x1 - w * 0.9, y1]); g.fill(); g.stroke();
    g.strokeStyle = '#6b6a66'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 - w * 0.3, y0 + 4); g.lineTo(x1 - w * 0.2, y1 - 4); g.stroke(); g.restore();
    if (i % 4 === 3) stencil(g, () => { g.beginPath(); g.ellipse(x1, y1, 22, 13, 0.2, 0, TAU); g.fill(); });   // a knot
  }
  // a loose tail of sheet at the bottom
  const [tx, ty] = rope[rope.length - 1];
  g.save(); g.fillStyle = '#f1efe9'; g.strokeStyle = '#0d0d0f'; g.lineWidth = 4; path(g, [tx - 15, ty, tx + 15, ty, tx + 30, ty + 70, tx + 4, ty + 92, tx - 12, ty + 64]); g.fill(); g.stroke(); g.restore();
  // the man going down it: overalls, a cap, hands on the sheet, one foot braced on the wall
  const [hx, hy] = rope[10], FS = 1.5;
  stencil(g, () => {
    g.save(); g.translate(hx, hy); g.scale(FS, FS);
    g.beginPath(); g.ellipse(-40, 52, 26, 30, 0.1, 0, TAU); g.fill();                     // the head
    g.beginPath(); g.ellipse(-36, 28, 34, 12, -0.15, 0, TAU); g.fill(); g.fillRect(-48, 18, 56, 10);   // the cap's peak
    path(g, [-62, 84, -10, 72, 18, 160, 4, 250, -70, 256, -86, 170]); g.fill();               // the body
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = 22; g.beginPath(); g.moveTo(-20, 90); g.lineTo(2, 30); g.lineTo(6, -18); g.stroke();      // the arm up
    g.beginPath(); g.moveTo(-58, 100); g.lineTo(-20, 92); g.lineTo(4, 70); g.stroke();                       // the other arm
    g.lineWidth = 26; g.beginPath(); g.moveTo(-20, 246); g.lineTo(40, 300); g.lineTo(96, 286); g.stroke();   // the braced leg
    g.beginPath(); g.moveTo(-60, 250); g.lineTo(-56, 330); g.lineTo(-18, 372); g.stroke();                   // the hanging leg
    g.beginPath(); g.ellipse(108, 284, 20, 11, -0.2, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-6, 378, 20, 11, 0.5, 0, TAU); g.fill(); // boots
    g.restore();
  });
  // the white of the overalls' stripes and the face
  g.save(); g.translate(hx, hy); g.scale(FS, FS); g.fillStyle = '#f1efe9';
  for (let k = 0; k < 4; k++) { g.save(); g.beginPath(); path(g, [-62, 84, -10, 72, 18, 160, 4, 250, -70, 256, -86, 170]); g.clip(); g.fillRect(-100, 112 + k * 38, 140, 12); g.restore(); }
  g.beginPath(); g.ellipse(-30, 58, 10, 14, 0.1, 0, TAU); g.fill(); g.restore();
  // hands on the sheet
  stencil(g, () => { g.beginPath(); g.arc(hx + 6 * FS, hy - 22 * FS, 13 * FS, 0, TAU); g.fill(); g.beginPath(); g.arc(hx + 6 * FS, hy + 68 * FS, 12 * FS, 0, TAU); g.fill(); });
  // the odd drip, and the can's overspray
  for (let i = 0; i < 5; i++) drip(g, 150 + R() * 260, 118 + R() * 20, 20 + R() * 60, 3 + R() * 2, '#0d0d0f');
  speckle(g, R, 160, 120, 40, 420, 160, '#0d0d0f', 1.4);
}

function fox(g, W, H) {
  const R = rng(7);
  stencil(g, () => {
    // sitting, side on, looking back over its shoulder
    smooth(g, [250, 560, 170, 560, 150, 470, 175, 380, 205, 300, 250, 250, 300, 270, 330, 360, 345, 470, 330, 560]); g.fill();   // the body
    smooth(g, [230, 300, 205, 255, 215, 205, 250, 180, 300, 190, 335, 215, 330, 250, 295, 270]); g.fill();   // the head
    path(g, [222, 214, 214, 140, 252, 192]); g.fill(); path(g, [282, 192, 312, 128, 318, 208]); g.fill();     // the ears
    path(g, [325, 228, 380, 244, 372, 256, 322, 254]); g.fill();                                              // the snout
    smooth(g, [330, 545, 400, 520, 450, 470, 470, 420, 440, 450, 400, 500, 340, 520], false); g.lineWidth = 46; g.lineCap = 'round'; g.stroke(); // the tail
    g.lineWidth = 18; g.beginPath(); g.moveTo(205, 470); g.lineTo(190, 590); g.stroke(); g.beginPath(); g.moveTo(255, 480); g.lineTo(250, 592); g.stroke();   // front legs
  });
  // white chest and tail tip
  g.save(); g.fillStyle = '#f1efe9'; smooth(g, [300, 280, 330, 330, 322, 400, 300, 420, 292, 350]); g.fill();
  g.beginPath(); g.arc(462, 424, 20, 0, TAU); g.fill(); g.fillStyle = '#0d0d0f'; g.beginPath(); g.arc(300, 220, 6, 0, TAU); g.fill(); g.restore();
  // the roller, and the green line it's painted up the wall
  g.save(); g.strokeStyle = '#2fd16b'; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(90, 610); g.bezierCurveTo(60, 430, 90, 240, 70, 60); g.stroke();
  for (let i = 0; i < 6; i++) drip(g, 58 + R() * 30, 120 + R() * 420, 20 + R() * 50, 6, '#2fd16b'); g.restore();
  stencil(g, () => { g.lineWidth = 8; g.beginPath(); g.moveTo(190, 470); g.lineTo(120, 420); g.lineTo(96, 420); g.stroke(); g.save(); g.translate(78, 420); g.rotate(0.1); g.fillRect(-22, -36, 40, 72); g.restore(); });
}

function pigeon(g, W, H) {
  const R = rng(19);
  stencil(g, () => {
    g.fillRect(60, 300, 30, 220); g.fillRect(60, 300, 150, 26);                    // the bracket
    g.save(); g.translate(300, 300); g.rotate(0.22); g.fillRect(-120, -58, 230, 108); g.fillRect(110, -46, 34, 84); g.fillRect(-140, -70, 270, 18); g.restore();   // the camera
  });
  g.save(); g.translate(300, 300); g.rotate(0.22); g.fillStyle = '#f1efe9'; g.beginPath(); g.arc(127, -4, 14, 0, TAU); g.fill(); g.restore();   // the lens
  // the nest of twigs on top, eggs, the pigeon sat in it
  g.save(); g.strokeStyle = '#0d0d0f'; g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const a = R() * TAU, x = 300 + Math.cos(a) * (70 + R() * 30), y = 218 + Math.sin(a) * 18 + R() * 12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 90, y + (R() - 0.5) * 22); g.stroke(); }
  g.restore();
  stencil(g, () => {
    smooth(g, [236, 206, 262, 170, 320, 160, 362, 172, 384, 150, 392, 196, 360, 214, 300, 220, 250, 216]); g.fill();   // the body
    g.beginPath(); g.ellipse(386, 140, 24, 22, 0, 0, TAU); g.fill(); path(g, [404, 136, 432, 146, 404, 150]); g.fill();   // head, beak
    path(g, [240, 204, 176, 186, 196, 212]); g.fill();                                                       // tail
  });
  g.save(); g.fillStyle = '#f1efe9'; smooth(g, [270, 184, 320, 170, 352, 184, 316, 198]); g.fill(); g.fillStyle = '#ff7a1a'; g.beginPath(); g.arc(392, 134, 5, 0, TAU); g.fill(); g.restore();
  g.save(); g.fillStyle = '#f1efe9'; g.strokeStyle = '#0d0d0f'; g.lineWidth = 3; for (const x of [244, 268]) { g.beginPath(); g.ellipse(x, 214, 11, 14, 0, 0, TAU); g.fill(); g.stroke(); } g.restore();
  g.save(); g.fillStyle = '#0d0d0f'; g.font = 'bold 40px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.fillText('NESTING HABITS', 300, 560); g.restore();
  for (let i = 0; i < 4; i++) drip(g, 160 + R() * 280, 564, 12 + R() * 30, 3, '#0d0d0f');
}

function flower(g, W, H) {
  const R = rng(31);
  // the crack in the wall the flower's grown from
  g.save(); g.strokeStyle = '#0d0d0f'; g.lineWidth = 5; g.beginPath(); g.moveTo(380, 640); g.lineTo(372, 600); g.lineTo(390, 560); g.lineTo(378, 520); g.stroke(); g.restore();
  // stem and leaves, the red flower
  g.save(); g.strokeStyle = '#1f7a3a'; g.lineWidth = 7; g.beginPath(); g.moveTo(378, 520); g.quadraticCurveTo(360, 430, 384, 370); g.stroke();
  g.fillStyle = '#1f7a3a'; g.beginPath(); g.ellipse(398, 452, 24, 9, -0.6, 0, TAU); g.fill(); g.beginPath(); g.ellipse(356, 480, 22, 8, 0.6, 0, TAU); g.fill();
  g.fillStyle = '#e3262c'; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.beginPath(); g.ellipse(384 + Math.cos(a) * 20, 358 + Math.sin(a) * 20, 18, 11, a, 0, TAU); g.fill(); }
  g.fillStyle = '#ffcf3a'; g.beginPath(); g.arc(384, 358, 11, 0, TAU); g.fill(); g.restore();
  // the kid, hood up, on tiptoe, tipping the can
  stencil(g, () => {
    smooth(g, [166, 226, 192, 196, 228, 198, 250, 228, 246, 266, 220, 284, 186, 280, 168, 256]); g.fill();   // the hood
    path(g, [230, 210, 262, 236, 246, 250]); g.fill();   // the hood's peak
    smooth(g, [150, 280, 240, 280, 268, 360, 262, 470, 152, 470, 130, 380]); g.fill();                     // the body
    g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(176, 464); g.lineTo(168, 580); g.lineTo(188, 610); g.stroke(); g.beginPath(); g.moveTo(236, 464); g.lineTo(246, 578); g.lineTo(272, 604); g.stroke();
    g.lineWidth = 20; g.beginPath(); g.moveTo(236, 310); g.lineTo(290, 340); g.lineTo(300, 300); g.stroke();
    g.save(); g.translate(318, 292); g.rotate(0.45); g.fillRect(-28, -26, 60, 52); g.beginPath(); g.moveTo(30, -10); g.lineTo(80, -32); g.lineTo(84, -22); g.lineTo(32, 8); g.fill(); g.restore();   // the can
  });
  g.save(); g.strokeStyle = '#7fb7e8'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const x = 384 + (R() - 0.5) * 26; g.beginPath(); g.moveTo(x, 268 + R() * 10); g.lineTo(x + (R() - 0.5) * 6, 320 + R() * 18); g.stroke(); } g.restore();
}

// ------------------------------------------------------------------------------------------------ letters
// a word in wildstyle: each letter leant, stretched and stacked, a 3D block behind it, a black outline, a gradient
// fill, white shine, arrows off the ends
function wildWord(g, word, cx, cy, size, fills, R, { block = '#1b0f2e', outline = '#0b0b10', shine = true, arrows = true } = {}) {
  g.save(); g.font = `900 ${size}px Impact, "Arial Black", "Helvetica Neue", sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round';
  const widths = [...word].map(c => g.measureText(c).width * 0.92), total = widths.reduce((a, b) => a + b, 0);
  const L = []; let x = cx - total / 2;
  for (let i = 0; i < word.length; i++) { L.push({ c: word[i], x: x + widths[i] / 2, y: cy + Math.sin(i * 1.3) * size * 0.08, r: (R() - 0.5) * 0.26, sy: 1.05 + R() * 0.25 }); x += widths[i]; }
  const each = f => { for (const l of L) { g.save(); g.translate(l.x, l.y); g.rotate(l.r); g.scale(1, l.sy); f(l); g.restore(); } };
  // arrows behind the letters
  if (arrows) each(l => { if (R() < 0.45) { g.fillStyle = fills[0]; g.strokeStyle = outline; g.lineWidth = 8; const s = size * 0.5, d = R() < 0.5 ? -1 : 1; path(g, [d * s * 0.3, -s * 0.7, d * s * 1.3, -s * 1.15, d * s * 1.1, -s * 0.8, d * s * 1.5, -s * 0.95, d * s * 1.2, -s * 1.5]); g.stroke(); g.fill(); } });
  // the 3D block: the letter stamped down and to the right, many times
  for (let k = Math.round(size * 0.16); k > 0; k -= 2) each(l => { g.fillStyle = block; g.strokeStyle = block; g.lineWidth = size * 0.16; g.strokeText(l.c, k, k); g.fillText(l.c, k, k); });
  each(l => { g.strokeStyle = outline; g.lineWidth = size * 0.17; g.strokeText(l.c, 0, 0); });
  each(l => { const gr = g.createLinearGradient(0, -size * 0.45, 0, size * 0.45); fills.forEach((c, i) => gr.addColorStop(i / (fills.length - 1), c)); g.fillStyle = gr; g.fillText(l.c, 0, 0); });
  // a band of second colour across the middle (the fill-in's "cut")
  each(l => { g.save(); g.beginPath(); g.rect(-size, -size * 0.06, size * 2, size * 0.12); g.clip(); g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillText(l.c, 0, 0); g.restore(); });
  if (shine) each(l => { g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; g.save(); g.beginPath(); g.rect(-size, -size, size * 2, size * 0.55); g.clip(); g.strokeText(l.c, -3, -3); g.restore();
    g.fillStyle = '#fff'; for (let k = 0; k < 2; k++) { g.beginPath(); g.arc((R() - 0.5) * size * 0.3, -size * 0.25 + R() * size * 0.15, 3 + R() * 4, 0, TAU); g.fill(); } });
  g.restore();
}
function star(g, x, y, r, col) {
  g.save(); g.fillStyle = col; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, rr = i % 2 ? r * 0.28 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); g.restore();
}

function wild(g, W, H) {
  const R = rng(118);
  // the wall it's on: buffed grey, a cloud of colour behind the letters
  g.fillStyle = '#3b3d42'; g.fillRect(0, 0, W, H);
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#2a1352'); bg.addColorStop(0.5, '#0f4c81'); bg.addColorStop(1, '#3d0d4f');
  g.fillStyle = bg; smooth(g, [40, 260, 70, 90, 220, 40, 400, 70, 560, 30, 760, 60, 960, 110, 990, 280, 950, 440, 760, 480, 520, 460, 300, 490, 90, 440]); g.fill();
  for (let i = 0; i < 26; i++) mist(g, 60 + R() * 900, 60 + R() * 380, 40 + R() * 80, ['#ff2fb3', '#28e0ff', '#7a3cff'][i % 3], 0.35);
  for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(60 + R() * 900, 40 + R() * 420, 2 + R() * 9, 0, TAU); g.fill(); }
  for (let i = 0; i < 6; i++) star(g, 70 + R() * 880, 50 + R() * 400, 14 + R() * 16, '#fff6a8');
  wildWord(g, 'READING', W / 2, H * 0.5, 170, ['#fff36b', '#ffb21f', '#ff4f6d', '#c22d8f'], R);
  g.save(); g.font = 'italic 900 34px "Arial Black", Impact, sans-serif'; g.textAlign = 'right'; g.fillStyle = '#ffffff'; g.strokeStyle = '#0b0b10'; g.lineWidth = 7; g.strokeText('0118 · RDG CREW', W - 70, H - 40); g.fillText('0118 · RDG CREW', W - 70, H - 40); g.restore();
}

function chrome(g, W, H) {
  const R = rng(4);
  // a quick pink fill-in shadow, then the bubble letters in silver with a black line
  g.save(); g.font = '900 250px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const word = 'RDG', cx = W / 2, cy = H / 2 + 10;
  g.fillStyle = '#ff3ea5'; g.strokeStyle = '#ff3ea5'; g.lineWidth = 60; g.strokeText(word, cx + 16, cy + 14);
  g.strokeStyle = '#0b0b10'; g.lineWidth = 34; g.strokeText(word, cx, cy);
  const gr = g.createLinearGradient(0, cy - 110, 0, cy + 110); for (const [t, c] of [[0, '#ffffff'], [0.35, '#b9c2cc'], [0.5, '#5d6670'], [0.56, '#e9eef2'], [1, '#8c96a1']]) gr.addColorStop(t, c);
  g.fillStyle = gr; g.fillText(word, cx, cy);
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4; g.strokeText(word, cx - 4, cy - 5);
  g.restore();
  for (let i = 0; i < 9; i++) drip(g, 280 + R() * 470, cy + 100, 14 + R() * 50, 5, i % 2 ? '#c9d1d9' : '#0b0b10');
  speckle(g, R, 240, 160, 60, 880, 460, '#ff3ea5', 1.5);
  // a crown and a tag beside it
  g.save(); g.fillStyle = '#ffd400'; g.strokeStyle = '#0b0b10'; g.lineWidth = 6; path(g, [420, 70, 440, 20, 470, 55, 500, 10, 530, 55, 560, 20, 580, 70]); g.fill(); g.stroke(); g.restore();
  g.save(); g.font = 'italic bold 46px "Brush Script MT", "Segoe Script", cursive'; g.fillStyle = '#0b0b10'; g.translate(820, 430); g.rotate(-0.12); g.fillText('vexy', 0, 0); g.restore();
}

function tags(g, W, H) {
  const R = rng(55), names = ['VEX', 'NOMAD', 'KYTE', 'SOLO', 'DREAM', 'BORN', 'OKAY', 'ZEPH', 'MOSH', 'RIVA'];
  let x = 30;
  for (const n of names) {
    if (x > W - 80) break;
    const size = 46 + R() * 40, col = ['#0b0b10', '#0b0b10', '#d8dde2', '#ff2a6d', '#1fb6ff', '#0b0b10'][Math.floor(R() * 6)];
    g.save(); g.translate(x, 70 + R() * 110); g.rotate(-0.25 + R() * 0.3); g.transform(1, 0, -0.35, 1, 0, 0);
    g.font = `${R() < 0.5 ? 'italic ' : ''}bold ${size}px "Brush Script MT", "Segoe Script", "Comic Sans MS", cursive`;
    g.lineJoin = 'round'; g.lineCap = 'round';
    if (col === '#d8dde2') { g.strokeStyle = '#0b0b10'; g.lineWidth = 7; g.strokeText(n, 0, 0); }
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 3.5; g.strokeText(n, 0, 0); g.fillText(n, 0, 0);
    const w = g.measureText(n).width;
    g.beginPath(); g.moveTo(-6, 12); g.quadraticCurveTo(w * 0.5, 30 + R() * 14, w + 16, 4); g.stroke();   // the underline
    if (R() < 0.4) { g.beginPath(); g.moveTo(w * 0.2, -size * 0.6); g.lineTo(w * 0.35, -size * 0.95); g.lineTo(w * 0.5, -size * 0.65); g.lineTo(w * 0.65, -size * 0.95); g.lineTo(w * 0.8, -size * 0.6); g.stroke(); }   // a crown
    if (R() < 0.5) for (let k = 0; k < 3; k++) drip(g, R() * w, 6, 8 + R() * 26, 2.5, col);
    g.restore();
    x += 50 + size * n.length * 0.42 + R() * 30;
  }
}

function cartoon(g, W, H) {
  const R = rng(77);
  // a turquoise sky, halftone dots, a starburst behind him
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#36d1c4'); bg.addColorStop(1, '#1b7fc4'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.18)'; for (let y = 10; y < H; y += 18) for (let x = (y / 18 % 2) * 9; x < W; x += 18) { const r = 2 + 3 * (1 - y / H); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  g.save(); g.translate(330, 260); for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#ffe45c' : '#ffcb2f'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 520, i / 20 * TAU, (i + 1) / 20 * TAU); g.closePath(); g.fill(); } g.restore();
  const ink = '#141018', line = w => { g.lineWidth = w; g.strokeStyle = ink; g.stroke(); };
  g.save(); g.translate(330, 290); g.lineJoin = 'round'; g.lineCap = 'round';
  // body, wing holding the can, feet
  g.fillStyle = '#ffd21a'; smooth(g, [-120, 40, -110, -40, -40, -70, 60, -60, 120, 10, 110, 120, 0, 170, -100, 140]); g.fill(); line(8);
  g.fillStyle = '#ff8a1a'; for (const x of [-50, 40]) { path(g, [x - 40, 190, x + 30, 190, x + 50, 214, x - 50, 214]); g.fill(); line(6); }
  g.fillStyle = '#ffc400'; smooth(g, [80, 10, 170, -30, 210, -10, 170, 40, 110, 60]); g.fill(); line(7);
  g.fillStyle = '#e8293b'; g.fillRect(190, -90, 46, 96); g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(190, -90, 46, 96); g.fillStyle = '#eee'; g.fillRect(203, -110, 20, 22); g.strokeRect(203, -110, 20, 22);
  // the spray coming out of the can: a big pink cloud
  for (let i = 0; i < 14; i++) mist(g, 250 + i * 18 + R() * 20, -130 - i * 6 + R() * 30, 30 + i * 3, '#ff2fb3', 0.45);
  // head, cap, headphones, eyes, beak
  g.fillStyle = '#ffd21a'; g.beginPath(); g.arc(-10, -140, 92, 0, TAU); g.fill(); line(8);
  g.fillStyle = '#e8293b'; g.beginPath(); g.arc(-10, -170, 84, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fill(); line(7);
  path(g, [-100, -175, -190, -160, -185, -145, -95, -150]); g.fill(); line(6);
  g.fillStyle = '#2a2a33'; g.beginPath(); g.arc(-10, -150, 104, Math.PI * 1.08, Math.PI * 1.92); line(14);
  for (const x of [-110, 92]) { g.fillStyle = '#2a2a33'; g.beginPath(); g.ellipse(x, -140, 22, 34, 0, 0, TAU); g.fill(); line(6); }
  for (const [x, r] of [[-38, 30], [30, 34]]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, -140, r * 0.8, r, 0, 0, TAU); g.fill(); line(6); g.fillStyle = ink; g.beginPath(); g.arc(x + 8, -132, r * 0.38, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 12, -140, 4, 0, TAU); g.fill(); }
  g.fillStyle = '#ff8a1a'; smooth(g, [-60, -95, 0, -110, 60, -96, 40, -70, -20, -66]); g.fill(); line(6);
  g.beginPath(); g.moveTo(-50, -88); g.quadraticCurveTo(0, -78, 52, -90); line(4);
  g.restore();
  // the speech bubble
  g.save(); g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 8; smooth(g, [600, 110, 640, 40, 780, 30, 930, 50, 970, 130, 930, 210, 780, 225, 660, 210, 610, 170]); g.fill(); g.stroke();
  path(g, [640, 200, 560, 260, 690, 214]); g.fill(); g.stroke();
  wildWord(g, 'QUACK!', 790, 128, 84, ['#ff3b3b', '#ff9f1a'], R, { block: '#541414', arrows: false, shine: false }); g.restore();
  g.save(); g.font = 'italic 900 30px "Arial Black", Impact, sans-serif'; g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 6; g.textAlign = 'right'; g.strokeText('KENNET SIDE KREW', W - 40, H - 32); g.fillText('KENNET SIDE KREW', W - 40, H - 32); g.restore();
}

function space(g, W, H) {
  const R = rng(1977 + 5);
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#05040f'); bg.addColorStop(0.6, '#141042'); bg.addColorStop(1, '#2d0b3a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) mist(g, R() * W, R() * H, 80 + R() * 140, ['#6b2cff', '#ff2f8e', '#1fa8ff'][i % 3], 0.22);
  for (let i = 0; i < 380; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; g.fillRect(R() * W, R() * H, R() < 0.95 ? 1.5 : 3, R() < 0.95 ? 1.5 : 3); }
  // the ringed planet and its moons
  g.save(); g.translate(760, 360);
  const pl = g.createRadialGradient(-50, -60, 20, 0, 0, 170); pl.addColorStop(0, '#ffcf8a'); pl.addColorStop(0.6, '#e0663a'); pl.addColorStop(1, '#3a0f22');
  g.save(); g.rotate(-0.3); g.strokeStyle = 'rgba(255,214,160,0.55)'; g.lineWidth = 16; g.beginPath(); g.ellipse(0, 0, 290, 60, 0, Math.PI, TAU); g.stroke(); g.restore();
  g.fillStyle = pl; g.beginPath(); g.arc(0, 0, 160, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(0, 0, 160, 0, TAU); g.clip(); g.strokeStyle = 'rgba(80,20,30,0.35)'; g.lineWidth = 14; for (let k = -4; k <= 4; k++) { g.beginPath(); g.ellipse(0, k * 34, 200, 18, -0.3, 0, TAU); g.stroke(); } g.restore();
  g.save(); g.rotate(-0.3); g.strokeStyle = 'rgba(255,224,180,0.75)'; g.lineWidth = 16; g.beginPath(); g.ellipse(0, 0, 290, 60, 0, 0, Math.PI); g.stroke(); g.restore();
  g.restore();
  for (const [x, y, r, c] of [[930, 110, 34, '#9fb4d9'], [560, 70, 18, '#d6c8b0']]) { const m = g.createRadialGradient(x - r * 0.4, y - r * 0.4, 2, x, y, r); m.addColorStop(0, '#fff'); m.addColorStop(1, c); g.fillStyle = m; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  // the starfighter: a long wedge, twin engine pods with their glow, wing cannons firing
  g.save(); g.translate(560, 220); g.rotate(-0.18);
  for (const y of [-40, 40]) { g.strokeStyle = '#ff2f4f'; g.lineWidth = 6; g.shadowColor = '#ff2f4f'; g.shadowBlur = 16; g.beginPath(); g.moveTo(150, y); g.lineTo(430, y - 6); g.stroke(); }
  g.shadowBlur = 0;
  for (const y of [-26, 26]) { mist(g, -150, y, 60, '#4fd2ff', 0.9); g.fillStyle = '#9aa3ad'; g.fillRect(-140, y - 14, 120, 28); g.fillStyle = '#4fd2ff'; g.beginPath(); g.ellipse(-142, y, 8, 13, 0, 0, TAU); g.fill(); }
  const hull = g.createLinearGradient(0, -60, 0, 60); hull.addColorStop(0, '#f2f4f7'); hull.addColorStop(1, '#7d8794');
  g.fillStyle = hull; g.strokeStyle = '#1a1c22'; g.lineWidth = 4; path(g, [-110, -34, 40, -60, 200, -8, 200, 8, 40, 60, -110, 34]); g.fill(); g.stroke();
  path(g, [-40, -44, 120, -40, 150, -46, -10, -80]); g.fill(); g.stroke(); path(g, [-40, 44, 120, 40, 150, 46, -10, 80]); g.fill(); g.stroke();
  g.fillStyle = '#e8892a'; g.fillRect(-60, -6, 160, 12);
  g.fillStyle = '#1f6fb8'; path(g, [60, -12, 120, -6, 120, 6, 60, 12]); g.fill();
  g.restore();
  // the pilot's helmet, with the planet in its visor
  g.save(); g.translate(190, 300);
  g.fillStyle = '#f0f1f3'; g.strokeStyle = '#121217'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 130, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = '#e8892a'; g.fillRect(-14, -130, 28, 260); g.strokeRect(-14, -130, 28, 260);
  const vz = g.createLinearGradient(-90, -50, 90, 60); vz.addColorStop(0, '#2a1f6b'); vz.addColorStop(0.5, '#e0663a'); vz.addColorStop(1, '#14102e');
  g.fillStyle = vz; smooth(g, [-100, -20, -60, -70, 60, -70, 100, -20, 90, 40, 0, 70, -90, 40]); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(-50, -40, 26, 9, -0.4, 0, TAU); g.fill();
  g.fillStyle = '#121217'; g.fillRect(-150, 120, 300, 40); g.restore();
  g.save(); g.font = 'italic 900 52px "Arial Black", Impact, sans-serif'; g.textAlign = 'left'; const t = g.createLinearGradient(0, 400, 0, 470); t.addColorStop(0, '#fff36b'); t.addColorStop(1, '#ff7a1a');
  g.fillStyle = t; g.strokeStyle = '#120a24'; g.lineWidth = 9; g.strokeText('BEYOND THE M4', 360, 470); g.fillText('BEYOND THE M4', 360, 470); g.restore();
}

function river(g, W, H) {
  const R = rng(1121);
  const sky = g.createLinearGradient(0, 0, 0, H * 0.62); sky.addColorStop(0, '#2b1a5c'); sky.addColorStop(0.45, '#c6407a'); sky.addColorStop(1, '#ffb347'); g.fillStyle = sky; g.fillRect(0, 0, W, H * 0.62);
  // a striped setting sun
  g.save(); g.beginPath(); g.arc(640, 300, 120, 0, TAU); g.clip(); const sun = g.createLinearGradient(0, 180, 0, 420); sun.addColorStop(0, '#fff3a0'); sun.addColorStop(1, '#ff5e3a'); g.fillStyle = sun; g.fillRect(500, 170, 280, 260);
  g.fillStyle = '#e8507e'; for (let k = 0; k < 6; k++) g.fillRect(500, 250 + k * 18, 280, 4 + k * 1.6); g.restore();
  // the skyline: a glass tower with fins, the tall one with its blade, a church tower, blocks
  g.fillStyle = '#1b1238';
  const sk = [[40, 230, 60], [100, 200, 48], [150, 140, 70], [220, 250, 50], [270, 120, 56], [330, 210, 42], [380, 160, 60], [760, 175, 64], [830, 235, 46], [880, 205, 70], [950, 250, 74]];
  for (const [x, top, w] of sk) g.fillRect(x, H * 0.62 - (H * 0.62 - top), w, H * 0.62 - top);
  g.fillRect(450, 70, 66, H * 0.62 - 70); path(g, [500, 70, 516, 70, 516, 0, 506, 0]); g.fill();                          // the blade's spire
  g.fillStyle = '#251a4a'; for (let x = 456; x < 512; x += 9) g.fillRect(x, 80, 3, H * 0.62 - 90);
  g.fillStyle = '#1b1238'; g.fillRect(560, 150, 30, H * 0.62 - 150); for (let k = 0; k < 4; k++) g.fillRect(556 + k * 9, 140, 5, 12);  // church tower
  g.fillStyle = 'rgba(255,220,150,0.8)'; for (let i = 0; i < 60; i++) { const [x, top, w] = sk[Math.floor(R() * sk.length)]; g.fillRect(x + 4 + R() * (w - 10), top + 8 + R() * (H * 0.62 - top - 20), 4, 5); }
  // the river: the sky upside down in stripes, the sun's path, two swans, reeds
  const wat = g.createLinearGradient(0, H * 0.62, 0, H); wat.addColorStop(0, '#ff9a4a'); wat.addColorStop(0.3, '#a8306a'); wat.addColorStop(1, '#1d1240'); g.fillStyle = wat; g.fillRect(0, H * 0.62, W, H * 0.38);
  for (let y = H * 0.63; y < H; y += 7) { g.fillStyle = `rgba(255,240,180,${0.5 * (1 - (y - H * 0.62) / (H * 0.38))})`; const w = 30 + R() * 140; g.fillRect(640 - w / 2 + (R() - 0.5) * 30, y, w, 2.5); }
  for (const [x, y, s, d] of [[300, 420, 1, 1], [400, 446, 0.75, 1]]) {
    g.save(); g.translate(x, y); g.scale(s * d, s); g.fillStyle = '#fbf7f0'; g.strokeStyle = '#1b1238'; g.lineWidth = 3;
    smooth(g, [-70, 0, -40, -30, 30, -34, 70, -12, 60, 10, -40, 12]); g.fill(); g.stroke();
    g.lineWidth = 14; g.strokeStyle = '#fbf7f0'; g.lineCap = 'round'; g.beginPath(); g.moveTo(50, -14); g.quadraticCurveTo(70, -70, 40, -90); g.stroke();
    g.fillStyle = '#fbf7f0'; g.beginPath(); g.arc(42, -92, 11, 0, TAU); g.fill(); g.fillStyle = '#ff7a1a'; path(g, [26, -94, 6, -88, 28, -86]); g.fill(); g.fillStyle = '#1b1238'; g.beginPath(); g.arc(40, -95, 3, 0, TAU); g.fill();
    g.fillStyle = 'rgba(251,247,240,0.25)'; g.beginPath(); g.ellipse(0, 22, 70, 8, 0, 0, TAU); g.fill(); g.restore();
  }
  g.strokeStyle = '#120b26'; g.lineWidth = 4; for (let i = 0; i < 60; i++) { const x = (i < 30 ? R() * 180 : W - R() * 160), h = 40 + R() * 90; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + (R() - 0.5) * 20, H - h / 2, x + (R() - 0.5) * 30, H - h); g.stroke(); }
  g.save(); g.font = 'italic 900 40px "Arial Black", Impact, sans-serif'; g.fillStyle = '#fff3a0'; g.strokeStyle = '#1b1238'; g.lineWidth = 8; g.textAlign = 'right'; g.strokeText('WHERE THE KENNET MEETS THE THAMES', W - 30, 50); g.fillText('WHERE THE KENNET MEETS THE THAMES', W - 30, 50); g.restore();
}

function geo(g, W, H) {
  const R = rng(2020), pal = ['#ff4d6d', '#ff8fa3', '#ffd166', '#06d6a0', '#118ab2', '#073b4c', '#8338ec', '#ffbe0b'];
  // a sunburst of low-poly triangles out from the heart
  const cx = W / 2, cy = H / 2, N = 14, M = 6, pts = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const jx = i === 0 || i === N ? 0 : (R() - 0.5) * 40, jy = j === 0 || j === M ? 0 : (R() - 0.5) * 40; pts.push([i / N * W + jx, j / M * H + jy]); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    const a = pts[j * (N + 1) + i], b = pts[j * (N + 1) + i + 1], c = pts[(j + 1) * (N + 1) + i], d = pts[(j + 1) * (N + 1) + i + 1];
    for (const t of [[a, b, d], [a, d, c]]) { const mx = (t[0][0] + t[1][0] + t[2][0]) / 3, my = (t[0][1] + t[1][1] + t[2][1]) / 3, ang = Math.atan2(my - cy, mx - cx), k = Math.floor(((ang + Math.PI) / TAU) * 8 + R() * 0.6) % 8;
      g.fillStyle = pal[k]; g.beginPath(); g.moveTo(...t[0]); g.lineTo(...t[1]); g.lineTo(...t[2]); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 1; g.stroke(); }
  }
  // the heart, in black outline and red with a highlight
  g.save(); g.translate(cx, cy + 10); g.beginPath(); g.moveTo(0, 150); g.bezierCurveTo(-260, -20, -120, -210, 0, -90); g.bezierCurveTo(120, -210, 260, -20, 0, 150); g.closePath();
  g.lineWidth = 26; g.strokeStyle = '#120a16'; g.stroke(); const hg = g.createLinearGradient(0, -160, 0, 150); hg.addColorStop(0, '#ff5d73'); hg.addColorStop(1, '#b3122e'); g.fillStyle = hg; g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(-80, -70, 34, 14, -0.6, 0, TAU); g.fill(); g.restore();
  g.save(); g.font = '900 64px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.strokeStyle = '#120a16'; g.lineWidth = 10; g.strokeText('RDG', cx, cy + 10); g.fillText('RDG', cx, cy + 10); g.restore();
}

const PAINT = { escape, fox, pigeon, flower, wild, chrome, tags, cartoon, space, river, geo };

// the texture of a piece, painted the first time it's asked for
const cache = new Map();
export function artTexture(name) {
  if (cache.has(name)) return cache.get(name);
  if (typeof document === 'undefined') return null;
  const P = PIECES[name], c = document.createElement('canvas'); c.width = P.w; c.height = P.h;
  const g = c.getContext('2d');
  PAINT[name](g, P.w, P.h);
  // weathering: the wall's grain showing through, a little fading
  const R = rng(name.length * 977);
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < P.w * P.h / 900; i++) { g.globalAlpha = 0.15 + R() * 0.35; g.fillRect(R() * P.w, R() * P.h, 1 + R() * 2, 1 + R() * 2); }
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  cache.set(name, t);
  return t;
}
// a material for a piece: lit like the wall it's on, never fighting it for depth
const mats = new Map();
export function artMaterial(name) {
  if (mats.has(name)) return mats.get(name);
  const map = artTexture(name);
  const m = new THREE.MeshStandardNodeMaterial({ map, transparent: true, alphaTest: 0.06, roughness: 0.9, metalness: 0, depthWrite: false, color: map ? 0xffffff : 0x888888 });
  m.polygonOffset = true; m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -4;
  mats.set(name, m);
  return m;
}
