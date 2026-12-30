// Run the County, online: node server.mjs   (PORT, DATA_DIR, TRUST_PROXY=1 behind a host's proxy)
// Text frames are JSON messages (party.mjs), binary frames are positions passed straight on.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Party63, PROTO } from './party.mjs';

export function serve({ port = 8787, dataDir = '', trustProxy = false, limits, log = console.log, perIp = 24, max = 2000 } = {}) {
  const store = dataDir ? disk(dataDir, log) : null, P = new Party63({ limits, log, store }), ips = new Map(), born = Date.now();
  const web = http.createServer((q, r) => {
    if (q.url === '/readyz') {
      const ready = wss.clients.size < max;
      r.writeHead(ready ? 200 : 503, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return r.end(JSON.stringify({ready, proto: PROTO, players: P.online(), worlds: P.worlds.size, roomSize: P.L.world}));
    }
    if (q.url === '/healthz' || q.url === '/') { r.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); return r.end(JSON.stringify({ ok: 1, game: 'Run the County', proto: PROTO, players: P.online(), worlds: P.worlds.size, peak: P.stats.peak, games: P.stats.starts, up: Math.round((Date.now() - born) / 1000) })); }
    r.writeHead(404); r.end();
  });
  const wss = new WebSocketServer({ server: web, maxPayload: 8192, perMessageDeflate: false });
  wss.on('connection', (ws, q) => {
    const ip = (trustProxy && String(q.headers['x-forwarded-for'] || '').split(',')[0].trim()) || q.socket.remoteAddress; const c = (ips.get(ip) || 0) + 1; ips.set(ip, c);
    if (c > perIp || wss.clients.size > max) {
      if (c > 1) ips.set(ip, c - 1); else ips.delete(ip);
      ws.on('error', () => {});
      return ws.close(1013, 'busy');
    }
    let u = null, tok = 150, bytes = 96e3, last = Date.now(), over = 0; ws.alive = true;
    const link = { send: (m) => { if (ws.readyState !== 1) return; if (ws.bufferedAmount > 256 * 1024) return ws.close(1013, 'slow connection'); ws.send(JSON.stringify(m)); }, sendState: (b) => { if (ws.readyState === 1 && ws.bufferedAmount < 48e3) ws.send(b, { binary: true }); }, close: (k, w) => ws.close(k, w) };
    const t0 = setTimeout(() => { if (!u) ws.close(4000, 'hello'); }, 10e3);
    ws.on('pong', () => { ws.alive = true; });
    ws.on('message', (d, bin) => {
      if (ws.readyState !== 1 || (u && (u.gone || u.link !== link))) return;
      // no more than 75 messages and 32 KB a second, with room for a burst; whoever keeps at it is cut off
      const now = Date.now(), dt = (now - last) / 1000; last = now; tok = Math.min(150, tok + dt * 75) - 1; bytes = Math.min(96e3, bytes + dt * 32e3) - d.length; if (tok < 0 || bytes < 0) { if (++over > 400) ws.close(1008, 'flood'); return; } if (over && dt > 1) over = 0;
      if (bin) { if (u && d[0] === 1) P.state(u, d); return; }
      let m; try { m = JSON.parse(d.toString()); } catch { return; } if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
      try {
        if (!u) { if (m.t !== 'hello') return; const r = P.hello(m, link); if (r.err) { link.send({ t: 'err', k: r.err }); return ws.close(4002, r.err); } u = r.u; clearTimeout(t0); return; }
        if (m.t !== 'hello') P.msg(u, m);
      } catch (e) { log('message ' + m.t + ': ' + (e.stack || e)); }
    });
    ws.on('close', () => { clearTimeout(t0); const n = (ips.get(ip) || 1) - 1; n ? ips.set(ip, n) : ips.delete(ip); if (u && !u.gone) P.drop(u, link); });
    ws.on('error', () => {});
  });
  const beat = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15e3), tick = setInterval(() => { try { P.tick(); } catch (e) { log('tick: ' + (e.stack || e)); } }, 500);
  return new Promise((ok, no) => { web.once('error', no); web.listen(port, () => ok({ port: web.address().port, party: P, close: () => { clearInterval(beat); clearInterval(tick); for (const c of wss.clients) c.terminate(); return new Promise((r) => web.close(r)); } })); });
}
// waiting friend requests and reports, in two small files
function disk(dir, log) {
  fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, 'pending.json'); let next = null, t = null;
  return { load: () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } }, save: (o) => { next = o; t ||= setTimeout(() => { t = null; fs.promises.writeFile(f + '.tmp', JSON.stringify(next)).then(() => fs.promises.rename(f + '.tmp', f)).catch((e) => log('save: ' + e.message)); }, 1000); t.unref?.(); }, report: (o) => fs.promises.appendFile(path.join(dir, 'reports.jsonl'), JSON.stringify(o) + '\n').catch((e) => log('report: ' + e.message)) };
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const s = await serve({ port: +process.env.PORT || 8787, dataDir: process.env.DATA_DIR || '', trustProxy: process.env.TRUST_PROXY === '1' }); console.log('Run the County online on port ' + s.port);
  for (const k of ['SIGTERM', 'SIGINT']) process.on(k, () => s.close().then(() => process.exit(0)));
}
