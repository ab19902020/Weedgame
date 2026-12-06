// Cal's weapons: ten from the Silo/Lost Signal armoury (Quaternius Ultimate Guns Pack, CC0 1.0,
// www/weapons/SOURCES.txt) with the owner's own handling recordings (www/sfx/guns) and, from v1.2.5, each weapon's own
// firing recordings, several takes each (www/sfx/gunbank.ogg, tools/audio/build_guns.py; `sample` names a cue there). Data only, so
// the catalogue can be checked without a browser (tools/test/unit/weapons.test.mjs).
//
// Every model is metric with the bore along +Z, up +Y and the gun's left +X. The points below were measured
// from the meshes themselves (the pistol grip is the 'Grip' material, the stock and handguard 'Furniture'):
//   grip      the middle of the pistol grip, where the right palm goes
//   gripAxis  down the grip, top to bottom (the fingers wrap round it)
//   fore      where the left hand holds (handguard, pump, the front of an SMG), or null one-handed
//   butt      the middle of the butt plate, which sits in the right shoulder (long guns)
//   muzzle    where the round leaves the barrel
//   sight     the rear sight (the eye lines up behind it when aiming a long gun)
// `scale` takes each low-poly model to a believable size in Cal's hands (the pack's rifles are about
// two-thirds size). hold: 'pistol' (two hands on a handgun), 'smg' (held in front of the chest, no stock),
// 'rifle' (butt in the shoulder), 'knife'.
export const WEAPONS = [
  { key: 'knife', name: 'Combat knife', file: 'combat_knife', hold: 'knife', icon: 'knife', scale: 1.1,
    grip: [0, 0, -0.056], gripAxis: [0, 0, -1], blade: [0, 0, 0.12],
    melee: true, damage: 55, rpm: 150, reach: 1.7 },
  { key: 'pistol', name: 'Pistol', file: 'glock_19', hold: 'pistol', icon: 'pistol', scale: 1.2,
    grip: [0, -0.05, -0.033], gripAxis: [0, -0.89, -0.45], muzzle: [0, 0.017, 0.096], sight: [0, 0.03, -0.046],
    automatic: false, rpm: 420, mag: 15, reload: 1.35, reloadKind: 'pistol', damage: 34, headMult: 2.8, stoppingPower: 1.0, spread: 0.0085, range: 78, recoil: 0.13,
    aimProfile: { reticle: 'pistol', fov: 48, sens: 0.65, bloomStep: 0.006, bloomMax: 0.028, kick: 0.011 },
    fire: { sample: 'pistol', rate: 1.0, gain: 0.82 } },
  { key: 'heavy', name: 'Heavy pistol', file: 'pistol_04', hold: 'pistol', icon: 'pistol', scale: 1.25,
    grip: [0, -0.05, -0.033], gripAxis: [0, -0.89, -0.45], muzzle: [0, 0.017, 0.118], sight: [0, 0.03, -0.046],
    automatic: false, rpm: 240, mag: 8, reload: 1.65, reloadKind: 'pistol', damage: 68, headMult: 3.0, stoppingPower: 1.55, spread: 0.011, range: 88, recoil: 0.23,
    aimProfile: { reticle: 'pistol', fov: 46, sens: 0.60, bloomStep: 0.012, bloomMax: 0.040, kick: 0.018 },
    fire: { sample: 'heavy', rate: 1.0, gain: 0.95 } },
  { key: 'uzi', name: 'Uzi', file: 'smg_01', hold: 'smg', icon: 'smg', scale: 1.3,
    grip: [0, -0.062, 0.028], gripAxis: [0, -0.89, 0.45], fore: [0, -0.04, 0.082], muzzle: [0, 0, 0.206], sight: [0, 0.043, -0.04],
    automatic: true, rpm: 960, mag: 32, reload: 1.65, reloadKind: 'pistol', damage: 21, headMult: 2.4, stoppingPower: 0.9, spread: 0.024, range: 54, recoil: 0.095,
    aimProfile: { reticle: 'smg', fov: 46, sens: 0.64, bloomStep: 0.008, bloomMax: 0.048, kick: 0.0085 },
    fire: { sample: 'uzi', rate: 1.04, gain: 0.72 } },
  { key: 'smg', name: 'Suppressed SMG', file: 'smg_02', hold: 'smg', icon: 'smg', scale: 1.3,
    grip: [0, -0.062, 0.028], gripAxis: [0, -0.89, 0.45], fore: [0, -0.04, 0.082], muzzle: [0, 0, 0.187], sight: [0, 0.043, -0.04],
    automatic: true, rpm: 920, mag: 30, reload: 1.7, reloadKind: 'pistol', damage: 20, headMult: 2.5, stoppingPower: 0.85, spread: 0.017, range: 60, recoil: 0.075,
    aimProfile: { reticle: 'smg', fov: 44, sens: 0.60, bloomStep: 0.006, bloomMax: 0.034, kick: 0.0065 },
    fire: { sample: 'smg', rate: 1.0, gain: 0.85, muffle: 6000 } },
  { key: 'shotgun', name: 'Pump shotgun', file: 'mossberg_590a1', hold: 'rifle', icon: 'shotgun', scale: 1.35,
    grip: [0, -0.064, 0.024], gripAxis: [0, -0.89, 0.45], fore: [0, -0.034, 0.19], butt: [0, -0.012, -0.176], muzzle: [0, 0.006, 0.33], sight: [0, 0.023, -0.03],
    automatic: false, rpm: 78, mag: 8, reload: 2.8, reloadKind: 'shells', damage: 20, headMult: 2.2, stoppingPower: 2.1, pellets: 9, spread: 0.054, range: 45, recoil: 0.35, pump: true,
    aimProfile: { reticle: 'shotgun', fov: 50, sens: 0.68, bloomStep: 0.016, bloomMax: 0.046, kick: 0.027 },
    fire: { sample: 'shotgun', rate: 1.0, gain: 1.0 } },
  { key: 'sawnoff', name: 'Sawn-off shotgun', file: 'shotgun_sawed_off', hold: 'smg', icon: 'shotgun', scale: 1.55,
    grip: [0, -0.04, -0.062], gripAxis: [0, -0.55, -0.83], fore: [0, -0.034, 0.1], muzzle: [0, 0.006, 0.17], sight: [0, 0.023, -0.03],
    automatic: false, rpm: 180, mag: 2, reload: 2.0, reloadKind: 'shells', damage: 19, headMult: 2.1, stoppingPower: 2.35, pellets: 12, spread: 0.088, range: 28, recoil: 0.42,
    aimProfile: { reticle: 'shotgun', fov: 52, sens: 0.72, bloomStep: 0.020, bloomMax: 0.060, kick: 0.032 },
    fire: { sample: 'sawnoff', rate: 1.0, gain: 1.0 } },
  { key: 'ak', name: 'Assault rifle', file: 'akm', hold: 'rifle', icon: 'rifle', scale: 1.35,
    grip: [0, -0.068, 0.058], gripAxis: [0, -0.91, 0.42], fore: [0, -0.026, 0.2], butt: [0, -0.012, -0.19], muzzle: [0, 0, 0.362], sight: [0, 0.043, -0.046],
    automatic: true, rpm: 620, mag: 30, reload: 2.2, reloadKind: 'ak', damage: 40, headMult: 2.8, stoppingPower: 1.45, spread: 0.011, range: 135, recoil: 0.16,
    aimProfile: { reticle: 'rifle', fov: 40, sens: 0.52, bloomStep: 0.008, bloomMax: 0.036, kick: 0.0115 },
    fire: { sample: 'ak', rate: 1.0, gain: 0.9 } },
  { key: 'carbine', name: 'Carbine', file: 'assault_rifle_01', hold: 'rifle', icon: 'rifle', scale: 1.35,
    grip: [0, -0.068, 0.056], gripAxis: [0, -0.91, 0.42], fore: [0, -0.026, 0.205], butt: [0, -0.004, -0.176], muzzle: [0, 0, 0.345], sight: [0, 0.043, -0.046],
    automatic: true, rpm: 780, mag: 30, reload: 2.0, reloadKind: 'ar', damage: 35, headMult: 2.7, stoppingPower: 1.35, spread: 0.0095, range: 128, recoil: 0.13,
    aimProfile: { reticle: 'rifle', fov: 38, sens: 0.50, bloomStep: 0.0065, bloomMax: 0.032, kick: 0.009 },
    fire: { sample: 'carbine', rate: 1.0, gain: 0.86 } },
  { key: 'sniper', name: 'Sniper rifle', file: 'sniper_rifle_02', hold: 'rifle', icon: 'sniper', scale: 1.35,
    grip: [0, -0.078, 0.036], gripAxis: [0, -0.91, 0.42], fore: [0, -0.034, 0.23], butt: [0, -0.012, -0.2], muzzle: [0, 0, 0.468], sight: [0, 0.055, -0.117],
    automatic: false, rpm: 52, mag: 5, reload: 2.6, reloadKind: 'bolt', damage: 185, headMult: 3.5, stoppingPower: 2.0, spread: 0.0003, range: 380, recoil: 0.43, zoom: true, bolt: true,
    aimProfile: { reticle: 'sniper', fov: 16, fov2: 8, sens: 0.22, sens2: 0.11, bloomStep: 0.0008, bloomMax: 0.005, kick: 0.026, scope: true },
    fire: { sample: 'sniper', rate: 1.0, gain: 1.0 } },
  { key: 'grenade', name: 'Frag grenade', file: null, hold: 'pistol', icon: 'grenade', scale: 1.0,
    grip: [0, 0, 0], gripAxis: [0, -1, 0], muzzle: [0, 0.04, 0.08],
    throwable: true, automatic: false, rpm: 55, mag: 5, reload: 1.2, reloadKind: 'pistol', damage: 240, headMult: 2.0, stoppingPower: 3.0, blastRadius: 9.5, fuse: 2.3, spread: 0.01, range: 36, recoil: 0.12,
    aimProfile: { reticle: 'grenade', fov: 56, sens: 0.72, bloomStep: 0, bloomMax: 0.01, kick: 0.008 },
    fire: { sample: '9mm', rate: 0.6, gain: 0.2 } },
  // (v1.6.0) a sticky bomb: thrown, it sticks to whatever it hits (a wall, the road, a car, a person); Reload
  // (Circle, R, the Detonate button) sets off every one you've placed
  { key: 'sticky', name: 'Sticky bomb', file: null, hold: 'pistol', icon: 'sticky', scale: 1.0,
    grip: [0, 0, 0], gripAxis: [0, -1, 0], muzzle: [0, 0.04, 0.08],
    throwable: true, sticky: true, automatic: false, rpm: 70, mag: 5, reload: 1.0, reloadKind: 'pistol', damage: 320, headMult: 2.0, stoppingPower: 3.2, blastRadius: 10.5, spread: 0.01, range: 30, recoil: 0.1,
    aimProfile: { reticle: 'grenade', fov: 56, sens: 0.72, bloomStep: 0, bloomMax: 0.01, kick: 0.006 },
    fire: { sample: '9mm', rate: 0.6, gain: 0.2 } },
  { key: 'rpg', name: 'Rocket launcher', file: null, hold: 'rifle', icon: 'rpg', scale: 1.0,
    grip: [0, -0.10, 0.04], gripAxis: [0, -0.95, 0.3], fore: [0, -0.09, 0.24], butt: [0, 0.0, -0.45], muzzle: [0, 0.0, 0.66], sight: [0, 0.07, 0.0],
    launcher: true, automatic: false, rpm: 32, mag: 1, reload: 2.3, reloadKind: 'bolt', damage: 360, headMult: 2.0, stoppingPower: 3.5, blastRadius: 12.5, rocketSpeed: 58, spread: 0.004, range: 240, recoil: 0.72,
    aimProfile: { reticle: 'rpg', fov: 50, sens: 0.56, bloomStep: 0.01, bloomMax: 0.02, kick: 0.055 },
    fire: { sample: 'rpg', rate: 1.0, gain: 1.0 } },
];
export const BY_KEY = Object.fromEntries(WEAPONS.map(w => [w.key, w]));
export const SAMPLES = {
  '9mm': '9mm-single', '308': '308-single', '20g': '20-gauge-single',
  mag9Out: '9mm-mag-out', mag9In: '9mm-mag-in', rack: 'pistol-rack', reload1: 'pistol-reload-1', reload2: 'pistol-reload-2',
  akOut: 'ak-mag-out', akIn: 'ak-mag-in', arOut: 'ar-mag-out', arIn: 'ar-mag-in', boltOut: 'bolt-mag-out', boltIn: 'bolt-mag-in', shell: 'shotgun-load',
};
export const shotInterval = w => 60 / Math.max(1, w.rpm || 600);

