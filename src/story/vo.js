// Voiceover lines by ID (v0.60, the Chapter 1 opening). The script is www/data/vo/chapter1_opening.json (built from
// the spec's appendix by tools/story/build_vo.mjs). A line plays its recording, www/audio/vo/<id>.mp3, when that file
// exists; when it doesn't (no recordings ship yet: the developer generates them with their own audio API) the
// subtitle shows for a time worked out from the length of the line. Subtitles are on by default, either way.

// how long a line stays up without its recording: a speaking pace of about 2.6 words a second (a touch slower for
// the punctuation), never less than 1.6 s, plus a beat to read it
export function fallbackSeconds(text) {
  const t = String(text || '').trim(); if (!t) return 0;
  const words = t.split(/\s+/).length, stops = (t.match(/[.,!?…]/g) || []).length;
  return Math.max(1.6, Math.min(9, 0.5 + words / 2.6 + stops * 0.12));
}
// the speaker's name as shown over the subtitle
export const SPEAKER_NAMES = { DEZ: 'Dez', KEZ: 'Kez', BRIAN: 'Brian', SMUDGE: 'Smudge', POLICE: 'Police', R1: 'Customer', R2: 'Customer', R3: 'Customer', R4: 'Customer', R5: 'Jase', R6: 'Customer' };

export class VoicePlayer {
  // opts: { base: 'audio/vo/', fetchJson, makeAudio, el (subtitle element), now }
  constructor(opts = {}) {
    this.base = opts.base ?? 'audio/vo/';
    this.lines = new Map(); this.ready = false;
    this.subtitles = opts.subtitles ?? true;
    this.el = opts.el || null;
    this.makeAudio = opts.makeAudio || (src => (typeof Audio !== 'undefined' ? new Audio(src) : null));
    this.missing = new Set();     // ids whose recording failed to load (not tried again)
    this.cur = null;              // { id, line, t, dur, audio, done }
    this.queue = [];
    this.volume = 1;
    this.log = [];                // every line played, for tests and the report: { id, mode }
  }
  load(json) {
    for (const l of json.lines || []) this.lines.set(l.id, l);
    this.profiles = json.profiles || {};
    this.ready = true; return this;
  }
  async fetch(url = 'data/vo/chapter1_opening.json') {
    try { const r = await fetch(url); if (r.ok) this.load(await r.json()); } catch (e) { console.warn('vo script', e); }
    // an optional list of the recordings there are (www/audio/vo/index.json: ["PUB_001", ...]); without it every
    // line's file is tried once
    try { const r = await fetch(this.base + 'index.json'); if (r.ok) { const ids = await r.json(); if (Array.isArray(ids)) this.available = new Set(ids); } } catch { }
    return this;
  }
  line(id) { return this.lines.get(id) || null; }
  get busy() { return !!this.cur || this.queue.length > 0; }
  // play a line (or a list in order); resolves when it (the last) has finished
  play(ids) {
    const list = Array.isArray(ids) ? ids : [ids];
    return new Promise(res => {
      list.forEach((id, i) => this.queue.push({ id, done: i === list.length - 1 ? res : null }));
      if (!list.length) res();
      if (!this.cur) this.next();
    });
  }
  // stop everything (a skipped cutscene, a failed mission); pending promises resolve
  stop() {
    const all = [this.cur, ...this.queue].filter(Boolean); this.queue = []; this.cur = null;
    for (const q of all) { try { q.audio?.pause(); } catch { } q.done?.(); }
    this.show(null);
  }
  next() {
    const q = this.queue.shift(); if (!q) { this.cur = null; this.show(null); return; }
    const line = this.lines.get(q.id) || { id: q.id, speaker: '', text: '' };
    q.line = line; q.t = 0; q.dur = fallbackSeconds(line.text); q.mode = 'subtitle';
    // the recording, if there is one: the line lasts as long as it does (the timer still bounds it)
    if (!this.missing.has(q.id) && (!this.available || this.available.has(q.id)) && !this.noAudio) {
      const a = this.makeAudio(this.base + q.id + '.mp3');
      if (a) {
        q.audio = a; a.volume = this.volume;
        a.addEventListener?.('error', () => { this.missing.add(q.id); if (this.cur === q) { q.audio = null; } });
        a.addEventListener?.('loadedmetadata', () => { if (this.cur === q && isFinite(a.duration) && a.duration > 0) { q.dur = a.duration + 0.15; q.mode = 'audio'; } });
        a.addEventListener?.('ended', () => { if (this.cur === q) q.t = q.dur; });
        const p = a.play?.(); if (p && p.catch) p.catch(() => { });
      }
    }
    this.cur = q; this.log.push({ id: q.id, mode: 'pending' });
    this.show(line);
  }
  update(dt) {
    const q = this.cur; if (!q) return;
    q.t += dt;
    if (q.t >= q.dur) {
      const last = this.log[this.log.length - 1]; if (last && last.id === q.id) last.mode = q.mode;
      q.done?.(); this.next();
    }
  }
  show(line) {
    const el = this.el; if (!el) return;
    if (!line || !this.subtitles || !line.text) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = `<b>${esc(SPEAKER_NAMES[line.speaker] || line.speaker)}</b> ${esc(line.text)}`;
    el.dataset.speaker = line.speaker;
  }
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
