// (v1.6.1) The casino's sound, all made here with Web Audio (no files to load): the floor (a crowd's murmur, the
// far-off chimes of other people's machines), the reels (a ratchet while they turn, a thunk as each one stops), the
// wins (bells that climb, coins that tumble, more for a bigger win), chips, cards, the roulette ball and the buttons.
let ctx = null, master = null, amb = null, noiseBuf = null;
const now = () => ctx.currentTime;

export function unlock() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 + w * 0.08; }
    noiseBuf = b;
    ambience();
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export function setMuffled(on) { if (amb) amb.f.frequency.setTargetAtTime(on ? 380 : 900, now(), 0.3); }

function noise(gain, freq, q, dur, t = now(), type = 'bandpass', pan = 0) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = 1 + Math.random() * 0.2;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const p = ctx.createStereoPanner(); p.pan.value = pan;
  s.connect(f).connect(g).connect(p).connect(master); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  return { s, f, g };
}
function tone(freq, gain, dur, t = now(), type = 'sine', pan = 0, out = master) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const p = ctx.createStereoPanner(); p.pan.value = pan;
  o.connect(g).connect(p).connect(out); o.start(t); o.stop(t + dur + 0.05);
  return o;
}
// a bell: a few inharmonic partials, as a struck chime
function bell(freq, gain, t = now(), pan = 0, dur = 1.1) {
  for (const [m, k] of [[1, 1], [2.76, 0.45], [5.4, 0.2], [0.5, 0.25]]) tone(freq * m, gain * k, dur / (m > 1 ? m * 0.6 : 1), t, 'sine', pan);
}

// ---- the floor
function ambience() {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
  const bp = ctx.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 420; bp.gain.value = 9; bp.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = 0.055;
  // a murmur that swells and falls, as voices do
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.23; lg.gain.value = 0.018; lfo.connect(lg).connect(g.gain); lfo.start();
  s.connect(bp).connect(f).connect(g).connect(master); s.start();
  amb = { s, f, g };
  // somebody else's machine, somewhere on the floor
  const far = () => {
    if (!ctx) return;
    if (ctx.state === 'running' && document.visibilityState === 'visible') {
      const t = now(), pan = Math.random() * 1.6 - 0.8, base = [523, 587, 659, 784, 880][Math.floor(Math.random() * 5)], r = Math.random();
      if (r < 0.55) for (let i = 0; i < 3 + Math.floor(Math.random() * 4); i++) bell(base * [1, 1.25, 1.5, 2][i % 4], 0.012, t + i * 0.09, pan, 0.6);
      else if (r < 0.8) for (let i = 0; i < 6; i++) noise(0.02, 3000 + Math.random() * 2000, 6, 0.08, t + i * 0.07 + Math.random() * 0.03, 'bandpass', pan);
      else tone(base / 2, 0.01, 0.4, t, 'triangle', pan);
    }
    setTimeout(far, 900 + Math.random() * 2600);
  };
  setTimeout(far, 1200);
}