// the reload, as the recordings that go with it: [sample, seconds in] (a shotgun takes its shells one at a time)
export function reloadCues(w) {
  const T = w.reload || 1.8;
  switch (w.reloadKind) {
    case 'shells': { const n = Math.min(w.mag, 4); return Array.from({ length: n }, (_, i) => ['shell', 0.2 + i * (T - 0.5) / n]).concat(w.pump ? [['rack', T - 0.2]] : []); }
    case 'ak': return [['akOut', 0.15], ['akIn', T * 0.55], ['rack', T - 0.25]];
    case 'ar': return [['arOut', 0.15], ['arIn', T * 0.55], ['rack', T - 0.25]];
    case 'bolt': return [['boltOut', 0.15], ['boltIn', T * 0.6]];
    default: return [['mag9Out', 0.08], [T < 1.5 ? 'reload1' : 'reload2', T * 0.4], ['mag9In', T * 0.56], ['rack', T - 0.3]];
  }
}
// the pellets or round of one shot: directions (unit vectors) scattered round `dir` by the weapon's spread + live bloom
// (tighter when aimed); rnd is a 0..1 generator so tests can be repeatable
export function spreadDirs(w, dir, aimed, rnd = Math.random, bloom = 0) {
  const n = w.pellets || 1, s = ((w.spread || 0) + (bloom || 0) * 0.45) * (aimed ? 0.52 : 1);
  // a frame round dir
  const up = Math.abs(dir[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  const cx = [dir[1] * up[2] - dir[2] * up[1], dir[2] * up[0] - dir[0] * up[2], dir[0] * up[1] - dir[1] * up[0]];
  const cl = Math.hypot(...cx) || 1; for (let i = 0; i < 3; i++) cx[i] /= cl;
  const cy = [dir[1] * cx[2] - dir[2] * cx[1], dir[2] * cx[0] - dir[0] * cx[2], dir[0] * cx[1] - dir[1] * cx[0]];
  const out = [];
  for (let k = 0; k < n; k++) {
    const r = s * Math.sqrt(rnd()), a = rnd() * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r;
    const d = [dir[0] + cx[0] * u + cy[0] * v, dir[1] + cx[1] * u + cy[1] * v, dir[2] + cx[2] * u + cy[2] * v];
    const l = Math.hypot(...d); out.push([d[0] / l, d[1] / l, d[2] / l]);
  }
  return out;
}
