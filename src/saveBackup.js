// (v1.7.14) Safer saves. The game saves to localStorage (save.js); a copy goes into IndexedDB every few minutes as
// well (the last five kept), so a save that's gone or won't read (a full store, a crash halfway through writing it)
// comes back from the newest backup when the game starts. Settings › Save & backups can also restore any of the five,
// and export the whole save to a file (the phone's Downloads folder in the Android app) or import one back.
import { logError } from './errorLog.js';

export const SAVE_KEY = 'greenCounty.sandbox.v1';
const DB = 'greenCounty.backups', STORE = 'saves', KEEP = 5, EVERY = 3 * 60 * 1000;
const NEW_GAME = 'greenCounty.newGame';   // (set by a new game: the empty save is meant, never restored over)
// what an export carries: the save and the player's settings (not the error log, benchmarks or GPU notes)
const SKIP = /^greenCounty\.(errors|perf|gpuFail|lastBench|webgpuReset)/;

function db() {
  return new Promise((res, rej) => {
    if (typeof indexedDB === 'undefined') return rej(new Error('no IndexedDB'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'at' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(STORE, mode), s = t.objectStore(STORE); const out = fn(s); t.oncomplete = () => { d.close(); res(out?.result ?? out); }; t.onerror = () => { d.close(); rej(t.error); }; }); };

export async function listBackups() {
  try { const all = await tx('readonly', s => s.getAll()); return (all || []).sort((a, b) => b.at - a.at).map(b => ({ at: b.at, size: b.data.length, cash: b.cash, where: b.where })); }
  catch { return []; }
}
async function getBackup(at) { return tx('readonly', s => s.get(at)); }
let lastBackup = 0;
export async function backupNow(json, force = false) {
  const now = Date.now(); if (!force && now - lastBackup < EVERY) return; lastBackup = now;
  try {
    let cash, where; try { const d = JSON.parse(json), me = d.brothers?.[d.active || 0]; cash = me?.cash; where = me ? `${Math.round(me.x)},${Math.round(me.z)}` : ''; } catch { /* still keep it */ }
    await tx('readwrite', s => s.put({ at: now, data: json, cash, where }));
    const all = await listBackups();
    if (all.length > KEEP) await tx('readwrite', s => { for (const b of all.slice(KEEP)) s.delete(b.at); });
  } catch (e) { console.warn('save backup', e); }
}
const readable = s => { try { const d = JSON.parse(s); return !!(d && Array.isArray(d.brothers)); } catch { return false; } };
// at start, before the save is read: the save missing or broken (and not a new game) brings the newest good backup back
export async function recoverSave() {
  let cur = null; try { cur = localStorage.getItem(SAVE_KEY); } catch { /* none */ }
  if (cur && readable(cur)) return false;
  let fresh = false; try { fresh = !!localStorage.getItem(NEW_GAME); } catch { /* none */ }
  if (!cur && fresh) return false;
  for (const b of await listBackups()) {
    const full = await getBackup(b.at).catch(() => null);
    if (full && readable(full.data)) {
      try { localStorage.setItem(SAVE_KEY, full.data); } catch { return false; }
      logError('save', `The save was ${cur ? 'damaged' : 'missing'}: restored the backup from ${new Date(b.at).toLocaleString('en-GB')}`);
      return true;
    }
  }
  return false;
}
export function markNewGame(on) { try { if (on) localStorage.setItem(NEW_GAME, String(Date.now())); else localStorage.removeItem(NEW_GAME); } catch { /* */ } }
export async function restoreBackup(at) {
  const b = await getBackup(at); if (!b || !readable(b.data)) throw new Error('That backup could not be read');
  localStorage.setItem(SAVE_KEY, b.data); markNewGame(false);
}

// ---- export / import: the save and settings as one file
export function exportText(G) {
  try { G?.save?.now?.(); } catch { /* */ }
  const keys = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('greenCounty.') && !SKIP.test(k)) keys[k] = localStorage.getItem(k); }
  return JSON.stringify({ game: 'Run the County', kind: 'save', version: typeof __VERSION__ === 'string' ? __VERSION__ : 'dev', at: new Date().toISOString(), keys });
}
export async function exportSave(G) {
  const text = exportText(G), name = `run-the-county-save-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
  const N = typeof window !== 'undefined' ? window.GCNative : null;
  if (N?.saveFile) return N.saveFile(name, text);   // (the Android app: into Downloads)
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  return 'Downloads/' + name;
}
export function importText(text) {
  const d = JSON.parse(text);
  if (d?.game !== 'Run the County' || d.kind !== 'save' || !d.keys || !readable(d.keys[SAVE_KEY] || '')) throw new Error("That file isn't a Run the County save");
  for (const [k, v] of Object.entries(d.keys)) if (k.startsWith('greenCounty.') && typeof v === 'string') localStorage.setItem(k, v);
  markNewGame(false);
}
// pick a file and load it (the reload that follows starts the game from it)
export function importSave() {
  return new Promise((res, rej) => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json,text/plain';
    inp.onchange = async () => { try { const f = inp.files?.[0]; if (!f) return rej(new Error('No file chosen')); importText(await f.text()); res(f.name); } catch (e) { rej(e); } };
    inp.click();
  });
}