// ---- reels: the ratchet while they turn, a thunk as each stops (stops: seconds from now, one per reel)
export function reelSpin(stops) {
  if (!ctx) return; const t0 = now(), end = Math.max(...stops);
  // a whirring motor under it all
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t0); o.frequency.linearRampToValueAtTime(110, t0 + 0.3); f.type = 'lowpass'; f.frequency.value = 500;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.03, t0 + 0.08); g.gain.setValueAtTime(0.03, t0 + end - 0.1); g.gain.linearRampToValueAtTime(0, t0 + end + 0.05);
  o.connect(f).connect(g).connect(master); o.start(t0); o.stop(t0 + end + 0.1);
  // the ticks of the symbols going past, slowing as each reel comes in
  let t = t0 + 0.04, n = 0;
  while (t < t0 + end) {
    const left = stops.filter(s => t0 + s > t).length; if (!left) break;
    noise(0.05 * left / stops.length + 0.02, 2400, 3, 0.025, t, 'bandpass', (n++ % 3 - 1) * 0.35);
    t += 0.045 + (1 - left / stops.length) * 0.03;
  }
  stops.forEach((s, i) => { const ts = t0 + s, pan = (i - (stops.length - 1) / 2) * 0.4; tone(140, 0.22, 0.14, ts, 'sine', pan); noise(0.14, 900, 1.5, 0.08, ts, 'bandpass', pan); tone(880 + i * 110, 0.03, 0.12, ts + 0.01, 'square', pan); });
}
// a win: bells climbing an arpeggio (more notes for more), coins tumbling into the tray
export function win(mult = 2) {
  if (!ctx) return; const t = now(), notes = [523, 659, 784, 1047, 1319, 1568, 2093];
  const n = mult >= 20 ? 14 : mult >= 5 ? 9 : 5;
  for (let i = 0; i < n; i++) bell(notes[i % notes.length] * (i >= notes.length ? 2 : 1), 0.07, t + i * 0.085, (i % 2 ? 0.25 : -0.25), 0.9);
  const coins = mult >= 20 ? 60 : mult >= 5 ? 30 : 12;
  for (let i = 0; i < coins; i++) { const tc = t + 0.25 + i * (0.05 + Math.random() * 0.04); tone(3200 + Math.random() * 2600, 0.035, 0.12, tc, 'sine', Math.random() - 0.5); noise(0.03, 6000, 4, 0.03, tc); }
  if (mult >= 20) for (let i = 0; i < 4; i++) tone([262, 330, 392, 523][i], 0.06, 1.4, t + 0.9, 'triangle');
}
export function push() { if (!ctx) return; const t = now(); bell(659, 0.05, t, 0, 0.7); bell(784, 0.05, t + 0.12, 0, 0.7); }
export function lose() { if (!ctx) return; const t = now(); tone(330, 0.05, 0.28, t, 'triangle'); tone(262, 0.05, 0.4, t + 0.16, 'triangle'); }
// a chip set down on the felt (n: how many in the stack)
export function chip(n = 1) {
  if (!ctx) return; const t = now();
  for (let i = 0; i < Math.min(5, n); i++) { const ti = t + i * 0.035; noise(0.12, 3400 + Math.random() * 800, 8, 0.05, ti); tone(2600 + Math.random() * 600, 0.04, 0.06, ti, 'sine'); }
}
export function card() { if (!ctx) return; const t = now(); noise(0.09, 2600, 0.7, 0.09, t, 'highpass'); noise(0.05, 700, 1, 0.05, t + 0.06); }
export function click() { if (!ctx) return; const t = now(); noise(0.07, 2000, 2, 0.03, t); tone(1400, 0.025, 0.04, t, 'square'); }
// the roulette ball: rolling round the rim, slowing, clattering over the frets and dropping into a pocket
export function roulette(dur = 3.0) {
  if (!ctx) return; const t0 = now();
  const r = noise(0.07, 1800, 2.5, dur * 0.72, t0, 'bandpass');
  r.f.frequency.setValueAtTime(2600, t0); r.f.frequency.exponentialRampToValueAtTime(900, t0 + dur * 0.7);
  let t = t0 + dur * 0.62, gap = 0.05;
  while (t < t0 + dur - 0.05) { noise(0.12, 2800 + Math.random() * 1500, 6, 0.04, t, 'bandpass', Math.random() * 0.4 - 0.2); tone(1800 + Math.random() * 900, 0.03, 0.05, t); t += gap; gap *= 1.28; }
  noise(0.16, 1500, 3, 0.1, t0 + dur - 0.02); tone(520, 0.06, 0.2, t0 + dur - 0.02, 'triangle');
}
export function footstep() { if (!ctx) return; const t = now(); noise(0.03, 300, 1, 0.08, t, 'lowpass'); }
