// (v1.5.4) Aim and look sensitivity, set out like a console shooter's Settings › Controls (Call of Duty, Battlefield):
//   · Look sensitivity (touch and mouse): 1 to 20
//   · Controller: horizontal and vertical look sensitivity, 1 to 20 each
//   · ADS multipliers: aiming down the sights (iron sights, red dot, holo) and through a magnified scope (the sniper,
//     at its first and second zoom), each 0.10 to 2.00 times the look sensitivity; the weapon's own feel (weaponsData's
//     aimProfile.sens) still applies on top
//   · Response curve for the stick: Standard (fine near the middle, quick at the edge), Linear, Dynamic (an S: steady
//     in the middle, slower still for small corrections, quick at the edge)
//   · Stick deadzone: 0 to 30%
//   · Invert look (vertical)
// The game's menu (gameMenu.js) keeps them with the other settings; G.aim is what player.js, input.js and controller.js read.
export const AIM_DEFAULTS = { look: 7, padH: 7, padV: 7, ads: 1.0, scope: 1.0, curve: 'Standard', dead: 12, invert: false };
// the sliders: key, label, min, max, step, how it reads
export const AIM_SLIDERS = [
  ['look', 'Look sensitivity (touch / mouse)', 1, 20, 1, v => String(v)],
  ['padH', 'Controller horizontal sensitivity', 1, 20, 1, v => String(v)],
  ['padV', 'Controller vertical sensitivity', 1, 20, 1, v => String(v)],
  ['ads', 'ADS sensitivity multiplier (sights)', 0.1, 2, 0.05, v => v.toFixed(2)],
  ['scope', 'ADS multiplier (magnified scopes)', 0.1, 2, 0.05, v => v.toFixed(2)],
  ['dead', 'Stick deadzone', 0, 30, 1, v => v + '%'],
];
export const AIM_CURVES = ['Standard', 'Linear', 'Dynamic'];

// settings (as saved) to what the game reads: multipliers where 8 on a slider is the old feel
export function aimFrom(s = {}) {
  const n = (k, lo, hi) => { const v = +s[k]; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : AIM_DEFAULTS[k]; };
  return {
    touch: n('look', 1, 20) / 8, padH: n('padH', 1, 20) / 8, padV: n('padV', 1, 20) / 8,
    ads: n('ads', 0.1, 2), scope: n('scope', 0.1, 2), dead: n('dead', 0, 30) / 100,
    curve: AIM_CURVES.includes(s.curve) ? s.curve : AIM_DEFAULTS.curve, invert: s.invert === true || s.invert === 'On',
  };
}
// the right stick, after the deadzone: -1..1 in, -1..1 out (aiming: a touch steeper, for precise laying on)
export function stickCurve(x, kind, aiming) {
  const a = Math.abs(x), s = Math.sign(x);
  if (kind === 'Linear') return x;
  if (kind === 'Dynamic') { const y = a < 0.5 ? 2 * a * a * a / 0.5 ** 2 * 0.5 : 1 - Math.pow(2 - 2 * a, 2) / 2; return s * Math.pow(y, aiming ? 1.25 : 1); }
  return s * Math.pow(a, aiming ? 2.2 : 1.5);
}
// the deadzone, rescaled so the stick still reaches 1
export function deadzone(x, d) { const a = Math.abs(x); return a <= d ? 0 : Math.sign(x) * (a - d) / (1 - d); }
