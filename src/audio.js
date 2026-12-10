import {quietDrive} from './propulsion.js';
import { MODELS } from './vehicles.js';
import { HORN_STYLES } from './carCustom.js';
import fleet from './fleetCues.json';
import cues from './soundCues.json';
import world from './worldCues.json';
import dirtBank from './dirtbikeCues.json';
import roadBikeBank from './motorcycleCues.json';
import v8Bank from './rangeroverCues.json';
import i4Bank from './inline4Cues.json';
import sport4Bank from './sport4Cues.json';
import v8sBank from './v8sCues.json';
import turboBank from './turboCues.json';
import ferrariBank from './ferrariCues.json';
import v12Bank from './v12Cues.json';
import dieselBank from './dieselCues.json';
import superBank from './superCues.json';
import { loadAtSpeed, soundRpm, rateFor, voiceFor, engineCutoff, rushLevel } from './engineVoice.js';
import streetCues from './streetCues.json';
import fishCues from './fishingCues.json';
import boomCues from './explosionCues.json';
import CAL from './audioCal.json';

// ---------------------------------------------------------------- mastering (v0.93)
// Every cue's loudness correction (tools/audio/calibrate.py -> audioCal.json: each variant of a cue to the cue's mean,
// each cue of a family, such as all the tyre loops or all the car engine banks, to the family's mean), keyed by the
// cue's own [start, length] array, applied wherever the cue plays.
const dbGain = d => Math.pow(10, d / 20);
const CALMAP = new Map();
function pairCal(cueSheet, cal) {
  if (cueSheet == null || cal == null) return;
  if (typeof cal === 'number') { if (Array.isArray(cueSheet)) CALMAP.set(cueSheet, dbGain(cal)); return; }
  if (Array.isArray(cal)) { cal.forEach((c, i) => { if (Array.isArray(cueSheet?.[i])) CALMAP.set(cueSheet[i], dbGain(c)); }); return; }
  for (const k in cal) pairCal(cueSheet[k], cal[k]);
}
export const calGain = cue => CALMAP.get(cue) ?? 1;
// The mix (v0.93). Every sound goes to a bus; each bus has a level (dB) that sets the game's balance, times the
// player's level for its group (Settings), times any ducking:
//   engine: your vehicle and the traffic           sfx: one-shots, impacts, sirens, the drone, fire
//   amb: the ambient beds (rain, wind, the street, the crowd)    voice: people in the street
//   dry: straight to the master, not muted indoors (UI cues, indoor steps, guns, thunder)
//   ambDry: the room tone indoors    voiceDry: the police scanner in your car    dialogue: story lines and Cal
//   radio: the radio (its own volume is the Radio setting; this bus only places it in the mix and ducks nothing)
export const BUS_DB = { engine: -1.5, sfx: -1, amb: -5, voice: -1, dry: -2, ambDry: -3, voiceDry: -3, dialogue: 0, radio: -1 };
const BUS_KEY = { engine: 'engine', sfx: 'sfx', amb: 'amb', voice: 'voice', dry: 'sfx', ambDry: 'amb', voiceDry: 'voice', dialogue: 'voice', radio: null };
const OUTDOOR_BUS = new Set(['engine', 'sfx', 'amb', 'voice']);
// what ducks under what: someone talking to you (a story line, a phone call, Cal) pulls the world back; music
// playing pulls the street ambience back a little, as the car's cabin and the music would
export function duckFor({ dialogue = false, radio = false } = {}) {
  const d = Object.fromEntries(Object.keys(BUS_DB).map(b => [b, 1]));
  if (radio) { d.amb *= 0.7; d.voice *= 0.85; }
  if (dialogue) { d.amb *= 0.5; d.ambDry *= 0.6; d.engine *= 0.7; d.sfx *= 0.8; d.dry *= 0.85; d.voice *= 0.5; d.voiceDry *= 0.5; }
  return d;
}
export function busLevel(bus, mix, duck = 1) { const k = BUS_KEY[bus]; return dbGain(BUS_DB[bus]) * (k ? mix[k] ?? 1 : 1) * duck; }

// Every sound in the game is a real recording (credits: www/sfx/CREDITS.txt):
//  - sfx/berkshire.ogg  footsteps, doors, horn, crashes, punches, crowd, traffic engines (soundCues.json)
//  - sfx/world.ogg      tyres (road, gravel, squeal, skids), scrape, rain, wind, distant traffic, siren, crossing
//                       bleeps, the car's ignition, doors, handbrake and horn, and the impacts of knocked-down
//                       street furniture (worldCues.json, tools/audio/build_sfx.py)
//  - sfx/rangerover.ogg V8 engine loops at six rpm points (Range Rover, sports cars, coupés)
//  - sfx/inline4.ogg    four-cylinder engine loops at seven rpm points (everyday cars)
//  - sfx/sport4.ogg     a sports flat-four pulling on a dyno, 1,300 to 7,200 rpm, and its overrun crackle
//                       (hot hatches, the TT RS, the M3, and pitched up for the 911's flat-six)
//  - sfx/v8s.ogg        a Maserati V8's idle and launch with an Audi V8 pulling through the gears, and a backfire
//                       (the Maserati, the Jaguar, the AMG, the sports cars) (tools/audio/build_engines.py)
//  - (v1.2.5, the same builder) sfx/turbo.ogg a turbocharged car pulling to the limiter on a chassis dyno (the M3,
//                       the TT RS, the coupé), sfx/ferrari.ogg a Ferrari 360's flat-plane V8 (the F40, the sports
//                       cars), sfx/v12.ogg a Lamborghini V12 (the Lambo, the Bentley), sfx/diesel.ogg a VW diesel
//                       (vans, pickups, the 4x4s, the ambulance and the cash truck); and sfx/pack: a turbo's blow-off
//                       valve and a gearbox's shift (a Lotus Elise from inside)
//  - sfx/street.ogg     cars passing you, an electric car's motor whine, and a street's impulse response for the
//                       reverb everything outdoors goes through (tools/audio/build_street.py)
// Loops are crossfaded and re-pitched by what the car is doing; nothing is synthesised.

// These indices follow the landcover palette in the world builder.
const groundSounds = ['grass','boots','boots','tile','water','grass','grass','grass','boots','gravel','gravel','grass','boots','grass','grass','grass','grass','boots','gravel','gravel'];
const ENGINES = { dirtbike:{url:"sfx/dirtbike.ogg",bank:dirtBank}, motorcycle:{url:"sfx/motorcycle.ogg",bank:roadBikeBank}, v8: { url: 'sfx/rangerover.ogg', bank: v8Bank }, i4: { url: 'sfx/inline4.ogg', bank: i4Bank },
  sport4: { url: 'sfx/sport4.ogg', bank: sport4Bank, sport: true }, v8s: { url: 'sfx/v8s.ogg', bank: v8sBank, sport: true },
  turbo: { url: 'sfx/turbo.ogg', bank: turboBank, sport: true }, ferrari: { url: 'sfx/ferrari.ogg', bank: ferrariBank, sport: true },
  v12: { url: 'sfx/v12.ogg', bank: v12Bank, sport: true, ownStart: true }, super: { url: 'sfx/super.ogg', bank: superBank, sport: true, ownStart: true }, tdi: { url: 'sfx/diesel.ogg', bank: dieselBank, ownStart: true } };
// each car's engine: its bank, and how much higher its firing note is than the bank's at the same rpm (a six-cylinder
// on the flat-four's recording fires half as often again)
// (v0.98) a rental kart's single-cylinder four-stroke on the dirt bike's single, a little lower
const CAR_ENGINE = { kart: ['dirtbike', 0.86], audir8: ['super', 1.06], vwt1: ['sport4', 0.62], porsche911: ['sport4', 1.5], bmwm3: ['turbo', 1.0], audittrs: ['turbo', 1.1], hothatch: ['sport4', 1], coupe2: ['turbo', 1.05], sport2: ['sport4', 1.12],
  maseratigt: ['v8s', 1], jaguargt2: ['v8s', 1.05], gclass: ['v8s', 0.96], renegade: ['i4', 1.05], coupe: ['v8s', 1],
  // (v1.2.5) every performance car its own engine: the M3, the TT RS and the coupé (above) the turbo on the dyno; the
  // F40, the sports cars and the R8 (above, its V10 higher) the Ferrari V8; the Lambo the V12 (the Bentley's W12 on it, deeper); and the vans, the pickups,
  // the 4x4s, the ambulance and the cash truck a diesel instead of the hatchback's four with its pitch let down
  f40: ['ferrari', 1.0], sports: ['ferrari', 0.95], lambo: ['super', 1.0], bentley: ['v12', 0.82],
  // (v1.3.3) the supercar bank, idle to 7,700 rpm in one pull (build_engines.py 'super'): the Lambo and the R8 (above)
  // on it, the W16 hypercar deeper and the grand tourer's V8 deeper still; the luxury saloon the Bentley's W12
  f1: ['super', 1.36], f1b: ['super', 1.33], hyperw16: ['super', 0.86], lux_saloon: ['v12', 0.78], lux_tourer: ['super', 0.8], orange_super: ['super', 0.9],
  van: ['tdi', 0.95], minivan: ['tdi', 1.02], pickup: ['tdi', 0.9], offroad: ['tdi', 0.96], ambulance: ['tdi', 0.95], cashtruck: ['tdi', 0.85] };
// cars with a turbo: the blow-off valve's hiss when the throttle's lifted at speed and on a hard upshift
const TURBO = new Set(['bmwm3', 'audittrs', 'coupe2', 'hothatch', 'f40', 'porsche911', 'hyperw16', 'lux_tourer', 'orange_super']);
// (v0.66) the supplied sound packs, www/sfx/pack (made from source-assets/supplied/audio)
const PACK_SFX = ['ignition', 'door', 'screech', 'horn', 'startfail', 'rev', 'gasstation', 'stall', 'crowd', 'collision', 'handbrake', 'gravel', 'wetroad', 'wrongway', 'poslost',
  // (v0.93, the user's uploads, source-assets/supplied/audio/user-2026-12): a BMW M4's cold start for the sports cars,
  // two throttle blips, and a sharp tyre screech into a tight corner
  'coldstart', 'rev2', 'rev3', 'screech2',
  // (v1.2.5) a turbo's blow-off valve; a gearbox's lever going through the gate, heard from inside (two takes)
  'bov', 'shift', 'shift2'];
const ALIAS = { Car_Door_Open: ['doorOpen', 1.3], Car_Door_Close: ['doorClose', 1.3], Car_Engine_Start_Up: ['start', 1.4], Car_Engine_Turning_Off: ['stop', 1.3], Car_Parking_Brake: ['handbrake', 1] };
const isMotorbike = model => model === 'motorcycle' || model === 'dirtbike';
// (v1.3.3) a car's rev range fitted to its engine bank: a bank recorded to a lower top than the car's redline is
// stretched over the car's range so the redline lands just past its top loop (at most 15% over), not the loop sped
// to a whine; a bank that goes higher than the car is used as it is
export const fitRpm = (srpm, sRed, lo, top) => { const cap = top * 1.15; return sRed > cap && srpm > lo ? lo + (srpm - lo) * (cap - lo) / (sRed - lo) : srpm; };
const heavyDiesel = model => model === 'bus' || model === 'busS' || model === 'fire' || model === 'backhoe';
const engineOf = model => { if (CAR_ENGINE[model]) return CAR_ENGINE[model][0]; model = MODELS[model]?.like || model; return isMotorbike(model) ? model : CAR_ENGINE[model]?.[0] || (model === 'rangerover' ? 'v8' : 'i4'); };
const pitchOf = model => CAR_ENGINE[model]?.[1] ?? CAR_ENGINE[MODELS[model]?.like]?.[1] ?? 1;
pairCal(cues, CAL.berkshire); pairCal(world, CAL.world); pairCal(fleet, CAL.fleet); pairCal(streetCues, CAL.street); pairCal(fishCues, CAL.fishing); pairCal(boomCues, CAL.explosion);
for (const [k, E] of Object.entries(ENGINES)) pairCal(E.bank.cues, CAL['engine:' + k]);

export const AUDIO_MIX_KEY = 'greenCounty.audio';
export const DEFAULT_AUDIO_MIX = { master: 0.85, engine: 0.85, sfx: 0.80, radio: 0.75, amb: 0.75, voice: 1 };

