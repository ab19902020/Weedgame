// Bundles the runtime into www/app.js (ES module) and www/worker.js (classic worker).
import * as esbuild from 'esbuild';
import { readFileSync } from 'node:fs';
// (the release's version, from package.json, as __VERSION__ in the code: perf logs, and the WebGPU fallback's memory)
const VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
// GC_DEFAULT_QUALITY=high (tools/android/build.sh ULTRA=1): the graphics preset a fresh install starts on, when no
// choice is saved yet (the player can still change it in Settings); 'auto' picks by device as before.
const DEFAULT_QUALITY = ['auto','low','medium','balanced','high'].includes(process.env.GC_DEFAULT_QUALITY) ? process.env.GC_DEFAULT_QUALITY : 'auto';
const watch = process.argv.includes('--watch');
const common = { bundle: true, minify: !process.argv.includes('--dev'), sourcemap: process.argv.includes('--dev') ? 'inline' : false, target: ['chrome110'], logLevel: 'info', legalComments: 'none', define: { __VERSION__: JSON.stringify(VERSION), __DEFAULT_QUALITY__: JSON.stringify(DEFAULT_QUALITY) } };
const ctxs = [
  await esbuild.context({ ...common, entryPoints: ['src/app.js'], outfile: 'www/app.js', format: 'esm' }),
  await esbuild.context({ ...common, entryPoints: ['src/casinoFloor.js'], outfile: 'www/kiln-crown.js', format: 'esm' }),
  await esbuild.context({ ...common, entryPoints: ['src/tileWorker.js'], outfile: 'www/worker.js', format: 'iife' }),
  // (v1.7.21) Rapier on its own, loaded by physics.js once the game's going
  await esbuild.context({ ...common, entryPoints: ['src/rapierEntry.js'], outfile: 'www/rapier.js', format: 'esm' }),
];
if (watch) { for (const c of ctxs) await c.watch(); }
else { for (const c of ctxs) { await c.rebuild(); await c.dispose(); } }
