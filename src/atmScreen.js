// (v0.95) the faces of the cash machines: a lit welcome screen in the bank's colours and a lit "cash machine" sign
// over it, drawn once per brand on a canvas (bank fronts in interiors.js, the street machines in streetAtms.js).
import * as THREE from 'three/webgpu';

const cache = new Map();
const hexOf = c => '#' + c.toString(16).padStart(6, '0');
function canvasTex(key, w, h, draw) {
  if (cache.has(key)) return cache.get(key);
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; cache.set(key, t); return t;
}

// the screen: the bank's colour across the top with its name, "Welcome", the card prompt, the side keys' options
export function atmScreenTex(brand = 0x1f4e79, name = 'Cash machine') {
  return canvasTex('scr:' + brand + ':' + name, 256, 192, (g, w, h) => {
    const top = hexOf(brand), grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#0d2240'); grd.addColorStop(1, '#06101e'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = top; g.fillRect(0, 0, w, 40); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, w, 3);
    g.fillStyle = '#fff'; g.font = '700 19px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name.toUpperCase(), w / 2, 21, w - 16);
    g.font = '700 30px Arial'; g.fillText('Welcome', w / 2, 78);
    g.font = '15px Arial'; g.fillStyle = '#cfe2ff'; g.fillText('Please insert your card', w / 2, 108);
    // the card going in: a little animated-looking arrow and card
    g.fillStyle = '#f2b705'; g.fillRect(w / 2 - 22, 124, 44, 28); g.fillStyle = '#0d2240'; g.fillRect(w / 2 - 16, 131, 14, 10);
    g.fillStyle = '#9ec4ff'; g.font = '12px Arial';
    g.textAlign = 'left'; g.fillText('◂ Balance', 8, 170); g.textAlign = 'right'; g.fillText('Cash ▸', w - 8, 170);
    g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '10px Arial'; g.fillText('Free cash withdrawals', w / 2, 186);
  });
}
// the sign over a machine: white on green, lit from inside
export function atmSignTex() {
  return canvasTex('sign', 256, 64, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#2fb86a'); grd.addColorStop(1, '#1e8a4c'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 0, w, 3);
    g.fillStyle = '#fff'; g.font = '700 30px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CASH MACHINE', w / 2, 27);
    g.font = '13px Arial'; g.fillText('Free withdrawals · 24 hours', w / 2, 52);
  });
}
// a window band for a bank front: the bank's colour, what it offers in white
export function bankBandTex(brand = 0x1f4e79) {
  return canvasTex('band:' + brand, 512, 64, (g, w, h) => {
    g.fillStyle = hexOf(brand); g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, 0, w, 4);
    g.fillStyle = '#fff'; g.font = '600 24px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Current accounts · Savings · Mortgages · Business', w / 2, h / 2 + 2, w - 20);
  });
}
