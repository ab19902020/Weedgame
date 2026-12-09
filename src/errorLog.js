// (v1.7.14) The error log: anything that goes wrong on the player's phone or computer is kept (the last 60, a repeat
// counted rather than added again) so it can be read and sent from Settings › Error log. Uncaught errors, rejected
// promises and console errors (three.js's shader errors arrive that way) are caught from the moment the game's code
// starts. Kept on the device only; nothing is sent anywhere unless the player shares it.
const KEY = 'greenCounty.errors', MAX = 60;
const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : 'dev';
let list = [];
try { list = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(list)) list = []; } catch { list = []; }
let dirty = false, timer = 0;
const persist = () => { timer = 0; if (!dirty) return; dirty = false; try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* full */ } };

export function logError(kind, message, stack = '') {
  message = String(message || '').slice(0, 400); stack = String(stack || '').split('\n').slice(0, 8).join('\n').slice(0, 1200);
  const at = new Date().toISOString(), G = typeof window !== 'undefined' ? window.GC : null;
  const where = G?.brothers?.me ? `${Math.round(G.brothers.me.x)},${Math.round(G.brothers.me.z)}${G.brothers.vehicleOf?.(G.brothers.me) ? ' in ' + G.brothers.vehicleOf(G.brothers.me).model : ''}` : '';
  const same = list.find(e => e.message === message && e.kind === kind);
  if (same) { same.count = (same.count || 1) + 1; same.last = at; same.where = where || same.where; }
  else { list.push({ kind, message, stack, at, last: at, count: 1, version: VERSION, where }); if (list.length > MAX) list.splice(0, list.length - MAX); }
  dirty = true; if (!timer) timer = setTimeout(persist, 1500);
}
export const errors = () => list;
export function clearErrors() { list = []; dirty = true; persist(); }
// the whole log as plain text, with what the device is, ready to paste into a message
export function errorReport() {
  const nav = typeof navigator !== 'undefined' ? navigator : {}, G = typeof window !== 'undefined' ? window.GC : null;
  const head = [`Run the County ${VERSION} error report, ${new Date().toISOString()}`,
    `Device: ${nav.userAgent || '?'}`, `Graphics: ${G?.renderer?.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL'} · quality ${G?.quality || '?'}`, `Errors: ${list.length}`, ''];
  return head.concat(list.map(e => `[${e.at}${e.count > 1 ? ` · ×${e.count}, last ${e.last}` : ''}] ${e.kind} (v${e.version}${e.where ? ' · at ' + e.where : ''})\n${e.message}${e.stack ? '\n' + e.stack : ''}\n`)).join('\n');
}
// send it: the phone's share sheet (email, WhatsApp, ...) in the Android app, the browser's where it has one, else copy
export async function shareReport() {
  const text = errorReport(), N = typeof window !== 'undefined' ? window.GCNative : null;
  if (N?.shareText) { N.shareText('Run the County error report', text); return 'shared'; }
  if (navigator.share) { try { await navigator.share({ title: 'Run the County error report', text }); return 'shared'; } catch { /* cancelled */ } }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
}

if (typeof window !== 'undefined' && typeof addEventListener === 'function' && !window.__gcErrLog) {
  window.__gcErrLog = true;
  addEventListener('error', e => logError('error', e.message || e.error?.message || 'Script error', e.error?.stack || `${e.filename || ''}:${e.lineno || ''}:${e.colno || ''}`));
  addEventListener('unhandledrejection', e => logError('promise', e.reason?.message || String(e.reason), e.reason?.stack || ''));
  const ce = console.error.bind(console);
  console.error = (...a) => { try { const err = a.find(x => x instanceof Error); logError('console', a.map(x => x instanceof Error ? x.message : typeof x === 'string' ? x : (() => { try { return JSON.stringify(x); } catch { return String(x); } })()).join(' '), err?.stack || ''); } catch { /* never let the log break */ } ce(...a); };
  addEventListener('pagehide', persist);
}