export class Audio {
  constructor(G) {
    this.G = G; this.on = false; this.calBuf = new WeakMap();
    this.mix = { ...DEFAULT_AUDIO_MIX };
    try {
      const saved = JSON.parse(localStorage.getItem(AUDIO_MIX_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        for (const k of Object.keys(DEFAULT_AUDIO_MIX)) {
          if (typeof saved[k] === 'number' && Number.isFinite(saved[k])) {
            this.mix[k] = Math.max(0, Math.min(1, saved[k]));
          }
        }
      }
    } catch {}
    // (v0.98) made on the first touch or key, and woken on every one after: on a phone a pointerdown isn't a user
    // gesture (a touchend or click is), so a context made then can start suspended; and the app going into the
    // background (a call, the home button) suspends it again
    const EV = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
    const kick = () => { if (!this.on) { try { this.init(); } catch (e) { console.warn('audio init', e); } } else this.wake(true); };
    if (typeof addEventListener === 'function') {
      for (const e of EV) addEventListener(e, kick, { passive: true });
      addEventListener('focus', () => this.wake(true));
      addEventListener('pageshow', () => this.wake(true));
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) this.wake(true); });
    }
  }
  // (v0.98) the context asleep (suspended by the browser, 'interrupted' by the phone): ask it to resume, at most twice
  // a second unless a touch or key just happened (when the browser will allow it)
  wake(now = false) {
    const A = this.ctx; if (!A || A.state === 'running' || A.state === 'closed') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const ms = performance.now(); if (!now && ms - (this._wakeT || 0) < 500) return; this._wakeT = ms;
    A.resume().then(() => this.woke()).catch(() => { });
  }
  // back from sleep: the buses straight to their levels (no slow glide up from wherever they froze), the radio rejoined
  woke() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    for (const [b, g] of Object.entries(this.bus || {})) { try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); } catch (e) { } }
    try { this.G.radio?.setVolume?.(); } catch (e) { }
  }
  // one part of the frame's mix; an error in it is reported once and the rest of the mix carries on
  guard(name, fn) {
    try { fn(); } catch (e) { const E = this._errs || (this._errs = new Set()); if (!E.has(name)) { E.add(name); console.warn('audio: ' + name, e); } }
  }
  getMix() { return { ...this.mix }; }
  setMix(key, value) {
    if (!(key in DEFAULT_AUDIO_MIX)) return;
    const v = Math.max(0, Math.min(1, Number.isFinite(value) ? value : DEFAULT_AUDIO_MIX[key]));
    this.mix[key] = v;
    try { localStorage.setItem(AUDIO_MIX_KEY, JSON.stringify(this.mix)); } catch {}
    const t = this.ctx?.currentTime ?? 0;
    if (key === 'master' && this.master) this.master.gain.setTargetAtTime(v, t, 0.04);
    // (the buses follow in updateMix, every frame)
    if (key === 'radio' && this.G?.radio?.setExternalVolume) this.G.radio.setExternalVolume(v);
    else if (key === 'master' && this.G?.radio?.setVolume) this.G.radio.setVolume();
  }
  init() {
    // ((v1.7.7) on a phone, 'balanced' buffers: 'interactive' asked for the smallest the device has, and with the GPU
    // busy the audio thread missed them, crackling every sound; on a computer the low-latency path keeps up)
    const phone = typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
    const A = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: phone ? 'balanced' : 'interactive' });
    this.on = true;
    A.onstatechange = () => { if (A.state === 'running') this.woke(); else this.wake(); };
    if (A.state !== 'running') A.resume().catch(() => { });
    // Calibrated mastering bus: 28 Hz sub-rumble highpass -> smooth levelling compressor -> makeup -> brickwall limiter
    this.master = A.createGain(); this.master.gain.value = this.mix.master;
    const hp = A.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 28; hp.Q.value = 0.7;
    // (v0.93: the glue a little gentler, 2.5:1, now the radio and the dialogue come through it too; the limiter a
    // brick wall at -1.5 dBFS, so nothing can sum past it)
    const comp = A.createDynamicsCompressor(); comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 2.5; comp.attack.value = 0.008; comp.release.value = 0.22;
    const lim = A.createDynamicsCompressor(); lim.threshold.value = -1.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.10;
    const makeup = A.createGain(); makeup.gain.value = 1.22;
    this.master.connect(hp); hp.connect(comp); comp.connect(makeup); makeup.connect(lim); lim.connect(A.destination);
    this.outdoors = A.createGain();
    this.roomTone = A.createGain();
    this.inside = !!this.G.brothers?.me?.inside;
    this.outdoors.gain.value = this.inside ? 0 : 1;
    this.roomTone.gain.value = this.inside ? 0.34 : 0;
    // (v0.90) slow motion (specialAbility.js): the world through a closing low-pass, so Dead Eye and Focus sound thick and far off
    this.slowF = A.createBiquadFilter(); this.slowF.type = 'lowpass'; this.slowF.frequency.value = 20000; this.slowF.Q.value = 0.9;
    this.outdoors.connect(this.slowF); this.slowF.connect(this.master);
    // Dedicated calibrated sub-buses: Engine & Cars vs World & Effects
    // (v0.93: and the rest of the buses: see BUS_DB)
    this.bus = {};
    for (const b of Object.keys(BUS_DB)) { const g = this.bus[b] = A.createGain(); g.gain.value = busLevel(b, this.mix); g.connect(OUTDOOR_BUS.has(b) ? this.outdoors : this.master); }
    this.engineBus = this.bus.engine; this.sfxBus = this.bus.sfx;
    // (v0.93) the engine bus has its own compressor: measured in game, full throttle came out 13 dB over idle and
    // 7 dB over the radio; held from -24 dBFS at 3:1, a flat-out engine sits level with the music and idle's untouched
    { const c = this.engineComp = A.createDynamicsCompressor(); c.threshold.value = -24; c.knee.value = 8; c.ratio.value = 3; c.attack.value = 0.02; c.release.value = 0.3;
      // (the browser's compressor adds its own make-up gain, +6.8 dB at these settings, measured: taken back off, so
      // idle stays where it was and only the top comes down)
      const trim = A.createGain(); trim.gain.value = dbGain(-6.8); this.engineTrim = trim;
      this.bus.engine.disconnect(); this.bus.engine.connect(c); c.connect(trim); trim.connect(this.outdoors); }
    // (QA, ?meter or ?qa: a meter on every bus and the output)
    if (this.G.Q?.has?.('meter') || this.G.Q?.has?.('qa')) { this.meters = {}; for (const [b, g] of [...Object.entries(this.bus), ['engineOut', this.engineTrim], ['out', makeup]]) { const an = A.createAnalyser(); an.fftSize = 4096; g.connect(an); this.meters[b] = an; } }
    // the street's acoustic: a little of everything outdoors through a convolver with a real impulse response
    // (recorded among houses), high-passed so the low end stays tight; it arrives with the street bank
    this.verbIn = A.createBiquadFilter(); this.verbIn.type = 'highpass'; this.verbIn.frequency.value = 280;
    this.verbSend = A.createGain(); this.verbSend.gain.value = 0.18;
    this.outdoors.connect(this.verbIn); this.verbIn.connect(this.verbSend);
    // (v0.98) a kart hall's acoustic (karting.js): a big bare shed of steel and concrete, a long bright tail. The
    // impulse is made here: a few early reflections off the floor and the near wall, then decaying noise over 2.4 s
    this.hallSend = A.createGain(); this.hallSend.gain.value = 0; this.verbIn.connect(this.hallSend);
    { const sr = A.sampleRate, n = Math.floor(sr * 2.4), ir = A.createBuffer(2, n, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < n; i++) { const x = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 3.4) * Math.min(1, i / (sr * 0.018)) * 0.5; }
        for (const [ms, a] of [[9, 0.7], [17, 0.5], [31, 0.42], [46, 0.35], [63, 0.28]]) d[Math.floor(sr * (ms + ch * 1.7) / 1000)] += a * (ch ? -1 : 1);
      }
      const conv = A.createConvolver(); conv.normalize = true; conv.buffer = ir;
      const wet = A.createGain(); wet.gain.value = 0.85; this.hallSend.connect(conv); conv.connect(wet); wet.connect(this.master); }
    this.passing = [];
    this.roomTone.connect(this.bus.ambDry);
    this.listener = A.listener;
    // ambient beds: a gain and a filter each (the filter muffles them inside a car); recordings attach on load
    const bed = (hz = 20000, bus = this.bus.amb) => { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = hz; f.Q.value = 0.5; const g = A.createGain(); g.gain.value = 0; f.connect(g); g.connect(bus); return { f, g }; };
    this.rain = bed(); this.rainRoof = bed(); this.wind = bed(); this.leaves = bed(); this.hum = bed();
    this.rush = bed(9000, this.engineBus);   // the rush of air past a fast car (the wind recording, re-pitched with speed and nitro)
    this.murmur = { g: A.createGain() }; this.murmur.g.gain.value = 0; this.murmur.g.connect(this.bus.amb);
    // positioned loops: the nearest siren and the nearest crossing that is bleeping
    const spot = (ref = 10, roll = 1.2) => { const g = A.createGain(); g.gain.value = 0; const p = A.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = roll; g.connect(p); p.connect(this.sfxBus); return { g, p }; };
    this.siren = spot(22, 1.15); this.crossing = spot(6, 1.4); this.crossing.p.disconnect(); this.crossing.p.connect(this.bus.amb);
    this.hose = spot(7, 1.3);   // a fire crew's jet: the rain recording's hiss, where the water's landing
    this.railRoll = spot(13, 1.2); this.carCabin = bed(2100, this.engineBus); this.diesel = bed(5300, this.engineBus);
    this.railPosition = new Float64Array(6);
    // per-vehicle voices for nearby traffic: a recorded engine plus recorded tyre roar on the road
    this.voices = [];
    for (let i = 0; i < 6; i++) {
      const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
      const g = A.createGain(); g.gain.value = 0; const p = A.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 6; p.rolloffFactor = 1.3;
      const tg = A.createGain(); tg.gain.value = 0; const tf = A.createBiquadFilter(); tf.type = 'lowpass'; tf.frequency.value = 1800;
      f.connect(g); g.connect(p); tf.connect(tg); tg.connect(p); p.connect(this.engineBus);
      this.voices.push({ f, g, p, tg, tf });
    }
    // the player's own car: tyre squeal, a heavier screech, road roar and metal scrape, all recorded loops
    const car = (hz = 20000) => { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = hz; const g = A.createGain(); g.gain.value = 0; f.connect(g); g.connect(this.engineBus); return { f, g }; };
    this.squeal = car(); this.screech = car(); this.road = car(2500); this.gravel = car(3000); this.scrape = car();
    // (v0.66, the supplied sound packs: www/sfx/pack) tyres on a wet road and stones under them off the tarmac, and a
    // petrol station's hum near one
    this.wetRoad = car(7000); this.gravel2 = car(5000); this.forecourt = bed(5000);   // (bed: the ambience bus)
    this.loadPack();
    this.lastCue = new Map();
    this.pedSteps = new WeakMap();
    this.engines = {};
    this.ready = Promise.all([
      this.loadClip('garden-bird').then(buf => { this.bird = buf; }).catch(console.warn),
      this.loadClip('passing-engine').then(buf => { this.trafficIdle = buf; }).catch(console.warn),
      this.loadClip('room-tone').then(buf => this.slice(buf, [0, buf.duration], this.roomTone)).catch(console.warn),
      this.loadClip('drone').then(buf => { this.droneBuf = buf; }).catch(console.warn),
      this.loadClip('fishing').then(buf => { this.fishBuf = buf; }).catch(console.warn),
      this.loadClip('explosion').then(buf => { this.boomBuf = buf; }).catch(console.warn),
      this.loadClip('fire').then(buf => { this.fireBuf = buf; }).catch(console.warn),
      this.loadClip('street').then(buf => this.street(buf)).catch(console.warn),
      this.loadFleet().catch(error => console.warn('Fleet audio unavailable', error)),
      this.loadRecordings().catch(error => console.warn('Sound recordings unavailable', error)),
      this.loadWorld().catch(error => console.warn('World sound bank unavailable', error)),
    ]);
    this.stepT = 0;
    this.slipWas = 0; this.hbWas = false;
  }
  async loadClip(name) {
    const response = await fetch('sfx/' + name + '.ogg');
    if (!response.ok) throw Error(name + ' HTTP ' + response.status);
    const buf = await this.ctx.decodeAudioData(await response.arrayBuffer());
    if (CAL.file?.[name] != null) this.calBuf.set(buf, dbGain(CAL.file[name]));
    return buf;
  }
  // an <audio> element (a story line, Cal) played through a bus, so it sits in the mix and goes through the limiter
  routeMedia(el, bus = 'dialogue') {
    if (!this.ctx || this.ctx.state !== 'running' || !el || el._routed) return false;
    try { const s = this.ctx.createMediaElementSource(el); s.connect(this.bus[bus]); el._routed = true; return true; } catch (e) { return false; }
  }
  // the buses' levels this frame: the mix, the player's levels and what's ducking
  updateMix(G, t) {
    const dialogue = !!G.calVoice?.speaking || !!G.episodes?.speaking;   // (v1.7.6: the story's lines too)
    const R = G.radio, radio = !!(R && R.context && R.current !== 'off' && !R.audio?.paused);
    const D = duckFor({ dialogue, radio });
    for (const [b, g] of Object.entries(this.bus)) g.gain.setTargetAtTime(busLevel(b, this.mix, D[b]), t, D[b] < 1 ? 0.12 : 0.5);
  }
  setInterior(inside) {
    if (!this.ctx || this.inside === inside) return;
    this.inside = inside;
    const t = this.ctx.currentTime;
    for (const [node, level] of [[this.outdoors, inside ? 0 : 1], [this.roomTone, inside ? 0.34 : 0]]) {
      if (node.gain.cancelAndHoldAtTime) node.gain.cancelAndHoldAtTime(t); else { node.gain.cancelScheduledValues(t); node.gain.setValueAtTime(node.gain.value, t); }
      node.gain.linearRampToValueAtTime(level, t + 0.12);
    }
  }
  async loadRecordings() {
    const response = await fetch('sfx/berkshire.ogg');
    if (!response.ok) throw Error('Sound bank HTTP ' + response.status);
    this.bank = await this.ctx.decodeAudioData(await response.arrayBuffer());
    this.loop('pedestrians', this.murmur.g);

  }
  async loadFleet() {
    const r = await fetch('sfx/fleet.ogg');
    if (!r.ok) throw Error('Fleet audio HTTP ' + r.status);
    this.fleetBank = await this.ctx.decodeAudioData(await r.arrayBuffer());
    this.railRoll.src = this.slice(this.fleetBank, fleet.railRoll, this.railRoll.g);
    this.diesel.src = this.slice(this.fleetBank,fleet.dieselIdle,this.diesel.f);
    this.carCabin.src = this.slice(this.fleetBank, fleet.carCabin, this.carCabin.f);
  }
  departure(name,x,y,z) {
    if (!this.fleetBank) return;
    const cam = this.G.camera.position;
    if (Math.hypot(cam.x-x,cam.z-z) > (name==='railHorn' ? 200 : 70)) return;
    this.shotFrom(this.fleetBank,[fleet[name]],name,x,y+1,z,.65,name==='railHorn' ? 20 : 9);
  }
  updateRail(G,cam,t) {
    if (!this.railRoll.src || t < (this.nextRailCheck || 0)) return;
    this.nextRailCheck = t + .12;
    let nearest = 120, speed = 0;
    if (G.transit.ride === G.transit) {
      this.setPos(this.railRoll.p,cam.x,cam.y,cam.z);
      speed = G.transit.train.v;
    } else for (const tr of G.trains.trains) {
      if (tr.v < .15) continue;
      for (let i=0; i<tr.line.cars; i++) {
        const p = G.trains.track(tr.line,G.trains.carCentre(tr,i),tr.dir,this.railPosition);
        const distance = Math.hypot(p[0]-cam.x,p[1]-cam.y,p[2]-cam.z);
        if (distance >= nearest) continue;
        nearest = distance; speed = tr.v;
        this.setPos(this.railRoll.p,p[0],p[1]+1,p[2]);
      }
    }
    this.railRoll.g.gain.setTargetAtTime(.55*Math.min(1,speed/13),t,.18);
    this.railRoll.src.playbackRate.setTargetAtTime(.7+Math.min(.65,speed/50),t,.16);
  }
  async loadWorld() {
    const r = await fetch('sfx/world.ogg');
    if (!r.ok) throw Error('World sound bank HTTP ' + r.status);
    this.wbank = await this.ctx.decodeAudioData(await r.arrayBuffer());
    const L = (name, node) => this.wloop(name, node);
    L('rain', this.rain.f); L('rainroof', this.rainRoof.f); L('wind', this.wind.f); L('leaves', this.leaves.f); L('traffic', this.hum.f);
    this.rush.src = L('wind', this.rush.f);
    L('siren', this.siren.g); L('crossing', this.crossing.g); L('rain', this.hose.g);
    this.squeal.src = L('squeal', this.squeal.f); this.screech.src = L('screech', this.screech.f); this.road.src = L('road', this.road.f); this.gravel.src = L('gravel', this.gravel.f); L('scrape', this.scrape.f);
    for (const voice of this.voices) voice.tyre = L('road', voice.tf);
  }
  // the supplied sound packs (v0.66, source-assets/supplied/audio, converted to www/sfx/pack/*.ogg): one-shots and
  // three loops, each decoded once
  loadPack() {
    this.packBuf = {};
    const loops = { wetroad: this.wetRoad, gravel: this.gravel2, gasstation: this.forecourt };
    for (const n of PACK_SFX) fetch('sfx/pack/' + n + '.ogg').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => this.ctx.decodeAudioData(b)).then(buf => {
      this.packBuf[n] = buf; if (CAL.pack?.[n] != null) this.calBuf.set(buf, dbGain(CAL.pack[n]));
      if (loops[n]) loops[n].src = this.slice(buf, [0, buf.duration], loops[n].f);
    }).catch(e => console.warn('sound pack', n, e));
  }
  // a pack one-shot at a place (or, with ui, at the listener: the race cues)
  packShot(name, x, y, z, gain = 0.5, rate = 1, ui = false) {
    const b = this.packBuf?.[name]; if (!b || !this.on) return false;
    if (ui) { const p = this.G.camera.position; x = p.x; y = p.y; z = p.z; }
    return this.shotFrom(b, [[0, b.duration]], 'p:' + name, x, y, z, gain, 6, rate, ui ? this.bus.dry : this.bus.sfx) || true;
  }
  packUi(name, gain = 0.5) { return this.packShot(name, 0, 0, 0, gain, 1, true); }
  // a looping slice of a bank, started at a random point so repeats never line up
  slice(buf, cue, output) {
    const [start, length] = cue, source = this.ctx.createBufferSource();
    source.buffer = buf; source.loop = true; source.loopStart = start; source.loopEnd = start + length;
    // (its loudness correction, v0.93)
    const k = CALMAP.get(cue) ?? this.calBuf.get(buf) ?? 1;
    if (k !== 1) { const n = this.ctx.createGain(); n.gain.value = k; source.connect(n); n.connect(output); source.addEventListener('ended', () => n.disconnect()); }
    else source.connect(output);
    source.start(0, start + Math.random() * length);
    return source;
  }
  loop(name, output) { return this.slice(this.bank, cues[name][0], output); }
  wloop(name, output) { return this.slice(this.wbank, world.loops[name], output); }
  // ---------------------------------------------------------------- engine banks (V8 and inline four)
  // loops at fixed rpm points built from real idles (tools/vehicles/engine_bank*.py), crossfaded by rpm and
  // fine-tuned in rate, opened up by the throttle; plus a real throttle blip
  async loadEngine(kind) {
    if (this.engines[kind] || !this.ctx) return this.engines[kind]?.loading;
    const E = this.engines[kind] = { ready: false }, { bank } = ENGINES[kind];
    E.loading = (async () => {
    const buf = await this.bankBuf(kind), A = this.ctx;
    const out = A.createGain(), warm = A.createBiquadFilter(), filt = A.createBiquadFilter();
    warm.type = 'lowshelf'; warm.frequency.value = 165; warm.gain.value = 3.5;
    filt.type = 'lowpass'; filt.frequency.value = 2500; filt.Q.value = 0.7;
    out.gain.value = 0; out.connect(warm); warm.connect(filt); filt.connect(this.engineBus || this.outdoors);
    // (v1.3.3) the engine in layers, all from the same rpm loops so they stay locked to the revs:
    //  - the body (above): the exhaust note, warm and filtered by the throttle
    //  - rasp: a soft-clipped copy under load, the exhaust's edge as it's worked, into the body's filter
    //  - intake: the loops' top end, the induction and the valvetrain, opening up with the revs on the throttle
    //  - overrun: lifted off at high revs, a dark burble from the pipes while the revs come down
    const bus = this.engineBus || this.outdoors;
    const sat = A.createWaveShaper(), curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 3.2) / Math.tanh(3.2); }
    sat.curve = curve; sat.oversample = '2x';
    const rasp = A.createGain(); rasp.gain.value = 0; out.connect(sat); sat.connect(rasp); rasp.connect(warm);
    const hp = A.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500; hp.Q.value = 0.6;
    const intake = A.createGain(); intake.gain.value = 0; out.connect(hp); hp.connect(intake); intake.connect(bus);
    const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 0.9;
    const overrun = A.createGain(); overrun.gain.value = 0; out.connect(lp); lp.connect(overrun); overrun.connect(bus);
    const loops = bank.rpm.map(rpm => { const g = A.createGain(); g.gain.value = 0; g.connect(out); return { rpm, g, src: this.slice(buf, bank.cues['r' + rpm], g) }; });
    Object.assign(E, { ready: true, buf, out, warm, filt, rasp, intake, hp, overrun, loops, lastThr: 0, cues: bank.cues });
    return E;
    })();
    // (v0.98) a bank that failed to arrive (a dropped fetch, the phone's asset server busy) is tried again in a few
    // seconds rather than leaving that car silent for the rest of the session
    E.loading.catch(e => { console.warn('engine bank', kind, e); setTimeout(() => { if (this.engines[kind] === E) delete this.engines[kind]; }, 4000); });
    return E.loading;
  }
  // an engine bank's recording, fetched and decoded once (the player's engine and the traffic share it)
  bankBuf(kind) {
    const B = this.bankBufs ||= {};
    return B[kind] ||= (async () => { const url = ENGINES[kind].url, r = await fetch(url); if (!r.ok) throw Error(url + ' HTTP ' + r.status); const b = await this.ctx.decodeAudioData(await r.arrayBuffer()); B[kind + ':ready'] = b; return b; })();
  }
  engineShot(kind, name, gain = 0.8) {
    const E = this.engines[kind]; if (!E?.ready || !E.cues[name]) return false;
    const [start, len] = E.cues[name], s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = E.buf; g.gain.value = gain * calGain(E.cues[name]); s.connect(g); g.connect(this.engineBus || this.outdoors); s.start(0, start, len);
    s.onended = () => { s.disconnect(); g.disconnect(); };
    return { source: s, volume: g, len };
  }
  // the street bank arrives: the reverb's impulse response, the EV whine loop
  street(buf) {
    const A = this.ctx; this.streetBuf = buf;
    const [s0, len] = streetCues.ir, n = Math.round(len * buf.sampleRate), ir = A.createBuffer(2, n, buf.sampleRate), src = buf.getChannelData(0), o = Math.round(s0 * buf.sampleRate);
    // (the mono response, decorrelated a touch between the ears so the space is wide)
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = src[o + i + (c ? Math.min(i, 7) : 0)] || 0; }
    const conv = A.createConvolver(); conv.normalize = true; conv.buffer = ir;
    const wet = A.createGain(); wet.gain.value = 0.55; this.verbSend.connect(conv); conv.connect(wet); wet.connect(this.master);
    const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 9000; const g = A.createGain(); g.gain.value = 0; f.connect(g); g.connect(this.engineBus || this.outdoors);
    this.ev = { f, g, src: this.slice(buf, streetCues.evWhine, f) };
  }
  // a car passing you: a real pass-by, lined up so its loudest moment is when the car's level with you, carried
  // along with the car (positioned, re-pitched a little for its speed)
  passBy(v, tca, sp, wet) {
    const A = this.ctx, names = wet ? ['passWet'] : sp > 20 ? ['passFast', 'passA'] : ['passA', 'passB'], name = names[Math.floor(Math.random() * names.length)];
    const [start, len, peak] = streetCues[name], off = Math.max(0, peak - tca), t = A.currentTime;
    const s = A.createBufferSource(), g = A.createGain(), p = A.createPanner();
    p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 5; p.rolloffFactor = 1.1;
    s.buffer = this.streetBuf; s.playbackRate.value = 0.92 + Math.min(0.25, sp / 90);
    g.gain.value = Math.min(0.75, 0.28 + sp / 38) * calGain(streetCues[name]); s.connect(g); g.connect(p); p.connect(this.engineBus || this.outdoors);
    s.start(t, start + off, len - off);
    const P = { v, p, end: t + (len - off) / s.playbackRate.value }; this.passing.push(P);
    s.onended = () => { const i = this.passing.indexOf(P); if (i >= 0) this.passing.splice(i, 1); };
  }
  // a short random piece of a long engine recording (the overrun crackle), faded in and out
  engineSlice(kind, name, secs, gain = 0.5) {
    const E = this.engines[kind]; if (!E?.ready || !E.cues[name]) return false;
    const [start, len] = E.cues[name], A = this.ctx, t = A.currentTime, s = A.createBufferSource(), g = A.createGain();
    const at = start + Math.random() * Math.max(0, len - secs);
    gain *= calGain(E.cues[name]); s.buffer = E.buf; s.connect(g); g.connect(this.engineBus || this.outdoors);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.015); g.gain.setValueAtTime(gain, t + secs - 0.08); g.gain.linearRampToValueAtTime(0, t + secs);
    s.start(t, at, secs); return true;
  }
  // engine start for the car you get into
  // (v0.99.2) the start is in step with you: the starter and the catch play while the car sits, the engine's own
  // loops coming up under them as it fires; the moment you touch the throttle (or the car moves) the start is cut off
  // in a few hundredths of a second and the running engine answers the pedal at once (update: this.starting)
  engineStart(v, retried) {
    if (!this.on) return;
    if (quietDrive(v.model) || heavyDiesel(v.model)) return;
    const S = this.starting?.v === v ? this.starting : (this.cutStart(), this.starting = { v, t0: this.ctx?.currentTime ?? 0, shots: [], timer: 0, until: 0 });
    const t = this.ctx?.currentTime ?? 0, add = (h, catchAt) => { if (h && h.volume) S.shots.push(h); S.until = Math.max(S.until, t + (catchAt ?? (h?.len ? Math.min(1.2, h.len * 0.6) : 0.6))); return !!h; };
    const next = ms => { clearTimeout(S.timer); S.timer = setTimeout(() => { if (this.starting === S) this.engineStart(v, true); }, ms); };
    // (v0.66) the key turned first; Dez's old banger (Chapter 1) doesn't always catch first time
    const kind0 = engineOf(v.model);
    if (!retried) {
      // (v1.2.5) an engine with its own recorded start (the V12, the diesel): the key, then that
      if (ENGINES[kind0]?.ownStart) { this.loadEngine(kind0).catch(e => console.warn(e)); if (add(this.packShot('ignition', v.x, v.y + 0.6, v.z, 0.4), 0.33)) { next(330); return; } }
      if (v.tune === 'banger' && Math.random() < 0.5 && add(this.packShot('startfail', v.x, v.y + 0.6, v.z, 0.6), 2.3)) { next(2300); return; }
      // (v0.93) a sports car turns over and catches with a real one's cold start (the starter, the bark and the flare),
      // the engine's own loops taking over as it settles
      if (ENGINES[engineOf(v.model)]?.sport && add(this.packShot('coldstart', v.x, v.y + 0.6, v.z, 0.6), 1.5)) { next(1500); return; }
      if (add(this.packShot('ignition', v.x, v.y + 0.6, v.z, 0.45), 0.38)) { next(380); return; }
    }
    const kind = engineOf(v.model);
    const own = (k, gain) => this.loadEngine(k).then(() => { if (this.starting === S) add(this.engineShot(k, 'start', gain)); }).catch(e => console.warn(e));
    if (isMotorbike(kind)) { own(kind, 0.7); return; }
    this.loadEngine(kind).catch(e => console.warn(e));
    if (ENGINES[kind]?.ownStart) { own(kind, 0.8); return; }
    if (v.model === 'rangerover') { own('v8', 0.9); return; }
    if (kind === 'v8s') { own('v8s', 0.7); return; }
    add(this.play('Car_Engine_Start_Up', v.x, v.y + 0.5, v.z, 0.5));
  }
  // the start sound stopped short (you've pulled away, or got out): a quick fade, not a click
  cutStart(tau = 0.025) {
    const S = this.starting; if (!S) return; this.starting = null; clearTimeout(S.timer);
    const t = this.ctx?.currentTime ?? 0;
    for (const h of S.shots) { try { h.volume.gain.cancelScheduledValues(t); h.volume.gain.setTargetAtTime(0, t, tau); h.source.stop(t + tau * 6); } catch (e) { } }
  }
  // ---------------------------------------------------------------- one-shots
  play(name, x, y, z, gain = 0.4) {
    // the car's own sounds come from better recordings in the world bank (a real ignition, the Peugeot 308's doors)
    const alias = ALIAS[name];
    if (name === 'Car_Door_Close' && Math.random() < 0.4 && this.packShot('door', x, y, z, gain * 1.1)) return;   // (v0.66: a second door to vary it)
    if (alias && this.wbank) return this.shot(alias[0], x, z, gain * alias[1], y);
    if (!this.bank) return;
    const options = cues[name];
    return this.shotFrom(this.bank, options, name, x, y, z, gain, 5);
  }
  // a recorded impact from the world bank (breakables.js): lamp, clang, iron, can, pole, wood, tree, treefall,
  // leaves, bin, brick, thud, glass, skid
  shot(name, x, z, gain = 1, y) {
    if (!this.wbank) return;
    const options = world.shots[name]; if (!options) return;
    const gy = y ?? (this.G.tiles.terrain?.(x, z) ?? this.G.brothers.me.y) + 0.5;
    return this.shotFrom(this.wbank, options, 'w:' + name, x, gy, z, gain, 8, 0.94 + Math.random() * 0.12);
  }
  // a short recording from the footstep bank played right at the listener, at `rate` (the pub games: a heel on
  // tile pitched up is the click of the balls and the cue's tip)
  tap(name, gain = 0.4, rate = 1) {
    if (!this.bank || !cues[name]) return;
    const p = this.G.camera.position; this.shotFrom(this.bank, cues[name], 't:' + name, p.x, p.y, p.z, gain, 5, rate, this.bus.dry);
  }
  shotFrom(buf, options, key, x, y, z, gain, ref, rate = 1, output = this.sfxBus || this.outdoors) {
    // (v0.98) at most 40 one-shots sounding at once (a wall coming down is dozens of bricks): past that the
    // quietest new ones are dropped rather than the mix choking; and nothing queued while the context sleeps
    if (!this.ctx || this.ctx.state !== 'running') return;
    if ((this.shots | 0) >= 40 && gain < 0.6) return;
    if ((this.shots | 0) >= 56) return;
    let index = Math.floor(Math.random() * options.length);
    if (options.length > 1 && index === this.lastCue.get(key)) index = (index + 1) % options.length;
    this.lastCue.set(key, index);
    const [start, length] = options[index];
    const source = this.ctx.createBufferSource(), volume = this.ctx.createGain(), pan = this.ctx.createPanner();
    source.buffer = buf; source.playbackRate.value = rate;
    volume.gain.value = Math.min(1.15, gain) * (CALMAP.get(options[index]) ?? this.calBuf.get(buf) ?? 1);
    pan.refDistance = ref;
    this.setPos(pan, x, y, z);
    source.connect(volume); volume.connect(pan); pan.connect(output);
    this.shots = (this.shots | 0) + 1;
    source.onended = () => { this.shots--; source.disconnect(); volume.disconnect(); pan.disconnect(); };
    source.start(0, start, length);
    return { source, volume, len: length / rate };
  }
  // ---------------------------------------------------------------- the drone (drone.js)
  // A real Phantom 4 Pro hovering (tools/audio/build_drone.py), placed at the drone: two copies of the loop, the front
  // and the rear pair of props, each re-pitched by its motors' speed so they beat against each other as it
  // manoeuvres, louder as the props work harder. Heard close up in the chase view, distant from the pilot's spot,
  // and in the FPV view as the camera's own mic hears it, quieter and duller.
  // ---------------------------------------------------------------- fishing (fishing.js): real recordings (tools/audio/build_fishing.py)
  // a one-off at a place: cast, swish, plop, lead, splash, thrash, snap, beep (the bite alarm)
  fishShot(name, x, y, z, gain = 0.5, rate = 1) {
    if (!this.on || !this.fishBuf) return; const o = fishCues.shots[name]; if (!o) return;
    this.shotFrom(this.fishBuf, o, 'f:' + name, x, y, z, gain, 6, rate * (name === 'beep' ? 1 : 0.96 + Math.random() * 0.08));
  }
  // the reel wound in and the clutch giving line: two loops at the angler, their level and pitch set every frame
  fishLoops(reelG, reelRate, clutchG, clutchRate, P) {
    if (!this.on || !this.fishBuf) return;
    const A = this.ctx, t = A.currentTime;
    if (!this.fishV) {
      if (!P) return;
      const p = A.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 3; p.rolloffFactor = 1.2; p.connect(this.sfxBus);
      const mk = name => { const g = A.createGain(); g.gain.value = 0; g.connect(p); return { g, src: this.slice(this.fishBuf, fishCues.loops[name], g) }; };
      this.fishV = { p, reel: mk('reel'), clutch: mk('clutch') };
    }
    const V = this.fishV;
    V.reel.g.gain.setTargetAtTime(reelG, t, 0.05); V.reel.src.playbackRate.setTargetAtTime(reelRate, t, 0.05);
    V.clutch.g.gain.setTargetAtTime(clutchG, t, 0.04); V.clutch.src.playbackRate.setTargetAtTime(clutchRate, t, 0.05);
    if (P) this.setPos(V.p, P.x, P.y + 1.1, P.z);
  }
  updateDrone(G, t) {
    const D = G.drone; if (!this.droneBuf || !D) return;
    const live = D.active && (D.state === 'flying' || D.state === 'crashed' || D.turtleT > 0);
    if (!this.droneV) {
      if (!live) return;
      const A = this.ctx, p = A.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 3; p.rolloffFactor = 1.1;
      const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 12000; f.Q.value = 0.5;
      const g = A.createGain(); g.gain.value = 0; g.connect(f); f.connect(p); p.connect(this.sfxBus);
      const pair = [0, 3.7].map(off => { const s = A.createBufferSource(); s.buffer = this.droneBuf; s.loop = true; const pg = A.createGain(); pg.gain.value = 0.55; s.connect(pg); pg.connect(g); s.start(0, off); return s; });
      this.droneV = { p, f, g, pair };
    }
    const V = this.droneV, m = D.motor, hover = Math.sqrt(1 / (D.spec?.twr || 3.4));
    const front = (m[0] + m[1]) / 2, rear = (m[2] + m[3]) / 2, avg = (front + rear) / 2;
    // a smaller drone than the recording's: its props sing a little higher
    V.pair[0].playbackRate.setTargetAtTime(Math.min(1.9, Math.max(0.3, 1.1 * front / hover)), t, 0.03);
    V.pair[1].playbackRate.setTargetAtTime(Math.min(1.9, Math.max(0.3, 1.1 * rear / hover)), t, 0.03);
    const fpv = D.view === 'fpv';
    const level = (live && avg > 0.02 ? Math.min(1.6, Math.pow(avg / hover, 1.6)) * (fpv ? 0.32 : 0.9) : 0) * (this.calBuf.get(this.droneBuf) ?? 1);
    V.g.gain.setTargetAtTime(level, t, live ? 0.05 : 0.25);
    V.f.frequency.setTargetAtTime(fpv ? 4200 : 12000, t, 0.1);
    this.setPos(V.p, D.p.x, D.p.y, D.p.z);
  }
  // the drone's knocks: plastic on whatever it hit, a splash into water
  droneEvents(events) {
    if (!this.on) return;
    for (const e of events) {
      const D = this.G.drone, x = e.x ?? D.p.x, y = e.y ?? D.p.y, z = e.z ?? D.p.z;
      if (e.kind === 'crash') this.shot(e.impact > 7 ? 'thud' : 'bin', x, z, Math.min(1, 0.35 + e.impact * 0.08), y);
      else if (e.kind === 'bump') this.shot('bin', x, z, Math.min(0.5, 0.12 + e.impact * 0.05), y);
      else if (e.kind === 'splash') this.shot('thud', x, z, 0.5, y);
    }
  }
  // ---------------------------------------------------------------- fire (vehicleFire.js, emergency.js)
  // the roar and crackle of the nearest big fire (fireFx.js picks it): a real fire recording looped there
  // (tools/audio/build_fire.py), with a copy an octave down and low-passed under it for the roar of a car well alight
  updateFire(G, t) {
    if (!this.fireBuf) return;
    const L = G.fireFx?.loud;
    if (!this.fireV) {
      if (!L) return;
      const A = this.ctx, p = A.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 5; p.rolloffFactor = 1.1; p.connect(this.sfxBus);
      const g = A.createGain(); g.gain.value = 0; g.connect(p);
      const lo = A.createBiquadFilter(); lo.type = 'lowpass'; lo.frequency.value = 420; lo.connect(g);
      const a = A.createBufferSource(); a.buffer = this.fireBuf; a.loop = true; a.connect(g); a.start(0, Math.random() * this.fireBuf.duration);
      const b = A.createBufferSource(), bg = A.createGain(); b.buffer = this.fireBuf; b.loop = true; b.playbackRate.value = 0.5; bg.gain.value = 1.1; b.connect(bg); bg.connect(lo); b.start(0, Math.random() * this.fireBuf.duration);
      this.fireV = { p, g };
    }
    const V = this.fireV;
    V.g.gain.setTargetAtTime(L ? Math.min(1.3, 0.3 + L[3] * 0.55) * (this.calBuf.get(this.fireBuf) ?? 1) : 0, t, L ? 0.5 : 1.2);
    if (L) this.setPos(V.p, L[0], L[1], L[2]);
  }
  // (v1.3.5) a dirt bike landing (mxFx.js): the thud of it coming down on its springs, louder the harder (k 0..1)
  mxLand(x, y, z, k) { if (!this.on) return; this.shot('thud', x, z, Math.min(1, 0.22 + k * 0.7), y); if (k > 0.55) this.shot('bin', x, z, 0.12 + k * 0.2, y); }
  // ---------------------------------------------------------------- racing (racing.js), all real recordings
  // nitro: the deep end of a real whoosh (played slow) as the shot goes in, and a thump under it from a blast played
  // very low and far down; the engine and the rush of air take it from there (update())
  nitro(v, secs, mine) {
    if (!this.on || !this.bank) return;
    // ((v1.7.5) a rival lighting up: only one close by, and no more than one every 1.5 s, so a pack of them going for it
    // at the start doesn't stack a dozen whooshes on the mixer)
    if (!mine) {
      const cam = this.G?.camera?.position, now = this.ctx?.currentTime || 0;
      if (!cam || (v.x - cam.x) ** 2 + (v.z - cam.z) ** 2 > 60 * 60 || now - (this._rivalNos || -9) < 1.5) return;
      this._rivalNos = now;
    }
    const L = v.def?.L / 2 || 2.2, x = v.x - Math.cos(v.heading) * L, z = v.z - Math.sin(v.heading) * L, y = (v.y || 0) + 0.6, g = mine ? 1 : 0.55;
    if (cues.swing) { this.shotFrom(this.bank, cues.swing, 'n:swing', x, y, z, 0.9 * g, 6, 0.5); if (mine) this.shotFrom(this.bank, cues.swing, 'n:swing2', x, y, z, 0.5 * g, 6, 0.78); }
    if (mine && this.ctx) {   // (v0.90: the valves crack open: a short bright burst of gas before the hiss settles)
      const A = this.ctx, t = A.currentTime, n = A.sampleRate * 0.4 | 0, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
      const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.4; g.gain.value = 0.7;
      s.connect(f); f.connect(g); g.connect(this.engineBus); s.start(t); s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); };
    }
    if (this.boomBuf && mine) {
      const A = this.ctx, B = boomCues.blasts[1], src = A.createBufferSource(), f = A.createBiquadFilter(), gn = A.createGain();
      src.buffer = this.boomBuf; src.playbackRate.value = 0.42; f.type = 'lowpass'; f.frequency.value = 260; gn.gain.value = 0.32;
      gn.gain.value *= calGain(B); src.connect(f); f.connect(gn); gn.connect(this.engineBus); src.start(0, B[0], Math.min(0.9, B[1]));
      src.onended = () => { src.disconnect(); f.disconnect(); gn.disconnect(); };
    }
  }
  // (v0.90) the nitrous itself while it burns: the hard hiss of gas through the jets, a deep roar under it that rises with
  // the burn, and as it runs dry a blow-off 'pssht' (noise shaped by filters; the bottle has no recording of its own)
  nosHiss(nos, t) {
    if (!this.ctx) return;
    const A = this.ctx;
    if (!this._nos) {
      if (nos < 0.02) return;
      const n = A.sampleRate * 2, buf = A.createBuffer(1, n, A.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = A.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3400; bp.Q.value = 0.55;
      const hg = A.createGain(); hg.gain.value = 0;
      const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140; lp.Q.value = 1.4;
      const rg = A.createGain(); rg.gain.value = 0;
      src.connect(bp); bp.connect(hg); hg.connect(this.engineBus);
      src.connect(lp); lp.connect(rg); rg.connect(this.engineBus);
      src.start();
      this._nos = { src, bp, hg, rg, buf, was: 0 };
    }
    const N = this._nos;
    N.hg.gain.setTargetAtTime(nos * 0.34, t, nos > N.was ? 0.03 : 0.12);
    N.rg.gain.setTargetAtTime(nos * 0.9, t, 0.08);
    N.bp.frequency.setTargetAtTime(2600 + nos * 1800, t, 0.1);
    if (N.was > 0.6 && nos < N.was && nos < 0.55 && !N.blown) {   // (the burn's over: the valve blows off)
      N.blown = true;
      const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain();
      s.buffer = N.buf; f.type = 'highpass'; f.frequency.value = 1800; g.gain.setValueAtTime(0.42, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      s.connect(f); f.connect(g); g.connect(this.engineBus); s.start(t, Math.random()); s.stop(t + 0.6); s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); };
    }
    if (nos > 0.9) N.blown = false;
    N.was = nos;
  }
  // (v0.90) an airliner passing high over (flyovers.js): a deep, rolling roar, k 0..1 with how near it is
  jet(k) {
    if (!this.ctx || !this.on) return;
    if (!this._jet) { if (!(k > 0.01)) return;
      const A = this.ctx, n = A.sampleRate * 3, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); let last = 0;
      for (let i = 0; i < n; i++) { last = last * 0.985 + (Math.random() * 2 - 1) * 0.15; d[i] = last; }   // (brown-ish noise: a rumble)
      const s = A.createBufferSource(); s.buffer = b; s.loop = true; const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = A.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(this.engineBus); s.start(); this._jet = { g, f }; }
    const t = this.ctx.currentTime; this._jet.g.gain.setTargetAtTime(k * k * 0.2, t, 0.8);   // ((v1.7.5) 0.55 to 0.2: overhead, not on top of you) this._jet.f.frequency.setTargetAtTime(260 + k * 380, t, 0.8);
  }
  // (v1.5.3) a looped noise bed (made once), shared by the aircraft below
  noiseBuf(secs, keep) {
    const A = this.ctx; if (this._nb?.[keep]) return this._nb[keep];
    const n = A.sampleRate * secs | 0, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); let last = 0;
    for (let i = 0; i < n; i++) { last = last * keep + (Math.random() * 2 - 1) * Math.sqrt(1 - keep * keep) * 0.7; d[i] = Math.max(-1, Math.min(1, last)); }
    return ((this._nb ||= {})[keep] = b);
  }
  // (v1.5.3) the helicopter (heli.js): the blades' chop, noise beaten at ~17 Hz (four blades going past), over the
  // turbine's whine; k 0..1 with how near it is
  heli(k) {
    if (!this.ctx || !this.on) return;
    if (!this._heli) { if (!(k > 0.01)) return;
      const A = this.ctx, s = A.createBufferSource(); s.buffer = this.noiseBuf(2, 0.96); s.loop = true;
      const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 1.2;
      const beat = A.createGain(); beat.gain.value = 0.45;                         // (the chop rides on this)
      const lfo = A.createOscillator(); lfo.type = 'sawtooth'; lfo.frequency.value = 17; const depth = A.createGain(); depth.gain.value = 0.55; lfo.connect(depth); depth.connect(beat.gain);
      const w = A.createOscillator(); w.type = 'sine'; w.frequency.value = 2150; const wg = A.createGain(); wg.gain.value = 0.018;
      const g = A.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(beat); beat.connect(g); w.connect(wg); wg.connect(g); g.connect(this.engineBus);
      s.start(); lfo.start(); w.start(); this._heli = { g, f }; }
    const t = this.ctx.currentTime; this._heli.g.gain.setTargetAtTime(k * k * 0.7, t, 0.5); this._heli.f.frequency.setTargetAtTime(300 + k * 520, t, 0.5);
  }
  // (v1.5.3) the flyovers' fighter jet (a tearing roar, brighter close by) and light aircraft (a buzzing four-cylinder
  // and its propeller), flyovers.js; k 0..1 with how near
  fighter(k) {
    if (!this.ctx || !this.on) return;
    if (!this._fighter) { if (!(k > 0.01)) return;
      const A = this.ctx, s = A.createBufferSource(); s.buffer = this.noiseBuf(3, 0.9); s.loop = true;
      const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600; const g = A.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(this.engineBus); s.start(); this._fighter = { g, f }; }
    const t = this.ctx.currentTime; this._fighter.g.gain.setTargetAtTime(k * k * 0.36, t, 0.25);   // ((v1.7.5) 0.9 to 0.36) this._fighter.f.frequency.setTargetAtTime(380 + k * k * 2600, t, 0.25);
  }
  prop(k) {
    if (!this.ctx || !this.on) return;
    if (!this._prop) { if (!(k > 0.01)) return;
      const A = this.ctx, o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 82; const o2 = A.createOscillator(); o2.type = 'square'; o2.frequency.value = 41.5;
      const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 3; const g = A.createGain(); g.gain.value = 0; const g2 = A.createGain(); g2.gain.value = 0.35;
      o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(this.engineBus); o.start(); o2.start(); this._prop = { g, f, o }; }
    const t = this.ctx.currentTime; this._prop.g.gain.setTargetAtTime(k * k * 0.08, t, 0.6);   // ((v1.7.5) halved) this._prop.f.frequency.setTargetAtTime(280 + k * 600, t, 0.6);
  }
  // (v1.5.4) the aircraft you fly (flight.js), each its own engine, built from oscillators and noise:
  //   heli        the blades' slap (noise beaten at the blade-pass rate, four blades at ~6.4 rev/s: ~26 Hz, sharper
  //               and louder under load), the turbine's whine rising with the rotor, the tail rotor's buzz
  //   lightplane  a flat-four piston engine (firing at twice the crank's speed: 700-2700 rpm, 23-90 Hz) through a
  //               low pass that opens with the throttle, the two-blade propeller's rasp an octave up
  //   jet         the turbofan's whine (two spools, 1.5-4 kHz), its roar (noise, brighter with thrust), and with
  //               the afterburner lit a deep rumble and crackle
  // and the wind past the airframe, rising with the airspeed. s: { kind, rpm 0..1, load 0..1, ab 0..1, speed m/s,
  // inside (the cockpit view: muffled), on }. Called every frame while flying; on false fades it out.
  flight(s) {
    if (!this.ctx || !this.on) return;
    const A = this.ctx, t = A.currentTime;
    if (this._fl && this._fl.kind !== s.kind) { const F = this._fl; F.out.gain.setTargetAtTime(0, t, 0.05); setTimeout(() => { for (const n of F.nodes) { try { n.stop?.(); } catch { /* stopped */ } n.disconnect(); } }, 400); this._fl = null; }
    if (!this._fl) {
      if (!s.on) return;
      const out = A.createGain(); out.gain.value = 0; const muff = A.createBiquadFilter(); muff.type = 'lowpass'; muff.frequency.value = 20000;
      out.connect(muff); muff.connect(this.engineBus);
      const nodes = [out, muff], F = { kind: s.kind, out, muff, nodes };
      const osc = (type, hz, g0, dest = out) => { const o = A.createOscillator(); o.type = type; o.frequency.value = hz; const g = A.createGain(); g.gain.value = g0; o.connect(g); g.connect(dest); o.start(); nodes.push(o, g); return { o, g }; };
      const noise = (keep, dest, type = 'lowpass', hz = 1000, q = 0.7) => { const n = A.createBufferSource(); n.buffer = this.noiseBuf(3, keep); n.loop = true; n.loopStart = Math.random(); const f = A.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; const g = A.createGain(); g.gain.value = 0; n.connect(f); f.connect(g); g.connect(dest); n.start(0, Math.random() * 2); nodes.push(n, f, g); return { n, f, g }; };
      if (s.kind === 'heli') {
        // the slap: noise through a gain that a pulse train (the blade passes) opens and shuts
        const beat = A.createGain(); beat.gain.value = 0; beat.connect(out); nodes.push(beat);
        F.slap = noise(0.95, beat, 'lowpass', 600, 1.1); F.slap.g.gain.value = 1;
        const lfo = A.createOscillator(); lfo.type = 'sawtooth'; lfo.frequency.value = 26; const lg = A.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(beat.gain); lfo.start(); nodes.push(lfo, lg);
        F.beat = beat; F.lfo = lfo; F.lg = lg;
        F.thump = osc('sine', 26, 0.0); F.whine = osc('sine', 2000, 0); F.whine2 = osc('sine', 3150, 0);
        const tb = A.createBiquadFilter(); tb.type = 'bandpass'; tb.frequency.value = 100; tb.Q.value = 3; tb.connect(out); nodes.push(tb);
        F.tail = osc('sawtooth', 95, 0, tb);
      } else if (s.kind === 'lightplane') {
        const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; lp.Q.value = 2.5; lp.connect(out); nodes.push(lp);
        F.lp = lp; F.e1 = osc('sawtooth', 40, 0.3, lp); F.e2 = osc('square', 20, 0.22, lp); F.e3 = osc('sawtooth', 40.6, 0.18, lp);
        const pb = A.createBiquadFilter(); pb.type = 'bandpass'; pb.frequency.value = 160; pb.Q.value = 1.6; pb.connect(out); nodes.push(pb);
        F.prop = osc('sawtooth', 80, 0, pb); F.pb = pb;
        F.exh = noise(0.7, lp, 'bandpass', 220, 0.8);
      } else {
        F.w1 = osc('sine', 1500, 0); F.w2 = osc('sine', 2400, 0); F.w3 = osc('triangle', 780, 0);
        F.roar = noise(0.82, out, 'lowpass', 500, 0.6);
        F.ab = noise(0.985, out, 'lowpass', 140, 0.9);
        F.crack = noise(0.4, out, 'bandpass', 1800, 0.6);
      }
      F.wind = noise(0.6, out, 'bandpass', 700, 0.5);
      this._fl = F;
    }
    const F = this._fl, r = Math.max(0, Math.min(1, s.rpm)), L = Math.max(0, Math.min(1, s.load)), sp = s.speed || 0, T = 0.08;
    F.out.gain.setTargetAtTime(s.on ? 1 : 0, t, s.on ? 0.2 : 0.6);
    F.muff.frequency.setTargetAtTime(s.inside ? 1400 : 20000, t, 0.2);
    if (s.kind === 'heli') {
      const bp = 26 * r;   // blade passes a second
      F.lfo.frequency.setTargetAtTime(Math.max(0.5, bp), t, T);
      F.beat.gain.setTargetAtTime(r * (0.18 + 0.32 * L), t, 0.15); F.lg.gain.setTargetAtTime(r * (0.25 + 0.45 * L), t, 0.15);
      F.slap.f.frequency.setTargetAtTime(220 + 520 * r + 500 * L, t, 0.15);
      F.thump.o.frequency.setTargetAtTime(Math.max(5, bp), t, T); F.thump.g.gain.setTargetAtTime(0.1 * r * (0.5 + L), t, 0.15);
      F.whine.o.frequency.setTargetAtTime(900 + 1500 * r, t, 0.3); F.whine.g.gain.setTargetAtTime(0.022 * Math.min(1, r * 3), t, 0.3);
      F.whine2.o.frequency.setTargetAtTime(1500 + 2300 * r, t, 0.3); F.whine2.g.gain.setTargetAtTime(0.01 * r, t, 0.3);
      F.tail.o.frequency.setTargetAtTime(20 + 85 * r, t, T); F.tail.g.gain.setTargetAtTime(0.05 * r, t, 0.2);
    } else if (s.kind === 'lightplane') {
      const rpm = 650 + 2050 * r, fire = rpm / 60 * 2;   // a flat four fires twice a crank revolution
      F.e1.o.frequency.setTargetAtTime(fire, t, T); F.e3.o.frequency.setTargetAtTime(fire * 1.013, t, T); F.e2.o.frequency.setTargetAtTime(fire / 2, t, T);
      F.lp.frequency.setTargetAtTime(160 + 900 * L + 300 * r, t, 0.1);
      F.prop.o.frequency.setTargetAtTime(rpm / 60 * 2, t, T); F.pb.frequency.setTargetAtTime(120 + rpm / 60 * 4, t, T); F.prop.g.gain.setTargetAtTime(0.06 + 0.12 * L * r, t, 0.15);
      F.exh.g.gain.setTargetAtTime(0.15 + 0.25 * L, t, 0.1); F.exh.f.frequency.setTargetAtTime(150 + 250 * r, t, 0.1);
      F.out.gain.setTargetAtTime(s.on ? 0.35 + 0.55 * Math.max(r, L) : 0, t, s.on ? 0.2 : 0.6);
    } else {
      const ab = Math.max(0, Math.min(1, s.ab || 0));
      F.w1.o.frequency.setTargetAtTime(1300 + 2700 * r, t, 0.4); F.w1.g.gain.setTargetAtTime(0.03 * r, t, 0.3);
      F.w2.o.frequency.setTargetAtTime(2100 + 2000 * r, t, 0.5); F.w2.g.gain.setTargetAtTime(0.018 * r, t, 0.3);
      F.w3.o.frequency.setTargetAtTime(420 + 650 * r, t, 0.5); F.w3.g.gain.setTargetAtTime(0.03 * r, t, 0.3);
      F.roar.g.gain.setTargetAtTime(0.12 + 0.55 * L * r, t, 0.25); F.roar.f.frequency.setTargetAtTime(300 + 2200 * L * r, t, 0.25);
      F.ab.g.gain.setTargetAtTime(1.1 * ab, t, 0.2); F.crack.g.gain.setTargetAtTime(0.2 * ab * (0.6 + 0.4 * Math.random()), t, 0.05);
    }
    // the wind over the airframe
    F.wind.g.gain.setTargetAtTime(Math.min(0.6, sp * sp / 9000), t, 0.3); F.wind.f.frequency.setTargetAtTime(400 + sp * 9, t, 0.3);
  }
  // (v1.4.9) the boat's twin outboards (boat.js): two V8s a touch out of step (the beat between them), a sub an octave
  // down, through a low pass that opens with the revs; under them the hull's rush through the water, louder with the
  // speed. rev 0..1.1 (idle to flat out), sp m/s; on false fades it out
  boatEngine(rev, sp, on) {
    if (!this.ctx || !this.on) return;
    if (!this._boat) {
      if (!on) return;
      const A = this.ctx, mk = (type, g0) => { const o = A.createOscillator(); o.type = type; const g = A.createGain(); g.gain.value = g0; o.connect(g); o.start(); return { o, g }; };
      const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; f.Q.value = 2.2;
      const out = A.createGain(); out.gain.value = 0; f.connect(out); out.connect(this.engineBus);
      const e1 = mk('sawtooth', 0.32), e2 = mk('sawtooth', 0.28), sub = mk('triangle', 0.5);
      for (const e of [e1, e2, sub]) e.g.connect(f);
      const n = A.sampleRate * 2, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); let last = 0;
      for (let i = 0; i < n; i++) { last = last * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = last; }
      const ns = A.createBufferSource(); ns.buffer = b; ns.loop = true; const nf = A.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900; nf.Q.value = 0.6;
      const ng = A.createGain(); ng.gain.value = 0; ns.connect(nf); nf.connect(ng); ng.connect(this.engineBus); ns.start();
      this._boat = { f, out, e1, e2, sub, ng, nf };
    }
    const B = this._boat, t = this.ctx.currentTime, r = Math.max(0, Math.min(1.1, rev));
    // a V8 fires four times a revolution: 650 rpm at idle (43 Hz) to 6000 flat out (400 Hz)
    const hz = (650 + r * 5000) / 60 * 4;
    B.e1.o.frequency.setTargetAtTime(hz, t, 0.08); B.e2.o.frequency.setTargetAtTime(hz * 1.012, t, 0.08); B.sub.o.frequency.setTargetAtTime(hz / 2, t, 0.08);
    B.f.frequency.setTargetAtTime(240 + r * 1500, t, 0.1);
    B.out.gain.setTargetAtTime(on ? 0.1 + r * 0.16 : 0, t, on ? 0.15 : 0.4);
    B.ng.gain.setTargetAtTime(on ? Math.min(0.35, sp * 0.016) : 0, t, 0.3); B.nf.frequency.setTargetAtTime(600 + sp * 40, t, 0.3);
  }
  // (v1.6.2) under the water (underwater.js): a low roar of the sea round you and bubbles now and then (the world is
  // muffled by updateSlowmo's low-pass); coming up short of breath, a gasp (swim.js)
  updateUnder(G, t) {
    const on = !!G.underwater?.on;
    if (!this._uw) { if (!on) return;
      const A = this.ctx, s = A.createBufferSource(); s.buffer = this.noiseBuf(2, 0.96); s.loop = true;
      const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 210; f.Q.value = 0.9;
      const g = A.createGain(); g.gain.value = 0;
      const lfo = A.createOscillator(), lg = A.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.06; lfo.connect(lg); lg.connect(g.gain); lfo.start();
      s.connect(f); f.connect(g); g.connect(this.master); s.start(); this._uw = { g, f }; }
    this._uw.g.gain.setTargetAtTime(on ? 0.3 : 0, t, on ? 0.12 : 0.35);
    if (on && t > (this._bubT || 0)) { this._bubT = t + 0.8 + Math.random() * 2.6; this.bubble(1 + (Math.random() * 3 | 0)); }
  }
  // a run of bubbles going up (n of them): small rising blips
  bubble(n = 2, gain = 0.05) {
    if (!this.ctx || !this.on) return;
    const A = this.ctx, t0 = A.currentTime;
    for (let i = 0; i < n; i++) {
      const at = t0 + i * (0.05 + Math.random() * 0.09), f0 = 260 + Math.random() * 420;
      const o = A.createOscillator(), g = A.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f0 * (2.2 + Math.random()), at + 0.05);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain * (0.6 + Math.random() * 0.6), at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
      o.connect(g); g.connect(this.master); o.start(at); o.stop(at + 0.09);
    }
  }
  gasp(k = 1) {
    if (!this.ctx || !this.on) return;
    const A = this.ctx, t = A.currentTime;
    for (const [dt0, dur, hz, gn] of [[0, 0.42, 1300, 0.16], [0.5, 0.3, 1100, 0.08]]) {
      const s = A.createBufferSource(); s.buffer = this.noiseBuf(2, 0.5); const f = A.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = 1.4;
      const g = A.createGain(), at = t + dt0; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gn * (0.5 + k * 0.6), at + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      f.frequency.setValueAtTime(hz * 0.8, at); f.frequency.linearRampToValueAtTime(hz * 1.25, at + dur);
      s.connect(f); f.connect(g); g.connect(this.master); s.start(at, Math.random()); s.stop(at + dur + 0.05);
    }
  }
  // (v0.90) Dead Eye and Focus Drive: the world muffled, a heartbeat under it (slower and heavier in Dead Eye), a rush in
  // as it starts and a rush back out as it ends
  updateSlowmo(G, t) {
    const sp = G.special, mode = sp?.mode || null, A = this.ctx, wheel = !!G.hud?.wheelOpen;
    const uw = !!G.underwater?.on;   // (v1.6.2: under the water the world's thick and far off too)
    if (this.slowF) this.slowF.frequency.setTargetAtTime(mode === 'deadeye' ? 700 : mode === 'focus' ? 1500 : uw ? 360 : wheel ? 900 : 20000, t, mode || wheel || uw ? 0.08 : 0.25);
    if (mode !== this._slowWas) { if (mode || this._slowWas) this.slowSweep(!!mode); this._slowWas = mode; this._beatT = t + 0.25; }
    if (mode && t >= (this._beatT || 0)) {
      const de = mode === 'deadeye'; this._beatT = t + (de ? 0.92 : 0.7);
      for (const [dt0, k] of [[0, 1], [0.24, 0.7]]) {   // (lub-dub)
        const o = A.createOscillator(), g = A.createGain(), at = t + dt0; o.type = 'sine';
        o.frequency.setValueAtTime(de ? 62 : 74, at); o.frequency.exponentialRampToValueAtTime(34, at + 0.16);
        g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime((de ? 0.75 : 0.5) * k, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
        o.connect(g); g.connect(this.bus.dry); o.start(at); o.stop(at + 0.22); o.onended = () => { o.disconnect(); g.disconnect(); };
      }
    }
  }
  slowSweep(into) {
    const A = this.ctx, t = A.currentTime, n = A.sampleRate * 0.7 | 0, b = this._sweepBuf || (this._sweepBuf = (() => { const x = A.createBuffer(1, n, A.sampleRate), d = x.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return x; })());
    const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.6;
    f.frequency.setValueAtTime(into ? 3800 : 260, t); f.frequency.exponentialRampToValueAtTime(into ? 220 : 3600, t + 0.55);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    s.connect(f); f.connect(g); g.connect(this.bus.dry); s.start(t); s.stop(t + 0.7); s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); };
    if (into) { const o = A.createOscillator(), og = A.createGain(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.5);
      og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.6, t + 0.03); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      o.connect(og); og.connect(this.bus.dry); o.start(t); o.stop(t + 0.6); o.onended = () => { o.disconnect(); og.disconnect(); }; }
  }
  // a checkpoint: a crisp, unmistakable chime (audio-only confirmation during races); the finish line, two
  checkpoint(last) {
    if (!this.on) return; const p = this.G.camera.position;
    this.fishShot('beep', p.x, p.y, p.z, 0.56, 2.15);
    if (last) setTimeout(() => this.fishShot('beep', p.x, p.y, p.z, 0.6, 2.55), 130);
  }
  raceGo() { if (!this.on || !this.bank || !cues.swing) return; const p = this.G.camera.position; this.shotFrom(this.bank, cues.swing, 'n:go', p.x, p.y, p.z, 0.5, 6, 0.7); }
  // the finish: a win gets fireworks (blasts from the festival recordings, small, high and far off)
  raceFinish(place) {
    if (!this.on) return; const p = this.G.camera.position;
    this.fishShot('beep', p.x, p.y, p.z, 0.55, place === 1 ? 2.6 : 1.4);
    if (place === 1 && this.boomBuf) for (let k = 0; k < 4; k++) setTimeout(() => {
      const a = Math.random() * 6.28; this.explosion(p.x + Math.cos(a) * 160, p.y + 70, p.z + Math.sin(a) * 160, 0.35, true);
    }, 500 + k * 650 + Math.random() * 300);
  }
  // ---------------------------------------------------------------- explosions (vehicleFire.js)
  // a real blast (tools/audio/build_explosion.py) pitched down to a fuel tank's deep whump, a low-passed copy under it
  // for the weight of it, the street's echo after; it reaches you after the flash (sound takes its time over a
  // distance) and duller the further off it is; then the crunch of the car and the glass coming down
  explosion(x, y, z, k = 1, noDebris = false) {
    if (!this.on || !this.ctx) return;
    const A = this.ctx, cam = this.G.camera.position, d = Math.hypot(x - cam.x, y - cam.y, z - cam.z);
    if (d > 1200) return;
    const late = d / 343, t0 = A.currentTime + late;
    // ((v1.7.5) no more than five blasts in any 2.5 s (eight close by), and only one starting in any tenth of a second: a chain of
    // cars going up stacked twenty sets of filters and echoes on the mixer, which stuttered the sound and the game)
    { const now = A.currentTime, B = this._booms = (this._booms || []).filter(s => now - s < 2.5);
      if (B.length >= (d < 40 ? 8 : 5) || now - (B[B.length - 1] ?? -9) < 0.1) return; B.push(now); }
    if (this.boomBuf) {
      const B = boomCues.blasts; let i = Math.floor(Math.random() * B.length); if (i === this._boomI) i = (i + 1) % B.length; this._boomI = i;
      const [start, len] = B[i];
      const pan = A.createPanner(); pan.panningModel = 'equalpower'; pan.distanceModel = 'inverse'; pan.refDistance = 16 * k; pan.rolloffFactor = 0.5;
      this.setPos(pan, x, y, z); pan.connect(this.sfxBus);
      const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.max(700, 17000 / (1 + d / 45)); lp.Q.value = 0.4; lp.connect(pan);
      // the echo off the buildings round about
      const echo = A.createDelay(1.5), eg = A.createGain(), ef = A.createBiquadFilter();
      echo.delayTime.value = 0.16 + Math.random() * 0.14; eg.gain.value = 0.28; ef.type = 'lowpass'; ef.frequency.value = 1400;
      lp.connect(echo); echo.connect(ef); ef.connect(eg); eg.connect(pan);
      const nodes = [pan, lp, echo, eg, ef];
      const voice = (rate, gain, cutoff) => {
        const src = A.createBufferSource(), g = A.createGain(); src.buffer = this.boomBuf; src.playbackRate.value = rate; g.gain.value = gain;
        src.connect(g);
        if (cutoff) { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; g.connect(f); f.connect(lp); nodes.push(f); } else g.connect(lp);
        src.start(t0, start, len); nodes.push(src, g);
        return src;
      };
      const r = (0.6 + Math.random() * 0.1) / Math.sqrt(Math.max(0.5, k)), cg = calGain(B[i]);
      voice(r, 1.15 * k * cg, 0);
      const tail = voice(r * 0.6, 1.3 * k * cg, 240);
      tail.onended = () => setTimeout(() => { for (const n of nodes) n.disconnect(); }, 1600);
    }
    // the car itself, and the glass, coming down
    if (d < 260 && !noDebris) setTimeout(() => { this.play('crash', x, y, z, 0.75 * Math.min(1.2, k)); }, late * 1000 + 40);
    if (d < 160 && !noDebris) setTimeout(() => { this.shot('glass', x, z, 0.9, y); }, late * 1000 + 180 + Math.random() * 120);
  }
  setPos(node, x, y, z) { const p = node; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); }
  crash(x, z, k = 1) {
    const y = this.G.tiles.terrain(x,z) ?? this.G.brothers.me.y;
    this.play('crash', x, y + .5, z, .85 * k);
    if (k > 0.6) this.packShot('collision', x, y + .5, z, 0.75 * k);   // (a big one: the heavy collision on top, v0.66)
  }
  // the horn sounds for as long as it is held: the recording's attack, then its steady note looped a whole
  // number of cycles at a time, cut off when the button is let go (at least a short honk for a tap)
  horn(x, z, v = null) {
    const y = (this.G.tiles.terrain(x, z) ?? this.G.brothers.me.y) + 0.8;
    // (v1.7.9) a horn fitted at a mod shop (carCustom.js HORN_STYLES): played on a little synthesiser
    const hs = v?.custom?.horn ? HORN_STYLES[v.custom.horn] : null;
    if (hs?.notes && this.ctx) return this.synthHorn(hs, x, y, z);
    if (!this.wbank || !world.sustain?.horn) { this.play('Car_Horn', x, y, z, .55); return; }
    if (this.hornV) { this.hornV.t0 = this.ctx.currentTime; return; }
    const [start, , la, lb] = world.sustain.horn, A = this.ctx;
    const s = A.createBufferSource(), g = A.createGain(), p = A.createPanner();
    s.buffer = this.wbank; s.loop = true; s.loopStart = la; s.loopEnd = lb;
    g.gain.value = 0.6; p.refDistance = 6; this.setPos(p, x, y, z);
    g.gain.value *= calGain(world.sustain.horn); s.connect(g); g.connect(p); p.connect(this.engineBus); s.start(0, start);
    s.onended = () => { s.disconnect(); g.disconnect(); p.disconnect(); };
    this.hornV = { s, g, p, t0: A.currentTime };
  }
  // (v1.7.9) the mod-shop horns: a chord held for as long as the button is (the stock horn's release, below, lets it
  // go), or a tune played through once a press. Detuned pairs of oscillators through a low-pass, as a horn's
  // diaphragm rounds the edge off a square wave
  synthHorn(hs, x, y, z, preview = 0) {
    const A = this.ctx; if (!A || A.state !== 'running') return;
    const t = A.currentTime;
    if (!hs.len && this.hornV && !preview) { this.hornV.t0 = t; return; }
    if (hs.len && !preview && t < (this._tuneEnd || 0)) return;
    const g = A.createGain(), f = A.createBiquadFilter(), p = A.createPanner();
    f.type = 'lowpass'; f.frequency.value = hs.wave === 'sawtooth' ? 2400 : 3200; f.Q.value = 0.7;
    p.refDistance = 6; this.setPos(p, x, y, z);
    g.gain.value = 0; f.connect(g); g.connect(p); p.connect(this.engineBus);
    const oscs = [], vol = 0.16 / Math.sqrt(hs.notes[0].length);
    const voice = (hz, t0, t1) => { for (const d of [-4, 4]) { const o = A.createOscillator(); o.type = hs.wave; o.frequency.value = hz; o.detune.value = d; const og = A.createGain(); og.gain.value = vol; o.connect(og); og.connect(f); o.start(t0); if (t1) o.stop(t1); oscs.push(o); } };
    const done = () => setTimeout(() => { try { g.disconnect(); p.disconnect(); f.disconnect(); } catch {} }, 100);
    if (hs.len) {
      let at = t;
      for (const chord of hs.notes) { for (const hz of chord) voice(hz, at, at + hs.len * 0.92); g.gain.setTargetAtTime(1, at, 0.006); g.gain.setTargetAtTime(0.0001, at + hs.len * 0.8, 0.012); at += hs.len; }
      this._tuneEnd = at; oscs[oscs.length - 1].onended = done; return;
    }
    for (const hz of hs.notes[0]) voice(hz, t, preview ? t + preview + 0.2 : 0);
    g.gain.setTargetAtTime(1, t, 0.01);
    if (preview) { g.gain.setTargetAtTime(0, t + preview, 0.03); oscs[0].onended = done; return; }
    const s = { stop: at => { for (const o of oscs) o.stop(at); oscs[0].onended = done; } };
    this.hornV = { s, g, p, t0: t };
  }
  // the mod shop's horn list: a short blast of each as it's highlighted (garage.js)
  hornPreview(id) {
    const hs = HORN_STYLES[id], c = this.G.camera.position;
    if (!this.on || !this.ctx) return;
    if (!hs?.notes) { this.play('Car_Horn', c.x, c.y, c.z, .5); return; }
    this.synthHorn(hs, c.x, c.y, c.z, hs.len ? 1 : 0.5);
  }
  step(actor, run, level) {
    if (actor === this.G.brothers.me && actor.inside) {
      if (this.bank) this.shotFrom(this.bank, cues.boots, 'indoor-step', actor.x, actor.y, actor.z, level * 0.75, 5, run ? 1.08 : 1, this.bus.dry);
      return;
    }
    let name = groundSounds[this.G.tiles.landcover(actor.x, actor.z)] || 'boots';
    if (run && name === 'boots') name = 'run';
    if ((name === 'run' || name === 'boots') && this.G.world.s.puddle > .1 && Math.random() < this.G.world.s.puddle * .4) {
      this.play('water', actor.x, actor.y, actor.z, level * .5);
    }
    this.play(name, actor.x, actor.y, actor.z, level);
  }
  // ---------------------------------------------------------------- per frame
  update(dt, G) {
    if (!this.on) return;
    // (v0.98) the context is woken whenever it is found asleep (a phone suspends it in the background, a touch
    // that isn't a "gesture" leaves it suspended); and nothing is scheduled while it sleeps, or every frame would
    // stack another automation event at the same frozen time and the whole lot would play out at once on waking
    this.wake();
    if (this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime, cam = G.camera.position, me = G.brothers.me;
    const inCar = !!me.vehicle, wet = (G.world?.s?.wet || 0) > 0.3, pv = inCar ? G.traffic.byId.get(me.vehicle) : null;
    let near = [];
    // (v0.98) each part of the mix on its own: one going wrong (a system not there in some mode) no longer silences
    // everything after it in the frame
    this.guard('mix', () => {
    this.setInterior(!!me.inside);
    this.updateMix(G, t);
    // (v0.98) inside a kart hall: its big echo instead of the street's
    { const hall = G.karting?.hall || 0; this.hallSend?.gain.setTargetAtTime(hall * 0.6, t, 0.3); this.verbSend.gain.setTargetAtTime(0.18 * (1 - hall), t, 0.3); }
    // (v0.93) a room's hubbub indoors: the street crowd's murmur, close and dry, loudest in a pub
    if (this.bank && !this.indoorBuzz) { const g = this.ctx.createGain(); g.gain.value = 0; g.connect(this.bus.ambDry); this.loop('pedestrians', g); this.indoorBuzz = g; }
    if (this.indoorBuzz) { const k = me.inside ? G.interiors?.at?.(me)?.site.kind : null; this.indoorBuzz.gain.setTargetAtTime(({ pub: 0.32, food: 0.16, restaurant: 0.18, hotel: 0.1, bank: 0.07, mall: 0.14 })[k] || 0, t, 0.8); }
    const L = this.listener, f = G.camera.getWorldDirection(this._d || (this._d = new G.THREE.Vector3()));
    if (L.positionX) { L.positionX.value = cam.x; L.positionY.value = cam.y; L.positionZ.value = cam.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
    else { L.setPosition(cam.x, cam.y, cam.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
    this.updateRail(G,cam,t);
    this.updateDrone(G, t);
    this.updateFire(G, t);
    this.updateSlowmo(G, t);
    this.updateUnder(G, t);
    });
    this.guard('ambience', () => {
    const w = G.world.cur, rain = w.rain;
    if (this.bird && !me.inside && !inCar && G.treesNear > 0.35 && rain < 0.3 && t > (this.nextBird || 0)) {
      this.nextBird = t + 24 + Math.random() * 45;
      const hour = G.world.hours();
      if (hour >= 5 && hour < 21) {
        const a = Math.random() * Math.PI * 2;
        this.shotFrom(this.bird, [[0, this.bird.duration]], 'blackbird', me.x + 12*Math.cos(a), me.y + 3, me.z + 12*Math.sin(a), 0.38, 8);
      }
    }
    const sheltered = !inCar && G.shelteredAt(me.x, me.y + 1.2, me.z);
    // rain: open = the broad hiss of rain all around; in a car or under a canopy = muffled, with the drumming
    // of drops on the roof over the top
    const covered = inCar || sheltered;
    this.rain.g.gain.setTargetAtTime(rain * (covered ? 0.22 : 0.75), t, 0.4);
    this.rain.f.frequency.setTargetAtTime(covered ? 1100 : 20000, t, 0.3);
    this.rainRoof.g.gain.setTargetAtTime(rain * (inCar ? 0.8 : sheltered ? 0.45 : 0), t, 0.4);
    this.rainRoof.f.frequency.setTargetAtTime(inCar ? 6000 : 3500, t, 0.3);
    const wind = Math.hypot(...G.world.wind) / 10;
    this.wind.g.gain.setTargetAtTime(Math.min(0.5, wind * 0.35) * (inCar ? 0.25 : 1), t, 0.6);
    this.wind.f.frequency.setTargetAtTime(inCar ? 700 : 20000, t, 0.3);
    this.leaves.g.gain.setTargetAtTime(Math.min(0.35, (0.05 + wind * 0.25) * (G.treesNear || 0)) * (inCar ? 0.15 : 1), t, 0.6);
    const busy = Math.min(1, G.traffic.list.filter(v => !v.parked && Math.abs(v.x - cam.x) < 300 && Math.abs(v.z - cam.z) < 300).length / 40);
    this.hum.g.gain.setTargetAtTime((0.08 + busy * 0.3) * (inCar ? 0.5 : 1), t, 0.6);
    this.hum.f.frequency.setTargetAtTime(inCar ? 900 : 20000, t, 0.3);
    const crowd = Math.min(1, G.peds.list.filter(p => Math.abs(p.x - cam.x) < 25 && Math.abs(p.z - cam.z) < 25).length / 10);
    this.murmur.g.gain.setTargetAtTime(crowd * 0.05 * (inCar ? 0.2 : 1), t, 0.4);

    });
    this.guard('traffic', () => {
    // nearest vehicles get engine voices (recorded engine, re-pitched by speed) and tyre roar on the road
    near = G.traffic.list.filter(v => !v.parked && !v.player).map(v => [v, (v.x - cam.x) ** 2 + (v.z - cam.z) ** 2]).filter(a => a[1] < 90 * 90).sort((a, b) => a[1] - b[1]).slice(0, this.voices.length);
    this.voices.forEach((vo, i) => {
      const it = near[i];
      if (!it) { vo.g.gain.setTargetAtTime(0, t, 0.2); vo.tg.gain.setTargetAtTime(0, t, 0.2); return; }
      const v = it[0], sp = v.v || Math.abs(v.sp || 0), big = v.model.startsWith('bus') || v.model === 'van';
      this.setPos(vo.p, v.x, v.y + 0.6, v.z);
      // (v1.2.5) a car with an engine of its own (a supercar, a diesel van) passes with that engine's sound: a low loop
      // of its bank, re-pitched with its speed; the everyday cars keep the recorded traffic engine
      const ek = engineOf(v.model), own = ENGINES[ek] && ek !== 'i4' && ek !== 'v8' && !isMotorbike(ek) && !heavyDiesel(v.model) && v.model !== 'kart';
      if (own && !this.bankBufs?.[ek]) this.bankBuf(ek).catch(e => console.warn(e));
      const sound = heavyDiesel(v.model) ? 'diesel' : isMotorbike(v.model) ? v.model : v.model === 'kart' ? 'dirtbike' : own && this.bankBufs[ek + ':ready'] ? 'own:' + ek : 'traffic';
      // Select a recorded load band with hysteresis for the two-stroke passing the listener.
      let band = ENGINES[sound]?.bank.rpm[0];
      if (sound === 'dirtbike') {
        band = sp > (vo.band === 5700 ? 10 : 13) ? 5700 : sp > (vo.band === 3600 ? 3 : 5) ? 3600 : 1500;
      }
      if(vo.sound!==sound || vo.band!==band || (sound === 'traffic' && this.trafficIdle && vo.engine?.buffer !== this.trafficIdle)){
        const bank = sound === 'diesel' ? this.fleetBank : sound === 'traffic' ? (this.trafficIdle || this.bank) : sound.startsWith('own:') ? this.bankBufs[ek + ':ready'] : this.engines[sound]?.buf;
        if(!bank && isMotorbike(sound) && !this.engines[sound]) this.loadEngine(sound).catch(e=>console.warn(e));
        if(vo.engine){ vo.engine.stop(); vo.engine.disconnect(); vo.engine=null; }
        if(bank){
          const cue=sound==='diesel' ? fleet.dieselIdle : sound==='traffic' ? (bank === this.trafficIdle ? [0, bank.duration] : cues.engine[0]) : sound.startsWith('own:') ? ENGINES[ek].bank.cues['r' + ENGINES[ek].bank.rpm[1]] : ENGINES[sound].bank.cues['r'+band];
          vo.engine=this.slice(bank,cue,vo.f);vo.sound=sound;vo.band=band;
        } else vo.sound=null;
      }
      vo.engine?.playbackRate.setTargetAtTime(sound==='dirtbike' ? .9 + Math.min(.38,sp*.012) : sound.startsWith('own:') ? (.8 + Math.min(0.9, Math.abs(sp) * .03)) * pitchOf(v.model) : (big ? .72 : .9) + Math.min(0.6, Math.abs(sp) * .022), t, .15);   // (v0.66: up to 2.4x before, a whine as traffic went by)
      vo.f.frequency.setTargetAtTime(1000 + Math.abs(sp) * 85, t, 0.1);
      vo.g.gain.setTargetAtTime(quietDrive(v.model) ? 0 : .32 * (0.4 + Math.min(1, sp / 12)), t, 0.1);
      vo.tyre?.playbackRate.setTargetAtTime(0.8 + Math.min(0.5, sp / 60), t, 0.2);
      vo.tg.gain.setTargetAtTime(Math.min(0.35, sp / 50) * (wet ? 1.6 : 1), t, 0.1);   // louder and hissier when wet
      vo.tf.frequency.setTargetAtTime(wet ? 6000 : 1800, t, 0.2);
    });
    // cars passing close and quick get a real pass-by, timed to when they're level with you
    if (this.streetBuf) {
      for (const P of this.passing) this.setPos(P.p, P.v.x, (P.v.y || 0) + 0.7, P.v.z);
      if (this.passing.length < 3 && t > (this.nextPass || 0)) for (const it of near) {
        const v = it[0], sp = Math.abs(v.v || v.sp || 0); if (sp < 8 || v.hidden || (v._passT || 0) > t - 8) continue;
        const h = v.heading, vx = Math.cos(h) * sp, vz = Math.sin(h) * sp, dx = v.x - cam.x, dz = v.z - cam.z;
        const tca = -(dx * vx + dz * vz) / (sp * sp), cx = dx + vx * tca, cz = dz + vz * tca;
        if (tca > 0.3 && tca < 1.6 && Math.hypot(cx, cz) < 7) { v._passT = t; this.nextPass = t + 0.7; this.passBy(v, tca, sp, wet); break; }
      }
    }
    });
    this.guard('car', () => {
    // an electric car: its motor whine, rising with the speed
    if (this.ev) { const evOn = pv && quietDrive(pv.model) && pv.model !== 'bicycle' && pv.model !== 'bmx' && !pv.def?.wheels, esp = evOn ? Math.abs(pv.sp || 0) : 0;
      this.ev.g.gain.setTargetAtTime(evOn ? Math.min(0.32, 0.04 + esp / 60 + (pv.ph?.thr || 0) * 0.08) : 0, t, 0.12);
      this.ev.src.playbackRate.setTargetAtTime(0.55 + Math.min(1.3, esp / 26), t, 0.1); }
    const diesel = pv && heavyDiesel(pv.model);
    this.diesel.g.gain.setTargetAtTime(diesel ? .38+.40*(pv.ph?.thr||0) : 0,t,.12);
    if (diesel) this.diesel.src?.playbackRate.setTargetAtTime(.85+Math.min(1,(pv.rpm||900)/4500),t,.09);
    const kind = pv && !diesel && !quietDrive(pv.model) ? engineOf(pv.model) : null;
    const cockpit = kind === 'i4' && !pv.def?.wheels && G.brothers.cam.car === 3;
    this.carCabin.g.gain.setTargetAtTime(cockpit ? .42 : 0,t,.13);
    if (cockpit) this.carCabin.src?.playbackRate.setTargetAtTime(Math.min(1.6,.82+(pv.rpm||900)/6200),t,.12);
    for (const [k, E] of Object.entries(this.engines)) if (E.ready && k !== kind) for (const n of [E.out, E.rasp, E.intake, E.overrun]) n?.gain.setTargetAtTime(0, t, 0.2);
    // (v0.99.2) the engine starting: cut short the moment you drive off (the throttle, or the car rolling), let go of
    // gently once it's caught; until then the running engine swells in under the starter as it fires
    let startK = 1;
    { const S = this.starting;
      if (S) {
        const dthr = Math.max(pv?.ph?.thr || 0, pv?.ph?.rev || 0), dsp = Math.abs(pv?.sp || 0);
        if (!pv || S.v !== pv || dthr > 0.12 || dsp > 1.2) this.cutStart();
        else if (t > S.until + 0.5) this.cutStart(0.12);
        else startK = Math.max(0, Math.min(1, 1 - (S.until - t) / 0.35));
      } }
    // (v0.99.3) a car on fire: the engine coughs and dies (vehicleFire.js engineK)
    if (pv && pv.engineK != null) startK *= pv.engineK;
    if (pv && pv.ph) {
      const ph = pv.ph, rpm = Math.max(kind==='dirtbike' ? 1500 : 700, pv.rpm || 900), thr = Math.max(ph.thr || 0, ph.rev || 0), sp = Math.abs(pv.sp || 0);
      const E = kind && (this.engines[kind] || (this.loadEngine(kind).catch(e => console.warn(e)), null));
      if (E?.ready) {
        // the two nearest rpm loops, equal-power crossfade, each re-pitched to the exact rpm
        // (v0.66, engineVoice.js: the sound climbs the loops more slowly than the engine and is stretched less, so a
        // first-gear pull doesn't whine; each kind of car its own pitch, tone and loudness)
        const bike = kind === 'dirtbike' || kind === 'motorcycle', VO = bike ? { pf: 1, tone: 1, gain: 1 } : voiceFor(pv.model, pv.def);
        const Lp = E.loops, red = ph.red || 6500, srpm = bike ? fitRpm(rpm, red, Lp[0].rpm, Lp[Lp.length - 1].rpm) : fitRpm(soundRpm(rpm), soundRpm(red), Lp[0].rpm, Lp[Lp.length - 1].rpm);
        const revK = Math.max(0, Math.min(1, (rpm - 900) / Math.max(1000, red - 900))); let i = 0; while (i < Lp.length - 2 && srpm > Lp[i + 1].rpm) i++;
        const a = Lp[i], b = Lp[i + 1], k = Math.max(0, Math.min(1, (srpm - a.rpm) / (b.rpm - a.rpm)));
        const pf = pitchOf(pv.model) * (CAR_ENGINE[pv.model] ? 1 : VO.pf);
        for (const l of Lp) {
          const g = l === a ? Math.cos(k * Math.PI / 2) : l === b ? Math.sin(k * Math.PI / 2) : 0;
          l.g.gain.setTargetAtTime(g, t, 0.04);
          if (g > 0) l.src.playbackRate.setTargetAtTime(bike ? Math.max(0.55, Math.min(1.4, srpm / l.rpm * pf)) : rateFor(srpm, l.rpm, pf), t, 0.03);   // (v1.3.3: a bike's revs fitted too, never past 1.4x)
        }
        // on throttle the engine is louder and brighter; lifting off (and braking) it drops to a quiet burble
        const v8 = kind === 'v8' || kind === 'v8s' || kind === 'ferrari' || kind === 'v12', nos = pv.boost || 0;
        // (v1.2.5) the gear change, in step with the gearbox (carPhysics.js: no drive for shiftT after a change). Up a
        // gear on the throttle the ignition's cut for that moment: the note drops away and comes back on the new gear;
        // down a gear on the brakes a sporty engine blips to match the revs; from inside you hear the lever go through
        // the gate; a turbo car's blow-off valve hisses on a hard upshift
        const gearNow = ph.gear || 1, up = gearNow > (E.lastGear || gearNow), down = gearNow < (E.lastGear || gearNow) && gearNow >= 1;
        const cut = ph.shiftT > 0 && (E.cutUp || up) && thr > 0.3 ? 0.42 : 1; if (up) E.cutUp = true; else if (!(ph.shiftT > 0)) E.cutUp = false;
        if ((up || down) && sp > 2) {
          if (G.brothers.cam.car === 3) this.packShot(Math.random() < 0.5 ? 'shift' : 'shift2', pv.x, pv.y + 0.6, pv.z, up ? 0.32 : 0.26, 0.95 + Math.random() * 0.1);
          if (up && thr > 0.75 && rpm > 3800 && TURBO.has(pv.model)) this.packShot('bov', pv.x, pv.y + 0.6, pv.z, 0.26, 1.05 + Math.random() * 0.1);
          if (down && (ph.brk || 0) > 0.2 && ENGINES[kind]?.sport && rpm > 2200 && performance.now() - (E.matchT || 0) > 600) { E.matchT = performance.now(); if (!this.engineShot(kind, 'blip', 0.22)) this.engineSlice(kind, 'pops', 0.25, 0.3); }
        }
        // a turbo's dump valve when the throttle's lifted at speed
        if (TURBO.has(pv.model) && thr < 0.15 && E.lastThr > 0.75 && rpm > 3500 && performance.now() - (E.bovT || 0) > 1200) { E.bovT = performance.now(); this.packShot('bov', pv.x, pv.y + 0.6, pv.z, 0.34, 0.95 + Math.random() * 0.1); }
        const exhLv = (pv.tune && typeof pv.tune === 'object') ? (pv.tune.exhaust | 0) : 0;
        // (on nitro, racing.js: harder and a little higher, as if the engine's being pushed past itself)
        if (nos > 0.02) for (const l of Lp) l.src.playbackRate.setTargetAtTime(bike ? Math.max(0.55, Math.min(1.5, srpm / l.rpm * pf * (1 + nos * 0.07))) : rateFor(srpm, l.rpm, pf * (1 + nos * 0.07)), t, 0.05);
        const hiLoad = loadAtSpeed(thr, sp);
        E.out.gain.setTargetAtTime(((v8 ? 0.32 : 0.26) + thr * (v8 ? 0.48 : 0.40) * cut + Math.min(0.15, rpm / 40000) + exhLv * 0.025 + nos * 0.20 + hiLoad * 0.16 * cut) * VO.gain * startK, t, cut < 1 ? 0.018 : 0.06);
        // (v1.3.3) the layers (loadEngine): the rasp and the intake come in with the load and the revs, a sports engine
        // (or a louder exhaust) more; lifted off high up, the overrun burble while the revs fall
        { const sport = ENGINES[kind]?.sport ? 1 : 0.55, lay = VO.gain * startK * cut, inside = G.brothers.cam.car === 3;
          E.rasp?.gain.setTargetAtTime(thr * (0.06 + 0.22 * revK) * sport * (1 + exhLv * 0.18) * lay, t, 0.05);
          E.intake?.gain.setTargetAtTime((0.02 + 0.3 * Math.pow(revK, 1.4)) * (0.3 + 0.7 * thr) * sport * (inside ? 1.25 : 0.8) * lay, t, 0.05);
          E.hp?.frequency.setTargetAtTime(1100 + revK * 1400, t, 0.08);
          const over = thr < 0.15 && sp > 4 && rpm > 2200 ? Math.min(1, (rpm - 2200) / 3000) : 0;
          E.overrun?.gain.setTargetAtTime(over * (v8 ? 0.42 : 0.26) * (1 + exhLv * 0.15) * VO.gain * startK, t, over ? 0.08 : 0.25); }
        if (E.warm) E.warm.gain.setTargetAtTime(3.2 + exhLv * 0.75 + thr * 1.4, t, 0.08);
        E.filt.frequency.setTargetAtTime(kind === 'dirtbike' ? (2900 + thr*6200 + rpm*.4) * (pv.model === 'kart' ? 0.55 : 1) : engineCutoff(thr, rpm, VO.tone * (1 + exhLv * 0.03) * (1 + hiLoad * 0.22)) * (cockpit ? .55 : 1), t, 0.06);
        if (thr > 0.85 && E.lastThr < 0.3 && sp < 2 && performance.now() - (E.blipT || 0) > 2500) { E.blipT = performance.now(); if (!(kind === 'i4' && Math.random() < 0.5 && this.packShot('rev', pv.x, pv.y + 0.5, pv.z, 0.4, VO.pf)) && !(ENGINES[kind]?.sport && Math.random() < 0.5 && this.packShot(Math.random() < 0.5 ? 'rev2' : 'rev3', pv.x, pv.y + 0.5, pv.z, 0.45, VO.pf))) this.engineShot(kind, 'blip', v8 ? 0.45 : 0.35); }
        // a sports engine (or Stage 3+ upgraded exhaust) lifted off at high revs pops and crackles on the overrun
        const gear = gearNow, shifted = up && thr > 0.6;
        if ((ENGINES[kind]?.sport || exhLv >= 3) && ((thr < 0.15 && E.lastThr > 0.7 && rpm > 3800) || (shifted && rpm > 4000)) && performance.now() - (E.popT || 0) > 900) {
          E.popT = performance.now();
          if (kind === 'v8s') this.engineShot(kind, 'backfire', 0.48 + Math.random() * 0.25);
          else if (E.cues?.pops) this.engineSlice(kind, 'pops', 0.45 + Math.random() * 0.6, 0.5);
        }
        E.lastThr = thr; E.lastGear = gear;
      }
      // tyres: road roar rising with speed; a squeal when they slide or lock, a heavier screech in a big slide,
      // and a recorded skid as a hard stop or handbrake turn begins. Light and moderate braking is silent, as
      // it is in a real car: only tyres past their grip make a sound.
      // (a kart: the rears locked under braking squeal as loud as a slide; on a hall's sealed concrete the squeal is a
      // high, sharp chirp, outdoors on tarmac the usual note)
      const kartK = pv.model === 'kart', hallK = kartK ? (G.karting?.hall || 0) : 0;
      const slip = Math.max(ph.slip || 0, kartK ? (ph.lock || 0) * 0.85 : 0), wetK = G.world.s.wet > 0.3 ? 0.35 : 1, soft = ph.soft ? 0.25 : 1;
      // off the tarmac (gravel, grass, dirt) the road roar gives way to stones and earth under the tyres
      const lc = G.tiles.landcover(pv.x, pv.z), off = G.karting?.session && kartK ? (ph.soft ? 1 : 0) : !(lc === 1 || lc === 2 || lc === 12) ? 1 : 0;
      this.offK = (this.offK ?? off) + (off - (this.offK ?? off)) * Math.min(1, dt * 6);
      this.gravel.g.gain.setTargetAtTime(Math.min(0.6, sp / 22) * this.offK * (ph.soft ? 0.7 : 1), t, 0.08);
      this.gravel.f.frequency.setTargetAtTime(ph.soft ? 1400 : 5000, t, 0.1);
      this.gravel.src?.playbackRate.setTargetAtTime(0.8 + Math.min(0.5, sp / 40), t, 0.1);
      const engOn = kind && this.engines[kind]?.ready ? loadAtSpeed(ph.thr || 0, sp) : 0;   // (v0.99.2: the engine on top at speed)
      this.road.g.gain.setTargetAtTime(Math.min(0.5, sp / 40) * (1 - this.offK * 0.85) * (G.world.s.wet > 0.3 ? 1.4 : 1) * (1 - engOn * 0.3), t, 0.08);
      // the air tearing past at speed, and swelling while the nitro burns
      // (v0.66: it was the "wind" heard through first gear in a quick car, from 40 mph at up to 0.55; now from 55 mph,
      // at most about a third of that, darker, and stretched less: engineVoice.js rushLevel)
      { const nos = pv.boost || 0, inside = G.brothers.cam.car === 3;
        this.rush.g.gain.setTargetAtTime(rushLevel(sp, nos, inside) * (1 - engOn * 0.35), t, 0.15); this.rush.f.frequency.setTargetAtTime((inside ? 1200 : 3200) + nos * 2000, t, 0.15);
        this.rush.src?.playbackRate.setTargetAtTime(0.8 + Math.min(0.3, sp / 150) + nos * 0.15, t, 0.12); }
      this.nosHiss(pv.boost || 0, t);
      this.road.f.frequency.setTargetAtTime((ph.soft ? 900 : 1600) + sp * 40 + (G.world.s.wet > 0.3 ? 3000 : 0), t, 0.1);
      this.road.src?.playbackRate.setTargetAtTime(0.75 + Math.min(0.55, sp / 55), t, 0.1);
      const sq = slip > 0.12 ? Math.min(1, (slip - 0.12) / 0.6) : 0;
      this.squeal.g.gain.setTargetAtTime(sq * 0.55 * wetK * soft * Math.min(1, sp / 5), t, 0.05);
      this.squeal.src?.playbackRate.setTargetAtTime((0.9 + Math.min(0.25, sp / 120)) * (1 + hallK * 0.32), t, 0.1);
      this.screech.g.gain.setTargetAtTime(Math.max(0, sq - 0.55) * 0.9 * wetK * soft * Math.min(1, sp / 8), t, 0.07);
      if ((slip > 0.5 && this.slipWas < 0.25 && sp > (kartK ? 5 : 7)) || (ph.hb && !this.hbWas && sp > 6)) { this.shot('skid', pv.x, pv.z, 0.5 * wetK * soft, pv.y + 0.3); this.packShot(sp > 14 && Math.random() < 0.6 ? 'screech2' : 'screech', pv.x, pv.y + 0.3, pv.z, 0.35 * wetK * soft, 0.95 + Math.random() * 0.1); }   // (v0.93: the sharper screech for the fast ones)
      if (ph.hb && !this.hbWas && sp >= 1.5) this.packShot('handbrake', pv.x, pv.y + 0.8, pv.z, 0.4);   // (the lever pulled on the move, v0.66)
      // (v0.66) the hiss of a wet road under the tyres; stones off the tarmac on top of the recorded gravel
      { const wet = G.world.s.wet || 0; this.wetRoad.g.gain.setTargetAtTime(Math.min(0.42, sp / 35) * Math.max(0, (wet - 0.2) / 0.8) * (1 - this.offK), t, 0.1); this.wetRoad.src?.playbackRate.setTargetAtTime(0.85 + Math.min(0.35, sp / 80), t, 0.1);
        this.gravel2.g.gain.setTargetAtTime(Math.min(0.38, sp / 25) * this.offK * (ph.soft ? 0.5 : 1), t, 0.08); this.gravel2.src?.playbackRate.setTargetAtTime(0.85 + Math.min(0.35, sp / 60), t, 0.1); }
      // the engine dying (wrecked)
      { const dead = (pv.eng || 0) >= 1; if (dead && !this.engDead) this.packShot('stall', pv.x, pv.y + 0.5, pv.z, 0.55); this.engDead = dead; }
      if (ph.hb && !this.hbWas && sp < 1.5) this.play('Car_Parking_Brake', pv.x, pv.y + 0.8, pv.z, 0.5);
      this.slipWas = slip; this.hbWas = !!ph.hb;
      this.scrape.g.gain.setTargetAtTime((ph.scrape || 0) * 0.6, t, 0.05);
    } else {
      for (const n of [this.squeal, this.screech, this.road, this.gravel, this.scrape, this.wetRoad, this.gravel2]) n.g.gain.setTargetAtTime(0, t, 0.15);
      this.slipWas = 0; this.hbWas = false;
    }
    });
    this.guard('horn', () => {
    // let the horn go when the button is released
    if (this.hornV) {
      const H = this.hornV, held = G.input?.held.has('horn') || G.input?.padHorn;
      if (pv) this.setPos(H.p, pv.x, (pv.y || 0) + 0.8, pv.z);
      if (!(held && pv) && t - H.t0 > 0.28) { H.g.gain.setTargetAtTime(0, t, 0.02); H.s.stop(t + 0.15); this.hornV = null; }
    }
    });
    this.guard('steps', () => {
    // footsteps
    const running = G.brothers.speedNow > 3;
    if (!inCar && !G.transit.ride && !(G.brothers.actor[G.brothers.active].jumpTime > 0) && !me.swimming && !G.brothers.actor[G.brothers.active].wading && G.brothers.speedNow > .4) {
      this.stepT -= dt * (running ? 3.2 : 1.9);
      if (this.stepT <= 0) { this.stepT = 1; this.step(me, running, running ? .48 : .32); }
    }
    for (const ped of G.peds.list) {
      if (!ped.visible || ped.gone || ped.fallT > 0 || !(ped.speedNow > .4) || Math.hypot(ped.x-cam.x,ped.z-cam.z)>14) continue;
      const next = this.pedSteps.get(ped);
      if (next === undefined) this.pedSteps.set(ped, t + Math.random() * .5);
      else if (t >= next) {
        this.step(ped, ped.speedNow > 3, .13);
        this.pedSteps.set(ped, t + (ped.speedNow > 3 ? .32 : .53));
      }
    }
    });
    this.guard('places', () => {
    // a pelican crossing bleeping while the green man shows (the nearest one within earshot)
    let cx = null;
    for (const c of G.signals.ctl) if (c.peds.length && c.phase === 'W') { const d = Math.hypot(c.x - cam.x, c.z - cam.z); if (d < 40 && (!cx || d < cx[1])) cx = [c, d]; }
    if (cx) this.setPos(this.crossing.p, cx[0].x, (G.tiles.terrain(cx[0].x, cx[0].z) ?? me.y) + 1.2, cx[0].z);
    this.crossing.g.gain.setTargetAtTime(cx ? 0.35 * (inCar ? 0.4 : 1) : 0, t, 0.03);
    // a petrol station's forecourt hum within 40 m of one (v0.66)
    { let fd = 99; for (const st of G.fuel?.stations || []) { const d = Math.hypot((st.x ?? st[0]) - cam.x, (st.z ?? st[1]) - cam.z); if (d < fd) fd = d; }
      this.forecourt.g.gain.setTargetAtTime(fd < 40 ? 0.22 * (1 - fd / 40) * (inCar ? 0.5 : 1) : 0, t, 0.5); }
    // the nearest siren you'd hear: (v1.3.3) only a unit after you (wanted.js) or a fire engine on its way to a fire
    // you started (emergency.js `loud`); the rest of the blue-light runs go by on their lights alone
    let sv = null;
    for (const v of G.traffic.list) if (v.siren && v.loud) { const d = Math.hypot(v.x - cam.x, v.z - cam.z); if (d < 400 && (!sv || d < sv[1])) sv = [v, d]; }
    if (sv) this.setPos(this.siren.p, sv[0].x, (sv[0].y || 0) + 1.5, sv[0].z);
    this.siren.g.gain.setTargetAtTime(sv ? 0.55 : 0, t, 0.15);
    // a fire crew's hose on (emergency.js)
    const hs = G.emergency?.hoseAt(cam);
    if (hs) this.setPos(this.hose.p, hs[0], hs[1], hs[2]);
    this.hose.g.gain.setTargetAtTime(hs ? 0.6 * (inCar ? 0.45 : 1) : 0, t, 0.25);
    });
  }
}
