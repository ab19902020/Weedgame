// (v1.7.14) The world pack: www/world (the county's map, about 80 MB in 4,400 files) bundled into a few zip parts, so
// the Android app can leave it out of the APK and download it on first launch (src/worldPack.js, Main.java).
//
//   node tools/packWorld.mjs <world dir> <out dir> [manifest path]
//
// writes <out dir>/world-<hash>/part-<n>.zip and <out dir>/world-<hash>.json ({ hash, files, bytes, parts: [{ name,
// size }] }), and the same json to [manifest path] if given (the APK's copy, assets/www/world-pack.json). The parts
// are plain stored zips (the tiles and pictures are compressed already) with fixed times, so the same world always
// gives the same bytes and the same hash, here and on the GitHub Pages build (.github/workflows/pages.yml).
import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync, rmSync } from 'fs';
import { join, relative } from 'path';
import { createHash } from 'crypto';

const [src = 'www/world', out = 'www/packs', mfPath] = process.argv.slice(2);
const PART = 24 * 1024 * 1024;

const files = [];
(function walk(d) { for (const n of readdirSync(d).sort()) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else files.push(p); } })(src);
const h = createHash('sha1');
for (const f of files) { h.update(relative(src, f).replaceAll('\\', '/') + '\0'); h.update(readFileSync(f)); }
const hash = h.digest('hex').slice(0, 16);

const T = new Uint32Array(256);
for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
// a stored zip of [name, data] pairs: names under world/, so the app unpacks them straight into its own world folder
function zip(list) {
  const chunks = [], central = []; let off = 0;
  for (const [name, data] of list) {
    const nb = Buffer.from(name, 'utf8'), crc = crc32(data), lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(0, 8);
    lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0x21, 12);   // (a fixed time: 1980-01-01, so the bytes never change)
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nb.length, 26); lh.writeUInt16LE(0, 28);
    chunks.push(lh, nb, data);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(0, 10);
    ch.writeUInt16LE(0, 12); ch.writeUInt16LE(0x21, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(off, 42);
    central.push(ch, nb);
    off += 30 + nb.length + data.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(list.length, 8); end.writeUInt16LE(list.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...chunks, cd, end]);
}

const dir = join(out, 'world-' + hash);
rmSync(out, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const parts = []; let cur = [], size = 0, bytes = 0;
const flush = () => { if (!cur.length) return; const name = `part-${parts.length}.zip`, z = zip(cur); writeFileSync(join(dir, name), z); parts.push({ name, size: z.length }); cur = []; size = 0; };
for (const f of files) {
  const data = readFileSync(f); bytes += data.length;
  if (size && size + data.length > PART) flush();
  cur.push(['world/' + relative(src, f).replaceAll('\\', '/'), data]); size += data.length + 80;
}
flush();
const mf = JSON.stringify({ hash, files: files.length, bytes, parts });
writeFileSync(join(out, `world-${hash}.json`), mf);
if (mfPath) writeFileSync(mfPath, mf);
console.log(`world pack ${hash}: ${files.length} files, ${(bytes / 1048576).toFixed(1)} MB in ${parts.length} parts`);
