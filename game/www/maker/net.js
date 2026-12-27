// The character maker's big files come once from the internet (or from this website itself) and then stay on the device.
// A plain script: the page loads it first, and so does every worker. It stands between the engine and fetch(), nothing else has to know.
(() => {
  const F = self.MAKER_FILES, here = String(self.location.href).replace(/\/maker\/.*$/, '/maker/'), real = self.fetch.bind(self), STORE = 'county-maker-1'; if (!F || self.MAKER_NET) return;
  let line = null; try { line = new BroadcastChannel('county-maker'); } catch { } const say = m => { try { line?.postMessage(m); } catch { } self.MAKER_NET?.heard?.(m); };
  const type = n => ({ json: 'application/json', wasm: 'application/wasm', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' })[n.split('.').pop()] || 'application/octet-stream';
  const open = async () => { try { return await caches.open(STORE); } catch { return null; } };
  /** The bytes as they were packed: from the device, from beside this page, or from the game's public store of files. */
  async function packed(name, [size, hash, gz]) {
    const key = here + 'pack/' + name + '?v=' + hash, box = await open(), had = await box?.match(key).catch(() => null); if (had) return had.blob();
    let bad = null; for (const url of [here + 'pack/' + name + (gz ? '.gz' : ''), F.from && F.from + name + (gz ? '.gz' : '')]) { if (!url) continue; try {
      const r = await real(url); if (!r.ok) { bad = new Error(r.status + ' ' + name); continue; } if (/text\/html/.test(r.headers.get('content-type') || '')) { bad = new Error('404 ' + name); continue; }
      const L = [], R = r.body.getReader(); let n = 0, told = 0; say({ file: name, size, got: 0 }); for (;;) { const { done, value } = await R.read(); if (done) break; L.push(value); n += value.length; if (n - told > 60000) { told = n; say({ file: name, size, got: n }); } } if (n !== size) { bad = new Error('cut off ' + name); continue; }
      say({ file: name, size, got: size }); const b = new Blob(L); box?.put(key, new Response(b, { headers: { 'content-type': 'application/octet-stream' } })).catch(() => { }); return b;
    } catch (e) { bad = e; } } throw bad || new Error('no file ' + name);
  }
  self.MAKER_NET = { say, line, real,
    async has(names) { const box = await open(); if (!box) return 0; let n = 0; for (const k of names) if (F.list[k] && !(await box.match(here + 'pack/' + k + '?v=' + F.list[k][1]).catch(() => null))) n += F.list[k][0]; return n; }, // how many bytes are still to come
    get: name => packed(name, F.list[name]), forget: () => caches.delete(STORE) };
  self.fetch = (q, o) => {
    let u = ''; try { u = new URL(typeof q === 'string' ? q : q.url || String(q), self.document?.baseURI || self.location.href).href.split('?')[0]; } catch { } const name = u.startsWith(here) ? u.slice(here.length) : '', f = F.list[name]; if (!f) return real(q, o);
    return packed(name, f).then(b => new Response(f[2] ? b.stream().pipeThrough(new DecompressionStream('gzip')) : b, { status: 200, headers: { 'content-type': type(name) } }), e => { say({ lost: name, why: String(e?.message || e) }); throw new TypeError('Failed to fetch ' + name); });
  };
})();
