// How the player's engine is voiced from the recorded rpm loops (audio.js), v0.66.
//
// Before: each loop was re-pitched by rpm / its own rpm, up to 2.1x. The V8 sports bank's top loop is 3,400 rpm, so
// past it the recording was sped up to a chipmunk whine; the everyday cars' loops are grains of one idle laid ever
// faster, buzzing at the top; and every everyday car shared that one bank at the same pitch, so they all sounded
// alike. Now:
//  * soundRpm: the sound climbs through the loops at 62% of the engine's rate above idle (a first-gear pull to the
//    redline sweeps the loops the way a recording of one would, instead of racing off the top of the bank);
//  * rateFor: a loop's pitch follows that rpm a little less than in proportion (power 0.85) and stops at 1.45x;
//  * voiceFor: each kind of car its own pitch, tone (how far the filter opens) and loudness: a small hatch higher and
//    thinner, a saloon in the middle, an estate a touch lower, an SUV or van lower and darker, a taxi a diesel's
//    clatter; the sports cars keep their own banks and pitch factors.
// tools/audio/engine_sim.py renders a first-gear pull offline with this mapping (engine_voice_ref.py mirrors it).

export function soundRpm(rpm) { return rpm > 800 ? 800 + (rpm - 800) * 0.62 : rpm; }
export function rateFor(srpm, loopRpm, pf = 1) { return Math.max(0.6, Math.min(1.45, Math.pow(srpm / loopRpm, 0.85) * pf)); }

// by the car's body (vehicles.js prof): pitch, filter (multiplies the opening), loudness
const BY_PROF = {
  hatch: { pf: 1.12, tone: 1.08, gain: 0.95 },
  saloon: { pf: 1.0, tone: 1.0, gain: 1.0 },
  estate: { pf: 0.94, tone: 0.92, gain: 1.0 },
  suv: { pf: 0.86, tone: 0.8, gain: 1.08 },
  van: { pf: 0.8, tone: 0.72, gain: 1.12 },
};
// a few models with a character of their own
const BY_MODEL = {
  compact: { pf: 1.2, tone: 1.12, gain: 0.9 },     // a little city car, revving high
  hothatch: { pf: 1.06, tone: 1.15, gain: 1.05 },
  taxi: { pf: 0.84, tone: 0.75, gain: 1.05 },
  police: { pf: 0.95, tone: 1.05, gain: 1.05 },
  pickup: { pf: 0.82, tone: 0.75, gain: 1.1 },
  offroad: { pf: 0.84, tone: 0.78, gain: 1.08 },
  renegade: { pf: 1.0, tone: 0.95, gain: 1.0 },
};
export function voiceFor(model, def) {
  return BY_MODEL[model] || BY_PROF[def?.prof] || BY_MODEL[def?.like] || BY_PROF[def?.like] || { pf: 1, tone: 1, gain: 1 };
}
// the engine's filter: opens with the throttle and the revs, much less than it did (it reached 9.6 kHz flat out,
// which is where the hiss of the stretched recording lives)
export function engineCutoff(thr, rpm, tone = 1) { return Math.min(6500, (700 + thr * 2600 + rpm * 0.25) * tone); }
// the rush of air past the car: from 55 mph, at most about a third of what it was, and dark inside the car
export function rushLevel(sp, nos, inside) { const rk = Math.max(0, Math.min(0.18, (sp - 25) / 120)) + nos * 0.2; return rk * (inside ? 0.4 : 1); }
