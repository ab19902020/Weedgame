import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
  const errors = [];
  page.on('pageerror', error => { errors.push(error.message); console.error(error); });
  page.setDefaultTimeout(120000);
  await page.goto('http://localhost:8080/index.html?qa=1&backend=webgl&quality=low&time=13&weather=clear&fresh=1');
  await page.waitForFunction(() => window.GC?.hud?.menu);
  await page.evaluate(() => { GC.hud.menu.close(); GC.teleport(-6900, -2500); });
  await page.waitForFunction(() => GC.frame > 5 && !GC._needGround && !GC.tiles.pending.size);
  await page.evaluate(() => {
    const G = GC, me = G.brothers.me;
    G.brothers.cam.foot = 1; G.combat.select('sniper'); G.input.held.add('aim');
    G.wanted.setLevel(2, 'Reading pursuit test'); G.wanted.spotted(me);
  });
  await page.waitForFunction(() => GC.brothers.scopeActive);
  await page.evaluate(() => {
    const G = GC, me = G.brothers.me, W = G.wanted;
    const officer = { x: me.x + 2, y: me.y, z: me.z, heading: Math.PI, law: {} };
    W.taser(officer, me, 2);
    if (!W.holding()) W.stun(0.9, officer.x, officer.z);
    G.input.held.delete('aim');
    window.contactFrame = G.frame;
  });
  await page.waitForFunction(() => GC.frame > window.contactFrame + 4 && !GC.brothers.scopeActive);
  assert.ok(await page.evaluate(() => document.querySelector('#sniperScope').hidden));
  const screenshot = await page.screenshot();
  const colourBins = await page.evaluate(async base64 => {
    const img = new Image(); img.src = 'data:image/png;base64,' + base64; await img.decode();
    const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 32;
    const ctx = canvas.getContext('2d'); ctx.drawImage(img, img.width * .25, img.height * .22, img.width * .5, img.height * .5, 0, 0, 64, 32);
    const pixels = ctx.getImageData(0, 0, 64, 32).data, bins = new Set();
    for (let i = 0; i < pixels.length; i += 4) bins.add((pixels[i] >> 4) * 256 + (pixels[i+1] >> 4) * 16 + (pixels[i+2] >> 4));
    return bins.size;
  }, screenshot.toString('base64'));
  assert.ok(colourBins > 5, 'The centre of the game should still show the street after stun: ' + colourBins);
  await page.evaluate(() => GC.wanted.busted('Test arrest'));
  await page.waitForFunction(() => !GC.wanted.holding() && !GC._needGround);
  assert.deepEqual(errors, []);
  console.log('Reading pursuit rendered through scoped aim, stun and arrest. Centre colour bins:', colourBins);
} finally { await browser.close(); }
