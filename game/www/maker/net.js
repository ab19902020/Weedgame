// The character maker's big files come once from the internet (or from this website itself) and then stay on the device.
// A plain script: the page loads it first, and so does every worker. It stands between the engine and fetch(), nothing else has to know.
// The website has every file beside the page. The app has not: there they come from the game's public store as a dozen joined files ("parts"),
// each one checked and tried again when the line drops. They can also be handed over by hand, as one file (take).
(() => {
  const F = self.MAKER_FILES, here = String(self.location.href).replace(/\/maker\/.*$/, '/maker/'), real = self.fetch.bind(self), STORE = 'county-maker-1'; if (!F || self.MAKER_NET) return;
  const P = F.parts || [], home = new Map(); P.forEach((p, i) => { let at = 0; for (const k of p.list) { home.set(k, [i, at]); at += F.list[k][0]; } }); let far = false; const kept = new Map(), jobs = new Map(), wait = ms => new Promise(r => setTimeout(r, ms));
  let line = null; try { line = new BroadcastChannel('county-maker'); } catch { } const say = m => { try { line?.postMessage(m); } catch { } self.MAKER_NET?.heard?.(m); };
  const type = n => ({ json: 'application/json', wasm: 'application/wasm', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' })[n.split('.').pop()] || 'application/octet-stream';
  const open = async () => { try { return await caches.open(STORE); } catch { return null; } }, key = name => here + 'pack/' + name + '?v=' + F.list[name][1], held = async (box, name) => (await box?.match(key(name)).catch(() => null))?.blob() || kept.get(name) || null;
  /** One address, byte by byte: told() hears how far it is; a line that is silent for half a minute counts as dropped. */
  async function bytes(url, size, told) {
    const stop = new AbortController(); let timer = 0; const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), 30000); }; alive();
    try { const r = await real(url, { signal: stop.signal }); if (!r.ok) throw Object.assign(new Error('answer ' + r.status), { status: r.status }); if (/text\/html/.test(r.headers.get('content-type') || '')) throw Object.assign(new Error('answer 404'), { status: 404 });
      const L = [], R = r.body.getReader(); let n = 0, last = 0; told(0); for (;;) { const { done, value } = await R.read(); if (done) break; alive(); L.push(value); n += value.length; if (n - last > 60000) { last = n; told(n); } } if (n !== size) throw new Error('cut off at ' + n + ' of ' + size); told(n); return new Blob(L); } catch (e) { throw stop.signal.aborted ? new Error('no answer for 30 seconds') : e; } finally { clearTimeout(timer); }
  }
  const right = async (b, hash) => { if (!self.crypto?.subtle) return true; const d = new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer())); return [...d].map(x => x.toString(16).padStart(2, '0')).join('').startsWith(hash); };
  /** A part's files go onto the device; without room for them they stay in memory for this visit. */
  async function unpack(i, b) { const box = await open(); let at = 0; for (const k of P[i].list) { const n = F.list[k][0], s = b.slice(at, at + n); at += n; try { if (!box) throw 0; await box.put(key(k), new Response(s, { headers: { 'content-type': 'application/octet-stream' } })); } catch { kept.set(k, s); } } }
  async function fetchPart(i) {
    const p = P[i], box = await open(); let all = true; for (const k of p.list) if (!await held(box, k)) { all = false; break; } if (all) return; // another worker was quicker
    const told = n => { let at = 0; for (const k of p.list) { const size = F.list[k][0], got = Math.max(0, Math.min(size, n - at)); at += size; if (told[k] !== got) { told[k] = got; say({ file: k, size, got }); } } }; let bad = null;
    for (let t = 0; t < 5; t++) { if (t) await wait((bad?.status === 429 ? 6000 : 900) * t); try { const b = await bytes(F.from + p.f, p.n, told); if (!await right(b, p.h)) throw new Error('damaged on the way'); return await unpack(i, b); } catch (e) { bad = e; if (e.status && e.status !== 429 && e.status < 500) break; } } throw bad;
  }
  const part = i => { if (!jobs.has(i)) { const run = () => fetchPart(i), j = (self.navigator?.locks ? navigator.locks.request('county-maker-' + i, run) : run()).finally(() => jobs.delete(i)); jobs.set(i, j); } return jobs.get(i); };
  /** The bytes as they were packed: from the device, from beside this page, or from the game's public store of files. */
  async function packed(name, [size, hash, gz]) {
    const box = await open(), had = await held(box, name); if (had) return had; let bad = null;
    if (!far) try { const b = await bytes(here + 'pack/' + name + (gz ? '.gz' : ''), size, got => say({ file: name, size, got })); box?.put(key(name), new Response(b, { headers: { 'content-type': 'application/octet-stream' } })).catch(() => { }); return b; } catch (e) { bad = e; if (e.status === 404 && F.from && P.length) far = true; }
    const at = home.get(name); if (!F.from || !at) throw bad || new Error('no file ' + name); await part(at[0]); const b = await held(box, name); if (!b) throw new Error('no room for ' + name); return b;
  }
  self.MAKER_NET = { say, line, real,
    async has(names) { const box = await open(); if (!box) return 0; let n = 0; for (const k of names) if (F.list[k] && !(await box.match(key(k)).catch(() => null))) n += F.list[k][0]; return n; }, // how many bytes are still to come
    /** The files handed over by hand: all parts in one file, or one of them. */
    async take(file) { const one = P.findIndex(p => p.n === file.size), all = P.reduce((n, p) => n + p.n, 0), want = file.size === all ? P.map((_, i) => i) : one >= 0 ? [one] : []; let at = 0; for (const i of want) { const b = file.slice(at, at + P[i].n); at += P[i].n; if (!await right(b, P[i].h)) return false; await unpack(i, b); } return want.length > 0; },
    get: name => packed(name, F.list[name]), forget: () => caches.delete(STORE) };
  self.fetch = (q, o) => {
    let u = ''; try { u = new URL(typeof q === 'string' ? q : q.url || String(q), self.document?.baseURI || self.location.href).href.split('?')[0]; } catch { } const name = u.startsWith(here) ? u.slice(here.length) : '', f = F.list[name]; if (!f) return real(q, o);
    return packed(name, f).then(b => new Response(f[2] ? b.stream().pipeThrough(new DecompressionStream('gzip')) : b, { status: 200, headers: { 'content-type': type(name) } }), e => { say({ lost: name, why: String(e?.message || e) }); throw new TypeError('Failed to fetch ' + name); });
  };
})();
